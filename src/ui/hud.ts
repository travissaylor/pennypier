import type { App } from '../app/app.ts';
import { cash, h, icon } from './h.ts';
import { clock } from './words.ts';

/** The plaques along the top: the day, the good name, the money, the book and three goals. */
export function hud(app: App, open: (tab: string) => void): { el: HTMLElement; update: () => void } {
  const pic = h('span.wx'), day = h('b'), sky = h('small'), name = h('b'), money = h('b'), goals = [1, 2, 3].map((i) => ({ el: h(`button.ticket.t${i}.tap`, { onclick: () => open('goals') }), b: h('b'), s: h('small'), u: h('u') })); goals.forEach((g) => g.el.append(g.s, g.b, g.u));
  const plate = h('button.plaque.day.tap', { onclick: () => open('almanac'), 'aria-label': 'Almanac' }, pic, h('span', null, day, sky)), nm = h('button.plaque.name.tap', { onclick: () => open('people'), 'aria-label': 'Good name' }, icon('lovely'), name), till = h('button.plaque.money.tap', { onclick: () => open('pier'), 'aria-label': 'Money' }, money), book = h('button.plaque.book.tap', { onclick: () => open('goals'), 'aria-label': 'Open the book' }, icon('book'));
  const el = h('header.hud', null, h('div.line', null, plate, nm, h('span.gap'), till, book), h('div.goals', null, goals.map((g) => g.el))); let was = '', shown = -1, target = 0, last = 0;
  const count = (t: number): void => { if (Math.abs(target - shown) < 1) { shown = target; money.textContent = cash(shown); return; } const k = Math.min(1, (t - last) / 1000 * 9 || 0.15); last = t; shown += (target - shown) * Math.max(0.06, k); money.textContent = cash(shown); requestAnimationFrame(count); };
  const update = (): void => {
    const g = app.game, d = app.day, f = d ? null : g.forecast(), eve = g.world.phase === 'evening' && !d, s = d ? d.now : f!.parts[eve ? 2 : 0], key = `${s}${d?.dark || eve ? 'n' : ''}`; if (key !== was) { was = key; pic.replaceChildren(app.snap.pic((d?.dark || eve) && (s === 'clear' || s === 'cloud') ? 'night' : s)); }
    const now = d ? clock(d.hour) : `Day ${g.pier.day}`, under = d ? `Day ${g.pier.day} · ${Math.round(d.temp)}°` : eve ? 'Evening' : `${f!.temp}° today`; if (day.textContent !== now) day.textContent = now; if (sky.textContent !== under) sky.textContent = under; const n = String(Math.round(g.pier.name)); if (name.textContent !== n) name.textContent = n;
    target = g.pier.cash + (d ? d.took - d.spent : 0); if (shown < 0) { shown = target; money.textContent = cash(shown); } else if (Math.round(target) !== Math.round(shown)) { const up = target > shown + 1; last = performance.now(); if (up) { till.classList.remove('bump'); void till.offsetWidth; till.classList.add('bump'); } requestAnimationFrame(count); }
    const q = g.goals(); ([['Now', q.now], ['This stretch', q.next], ['Dream', q.dream]] as const).forEach(([w, x], i) => { const e = goals[i]; e.s.textContent = i === 1 && g.finished ? 'Next' : w; e.b.textContent = x.short; e.u.style.width = `${Math.round(x.part * 100)}%`; e.el.classList.toggle('full', x.part >= 1); e.el.setAttribute('aria-label', `${w}: ${x.text}`); });
    book.classList.toggle('dot', g.world.fresh.some((id) => id.startsWith('hand:')));
  };
  return { el, update };
}

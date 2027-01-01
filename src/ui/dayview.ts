import type { App, Screen } from '../app/app.ts';
import { DEF } from '../sim/catalog.ts';
import type { Ev, Visitor } from '../sim/day.ts';
import { GOODS, GOODS_NAME, JUG, PACKS, packCost, type Goods } from '../sim/lemonade.ts';
import { clamp } from '../sim/rng.ts';
import { chat } from './chat.ts';
import { cash, fill, h, icon, num, type Kid } from './h.ts';
import { awning, kindFace, stepper } from './parts.ts';

/** The pier is open. The player watches, sets the price, rings the bell and looks after things. */
export function dayview(app: App, open: { stall: (id: number) => void }): Screen {
  const g = app.game, d = () => app.day!, bar = h('section.bar'), tick = h('div.ticker', { 'aria-live': 'polite' }), low = h('b'), sub = h('small'); let msg: { until: number; key: string } | null = null, clock = 0, slow = 0;
  const price = stepper({ less: 'Lower the price', more: 'Raise the price', cls: 'till', show: () => cash(d().price), step: (by) => { const c = d().price; app.act({ k: 'price', cents: c + by * (c >= 200 ? 10 : 5) }); app.sound.play('tick', 0.6); } });
  const cups = h('button.cups.tap', { 'aria-label': 'Send for more stock', onclick: () => app.push(runner(app)) }, app.snap.pic('cup'), h('span', null, low, sub)), em = h('em'), bell = h('button.btn.bell.tap', { 'aria-label': 'Ring the bell', onclick: () => { if (app.act({ k: 'bell' })) update(); } }, app.snap.pic('bell'), em);
  const hold = h('button.tap', { 'aria-label': 'Pause', onclick: () => pause() }, icon('pause')), speeds = [1, 2, 3].map((n) => h('button.tap', { 'aria-label': `Speed ${n}`, onclick: () => { app.set.speed = n; app.store.keep(); app.paused = false; app.sound.play('tick', 0.5); update(); } }, `${n}\u00d7`)), shut = h('button.btn.navy.tap', { hidden: true, onclick: () => app.finishDay() }, 'Count the till');
  const pause = (): void => { app.paused = !app.paused; app.sound.play('tick', 0.5); update(); if (app.paused) app.keep(); };
  bar.append(awning(), tick, h('div.row', null, price.el, cups, bell), h('div.row', null, h('div.speeds', null, hold, speeds), shut));

  /** The line above the bar. Urgent things stay until they are dealt with. */
  const say = (key: string, pic: Node, text: Kid, secs = 5, go?: () => void): void => { if (msg && msg.until > 90 && secs < 90 && msg.key !== key) return; msg = { until: secs, key }; fill(tick, h('button.tap', { onclick: () => { go?.(); if (!go || secs < 90) quiet(); } }, pic, h('span', null, text))); };
  const quiet = (key?: string): void => { if (key && msg?.key !== key) return; msg = null; fill(tick); };
  const goto = (z: number, x = 0): void => app.look2(z, Math.max(1, app.view.want.zoom), x);
  const left = (): { n: number; first: Goods } => { const r = d().recipe, s = d().stock, L = Math.max(1, Math.round(r.lemon * (g.pier.works.includes('press') ? 0.8 : 1))), jug = d().lives.reduce((n, l) => n + l.jug, 0), by: [Goods, number][] = [['lemons', Math.floor(s.lemons / L) * JUG + jug], ['sugar', Math.floor(s.sugar / r.sugar) * JUG + jug], ['ice', r.ice ? Math.floor(s.ice / r.ice) : 1e9], ['cups', s.cups]]; by.sort((a, b) => a[1] - b[1]); return { n: by[0][1], first: by[0][0] }; };
  const update = (): void => {
    const q = left(), D = d(); low.textContent = q.n ? num(q.n) : 'Sold out'; sub.textContent = q.n ? 'cups left' : `No ${GOODS_NAME[q.first].toLowerCase()} left`; cups.classList.toggle('low', q.n > 0 && q.n <= 10); cups.classList.toggle('out', !q.n); em.textContent = String(D.bells); (bell as HTMLButtonElement).disabled = D.bells <= 0 || D.bellWait > 0;
    hold.classList.toggle('on', app.paused); hold.replaceChildren(icon(app.paused ? 'play' : 'pause')); hold.setAttribute('aria-label', app.paused ? 'Carry on' : 'Pause'); hold.classList.toggle('pulse', app.paused); speeds.forEach((b, i) => b.classList.toggle('on', !app.paused && app.set.speed === i + 1)); price.update(); shut.hidden = D.t < D.len;
  };
  const nearest = <T extends { x: number; z: number }>(list: readonly T[], x: number, y: number, up: number, reach: number): T | null => { let best: T | null = null, m = reach; for (const v of list) { const p = app.view.at(v.x, up, v.z), q = Math.hypot(p.x - x, p.y - y); if (q < m) { m = q; best = v; } } return best; };
  const hello = (v: Visitor): void => { app.act({ k: 'hello', v: v.id }); const r = v.reg ? g.regular(v.reg) : null, c = v.reg ? g.chapter(v.reg) : null; app.sound.play('hello', 0.7); if (r) say(`v${v.id}`, app.snap.person(r.face, r.kind, r.id), [h('b', null, r.name, ' '), h('br'), c ? c.ask : r.idle[(v.look + Math.floor(v.age / 4)) % r.idle.length]], 7); else say(`v${v.id}`, kindFace(app, v.kind, v.look % 3), chat(v), 5); };
  const event = (e: Ev): void => {
    if (e.t === 'break') { const l = d().building(e.b); if (l) say(`b${e.b}`, app.snap.building(l.d.id, l.level, l.p.paint), [h('b', null, l.d.name), ' has stopped. ', h('u', null, 'Mend it')], 99, () => { goto(l.z, l.x); app.act({ k: 'mend', id: e.b }); }); }
    else if (e.t === 'mend') quiet(`b${e.b}`); else if (e.t === 'gull') say('gull', app.snap.pic('gull'), ['A gull has someone\u2019s lunch! ', h('u', null, 'Shoo')], 5, () => app.act({ k: 'shoo' })); else if (e.t === 'shoo') quiet('gull');
    else if (e.t === 'soldout') { const l = d().building(e.b); if (l && (l.d.id === 'stand' || l.d.id === 'barrow')) say('out', app.snap.pic('cups'), [h('b', null, 'Out of ', e.what, '. '), h('u', null, 'Send for more')], 8, () => app.push(runner(app))); else if (l) say(`s${e.b}`, app.snap.building(l.d.id, l.level, l.p.paint), `${l.d.name} has sold out.`, 4); }
    else if (e.t === 'sky') say('sky', app.snap.pic(e.sky), { clear: 'The sun is out.', cloud: 'Clouding over.', rain: 'Here comes the rain.', fog: 'Fog is rolling in.', storm: 'A storm is coming in!' }[e.sky], 5); else if (e.t === 'dusk') say('dusk', app.snap.pic('lantern'), 'The lamps are coming on.', 4); else if (e.t === 'boat') say('boat', app.snap.pic('boat'), 'A boat is in.', 3);
    else if (e.t === 'arrive') { const v = d().visitor(e.v), r = v?.reg ? g.regular(v.reg) : null; if (v && r) say(`v${v.id}`, app.snap.person(r.face, r.kind, r.id), [h('b', null, r.name), / and /.test(r.name) ? ' are here.' : ' is here.'], 6, () => { goto(v.z, v.x); hello(v); }); }
  };
  const tap = (x: number, y: number): void => {
    const D = d(); if (D.gull && nearest([D.gull], x, y, 0.9, 46)) { app.act({ k: 'shoo' }); return; } const b = app.hit(x, y), stop = b ? D.building(b.p.id) : null; if (stop && stop.down > 0) { app.act({ k: 'mend', id: stop.p.id }); return; }
    const litter = nearest(D.litter, x, y, 0.05, 26), who = nearest(D.visitors, x, y, 0.55, 30); if (litter && (!who || app.view.want.zoom < 0.9)) { app.act({ k: 'sweep', id: litter.id }); return; } if (who) { hello(who); return; } if (b) open.stall(b.p.id);
  };
  const post = g.find(g.pier.post) ?? g.pier.buildings[0]; app.look2(post ? g.mid(post) + 0.4 : 4, app.view.tall ? 1 : 1.05, 0); const back = (): void => { if (app.paused) say('back', app.snap.pic('star'), ['Welcome back. The pier has waited for you. ', h('u', null, 'Carry on')], 99, () => { app.paused = false; quiet('back'); update(); }); }; update(); back();
  return { id: 'day', el: bar, event, tap, back, refresh: update, tick: (dt) => { if ((clock += dt) > 0.12) { clock = 0; update(); app.hud?.update(); } if (!app.paused && msg?.key === 'back') quiet('back'); if (msg && !app.panels.length && (msg.until -= dt) <= 0) quiet(); if ((slow += dt) > 1) { slow = 0; const down = d().lives.find((l) => l.down > 0); if (down && !msg) event({ t: 'break', b: down.p.id }); } },
    key: (k) => { if (k === ' ') pause(); else if (k === '1' || k === '2' || k === '3') speeds[+k - 1].click(); else if (k === 'b' || k === 'Enter') bell.click(); else if (k === '+' || k === '=') price.more.click(); else if (k === '-') price.less.click(); else return false; return true; } };
}
/** Sends a runner to the shop in the middle of the day, at half as much again. */
export function runner(app: App): Screen {
  const g = app.game, d = app.day!, el = h('section.sheet'), body = h('div.body'), me: Screen = { id: 'runner', el, dock: true }; const draw = (): void => { const R = g.rates(), cash0 = (): number => g.pier.cash + d.took - d.spent; fill(body, h('div.head', null, h('h2', null, 'Send for more'), h('button.btn.plain.slim.tap', { onclick: () => app.pop(me), 'aria-label': 'Close' }, icon('close'))), h('p.soft', null, 'The shop runs it over for half as much again.'), h('div.page.alone', null, GOODS.map((k) => h('div.goods', null, app.snap.pic(k), h('div', null, h('b', null, num(d.stock[k])), h('small', null, GOODS_NAME[k])), PACKS[k].map(([n], i) => { const c = Math.round(packCost(k, i, R[k]) * 1.5); return h('button.pack.tap', { disabled: c > cash0(), onclick: () => { if (app.act({ k: 'buy', g: k, size: i })) { app.sound.play('coin'); draw(); app.hud?.update(); } } }, `+${num(n)}`, h('small', null, cash(c))); }))))); };
  el.append(awning(), body, h('div.foot', null, h('button.btn.coral.main.big.tap', { onclick: () => app.pop(me) }, 'Back to the pier'))); draw(); return me;
}
export { DEF, clamp };

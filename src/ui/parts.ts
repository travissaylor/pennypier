import type { App } from '../app/app.ts';
import { dressed } from '../render/people.ts';
import type { Kind } from '../sim/kinds.ts';
import type { Sky } from '../sim/weather.ts';
import { h, icon, type Kid } from './h.ts';

export const awning = (): HTMLElement => h('div.awning');
export const kindFace = (app: App, k: Kind, i = 0): HTMLCanvasElement => app.snap.face(`${k}${i}`, dressed(k, 7919 * (i + 3), i));
export const skyPic = (app: App, s: Sky, night = false): HTMLCanvasElement => app.snap.pic(night && (s === 'clear' || s === 'cloud') ? 'night' : s);
/** A button that repeats while it is held. */
export function held(e: HTMLElement, go: () => void): HTMLElement {
  let timer = 0, ran = false; const stop = (): void => { clearTimeout(timer); timer = 0; };
  e.addEventListener('pointerdown', (q) => { if ((q as PointerEvent).button > 0) return; ran = false; stop(); let wait = 420; const again = (): void => { if (!e.isConnected || (e as HTMLButtonElement).disabled) { stop(); return; } ran = true; go(); wait = Math.max(45, Math.min(110, wait * 0.9)); timer = window.setTimeout(again, wait); }; timer = window.setTimeout(again, wait); });
  for (const t of ['pointerup', 'pointercancel', 'pointerleave', 'blur']) e.addEventListener(t, stop); e.addEventListener('click', () => { stop(); if (!ran) go(); ran = false; }); return e;
}
/** Minus, a value, and plus. The value updates in place, so holding a button works. */
export function stepper(o: { less: string; more: string; show: () => Kid; step: (by: -1 | 1) => void; can?: (by: -1 | 1) => boolean; cls?: string }): { el: HTMLElement; less: HTMLElement; more: HTMLElement; out: HTMLElement; update: () => void } {
  const out = h('output'), less = held(h('button.step.tap', { 'aria-label': o.less }, icon('minus')), () => { o.step(-1); update(); }), more = held(h('button.step.tap', { 'aria-label': o.more }, icon('plus')), () => { o.step(1); update(); });
  const update = (): void => { const v = o.show(); out.replaceChildren(...(Array.isArray(v) ? v : [v]).map((x) => (x instanceof Node ? x : document.createTextNode(String(x ?? ''))))); if (o.can) { (less as HTMLButtonElement).disabled = !o.can(-1); (more as HTMLButtonElement).disabled = !o.can(1); } };
  update(); return { el: h(`div.row${o.cls ? `.${o.cls}` : ''}`, null, less, out, more), less, more, out, update };
}
/** Draws a list again without losing the place it was scrolled to. */
export function keepPlace(scroller: HTMLElement, draw: () => void): void { const y = scroller.scrollTop; draw(); scroller.scrollTop = y; }
export const toast = (app: App, text: Kid, act?: { name: string; go: () => void }): void => { document.querySelector('.toast')?.remove(); const e = h('div.toast', { role: 'status' }, h('span', null, text)); if (act) e.append(h('button.tap', { onclick: () => { e.remove(); act.go(); } }, act.name)); app.root.append(e); setTimeout(() => e.remove(), act ? 6000 : 3000); };

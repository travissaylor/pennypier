import type { App, Screen } from '../app/app.ts';
import { h, icon } from './h.ts';
/** The first thing anyone sees: the pier itself, a sign and one button. */
export function title(app: App, open: { settings: () => void }): Screen {
  const g = app.game, p = g.pier, more = !app.fresh, play = h('button.btn.play.tap', { onclick: () => { app.sound.wake(); app.sound.play('open'); app.enter(); } }, more ? 'Continue' : 'Play');
  const el = h('div.title', null, h('div.logo', null, h('h1', null, 'Pennypier'), h('p', null, more ? g.town.name : 'One table. A lot of sea.')), h('div.acts', null, app.store.damaged && more ? h('div.sub', null, 'Your last save was damaged, so this is the one before it.') : null, play, h('div.row.under', null, more ? h('span.sub', null, `Day ${p.day}${g.town.at ? '' : ''}`) : h('span.sub', null, 'No ads. Nothing to buy.'), h('button.btn.navy.round.tap', { onclick: open.settings, 'aria-label': 'Settings' }, icon('gear')))));
  let t = 0; const len = Math.max(6, g.bays * 1.8); app.look2(Math.min(5, len), app.view.tall ? 0.8 : 0.8, 0); return { id: 'title', el, hud: false, tick: (dt) => { t += dt; if (app.set.calm) return; const far = Math.max(0, len - 9); app.view.want.z = 5 + (far * (1 - Math.cos(t * 0.05))) / 2; }, key: (k) => { if (k === 'Enter' || k === ' ') { play.click(); return true; } return false; } };
}

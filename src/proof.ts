/** A bench for looking at the picture by itself: /proof.html?day=9&hour=15&z=6 */
import { Game, newWorld } from './sim/game.ts';
import { View } from './render/view.ts';
import { Bot } from '../tools/bots/bot.ts';
const q = new URLSearchParams(location.search), n = (k: string, d: number) => +(q.get(k) ?? d), w = window as unknown as { __busy: boolean; view: View; game: Game }; w.__busy = true;
async function go(): Promise<void> {
  await Promise.all([document.fonts.load('700 40px "Pennypier Sign"'), document.fonts.load('400 16px "Pennypier Sign"')]); const canvas = document.querySelector('canvas')!, view = new View(canvas, { keep: true }), g = new Game(newWorld(n('seed', 1))), bot = new Bot(g, 'expert', 1); let days = n('day', 9); while (--days > 0) { bot.morning(); const d = g.open(); while (!d.over) { bot.during(d); d.step(); d.events.length = 0; } const e = g.close(d); bot.evening(e); g.next(); g.news = []; }
  bot.morning(); const set = q.get('set'); if (set) { g.pier.halves = 10; g.pier.buildings = [g.pier.buildings[0]]; g.world.known.push(...set.split(',')); let id = 50; for (const s of set.split(',')) { const [def, lv] = s.split(':'); const spots = g.spots(def); if (!spots.length) continue; const at = spots.find((x) => x.side === (id % 2 ? 1 : -1)) ?? spots[0]; g.pier.buildings.push({ id: id++, def, side: at.side, bay: at.bay, level: +(lv ?? 1), pick: '', hand: null, paint: 0, day: 0, paid: 0 }); } }
  const lv = n('lv', 0); if (lv) for (const b of g.pier.buildings) b.level = lv; view.sync(g); const day = g.open(), hour = n('hour', 13), sky = q.get('sky') as never; if (sky) day.g.weather.parts = [sky, sky, sky]; while (day.hour < hour && !day.over) { day.step(); day.events.length = 0; }
  view.resize(innerWidth, innerHeight, devicePixelRatio); view.want = { x: n('x', 0), z: n('z', 6), zoom: n('zoom', 1) }; view.tilt = n('tilt', 48); if (q.get('bare')) view.decks.forEach((m) => (m.visible = false)); for (let i = 0; i < 40; i++) view.frame(0.05, day, 1, 'clear', hour, day.g.weather.wind, i < 2); if (q.get('live')) { let last = performance.now(), acc = 0; const loop = () => { const t = performance.now(), dt = Math.min(0.05, (t - last) / 1000); last = t; acc += dt; while (acc > 0.1) { day.step(); day.events.length = 0; acc -= 0.1; } view.frame(dt, day, acc / 0.1); requestAnimationFrame(loop); }; loop(); }
  console.info('tris', view.gl.info.render.triangles, 'calls', view.gl.info.render.calls); w.view = view; w.game = g; w.__busy = false;
}
void go().catch((e) => { console.error(e.stack ?? e); w.__busy = false; });

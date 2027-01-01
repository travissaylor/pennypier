import { Game, newWorld, type World } from '../../src/sim/game.ts';
import { Bot, type Style } from './bot.ts';

/** Plays a stretch of days from one world with one style, and adds up what came of it. With `build` off, nothing but the daily choices differs. */
export function spell(from: World, style: Style, seed: number, days: number, build: boolean): { net: number; took: number; mood: number; name: number } {
  const g = new Game(structuredClone(from)), bot = new Bot(g, style, seed); let net = 0, took = 0, mood = 0;
  for (let i = 0; i < days; i++) {
    bot.morning(); if (style === 'repeat' && !bot.fixed) { const s = new Bot(g, 'sensible', seed); s.morning(); bot.freeze(); }
    const day = g.open(); while (!day.over) { bot.during(day); day.step(); day.events.length = 0; } const e = g.close(day); net += e.net; took += e.report.took; mood += e.report.mood;
    if (build) bot.evening(e); else if (g.pier.broken.length) g.mend(); g.news = []; g.next(); g.news = [];
  }
  return { net, took, mood: mood / days, name: g.pier.name };
}
/** Worlds as a sensible player leaves them on the given days of the first pier. */
export function stages(seed: number, days: number[]): World[] {
  const g = new Game(newWorld(seed)), bot = new Bot(g, 'sensible', seed), out: World[] = [];
  for (let d = 1; d <= Math.max(...days); d++) { if (days.includes(d)) out.push(structuredClone(g.world)); bot.morning(); const day = g.open(); while (!day.over) { bot.during(day); day.step(); day.events.length = 0; } bot.evening(g.close(day)); g.next(); g.news = []; }
  return out;
}

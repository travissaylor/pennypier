import { Game, newWorld, type Evening, type World } from '../../src/sim/game.ts';
import { Bot, type Style } from './bot.ts';

export interface Mark { day: number; min: number; what: string; town: number }
export interface Run { marks: Mark[]; fresh: Mark[]; days: number; minutes: number; towns: { town: number; days: number; min: number; name: string }[]; cash: number[]; took: number[]; heads: number[]; mood: number[]; name: number[]; slates: number; awards: { day: number; min: number }[]; stretchDays: number[]; game: Game; idle: number; rich: number[] }
/** Seconds spent on menus by a player who thinks about it. A day at normal speed runs as long as the sim says. */
const MENU = { careless: 26, sensible: 48, expert: 60, repeat: 20 };
export function play(style: Style, seed: number, opt: { /** Goes on from this world instead of a new one. */ world?: World; days?: number; towns?: number; quiet?: boolean; onDay?: (g: Game, b: Bot) => void; onEve?: (g: Game, e: Evening) => void } = {}): Run {
  const g = new Game(opt.world ?? newWorld(seed)), bot = new Bot(g, style, seed), R: Run = { marks: [], fresh: [], days: 0, minutes: 0, towns: [], cash: [], took: [], heads: [], mood: [], name: [], slates: 0, awards: [], stretchDays: [], game: g, idle: 0, rich: [] }; let sec = 0, from = 0, fromSec = 0; const built = new Set<string>(), seen = new Set<string>();
  const add = (what: string, big = false) => { const m = { day: R.days, min: sec / 60, what, town: g.pier.town }; R.fresh.push(m); if (big) R.marks.push(m); };
  const news = () => { for (const n of g.news) { if (n.k === 'unlock') add(`new ${n.id}`); if (n.k === 'meet') add(`meet ${n.reg}`); if (n.k === 'parcel') add(`parcel ${n.n}`); if (n.k === 'story') add(`${n.done ? 'done' : 'story'} ${n.reg} ${n.ch}`); if (n.k === 'happen' && n.what === 'soon' && !seen.has(n.id)) { seen.add(n.id); add(`happening ${n.id}`); } if (n.k === 'prize') { add(`prize ${n.stretch}`, true); R.stretchDays.push(R.days); } if (n.k === 'award') R.awards.push({ day: R.days, min: sec / 60 }); if (n.k === 'coast') add('coast', true); } g.news = []; };
  const max = opt.days ?? 400, towns = opt.towns ?? 1;
  while (R.days < max && R.towns.length < towns) {
    bot.morning(); opt.onDay?.(g, bot); if (style === 'repeat' && !bot.fixed && g.pier.day >= 3) bot.freeze(); const day = g.open(); while (!day.over) { bot.during(day); day.step(); day.events.length = 0; } const e = g.close(day); opt.onEve?.(g, e); R.days++; sec += day.t * 0.1 + MENU[style]; news(); R.took.push(e.report.took); R.heads.push(e.report.heads); R.mood.push(e.report.mood); R.name.push(g.pier.name);
    bot.evening(e); for (const b of g.pier.buildings) if (!built.has(b.def)) { built.add(b.def); add(`build ${b.def}`); } news(); R.cash.push(g.pier.cash);
    if (g.finished) { R.towns.push({ town: g.pier.town, days: R.days - from, min: (sec - fromSec) / 60, name: g.town.name }); from = R.days; fromSec = sec; if (R.towns.length < towns) { g.travel(g.pier.town + 1); add(`town ${g.town.name}`, true); news(); if (style === 'repeat') bot.fixed = null; continue; } }
    g.next(); news();
  }
  R.minutes = sec / 60; R.slates = g.world.life.slates; return R;
}
export const gaps = (r: Run, until = 300): { max: number; at: number } => { let last = 0, max = 0, at = 0; for (const m of r.fresh) { if (m.min > until) break; if (m.min - last > max) { max = m.min - last; at = last; } last = m.min; } return { max, at }; };

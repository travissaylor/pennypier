import { Game, newWorld } from '../../src/sim/game.ts';
import { DESIGNED } from '../../src/sim/towns.ts';
import { Bot, type Style } from './bot.ts';

export interface Mark { day: number; min: number; what: string; town: number }
export interface Run { marks: Mark[]; fresh: Mark[]; days: number; minutes: number; towns: { town: number; days: number; min: number; name: string }[]; cash: number[]; took: number[]; heads: number[]; mood: number[]; name: number[]; slates: number; awards: { day: number; min: number }[]; stretchDays: number[]; game: Game; idle: number; rich: number[] }
/** Seconds spent on menus by a player who thinks about it. A day at normal speed runs as long as the sim says. */
const MENU = { careless: 26, sensible: 48, expert: 60, repeat: 20 };
export function play(style: Style, seed: number, opt: { days?: number; towns?: number; quiet?: boolean; onDay?: (g: Game, b: Bot) => void } = {}): Run {
  const g = new Game(newWorld(seed)), bot = new Bot(g, style, seed), R: Run = { marks: [], fresh: [], days: 0, minutes: 0, towns: [], cash: [], took: [], heads: [], mood: [], name: [], slates: 0, awards: [], stretchDays: [], game: g, idle: 0, rich: [] }; let sec = 0, from = 0, fromSec = 0; const built = new Set<string>(), seen = new Set<string>();
  const add = (what: string, big = false) => { const m = { day: R.days, min: sec / 60, what, town: g.pier.town }; R.fresh.push(m); if (big) R.marks.push(m); };
  const news = () => { for (const n of g.news) { if (n.k === 'unlock') add(`new ${n.id}`); if (n.k === 'meet') add(`meet ${n.reg}`); if (n.k === 'story') add(`${n.done ? 'done' : 'story'} ${n.reg} ${n.ch}`); if (n.k === 'happen' && n.what === 'soon' && !seen.has(n.id)) { seen.add(n.id); add(`happening ${n.id}`); } if (n.k === 'prize') { add(`prize ${n.stretch}`, true); R.stretchDays.push(R.days); } if (n.k === 'award') R.awards.push({ day: R.days, min: sec / 60 }); if (n.k === 'coast') add('coast', true); } g.news = []; };
  const max = opt.days ?? 400, towns = opt.towns ?? 1;
  while (R.days < max && R.towns.length < towns) {
    bot.morning(); opt.onDay?.(g, bot); if (style === 'repeat' && !bot.fixed && g.pier.day >= 3) bot.freeze(); const day = g.open(); while (!day.over) { bot.during(day); day.step(); day.events.length = 0; } const e = g.close(day); R.days++; sec += day.t * 0.1 + MENU[style]; news(); R.took.push(e.report.took); R.heads.push(e.report.heads); R.mood.push(e.report.mood); R.name.push(g.pier.name);
    bot.evening(e); for (const b of g.pier.buildings) if (!built.has(b.def)) { built.add(b.def); add(`build ${b.def}`); } news(); R.cash.push(g.pier.cash);
    if (g.finished) { R.towns.push({ town: g.pier.town, days: R.days - from, min: (sec - fromSec) / 60, name: g.town.name }); from = R.days; fromSec = sec; if (R.towns.length < towns) { g.travel(g.pier.town + 1); add(`town ${g.town.name}`, true); news(); if (style === 'repeat') bot.fixed = null; continue; } }
    g.next(); news();
  }
  R.minutes = sec / 60; R.slates = g.world.life.slates; return R;
}
export const gaps = (r: Run, until = 300): { max: number; at: number } => { let last = 0, max = 0, at = 0; for (const m of r.fresh) { if (m.min > until) break; if (m.min - last > max) { max = m.min - last; at = last; } last = m.min; } return { max, at }; };

if (process.argv[1]?.replace(/\\/g, '/').includes('vite-node') || process.argv.some((a) => a.includes('bots/run'))) {
  const args = process.argv.slice(2).filter((a) => !a.includes('run.ts') && a !== '--'), style = (args[0] ?? 'sensible') as Style, seeds = +(args[1] ?? 2), towns = +(args[2] ?? 1), days = +(args[3] ?? 260);
  for (let s = 1; s <= seeds; s++) {
    const t = Date.now(), r = play(style, s, { towns, days }), g = r.game, gp = gaps(r);
    console.log(`\n${style} seed ${s}: ${r.days} days, ${(r.minutes / 60).toFixed(1)} h, stretches at days ${r.stretchDays.join(' ')}, towns ${r.towns.map((x) => `${x.name} ${x.days}d ${(x.min / 60).toFixed(1)}h`).join(', ') || 'none finished'}, longest gap ${gp.max.toFixed(1)} min at ${gp.at.toFixed(0)}, slates ${r.slates}, awards ${r.awards.length} (${r.awards.filter((a) => a.min <= 120).length} in 2 h), ${Date.now() - t} ms`);
    if (args[4]) { const w = 5; for (let i = 0; i < r.days; i += w) { const av = (a: number[]) => a.slice(i, i + w).reduce((x, y) => x + y, 0) / Math.min(w, a.length - i); console.log(`${String(i + 1).padStart(4)}  took $${(av(r.took) / 100).toFixed(0).padStart(6)}  cash $${(av(r.cash) / 100).toFixed(0).padStart(7)}  heads ${av(r.heads).toFixed(0).padStart(4)}  mood ${av(r.mood).toFixed(0)}  name ${av(r.name).toFixed(0)}  | ${r.fresh.filter((m) => m.day > i && m.day <= i + w).map((m) => m.what).join(', ')}`); } console.log(g.pier.buildings.map((b) => `${b.def}${b.level}${g.pier.last?.by[b.id]?.took ? ':' + Math.round(g.pier.last.by[b.id].took / 100) : ''}`).join(' ')); console.log(`halves ${g.pier.halves} prizes ${g.pier.prizes} thrill ${g.thrill()} wages ${g.wages() / 100} open: ${g.finished ? '-' : [...g.rungs().filter((x) => !g.pier.rungs.includes(x.id)), g.town.stretches[g.stretch].prize].map((x) => `${x.short} (${g.metric(x.test)})`).join(', ')}`); }
  }
}
void DESIGNED;

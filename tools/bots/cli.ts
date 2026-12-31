// npx vite-node tools/bots/cli.ts -- <careless|sensible|expert|repeat> <seed or from-to> <towns> <days> [v]
import { gaps, play } from './run.ts';
import type { Style } from './bot.ts';

const args = process.argv.slice(2).filter((a) => a !== '--'), style = (args[0] ?? 'sensible') as Style, [from, to] = (args[1] ?? '1').split('-').map(Number), towns = +(args[2] ?? 1), days = +(args[3] ?? 260);
for (let s = from; s <= (to ?? from); s++) {
  const t = Date.now(), r = play(style, s, { towns, days }), g = r.game, gp = gaps(r);
  console.log(`\n${style} seed ${s}: ${r.days} days, ${(r.minutes / 60).toFixed(1)} h, stretches at days ${r.stretchDays.join(' ')}, towns ${r.towns.map((x) => `${x.name} ${x.days}d ${(x.min / 60).toFixed(1)}h`).join(', ') || 'none finished'}, longest gap ${gp.max.toFixed(1)} min at ${gp.at.toFixed(0)}, slates ${r.slates}, awards ${r.awards.length} (${r.awards.filter((a) => a.min <= 120).length} in 2 h), ${Date.now() - t} ms`);
  if (args[4]) { const w = 5; for (let i = 0; i < r.days; i += w) { const av = (a: number[]) => a.slice(i, i + w).reduce((x, y) => x + y, 0) / Math.min(w, a.length - i); console.log(`${String(i + 1).padStart(4)}  took $${(av(r.took) / 100).toFixed(0).padStart(6)}  cash $${(av(r.cash) / 100).toFixed(0).padStart(7)}  heads ${av(r.heads).toFixed(0).padStart(4)}  mood ${av(r.mood).toFixed(0)}  name ${av(r.name).toFixed(0)}  | ${r.fresh.filter((m) => m.day > i && m.day <= i + w).map((m) => m.what).join(', ')}`); } console.log(g.pier.buildings.map((b) => `${b.def}${b.level}${g.pier.last?.by[b.id]?.took ? ':' + Math.round(g.pier.last.by[b.id].took / 100) : ''}`).join(' ')); console.log(`halves ${g.pier.halves} prizes ${g.pier.prizes} thrill ${g.thrill()} wages ${g.wages() / 100} open: ${g.finished ? '-' : [...g.rungs().filter((x) => !g.pier.rungs.includes(x.id)), g.town.stretches[g.stretch].prize].map((x) => `${x.short} (${g.metric(x.test)})`).join(', ')}`); }
}

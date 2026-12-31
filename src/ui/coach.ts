import type { App } from '../app/app.ts';
import { DEF } from '../sim/catalog.ts';
import { cash } from './h.ts';
/** One short piece of advice for this morning, or nothing. It never asks to be dismissed. */
export function coach(app: App, tab: string): string {
  const g = app.game, p = g.pier, day = p.day, n = g.canPour().cups; if (p.town === 0) {
    if (day === 1) { if (n < 6) return tab === 'stock' ? `${cash(p.cash)}, one table and a warm day. Buy enough for 15 cups, then open the gate.` : 'Good morning. This is your recipe. Leave it for now, and go and buy some stock.'; return tab === 'mix' ? 'The dials change what goes into every cup. Open the gate, and listen to what people think of it.' : 'That will do nicely. Open the gate when you are ready.'; }
    if (day === 2) return 'Cooler today. People want less ice when it is cool and more when it is hot. The ice is yours to set each morning.'; if (day === 3) return 'A hot one. Thirsty people pay more on a hot day. Try more ice, a higher price, and stock for a crowd.'; if (day === 4 && !g.count('bench') && g.knows('bench')) return 'You can build now. Tap Build, put something on the planks, and see who stops for it.';
  }
  const all = p.buildings.filter((b) => DEF[b.def].picks); if (all.length === 1 && !g.world.told.includes('picks')) { if (tab === 'stalls') { g.world.told.push('picks'); app.save(); } return 'Every stall asks you one question each morning. Look at the weather and the crowd, then choose under Stalls.'; }
  if (g.knows('posters') && !g.world.told.includes('bill')) return 'You have posters now. The right poster on the right day brings the right crowd. Look under Poster.'; if (g.knows('hand:nell') && !g.world.crew.length) return 'Someone is looking for work. Open the book at the top, and look under Crew.';
  if (g.knows('upgrades') && p.stats.levels === 0) return 'Tap anything on the pier that takes money, and you can make it better.'; return '';
}

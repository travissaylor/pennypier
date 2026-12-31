import { DEF } from '../src/sim/catalog.ts';
import type { Game } from '../src/sim/game.ts';

/** Everything that must be true of a pier, on any morning, whoever is playing. Throws with the town and the day when something is not. */
export function legal(g: Game): void {
  const p = g.pier, seen = new Set<string>(), must = (ok: boolean, what: string): void => { if (!ok) throw new Error(`${g.town.name}, day ${p.day}: ${what}`); };
  for (const [k, n] of Object.entries({ cash: p.cash, slate: p.slate, name: p.name, ice: p.ice, sugar: p.sugar, cups: p.cups, lemons: Math.min(...p.lemons), price: p.price })) must(Number.isFinite(n) && n >= 0, `${k} is ${n}`);
  must(p.name <= 99, 'the name is too good'); must(Number.isInteger(p.cash), `a broken cent: ${p.cash}`); must(p.buildings.filter((b) => b.def === 'stand').length === 1, 'the stand is gone'); must(p.halves <= g.town.stretches.length * 2, 'too much pier'); must(p.prizes <= g.town.stretches.length, 'too many milestones');
  for (const b of p.buildings) {
    const d = DEF[b.def]; must(!!d, `what is a ${b.def}?`); must(b.level >= 1 && b.level <= 3, `${b.def} at level ${b.level}`); must(b.bay >= 0 && b.bay + d.bays <= g.bays, `${b.def} stands off the pier`);
    for (let i = 0; i < d.bays; i++) { const k = `${b.side}/${b.bay + i}`; must(!seen.has(k), `two things at ${k}`); seen.add(k); }
    if (d.picks) must(d.picks.some((q) => q.id === b.pick), `${b.def} is set to ${b.pick}`);
  }
  const hands = p.buildings.map((b) => b.hand).filter(Boolean); must(new Set(hands).size === hands.length, 'a helper is in two places'); const t = g.goals(); must(!!t.now.text && !!t.next.text && !!t.dream.text, 'no goal to show');
}

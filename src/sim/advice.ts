import { BAY, DEF, earns, isRide, type Def } from './catalog.ts';
import type { Placed } from './day.ts';
import type { Game } from './game.ts';

export interface Spot { side: -1 | 1; bay: number }
const mid = (id: string, bay: number): number => (bay + DEF[id].bays / 2) * BAY;
/** How far a thing reaches along the pier, in meters, and what it carries. */
export function reach(id: string): { r: number; what: 'light' | 'litter' | 'shade' | 'lee' | 'smell' | 'noise' | 'pretty' } | null { const d = DEF[id]; if (id === 'lamp') return { r: 7.5, what: 'light' }; if (id === 'bin') return { r: 8, what: 'litter' }; if (id === 'shade') return { r: 4, what: 'shade' }; if (id === 'screen') return { r: 5, what: 'lee' }; if (d.smell) return { r: d.smell, what: 'smell' }; if (d.noise) return { r: d.noise, what: 'noise' }; if (d.beauty) return { r: d.beauty, what: 'pretty' }; return null; }
/** What standing here would mean, in a sentence or two. The worst news comes first. */
export function advice(g: Game, id: string, s: Spot, skip = 0): { bad: string[]; good: string[] } {
  const d = DEF[id], z = mid(id, s.bay), L = g.pier.buildings.filter((b) => b.id !== skip), away = (b: Placed): number => Math.abs(g.mid(b) - z), near = (f: (x: Def) => boolean, r: (x: Def) => number): Placed | undefined => L.filter((b) => f(DEF[b.def]) && away(b) <= r(DEF[b.def])).sort((a, b) => away(a) - away(b))[0], name = (b: Placed): string => `the ${DEF[b.def].name.toLowerCase()}`, bad: string[] = [], good: string[] = [];
  const m = (b: Placed): string => `${Math.max(1, Math.round(away(b)))} m`;
  if (id === 'fry') { const q = near((x) => (x.queasy ?? 0) >= 30, () => 9); if (q) bad.push(`Too close to ${name(q)}. The smell will turn dizzy stomachs.`); }
  if (isRide(d) && (d.queasy ?? 0) >= 30) { const q = near((x) => !!x.smell, (x) => x.smell!); if (q) bad.push(`${name(q)[0].toUpperCase()}${name(q).slice(1)} is ${m(q)} away. Dizzy people should not smell frying.`); }
  if (d.noise) { const q = near((x) => !!x.calm, () => d.noise! + 1); if (q) bad.push(`Loud. ${name(q)[0].toUpperCase()}${name(q).slice(1)} is only ${m(q)} away.`); }
  if (d.calm) { const q = near((x) => !!x.noise, (x) => x.noise! + 1); if (q) bad.push(`${name(q)[0].toUpperCase()}${name(q).slice(1)} is ${m(q)} away, and loud.`); else if (id === 'bench') good.push('A quiet place to sit.'); }
  if (d.tall && !near((x) => x.id === 'screen', () => 5)) good.push('A gale will shut it unless there is a windbreak close by.');
  if (id === 'screen') { const q = near((x) => !!x.tall, () => 5); if (q) good.push(`Keeps ${name(q)} open in a gale.`); else bad.push('Nothing tall is close enough to shelter.'); }
  if (id === 'lamp') { const n = L.filter((b) => earns(DEF[b.def]) && away(b) <= 7.5).length, o = L.filter((b) => b.def === 'lamp' && away(b) < 5).length; if (o) bad.push('Another lamp already lights this part.'); else good.push(n ? `Lights ${n === 1 ? 'one stall' : `${n} stalls`} and the walk between.` : 'Lights seven meters each way.'); const k = L.filter((b) => b.def === 'lamp').length; if (k < 2) good.push('With three lamps, the pier stays open until ten.'); }
  if (id === 'bin') { const n = L.filter((b) => DEF[b.def].shelf === 'food' && away(b) <= 8).length; if (L.some((b) => b.def === 'bin' && away(b) < 6)) bad.push('Another bin is close by.'); else good.push(n ? `Catches litter from ${n === 1 ? 'one food stall' : `${n} food stalls`}.` : 'Catches litter for eight meters each way.'); }
  if (id === 'flowers') { const n = L.filter((b) => (b.def === 'bench' || b.def === 'photo') && away(b) <= 4).length; good.push(n ? 'Makes the seat or the picture beside it prettier.' : 'People smile at it, and slow down.'); }
  if (id === 'photo') { if (near((x) => !!x.beauty, () => 5)) good.push('A pretty spot, so a pretty picture.'); else bad.push('It would do better beside flowers or something pretty.'); }
  if (id === 'scope' || id === 'lantern') { if (z > g.bays * BAY * 0.66) good.push('A fine view from here.'); else if (id === 'scope') bad.push('The view is better toward the end.'); }
  if (earns(d) && !d.landmark && !d.smell && z > 16) good.push('Far out. People come this far only if something draws them.'); else if (earns(d) && z < 7) good.push('Near the gate, where everyone walks past.');
  if (d.smell && !bad.length) good.push('The smell carries, and people follow it.'); if (d.landmark && z > 12) good.push('People see it from the beach, and walk out past everything else.'); return { bad, good };
}
/** A sensible place to begin with. The player can move it anywhere. */
export function suggest(g: Game, id: string, skip = 0): Spot | null {
  const d = DEF[id], L = g.bays * BAY, spots = g.spots(id, skip); if (!spots.length) return null; const B = g.pier.buildings.filter((b) => b.id !== skip), near = (z: number, f: (x: Def) => boolean): number => Math.min(99, ...B.filter((b) => f(DEF[b.def])).map((b) => Math.abs(g.mid(b) - z)));
  const score = (s: Spot): number => { const z = mid(id, s.bay); let v = -advice(g, id, s, skip).bad.length * 6; if (d.shelf === 'ease') { v += Math.min(id === 'lamp' ? 9 : 12, near(z, (x) => x.id === id)); if (id === 'bin') v -= Math.min(6, near(z, (x) => x.shelf === 'food')); if (id === 'scope') v += z * 0.6; if (id === 'screen') v -= Math.min(9, near(z, (x) => !!x.tall)) * 2; } else if (d.landmark || isRide(d)) v += Math.min(z, L * 0.75) * 0.12; else v -= Math.abs(z - Math.min(L * 0.4, 9)) * 0.12; return v - s.bay * 0.001 + (s.side > 0 ? 0.05 : 0); };
  return spots.map((s) => [score(s), s] as const).sort((a, b) => b[0] - a[0])[0][1];
}

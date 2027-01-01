import { KIND, type Kind, type PerKind, KINDS } from './kinds.ts';
import { clamp, mix, Rng } from './rng.ts';

export interface Recipe { lemon: number; sugar: number; ice: number; extra: string }
export type Goods = 'lemons' | 'sugar' | 'ice' | 'cups';
export const GOODS: Goods[] = ['lemons', 'sugar', 'ice', 'cups'];
/** Pack sizes and what they cost on an ordinary day. The bigger the pack, the better the price. */
export const PACKS: Record<Goods, [number, number][]> = { lemons: [[10, 80], [40, 260], [160, 890]], sugar: [[10, 40], [40, 130], [160, 440]], ice: [[25, 22], [100, 70], [400, 230]], cups: [[25, 50], [100, 160], [400, 520]] };
export const GOODS_NAME: Record<Goods, string> = { lemons: 'Lemons', sugar: 'Sugar', ice: 'Ice', cups: 'Cups' };
/** One jug pours this many cups. Lemons and sugar are per jug, ice is per cup. */
export const JUG = 10;

export interface Extra { id: string; name: string; cost: number; hint: string; from: string }
export const EXTRAS: Extra[] = [
  { id: '', name: 'Plain', cost: 0, hint: 'Nothing but the lemons.', from: '' },
  { id: 'mint', name: 'Mint', cost: 3, hint: 'Cooling. It shines above 82°.', from: 'Nana Bellweather' },
  { id: 'berry', name: 'Bramble', cost: 5, hint: 'Pink and sweet. Children, families and day-trippers.', from: 'Ambrose Thistle' },
  { id: 'ginger', name: 'Ginger', cost: 4, hint: 'Warming on a cool or windy day, and it settles a stomach.', from: 'Captain Brine' },
  { id: 'salt', name: 'Sea salt', cost: 1, hint: 'Odd, and right. For anglers, and for days above 90°.', from: 'Gus Hallow' },
  { id: 'honey', name: 'Heather honey', cost: 6, hint: 'Old-timers and anglers close their eyes when they drink it.', from: 'Mags Perrow' },
  { id: 'lavender', name: 'Lavender', cost: 6, hint: 'Couples, and anyone out for the evening.', from: 'Iris and Jonah' },
  { id: 'chili', name: 'Chili', cost: 3, hint: 'Teenagers will not shut up about it.', from: 'Roz Tarn' },
  { id: 'cucumber', name: 'Cucumber', cost: 3, hint: 'Clean and green. Old-timers and couples on a warm day.', from: 'the allotments' },
  { id: 'cherry', name: 'Black cherry', cost: 5, hint: 'Teenagers and children, and it stains.', from: 'the orchard' },
  { id: 'cinnamon', name: 'Cinnamon', cost: 4, hint: 'Made for the kettle. Everyone likes it below 68°.', from: 'the bakery' },
  { id: 'smoke', name: 'Smoked lemon', cost: 7, hint: 'For fog and long nights.', from: 'Foghorn Point' },
  { id: 'blossom', name: 'Orange blossom', cost: 8, hint: 'Day-trippers write home about it.', from: 'Cinder Cove' },
];
export const EXTRA: Record<string, Extra> = Object.fromEntries(EXTRAS.map((e) => [e.id, e]));

export interface Sip { temp: number; wind: number; fog: boolean; dark: boolean; kettle: boolean }
/** Is this recipe served hot? That needs the kettle, no ice and a cool day. */
export const isHot = (r: Recipe, s: Sip): boolean => s.kettle && r.ice === 0 && s.temp < 68;
/** What one kind of visitor would call perfect today. */
export function ideal(k: Kind, s: Sip): { lemon: number; sugar: number; ice: number } {
  const d = KIND[k], hot = clamp((s.temp - 72) / 20, -1, 1.3);
  return { lemon: clamp(d.lemon + hot * 0.7, 1, 9), sugar: clamp(d.sugar - hot * 1.1, 1, 9), ice: clamp((s.temp - 57) / 7, 0, 6) };
}
export type Flaw = '' | 'sour' | 'sweet' | 'weak' | 'strong' | 'warm' | 'icy';
export interface Taste { q: number; flaw: Flaw }
/** How good the lemonade is for one kind of visitor, from about 0.15 to 1.5, and what is wrong with it. */
export function taste(r: Recipe, k: Kind, s: Sip): Taste {
  const i = ideal(k, s), hot = isHot(r, s), dl = r.lemon - i.lemon, ds = r.sugar - i.sugar, di = hot ? 0 : r.ice - i.ice;
  const d2 = (dl / 2.3) ** 2 + (ds / 2.3) ** 2 + (di / 1.9) ** 2; let q = 0.14 + 1.08 * Math.exp(-d2 / 2);
  q += (r.extra ? extra(r.extra, k, s) : 0) * Math.min(1, q); if (hot) q *= 1.12;
  let flaw: Flaw = '', worst = 1.3;
  const say = (f: Flaw, by: number) => { if (by > worst) { worst = by; flaw = f; } };
  say('warm', -di * 1.15); say('icy', di * 1.05); say('sour', dl - ds > 0 ? (dl - ds) * 0.72 : 0); say('sweet', ds - dl > 0 ? (ds - dl) * 0.72 : 0); say('weak', -(dl + ds) * 0.6); say('strong', (dl + ds) * 0.6);
  return { q: Math.max(0.12, q), flaw };
}
function extra(id: string, k: Kind, s: Sip): number {
  switch (id) {
    case 'mint': return s.temp >= 82 ? 0.26 : s.temp >= 75 ? 0.1 : -0.12;
    case 'berry': return { kid: 0.32, family: 0.27, tripper: 0.22, teen: 0.1, couple: 0.05, elder: -0.12, angler: -0.22 }[k];
    case 'ginger': return s.temp < 68 || s.wind >= 2 ? 0.3 : -0.08;
    case 'salt': return (k === 'angler' ? 0.3 : -0.04) + (s.temp >= 90 ? 0.24 : 0);
    case 'honey': return { elder: 0.36, angler: 0.3, couple: 0.1, family: 0.04, tripper: 0.04, kid: 0, teen: -0.14 }[k];
    case 'lavender': return (k === 'couple' ? 0.3 : k === 'elder' ? 0.14 : k === 'tripper' ? 0.1 : -0.1) + (s.dark ? 0.18 : 0);
    case 'chili': return { teen: 0.44, tripper: 0.16, couple: 0.02, angler: 0.08, family: -0.24, elder: -0.24, kid: -0.3 }[k];
    case 'cucumber': return { elder: 0.24, couple: 0.22, tripper: 0.12, angler: 0.02, family: 0.02, teen: -0.08, kid: -0.2 }[k] + (s.temp >= 78 ? 0.08 : -0.06);
    case 'cherry': return { teen: 0.32, kid: 0.3, tripper: 0.1, family: 0.1, couple: 0.08, elder: -0.14, angler: -0.16 }[k];
    case 'cinnamon': return s.temp < 68 ? (s.kettle ? 0.34 : 0.22) : s.dark ? 0.06 : -0.1;
    case 'smoke': return (s.fog ? 0.34 : 0) + (s.dark ? 0.18 : -0.04);
    case 'blossom': return { tripper: 0.36, couple: 0.18, family: 0.06, elder: 0.06, teen: -0.06, kid: 0, angler: -0.16 }[k];
  }
  return 0;
}
/** The average over a crowd. */
export function crowdTaste(r: Recipe, share: PerKind, s: Sip): number { let q = 0, w = 0; for (const k of KINDS) { q += taste(r, k, s).q * share[k]; w += share[k]; } return w ? q / w : 0; }
/** The recipe that suits a crowd best, by looking. Computer players and helpers use it. */
export function bestRecipe(share: PerKind, s: Sip, extras: readonly string[]): Recipe {
  let best: Recipe = { lemon: 5, sugar: 5, ice: 2, extra: '' }, top = -1;
  let l = 0, u = 0, w = 0; for (const k of KINDS) { const i = ideal(k, s); l += i.lemon * share[k]; u += i.sugar * share[k]; w += share[k]; }
  const L = Math.round(l / (w || 1)), S = Math.round(u / (w || 1)), I = Math.round(clamp((s.temp - 57) / 7, 0, 6));
  for (const x of ['', ...extras]) for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const ice of s.kettle && s.temp < 68 ? [I, 0] : [I]) {
    const r = { lemon: clamp(L + a, 1, 9), sugar: clamp(S + b, 1, 9), ice, extra: x }, q = crowdTaste(r, share, s) - (EXTRA[x].cost / 100) * 0.5; if (q > top) { top = q; best = r; }
  }
  return best;
}
/** What a cup is worth to an ordinary visitor on this kind of day, before taste, in cents. */
export function cupWorth(s: Sip, hot: boolean): number { return 64 * (hot ? clamp(1.5 - (s.temp - 48) / 34, 0.5, 1.5) : clamp(0.55 + (s.temp - 55) / 50, 0.5, 1.6)); }

/** Prices at the market move from day to day. */
export function market(seed: number, day: number): Record<Goods, number> & { oyster: number } {
  const r = new Rng(mix(seed, day, 313)), m = (a: number, b: number) => Math.round((1 + r.range(-a, b)) * 20) / 20;
  if (day <= 2) return { lemons: 1, sugar: 1, ice: 1, cups: 1, oyster: 1 };
  return { lemons: m(0.32, 0.5), sugar: m(0.2, 0.25), ice: m(0.12, 0.2), cups: m(0.1, 0.1), oyster: m(0.3, 0.45) };
}
export const packCost = (g: Goods, size: number, rate: number): number => { const base = PACKS[g][size][1] * rate; return Math.max(1, Math.round(base)); };
/** The cheapest set of packs that holds at least n. */
export function buyFor(g: Goods, n: number, rate: number): { packs: [number, number, number]; got: number; cost: number } {
  const p = PACKS[g]; let best = { packs: [0, 0, 0] as [number, number, number], got: 0, cost: Infinity }; if (n <= 0) return { packs: [0, 0, 0], got: 0, cost: 0 };
  for (let c = 0; c <= Math.ceil(n / p[2][0]); c++) for (let b = 0; b <= 4; b++) {
    const left = n - c * p[2][0] - b * p[1][0], a = Math.max(0, Math.ceil(left / p[0][0])); if (a > 4 && b < 4) continue;
    const got = a * p[0][0] + b * p[1][0] + c * p[2][0], cost = a * packCost(g, 0, rate) + b * packCost(g, 1, rate) + c * packCost(g, 2, rate); if (got >= n && cost < best.cost) best = { packs: [a, b, c], got, cost };
  }
  return best;
}

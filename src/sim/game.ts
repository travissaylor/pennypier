import { BAY, CATALOG, DEF, earns, HALF, isRide, OYSTERS, usd, type Bait, type Ctx, type Def } from './catalog.ts';
import { AWARDS } from './awards.ts';
import { isClosed, test, trackCost, PIECE, type Plot, type Ride } from './coaster.ts';
import { crowdOf, Day, lampsOf, LEVEL, type Act, type DayIn, type Guest, type HandSkill, type Placed, type Report, type Stance, type Thought } from './day.ts';
import { HAND, HANDS } from './hands.ts';
import { HAPPENING, HAPPENINGS, type Happening, type Prep } from './happenings.ts';
import { KEEPSAKE, KEEPSAKES } from './keepsakes.ts';
import { each, KIND, KINDS, type PerKind } from './kinds.ts';
import { bestRecipe, buyFor, cupWorth, EXTRA, GOODS, isHot, JUG, market, packCost, PACKS, type Goods, type Recipe, type Sip } from './lemonade.ts';
import { bend, plainMods, type Mods } from './mods.ts';
import { PARCELS, QUIET } from './parcels.ts';
import { freshness, POSTER, type Has } from './posters.ts';
import { localOf, REGULARS, type Chapter, type Regular } from './regulars.ts';
import { clamp, mix, Rng } from './rng.ts';
import { townAt, type Goal, type Town } from './towns.ts';
import { forecastOf, isWet, weatherOn, type Forecast, type Weather } from './weather.ts';

export interface Stats { cups: number; cupsDay: number; takeDay: number; guestsDay: number; ridesDay: number; kinds: PerKind; posters: string[]; hits: string[]; sold: Record<string, number>; happyDays: number; fineRun: number; played: string[]; catches: number; windy: number; foggy: number; dearCups: number; through: number; took: number; guests: number; levels: number; best: number }
export interface Hap { id: string; start: number; prep: string; told: boolean }
export interface PierState {
  town: number; seed: number; day: number; cash: number; slate: number; name: number; halves: number; prizes: number; buildings: Placed[]; nextId: number; post: number;
  lemons: number[]; sugar: number; ice: number; cups: number; recipe: Recipe; price: number; stance: Stance; poster: string; posterLog: string[]; order: { on: boolean; cups: number; follow: boolean };
  broken: number[]; works: string[]; track: string; draft: string; trackName: string; trackPaint: number; rungs: string[]; hap: Hap | null; hapNext: number; hapLog: string[]; stats: Stats; takings: number[]; fish: number; last: Report | null; done: boolean; /** The day this stretch began. */ since: number;
}
export interface RegState { ch: number; met: number; since: number; prog: number; ready: boolean }
export interface Life { days: number; cups: number; took: number; guests: number; rides: number; sick: number; catches: number; swept: number; shooed: number; mended: number; bells: number; helloes: number; wins: number; broke: number; slates: number; soldOuts: number; hits: Record<string, number>; perfect: number; undone: number; moved: number; storms: number; rode: number; kindest: number; towns: number; visits: number; extras: string[]; odd: string[] }
export interface World { v: 1; seed: number; piers: PierState[]; at: number; known: string[]; seen: string[]; keepsakes: Record<string, number>; offer: string[]; regs: Record<string, RegState>; awards: Record<string, number>; crew: string[]; flags: string[]; wonders: string[]; paints: string[]; fresh: string[]; life: Life; phase: 'morning' | 'evening'; run: { t: number; acts: [number, Act][] } | null; coast: number; told: string[]; /** How many parcels have come from the town, and how many mornings have passed since anything was new. */ parcels: number; quiet: number }

/** Something that happened, for the evening card, the ceremony and the log of new things. */
export type News = { k: 'unlock'; id: string } | { k: 'rung'; goal: Goal } | { k: 'prize'; goal: Goal; stretch: number } | { k: 'story'; reg: string; ch: number; done: boolean } | { k: 'meet'; reg: string } | { k: 'award'; id: string } | { k: 'happen'; id: string; what: 'soon' | 'now' | 'over'; first?: boolean } | { k: 'storm'; planks: number } | { k: 'jug'; prize: number; cash: number } | { k: 'coast' } | { k: 'slate' } | { k: 'parcel'; n: number };
/** Something the player has not seen before. */
const isNew = (n: News): boolean => n.k === 'unlock' || n.k === 'meet' || n.k === 'story' || n.k === 'prize' || n.k === 'parcel' || n.k === 'coast' || (n.k === 'happen' && !!n.first);
export interface Evening { report: Report; wages: number; net: number; nameFrom: number; nameTo: number; news: News[]; lesson: string; before: number; stockLeft: { lemons: number; ice: number; sugar: number; cups: number }; hit: boolean | null; paid: number; helpers: { id: number; wage: number }[]; /** How much of this evening the player has already been shown. */ seen?: number; told?: number }

export const WORKS: Record<string, { name: string; cost: number; about: string; does: string }> = {
  icebox: { name: 'Icebox', cost: usd(18), about: 'Zinc, sawdust and a good lid.', does: 'Two thirds of your ice lasts the night.' },
  kettle: { name: 'Copper kettle', cost: usd(55), about: 'For days when nobody wants anything cold.', does: 'With no ice on a day under 68\u00b0, your lemonade is served hot.' },
  barometer: { name: 'Brass barometer', cost: usd(110), about: 'Tap it twice, for luck.', does: 'Forecasts are surer.' },
  press: { name: 'Lemon press', cost: usd(190), about: 'Cast iron. Mind your thumb.', does: 'Every jug takes a fifth fewer lemons.' },
  tram: { name: 'Pier tram', cost: usd(2400), about: 'An open car on a single rail. Hop on, hop off.', does: 'People reach the far end quickly, and get back again.' },
  illumination: { name: 'Grand Illumination', cost: usd(9500), about: 'One thousand bulbs, strung from the gate to the head.', does: 'The whole pier, lit from end to end. It draws a crowd every evening after.' },
};
export const PAINTS: { id: string; name: string; a: number; b: number; c: number }[] = [
  { id: '', name: 'As it came', a: 0, b: 0, c: 0 }, { id: 'coral', name: 'Faded coral', a: 0xe07a5f, b: 0xf6e7c8, c: 0x3f7f77 }, { id: 'sea', name: 'Sea green', a: 0x5fa79a, b: 0xf6e7c8, c: 0xe0a23c }, { id: 'sky', name: 'Washed blue', a: 0x6f9fbd, b: 0xf6e7c8, c: 0xc8553d },
  { id: 'candy', name: 'Candy stripe', a: 0xe58aa0, b: 0xfff3ea, c: 0x6fb7a8 }, { id: 'signal', name: 'Signal red', a: 0xb93a34, b: 0xfaf3e3, c: 0x27405e }, { id: 'navy', name: 'Ferry navy', a: 0x2c4a6e, b: 0xf3e9d2, c: 0xe0a23c }, { id: 'council', name: 'Council green', a: 0x4f6f55, b: 0xe9e2c9, c: 0xb08a3c }, { id: 'docks', name: 'Dock rust', a: 0xa8552f, b: 0xf0dfc0, c: 0x35566b }, { id: 'peach', name: 'Four in the afternoon', a: 0xf0a56e, b: 0xfff0dc, c: 0x7a5a86 },
  { id: 'meadow', name: 'Bee meadow', a: 0x8bab5a, b: 0xfdf2c4, c: 0xd9728a }, { id: 'dusk', name: 'Nine minutes', a: 0x8a6aa8, b: 0xffe3c9, c: 0xe8895b }, { id: 'deep', name: 'Whale song', a: 0x245a70, b: 0xdcefe8, c: 0xe9b44c }, { id: 'mint', name: "Clement's nap", a: 0x9bcdb4, b: 0xfffaf0, c: 0xe58a6a }, { id: 'neon', name: 'Bad idea', a: 0xf0506e, b: 0xfff36b, c: 0x2bb7c4 },
  { id: 'butter', name: 'Churned butter', a: 0xf0cf7a, b: 0xfffaf0, c: 0x5b7f8c }, { id: 'rhubarb', name: 'Rhubarb and custard', a: 0xd96a78, b: 0xf7e3a1, c: 0x6f8f5c }, { id: 'slate', name: 'Wet slate', a: 0x5a6872, b: 0xe6ebe6, c: 0xd98b4a }, { id: 'plum', name: 'Windfall plum', a: 0x74476b, b: 0xf6dfc6, c: 0xc9a13b }, { id: 'moon', name: 'Three in the morning', a: 0x3a4a78, b: 0xe9ecf4, c: 0xb9c7dd },
];
/** The builders know you after the first pier, and charge less. */
const AGAIN = 0.75;
const START_PAINTS = ['', 'coral', 'sea', 'sky'];
const zeroStats = (): Stats => ({ cups: 0, cupsDay: 0, takeDay: 0, guestsDay: 0, ridesDay: 0, kinds: each(() => 0), posters: [], hits: [], sold: {}, happyDays: 0, fineRun: 0, played: [], catches: 0, windy: 0, foggy: 0, dearCups: 0, through: 0, took: 0, guests: 0, levels: 0, best: 0 });

function newPier(town: Town, seed: number, float: number): PierState {
  const first = town.at === 0;
  return {
    town: town.at, seed: mix(seed, town.at, 1), day: 1, cash: town.cash + float, slate: 0, name: first ? 30 : 38, halves: first ? 1 : 2, prizes: 0, post: 1, nextId: 2, buildings: [{ id: 1, def: 'stand', side: 1, bay: town.twists.some((t) => t.id === 'ferry') ? 5 : 1, level: 1, pick: '', hand: null, paint: 0, day: -9, paid: 0 }],
    lemons: first ? [0] : [20], sugar: first ? 0 : 20, ice: 0, cups: first ? 0 : 40, recipe: { lemon: 4, sugar: 4, ice: 2, extra: '' }, price: 45, stance: 'fair', poster: 'plain', posterLog: [], order: { on: false, cups: 40, follow: false }, broken: [], works: [], track: '', draft: '', trackName: 'The Unnamed', trackPaint: 0, rungs: [], hap: null, hapNext: first ? 8 : 4 + (seed % 3), hapLog: [], stats: zeroStats(), takings: [], fish: 0, last: null, done: false, since: 0,
  };
}
export function newWorld(seed: number): World {
  return { v: 1, seed, piers: [newPier(townAt(0, seed), seed, 0)], at: 0, known: ['stand'], seen: [], keepsakes: {}, offer: [], regs: {}, awards: {}, crew: [], flags: [], wonders: [], paints: [...START_PAINTS], fresh: [], phase: 'morning', run: null, coast: 0, told: [], parcels: 0, quiet: 0, life: { days: 0, cups: 0, took: 0, guests: 0, rides: 0, sick: 0, catches: 0, swept: 0, shooed: 0, mended: 0, bells: 0, helloes: 0, wins: 0, broke: 0, slates: 0, soldOuts: 0, hits: {}, perfect: 0, undone: 0, moved: 0, storms: 0, rode: 0, kindest: 0, towns: 0, visits: 0, extras: [], odd: [] } };
}

/** The whole game: one world, all its piers, and everything a player can do outside a running day. */
export class Game {
  town!: Town; news: News[] = []; lastHit = false; baitRight = false; private rideCache: { track: string; ride: Ride } | null = null;
  constructor(readonly world: World) { this.town = townAt(world.piers[world.at].town, world.seed); }
  get pier(): PierState { return this.world.piers[this.world.at]; }
  get bays(): number { return this.pier.halves * HALF; }
  /** How many goals open the way to the last one. One may always be left out, and two when a stretch has taken a month. */
  get enough(): number { const p = this.pier; return this.town.stretches[this.stretch].rungs.length - (p.day - p.since > 30 ? 2 : 1); }
  get stretch(): number { return Math.min(this.town.stretches.length - 1, this.pier.prizes); }
  knows(id: string): boolean { return this.world.known.includes(id); }

  // ---- What bends the rules here and now ----

  mods(day = this.pier.day): Mods {
    const m = plainMods(), p = this.pier; for (const [id, n] of Object.entries(this.world.keepsakes)) bend(m, KEEPSAKE[id].mods, n);
    if (p.town) m.build *= AGAIN; for (const t of this.town.twists) { if (t.mods) bend(m, t.mods); if (t.week) m.heads *= t.week[(day - 1) % 7]; }
    const h = this.happening(day); if (h) { if (h.h.mods) bend(m, h.h.mods); if (h.prep.mods) bend(m, h.prep.mods); }
    if (p.works.includes('icebox')) m.iceKeep += 0.67; if (p.works.includes('barometer')) m.sharp += 1; if (p.works.includes('illumination')) { m.heads *= 1.12; m.mood += 3; } m.iceKeep = Math.min(1, m.iceKeep);
    m.goods *= 1; return m;
  }
  /** What is on today, if anything, and how the player got ready for it. */
  happening(day = this.pier.day): { h: Happening; prep: Prep; i: number } | null {
    const q = this.pier.hap; if (!q) return null; const h = HAPPENING[q.id], i = day - q.start; if (i < 0 || i >= h.len) return null; return { h, prep: h.preps.find((x) => x.id === q.prep) ?? h.preps[h.preps.length - 1], i };
  }
  get whaleDay(): boolean { return this.happening()?.h.id === 'whale'; }
  private bent(w: Weather, day: number): Weather { const h = this.happening(day); return h?.h.weather ? h.h.weather(w, h.i) : w; }
  weather(day = this.pier.day): Weather { return this.bent(weatherOn(this.pier.seed, day, this.town.climate), day); }
  forecast(ahead = 0): Forecast {
    const day = this.pier.day + ahead, f = forecastOf(this.pier.seed, day, ahead, this.town.climate, this.mods().sharp), q = this.pier.hap; if (this.pier.town > 0 && day <= 3) Object.assign(f, forecastOf(this.pier.seed, day + 50, ahead, this.town.climate));
    if (q && q.told) { const b = this.bent(f, day); if (b !== f) return { ...b, sure: 'sure' }; } return f;
  }
  biting(day = this.pier.day): Bait { const w = this.weather(day), r = new Rng(mix(this.pier.seed, day, 61)), like: Bait = w.wind >= 2 ? 'squid' : w.parts[0] === 'fog' || w.parts[0] === 'cloud' || w.parts[0] === 'rain' ? 'shrimp' : 'worms'; return r.chance(0.86) ? like : r.pick(['worms', 'shrimp', 'squid'] as const); }
  rates(day = this.pier.day): Record<Goods, number> & { oyster: number } { const m = this.mods(day), k = market(this.pier.seed, day); return { lemons: k.lemons * m.lemons * m.goods, sugar: k.sugar * m.sugar * m.goods, ice: k.ice * m.ice * m.goods, cups: k.cups * m.goods, oyster: k.oyster * m.goods }; }
  has(): Has { const b = this.pier.buildings, ids = new Set(b.map((x) => x.def)); let thrill = 0, gentle = 0, indoor = 0, pretty = 0; for (const x of b) { const d = DEF[x.def]; if (isRide(d) && (d.thrill ?? 0) >= 40) thrill += x.def === 'coaster' ? this.thrill() : d.thrill!; if ((isRide(d) && (d.thrill ?? 0) <= 34) || ['hoopla', 'kite', 'ices'].includes(x.def)) gentle++; if (d.indoor) indoor++; if ((d.beauty ?? 0) >= 5) pretty++; } return { ids, lamps: lampsOf(b), benches: this.count('bench'), thrill, gentle, indoor, pretty }; }
  /** How well a poster would go: weather, how fresh it is, and whether the pier can back it up. */
  posterFit(id: string, w: Weather): { suit: number; fresh: number; ready: boolean; all: number } { const p = POSTER[id], ready = p.ready(this.has()), suit = p.suits(w), fresh = freshness(id, this.pier.posterLog); return { suit, fresh, ready, all: suit * fresh * (ready ? 1 : 0.12) }; }
  brings(w: Weather, id = this.pier.poster, day = this.pier.day): PerKind { const f = this.posterFit(id, w), fit = f.all * this.mods(day).poster * 1.12, P = POSTER[id], h = this.happening(day), old = f.fresh < 0.3 ? 0.92 : 1; return each((k) => { const m = P.brings[k] ?? 1; let x = (m > 1 ? 1 + (m - 1) * fit : m) * old; if (h) x *= (h.h.brings?.[k] ?? 1) * (h.prep.brings?.[k] ?? 1); return x; }); }
  posterCost(id: string): number { return Math.round((this.usual() * POSTER[id].cost) / 25) * 25; }
  /** An ordinary day's takings lately, for scaling costs to the size of the pier. */
  usual(): number { const t = this.pier.takings.slice(-6); if (!t.length) return this.pier.town ? usd(60) : usd(8); const s = [...t].sort((a, b) => a - b); return Math.max(usd(8), s[Math.floor(s.length / 2)]); }

  dayIn(w: Weather = this.weather(), poster = this.pier.poster): DayIn {
    const p = this.pier, m = this.mods(), r = this.rates(), t = this.thrillRide();
    const goods = { lemons: p.lemons.reduce((a, b) => a + b, 0), sugar: p.sugar, ice: p.ice, cups: p.cups };
    return { seed: p.seed, day: p.day, base: this.town.base, mix: this.mixToday(), weather: w, buildings: p.buildings.map((b) => ({ ...b })), bays: this.bays, broken: [...p.broken], name: p.name, recipe: { ...p.recipe }, price: p.price, stance: p.stance, brings: this.brings(w, poster), poster, post: p.post, stock: goods, rate: r, works: [...p.works], mods: m, guests: this.guests(), biting: this.biting(), track: t && t.ok ? { thrill: t.thrill, queasy: t.queasy, time: t.time, ok: true } : null, fish: p.fish, hands: HAND as Record<string, HandSkill> };
  }
  private mixToday(): PerKind { return this.town.mix; }
  /** Who is expected today, by the forecast. */
  crowd(f: Weather = this.forecast(), poster = this.pier.poster): { heads: number; by: PerKind } { const i = this.dayIn(f, poster); return crowdOf(i, lampsOf(i.buildings)); }
  sip(w: Weather, dark = false): Sip { return { temp: w.temp - (dark ? 5 : 0), wind: w.wind, fog: w.parts[1] === 'fog', dark, kettle: this.pier.works.includes('kettle') }; }
  get extras(): string[] { return this.world.known.filter((k) => k.startsWith('extra:')).map((k) => k.slice(6)); }
  /** What an ordinary visitor in this crowd would pay for a decent cup. */
  fairCup(f: Weather = this.forecast()): number { const c = this.crowd(f), s = this.sip(f), lv = this.pier.buildings.find((b) => b.def === 'stand')?.level ?? 1; let free = 0; for (const k of KINDS) free += (c.by[k] / Math.max(1, c.heads)) * KIND[k].free; return cupWorth(s, isHot(this.pier.recipe, s)) * LEVEL.price[lv] * free * (0.84 + this.pier.name / 310) * this.mods().lemon * this.mods().worth * (this.pier.poster === 'lemon' ? 1.12 : this.pier.poster === 'penny' ? 1.25 : 1); }
  /** A guess at the cups a day like this would sell at an ordinary price. */
  guessCups(f: Weather = this.forecast(), poster = this.pier.poster): number { const c = this.crowd(f, poster), s = this.sip(f), hot = isHot(this.pier.recipe, s), taps = 1 + 0.55 * this.count('barrow'), far = 1 / (1 + this.bays / 60); return Math.max(8, Math.round(c.heads * 0.62 * clamp(cupWorth(s, hot) / 64, 0.5, 1.5) * (poster === 'lemon' ? 1.35 : 1) * Math.min(1.35, taps * (0.55 + 0.45 * far)))); }

  // ---- Stock ----

  /** How many cups today's stock can pour with this recipe, and what runs out first. */
  canPour(recipe = this.pier.recipe): { cups: number; first: Goods } {
    const p = this.pier, lem = p.lemons.reduce((a, b) => a + b, 0), L = Math.max(1, Math.round(recipe.lemon * (p.works.includes('press') ? 0.8 : 1))), by: [Goods, number][] = [['lemons', Math.floor(lem / L) * JUG], ['sugar', Math.floor(p.sugar / recipe.sugar) * JUG], ['ice', recipe.ice ? Math.floor(p.ice / recipe.ice) : 1e9], ['cups', p.cups]]; by.sort((a, b) => a[1] - b[1]); return { cups: by[0][1], first: by[0][0] };
  }
  needFor(cups: number, recipe = this.pier.recipe): Record<Goods, number> { const p = this.pier, jugs = Math.ceil(cups / JUG), L = Math.max(1, Math.round(recipe.lemon * (p.works.includes('press') ? 0.8 : 1))), lem = p.lemons.reduce((a, b) => a + b, 0); return { lemons: Math.max(0, jugs * L - lem), sugar: Math.max(0, jugs * recipe.sugar - p.sugar), ice: Math.max(0, cups * recipe.ice - p.ice), cups: Math.max(0, cups - p.cups) }; }
  stockCost(cups: number, recipe = this.pier.recipe): number { const n = this.needFor(cups, recipe), r = this.rates(); let c = 0; for (const g of GOODS) c += buyFor(g, n[g], r[g]).cost; return c; }
  buy(g: Goods, size: number): boolean { const p = this.pier, cost = packCost(g, size, this.rates()[g]); if (cost > p.cash) return false; p.cash -= cost; this.gain(g, PACKS[g][size][0]); return true; }
  private gain(g: Goods, n: number): void { const p = this.pier; if (g === 'lemons') p.lemons[0] = (p.lemons[0] ?? 0) + n; else p[g] += n; }
  /** Buys what is missing for this many cups, as far as the money goes. */
  stockFor(cups: number, recipe = this.pier.recipe): number {
    let n = cups; while (n > 0 && this.stockCost(n, recipe) > this.pier.cash) n -= Math.max(1, Math.ceil(n * 0.06)); if (n <= 0) return 0;
    const need = this.needFor(n, recipe), r = this.rates(); let spent = 0; for (const g of GOODS) { const b = buyFor(g, need[g], r[g]); this.gain(g, b.got); spent += b.cost; } this.pier.cash -= spent; return n;
  }
  /** Short of money for even a small day? The shop lets you have goods on the slate, and keeps a share of what you take until it is paid. */
  get broke(): boolean { return this.pier.cash < Math.min(usd(4), this.stockCost(20)) && this.canPour().cups < 12; }
  borrow(): number { const p = this.pier, n = Math.max(usd(10), Math.round(this.usual() * 0.35 / 100) * 100); p.cash += n; p.slate += Math.round(n * 1.25); p.name = Math.max(5, p.name - 2); this.world.life.slates++; return n; }

  // ---- Building ----

  count(def: string): number { let n = 0; for (const b of this.pier.buildings) if (b.def === def) n++; return n; }
  rides(): number { return new Set(this.pier.buildings.filter((b) => isRide(DEF[b.def]) && (b.def !== 'coaster' || this.thrill() > 0)).map((b) => b.def)).size; }
  kindsOwned(): number { return new Set(this.pier.buildings.map((b) => b.def)).size; }
  shelfKinds(s: string): number { return new Set(this.pier.buildings.filter((b) => DEF[b.def].shelf === s).map((b) => b.def)).size; }
  painted(): number { return this.pier.buildings.filter((b) => b.paint > 0).length; }
  thrillers(t: number): number { return this.pier.buildings.filter((b) => isRide(DEF[b.def]) && (b.def === 'coaster' ? this.thrill() : DEF[b.def].thrill!) >= t).length; }
  pickOf(def: string): string { return this.pier.buildings.find((b) => b.def === def)?.pick ?? ''; }
  find(id: number): Placed | undefined { return this.pier.buildings.find((b) => b.id === id); }
  mid(b: Placed): number { return (b.bay + DEF[b.def].bays / 2) * BAY; }
  soldToday(def: string, r: Report): number { let n = 0; for (const b of this.pier.buildings) if (b.def === def) n += r.by[b.id]?.sold ?? 0; return n; }
  gentleShare(): number { const r = this.pier.buildings.filter((b) => isRide(DEF[b.def]) && b.def !== 'coaster' && b.def !== 'wheel'); return r.length ? r.filter((b) => b.pick === 'gentle').length / r.length : 0; }
  outerScope(): number { let best = 0; for (const b of this.pier.buildings) if (b.def === 'scope') best = Math.max(best, this.mid(b) / (this.bays * BAY) >= 0.66 ? 1 : 0.5); return best; }
  quietBench(): number { const at = (r: (d: Def) => number | undefined, z: number) => { let s = 0; for (const b of this.pier.buildings) { const d = DEF[b.def], q = r(d); if (q) s += Math.max(0, 1 - Math.abs(this.mid(b) - z) / (q + 0.5)); } return s; }; let best = 0; for (const b of this.pier.buildings) if (b.def === 'bench') { const z = this.mid(b), ok = (at((d) => d.beauty, z) > 0.35 ? 0.5 : 0.2) + (at((d) => d.noise, z) < 0.3 ? 0.5 : 0.2); best = Math.max(best, ok); } return best; }
  price(def: string): number { const d = DEF[def]; return Math.max(100, Math.round((d.cost * this.mods().build * (1 + (d.shelf === 'ease' ? 0.12 : 0.6) * this.count(def))) / 100) * 100); }
  /** Where something may stand. Bays are counted from the beach. */
  free(def: string, side: -1 | 1, bay: number, skip = 0): boolean { const d = DEF[def]; if (bay < 0 || bay + d.bays > this.bays) return false; if (this.mods().oneSide && side === -1 && d.bays > 1) return false; for (const b of this.pier.buildings) if (b.id !== skip && b.side === side && b.bay < bay + d.bays && bay < b.bay + DEF[b.def].bays) return false; return true; }
  spots(def: string, skip = 0): { side: -1 | 1; bay: number }[] { const out: { side: -1 | 1; bay: number }[] = []; for (const side of [1, -1] as const) for (let bay = 0; bay < this.bays; bay++) if (this.free(def, side, bay, skip)) out.push({ side, bay }); return out; }
  why(def: string): string { const d = DEF[def]; if (!this.knows(def)) return 'Not yet'; if (d.max && this.count(def) >= d.max) return d.max === 1 ? 'You have one' : `You have ${d.max}`; if (!this.spots(def).length) return 'No room. Move or sell something'; if (this.pier.cash < this.price(def)) return 'Not enough money'; return ''; }
  build(def: string, side: -1 | 1, bay: number): Placed | null {
    if (this.why(def) || !this.free(def, side, bay)) return null; const p = this.pier, d = DEF[def], cost = this.price(def), b: Placed = { id: p.nextId++, def, side, bay, level: 1, pick: d.picks ? (isRide(d) ? 'lively' : d.picks[0].id) : '', hand: null, paint: 0, day: p.day + (this.world.phase === 'evening' ? 1 : 0), paid: cost };
    if (def === 'sweet') b.next = b.pick; p.cash -= cost; p.buildings.push(b); if (def === 'coaster' && !p.trackName) p.trackName = 'The Unnamed'; this.look(def); this.check(); return b;
  }
  move(id: number, side: -1 | 1, bay: number): boolean { const b = this.find(id); if (!b || !this.free(b.def, side, bay, id)) return false; if (b.side !== side || b.bay !== bay) this.world.life.moved++; b.side = side; b.bay = bay; this.check(); return true; }
  worthOf(b: Placed): number { const d = DEF[b.def]; let c = d.cost; for (let l = 2; l <= b.level; l++) c += this.upCost({ ...b, level: l - 1 }, true); return Math.round(c * 0.6); }
  /** What selling returns: everything if it was bought since the last day, or six tenths. */
  refund(b: Placed): number { return b.paid || this.worthOf(b); }
  sell(id: number): number { const p = this.pier, i = p.buildings.findIndex((b) => b.id === id); if (i < 0 || p.buildings[i].def === 'stand') return 0; const b = p.buildings[i], back = this.refund(b); if (b.paid) this.world.life.undone++; p.buildings.splice(i, 1); p.cash += back; if (b.def === 'coaster' && p.track) { p.cash += Math.round(trackCost(p.track) * 0.75); p.draft = p.track; p.track = ''; } if (p.post === id) p.post = 1; return back; }
  upCost(b: Placed, plain = false): number { const base = b.def === 'stand' ? [0, usd(30), usd(260)][b.level] ?? 0 : DEF[b.def].cost * [0, 0.85, 1.7][b.level]; return b.level >= 3 ? 0 : Math.round((base * (plain ? 1 : this.mods().build)) / 100) * 100; }
  canUp(b: Placed): boolean { const d = DEF[b.def]; return this.knows('upgrades') && b.level < 3 && (earns(d) || d.id === 'band') && d.id !== 'barrow'; }
  upgrade(id: number): boolean { const b = this.find(id); if (!b || !this.canUp(b)) return false; const c = this.upCost(b); if (c > this.pier.cash) return false; this.pier.cash -= c; b.level++; if (b.paid) b.paid += c; this.pier.stats.levels++; this.check(); return true; }
  halfCost(): number { const h = this.pier.halves, s = Math.floor(h / 2), t = this.town.stretches[s]; if (!t) return 0; return Math.round((t.cost * (this.pier.town === 0 && s === 0 ? 1 : h % 2 ? 0.62 : 0.5) * this.mods().build) / 100) * 100; }
  /** Why more pier cannot be built yet, or nothing if it can. */
  halfWhy(): string { const h = this.pier.halves, s = Math.floor(h / 2); if (s >= this.town.stretches.length) return 'The pier is finished'; if (this.pier.town === 0 && h === 1 && !this.knows('planks')) return 'Sell some lemonade first'; if (s > this.pier.prizes) return `First: ${this.town.stretches[this.stretch].prize.short}`; if (this.pier.cash < this.halfCost()) return 'Not enough money'; return ''; }
  extend(): boolean { if (this.halfWhy()) return false; this.pier.cash -= this.halfCost(); this.pier.halves++; this.check(); return true; }
  work(id: string): boolean { const w = WORKS[id], p = this.pier, c = this.workCost(id); if (!w || !this.knows(id) || p.works.includes(id) || p.cash < c) return false; p.cash -= c; p.works.push(id); this.check(); return true; }
  workCost(id: string): number { return Math.round((WORKS[id].cost * this.mods().build) / 100) * 100; }
  mendCost(): number { return Math.round(this.pier.broken.length * Math.max(60, this.usual() * 0.028)); }
  mend(): boolean { const c = this.mendCost(); if (!c || c > this.pier.cash) return false; this.pier.cash -= c; this.pier.broken = []; return true; }
  setPick(id: number, pick: string): boolean { const b = this.find(id); if (!b || !DEF[b.def].picks?.some((q) => q.id === pick)) return false; if (b.def === 'sweet') b.next = pick; else b.pick = pick; return true; }
  paint(id: number, paint: number): boolean { const b = this.find(id); if (!b || !PAINTS[paint] || !this.world.paints.includes(PAINTS[paint].id)) return false; b.paint = paint; this.check(); return true; }
  setPost(id: number): boolean { const b = this.find(id); if (!b || !DEF[b.def].wage) return false; if (b.hand) b.hand = null; this.pier.post = id; return true; }

  // ---- Helpers ----

  hire(id: string): boolean { const h = HAND[id], w = this.world; if (!h || w.crew.includes(id) || !this.knows(`hand:${id}`) || this.pier.cash < h.fee) return false; this.pier.cash -= h.fee; w.crew.push(id); this.check(); return true; }
  assign(id: string, to: number): boolean { const b = this.find(to); if (!this.world.crew.includes(id)) return false; for (const x of this.pier.buildings) if (x.hand === id) x.hand = null; if (!b) return true; if (!DEF[b.def].wage) return false; b.hand = id; if (this.pier.post === to) this.pier.post = this.pier.buildings.find((x) => x.def === 'stand' && x.id !== to && !x.hand)?.id ?? this.pier.buildings.find((x) => DEF[x.def].wage && x.id !== to && !x.hand)?.id ?? 0; return true; }
  wageOf(b: Placed): number { if (b.id === this.pier.post) return 0; const d = DEF[b.def], h = b.hand ? HAND[b.hand] : null; return Math.round(d.wage * (1 + 0.22 * (b.level - 1)) * (h?.wage ?? 1) * this.mods().wages); }
  wages(): number { let w = 0; for (const b of this.pier.buildings) w += this.wageOf(b); return w; }

  // ---- The coaster ----

  plot(): Plot { const l = this.bays * BAY, b = this.pier.buildings.find((x) => x.def === 'coaster'), z = b ? this.mid(b) : l; return { out: 9, back: Math.max(5, Math.min(8, Math.floor(z / 3))), fore: 8, rocks: this.town.rocks, top: this.town.top }; }
  get pieces(): string[] { const k = this.world.known, t: Record<string, string> = { hop: 'h', 'splash-piece': 'w', loop: 'o', screw: 'c', helix: 'x' }; return ['s', 'l', 'r', 'u', 'U', 'd', 'D', 'm', 'n', ...Object.keys(t).filter((x) => k.includes(x)).map((x) => t[x])]; }
  thrillRide(): Ride | null { const p = this.pier; if (!p.track || !p.buildings.some((b) => b.def === 'coaster')) return null; if (this.rideCache?.track !== p.track) this.rideCache = { track: p.track, ride: test(p.track) }; return this.rideCache.ride; }
  thrill(): number { const r = this.thrillRide(); return r?.ok ? r.thrill : 0; }
  tricks(): number { return new Set([...this.pier.track].filter((id) => PIECE[id].special)).size; }
  /** Opening a new layout costs the difference. Track you take up comes back at three quarters. */
  trackBill(track: string): number { const old = this.pier.track, m = this.mods().build; if (!old) return Math.round(trackCost(track) * m); const count = (t: string) => { const c: Record<string, number> = {}; for (const id of t) c[id] = (c[id] ?? 0) + 1; return c; }, a = count(old), b = count(track); let n = 0; for (const id of new Set([...old, ...track])) { const d = (b[id] ?? 0) - (a[id] ?? 0); n += d > 0 ? d * PIECE[id].cost * m : d * PIECE[id].cost * 0.75; } return Math.round(n); }
  layTrack(track: string, name?: string): boolean { const p = this.pier, c = this.trackBill(track); if (!isClosed(track) || c > p.cash || !p.buildings.some((b) => b.def === 'coaster')) return false; p.cash -= c; p.track = track; p.draft = ''; if (name) p.trackName = name.slice(0, 22); const b = p.buildings.find((x) => x.def === 'coaster')!; b.day = p.day + (this.world.phase === 'evening' ? 1 : 0); this.check(); return true; }

  // ---- Suiting the day ----

  private ctx(w: Weather, part: number, day: number): Ctx { return { temp: w.temp - (part === 2 ? 5 : part === 0 ? 2 : 0), sky: w.parts[part], wind: w.wind, dark: part === 2 && this.has().lamps >= 3, biting: day === this.pier.day ? this.guessBite(w) : this.guessBite(w), landmarks: new Set(this.pier.buildings.filter((b) => DEF[b.def].landmark).map((b) => b.def)).size, gulls: true }; }
  private guessBite(w: Weather): Bait { return w.wind >= 2 ? 'squid' : w.parts[0] === 'fog' || w.parts[0] === 'cloud' || w.parts[0] === 'rain' ? 'shrimp' : 'worms'; }
  /** How well one setting would suit a day like this one, for the people expected. */
  suits(def: string, pick: string, w: Weather, by: PerKind, day = this.pier.day): number {
    const d = DEF[def], q = d.picks?.find((x) => x.id === pick); if (!q) return 1; const eve = this.has().lamps >= 3; let s = 0, n = 0;
    for (let part = 0; part < 3; part++) { const c = this.ctx(w, part, day); for (const k of KINDS) { const a = by[k] * d.like[k] * [KIND[k].when[0], (KIND[k].when[1] + KIND[k].when[2]) * 0.8, eve ? KIND[k].when[3] : 0.15][part]; s += Math.min(1.9, q.fit(c, k)) * a * (1 - (q.cog ?? d.cog) * 0.5); n += a; } } return n ? s / n : 0;
  }
  bestPick(b: Placed, w: Weather, by: PerKind): { pick: string; now: number; best: number } {
    const d = DEF[b.def]; let best = -1, pick = b.pick; const cur = b.def === 'sweet' ? b.next ?? b.pick : b.pick; if (!d.picks || b.def === 'oyster' || b.def === 'fortune') return { pick: b.pick, now: 1, best: 1 };
    for (const q of d.picks) { const s = this.suits(b.def, q.id, w, by) * (q.serve && by.family ? 1 : 1); if (s > best) { best = s; pick = q.id; } } return { pick, now: this.suits(b.def, cur, w, by), best };
  }
  /** Stalls whose setting looks wrong for the day ahead, worst first. The morning board shows up to three. */
  worthALook(): Placed[] { const f = this.forecast(), by = this.crowd(f).by, t = this.forecast(1), tb = this.pier.buildings.some((b) => b.def === 'sweet') ? each((k) => this.town.mix[k]) : by; const out: [number, Placed][] = []; for (const b of this.pier.buildings) { if (!DEF[b.def].picks || b.def === 'fortune') continue; if (b.def === 'oyster') { const want = this.guessOysters(f), have = OYSTERS[b.pick]; if (have > want * 1.9 || have < want * 0.55) out.push([0.6, b]); continue; } const q = b.def === 'sweet' ? this.bestPick(b, t, tb) : this.bestPick(b, f, by); if (q.best > q.now * 1.22) out.push([q.now / q.best, b]); } return out.sort((a, b) => a[0] - b[0]).slice(0, 3).map((x) => x[1]); }
  guessOysters(f: Weather): number { const by = this.crowd(f).by; let n = 0; for (const k of KINDS) n += by[k] * DEF.oyster.like[k] * 0.24; return n * (isWet(f.parts[1]) ? 0.6 : 1); }
  oysterCost(b: Placed): number { return Math.round(OYSTERS[b.pick] * 185 * this.rates().oyster); }

  // ---- The day ----

  /** People with names who come today. */
  regular(id: string): Regular | undefined { return REGULARS.find((r) => r.id === id) ?? (id.startsWith('local') ? localOf(+id.slice(5), this.world.seed) : undefined); }
  /** Everyone who belongs to this town, met or not. */
  folk(): Regular[] { const t = this.pier.town, l = REGULARS.filter((r) => r.town === t); return t > 0 && !l.length ? [localOf(t, this.world.seed)] : l; }
  chapter(id: string): Chapter | null { const s = this.world.regs[id], r = this.regular(id); if (!s || !r) return null; const c = r.chapters[s.ch]; if (!c || !s.ready) return null; return c; }
  private guests(): Guest[] { const out: Guest[] = [], day = this.pier.day; this.folk().forEach((r, i) => { const s = this.world.regs[r.id]; if (!s) return; const c = this.chapter(r.id), comes = c?.come ? (day + i) % 2 === 0 || s.since === this.world.life.days : (day + i) % 4 === 0 || !!(c && s.since === this.world.life.days); if (comes) out.push({ reg: r.id, kind: r.kind, at: r.at, want: c?.come ? this.wantOf(c) : undefined }); }); return out; }
  private wantOf(c: Chapter): string | undefined { const a = c.ask.toLowerCase(); for (const d of CATALOG) if (a.includes(d.name.toLowerCase()) && this.count(d.id)) return d.id; if (a.includes('cup') || a.includes('lemonade') || a.includes('hot')) return 'stand'; if (a.includes('bait')) return 'bait'; if (a.includes('quartet')) return 'band'; if (a.includes('coaster')) return 'coaster'; if (a.includes('tea')) return 'tea'; if (a.includes('lugger')) return 'ship'; return undefined; }
  /** Is this person due on the pier today? */
  dueToday(id: string): boolean { return this.guests().some((x) => x.reg === id); }
  canOpen(): boolean { return this.pier.buildings.some((b) => b.def === 'stand'); }
  /** Pays for the morning and opens the gate. */
  open(): Day {
    const p = this.pier, w = this.world, cost = this.posterCost(p.poster); if (cost > p.cash) p.poster = 'plain'; else p.cash -= cost; const oy = p.buildings.find((b) => b.def === 'oyster'); if (oy) { let c = this.oysterCost(oy); if (c > p.cash) { oy.pick = 'few'; c = this.oysterCost(oy); } p.cash = Math.max(0, p.cash - c); }
    for (const b of p.buildings) b.paid = 0; w.run = { t: 0, acts: [] }; return new Day(this.dayIn());
  }
  /** Rebuilds a day that was cut short, by playing the same moves again. */
  resume(): Day | null { const r = this.world.run; if (!r) return null; const d = new Day(this.dayIn()); let i = 0; while (d.t < r.t && !d.over) { while (i < r.acts.length && r.acts[i][0] <= d.t) d.act(r.acts[i++][1]); d.step(); d.events.length = 0; } while (i < r.acts.length) d.act(r.acts[i++][1]); d.events.length = 0; return d; }
  act(day: Day, a: Act): boolean { const ok = day.act(a); if (ok && this.world.run) this.world.run.acts.push([day.t, a]); return ok; }

  close(day: Day): Evening {
    const p = this.pier, w = this.world, R = day.report, L = w.life, S = p.stats; this.news = []; w.run = null; w.phase = 'evening'; const wages = this.wages(), helpers = p.buildings.map((b) => ({ id: b.id, wage: this.wageOf(b) })).filter((x) => x.wage), before = p.cash; R.wages = wages;
    let paid = 0; if (p.slate > 0) { paid = Math.min(p.slate, Math.round(R.took * 0.25)); p.slate -= paid; }
    p.cash += R.took - R.goods - wages - paid; if (p.cash < 0) { p.slate += Math.round(-p.cash * 1.1); p.cash = 0; this.news.push({ k: 'slate' }); }
    // What the day used up comes off the shelf, oldest lemons first.
    let used = p.lemons.reduce((a, b) => a + b, 0) - day.stock.lemons; for (let i = p.lemons.length - 1; i >= 0 && used > 0; i--) { const n = Math.min(used, p.lemons[i]); p.lemons[i] -= n; used -= n; } if (used < 0) p.lemons[0] -= used; p.sugar = day.stock.sugar; p.ice = day.stock.ice; p.cups = day.stock.cups;
    p.recipe = { ...day.recipe }; p.price = day.price; for (const l of day.lives) { const b = this.find(l.p.id); if (b && b.def !== 'sweet') b.pick = l.p.pick; }
    const fit = this.posterFit(p.poster, day.g.weather), hit = p.poster === 'plain' ? null : fit.suit >= 0.7 && fit.fresh >= 0.55 && fit.ready; this.lastHit = !!hit; if (hit) { if (!S.hits.includes(p.poster)) S.hits.push(p.poster); L.hits[p.poster] = (L.hits[p.poster] ?? 0) + 1; }
    p.posterLog.push(p.poster); if (p.posterLog.length > 8) p.posterLog.shift(); if (!S.posters.includes(p.poster) && p.poster !== 'plain') S.posters.push(p.poster);
    const m = day.g.mods, nameFrom = p.name, gap = R.mood - p.name; p.name = clamp(p.name + clamp(gap * (gap > 0 ? 0.12 * m.nameUp : 0.13 * m.nameDown), -4, 3.4 * m.nameUp) * Math.min(1, R.heads / 14), 3, 99);
    this.baitRight = this.pickOf('bait') === day.g.biting; p.fish = R.catches; p.takings.push(R.took); if (p.takings.length > 14) p.takings.shift(); p.last = { ...R, moods: [] };
    const top = (k: 'cupsDay' | 'takeDay' | 'guestsDay' | 'ridesDay' | 'dearCups' | 'through' | 'windy' | 'foggy', n: number) => { S[k] = Math.max(S[k], n); }; top('cupsDay', R.cups); top('takeDay', R.took); top('guestsDay', R.heads); top('ridesDay', R.rides); top('dearCups', R.dearCups); top('through', R.through); if (R.weather.wind >= 2) top('windy', R.heads); if (R.weather.parts.includes('fog')) top('foggy', R.heads);
    S.cups += R.cups; S.took += R.took; S.guests += R.heads; S.catches += R.catches; for (const k of KINDS) S.kinds[k] = Math.max(S.kinds[k], R.kinds[k]); if (R.mood >= 72) S.happyDays++; const q = R.cups ? R.cupQ / R.cups : 0; S.fineRun = q >= 0.85 && R.cups >= 8 ? S.fineRun + 1 : 0; const band = this.pickOf('band'); if (band && !S.played.includes(band)) S.played.push(band);
    for (const l of day.lives) if (l.sold) S.sold[l.d.id] = (S.sold[l.d.id] ?? 0) + l.sold;
    L.days++; L.cups += R.cups; L.took += R.took; L.guests += R.heads; L.rides += R.rides; L.sick += R.sick; L.catches += R.catches; L.swept += R.swept; L.shooed += R.shooed; L.mended += R.mended; L.bells += R.bells; L.helloes += R.helloes; L.wins += R.wins; L.broke += R.broke; if (R.soldOutAt) L.soldOuts++; if (q >= 1.1 && R.cups >= 15) L.perfect++; L.kindest = Math.max(L.kindest, Math.round(R.mood)); const x = day.recipe.extra; if (x && !L.extras.includes(x)) L.extras.push(x); this.odd(day, q);
    const hap = this.happening(); if (hap?.h.id === 'jug' && p.hap!.prep !== 'none' && R.cups >= 10) { const prize = q >= 1.1 ? 2 : q >= 0.9 ? 1 : 0, cash = Math.round(this.usual() * [0, 0.6, 1.4][prize] / 100) * 100; p.cash += cash; p.name = Math.min(99, p.name + [0, 3, 6][prize]); this.news.push({ k: 'jug', prize, cash }); if (prize === 2 && !w.flags.includes('jug')) w.flags.push('jug'); }
    if (day.g.weather.parts.includes('storm')) { L.storms++; const r = new Rng(mix(p.seed, p.day, 99)); const broken = new Set(p.broken); for (let i = 1; i < this.bays; i++) if (r.chance(0.13 * m.storm)) broken.add(i); const n = broken.size - p.broken.length; p.broken = [...broken]; if (n) this.news.push({ k: 'storm', planks: n }); }
    this.stories(R); this.check(R); const lesson = this.lesson(day);
    return { report: R, wages, net: R.took - R.goods - R.extra * 0 - wages, nameFrom, nameTo: p.name, news: this.news, lesson, before, stockLeft: { lemons: day.stock.lemons, ice: p.ice, sugar: p.sugar, cups: p.cups }, hit, paid, helpers };
  }
  /** Moves on to the next morning. */
  next(): News[] {
    const p = this.pier, w = this.world, m = this.mods(); this.news = []; p.day++; w.quiet++; w.phase = 'morning'; for (const b of p.buildings) if (b.def === 'sweet' && b.next) b.pick = b.next;
    const keep = 4 + m.lemonDays; p.lemons.unshift(0); while (p.lemons.length > keep) p.lemons.pop(); p.ice = Math.floor(p.ice * m.iceKeep);
    const hap = p.hap; if (hap && p.day >= hap.start + HAPPENING[hap.id].len) { this.news.push({ k: 'happen', id: hap.id, what: 'over' }); p.hap = null; p.hapNext = p.day + 3 + new Rng(mix(p.seed, p.day, 17)).int(4); }
    if (!p.hap && p.day >= p.hapNext) this.plan(); if (p.hap) { const h = HAPPENING[p.hap.id]; if (!p.hap.told && p.day >= p.hap.start - h.notice) { p.hap.told = true; const first = !w.seen.includes(h.id); if (first) w.seen.push(h.id); this.news.push({ k: 'happen', id: h.id, what: 'soon', first }); } else if (p.day === p.hap.start) this.news.push({ k: 'happen', id: h.id, what: 'now' }); }
    this.wake(); this.check(); if (POSTER[p.poster] && !this.posterFit(p.poster, this.forecast()).ready) p.poster = 'plain';
    const f = this.forecast(), by = this.crowd(f).by; for (const b of p.buildings) if (b.hand && HAND[b.hand].reads && DEF[b.def].picks && b.def !== 'sweet' && b.def !== 'oyster' && b.def !== 'fortune') b.pick = this.bestPick(b, f, by).pick;
    if (p.order.on) this.standing(); return this.news;
  }
  /** The lemonade standing order: a helper stocks up and, if asked, sets the ice for the heat. */
  standing(): void { const p = this.pier, f = this.forecast(); if (p.order.follow) p.recipe.ice = Math.round(clamp((f.temp - 57) / 7, 0, 6)); this.stockFor(p.order.cups); }
  private plan(): void {
    const p = this.pier, r = new Rng(mix(p.seed, p.day, 23)), s = Math.ceil(p.halves / 2), ok = HAPPENINGS.filter((h) => (p.town > 0 || h.from <= s) && h.id !== p.hapLog[p.hapLog.length - 1] && h.id !== p.hapLog[p.hapLog.length - 2]); if (!ok.length) { p.hapNext = p.day + 2; return; }
    const first = p.town === 0 && !p.hapLog.length ? ok.find((h) => h.id === 'rival') : p.town === 0 && p.hapLog.length === 1 ? ok.find((h) => h.id === 'heat') : undefined;
    const h = first ?? ok[r.weigh(ok.map((q) => q.weight * (this.world.seen.includes(q.id) ? 1 : 5)))]; p.hap = { id: h.id, start: p.day + h.notice, prep: '', told: false }; p.hapLog.push(h.id); if (p.hapLog.length > 6) p.hapLog.shift();
  }
  prepCost(id: string): number { const h = this.pier.hap; if (!h) return 0; const q = HAPPENING[h.id].preps.find((x) => x.id === id); return q ? Math.round((this.usual() * q.cost * HAPPENING[h.id].len ** 0.5) / 25) * 25 : 0; }
  prepare(id: string): boolean { const h = this.pier.hap, c = this.prepCost(id); if (!h || h.prep || c > this.pier.cash || !HAPPENING[h.id].preps.some((q) => q.id === id)) return false; this.pier.cash -= c; h.prep = id; return true; }

  // ---- People ----

  private wake(): void { for (const r of this.folk()) { const s = this.world.regs[r.id], days = this.world.life.days; if (!s) { if (r.meet(this)) { const met = Object.values(this.world.regs).some((q) => q.met === days); if (met) continue; this.world.regs[r.id] = { ch: 0, met: days, since: days, prog: 0, ready: true }; this.news.push({ k: 'meet', reg: r.id }); } continue; } const c = r.chapters[s.ch]; if (c && !s.ready && days - s.since >= c.wait && (!c.when || c.when(this))) { s.ready = true; s.since = days; this.news.push({ k: 'story', reg: r.id, ch: s.ch, done: false }); } } }
  private stories(R: Report): void { for (const r of this.folk()) { const s = this.world.regs[r.id], c = this.chapter(r.id); if (!s || !c) continue; const got = clamp(c.test({ g: this, r: R, n: R.reg[r.id] ?? [] }), 0, 1); s.prog = got; if (got < 1) continue; this.finish(r.id); } }
  private finish(id: string): void { const s = this.world.regs[id], c = this.regular(id)!.chapters[s.ch]; this.news.push({ k: 'story', reg: id, ch: s.ch, done: true }); s.ch++; s.ready = false; s.prog = 0; s.since = this.world.life.days; if (c.cash) this.pier.cash += c.cash; this.pier.name = Math.min(99, this.pier.name + 1.2); for (const g of c.gives) this.give(g); }
  /** Learns something new, whatever it is. */
  give(id: string): void {
    const w = this.world; if (id.startsWith('flag:')) { if (!w.flags.includes(id.slice(5))) w.flags.push(id.slice(5)); return; } if (id.startsWith('wonder:')) { if (!w.wonders.includes(id.slice(7))) w.wonders.push(id.slice(7)); return; }
    if (id.startsWith('paint:')) { const p = PAINTS.find((x) => x.id === id.slice(6)) ?? PAINTS[4 + (+id.slice(6) || 0) % (PAINTS.length - 4)]; if (!w.paints.includes(p.id)) { w.paints.push(p.id); this.news.push({ k: 'unlock', id: `paint:${p.id}` }); } return; }
    if (!w.known.includes(id)) { w.known.push(id); if (id !== 'coaster-ready' && id !== 'coast') { w.fresh.push(id); this.news.push({ k: 'unlock', id }); } }
  }
  private look(id: string): void { this.world.fresh = this.world.fresh.filter((x) => x !== id); }

  // ---- Goals ----

  metric(test: string): number {
    const p = this.pier, S = p.stats, [k, a] = test.split(':');
    switch (k) {
      case 'cups': return S.cups; case 'cupsDay': return S.cupsDay; case 'takeDay': return S.takeDay; case 'guestsDay': return S.guestsDay; case 'ridesDay': return S.ridesDay; case 'halves': return p.halves; case 'name': return Math.round(p.name); case 'own': return this.count(a); case 'kind': return S.kinds[a as keyof PerKind]; case 'posters': return S.posters.length; case 'hits': return S.hits.length; case 'thrill': return this.thrill(); case 'work': return p.works.includes(a) ? 1 : 0; case 'sold': return S.sold[a] ?? 0; case 'happyDays': return S.happyDays; case 'levels': return S.levels; case 'catches': return S.catches; case 'windy': return S.windy; case 'foggy': return S.foggy; case 'dearCups': return S.dearCups; case 'through': return S.through;
      case 'outer': return p.buildings.filter((b) => earns(DEF[b.def]) && this.mid(b) > (this.bays * BAY) / 2).length; case 'sheltered': return p.buildings.filter((b) => DEF[b.def].tall && p.buildings.some((q) => q.def === 'screen' && Math.abs(this.mid(q) - this.mid(b)) <= 5)).length;
    }
    return 0;
  }
  part(g: Goal): number { return clamp(this.metric(g.test) / g.n, 0, 1); }
  reached(g: Goal): boolean { return this.metric(g.test) >= g.n; }
  rungs(): Goal[] { return this.town.stretches[this.stretch].rungs; }
  get finished(): boolean { return this.pier.prizes >= this.town.stretches.length; }
  /** Ticks off anything that has been reached. Safe to call at any time. */
  check(R?: Report): void {
    const p = this.pier; for (let again = true; again; ) { again = false; const st = this.town.stretches[p.prizes]; if (!st) break;
      for (const g of st.rungs) if (!p.rungs.includes(g.id) && this.reached(g)) { p.rungs.push(g.id); p.cash += g.cash ?? 0; this.news.push({ k: 'rung', goal: g }); for (const x of g.gives) this.give(x); again = true; }
      const built = p.halves >= (p.prizes + 1) * 2; if (built && this.reached(st.prize) && st.rungs.filter((g) => p.rungs.includes(g.id)).length >= this.enough) { for (const g of st.rungs) if (!p.rungs.includes(g.id)) { p.rungs.push(g.id); for (const x of g.gives) this.give(x); } p.prizes++; p.since = p.day; this.news.push({ k: 'prize', goal: st.prize, stretch: p.prizes - 1 }); for (const x of st.prize.gives) this.give(x); this.offerKeepsakes(); if (p.prizes >= this.town.stretches.length && !p.done) { p.done = true; this.world.life.towns++; for (const x of this.town.gift) if (x.startsWith('flag') || x.startsWith('paint')) this.give(x); this.world.coast = Math.max(this.world.coast, p.town + 1); this.news.push({ k: 'coast' }); } again = true; }
    }
    const w = this.world, next = PARCELS[w.parcels]; if (next && (w.life.guests >= next.at || (R && w.quiet >= QUIET && !this.news.some(isNew)))) { this.news.push({ k: 'parcel', n: w.parcels++ }); this.give(next.gives); } if (this.news.some(isNew)) w.quiet = 0;
    for (const a of AWARDS) if (!this.world.awards[a.id]) { const [n, of] = a.got(this, R); if (n >= of) { this.world.awards[a.id] = Math.max(1, this.world.life.days); this.news.push({ k: 'award', id: a.id }); for (const g of a.gives ?? []) this.give(g); } }
  }
  private offerKeepsakes(): void { const w = this.world, r = new Rng(mix(w.seed, this.pier.town, this.pier.prizes, 71)), ok = KEEPSAKES.filter((k) => (w.keepsakes[k.id] ?? 0) < k.max && (this.pier.town > 0 || this.pier.prizes > 2 || !['oil', 'cotton', 'purse', 'rope', 'lure', 'spyglass'].includes(k.id))); w.offer.push(r.shuffle(ok).slice(0, 3).map((k) => k.id).join()); }
  choose(id: string): boolean { const w = this.world, o = w.offer[0]?.split(','); if (!o?.includes(id)) return false; w.offer.shift(); w.keepsakes[id] = (w.keepsakes[id] ?? 0) + 1; this.check(); return true; }
  /** The three goals that are always in view: soon, this stretch, and the big one. */
  goals(): { now: { text: string; short: string; part: number }; next: { text: string; short: string; part: number }; dream: { text: string; short: string; part: number; cost: number } } {
    const p = this.pier, st = this.town.stretches[p.prizes], line = (g: Goal) => ({ text: g.text, short: g.short, part: g.test === 'halves' && !this.reached(g) ? clamp(p.cash / Math.max(1, this.halfCost()), 0, 1) : this.part(g) }), away = { text: 'Open a new pier along the coast', short: 'A new town', part: 1 };
    if (!st) return { now: this.wish() ?? { text: 'Follow the coast road to the next town', short: 'Next town', part: 1 }, next: away, dream: { text: `See what waits in ${townAt(this.world.coast, this.world.seed).name}`, short: townAt(this.world.coast, this.world.seed).name, part: 1, cost: 0 } };
    const all = st.rungs.filter((g) => !p.rungs.includes(g.id)), open = all.length > 1 && !this.knows('planks') ? all.filter((g) => g.test !== 'halves') : all, half = p.halves < (p.prizes + 1) * 2 && !open.some((g) => g.test === 'halves') ? { text: `Build the rest of ${st.name}`, short: 'More pier', part: clamp(p.cash / Math.max(1, this.halfCost()), 0, 1) } : null;
    const now = open.length ? line(open.reduce((a, b) => (this.part(b) > this.part(a) + 0.001 && open.indexOf(b) < open.indexOf(a) + 3 ? b : a))) : half ?? this.wish() ?? line(st.prize);
    return { now, next: line(st.prize), dream: this.dream() };
  }
  /** Something a regular is hoping for. */
  private wish(): { text: string; short: string; part: number } | null { for (const r of this.folk()) { const c = this.chapter(r.id); if (c) return { text: c.ask, short: `For ${r.name.split(' ')[0]}`, part: this.world.regs[r.id].prog }; } return null; }
  private dream(): { text: string; short: string; part: number; cost: number } {
    const list = ['carousel', 'wheel', 'tower', 'coaster'], p = this.pier; if (p.town === 0) { for (const id of ['carousel', 'wheel', 'coaster']) if (!this.count(id)) { const c = this.price(id); return { text: `${DEF[id].name}: ${DEF[id].about}`, short: DEF[id].name, part: clamp(p.cash / c, 0, 1), cost: c }; } const c = this.workCost('illumination'); return { text: 'Light all one thousand bulbs', short: 'Illumination', part: clamp(p.cash / c, 0, 1), cost: c }; }
    for (const id of [...list].reverse()) if (!this.count(id)) return { text: `${DEF[id].name}: ${DEF[id].about}`, short: DEF[id].name, part: clamp(p.cash / this.price(id), 0, 1), cost: this.price(id) }; return { text: `Finish the pier at ${this.town.name}`, short: 'Finish the pier', part: p.prizes / this.town.stretches.length, cost: 0 };
  }

  // ---- The coast ----

  /** Opens a pier in the next town along. What you know, your keepsakes and your crew come with you. */
  travel(town: number): boolean { const w = this.world; if (w.run || town > w.coast || town < 0 || town === this.pier.town) return false; if (w.phase === 'evening') this.next(); let i = w.piers.findIndex((p) => p.town === town); if (i < 0) { const t = townAt(town, w.seed); w.piers.push(newPier(t, w.seed, this.float())); i = w.piers.length - 1; w.at = i; this.town = t; for (const x of t.gift) if (!x.startsWith('flag') && !x.startsWith('paint')) this.give(x); for (const k of ['shade', 'bench', 'bin', 'flowers', 'icebox', 'stance', 'posters', 'upgrades', 'planks']) this.give(k); } else { if (i !== w.at) w.life.visits++; w.at = i; this.town = townAt(town, w.seed); } this.news = []; w.phase = 'morning'; this.wake(); return true; }
  private float(): number { let f = 0; for (const [id, n] of Object.entries(this.world.keepsakes)) f += (KEEPSAKE[id].mods.float ?? 0) * n; return f; }

  private odd(day: Day, q: number): void { const o = this.world.life.odd, add = (id: string) => { if (!o.includes(id)) o.push(id); }, R = day.report, r = day.recipe; if (r.lemon === 9 && r.sugar === 1 && R.cups >= 10) add('sour'); if (r.lemon === 1 && r.sugar === 9 && R.cups >= 10) add('syrup'); if (R.weather.temp < 60 && r.ice === 6 && R.cups >= 5) add('frost'); if (day.price <= 5 && R.cups >= 20) add('nickel'); if (day.price >= 300 && R.cups >= 20) add('gold'); if (R.sick >= 6) add('green'); if (R.heads >= 60 && R.mood >= 80) add('glow'); if (this.world.phase && R.cups === 0) add('dry'); if (q > 1.3) add('ten'); if (R.weather.parts[1] === 'storm' && R.took >= this.usual() * 0.9) add('stormday'); if (this.pier.buildings.filter((b) => b.def === 'bench').length >= 10) add('benches'); }

  /** The one thing most worth knowing about the day. */
  private lesson(day: Day): string {
    const R = day.report, lost = R.tally.lost, hours = (h: number) => { const x = Math.round(h); return `${((x + 11) % 12) + 1} ${x < 12 ? 'in the morning' : x < 18 ? 'in the afternoon' : 'in the evening'}`; }, all = Object.entries(lost) as [string, number][]; all.sort((a, b) => b[1] - a[1]); const r = day.recipe, w = day.g.weather, sub = (k: string): string => {
      if (k === 'sold') return R.soldOutAt ? `You ran out of ${R.soldOutOf} at ${hours(R.soldOutAt)}, and people went home thirsty. Buy for a bigger day.` : 'Something sold out while people still wanted it.';
      if (k === 'dear') return this.pier.price > cupWorth(this.sip(w), false) * 1.15 ? `Many people liked the look of it and not the price. On a day like this, try ${Math.max(5, Math.round((this.pier.price * 0.8) / 5) * 5)}\u00a2.` : 'A lot of people turned away at the price. Cheaper days suit a crowd with small purses.';
      if (k === 'line') return 'Lines were too long, and people gave up. Another stall, a faster setting or a helper would keep them.';
      if (k === 'sour') return `Too sour for this crowd. Try ${Math.max(1, r.lemon - 1)} lemons, or a little more sugar.`; if (k === 'sweet') return `Too sweet for this crowd. Try ${Math.max(1, r.sugar - 1)} sugar, or one more lemon.`; if (k === 'warm') return `At ${w.temp}\u00b0 they wanted it colder. Try ${Math.min(6, r.ice + 1)} ice in each cup.`; if (k === 'icy') return `At ${w.temp}\u00b0 that was mostly ice. ${Math.max(0, r.ice - 1)} a cup would do.`; if (k === 'weak') return 'It tasted of water. Use more lemons and more sugar.'; if (k === 'strong') return 'It was too strong. Ease off the lemons and the sugar together.';
      if (k.startsWith('odd:')) { const b = this.find(+k.slice(4)); if (b) { const d = DEF[b.def], q = d.picks?.find((x) => x.id === b.pick); return `${d.name}: "${q?.name}" was the wrong choice for a day like this. ${this.bestHint(b, w)}`; } } return '';
    };
    const n = R.tally.n; const min = Math.max(40, R.took * 0.05); if (all.length && all[0][1] >= min) { const s = sub(all[0][0]); if (s) return s; }
    if ((n.sick ?? 0) >= 2) return 'People were ill after a ride. Keep the smell of frying away from anything that spins.'; if ((n.loo ?? 0) >= 3) return 'People were looking for a washroom.'; if ((n.litter ?? 0) >= 3) return 'Litter is getting people down. A bin catches it for eight meters each way.'; if ((n.tired ?? 0) >= 4) return 'Tired people go home. Give them somewhere to sit.'; if ((n.dark ?? 0) >= 3) return 'People will not walk where it is dark. A lamp lights seven meters each way.';
    if (all.length && all[0][1] > 0) { const s = sub(all[0][0]); if (s) return s; } if (R.mood >= 70) return 'People went home happy, and they will tell their friends. A good name brings a bigger crowd.'; return 'A steady day. A better recipe or something new to see would bring more people.';
  }
  private bestHint(b: Placed, w: Weather): string { const q = this.bestPick(b, w, this.town.mix), d = DEF[b.def].picks!.find((x) => x.id === q.pick)!; return d.id === b.pick ? '' : `"${d.name}" would have sold.`; }
}
export { HANDS, LEVEL, bestRecipe, EXTRA };
export type { Thought };

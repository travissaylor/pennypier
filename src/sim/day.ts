import { BAY, DEF, earns, isRide, OYSTERS, PACE, type Bait, type Ctx, type Def, type Need, type Pick } from './catalog.ts';
import { each, KIND, KINDS, type Kind, type PerKind } from './kinds.ts';
import { cupWorth, EXTRA, isHot, JUG, PACKS, packCost, taste, type Flaw, type Goods, type Recipe, type Sip } from './lemonade.ts';
import { clamp, mix, Rng } from './rng.ts';
import { isWet, pull, type Sky, type Weather } from './weather.ts';
import type { Mods } from './mods.ts';

export const DT = 0.1, WALK = 2.3;
export type Stance = 'cheap' | 'fair' | 'dear';
export const STANCE: Record<Stance, { price: number; heads: number; name: string }> = { cheap: { price: 0.74, heads: 1.1, name: 'Cheap' }, fair: { price: 1, heads: 1, name: 'Fair' }, dear: { price: 1.36, heads: 0.94, name: 'Dear' } };
export const LEVEL = { price: [0, 1, 1.22, 1.5], speed: [0, 1, 0.86, 0.74], draw: [0, 1, 1.35, 1.75], seats: [0, 1, 1.25, 1.5] };

export interface Placed { id: number; def: string; side: -1 | 1; bay: number; level: number; pick: string; next?: string; hand: string | null; paint: number; day: number; paid: number }
export interface Track { thrill: number; queasy: number; time: number; ok: boolean }
export interface Stock { lemons: number; sugar: number; ice: number; cups: number }
/** Someone with a name, who comes today for a reason of their own. */
export interface Guest { reg: string; kind: Kind; at: number; want?: string }
export interface DayIn {
  seed: number; day: number; base: number; mix: PerKind; weather: Weather; buildings: Placed[]; bays: number; broken: number[];
  name: number; recipe: Recipe; price: number; stance: Stance; brings: PerKind; poster: string; post: number; stock: Stock; rate: Record<Goods, number>; works: string[];
  mods: Mods; guests: Guest[]; biting: Bait; track: Track | null; fish: number; hands: Record<string, HandSkill>;
}
/** What a named helper adds at the thing they run. */
export interface HandSkill { speed: number; worth: number; mood: number; wage: number; loves: string[] }

export type Thought = 'lovely' | 'sour' | 'sweet' | 'weak' | 'strong' | 'warm' | 'icy' | 'dear' | 'sold' | 'line' | 'loo' | 'tired' | 'litter' | 'noise' | 'sick' | 'wow' | 'tame' | 'scary' | 'view' | 'wet' | 'cold' | 'hot' | 'dark' | 'bargain' | 'won' | 'lost' | 'catch' | 'music' | 'odd' | 'shut' | 'mended' | 'sit' | 'gull' | 'none';
export type State = 'walk' | 'queue' | 'ride' | 'sit' | 'watch' | 'fish' | 'tram';
export interface Visitor {
  id: number; kind: Kind; size: number; look: number; reg: string; x: number; z: number; px: number; pz: number; tx: number; tz: number; dir: number;
  state: State; timer: number; goal: number; purse: number; spent: number; mood: number; age: number; stay: number; roam: number;
  need: Record<Need, number>; queasy: number; been: Record<number, number>; hold: string; holdT: number; shield: number; think: Thought; thinkT: number; home: boolean; from: 'beach' | 'sea'; passed: number; slot: number; wants: number; bumped: number;
  /** What they have already said today, and the offers they turned down: at what age, and what was offered. */
  said: string; no: Record<number, [number, string, number]>;
}
export type Ev =
  | { t: 'sale'; b: number; v: number; cents: number; x: number; z: number } | { t: 'think'; v: number; what: Thought } | { t: 'arrive'; v: number } | { t: 'leave'; v: number; mood: number } | { t: 'sick'; x: number; z: number }
  | { t: 'ride'; b: number; on: boolean } | { t: 'break'; b: number } | { t: 'mend'; b: number } | { t: 'soldout'; b: number; what: string } | { t: 'jug'; b: number } | { t: 'bell'; b: number } | { t: 'catch'; v: number; x: number; z: number } | { t: 'sky'; sky: Sky } | { t: 'gull'; x: number; z: number } | { t: 'shoo'; x: number; z: number } | { t: 'litter'; x: number; z: number } | { t: 'swept'; x: number; z: number } | { t: 'won'; v: number } | { t: 'boat' } | { t: 'dusk' };
export type Act = { k: 'price'; cents: number } | { k: 'pick'; id: number; pick: string } | { k: 'bell' } | { k: 'mend'; id: number } | { k: 'sweep'; id: number } | { k: 'shoo' } | { k: 'buy'; g: Goods; size: number } | { k: 'recipe'; r: Recipe } | { k: 'hello'; v: number };

/** One building while the pier is open. */
export interface Live {
  p: Placed; d: Def; z: number; x: number; queue: number[]; busy: number; pick: Pick | null; level: number; price: number; speed: number; worth: number; moodUp: number; draw: number; you: boolean;
  sold: number; took: number; cost: number; lost: number; jug: number; plates: number; riders: number[]; run: number; runLen: number; down: number; swap: number; seats: number; thrill: number; queasy: number; served: number; heads: number; fresh: boolean; out: boolean; tide: number;
}
export interface Tally { n: Partial<Record<Thought, number>>; lost: Partial<Record<string, number>> }
export interface Report {
  day: number; heads: number; parties: number; kinds: PerKind; took: number; goods: number; wages: number; extra: number; cups: number; cupTook: number; cupQ: number; mood: number; moods: number[]; tally: Tally; by: Record<number, { sold: number; took: number; cost: number; heads: number }>;
  soldOutAt: number; soldOutOf: string; broke: number; sick: number; catches: number; peak: number; litter: number; swept: number; shooed: number; mended: number; bells: number; reg: Record<string, string[]>; weather: Weather; poster: string; best: number; rides: number; hot: number; far: number; bench: number; wins: number; dearNo: number; loo: number; helloes: number; rideTop: number; through: number; dearCups: number;
}
export interface Litter { id: number; x: number; z: number; what: number }

const OPEN = 9.5;
/** How long the day runs, and when it closes. With enough lamps the pier stays open for the evening. */
export function hoursOf(lamps: number): { len: number; close: number } { return lamps >= 3 ? { len: 82, close: 22 } : { len: 62, close: 18.6 }; }
export function lampsOf(b: readonly Placed[]): number { let n = 0; for (const p of b) if (p.def === 'lamp') n++; return n; }

const ZERO: Record<Need, number> = { thirst: 0, hunger: 0, fun: 0, rest: 0, loo: 0, keep: 0, fish: 0 };

/** Plays one day. The same input and the same acts at the same ticks always give the same day. */
export class Day {
  t = 0; readonly len: number; readonly close: number; visitors: Visitor[] = []; lives: Live[] = []; events: Ev[] = []; litter: Litter[] = []; over = false; took = 0; spent = 0; bells: number; bellWait = 0; price: number; recipe: Recipe; stock: Stock; gull: { x: number; z: number; t: number } | null = null;
  tram: { z: number; dir: number; riders: number } | null = null; readonly length: number; readonly report: Report; readonly lamps: number;
  private byId = new Map<number, Visitor>(); private live = new Map<number, Live>(); private due: { t: number; kind: Kind; from: 'beach' | 'sea'; reg: string; want?: string }[] = []; private next = 0; private r: Rng; private ids = 1; private gullAt: number; private sky: Sky; private wet = 0;
  private beauty: Float32Array; private noise: Float32Array; private lit: Float32Array; private shade: Float32Array; private lee: Float32Array; private bin: Float32Array; private smell: { z: number; r: number }[] = []; private darkSaid = false; private litterId = 1; readonly want: number; private litterAt: Float32Array;

  constructor(readonly g: DayIn) {
    this.r = new Rng(mix(g.seed, g.day, 5150)); this.lamps = lampsOf(g.buildings); const h = hoursOf(g.mods.night ? 9 : this.lamps); this.len = Math.round(h.len / DT); this.close = h.close; this.length = Math.max(6, g.bays * BAY);
    this.price = g.price; this.recipe = { ...g.recipe }; this.stock = { ...g.stock }; this.bells = 3 + g.mods.bells; this.sky = g.weather.parts[0];
    const n = Math.ceil(this.length / 0.5) + 2; [this.beauty, this.noise, this.lit, this.shade, this.lee, this.bin, this.litterAt] = Array.from({ length: 7 }, () => new Float32Array(n)) as [Float32Array, Float32Array, Float32Array, Float32Array, Float32Array, Float32Array, Float32Array];
    const land = new Set<string>(); for (const p of g.buildings) if (DEF[p.def].landmark) land.add(p.def); this.landmarks = land.size;
    for (const p of g.buildings) this.add(p);
    if (g.works.includes('tram')) this.tram = { z: 1, dir: 1, riders: 0 };
    this.want = this.schedule(); this.gullAt = this.r.chance(0.5) ? Math.floor(this.len * this.r.range(0.25, 0.8)) : -1;
    this.report = { day: g.day, heads: 0, parties: 0, kinds: each(() => 0), took: 0, goods: 0, wages: 0, extra: 0, cups: 0, cupTook: 0, cupQ: 0, mood: 0, moods: [], tally: { n: {}, lost: {} }, by: {}, soldOutAt: 0, soldOutOf: '', broke: 0, sick: 0, catches: 0, peak: 0, litter: 0, swept: 0, shooed: 0, mended: 0, bells: 0, reg: {}, weather: g.weather, poster: g.poster, best: 0, rides: 0, hot: 0, far: 0, bench: 0, wins: 0, dearNo: 0, loo: 0, helloes: 0, rideTop: 0, through: 0, dearCups: 0 };
  }
  readonly landmarks: number;

  // ---- Setting up ----

  private add(p: Placed): void {
    const g = this.g, d = DEF[p.def], z = (p.bay + d.bays / 2) * BAY, x = p.side * WALK, hand = p.hand ? g.hands[p.hand] : null, you = g.post === p.id, loves = hand?.loves.includes(p.def) ? 1.12 : 1;
    const stance = STANCE[g.stance].price, base = d.id === 'stand' || d.id === 'barrow' ? 0 : d.id === 'scope' || d.id === 'well' || d.id === 'faceboard' ? d.price : Math.round((d.price * LEVEL.price[p.level] * stance * g.mods.price * (g.poster === 'family' && isRide(d) ? 0.72 : g.poster === 'penny' ? 0.68 : 1)) / 5) * 5;
    const pace = isRide(d) && d.id !== 'wheel' && d.id !== 'coaster' ? PACE[p.pick] : null, tr = d.id === 'coaster' ? g.track : null;
    const l: Live = {
      p, d, z, x, queue: [], busy: 0, pick: d.picks?.find((q) => q.id === p.pick) ?? d.picks?.[0] ?? null, level: p.level, price: tr ? Math.round((base * (0.5 + tr.thrill / 90)) / 5) * 5 : base, you,
      speed: LEVEL.speed[p.level] * (you ? 0.72 : hand ? 1 / (hand.speed * loves) : 1.18) / g.mods.speed, worth: (you ? 1.1 : hand ? hand.worth * loves : 0.96) * g.mods.worth, moodUp: you ? 3 : hand ? hand.mood : 0, draw: d.draw * LEVEL.draw[p.level],
      sold: 0, took: 0, cost: 0, lost: 0, jug: 0, plates: d.id === 'oyster' ? OYSTERS[p.pick] ?? 24 : 0, riders: [], run: 0, runLen: 0, down: 0, swap: 0, seats: Math.round((d.seats ?? 1) * (isRide(d) && d.id !== 'slide' ? LEVEL.seats[p.level] : 1)), thrill: tr ? tr.thrill : clamp((d.thrill ?? 0) + (pace?.thrill ?? 0), 2, 100), queasy: tr ? tr.queasy : Math.max(0, (d.queasy ?? 0) + (pace?.queasy ?? 0)), served: 0, heads: 0, fresh: g.day - p.day < 3 && d.cost > 0, out: false, tide: 0,
    };
    if (tr && !tr.ok) l.draw = 0;
    this.lives.push(l); this.live.set(p.id, l);
    const paint = (a: Float32Array, r: number, v: number) => { for (let i = Math.max(0, Math.floor((z - r) / 0.5)); i <= Math.min(a.length - 1, Math.ceil((z + r) / 0.5)); i++) a[i] = Math.min(1.6, a[i] + v * (1 - Math.abs(i * 0.5 - z) / (r + 0.5))); };
    if (d.beauty) paint(this.beauty, d.beauty, 0.6); if (d.noise) paint(this.noise, d.noise * (p.pick === 'wild' ? 1.25 : p.pick === 'gentle' ? 0.7 : 1), 0.9); if (d.id === 'lamp') paint(this.lit, 7.5, 1.5); if (d.id === 'shade' || d.indoor) paint(this.shade, 4, 0.9); if (d.id === 'fountain') paint(this.shade, 5, 0.9); if (d.id === 'screen') paint(this.lee, 6, 1.3); if (d.id === 'bin') paint(this.bin, 8, 1.4);
    if (d.landmark && d.shelf !== 'ease') paint(this.lit, 6, 1); if (earns(d)) paint(this.lit, 3, 0.7);
    if (d.smell) this.smell.push({ z, r: d.smell });
  }
  private at(a: Float32Array, z: number): number { return a[clamp(Math.round(z / 0.5), 0, a.length - 1)]; }
  get hour(): number { return OPEN + (this.close - OPEN) * (this.t / this.len); }
  part(h = this.hour): 0 | 1 | 2 { return h < 12.5 ? 0 : h < 17.3 ? 1 : 2; }
  get now(): Sky { return this.sky; }
  get dark(): boolean { return this.hour >= 19.6; }
  get temp(): number { const h = this.hour; return this.g.weather.temp - (h > 17 ? (h - 17) * 2.1 : h < 11 ? (11 - h) * 2.4 : 0); }
  get sip(): Sip { return { temp: this.temp, wind: this.g.weather.wind, fog: this.sky === 'fog', dark: this.dark, kettle: this.g.works.includes('kettle') }; }
  ctx(): Ctx { return { temp: this.temp, sky: this.sky, wind: this.g.weather.wind, dark: this.dark, biting: this.g.biting, landmarks: this.landmarks, gulls: true }; }

  /** Decides who comes and when. Nothing the player does during the day changes this list. */
  private schedule(): number {
    const { g } = this, r = new Rng(mix(g.seed, g.day, 42)), total = crowdOf(g, this.lamps), kinds = KINDS.map((k) => total.by[k]), heads = total.heads;
    const parts = [OPEN, 12.5, 17.3, Math.max(17.31, this.close - 1.6)], hours = [parts[1] - parts[0], parts[2] - parts[1], parts[3] - parts[2]];
    KINDS.forEach((k, i) => {
      const n = kinds[i] / KIND[k].size, whole = Math.floor(n) + (r.next() < n % 1 ? 1 : 0), c = KIND[k].when;
      const w = [0, 1, 2].map((p) => (p === 2 && !total.evening && this.close < 20 ? 0.35 : 1) * (p === 0 ? (c[0] + c[1]) / 2 : p === 1 ? (c[1] + c[2]) / 2 : c[3]) * hours[p] * total.sky[p] * (g.mods.night && p < 2 ? 0.12 : 1));
      for (let j = 0; j < whole; j++) { const p = r.weigh(w), h = parts[p] + r.next() * hours[p], t = Math.floor(((h - OPEN) / (this.close - OPEN)) * this.len); this.due.push({ t: Math.max(3, t), kind: k, from: r.next() < seaShare(g, k) ? 'sea' : 'beach', reg: '' }); }
    });
    for (const q of g.guests) this.due.push({ t: Math.floor(((clamp(q.at, OPEN + 0.2, this.close - 2) - OPEN) / (this.close - OPEN)) * this.len), kind: q.kind, from: 'beach', reg: q.reg, want: q.want });
    this.due.sort((a, b) => a.t - b.t || (a.kind < b.kind ? -1 : 1));
    // The first customer of a quiet day should not be long in coming.
    if (this.due.length && this.due[0].t > 18) this.due[0].t = 12; if (this.due.length > 2 && this.due[1].t > 60) this.due[1].t = 40; if (g.day === 1) this.due.slice(0, 3).forEach((q, i) => { q.t = Math.min(q.t, [8, 34, 70][i]); q.want ??= 'stand'; });
    this.due.sort((a, b) => a.t - b.t); return heads;
  }

  // ---- Every tick ----

  step(): void {
    if (this.over) return; this.t++; const g = this.g, p = this.part(), sky = g.weather.parts[p];
    if (sky !== this.sky) { this.sky = sky; this.events.push({ t: 'sky', sky }); } if (this.dark && !this.darkSaid) { this.darkSaid = true; this.events.push({ t: 'dusk' }); }
    this.wet = isWet(this.sky) ? 1 : 0;
    while (this.next < this.due.length && this.due[this.next].t <= this.t) this.arrive(this.due[this.next++]);
    if (this.bellWait > 0) this.bellWait -= DT;
    if (this.tram) this.runTram(); if (this.t === this.gullAt) this.gullComes(); if (this.gull && (this.gull.t -= DT) <= 0) this.gull = null;
    if (this.t % 20 === 0) { this.litterAt.fill(0); for (const l of this.litter) for (let i = -4; i <= 4; i++) { const k = Math.round(l.z / 0.5) + i; if (k >= 0 && k < this.litterAt.length) this.litterAt[k] += 0.22; } }
    for (const l of this.lives) this.run(l);
    for (let i = this.visitors.length - 1; i >= 0; i--) { const v = this.visitors[i]; v.px = v.x; v.pz = v.z; this.move(v); if (v.home && this.isOut(v)) { this.leave(v); this.visitors.splice(i, 1); } }
    this.report.peak = Math.max(this.report.peak, this.visitors.length);
    if (this.t >= this.len) for (const v of this.visitors) if (!v.home && v.state !== 'ride') this.goHome(v);
    if (this.t >= this.len && (this.visitors.length === 0 || this.t >= this.len + 160)) this.finish();
  }
  private isOut(v: Visitor): boolean { return v.state === 'walk' && (v.from === 'beach' ? v.z <= -2.4 : v.z >= this.seaZ - 0.2 && Math.abs(v.x) > WALK - 0.2); }
  private get seaZ(): number { const l = this.lives.find((q) => q.d.id === 'landing'); return l ? l.z : this.length - 1; }

  private arrive(a: { kind: Kind; from: 'beach' | 'sea'; reg: string; want?: string }): void {
    const { r, g } = this, k = KIND[a.kind], id = this.ids++, sea = a.from === 'sea', z = sea ? this.seaZ : -2.5 - r.next() * 0.6, x = sea ? WALK - 0.1 : r.range(-1.2, 1.2);
    const v: Visitor = {
      id, kind: a.kind, size: a.reg ? 1 : k.size, look: r.int(1 << 30), reg: a.reg, x, z, px: x, pz: z, tx: x, tz: 0, dir: sea ? -1 : 1, state: 'walk', timer: 0, goal: 0, purse: Math.round(k.purse * r.range(0.72, 1.35) * g.mods.purse), spent: 0, mood: 56 + r.range(-6, 6) + g.mods.mood, age: 0, stay: r.range(24, 40) * g.mods.stay + (this.live.size && this.lives.some((l) => l.d.id === 'clock') ? 4 : 0), roam: k.roam * r.range(0.6, 1.4), from: a.from,
      need: { thirst: r.range(0.35, 0.95), hunger: r.range(0.1, 0.75), fun: r.range(0.6, 1.15), rest: a.kind === 'elder' ? r.range(0.2, 0.6) : r.range(0, 0.3), loo: r.range(0, 0.25), keep: r.range(0.1, 0.85), fish: a.kind === 'angler' ? 1.2 : r.range(0, 0.3) },
      queasy: 0, been: {}, hold: '', holdT: 0, shield: 0, think: 'none', thinkT: 0, home: false, passed: 0, slot: 0, wants: 0, bumped: 0, said: '|', no: {},
    };
    if (a.want) { const l = this.lives.find((q) => q.d.id === a.want); if (l) v.wants = l.p.id; } if (a.reg) { v.purse += 900; v.stay += 14; v.mood += 4; this.report.reg[a.reg] = []; }
    this.visitors.push(v); this.byId.set(id, v); this.report.heads += v.size; this.report.parties++; this.report.kinds[a.kind] += v.size; this.events.push({ t: 'arrive', v: id }); this.plan(v);
  }
  private leave(v: Visitor): void { this.byId.delete(v.id); this.report.moods.push(Math.round(clamp(v.mood, 0, 100))); this.events.push({ t: 'leave', v: v.id, mood: v.mood }); }
  private say(v: Visitor, what: Thought): void { v.think = what; v.thinkT = 6; if (!v.said.includes(`|${what}|`)) { v.said += `${what}|`; const n = this.report.tally.n; n[what] = (n[what] ?? 0) + 1; } this.events.push({ t: 'think', v: v.id, what }); }
  private lose(what: string, cents: number, l?: Live): void { const n = this.report.tally.lost; n[what] = (n[what] ?? 0) + cents; if (l) l.lost += cents; }

  /** Someone who has turned an offer down does not come back for the same one, unless it gets better or some time has passed. */
  private refuse(v: Visitor, l: Live): void { const tap = l.d.id === 'stand' || l.d.id === 'barrow'; v.no[tap ? 0 : l.p.id] = [v.age, tap ? '' : l.p.pick, tap ? this.price : l.price]; }
  private refused(v: Visitor, l: Live): boolean { const tap = l.d.id === 'stand' || l.d.id === 'barrow', q = v.no[tap ? 0 : l.p.id]; return !!q && v.age - q[0] < 16 && (tap ? this.price >= q[2] : l.p.pick === q[1]); }
  /** How much this party wants what a building has, before walking there is counted. */
  private keen(v: Visitor, l: Live): number {
    const d = l.d, c = this.ctx(); if (l.swap > 0 || l.down > 6 || l.out) return 0; if (d.shelf === 'ease' && d.need === 'keep') return 0; if (d.id === 'landing' || this.refused(v, l)) return 0;
    if (d.price && v.purse < l.price * (isRide(d) ? 1 : 0.9)) return 0;
    let w = d.like[v.kind] * v.need[d.need]; if (w <= 0.02) return 0;
    const been = v.been[l.p.id] ?? 0; if (isRide(d) || d.need === 'fun' || d.need === 'keep' || d.id === 'band') w *= been === 0 ? 1 : 0.22 / been;
    if (l.pick && d.id !== 'oyster' && !isRide(d)) w *= clamp(l.pick.fit(c, v.kind) ** 1.45, 0.12, 2.1); else if (l.pick && isRide(d)) w *= clamp(l.pick.fit(c, v.kind) ** 1.3, 0.25, 1.6);
    if (isRide(d)) {
      if (this.shut(l)) return 0; const k = KIND[v.kind], off = (l.thrill - k.thrill) / 30; w *= 0.25 + 0.95 * Math.exp(-off * off); if (v.queasy + l.queasy * 0.6 > k.stomach) w *= 0.12; if (!d.indoor && this.wet) w *= 0.4; if (d.indoor && this.wet) w *= 1.7;
    } else if (this.wet && !d.indoor && d.id !== 'brolly' && !(d.id === 'stand' && isHot(this.recipe, this.sip))) w *= 0.62;
    if (d.id === 'stand' || d.id === 'barrow') { const s = this.sip; w *= clamp(cupWorth(s, isHot(this.recipe, s)) / 64, 0.45, 1.5) * (this.g.poster === 'lemon' ? 1.7 : 1) * (0.6 + 0.4 * Math.min(1.2, 60 / Math.max(20, this.price))); }
    if (d.id === 'bench') w *= (1 - 0.7 * Math.min(1, this.at(this.noise, l.z)) * (v.kind === 'couple' || v.kind === 'elder' ? 1 : 0.3)) * (1 + 0.5 * this.at(this.beauty, l.z)) * (this.wet ? 0.3 : 1); if (d.id === 'band') w *= this.wet ? 0.2 : 1; if (d.id === 'scope') w *= this.sky === 'fog' ? 0.1 : this.g.mods.whale ? 3 : 1;
    if (d.calm && d.id !== 'bench') w *= 1 - 0.3 * Math.min(1, this.at(this.noise, l.z)) * (v.kind === 'elder' || v.kind === 'couple' ? 1 : 0.3);
    if (l.fresh) w *= 1.35; return w * this.g.mods.keen;
  }
  /** Closed by the weather. */
  shut(l: Live): boolean { const w = this.g.weather.wind + (this.g.mods.gusty ? 0 : 0); return (l.d.tall && w >= 3 && this.at(this.lee, l.z) < 0.6) || (l.d.id === 'boats' && w >= 3) || (this.sky === 'storm' && isRide(l.d) && !l.d.indoor) || (l.d.id === 'coaster' && !this.g.track?.ok); }
  private near(v: Visitor, l: Live): number {
    const fog = this.sky === 'fog' ? 0.45 : 1; let reach = 11 * fog * this.g.mods.sight; if (l.d.landmark) reach += 14 * fog; if (l.d.id === 'coaster' || l.d.id === 'wheel' || l.d.id === 'tower') reach += 22 * fog; if (l.d.smell) reach += l.d.smell * (this.g.weather.wind === 1 || this.g.weather.wind === 2 ? 1.2 : 0.85); if (l.draw > 6) reach += l.level * 2; if (v.wants === l.p.id) reach = 999; if (l.you) reach += 3;
    const dist = Math.abs(l.z - v.z), far = Math.max(0, dist - reach); let n = Math.exp(-far / 7) * (1 - 0.0035 * dist * (v.kind === 'elder' ? 2 : 1)); if (this.dark && this.at(this.lit, l.z) < 0.25) n *= 0.4; return Math.max(0, n);
  }
  /** Picks where to go next: something they want and can see, a stroll, or home. */
  private plan(v: Visitor): void {
    if (v.home) return; const r = this.r, L = this.lives, w: number[] = []; let top = 0;
    for (const l of L) { let k = this.keen(v, l) * this.near(v, l); if (v.wants === l.p.id) k += 5; if (l.queue.length > 5) k *= 0.6; w.push(k > 0.1 ? k ** 1.5 : 0); if (k > top) top = k; }
    const tired = v.need.rest > 0.9 ? 0.5 : 0, late = v.age > v.stay ? 3 + (v.age - v.stay) * 0.4 : 0, broke = v.purse < 60 ? 0.6 : 0, sad = v.mood < 34 ? 1.2 : 0; const home = 0.04 + tired + late + broke + sad; w.push(home);
    // With nothing in sight worth the walk, they go as far as they feel like and turn round.
    const far = v.kind === 'angler' ? this.length - 1.5 : Math.min(this.length - 1, v.roam), stroll = v.passed ? 0.02 : v.kind === 'angler' ? 1.3 : 0.22; w.push(stroll);
    const i = r.weigh(w); v.state = 'walk';
    if (i < L.length) { v.goal = L[i].p.id; if (v.wants === v.goal) v.wants = 0; v.tz = L[i].z + r.range(-0.5, 0.5); v.tx = L[i].x * 0.62; }
    else if (i === L.length) this.goHome(v);
    else { v.goal = 0; v.passed = 1; v.tz = clamp(v.from === 'sea' ? this.length - far : far, 1, this.length - 0.8); v.tx = v.kind === 'angler' ? (r.chance(0.5) ? 1 : -1) * (WALK - 0.25) : r.range(-1, 1); }
    v.dir = v.tz >= v.z ? 1 : -1;
  }
  private goHome(v: Visitor): void { if (v.state === 'queue') this.unqueue(v); if (v.state === 'tram' && this.tram) this.tram.riders--; v.home = true; v.state = 'walk'; v.goal = 0; v.tz = v.from === 'beach' ? -2.6 : this.seaZ; v.tx = v.from === 'beach' ? this.r.range(-1.2, 1.2) : WALK; v.dir = v.tz >= v.z ? 1 : -1; }
  private unqueue(v: Visitor): void { const l = this.live.get(v.goal); if (l) { const i = l.queue.indexOf(v.id); if (i >= 0) l.queue.splice(i, 1); } }

  private move(v: Visitor): void {
    const { g, r } = this, k = KIND[v.kind], w = g.weather; v.age += DT; if (v.thinkT > 0) v.thinkT -= DT;
    // Needs build up as the day goes on, faster in the heat.
    const hot = clamp((this.temp - 72) / 25, 0, 1.2), sh = Math.min(1, this.at(this.shade, v.z)); v.need.thirst = Math.min(1.35, v.need.thirst + DT * (0.012 + hot * 0.03) * g.mods.thirst); v.need.hunger = Math.min(1.2, v.need.hunger + DT * 0.014); v.need.fun = Math.min(1.1, v.need.fun + DT * 0.008); v.need.keep = Math.min(1, v.need.keep + DT * 0.004); v.queasy = Math.max(0, v.queasy - DT * 1.5);
    if (v.state !== 'sit' && v.state !== 'ride' && v.state !== 'tram') v.need.rest = Math.min(1.4, v.need.rest + DT * (v.kind === 'elder' ? 0.03 : 0.014) * (1 + hot * (1 - 0.8 * sh)));
    if (v.holdT > 0 && (v.holdT -= DT) <= 0) { this.drop(v); v.hold = ''; }
    if ((this.t + v.id) % 10 === 0) this.feel(v, sh);
    switch (v.state) {
      case 'walk': {
        const slow = g.broken.length && this.brokenAt(v.z) ? 0.6 : 1, sp = k.speed * slow * (v.home && this.t >= this.len ? 1.7 : v.home ? 1.2 : 1) * (this.wet ? 1.15 : 1), dz = v.tz - v.z, dx = v.tx - v.x;
        const step = Math.min(Math.abs(dz), sp * DT); v.z += Math.sign(dz) * step; v.dir = Math.abs(dz) > 0.05 ? Math.sign(dz) : v.dir; const side = Math.abs(dz) > 3 ? (v.dir > 0 ? 0.75 : -0.75) + ((v.look % 100) / 100 - 0.5) * 1.3 : v.tx; const ex = side - v.x; v.x += clamp(ex, -sp * DT * 0.5, sp * DT * 0.5);
        if (Math.abs(dz) > 9 && this.tram && Math.abs(this.tram.z - v.z) < 0.7 && this.tram.dir === Math.sign(dz) && this.tram.riders < 8 && v.z > 0.5) { v.state = 'tram'; this.tram.riders++; break; }
        if (v.from === 'sea' && v.z < 2.2 && !v.been[-8888]) { v.been[-8888] = 1; this.report.through += v.size; }
        if (!v.home || this.t < this.len) this.passing(v);
        if (v.state === 'walk' && Math.abs(v.tz - v.z) < 0.12 && Math.abs(dx) < 0.9) this.reached(v); break;
      }
      case 'tram': { const t = this.tram!; v.z = t.z; v.x = 0; if (Math.abs(t.z - v.tz) < 1.2 || (t.dir !== Math.sign(v.tz - v.z) && Math.abs(v.tz - v.z) > 0.5)) { t.riders--; v.state = 'walk'; } break; }
      case 'queue': {
        const l = this.live.get(v.goal)!, i = l.queue.indexOf(v.id); v.timer += DT; const sx = l.x * (0.74 - 0.05 * Math.min(4, i)), sz = l.z + (l.p.id % 2 ? 1 : -1) * i * 0.62; v.x += clamp(sx - v.x, -0.16, 0.16); v.z += clamp(sz - v.z, -0.2, 0.2); v.slot = i;
        const wait = k.patience * g.mods.patience * (isRide(l.d) ? 1.7 : 1); if (v.timer > wait) { this.say(v, 'line'); v.mood -= 7; this.lose('line', l.price || this.price, l); l.queue.splice(i, 1); v.been[l.p.id] = (v.been[l.p.id] ?? 0) + 1; this.plan(v); } else if (v.timer > wait * 0.45 && (this.t + v.id) % 14 === 0) v.mood -= 0.8; break;
      }
      case 'ride': break;
      case 'sit': v.timer -= DT; v.need.rest = Math.max(0, v.need.rest - DT * 0.2); if ((this.t + v.id) % 10 === 0) v.mood += 0.5 + 0.9 * Math.min(1, this.at(this.beauty, v.z)) + (this.dark && v.kind === 'couple' ? 0.8 : 0); if (v.timer <= 0) { const l = this.live.get(v.goal); if (l) l.tide--; this.plan(v); } break;
      case 'watch': v.timer -= DT; v.need.rest = Math.max(0, v.need.rest - DT * 0.06); if (v.timer <= 0) { const l = this.live.get(v.goal); if (l) l.tide -= v.size; this.plan(v); } break;
      case 'fish': {
        v.timer -= DT; v.need.rest = Math.max(0, v.need.rest - DT * 0.03); const calm = 1 - 0.6 * Math.min(1, this.at(this.noise, v.z)); if ((this.t + v.id) % 30 === 0) { v.mood += 0.8 * calm; const bait = v.hold === 'bait' ? (v.bumped ? 0.34 : 0.14) : 0.07; if (r.chance(bait * calm * g.mods.fish * v.size)) { this.report.catches++; v.mood += 7; this.say(v, 'catch'); this.events.push({ t: 'catch', v: v.id, x: v.x, z: v.z }); if (v.reg) this.note(v, 'catch'); } }
        if (v.timer <= 0) { v.need.fish = 0; v.hold = ''; v.holdT = 0; this.plan(v); } break;
      }
    }
    void w;
  }
  private brokenAt(z: number): boolean { const b = Math.floor(z / BAY); return this.g.broken.includes(b); }
  /** Small things about a place that lift or lower the mood, once a second. */
  private feel(v: Visitor, sh: number): void {
    const g = this.g, w = g.weather, soft = v.shield > 0 || g.poster === 'cosy' ? 0.35 : 1, wind = w.wind * (1 - 0.7 * Math.min(1, this.at(this.lee, v.z))); if (v.state === 'ride') return;
    const beauty = Math.min(1.4, this.at(this.beauty, v.z)), noise = Math.min(1.2, this.at(this.noise, v.z)); let m = 0.22 * beauty * (v.kind === 'couple' || v.kind === 'elder' ? 1.5 : 1);
    if (noise > 0.3) m += v.kind === 'teen' || v.kind === 'kid' ? 0.12 : v.kind === 'elder' || v.kind === 'angler' || v.kind === 'couple' ? -0.3 * noise * g.mods.loud : 0;
    if (this.wet) m -= 0.55 * soft * (1 - 0.7 * sh); if (wind >= 2) m -= 0.2 * wind * soft; if (this.temp < 60) m -= 0.25 * soft; if (this.temp > 92 && sh < 0.4) m -= 0.25; const lit = this.at(this.litterAt, v.z); if (lit > 0.4) { m -= 0.45 * lit; if (this.r.chance(0.05)) this.say(v, 'litter'); }
    if (this.dark) { const l = this.at(this.lit, v.z); if (l < 0.25 && v.z > 1) { m -= 0.5; if (this.r.chance(0.05)) this.say(v, 'dark'); } else m += v.kind === 'couple' ? 0.4 : 0.15; }
    if (v.need.rest > 0.85) { m -= 0.35; if (v.need.rest > 1 && this.r.chance(0.08)) this.say(v, 'tired'); } if (v.need.loo > 0.95) { m -= 0.8; if (this.r.chance(0.12)) this.say(v, 'loo'); }
    if (this.brokenAt(v.z)) m -= 0.4; if (this.wet && soft === 1 && this.r.chance(0.03)) this.say(v, 'wet'); if (v.thinkT <= 0 && beauty > 0.9 && v.mood > 62 && this.r.chance(0.02)) this.say(v, 'view');
    v.mood = clamp(v.mood + m, 0, 100);
  }
  /** Called while walking: something they pass may tempt them in. */
  private passing(v: Visitor): void {
    if (v.home && v.age > v.stay + 12) return;
    for (const l of this.lives) {
      if (l.p.id === v.goal || Math.abs(l.z - v.z) > 0.16 || l.d.shelf === 'grand') continue; const key = -l.p.id; if ((v.been[key] ?? -9) > v.age - 6) continue; v.been[key] = v.age;
      const w = this.keen(v, l); if (w > 0.16 && this.r.chance(clamp(w * (v.home ? 0.38 : 0.62), 0, 0.85)) && l.queue.length < 7) { v.goal = l.p.id; v.tz = l.z; v.tx = l.x * 0.62; v.home = false; this.reached(v); return; }
    }
  }
  private reached(v: Visitor): void {
    if (v.home) return; const l = this.live.get(v.goal), r = this.r;
    if (!l) { if (v.kind === 'angler' && v.need.fish > 0.4 && v.z > this.length * 0.35) { v.state = 'fish'; v.timer = r.range(12, 20); v.x = Math.sign(v.tx || 1) * (WALK - 0.2); if (!v.hold) v.hold = 'rod'; if (v.z > this.length * 0.7) this.report.far++; return; } this.plan(v); return; }
    if (v.z > 40) this.report.far++;
    if (this.keen(v, l) <= 0.02) { if (l.out && l.d.id !== 'oyster') { this.say(v, 'sold'); v.mood -= 4; this.lose('sold', this.price, l); } else if (isRide(l.d) && this.shut(l)) this.say(v, 'shut'); v.been[l.p.id] = (v.been[l.p.id] ?? 0) + 1; this.plan(v); return; }
    if (l.d.id === 'bench' || l.d.id === 'shade') { if (l.tide >= l.seats) { v.been[l.p.id] = 1; v.need.rest *= 0.96; this.plan(v); return; } l.tide++; l.served++; v.state = 'sit'; v.timer = r.range(4, 7.5) * (v.kind === 'elder' || v.kind === 'couple' ? 1.25 : 1); v.stay += 4; v.x = l.x * 0.97; v.z = l.z + (l.tide - 1.5) * 0.42; this.report.bench++; if (r.chance(0.4)) this.say(v, 'sit'); if (v.reg) this.note(v, l.d.id); return; }
    if (l.d.id === 'band') { l.tide += v.size; v.state = 'watch'; v.timer = r.range(6, 10); v.stay += 7; v.mood += 5 * clamp(l.pick!.fit(this.ctx(), v.kind), 0.2, 2); v.been[l.p.id] = (v.been[l.p.id] ?? 0) + 1; v.z = l.z + r.range(-2.6, 2.6); v.x = l.x * r.range(0.05, 0.6); l.served += v.size; if (l.pick!.fit(this.ctx(), v.kind) > 1) this.say(v, 'music'); if (v.reg) this.note(v, 'band'); return; }
    v.state = 'queue'; v.timer = 0; l.queue.push(v.id);
  }

  // ---- Stalls and rides ----

  private run(l: Live): void {
    if (l.swap > 0) l.swap -= DT; if (l.down > 0) { l.down -= DT; if (l.down <= 0) this.events.push({ t: 'mend', b: l.p.id }); if (!isRide(l.d)) return; }
    if (isRide(l.d) && l.d.id !== 'slide') return this.ride(l);
    if (l.busy > 0) { l.busy -= DT; return; } if (!l.queue.length || l.swap > 0) return;
    const v = this.byId.get(l.queue[0]); if (!v) { l.queue.shift(); return; } if (Math.abs(v.z - l.z) > 0.9 || Math.abs(v.x - l.x) > 1.2) return;
    l.queue.shift(); const pays = this.sell(v, l); l.busy = l.d.serve * l.speed * (l.pick?.serve ?? 1) * (pays ? 0.75 + 0.25 * v.size : 0.35);
    v.been[l.p.id] = (v.been[l.p.id] ?? 0) + 1; this.plan(v);
  }
  private pay(v: Visitor, l: Live, cents: number, cost: number): void {
    v.purse -= cents; v.spent += cents; this.took += cents; l.took += cents; l.cost += cost; this.spent += cost; l.heads += v.size; this.events.push({ t: 'sale', b: l.p.id, v: v.id, cents, x: l.x, z: l.z });
  }
  private sell(v: Visitor, l: Live): boolean {
    const d = l.d, g = this.g, k = KIND[v.kind], r = this.r; if (v.reg) this.note(v, d.id);
    if (d.id === 'loo') { v.need.loo = 0; v.mood += 4; l.served += v.size; this.report.loo += v.size; return true; }
    if (d.id === 'stand' || d.id === 'barrow') return this.pour(v, l);
    if (d.id === 'scope') { if (v.purse < l.price) return false; this.pay(v, l, l.price, 0); v.need.fun -= 0.25; v.mood += g.mods.whale ? 14 : 5; l.sold++; this.say(v, g.mods.whale ? 'wow' : 'view'); return true; }
    if (d.id === 'faceboard') { if (v.purse < l.price * v.size) return false; this.pay(v, l, l.price * v.size, 0); v.need.fun -= 0.16; v.mood += 7; l.sold += v.size; return true; }
    if (d.id === 'well') { if (v.purse < l.price) return false; this.pay(v, l, l.price * v.size, 0); v.need.fun -= 0.12; v.mood += 5; l.sold += v.size; return true; }
    const c = this.ctx(), fit = d.id === 'oyster' ? 1 : isRide(d) ? clamp(l.pick?.fit(c, v.kind) ?? 1, 0.5, 1.4) : (l.pick?.fit(c, v.kind) ?? 1), need = v.need[d.need], units = d.need === 'keep' || d.need === 'fish' ? 1 : v.size;
    if (d.id === 'oyster' && l.plates < units) { if (!l.out) { l.out = true; this.events.push({ t: 'soldout', b: l.p.id, what: 'oysters' }); } this.lose('sold', l.price * units, l); this.say(v, 'sold'); v.mood -= 3; return false; }
    const fishy = d.id === 'fry' ? 1 + Math.min(0.22, g.fish * 0.03) : 1;
    const worth = d.price * LEVEL.price[l.level] * 1.32 * fit * (0.62 + 0.5 * need) * k.free * (0.84 + g.name / 310) * (0.8 + v.mood / 300) * r.range(0.78, 1.28) * l.worth * fishy * (d.id === 'oyster' ? 1.08 : 1);
    if (worth < l.price) { const sour = worth * 1.25 < l.price && fit < 0.9; this.say(v, sour ? 'odd' : 'dear'); v.mood -= sour ? 1.5 : 3; if (!sour) this.report.dearNo++; this.lose(sour ? `odd:${l.p.id}` : 'dear', l.price * units, l); this.refuse(v, l); return false; }
    const cents = l.price * units; if (v.purse < cents) { v.purse = Math.min(v.purse, l.price - 1); return false; }
    const share = l.pick?.cog ?? d.cog; let cost = Math.round(d.price * LEVEL.price[l.level] * share * units * g.mods.cog); if (d.id === 'fry' && g.fish > 0) cost = Math.round(cost * (1 - Math.min(0.35, g.fish * 0.05))); if (d.id === 'oyster') { l.plates -= units; cost = 0; }
    this.pay(v, l, cents, cost); l.sold += units; l.served += v.size; const gain = clamp((worth / l.price - 1) * 13, 0.5, 9) + l.moodUp; v.mood = clamp(v.mood + gain, 0, 100);
    if (worth / l.price > 1.75) this.say(v, 'bargain'); else if (fit > 1.35 && r.chance(0.5)) this.say(v, 'lovely');
    if (isRide(d)) { this.report.rides += v.size; v.need.fun -= 0.3; v.mood += 4; v.queasy += l.queasy * 0.5; if (v.reg) this.note(v, `rode:${d.id}`); return true; }
    if (d.need === 'hunger') { v.need.hunger = Math.max(0, v.need.hunger - 0.75); v.need.thirst += 0.2; v.hold = d.id; v.holdT = r.range(4, 7); if (v.queasy > 34 && d.id === 'fry') this.sick(v); }
    if (d.id === 'tea') { v.need.thirst = Math.max(0, v.need.thirst - 0.8); v.need.loo += 0.3; v.queasy *= 0.4; if (l.p.pick !== 'counter') { v.need.rest *= 0.25; v.stay += 9; v.mood += 4; if (this.wet) v.age -= 4; } else { v.hold = 'tea'; v.holdT = 5; } }
    if (d.need === 'keep') { v.need.keep = 0.02; if (d.id === 'brolly') { v.shield = 1; v.stay += 10; v.hold = l.p.pick === 'rain' ? 'brolly' : l.p.pick === 'sun' ? 'hat' : 'scarf'; v.holdT = 99; } else if (d.id === 'lantern') { v.hold = 'lantern'; v.holdT = 40; v.stay += 6; } }
    if (d.id === 'photo') { v.mood += 5 * Math.min(1, this.at(this.beauty, l.z)); }
    if (d.need === 'fun') { v.need.fun = Math.max(0, v.need.fun - 0.38); if (d.id === 'hoopla') { const p = { easy: 0.5, fair: 0.27, hard: 0.07 }[l.p.pick] ?? 0.27; if (r.chance(p)) { v.mood += l.p.pick === 'hard' ? 16 : 7; v.hold = l.p.pick === 'hard' ? 'bear' : 'prize'; v.holdT = 99; this.report.wins++; this.say(v, 'won'); this.events.push({ t: 'won', v: v.id }); if (v.reg) this.note(v, 'won'); } else if (l.p.pick === 'hard') { v.mood -= v.kind === 'kid' ? 6 : 1; this.say(v, 'lost'); } } if (d.id === 'arcade') { v.mood += { loose: 5, even: 1, tight: -3 }[l.p.pick] ?? 0; v.need.rest += 0.02; } if (d.id === 'kite') { v.hold = 'kite'; v.holdT = 60; } }
    if (d.id === 'fortune') this.fortune(v, l); if (d.need === 'fish') { v.hold = 'bait'; v.holdT = 99; v.bumped = l.p.pick === g.biting ? 1 : 0; if (v.kind === 'angler') { v.passed = 0; v.need.fish = 1; } else v.need.fish = 0; }
    return true;
  }
  private fortune(v: Visitor, l: Live): void {
    v.mood += 4; const open = this.lives.filter((q) => q !== l && earns(q.d) && !this.shut(q) && !v.been[q.p.id] && v.purse >= q.price && q.d.like[v.kind] > 0.3); if (!open.length || l.p.pick === 'love') { if (l.p.pick === 'love' && v.kind === 'couple') { v.mood += 10; v.stay += 8; } return; }
    const pick = l.p.pick === 'far' ? open.reduce((a, b) => (b.z > a.z ? b : a)) : open.reduce((a, b) => (b.queue.length / (b.seats || 1) + b.heads * 0.01 < a.queue.length / (a.seats || 1) + a.heads * 0.01 ? b : a)); v.wants = pick.p.id; v.stay += 8; v.need[pick.d.need] = Math.max(v.need[pick.d.need], 0.95);
  }
  private pour(v: Visitor, l: Live): boolean {
    const { g, recipe: R } = this, sip = this.sip, hot = isHot(R, sip), r = this.r, k = KIND[v.kind];
    const worth = cupWorth(sip, hot) * LEVEL.price[l.d.id === 'barrow' ? this.standLevel() : l.level] * (0.6 + 0.55 * v.need.thirst) * k.free * (0.84 + g.name / 310) * (0.8 + v.mood / 300) * r.range(0.8, 1.26) * l.worth * g.mods.lemon * (g.poster === 'lemon' ? 1.12 : 1), t = taste(R, v.kind, sip);
    // The price is on the board, so they judge it before the first sip.
    if (worth * Math.max(0.75, Math.min(1.25, t.q + 0.1)) < this.price * (g.poster === 'penny' ? 0.8 : 1)) { const looks = t.flaw && t.q < 0.8 && worth * 1.1 >= this.price; this.say(v, looks ? (t.flaw as Thought) : 'dear'); v.mood -= 2.5; if (!looks) this.report.dearNo++; this.lose(looks ? t.flaw : 'dear', this.price * v.size, l); this.refuse(v, l); return false; }
    let cups = 0; for (let i = 0; i < v.size; i++) { if (v.purse < this.price * (cups + 1)) break; if (!this.draw(l)) break; cups++; }
    if (!cups) { this.say(v, 'sold'); v.mood -= 5; this.lose('sold', this.price * v.size, l); return false; }
    const cost = EXTRA[R.extra].cost * cups, price = Math.round(this.price * (g.poster === 'penny' ? 0.8 : 1)); this.pay(v, l, price * cups, cost); l.sold += cups; this.report.cups += cups; this.report.cupTook += price * cups; this.report.cupQ += t.q * cups; if (hot) this.report.hot += cups; if (price >= 150) this.report.dearCups += cups; l.served += cups;
    v.need.thirst = Math.max(0, v.need.thirst - 0.45 - 0.5 * Math.min(1, t.q)); v.need.loo += 0.34; if (R.extra === 'ginger') v.queasy *= 0.3; v.hold = 'cup'; v.holdT = r.range(4, 7);
    v.mood = clamp(v.mood + (t.q - 0.62) * 17 + clamp(((worth * t.q) / this.price - 1) * 5, -3, 5) + l.moodUp, 0, 100); if (g.poster === 'lemon') v.mood = clamp(v.mood + (t.q - 0.85) * 22, 0, 100);
    if (t.flaw && t.q < 0.9) { this.say(v, t.flaw as Thought); this.lose(t.flaw, Math.round(this.price * v.size * (1 - t.q) * 0.6), l); } else if (t.q > 1.05) this.say(v, worth / this.price > 1.9 ? 'bargain' : 'lovely'); if (v.reg) { this.note(v, `q:${Math.round(t.q * 100)}`); this.note(v, `cup:${R.lemon},${R.sugar},${R.ice},${R.extra},${this.price}`); }
    // Someone who liked it a lot, on a hot day, comes back for more.
    if (t.q > 1 && this.temp > 80) v.been[l.p.id] = 0; return true;
  }
  private standLevel(): number { return this.lives.find((l) => l.d.id === 'stand')?.level ?? 1; }
  /** Takes one cup out of the stock. Lemons and sugar go a jug at a time. */
  private draw(l: Live): boolean {
    const s = this.stock, R = this.recipe, less = this.g.works.includes('press') ? 0.8 : 1; const need = l.jug <= 0, lem = Math.max(1, Math.round(R.lemon * less)), out = s.cups < 1 ? 'cups' : s.ice < R.ice ? 'ice' : need && s.lemons < lem ? 'lemons' : need && s.sugar < R.sugar ? 'sugar' : '';
    if (out) { if (!l.out) { l.out = true; this.events.push({ t: 'soldout', b: l.p.id, what: out }); if (!this.report.soldOutAt) { this.report.soldOutAt = this.hour; this.report.soldOutOf = out; } } return false; }
    if (need) { s.lemons -= lem; s.sugar -= R.sugar; l.jug = JUG; this.events.push({ t: 'jug', b: l.p.id }); } l.jug--; s.cups--; s.ice -= R.ice; return true;
  }
  private ride(l: Live): void {
    if (l.run > 0) {
      l.run -= DT; if (l.run > 0) return; this.events.push({ t: 'ride', b: l.p.id, on: false });
      for (const id of l.riders) { const v = this.byId.get(id); if (v) this.offRide(v, l); } l.riders = [];
      const p = 0.011 * (l.p.pick === 'wild' ? 1.7 : l.p.pick === 'gentle' ? 0.5 : 1) * this.g.mods.breaks; if (this.r.chance(p)) { l.down = 16; this.report.broke++; this.events.push({ t: 'break', b: l.p.id }); } l.busy = 1.2 * l.speed; return;
    }
    if (l.down > 0 || l.busy > 0) { l.busy -= DT; return; } if (!l.queue.length || this.shut(l)) return;
    let seats = l.seats, wait = 0; for (const id of l.queue) { const v = this.byId.get(id); if (v) { wait = Math.max(wait, v.timer); seats -= v.size; } } if (seats > 0 && wait < 3.2) return;
    seats = l.seats; const on: Visitor[] = []; for (let i = 0; i < l.queue.length && seats > 0; ) { const v = this.byId.get(l.queue[i]); if (!v) { l.queue.splice(i, 1); continue; } if (v.size > seats) { i++; continue; } l.queue.splice(i, 1); if (this.board(v, l)) { seats -= v.size; on.push(v); } else { v.been[l.p.id] = (v.been[l.p.id] ?? 0) + 1; this.plan(v); } }
    if (!on.length) return; l.riders = on.map((v) => v.id); for (const v of on) { v.state = 'ride'; v.hold = v.holdT > 50 ? v.hold : ''; } const pace = PACE[l.p.pick]?.time ?? 1; l.runLen = l.run = (l.d.id === 'coaster' ? this.g.track!.time : l.d.serve) * pace; this.events.push({ t: 'ride', b: l.p.id, on: true });
  }
  private board(v: Visitor, l: Live): boolean {
    const d = l.d, k = KIND[v.kind], off = (l.thrill - k.thrill) / 34, match = 0.55 + 0.75 * Math.exp(-off * off), fit = clamp(l.pick?.fit(this.ctx(), v.kind) ?? 1, 0.5, 1.5);
    const worth = (d.id === 'coaster' ? d.price * (0.5 + l.thrill / 90) : d.price) * LEVEL.price[l.level] * 1.3 * match * (0.7 + 0.3 * fit) * (0.62 + 0.5 * v.need.fun) * k.free * (0.84 + this.g.name / 310) * (0.8 + v.mood / 300) * this.r.range(0.8, 1.28) * l.worth, cents = l.price * v.size;
    if (worth < l.price || v.purse < cents) { if (v.purse >= cents) { this.say(v, 'dear'); this.report.dearNo++; this.lose('dear', cents, l); v.mood -= 2.5; this.refuse(v, l); } return false; }
    this.pay(v, l, cents, Math.round(d.price * d.cog * v.size)); l.sold += v.size; l.served += v.size; this.report.rides += v.size; v.wants = 0; return true;
  }
  private offRide(v: Visitor, l: Live): void {
    const k = KIND[v.kind], r = this.r, off = l.thrill - k.thrill; v.state = 'walk'; v.x = l.x * 0.7; v.z = l.z + r.range(-1, 1); v.need.fun = Math.max(0, v.need.fun - 0.42); v.need.rest = Math.max(0, v.need.rest - 0.1); v.stay += 5; v.been[l.p.id] = (v.been[l.p.id] ?? 0) + 1; v.queasy += l.queasy;
    v.mood = clamp(v.mood + 11 * Math.exp(-((off / 30) ** 2)) + (l.fresh ? 3 : 0) + l.moodUp + (l.d.id === 'coaster' ? 4 : 0), 0, 100); this.report.rideTop = Math.max(this.report.rideTop, l.thrill); if (v.reg) this.note(v, `rode:${l.d.id}`);
    const smell = this.smell.some((s) => Math.abs(s.z - v.z) < s.r * 0.55); if (v.queasy > k.stomach + (smell ? 0 : 18) && r.chance(smell ? 0.6 : 0.4)) this.sick(v); else if (off > 34) { this.say(v, 'scary'); v.mood -= 7; } else if (off < -34) this.say(v, 'tame'); else if (r.chance(0.35)) this.say(v, 'wow');
    this.plan(v);
  }
  private sick(v: Visitor): void { v.mood -= 16; v.queasy = 0; v.need.hunger = 0.1; this.report.sick++; this.say(v, 'sick'); this.events.push({ t: 'sick', x: v.x, z: v.z }); this.spill(v.x, v.z, 3); if (v.reg) this.note(v, 'sick'); }
  private note(v: Visitor, what: string): void { this.report.reg[v.reg]?.push(what); }
  private drop(v: Visitor): void { if (!['cup', 'fry', 'ices', 'sweet', 'oyster', 'tea'].includes(v.hold) || v.z < 0.5) return; if (this.r.chance(clamp(0.5 * this.g.mods.litter - this.at(this.bin, v.z), 0, 1))) this.spill(v.x, v.z, v.hold === 'cup' || v.hold === 'tea' ? 0 : 1); }
  private spill(x: number, z: number, what: number): void { this.litter.push({ id: this.litterId++, x: clamp(x + this.r.range(-0.4, 0.4), -1.9, 1.9), z: z + this.r.range(-0.3, 0.3), what }); this.report.litter++; this.events.push({ t: 'litter', x, z }); if (this.litter.length > 60) this.litter.shift(); if (this.g.mods.sweeper && this.litter.length > 3 && this.r.chance(this.g.mods.sweeper)) this.litter.shift(); }
  private runTram(): void { const t = this.tram!; t.z += t.dir * 5.4 * DT; if (t.z > this.length - 1.5) { t.dir = -1; } else if (t.z < 1) t.dir = 1; }
  private gullComes(): void { const v = this.visitors.find((q) => ['fry', 'ices', 'sweet'].includes(q.hold) && q.state === 'walk'); if (!v) { this.gullAt = this.t + 60; return; } this.gull = { x: v.x, z: v.z, t: 5 }; v.hold = ''; v.mood -= 7; this.say(v, 'gull'); this.events.push({ t: 'gull', x: v.x, z: v.z }); }

  // ---- What the player can do while it runs ----

  act(a: Act): boolean {
    if (this.over) return false; const g = this.g;
    switch (a.k) {
      case 'price': this.price = clamp(Math.round(a.cents / 5) * 5, 5, 600); return true;
      case 'recipe': this.recipe = { ...a.r }; for (const l of this.lives) if (l.d.id === 'stand' || l.d.id === 'barrow') { l.jug = 0; l.out = false; } return true;
      case 'pick': { const l = this.live.get(a.id), q = l?.d.picks?.find((p) => p.id === a.pick); if (!l || !q || l.d.id === 'sweet' || l.d.id === 'oyster' || l.p.pick === a.pick) return false; l.p = { ...l.p, pick: a.pick }; l.pick = q; l.swap = 3; if (isRide(l.d) && PACE[a.pick] && l.d.id !== 'wheel') { l.thrill = clamp((l.d.thrill ?? 0) + PACE[a.pick].thrill, 2, 100); l.queasy = Math.max(0, (l.d.queasy ?? 0) + PACE[a.pick].queasy); } return true; }
      case 'bell': {
        const l = this.live.get(g.post); if (!l || this.bells <= 0 || this.bellWait > 0) return false; this.bells--; this.bellWait = 6; this.report.bells++; this.events.push({ t: 'bell', b: l.p.id });
        for (const v of this.visitors) { if (v.state !== 'walk' || Math.abs(v.z - l.z) > 17 || v.goal === l.p.id) continue; const w = this.keen(v, l); if (w > 0.08 && this.r.chance(clamp(0.35 + w, 0, 0.95))) { v.home = false; v.goal = l.p.id; v.tz = l.z; v.tx = l.x * 0.62; v.need[l.d.need] += 0.18; v.mood += 1; v.dir = v.tz >= v.z ? 1 : -1; } } return true;
      }
      case 'mend': { const l = this.live.get(a.id); if (!l || l.down <= 0) return false; l.down = 0; this.report.mended++; this.events.push({ t: 'mend', b: l.p.id }); return true; }
      case 'sweep': { const i = this.litter.findIndex((l) => l.id === a.id); if (i < 0) return false; const [l] = this.litter.splice(i, 1); this.report.swept++; this.events.push({ t: 'swept', x: l.x, z: l.z }); for (const v of this.visitors) if (Math.abs(v.z - l.z) < 3) v.mood += 0.8; return true; }
      case 'shoo': { if (!this.gull) return false; this.events.push({ t: 'shoo', x: this.gull.x, z: this.gull.z }); this.gull = null; this.report.shooed++; for (const v of this.visitors) if (v.think === 'gull') { v.mood += 9; v.hold = 'ices'; v.holdT = 5; } return true; }
      case 'buy': { const cents = Math.round(packCost(a.g, a.size, g.rate[a.g]) * 1.5); this.stock[a.g] += PACKS[a.g][a.size][0]; this.spent += cents; this.report.extra += cents; for (const l of this.lives) if (l.d.id === 'stand' || l.d.id === 'barrow') l.out = false; return true; }
      case 'hello': { const v = this.byId.get(a.v); if (!v) return false; this.report.helloes++; if (!v.been[-9999]) { v.been[-9999] = 1; v.mood = clamp(v.mood + 1, 0, 100); } return true; }
    }
  }
  visitor(id: number): Visitor | undefined { return this.byId.get(id); }
  building(id: number): Live | undefined { return this.live.get(id); }

  private finish(): void {
    for (const v of this.visitors) this.leave(v); this.visitors = []; this.over = true; const R = this.report; R.took = this.took; R.goods = this.spent; let sum = 0; for (const m of R.moods) sum += m; R.mood = R.moods.length ? sum / R.moods.length : 50; let top = 0;
    for (const l of this.lives) { R.by[l.p.id] = { sold: l.sold, took: l.took, cost: l.cost, heads: l.heads }; if (l.took > top) { top = l.took; R.best = l.p.id; } if (l.d.id === 'oyster') R.extra += 0; }
  }
  /** Runs the rest of the day without showing it. */
  runOut(): Report { while (!this.over) { this.step(); this.events.length = 0; } return this.report; }
}

export interface Crowd { heads: number; by: PerKind; sky: number[]; evening: boolean }
const seaShare = (g: DayIn, k: Kind): number => { const land = g.buildings.some((b) => b.def === 'landing'); if (g.mods.ferry) return k === 'angler' ? 0.5 : 0.92; return land && g.weather.wind < 3 ? (k === 'tripper' ? 0.72 : 0.12) : 0; };
/** How many people a day brings, and of which kind. The morning board uses it too, with the forecast for weather. */
export function crowdOf(g: Pick2, lamps: number): Crowd {
  let draw = 0; const at = each(() => 0), seen: Record<string, number> = {}; for (const b of g.buildings) { const d = DEF[b.def]; let n = d.draw * LEVEL.draw[b.level] * (g.day - b.day < 3 && d.cost > 0 ? 1.45 : 1); if (b.def === 'coaster') n = g.track?.ok ? 16 + g.track.thrill * 0.55 : 0; seen[b.def] = (seen[b.def] ?? 0) + 1; n /= seen[b.def] ** 0.7; if (g.weather.wind >= 3 && d.tall) n *= 0.3; draw += n; for (const k of KINDS) at[k] += n * d.like[k]; }
  const wk = WEEK[(g.day - 1) % 7], evening = lamps >= 3 || g.mods.night, sky = ([0, 1, 2] as const).map((p) => pull(g.weather.parts[p], g.weather.temp - (p === 2 ? 5 : 0), g.weather.wind)), avg = (sky[0] * 0.8 + sky[1] * 1.4 + sky[2] * (evening ? 0.9 : 0.2)) / (evening ? 3.1 : 2.4);
  const soft = g.mods.hardy ? 0.5 + avg * 0.5 : avg, damp = g.poster === 'cosy' ? 0.45 + soft * 0.6 : soft, name = 0.55 + g.name / 110, grey = g.weather.parts[0] === 'fog' || g.weather.parts[0] === 'cloud' || g.weather.parts[0] === 'rain';
  const wx = (k: Kind): number => (k === 'angler' ? (grey ? 1.7 : 0.9) / Math.max(0.55, soft) ** 0.7 : k === 'elder' ? (g.weather.temp > 90 ? 0.7 : 1) : k === 'kid' || k === 'teen' ? (g.weather.temp > 82 ? 1.2 : 1) : 1);
  let sum = 0; const raw = each((k) => { const pullOf = 0.5 + 1.2 * (at[k] / (draw + 14)), eve = evening ? 1 + 0.22 * KIND[k].when[3] : 1, x = g.mix[k] * wk.by[k] * pullOf * eve * wx(k); sum += x; return x; });
  // Each new attraction adds a little less than the one before. A long pier earns by serving people well, not by drowning in them.
  const pulls = draw < 90 ? draw : 90 * (draw / 90) ** 0.72, all = g.base * (13 + pulls) * wk.all * damp * name * STANCE[g.stance].heads * g.mods.heads * (evening ? 1.14 : 1); let heads = 0; const by = each((k) => { const n = ((all * raw[k]) / sum) * g.brings[k]; heads += n; return n; });
  return { heads, by, sky, evening };
}
type Pick2 = Pick3<DayIn, 'buildings' | 'day' | 'weather' | 'base' | 'mix' | 'name' | 'stance' | 'brings' | 'mods' | 'track' | 'poster'>;
type Pick3<T, K extends keyof T> = { [P in K]: T[P] };
const w = (all: number, family: number, kid: number, teen: number, couple: number, elder: number, angler: number, tripper: number): { all: number; by: PerKind } => ({ all, by: { family, kid, teen, couple, elder, angler, tripper } });
export const WEEKDAY = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
export const WEEK = [w(0.84, 0.7, 0.9, 0.7, 0.8, 1.6, 1.3, 0.7), w(0.88, 0.75, 0.9, 0.7, 0.8, 1.7, 1.2, 0.8), w(0.92, 0.9, 1.5, 0.9, 0.9, 1.2, 1, 0.8), w(0.94, 0.8, 0.9, 0.9, 1, 1.4, 1.1, 1.2), w(1.04, 0.8, 0.9, 1.6, 1.5, 0.8, 0.8, 1), w(1.32, 1.5, 1.3, 1.4, 1.2, 0.6, 0.8, 1.3), w(1.26, 1.7, 1.2, 0.8, 1.1, 1.1, 1, 1.3)];
export { ZERO };
export type { Flaw };

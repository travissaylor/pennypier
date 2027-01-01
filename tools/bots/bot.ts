import { CATALOG, DEF, BAY, earns, isRide, type Def } from '../../src/sim/catalog.ts';
import { DRAWINGS, fits, PIECE, test, wayHome } from '../../src/sim/coaster.ts';
import type { Evening } from '../../src/sim/game.ts';
import { bestRecipe, Game, WORKS } from '../../src/sim/game.ts';
import { HANDS } from '../../src/sim/hands.ts';
import { cupWorth, crowdTaste, isHot, type Recipe } from '../../src/sim/lemonade.ts';
import { POSTERS } from '../../src/sim/posters.ts';
import { KINDS, KIND } from '../../src/sim/kinds.ts';
import { clamp, Rng } from '../../src/sim/rng.ts';
import type { Placed, Stance } from '../../src/sim/day.ts';

export type Style = 'careless' | 'sensible' | 'expert' | 'repeat';
export interface Plan { recipe: Recipe; price: number; stance: Stance; poster: string; cups: number; picks: Record<number, string> }

/** Plays the mornings and evenings of a game the way a kind of person would. */
export class Bot {
  r: Rng; fixed: Plan | null = null;
  constructor(readonly g: Game, public style: Style, seed = 1) { this.r = new Rng(seed * 7919 + 13); }

  morning(): void {
    const g = this.g, p = g.pier, f = g.forecast(); if (g.broke) g.borrow(); if (g.world.offer.length) this.keepsake();
    if (p.hap && p.hap.told && !p.hap.prep) { const h = g.world; void h; const prep = this.prep(); g.prepare(prep); }
    if (this.style === 'repeat' && this.fixed) return this.same(); if (this.style === 'careless') return this.careless();
    const expert = this.style === 'expert', ready = POSTERS.filter((x) => g.knows('posters') && (x.id === 'plain' || g.knows(`poster:${x.id}`)));
    // The poster: try each on the forecast crowd and take the one that should earn the most.
    let best = 'plain', top = -1; for (const q of ready) { const c = g.crowd(f, q.id), fit = g.posterFit(q.id, f); if (q.id !== 'plain' && (fit.suit < 0.6 || !fit.ready || fit.fresh < 0.5)) continue; let v = 0; for (const k of KINDS) v += (c.by[k] / KIND[k].size) * KIND[k].purse * KIND[k].free * (0.4 + (expert ? this.spend(k) : 0.4)); v -= g.posterCost(q.id) * (expert ? 2.2 : 3); if (q.id === 'penny') v *= p.name < 45 ? 0.95 : 0.72; if (v > top * (expert ? 1 : 1.03)) { top = v; best = q.id; } }
    p.poster = best; const crowd = g.crowd(f, best), s = g.sip(f);
    if (expert || this.r.chance(0.85)) p.recipe = bestRecipe(crowd.by, s, g.extras); if (!expert) { p.recipe.lemon = clamp(p.recipe.lemon + this.r.int(3) - 1, 1, 9); p.recipe.sugar = clamp(p.recipe.sugar + this.r.int(3) - 1, 1, 9); }
    const q = crowdTaste(p.recipe, crowd.by, s), hot = isHot(p.recipe, s), lvl = [1, 1, 1.22, 1.5][p.buildings.find((b) => b.def === 'stand')!.level], fair = cupWorth(s, hot) * lvl * g.mods().lemon * (0.55 + 0.45 * q) * (0.84 + p.name / 310); p.price = Math.max(10, Math.round((fair * (expert ? 0.9 : this.r.range(0.74, 0.92))) / 5) * 5);
    if (g.knows('stance')) { const rich = KINDS.reduce((a, k) => a + crowd.by[k] * KIND[k].free, 0) / Math.max(1, crowd.heads); p.stance = rich * (0.84 + p.name / 310) > (expert ? 1.07 : 1.1) ? 'dear' : rich < 0.88 && p.name < 55 ? 'cheap' : 'fair'; }
    for (const b of p.buildings) { const d = DEF[b.def]; if (!d.picks) continue; if (b.def === 'oyster') { const n = g.guessOysters(f); b.pick = n > 70 ? 'lots' : n > 34 ? 'some' : 'few'; continue; } if (b.def === 'fortune') { b.pick = 'quiet'; continue; } const w = b.def === 'sweet' ? g.forecast(1) : f; if (expert || this.r.chance(0.72)) g.setPick(b.id, g.bestPick(b, w, b.def === 'sweet' ? g.town.mix : crowd.by).pick); }
    if (g.world.crew.length || HANDS.some((h) => g.knows(`hand:${h.id}`))) this.crew();
    const busiest = [...p.buildings].filter((b) => DEF[b.def].wage && !b.hand).sort((a, b) => (p.last?.by[b.id]?.took ?? 0) - (p.last?.by[a.id]?.took ?? 0))[0]; if (busiest && expert) g.setPost(busiest.id);
    const want = Math.round(g.guessCups(f, best) * (expert ? 1.08 : this.r.range(0.85, 1.2))); this.stock(want); this.fixed ??= null;
  }
  private spend(k: (typeof KINDS)[number]): number { let v = 0; for (const b of this.g.pier.buildings) { const d = DEF[b.def]; if (earns(d)) v += d.like[k] * d.price; } return clamp(v / KIND[k].purse, 0.05, 0.9); }
  private stock(cups: number): void { const g = this.g, p = g.pier, wage = 0, keep = Math.min(p.cash * 0.1, wage); void keep; g.stockFor(cups); }
  /** Yesterday's plan again, whatever the day. */
  private same(): void { const g = this.g, p = g.pier, F = this.fixed!; p.recipe = { ...F.recipe }; p.price = F.price; p.stance = F.stance; p.poster = F.poster; for (const b of p.buildings) if (F.picks[b.id]) g.setPick(b.id, F.picks[b.id]); this.stock(F.cups); }
  /** Remembers today's plan as the one to repeat. */
  freeze(): void { const p = this.g.pier; this.fixed = { recipe: { ...p.recipe }, price: p.price, stance: p.stance, poster: p.poster, cups: this.g.canPour().cups, picks: Object.fromEntries(p.buildings.map((b) => [b.id, b.def === 'sweet' ? b.next ?? b.pick : b.pick])) }; }
  private careless(): void {
    const g = this.g, p = g.pier, r = this.r; if (r.chance(0.35)) p.recipe = { lemon: 3 + r.int(5), sugar: 3 + r.int(5), ice: r.int(5), extra: r.chance(0.3) && g.extras.length ? r.pick(g.extras) : '' }; if (r.chance(0.3)) p.price = clamp(p.price + (r.int(5) - 2) * 10, 20, 150); if (g.knows('stance') && r.chance(0.15)) p.stance = r.pick(['cheap', 'fair', 'dear']);
    const ready = POSTERS.filter((x) => g.knows('posters') && (x.id === 'plain' || g.knows(`poster:${x.id}`))); p.poster = ready.length && r.chance(0.5) ? r.pick(ready).id : 'plain'; for (const b of p.buildings) if (DEF[b.def].picks && r.chance(0.12)) g.setPick(b.id, r.pick(DEF[b.def].picks!).id); if (r.chance(0.3)) this.crew(); this.stock(Math.round(g.guessCups() * r.range(0.4, 1.5)));
  }
  private keepsake(): void { const g = this.g; while (g.world.offer.length) { const o = g.world.offer[0].split(','), like = ['worth', 'ladle', 'shell', 'map', 'boots', 'paint', 'drum', 'ribbon', 'nails', 'hat']; g.choose(this.style === 'careless' ? this.r.pick(o) : like.find((x) => o.includes(x)) ?? o[0]); } }
  private prep(): string { const g = this.g, h = g.pier.hap!, list = ({ rival: ['taste'], heat: ['house', 'fans'], glut: ['fair'], school: ['treat', 'tidy'], storm: ['rope'], fireworks: ['rugs'], glutgull: ['early'], regatta: ['finish'], whale: ['boats'], blight: ['cordial'], film: ['extras'], liner: ['silver'], stars: ['cocoa'], jug: ['glasses', 'enter'] } as Record<string, string[]>)[h.id] ?? []; if (this.style === 'careless' || this.style === 'repeat') return 'none'; for (const id of list) if (g.prepCost(id) < g.pier.cash * 0.4) return id; return h.id === 'jug' ? 'enter' : 'none'; }
  private crew(): void {
    const g = this.g, p = g.pier; for (const h of HANDS) if (g.knows(`hand:${h.id}`) && !g.world.crew.includes(h.id) && h.fee < p.cash * 0.25) g.hire(h.id);
    const free = [...g.world.crew].filter((id) => !p.buildings.some((b) => b.hand === id)); for (const id of free) { const h = HANDS.find((x) => x.id === id)!; const b = p.buildings.filter((x) => DEF[x.def].wage && !x.hand && x.id !== p.post && DEF[x.def].wage < 9000).sort((a, c) => (h.loves.includes(c.def) ? 5 : 0) + DEF[c.def].wage / 1000 - (h.loves.includes(a.def) ? 5 : 0) - DEF[a.def].wage / 1000)[0]; if (b && (this.style !== 'careless' || this.r.chance(0.6))) g.assign(id, b.id); }
  }

  /** What the bell and a watchful eye add during the day. */
  during(day: ReturnType<Game['open']>): void {
    const g = this.g, st = this.style; if (st === 'careless' || st === 'repeat') return; if (day.t % 10) return;
    if (day.bells > 0 && day.bellWait <= 0 && day.t > day.len * 0.2 && day.visitors.length > 4 && (st === 'expert' || day.t % 90 === 0)) g.act(day, { k: 'bell' });
    if (day.gull && st === 'expert') g.act(day, { k: 'shoo' }); for (const l of day.lives) if (l.down > 0 && (st === 'expert' || this.r.chance(0.12))) g.act(day, { k: 'mend', id: l.p.id }); if (day.litter.length && (st === 'expert' ? day.t % 20 === 0 : day.t % 120 === 0)) g.act(day, { k: 'sweep', id: day.litter[0].id });
    if (st === 'expert' && day.t % 100 === 0 && day.lives.some((l) => l.out && l.d.id === 'stand') && day.t < day.len * 0.7) { const first = g.canPour().first; void first; for (const x of ['lemons', 'sugar', 'ice', 'cups'] as const) if ((x === 'lemons' ? day.stock.lemons < day.recipe.lemon : day.stock[x] < (x === 'sugar' ? day.recipe.sugar : 8))) g.act(day, { k: 'buy', g: x, size: 1 }); }
  }

  evening(_e: Evening): void {
    const g = this.g, p = g.pier; if (g.world.offer.length) this.keepsake(); if (p.broken.length && g.mendCost() < p.cash * 0.5) g.mend();
    if (this.style === 'careless' && this.r.chance(0.35)) return;
    for (let i = 0; i < 12; i++) if (!this.buyOne()) break;
  }
  private reserve(): number { const g = this.g; return Math.round(g.usual() * (this.style === 'expert' ? 0.12 : this.style === 'careless' ? 0.05 : 0.2)) + (g.pier.day < 6 ? 250 : 0); }
  private buyOne(): boolean {
    const g = this.g, p = g.pier, cash = p.cash - this.reserve(); const need = g.rungs().filter((x) => !p.rungs.includes(x.id)).map((x) => x.test);
    const half = g.halfCost(), can = !g.halfWhy().startsWith('First') && Math.floor(p.halves / 2) < g.town.stretches.length && !(p.town === 0 && p.halves === 1 && !g.knows('planks')); if (can && half <= cash) return g.extend();
    // Saving up for the next planks matters more than small things, once they are close.
    const saving = can && half < g.usual() * 5 && this.style !== 'careless' ? half : 0; const left = cash - saving * 0.75;
    const wants = [...need.filter((t) => t.startsWith('own:')).map((t) => t.slice(4)), ...(need.some((t) => t === 'thrill') && !g.count('coaster') ? ['coaster'] : [])]; for (const id of wants) if (g.knows(id) && g.price(id) <= cash) { if (g.spots(id).length ? this.put(id) : this.style !== 'careless' && this.room(id, true) && this.put(id)) return true; } if (need.some((t) => t === 'sheltered') && this.shelter(cash)) return true;
    if (need.some((t) => t.startsWith('work:'))) for (const w of ['illumination']) if (g.knows(w) && g.workCost(w) <= cash) return g.work(w); for (const w of ['icebox', 'kettle', 'barometer', 'press', 'tram']) if (g.knows(w) && !p.works.includes(w) && g.workCost(w) <= left * 0.8 && WORKS[w]) return g.work(w);
    if (p.works.includes('illumination') === false && g.knows('illumination') && g.workCost('illumination') < g.usual() * 9 && this.style !== 'careless') { if (g.workCost('illumination') <= cash) return g.work('illumination'); return false; }
    if (g.count('coaster') && this.style !== 'careless' ? this.track(left) : g.count('coaster') && !p.track ? this.track(cash) : false) return true;
    const easy = this.comfort(left); if (easy) return true;
    const fresh = CATALOG.filter((d) => d.cost > 0 && d.shelf !== 'ease' && !(d.id === 'band' && p.halves < 4) && g.knows(d.id) && !g.count(d.id) && !g.spots(d.id).length && g.price(d.id) <= left).sort((a, b) => b.cost - a.cost)[0]; if (fresh && this.style !== 'careless' && this.room(fresh.id) && this.put(fresh.id)) return true;
    const list = CATALOG.filter((d) => d.cost > 0 && d.shelf !== 'ease' && !g.why(d.id) && g.price(d.id) <= left).filter((d) => d.id !== 'screen' && !(d.id === 'band' && p.halves < 4 && this.style !== 'careless')); if (list.length) { const d = this.style === 'careless' ? this.r.pick(list) : list.sort((a, b) => (g.count(a.id) - g.count(b.id)) || this.value(b) - this.value(a))[0]; if (!(g.count(d.id) && this.style !== 'careless' && p.halves * 8 - this.used() < 10)) return this.put(d.id); }
    const ups = p.buildings.filter((b) => g.canUp(b) && g.upCost(b) <= left * (this.style === 'expert' ? 0.9 : 0.6)).sort((a, b) => (p.last?.by[b.id]?.took ?? 0) / g.upCost(b) - (p.last?.by[a.id]?.took ?? 0) / g.upCost(a)); if (ups.length && (this.style !== 'careless' || this.r.chance(0.3))) return g.upgrade(ups[0].id); return false;
  }
  /** Clears a place for something wanted by selling whatever there matters least. */
  private room(id: string, must = false): boolean {
    const g = this.g, p = g.pier, n = DEF[id].bays; let best: number[] | null = null, low = 1e9; const keep = new Set(this.ease().filter(([d, k]) => g.count(d) <= Math.floor(k)).map((x) => x[0])); const n1 = (d: string) => g.count(d), wants = new Set(g.rungs().filter((x) => x.test.startsWith('own:')).map((x) => x.test.slice(4)));
    for (const side of [1, -1] as const) for (let bay = 0; bay + n <= g.bays; bay++) { const hit = p.buildings.filter((b) => b.side === side && b.bay < bay + n && bay < b.bay + DEF[b.def].bays); if (hit.some((b) => b.def === 'stand' || b.def === 'coaster' || wants.has(b.def) || (!must && (keep.has(b.def) || (n1(b.def) === 1 && DEF[b.def].shelf !== 'ease' && DEF[b.def].cost > DEF[id].cost * 0.25 && !this.idle(b)))))) continue; const v = hit.reduce((a, b) => a + g.worthOf(b) * (n1(b.def) === 1 ? 3 : 1) + (keep.has(b.def) ? g.usual() * 0.3 : 0), 0) + this.r.next(); if (v < low) { low = v; best = hit.map((b) => b.id); } }
    if (!best) return false; for (const x of best) g.sell(x); return true;
  }
  /** Something that has stood long enough to be judged and does not pay for its place. */
  private idle(b: Placed): boolean { const g = this.g, p = g.pier; return this.style !== 'careless' && p.halves < 4 && p.town > 0 && p.day - b.day > 5 && (p.last?.by[b.id]?.took ?? 0) - g.wageOf(b) < g.usual() * 0.05; }
  private shelter(cash: number): boolean { const g = this.g; for (const b of g.pier.buildings) if (DEF[b.def].tall && !g.pier.buildings.some((q) => q.def === 'screen' && Math.abs(g.mid(q) - g.mid(b)) <= 5) && !g.why('screen') && g.price('screen') <= cash) { const s = g.spots('screen').map((x) => [Math.abs((x.bay + 0.5) * BAY - g.mid(b)), x] as const).sort((x, y) => x[0] - y[0])[0]; if (s && s[0] <= 5) return !!g.build('screen', s[1].side, s[1].bay); } return false; }
  private used(): number { let n = 0; for (const b of this.g.pier.buildings) n += DEF[b.def].bays; return n; }
  private value(d: Def): number { return (d.draw + d.price / 40) / (d.cost / 10000 + 1); }
  /** How many of each comfort a pier of this size ought to have. */
  private ease(): [string, number][] {
    const g = this.g, p = g.pier, n = p.halves, heads = p.stats.guestsDay; return [['bench', n * 0.55], ['bin', Math.max(heads > 30 ? 1 : 0, n * 0.5)], ['loo', heads > 60 ? Math.ceil(n / 5) : 0], ['shade', n * 0.35], ['flowers', n * 0.4], ['lamp', n * 0.9], ['screen', g.town.twists.some((t) => t.id === 'gusty') ? n * 0.6 : n * 0.15], ['scope', n > 5 ? 1 : 0], ['pinwheels', n * 0.3], ...(n > 4 || heads < 40 && g.pier.town === 0 ? ['faceboard', 'well', 'clock', 'fountain', 'mermaid', 'anchor'] : []).map((id): [string, number] => [id, 1])];
  }
  private comfort(cash: number): boolean {
    const g = this.g; if (this.style === 'careless' && this.r.chance(0.7)) return false; const want = this.ease();
    for (const [id, k] of want) if (g.count(id) < Math.floor(k) && !g.why(id) && g.price(id) <= cash * 0.6) return this.put(id);
    if (this.style !== 'careless') for (const [id, k] of want) if (g.count(id) < Math.floor(k * 0.7) && g.knows(id) && !g.spots(id).length && g.price(id) <= cash * 0.6 && this.room(id)) return this.put(id);
    return false;
  }
  private put(id: string): boolean {
    const g = this.g, p = g.pier, d = DEF[id], spots = g.spots(id); if (!spots.length) return false; const L = g.bays * BAY, mid = (s: { bay: number }) => (s.bay + d.bays / 2) * BAY, near = (z: number, f: (x: Def) => boolean) => Math.min(99, ...p.buildings.filter((b) => f(DEF[b.def])).map((b) => Math.abs(g.mid(b) - z)));
    const score = (s: { side: -1 | 1; bay: number }): number => { const z = mid(s); let v = this.r.next() * (this.style === 'careless' ? 60 : 0.8); if (['bin', 'lamp', 'shade', 'flowers', 'bench', 'loo', 'screen', 'pinwheels', 'well', 'clock', 'fountain', 'mermaid', 'anchor', 'faceboard'].includes(id)) { v += Math.min(id === 'lamp' ? 9 : 12, near(z, (x) => x.id === id)); if (id === 'bench') v += Math.min(6, near(z, (x) => !!x.noise)) - Math.min(6, near(z, (x) => !!x.beauty)); if (id === 'bin') v -= Math.min(6, near(z, (x) => x.shelf === 'food')); if (id === 'screen') v -= Math.min(8, near(z, (x) => !!x.tall)) * 2; } else if (id === 'fry') v += Math.min(9, near(z, (x) => (x.queasy ?? 0) >= 30)) - z * 0.03; else if (isRide(d)) v += z * 0.12 + ((d.queasy ?? 0) >= 30 ? Math.min(9, near(z, (x) => x.id === 'fry')) : 0); else if (id === 'scope' || id === 'landing') v += z * 0.5; else if (d.calm) v += Math.min(5, near(z, (x) => !!x.noise)) - z * 0.05; else v -= z * 0.05; if (g.mods().ferry) v = v + z * 0.1; void L; return v; };
    const s = spots.map((x) => [score(x), x] as const).sort((a, b) => b[0] - a[0])[0][1]; return !!g.build(id, s.side, s.bay);
  }
  /** Lays or improves a coaster with whatever money and pieces there are. */
  private track(cash: number): boolean {
    const g = this.g, p = g.pier, plot = g.plot(), have = g.pieces, r = this.r; let best = '', top = p.track ? g.thrill() + 7 : 0; if (p.track && (this.style === 'careless' || r.chance(0.6))) return false;
    for (let i = 0; i < (this.style === 'expert' ? 60 : 24); i++) { let t = ''; const climb = 2 + r.int(3); for (let j = 0; j < climb; j++) { const id = r.chance(0.5) ? 'U' : 'u'; if (fits(t, id, plot)) break; t += id; } for (let j = 0; j < 3 + r.int(8); j++) { const ids = have.filter((x) => !['u', 'U'].includes(x) || r.chance(0.12)), id = r.pick(ids); if (!fits(t, id, plot)) t += id; } const h = wayHome(t, plot); if (h === null) continue; const full = t + h; if (full.length > 40) continue; const bill = g.trackBill(full); if (bill > cash) continue; const q = test(full), v = q.thrill - Math.max(0, q.queasy - 45) * 0.5 + r.next(); if (q.ok && v > top) { top = v; best = full; } }
    void PIECE; void DRAWINGS; return best ? g.layTrack(best) : false;
  }
}

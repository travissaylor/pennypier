import { describe, expect, it } from 'vitest';
import { pack, Store, unpack, VERSION, type Save, type Shelf } from '../src/app/store.ts';
import { Game, newWorld } from '../src/sim/game.ts';

class Box implements Shelf { m = new Map<string, string>(); full = false; getItem(k: string): string | null { return this.m.get(k) ?? null; } setItem(k: string, v: string): void { if (this.full) throw new Error('full'); this.m.set(k, v); } removeItem(k: string): void { this.m.delete(k); } }
const played = (seed = 7, cash = 1234): Game => { const g = new Game(newWorld(seed)); g.pier.cash = cash; return g; };

describe('saves', () => {
  it('come back as they went in', () => { const b = new Box(), s = new Store(b), g = played(); s.save(g.world, null, 5); expect(new Store(b).load()!.world).toEqual(g.world); });
  it('fall back to the last good one when the newest is damaged', () => {
    const b = new Box(), s = new Store(b); for (const c of [100, 200, 300]) s.save(played(7, c).world, null, 0); const newest = [...b.m].find(([, v]) => unpack(v)?.n === 3)![0];
    for (const bad of [b.m.get(newest)!.slice(0, 900), b.m.get(newest)!.replace('"cash":300', '"cash":999'), '', 'null', '{}', 'nonsense\n{"app":"pennypier"}']) { b.m.set(newest, bad); const t = new Store(b), got = t.load()!; expect(got.world.piers[0].cash).toBe(200); }
    // The next save must not go over the good one that was just used.
    const t = new Store(b); t.load(); t.save(played(7, 400).world, null, 0); expect(new Store(b).load()!.world.piers[0].cash).toBe(400); expect([...b.m.values()].some((v) => unpack(v)?.world.piers[0].cash === 200)).toBe(true);
  });
  it('start fresh when there is nothing to read, without throwing', () => { const b = new Box(); expect(new Store(b).load()).toBeNull(); b.m.set('pennypier.a', 'x'); const s = new Store(b); expect(s.load()).toBeNull(); expect(s.damaged).toBe(1); expect(new Store(null).load()).toBeNull(); });
  it('from an older version are brought up to date and can be played', () => {
    // A save from before parcels, keepsake offers and a few of the counters existed.
    const g = played(), old = JSON.parse(JSON.stringify({ app: 'pennypier', v: 1, n: 1, when: 0, world: g.world })) as Save & Record<string, never>, w = old.world as unknown as Record<string, unknown>; for (const k of ['parcels', 'quiet', 'offer', 'told', 'paints', 'coast']) delete w[k];
    const life = w.life as Record<string, unknown>; for (const k of ['odd', 'extras', 'rode', 'hits']) delete life[k]; const p = (w.piers as Record<string, unknown>[])[0]; for (const k of ['draft', 'trackPaint', 'hapLog', 'fish']) delete p[k]; delete (p.stats as Record<string, unknown>).levels;
    const s = unpack(pack(old))!; expect(s.v).toBe(VERSION); expect(s.world.parcels).toBe(0); expect(s.world.piers[0].cash).toBe(1234); expect(s.evening).toBeNull(); const h = new Game(s.world); h.stockFor(20); const d = h.open(); while (!d.over) d.step(); h.close(d); h.next(); expect(h.pier.day).toBe(2);
  });
  it('from a newer version, or another game, are left alone', () => { const s: Save = { app: 'pennypier', v: VERSION + 1, n: 1, when: 0, world: played().world, evening: null, first: 0 }; expect(unpack(pack(s))).toBeNull(); expect(unpack(pack({ ...s, v: VERSION, app: 'other' as never }))).toBeNull(); });
  it('know when another window has played on', () => {
    const b = new Box(), one = new Store(b); one.save(played(7, 100).world, null, 0); const two = new Store(b); two.load(); expect(two.behind).toBe(false); for (const c of [200, 300, 400]) two.save(played(7, c).world, null, 0);
    expect(one.behind).toBe(true); expect(one.load()!.world.piers[0].cash).toBe(400); expect(one.behind).toBe(false); one.save(played(7, 500).world, null, 0); expect(two.behind).toBe(true);
    // Starting again must not leave the other window holding the newer count.
    one.wipe(); one.save(played(8, 1).world, null, 0); expect(two.behind).toBe(true);
  });
  it('say so when the device refuses to keep them', () => { const b = new Box(), s = new Store(b); b.full = true; expect(s.save(played().world, null, 0)).toBe(false); expect(s.failed).toBe(true); b.full = false; expect(s.save(played().world, null, 0)).toBe(true); expect(s.failed).toBe(false); expect(new Store(null).save(played().world, null, 0)).toBe(false); });
  it('keep settings apart from the game', () => { const b = new Box(), s = new Store(b); s.settings.music = 0.1; s.keep(); s.wipe(); expect(new Store(b).settings.music).toBe(0.1); });
});

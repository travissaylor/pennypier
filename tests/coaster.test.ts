import { describe, expect, it } from 'vitest';
import { cursorOf, DRAWINGS, fits, isClosed, layout, PIECE, PIECES, PLOT, START, test as ride, wayHome } from '../src/sim/coaster.ts';
import { Rng } from '../src/sim/rng.ts';

const lay = (seed: number, n: number): string => { const r = new Rng(seed); let t = ''; for (let i = 0; i < n; i++) { const ok = PIECES.filter((p) => !fits(t, p.id)); if (!ok.length) break; t += r.pick(ok).id; } return t; };
/** The room there is at the end of a finished pier. */
const HEAD = { ...PLOT, back: 8, fore: 8 };
describe('the coaster', () => {
  it('has drawings that fit, close and run', () => { for (const d of DRAWINGS) { let t = ''; for (const id of d.track) { expect(fits(t, id, HEAD), `${d.id} at ${t.length}`).toBe(''); t += id; } expect(isClosed(d.track), d.id).toBe(true); const x = ride(d.track); expect(x.ok, d.id).toBe(true); expect(x.thrill).toBeGreaterThan(5); } });
  it('gets wilder from one drawing to the next', () => { const t = DRAWINGS.map((d) => ride(d.track).thrill); expect([...t].sort((a, b) => a - b)).toEqual(t); });
  it('never breaks its numbers, whatever is laid', () => { for (let s = 0; s < 60; s++) { const t = lay(s, 26), x = ride(t); for (const n of [x.thrill, x.queasy, x.time, x.top, x.drop, x.air, x.length, ...x.speeds]) expect(Number.isFinite(n), t).toBe(true); for (const p of layout(t)) { expect(Number.isFinite(p.x + p.y + p.z)).toBe(true); expect(p.y).toBeGreaterThan(-1); } } });
  it('keeps every piece on the plot', () => { for (let s = 100; s < 140; s++) { const c = cursorOf(lay(s, 22)); expect(c.x).toBeLessThanOrEqual(PLOT.out); expect(c.x).toBeGreaterThanOrEqual(0); expect(c.y).toBeGreaterThanOrEqual(0); expect(c.y).toBeLessThanOrEqual(PLOT.top); } });
  it('finds a way home from anywhere that is not a dead end', () => { let from = 0; for (let s = 0; s < 90; s++) { const t = lay(s, 7); if (t.length < 7) continue; from++; const w = wayHome(t); if (w === null) { expect(PIECES.filter((p) => !fits(t, p.id)).length, t).toBeLessThan(5); continue; } let u = t; for (const id of w) { expect(fits(u, id)).toBe(''); u += id; } expect(isClosed(u)).toBe(true); } expect(from).toBeGreaterThan(20); });
  it('starts at the station', () => { expect(cursorOf('')).toEqual(START); expect(Object.keys(PIECE).length).toBe(PIECES.length); });
});

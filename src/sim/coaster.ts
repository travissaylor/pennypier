import { clamp } from './rng.ts';

/**
 * The coaster is a string of pieces laid from the station, one after another, on a grid over the water.
 * A cell is 3 m, a level is 1.5 m. Heading 0 runs away from the pier, 1 runs out to sea, 2 back to the pier, 3 to the beach.
 */
export const CELL = 3, RISE = 1.5, TOP = 12;
export interface Piece { id: string; name: string; hint: string; cost: number; turn: -1 | 0 | 1; go: number; rise: number; from: string; special?: 'loop' | 'screw' | 'hop' | 'helix' | 'splash' }
const P = (id: string, name: string, hint: string, cost: number, turn: -1 | 0 | 1, go: number, rise: number, from: string, special?: Piece['special']): Piece => ({ id, name, hint, cost, turn, go, rise, from, special });
/** Costs in cents. `turn` is a quarter circle with a radius of one and a half cells. */
export const PIECES: Piece[] = [
  P('s', 'Straight', 'Level track.', 9000, 0, 1, 0, ''), P('l', 'Left', 'A level bend.', 14000, -1, 0, 0, ''), P('r', 'Right', 'A level bend.', 14000, 1, 0, 0, ''),
  P('u', 'Climb', 'Up one level. The chain pulls when speed runs out.', 15000, 0, 1, 1, ''), P('U', 'Steep climb', 'Up two levels.', 24000, 0, 1, 2, ''),
  P('d', 'Dip', 'Down one level.', 12000, 0, 1, -1, ''), P('D', 'Plunge', 'Down three levels at once.', 26000, 0, 1, -3, ''),
  P('m', 'Falling left', 'Bend and drop together.', 20000, -1, 0, -1, ''), P('n', 'Falling right', 'Bend and drop together.', 20000, 1, 0, -1, ''),
  P('h', 'Bunny hop', 'Up and over. Stomachs float.', 26000, 0, 2, 0, 'hop', 'hop'), P('w', 'Wave skim', 'Down to the water and out again. Everyone gets wet.', 34000, 0, 3, 0, 'splash', 'splash'),
  P('o', 'Loop', 'All the way round. It needs speed.', 52000, 0, 1, 0, 'loop', 'loop'), P('c', 'Corkscrew', 'A roll through the air.', 60000, 0, 3, 0, 'screw', 'screw'), P('x', 'Helix', 'A full circle down two levels.', 48000, 0, 0, -2, 'helix', 'helix'),
];
export const PIECE: Record<string, Piece> = Object.fromEntries(PIECES.map((p) => [p.id, p]));
export interface Cursor { x: number; z: number; y: number; h: number }
/** The space the track may use, in cells from the end of the station: out from the pier, and along it both ways. */
export interface Plot { out: number; back: number; fore: number; rocks: [number, number][]; top: number }
export const PLOT: Plot = { out: 9, back: 7, fore: 7, rocks: [], top: TOP };
/** The train leaves the station heading out to sea, and has to come back in from the beach side. */
export const START: Cursor = { x: 0, z: 1, y: 1, h: 1 }, HOME: Cursor = { x: 0, z: -2, y: 1, h: 1 };
export const DIR: [number, number][] = [[1, 0], [0, 1], [-1, 0], [0, -1]];

/** Where a piece ends, and the cells it crosses on the way. Positions are the corners between cells, so bends meet neatly. */
export function after(c: Cursor, p: Piece): Cursor {
  const [dx, dz] = DIR[c.h];
  if (p.special === 'helix') return { ...c, y: c.y + p.rise };
  if (!p.turn) return { x: c.x + dx * p.go, z: c.z + dz * p.go, y: c.y + p.rise, h: c.h };
  const h = (c.h + (p.turn > 0 ? 3 : 1)) % 4, [ex, ez] = DIR[h]; return { x: c.x + dx * 1.5 + ex * 1.5, z: c.z + dz * 1.5 + ez * 1.5, y: c.y + p.rise, h };
}
export interface Pt { x: number; y: number; z: number; roll: number; tag: number; piece: number }
/** Points along one piece, with the height eased so that neighbouring slopes join. */
function trace(c: Cursor, p: Piece, n: number): Pt[] {
  const e = after(c, p), [dx, dz] = DIR[c.h], out: Pt[] = [], add = (x: number, y: number, z: number, roll = 0, tag = 0) => out.push({ x, y, z, roll, tag, piece: n });
  if (p.special === 'loop') {
    // The loop leans sideways a little, so the way out clears the way in.
    const sx = -dz, sz = dx, R = 1.5; for (let i = 1; i <= 28; i++) { const t = i / 28, a = t * Math.PI * 2, y = (1 - Math.cos(a)) * R, f = 0.5 + Math.sin(a) * R * 0.62 * (1 - 0.0) - 0.5 * Math.cos(t * Math.PI), side = 0.42 * Math.sin(t * Math.PI * 2) * 0.6; add(c.x + dx * (f * 1) + sx * side, c.y + y / (RISE / CELL) * 0.5 * 1.0, c.z + dz * f + sz * side, 0, 1); }
    return out;
  }
  if (p.special === 'helix') { const side = 1, sx = -dz * side, sz = dx * side, R = 1.5; for (let i = 1; i <= 24; i++) { const a = (i / 24) * Math.PI * 2; add(c.x + dx * Math.sin(a) * R + sx * (1 - Math.cos(a)) * R, c.y + p.rise * (i / 24), c.z + dz * Math.sin(a) * R + sz * (1 - Math.cos(a)) * R, 0, 4); } return out; }
  if (p.turn) { const [ex, ez] = DIR[e.h]; for (let i = 1; i <= 8; i++) { const a = (i / 8) * Math.PI / 2; add(c.x + dx * Math.sin(a) * 1.5 + ex * (1 - Math.cos(a)) * 1.5, c.y + p.rise * (i / 8), c.z + dz * Math.sin(a) * 1.5 + ez * (1 - Math.cos(a)) * 1.5); } return out; }
  const steps = p.go * 4; for (let i = 1; i <= steps; i++) {
    const t = i / steps, f = t * p.go; let y = c.y + p.rise * t, roll = 0, tag = 0;
    if (p.special === 'hop') { y += Math.sin(t * Math.PI) ** 2 * 1.7; tag = 2; } if (p.special === 'splash') { const s = Math.sin(t * Math.PI) ** 2; y = c.y * (1 - s) + 0.25 * s; tag = 3; } if (p.special === 'screw') { roll = t * Math.PI * 2; y += Math.sin(t * Math.PI) ** 2 * 1.1; tag = 5; }
    add(c.x + dx * f, y, c.z + dz * f, roll, tag);
  }
  return out;
}
export function cursorOf(track: string): Cursor { let c = START; for (const id of track) c = after(c, PIECE[id]); return c; }
export const isClosed = (track: string): boolean => { const c = cursorOf(track); return track.length > 3 && c.x === HOME.x && c.z === HOME.z && c.y === HOME.y && c.h === HOME.h; };

const cellKey = (x: number, z: number): number => Math.round(x * 2) * 1000 + Math.round(z * 2);
/** All the track as fine points in cells, station included, smoothed so slopes flow into each other. */
export function layout(track: string): Pt[] {
  const pts: Pt[] = []; for (let i = 0; i <= 12; i++) pts.push({ x: 0, y: 1, z: -2 + i * 0.25, roll: 0, tag: 9, piece: -1 });
  let c = START; [...track].forEach((id, n) => { const p = PIECE[id]; pts.push(...trace(c, p, n)); c = after(c, p); });
  // Height only is smoothed, and special pieces and the station keep their own shape.
  const y = pts.map((p) => p.y), closed = isClosed(track), N = pts.length;
  for (let pass = 0; pass < 7; pass++) { const from = [...y]; for (let i = 0; i < N; i++) { const p = pts[i]; if (p.tag === 1 || p.tag === 9) continue; const a = i ? from[i - 1] : from[i], b = i < N - 1 ? from[i + 1] : closed ? from[0] : from[i]; y[i] = (a + from[i] * 2 + b) / 4; } }
  return pts.map((p, i) => ({ ...p, y: y[i] }));
}
export type Trouble = '' | 'edge' | 'rock' | 'pier' | 'high' | 'low' | 'hit';
export const TROUBLE: Record<Trouble, string> = { '': '', edge: 'That runs past the last buoy.', rock: 'There are rocks in the way.', pier: 'That would run into the pier.', high: 'The tower crane will not reach that high.', low: 'That would go under the water.', hit: 'It would run through track you have laid.' };
/** Whether a piece fits on the end of the track. */
export function fits(track: string, id: string, plot: Plot = PLOT): Trouble {
  const c = cursorOf(track), p = PIECE[id], e = after(c, p); if (e.y > plot.top) return 'high'; if (e.y < 1) return 'low'; if (p.special === 'loop' && c.y > plot.top - 3) return 'high';
  const mine = trace(c, p, 0), home = e.x === HOME.x && e.z === HOME.z && e.h === HOME.h && e.y === HOME.y;
  for (const q of mine) { if (q.x < -0.01 || (q.x < 0.8 && !(Math.abs(q.x) < 0.01 && q.z <= 1.01 + 0.01 && q.z >= -5) && q.x < 0.45 && q.z > -1.9 && q.z < 0.9)) return 'pier'; if (q.x > plot.out || q.z < -plot.back || q.z > plot.fore) return 'edge'; for (const [rx, rz] of plot.rocks) if (Math.hypot(q.x - rx, q.z - rz) < 1.1 && q.y < 5) return 'rock'; }
  // Track may cross itself with at least two levels between.
  const old = layoutRaw(track), near = new Map<number, Pt[]>(); for (const q of old) { const k = cellKey(Math.round(q.x), Math.round(q.z)); (near.get(k) ?? near.set(k, []).get(k)!).push(q); }
  const last = track.length - 1; for (const q of mine) for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const o of near.get(cellKey(Math.round(q.x) + i, Math.round(q.z) + j)) ?? []) { if (o.piece === last || (o.piece === -1 && (home || !track.length))) continue; if (Math.hypot(o.x - q.x, o.z - q.z) < 0.5 && Math.abs(o.y - q.y) < 1.6) return 'hit'; }
  return '';
}
function layoutRaw(track: string): Pt[] { const pts: Pt[] = []; for (let i = 0; i <= 12; i++) pts.push({ x: 0, y: 1, z: -2 + i * 0.25, roll: 0, tag: 9, piece: -1 }); let c = START; [...track].forEach((id, n) => { pts.push(...trace(c, PIECE[id], n)); c = after(c, PIECE[id]); }); return pts; }

export interface Ride { ok: boolean; thrill: number; queasy: number; time: number; top: number; drop: number; air: number; upside: number; length: number; speeds: Float32Array; chain: Uint8Array; slow: number; g: number; why: string }
/** Runs a train round the track. Everything about the ride comes from this. */
export function test(track: string): Ride {
  const pts = layout(track), N = pts.length, ok = isClosed(track), speeds = new Float32Array(N), chain = new Uint8Array(N); let v = 4, time = 0, top = 0, length = 0, air = 0, lat = 0, slow = 0, gMax = 1, drop = 0, peak = pts[0].y, up = 0; const G = 9.8;
  let spin = 0, pull = 0;
  for (let i = 1; i < N; i++) {
    const a = pts[i - 1], b = pts[i], dx = (b.x - a.x) * CELL, dz = (b.z - a.z) * CELL, dy = (b.y - a.y) * RISE, ds = Math.max(0.02, Math.hypot(dx, dy, dz)); length += ds;
    const need = b.tag === 1 ? 4.5 : 2.6; let v2 = v * v - 2 * G * dy * 0.92 - v * v * 0.0048 * ds - 0.1 * ds; if (b.tag === 3 && b.y < 0.7) v2 *= 0.986; if (v2 < need * need) { v2 = Math.max(v2, need * need); if (dy > 0.001) chain[i] = 1; else slow += ds; } v = Math.min(27, Math.sqrt(v2)); speeds[i] = v; time += ds / v; top = Math.max(top, v);
    if (b.y > peak) peak = b.y; else drop = Math.max(drop, (peak - b.y) * RISE); if (b.y > a.y + 0.02) peak = b.y;
    if (i < N - 1) {
      const c = pts[i + 1], ex = (c.x - b.x) * CELL, ez = (c.z - b.z) * CELL, ey = (c.y - b.y) * RISE, es = Math.max(0.02, Math.hypot(ex, ey, ez)); const ds2 = (ds + es) / 2;
      if (b.tag !== 1) { const curve = (ey / es - dy / ds) / ds2, gv = 1 + (v * v * curve) / G; if (gv < 0.45) { air += ds / v * (0.6 - Math.max(-0.8, gv)); } if (gv > gMax) gMax = gv; if (gv > 2) pull += (gv - 2) * ds / v; } else { const gv = 1 + (v * v) / (G * 2.4); gMax = Math.max(gMax, Math.min(5, gv)); }
      const ha = Math.hypot(dx, dz), hb = Math.hypot(ex, ez); if (ha > 0.01 && hb > 0.01 && b.tag !== 1) { const turn = Math.abs(dx * ez - dz * ex) / (ha * hb) / ds2, gl = (v * v * turn) / G; lat += Math.max(0, gl - 0.35) * ds / v; spin += turn * ds; }
    }
  }
  for (const id of track) if (id === 'o' || id === 'c') up++;
  const n = (x: number, half: number) => x / (x + half), variety = new Set(track).size; let skim = 0; for (const id of track) if (id === 'w') skim++;
  let thrill = 6 + 34 * n(Math.max(0, top - 6), 7) + 30 * n(drop, 9) + 22 * n(air, 1.1) + 12 * n(lat, 3) + 17 * n(up, 1.4) + 6 * n(skim, 1) + 10 * n(length, 160) + Math.min(6, variety * 0.8) - 14 * n(slow, 60);
  let queasy = 4 + 24 * n(lat, 2.6) + 16 * n(spin, 14) + 22 * n(up, 1.6) + 14 * n(pull, 1.4) + 10 * n(air, 2) + (track.includes('x') ? 7 : 0) - (skim ? 4 : 0);
  if (track.length < 8) thrill *= track.length / 8; thrill = clamp(thrill, 1, 100); queasy = clamp(queasy, 1, 100);
  return { ok, thrill: Math.round(thrill), queasy: Math.round(queasy), time: Math.round(clamp(time * 0.2 + 2.4, 3.5, 12) * 10) / 10, top, drop, air, upside: up, length, speeds, chain, slow, g: gMax, why: '' };
}
export const trackCost = (track: string): number => { let c = 0; for (const id of track) c += PIECE[id].cost; return c; };

/** Finds a short way home from where the track ends now, or null when there is none. */
export function wayHome(track: string, plot: Plot = PLOT, limit = 14): string | null {
  const ids = ['s', 'l', 'r', 'd', 'u', 'm', 'n', 'D']; interface Node { t: string; c: Cursor; f: number; n: number }
  const guess = (c: Cursor): number => { const d = Math.abs(c.x - HOME.x) + Math.abs(c.z - HOME.z), turn = c.h === HOME.h ? 0 : 1.2, behind = c.h === HOME.h && c.z > HOME.z ? 5 : 0; return d * 0.8 + turn + behind + Math.abs(c.y - HOME.y) * 0.45; };
  const c0 = cursorOf(track), open: Node[] = [{ t: '', c: c0, f: guess(c0), n: 0 }], seen = new Set<string>(); let steps = 0;
  while (open.length && steps++ < 2600) {
    let bi = 0; for (let i = 1; i < open.length; i++) if (open[i].f < open[bi].f) bi = i; const cur = open.splice(bi, 1)[0], c = cur.c;
    if (cur.t && c.x === HOME.x && c.z === HOME.z && c.h === HOME.h && c.y === HOME.y) return cur.t; const key = `${c.x},${c.z},${c.y},${c.h}`; if (seen.has(key)) continue; seen.add(key); if (cur.n >= limit) continue;
    for (const id of ids) { if (id === 'u' && c.y >= 2) continue; const e = after(c, PIECE[id]); if (e.y < 1 || e.y > plot.top) continue; if (fits(track + cur.t, id, plot)) continue; open.push({ t: cur.t + id, c: e, f: cur.n + 1 + guess(e) + (id === 'u' ? 0.3 : 0), n: cur.n + 1 }); }
  }
  return null;
}
/** A few good first shapes, offered as drawings to start from. */
export const DRAWINGS: { id: string; name: string; hint: string; track: string }[] = [
  { id: 'minnow', name: 'The Minnow', hint: 'Small, cheap and kind to stomachs.', track: 'ruurusdndsr' }, { id: 'heron', name: 'The Heron', hint: 'One tall climb and a long glide home.', track: 'ruUUUruuDsrdsDdns' }, { id: 'pike', name: 'The Pike', hint: 'For teenagers.', track: 'rUUUUUdnnoowrdcunhsrcnmDdrsr' },
];

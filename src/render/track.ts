import { Matrix4, Mesh, MeshBasicMaterial, Object3D, PerspectiveCamera, Quaternion, Vector3, BufferGeometry, BufferAttribute } from 'three';
import { BAY, DEF } from '../sim/catalog.ts';
import { after, CELL, cursorOf, DIR, isClosed, layout, PIECE, RISE, START, test, type Pt, type Ride } from '../sim/coaster.ts';
import { PAINTS, type Game } from '../sim/game.ts';
import { clamp } from '../sim/rng.ts';
import { C, Kit, M } from './kit.ts';
import { SEA_Y } from './scenery.ts';
import type { View } from './view.ts';

/** How far the station stands from the middle of the walk. It has a jetty of its own, so the track never touches the pier. */
export const TRACK_X = 9.0;
const UP = new Vector3(0, 1, 0); type V3 = [number, number, number];
interface Frame { p: Vector3; t: Vector3; u: Vector3; at: number }
const hy = (y: number): number => (y >= 1 ? (y - 1) * RISE + 0.52 : 0.52 - (1 - y) * 2.25);
/** Follows the sim's points through the air, and leans the track the way a rider would want to lean. */
export function frames(track: string, side: number, mid: number, ride: Ride): { list: Frame[]; pts: Pt[]; total: number } {
  const pts = layout(track), P = pts.map((q) => new Vector3(side * (TRACK_X + q.x * CELL), hy(q.y), -(mid + (q.z + 0.5) * CELL))), n = P.length, closed = isClosed(track), at = (i: number): Vector3 => P[closed ? (i + n - 1) % (n - 1) : clamp(i, 0, n - 1)], T = P.map((_, i) => at(i + 1).clone().sub(at(i - 1)).normalize()), out: Frame[] = [];
  let U = P.map((p, i) => { const q = pts[i]; if (q.tag === 9) return UP.clone(); const a = p.clone().sub(at(i - 1)), b = at(i + 1).clone().sub(p), ds = Math.max(0.05, (a.length() + b.length()) / 2); a.normalize(); b.normalize(); const v = clamp(ride.speeds[i] || 4, 4, 20), k = b.sub(a).multiplyScalar((v * v) / ds), g = q.tag === 1 ? 1.2 : 9.8; if (q.tag !== 1) { k.y = 0; const m = k.length(); if (m > 13) k.multiplyScalar(13 / m); } return k.add(new Vector3(0, g, 0)).normalize(); });
  for (let pass = 0; pass < 5; pass++) U = U.map((u, i) => (pts[i].tag === 9 ? u : u.clone().multiplyScalar(2).add(U[Math.max(0, i - 1)]).add(U[Math.min(n - 1, i + 1)]).normalize())); let time = 0;
  P.forEach((p, i) => { const t = T[i], u = U[i].clone().addScaledVector(t, -U[i].dot(t)).normalize(); if (pts[i].roll) u.applyAxisAngle(t, pts[i].roll * side); if (i) time += p.distanceTo(P[i - 1]) / Math.max(2.4, ride.speeds[i] || 4); out.push({ p, t, u, at: time }); }); return { list: out, pts, total: time };
}
const v3 = (v: Vector3): V3 => [v.x, v.y, v.z];
/** Rails, sleepers, spine and a timber bent every few meters. */
export function lay(F: Frame[], pts: Pt[], ride: Ride, a: number, b: number, c: number): Kit {
  const k = new Kit(), A = a || C.coral, B = b || C.cream, W = c || C.white, R = new Vector3(), off = (f: Frame, x: number, y: number): V3 => { R.crossVectors(f.t, f.u); return v3(f.p.clone().addScaledVector(R, x).addScaledVector(f.u, y)); }; const n = F.length;
  k.ink(A); for (const s of [-0.36, 0.36]) k.pipe(F.map((f) => off(f, s, 0)), 0.062, 5); k.ink(B).pipe(F.map((f) => off(f, 0, -0.26)), 0.09, 5); let run = 0, last = -9, sleeper = 0;
  for (let i = 1; i < n; i++) {
    const f = F[i], d = f.p.distanceTo(F[i - 1].p); run += d; sleeper += d; if (sleeper > 0.52) { sleeper = 0; k.ink(B); k.bar(off(f, -0.4, -0.03), off(f, 0, -0.24), 0.034, 4); k.bar(off(f, 0.4, -0.03), off(f, 0, -0.24), 0.034, 4); } if (ride.chain[i]) k.ink(C.iron, M.metal).bar(off(F[i - 1], 0, -0.06), off(f, 0, -0.06), 0.05, 4);
    if (run - last < 2.5 || pts[i].tag === 9 || f.u.y < 0.45) continue; const lower = (r: number): boolean => F.some((q, j) => Math.abs(j - i) > 6 && q.p.y < f.p.y - 0.6 && Math.hypot(q.p.x - f.p.x, q.p.z - f.p.z) < r); if (lower(1.25)) continue; last = run;
    R.crossVectors(f.t, UP).normalize(); const top = f.p.y - 0.3, base = SEA_Y - 0.5, h = top - base, sp = 0.42 + h * 0.055, leg = (s: number, y: number): V3 => { const q = s * (0.42 + (sp - 0.42) * ((top - y) / Math.max(0.1, h))); return [f.p.x + R.x * q, y, f.p.z + R.z * q]; }; if (h < 0.7) continue;
    k.ink(W, M.wood); for (const s of [-1, 1]) k.bar(leg(s, top), leg(s, base), 0.075, 5); k.bar(leg(-1.25, top), leg(1.25, top), 0.07, 4); let y = top - 1.6, flip = 1; while (y > SEA_Y + 0.4) { k.bar(leg(-1, y), leg(1, y), 0.045, 4); k.bar(leg(-flip, y), leg(flip, Math.min(top, y + 1.6)), 0.034, 4); flip = -flip; y -= 1.6; }
    if (Math.round(run / 2.5) % 2) { k.ink(C.iron, M.metal).bar(off(f, 0.36, -0.02), off(f, 0.58, 0.02), 0.026, 4).bar(off(f, 0.58, 0), off(f, 0.58, 0.09), 0.04, 6); k.ink(C.bulb, M.bulb).ball(...off(f, 0.58, 0.16), 0.09, 7); }
  } return k;
}
/** A small painted boat on wheels. The first one carries a lamp. */
export function car(i: number, a: number, b: number, riders: boolean): Kit {
  const k = new Kit(), A = [a || C.navy, C.teal, a || C.navy, C.teal][i % 4], B = b || C.mustard; k.ink(A).lathe(0, 0, 0, [[0, -0.02], [0.001, -0.02]], 4); k.ink(A).box(0, 0.04, 0, 0.72, 0.36, 1.06, 0.09, 1.06); k.ink(B).box(0, 0.36, 0, 0.8, 0.07, 1.12, 0.03); k.ink(C.dark, M.wood).box(0, 0.4, 0, 0.62, 0.03, 0.9, 0.01); k.ink(C.honey, M.wood).at(0, 0.4, 0.3, (q) => q.box(0, 0, 0, 0.62, 0.34, 0.08, 0.02), 0, 0.14); k.ink(B).pipe([[-0.3, 0.42, -0.34], [-0.3, 0.72, -0.28], [0.3, 0.72, -0.28], [0.3, 0.42, -0.34]], 0.028, 5); k.ink(C.iron, M.metal); for (const s of [-0.36, 0.36]) for (const z of [-0.34, 0.34]) k.at(s, 0.02, z, (q) => q.cyl(0, -0.04, 0, 0.1, 0.08, 9), 0, 0, Math.PI / 2);
  if (!i) { k.ink(A).at(0, 0.06, -0.56, (q) => q.lathe(0, 0, 0, [[0.34, 0], [0.24, 0.16], [0.001, 0.4]], 10), 0, -Math.PI / 2, 0, [1, 1, 1]); k.ink(C.brass, M.gold).ball(0, 0.4, -0.66, 0.1, 9).ink(C.bulb, M.bulb).ball(0, 0.4, -0.76, 0.07, 7); }
  if (riders) for (const s of [-0.17, 0.17]) { const n = i * 2 + (s > 0 ? 1 : 0), top = [C.red, C.mustard, C.sea, C.plum, C.sky, C.coral, C.white, C.teal][n % 8], skin = [0xf2c9a4, 0xc98f63, 0x7d5138, 0xe6b48c][(n * 3) % 4], hair = [0x5d3c26, 0x1f1a1a, 0xb5562a, 0xd9b36a][(n * 5) % 4]; k.at(s, 0.42, 0.08, (q) => { q.ink(top, M.cloth).lathe(0, 0, 0, [[0, 0], [0.13, 0], [0.13, 0.05], [0.07, 0.34], [0, 0.35]], 9); q.ink(skin, M.soft).ball(0, 0.46, 0, 0.135, 11); q.ink(hair, M.soft).lathe(0, 0.45, 0.02, [[0.145, 0], [0.14, 0.05], [0.09, 0.12], [0, 0.145]], 10); q.ink(top, M.cloth); for (const e of [-1, 1]) { q.bar([e * 0.09, 0.27, 0], [e * 0.17, 0.58, -0.05], 0.032, 5); } q.ink(skin, M.soft); for (const e of [-1, 1]) q.ball(e * 0.175, 0.62, -0.055, 0.045, 6); q.ink(C.ink).ball(-0.045, 0.48, -0.125, 0.017, 5).ball(0.045, 0.48, -0.125, 0.017, 5).ball(0, 0.415, -0.122, 0.028, 6); }); } return k;
}
/** The player's coaster, or the one they are drawing: its track, its train, and the seat at the front. */
export class Rails {
  private key = ''; private group: Object3D | null = null; private cars: { empty: Mesh; full: Mesh }[] = []; private F: Frame[] = []; private pts: Pt[] = []; private total = 1; private at = 0; private arrow: Mesh; private rocks: Object3D | null = null; private rockKey = ''; ride: Ride | null = null; closed = false; side = 1; mid = 0; running = false; pace = 1.35; onSplash: ((x: number, y: number, z: number) => void) | null = null; onLap: (() => void) | null = null; speed = 0; chain = false; private wet = false; private paint = -1; private bank = new Quaternion(); private eye = new Vector3();
  constructor(private view: View) {
    const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(new Float32Array([0, 0, -1.5, 0.85, 0, -0.2, 0.36, 0, -0.2, 0.36, 0, 0.6, -0.36, 0, 0.6, -0.36, 0, -0.2, -0.85, 0, -0.2]), 3)); g.setIndex([0, 1, 6, 2, 3, 4, 2, 4, 5]); this.arrow = new Mesh(g, new MeshBasicMaterial({ color: 0xf3cf4a, side: 2, transparent: true, opacity: 0.95, depthTest: false, toneMapped: false })); this.arrow.renderOrder = 30; this.arrow.visible = false; view.scene.add(this.arrow); view.extras.push((_, dt) => this.frame(dt));
  }
  /** Lays the track of this pier, or a drawing of it. */
  sync(g: Game, draft?: string): void {
    const b = g.pier.buildings.find((q) => q.def === 'coaster'), track = draft ?? g.pier.track, paint = b?.paint ?? 0, key = b ? `${track}|${b.side}|${b.bay}|${paint}|${draft !== undefined}` : ''; this.reefs(g, !!b, b?.side ?? 1, b ? g.mid(b) : 0); this.view.far = b ? TRACK_X + 27 : 0; if (key === this.key) return; this.key = key; const was = this.at / this.total; this.drop(); if (!b) { this.ride = null; this.closed = false; this.arrow.visible = false; return; }
    this.side = b.side; this.mid = (b.bay + DEF.coaster.bays / 2) * BAY; this.closed = isClosed(track); this.ride = test(track); const f = frames(track, b.side, this.mid, this.ride), P = PAINTS[paint]; this.F = f.list; this.pts = f.pts; this.total = Math.max(1, f.total); this.at = this.closed ? was * this.total : 0; const o = (this.group = new Object3D()), kit = lay(f.list, f.pts, this.ride, P.a, P.b, P.c && P.b ? P.b : 0).bake(false, 0.5, 0.35), m = this.view.solid(kit.geometry()); this.view.halo(kit.halo(), m); o.add(m);
    if (this.paint !== paint || !this.cars.length) { this.paint = paint; this.cars = [0, 1, 2, 3].map((i) => ({ empty: this.view.solid(car(i, P.c, P.a, false).bake(false, 0.5, 0.6).geometry()), full: this.view.solid(car(i, P.c, P.a, true).bake(false, 0.5, 0.6).geometry()) })); } for (const c of this.cars) o.add(c.empty, c.full); this.view.scene.add(o); this.point(track, draft !== undefined && !this.closed); this.seat(0);
  }
  private drop(): void { if (!this.group) return; this.view.scene.remove(this.group); (this.group.children[0] as Mesh).geometry.dispose(); this.group = null; }
  private reefs(g: Game, on: boolean, side: number, mid: number): void { const key = on && g.town.rocks.length ? `${g.town.at}|${side}|${mid}` : ''; if (key === this.rockKey) return; this.rockKey = key; if (this.rocks) { this.view.scene.remove(this.rocks); this.rocks = null; } if (!key) return; const k = new Kit(); g.town.rocks.forEach(([x, z], i) => { const X = side * (TRACK_X + x * CELL), Z = -(mid + (z + 0.5) * CELL); for (let j = 0; j < 4; j++) k.ink([0x7a7470, 0x8d857c, 0x6b6663][(i + j) % 3], M.soft).at(X + Math.sin(j * 2.1 + i) * 0.9, SEA_Y - 0.8, Z + Math.cos(j * 2.4) * 0.8, (q) => q.lathe(0, 0, 0, [[0, 0], [1.3 - j * 0.16, 0.2], [1.0 - j * 0.12, 1.5 + (j === 0 ? 2.6 : j * 0.5)], [0.4, 2.3 + (j === 0 ? 3.2 : j * 0.4)], [0, 2.5 + (j === 0 ? 3.4 : j * 0.4)]], 7), j * 1.3); }); this.rocks = this.view.solid(k.bake(false, 1, 0.7).geometry()); this.view.scene.add(this.rocks); }
  /** Shows where the next piece will go. */
  private point(track: string, on: boolean): void { this.arrow.visible = on; if (!on) return; const c = cursorOf(track), [dx, dz] = DIR[c.h]; this.arrow.position.set(this.side * (TRACK_X + (c.x + dx * 0.45) * CELL), hy(c.y) + 0.55, -(this.mid + (c.z + dz * 0.45 + 0.5) * CELL)); this.arrow.rotation.y = Math.atan2(-this.side * dx, dz); }
  /** The end of the track, for the camera. */
  end(track: string): { x: number; z: number; y: number } { const c = track ? cursorOf(track) : START; return { x: this.side * (TRACK_X + c.x * CELL), z: this.mid + (c.z + 0.5) * CELL, y: hy(c.y) }; }
  /** Points along the track: all of it, or only the last stretch and a little way ahead. */
  points(all: boolean): Vector3[] { const P = this.F.map((f) => f.p); if (all || !P.length) return P; const e = P[P.length - 1]; return [...P.filter((p) => p.distanceTo(e) < 9), this.arrow.position.clone().multiplyScalar(2).sub(e)]; }
  world(x: number, z: number): { x: number; z: number } { return { x: this.side * (TRACK_X + x * CELL), z: this.mid + (z + 0.5) * CELL }; }
  /** Which piece is under a finger, or -1. */
  pieceAt(x: number, y: number): number { let best = -1, m = 24; this.F.forEach((f, i) => { const q = this.view.at(f.p.x, f.p.y, -f.p.z), d = Math.hypot(q.x - x, q.y - y); if (d < m) { m = d; best = this.pts[i].piece; } }); return best; }
  private find(t: number): { i: number; k: number } { let a = 0, b = this.F.length - 1; while (b - a > 1) { const m = (a + b) >> 1; if (this.F[m].at <= t) a = m; else b = m; } const s = this.F[b].at - this.F[a].at; return { i: a, k: s > 0 ? clamp((t - this.F[a].at) / s, 0, 1) : 0 }; }
  private put(o: Object3D, back: number): void {
    // Cars hang a fixed distance behind the first, along the track.
    let { i, k } = this.find(this.at), d = back; const F = this.F, n = F.length; let p = F[i].p.clone().lerp(F[i + 1]?.p ?? F[i].p, k); let guard = 0; while (d > 0 && guard++ < 200) { const q = F[i].p, s = p.distanceTo(q); if (s >= d) { p.addScaledVector(q.clone().sub(p).normalize(), d); break; } d -= s; p = q.clone(); if (--i < 0) { if (this.closed) i = n - 2; else { i = 0; p.addScaledVector(F[0].t, -d); break; } } k = 1; }
    const f = F[i], g = F[Math.min(n - 1, i + 1)], len = f.p.distanceTo(g.p) || 1, w = clamp(p.distanceTo(f.p) / len, 0, 1), t = f.t.clone().lerp(g.t, w).normalize(), u = f.u.clone().lerp(g.u, w), z = t.clone().negate(); u.addScaledVector(t, -u.dot(t)).normalize(); const x = new Vector3().crossVectors(u, z).normalize(); o.position.copy(p).addScaledVector(u, 0.1); o.quaternion.setFromRotationMatrix(new Matrix4().makeBasis(x, u, z));
  }
  private seat(_dt: number): void { this.cars.forEach((c, i) => { this.put(c.empty, i * 1.32); c.full.position.copy(c.empty.position); c.full.quaternion.copy(c.empty.quaternion); const on = this.running || this.at > 0.01; c.full.visible = on && !(this.view.ride && i === 0); c.empty.visible = !on || (!!this.view.ride && i === 0); }); }
  start(): void { this.at = 0; }
  private frame(dt: number): void {
    if (!this.group) return; if (this.arrow.visible) { const s = 1 + Math.sin(this.view.time * 5) * 0.1; this.arrow.scale.setScalar(s); } const go = dt * (this.view.ride ? 1 : this.pace * this.view.rate); this.speed = 0; if (!this.closed || (!this.running && this.at <= 0.01)) { this.seat(dt); return; }
    // Out of the station gently, and into it the same way.
    this.at += go; if (this.at >= this.total) { this.at = this.running ? this.at - this.total : 0; this.onLap?.(); } const { i } = this.find(this.at); this.speed = this.ride?.speeds[i] ?? 0; this.chain = !!this.ride?.chain[i]; const low = this.pts[i].tag === 3 && this.F[i].p.y < -0.5; if (low && !this.wet) { const p = this.F[i].p; this.onSplash?.(p.x, SEA_Y + 0.2, p.z); } this.wet = low; this.seat(dt);
  }
  /** Looks out from the front seat. */
  look(c: PerspectiveCamera): void { const o = this.cars[0]?.empty; if (!o) return; const u = this.eye.set(0, 1, 0).applyQuaternion(o.quaternion), p = o.position; c.position.copy(p).addScaledVector(u, 0.98); this.bank.copy(o.quaternion); c.quaternion.slerp(this.bank, 0.32); c.position.addScaledVector(new Vector3(0, 0, -1).applyQuaternion(o.quaternion), -0.1); c.fov = c.aspect < 1 ? 82 : 62; c.near = 0.08; c.far = 420; c.updateProjectionMatrix(); }
}
/** The outline of a track from above, for the drawings and the book. */
export function plan(track: string, side = 1): string {
  const p = layout(track), xs = p.map((q) => q.x * side), zs = p.map((q) => -q.z), x0 = Math.min(...xs), x1 = Math.max(...xs), z0 = Math.min(...zs), z1 = Math.max(...zs), s = 88 / Math.max(4, x1 - x0, z1 - z0), ox = 50 - ((x0 + x1) / 2) * s, oz = 50 - ((z0 + z1) / 2) * s, top = Math.max(...p.map((q) => q.y)); let out = '';
  for (let i = 1; i < p.length; i++) { const h = (p[i].y - 1) / Math.max(1, top - 1), a = `${(ox + xs[i - 1] * s).toFixed(1)} ${(oz + zs[i - 1] * s).toFixed(1)}`, b = `${(ox + xs[i] * s).toFixed(1)} ${(oz + zs[i] * s).toFixed(1)}`, c = [Math.round(63 + h * 158), Math.round(127 - h * 29), Math.round(119 - h * 47)]; out += `<path d="M${a}L${b}" stroke="rgb(${c.join()})" stroke-width="${(3 + h * 2.4).toFixed(1)}"/>`; }
  return `<svg viewBox="0 0 100 100" fill="none" stroke-linecap="round" aria-hidden="true">${out}<circle cx="${(ox).toFixed(1)}" cy="${(oz + 0.5 * s).toFixed(1)}" r="4" fill="#2c4560"/></svg>`;
}
void after; void PIECE;

import { BufferAttribute, BufferGeometry, Matrix4, Vector3 } from 'three';

/** What a surface is made of. The shader reads this number. */
export const M = { paint: 0, wood: 1, cloth: 2, metal: 3, bulb: 4, window: 5, sign: 6, soft: 7, slot1: 8, slot2: 9, slot3: 10, skin: 11, gold: 12 } as const;
export type Mat = (typeof M)[keyof typeof M];
/** The colors everything is painted with: a seaside that has had a hundred summers of sun. */
export const C = {
  cream: 0xf6e7c8, white: 0xfbf4e4, coral: 0xe5745a, red: 0xb8443c, mustard: 0xe5ab45, honey: 0xc58c52, plank: 0xc4a27a, dark: 0x6d5140, sea: 0x82bfae, teal: 0x3f7f77, sky: 0x86b9c9, blue: 0x4f7f9f, navy: 0x2c4560, pink: 0xeca79d, plum: 0x7b4b6a, green: 0x6f9a5c, leaf: 0x86ad5e, iron: 0x3c4a55, brass: 0xd9a94e, ink: 0x2a2f3a, lemon: 0xf3cf4a, glass: 0xa9d3d6, skin: 0xe9b48f, rope: 0xd9c19a, bulb: 0xffe2a0,
} as const;

const V = new Vector3(), W = new Vector3(), N = new Vector3();
/** A set of small whole numbers that can be filled and emptied quickly: which little cubes of space have something in them. */
class Cells {
  private slot = new Int32Array(1 << 15).fill(-1); private mask = (1 << 15) - 1; private n = 0;
  clear(): void { if (this.slot.length > 1 << 18) { this.slot = new Int32Array(1 << 15); this.mask = (1 << 15) - 1; } this.slot.fill(-1); this.n = 0; }
  add(k: number): void { const S = this.slot, m = this.mask; let i = Math.imul(k, 0x9e3779b1) >>> 7 & m; for (let q = S[i]; q !== -1; q = S[i]) { if (q === k) return; i = (i + 1) & m; } S[i] = k; if (++this.n * 2 > m) this.grow(); }
  has(k: number): boolean { const S = this.slot, m = this.mask; let i = Math.imul(k, 0x9e3779b1) >>> 7 & m; for (let q = S[i]; q !== -1; q = S[i]) { if (q === k) return true; i = (i + 1) & m; } return false; }
  private grow(): void { const old = this.slot; this.slot = new Int32Array(old.length * 2).fill(-1); this.mask = this.slot.length - 1; this.n = 0; for (const k of old) if (k !== -1) this.add(k); }
}
const NEAR = new Cells(), cell = (x: number, y: number, z: number): number => ((x + 1024) & 2047) << 21 | ((z + 1024) & 2047) << 10 | ((y + 512) & 1023);
const LOOK = new Float64Array(39); let LOOKS = 0; for (let i = 0; i < 13; i++) { const y = 1 - ((i + 0.5) / 13) * 0.92, r = Math.sqrt(1 - y * y), t = i * 2.39996; LOOK[i * 3] = Math.cos(t) * r; LOOK[i * 3 + 1] = y; LOOK[i * 3 + 2] = Math.sin(t) * r; LOOKS += y; }

/** Builds small painted models out of turned and planed parts, and merges them into one mesh. */
export class Kit {
  /** Turned down while building the plainer figures that are drawn from far away and as shadows. */
  static fine = 1;
  p: number[] = []; n: number[] = []; c: number[] = []; k: number[] = []; u: number[] = []; i: number[] = [];
  /** Every bulb, so that it can be given a halo after dark: x, y, z, size and color. */
  glints: [number, number, number, number, number][] = []; private hex = 0;
  private m = new Matrix4(); private stack: Matrix4[] = []; private rgb = [1, 1, 1]; private mat: number = M.paint; private sway = 0; private seed = 1;
  /** Picks the paint for whatever comes next. */
  ink(hex: number, mat: Mat = M.paint, sway = 0): this { this.rgb = [((hex >> 16) & 255) / 255, ((hex >> 8) & 255) / 255, (hex & 255) / 255]; this.mat = mat; this.sway = sway; this.hex = hex; return this; }
  /** Draws a part moved, turned and scaled. */
  at(x: number, y: number, z: number, f: (k: this) => void, ry = 0, rx = 0, rz = 0, s: number | [number, number, number] = 1): this {
    this.stack.push(this.m.clone()); const t = new Matrix4().makeRotationY(ry); if (rx) t.multiply(new Matrix4().makeRotationX(rx)); if (rz) t.multiply(new Matrix4().makeRotationZ(rz)); t.setPosition(x, y, z); const q = typeof s === 'number' ? [s, s, s] : s; t.multiply(new Matrix4().makeScale(q[0], q[1], q[2])); this.m.multiply(t); f(this); this.m = this.stack.pop()!; return this;
  }
  /** The same part, set round in a ring. */
  ring(count: number, r: number, f: (k: this, i: number) => void, turn = 0): this { for (let i = 0; i < count; i++) { const a = turn + (i / count) * Math.PI * 2; this.at(Math.sin(a) * r, 0, Math.cos(a) * r, (k) => f(k, i), a); } return this; }
  rnd(): number { this.seed = (this.seed * 16807) % 2147483647; return this.seed / 2147483647; }
  private v(x: number, y: number, z: number, nx: number, ny: number, nz: number, u: number, v: number, tint = 1): number {
    V.set(x, y, z).applyMatrix4(this.m); N.set(nx, ny, nz).transformDirection(this.m); this.p.push(V.x, V.y, V.z); this.n.push(N.x, N.y, N.z); this.c.push(this.rgb[0] * tint, this.rgb[1] * tint, this.rgb[2] * tint, 1); this.k.push(this.mat, this.sway); this.u.push(u, v); return this.p.length / 3 - 1;
  }
  private t(a: number, b: number, c: number): void { this.i.push(a, b, c); }
  private flip(): boolean { return this.m.determinant() < 0; }

  /** A planed block with softened edges. x, y, z is the middle of its base. */
  box(x: number, y: number, z: number, w: number, h: number, d: number, bev = 0.03, taper = 1): this {
    const hx = w / 2, hz = d / 2, b = Math.min(bev, w * 0.32, h * 0.32, d * 0.32), tint = 0.965 + this.rnd() * 0.07, uo = this.rnd() * 7, long = w >= h && w >= d ? 0 : h >= d ? 1 : 2, base = this.p.length / 3, s = this.flip();
    const P = (sx: number, sy: number, sz: number, ax: number): number => { const k = sy > 0 ? taper : 1, X = sx * (hx * k - (ax === 0 ? 0 : b)), Y = y + (sy > 0 ? h : 0) - (ax === 1 ? 0 : sy * b), Z = sz * (hz * k - (ax === 2 ? 0 : b)), q = [X, Y - y, Z], a = q[long] + uo, o = ax === long ? q[(long + 1) % 3] : q[3 - ax - long]; return this.v(x + X, Y, z + Z, ax === 0 ? sx : 0, ax === 1 ? sy : 0, ax === 2 ? sz : 0, a, o + uo, tint); };
    // Three vertices at each corner, one for each face it belongs to. The narrow strips between them round the light.
    for (let q = 0; q < 8; q++) for (let ax = 0; ax < 3; ax++) P(q & 1 ? 1 : -1, q & 2 ? 1 : -1, q & 4 ? 1 : -1, ax);
    const id = (q: number, ax: number) => base + q * 3 + ax, quad = (a: number, e: number, c: number, f: number) => { if (s) { this.t(a, c, e); this.t(a, f, c); } else { this.t(a, e, c); this.t(a, c, f); } };
    quad(id(1, 0), id(3, 0), id(7, 0), id(5, 0)); quad(id(0, 0), id(4, 0), id(6, 0), id(2, 0)); quad(id(2, 1), id(6, 1), id(7, 1), id(3, 1)); quad(id(0, 1), id(1, 1), id(5, 1), id(4, 1)); quad(id(4, 2), id(5, 2), id(7, 2), id(6, 2)); quad(id(0, 2), id(2, 2), id(3, 2), id(1, 2));
    const edge = (q: number, r: number, a: number, c: number) => { const e = [id(q, a), id(r, a), id(r, c), id(q, c)]; this.face(e); };
    for (const [q, r] of [[0, 4], [1, 5], [2, 6], [3, 7]]) edge(q, r, 0, 1); for (const [q, r] of [[0, 2], [1, 3], [4, 6], [5, 7]]) edge(q, r, 0, 2); for (const [q, r] of [[0, 1], [2, 3], [4, 5], [6, 7]]) edge(q, r, 1, 2);
    for (let q = 0; q < 8; q++) this.face([id(q, 0), id(q, 1), id(q, 2)]);
    return this;
  }
  /** Adds a face, turning it to agree with its normals. */
  private face(e: number[]): void {
    const g = (i: number, o: Vector3) => o.set(this.p[i * 3], this.p[i * 3 + 1], this.p[i * 3 + 2]), a = g(e[0], new Vector3()), b = g(e[1], new Vector3()).sub(a), c = g(e[2], new Vector3()).sub(a); b.cross(c); W.set(0, 0, 0); for (const i of e) W.x += this.n[i * 3], W.y += this.n[i * 3 + 1], W.z += this.n[i * 3 + 2];
    const ok = b.dot(W) >= 0; for (let i = 2; i < e.length; i++) if (ok) this.t(e[0], e[i - 1], e[i]); else this.t(e[0], e[i], e[i - 1]);
  }
  /** Turned on a lathe: pairs of radius and height, bottom to top. */
  lathe(x: number, y: number, z: number, prof: number[][], seg = 14, sharp = false, arc = Math.PI * 2, from = 0): this {
    if (Kit.fine < 1) seg = seg < 4 ? seg : Math.max(4, Math.round(seg * Kit.fine));
    if (this.mat === M.bulb) { let r = 0, a = 1e9, b = -1e9; for (const [q, h] of prof) { r = Math.max(r, q); a = Math.min(a, h); b = Math.max(b, h); } V.set(x, y + (a + b) / 2, z).applyMatrix4(this.m); this.glints.push([V.x, V.y, V.z, r * this.m.getMaxScaleOnAxis(), this.hex]); }
    const s = this.flip(), n = prof.length, tint = 0.97 + this.rnd() * 0.06; let along = 0;
    const row = (r: number, h: number, nr: number, nh: number, v: number): number => { const at = this.p.length / 3; for (let j = 0; j <= seg; j++) { const a = from + (j / seg) * arc; this.v(x + Math.sin(a) * r, y + h, z + Math.cos(a) * r, Math.sin(a) * nr, nh, Math.cos(a) * nr, v, a * Math.max(0.2, r), tint); } return at; };
    const nor = (i: number, j: number): [number, number] => { const dr = prof[j][0] - prof[i][0], dh = prof[j][1] - prof[i][1], l = Math.hypot(dr, dh) || 1; return [dh / l, -dr / l]; };
    let prev = -1; for (let i = 0; i < n; i++) {
      const A = i ? nor(i - 1, i) : nor(0, 1), B = i < n - 1 ? nor(i, i + 1) : A, dot = A[0] * B[0] + A[1] * B[1]; if (i) along += Math.hypot(prof[i][0] - prof[i - 1][0], prof[i][1] - prof[i - 1][1]);
      const split = sharp || dot < 0.55, m: [number, number] = split ? A : [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2], a = row(prof[i][0], prof[i][1], m[0], m[1], along);
      if (prev >= 0) for (let j = 0; j < seg; j++) { const p0 = prev + j, p1 = p0 + 1, q0 = a + j, q1 = q0 + 1; if (s) { this.t(p0, q1, p1); this.t(p0, q0, q1); } else { this.t(p0, p1, q1); this.t(p0, q1, q0); } }
      prev = split && i < n - 1 && i ? row(prof[i][0], prof[i][1], B[0], B[1], along) : a;
    }
    return this;
  }
  /** A round post or drum with softened rims. */
  cyl(x: number, y: number, z: number, r: number, h: number, seg = 12, r2 = r): this { const b = Math.min(0.03, r * 0.3, h * 0.3); return this.lathe(x, y, z, [[0, 0], [r - b, 0], [r, b], [r2, h - b], [Math.max(0, r2 - b), h], [0, h]], seg); }
  ball(x: number, y: number, z: number, r: number, seg = 12, sy = 1): this { if (this.mat === M.bulb && r < 0.09) return this.lathe(x, y, z, [[0.0001, -r], [r, 0], [0.0001, r]], 5); const p: number[][] = [], n = Math.max(3, Math.round(seg * 0.6 * Kit.fine)); for (let i = 0; i <= n; i++) { const a = -Math.PI / 2 + (i / n) * Math.PI; p.push([Math.max(0.0001, Math.cos(a) * r), Math.sin(a) * r * sy]); } return this.lathe(x, y, z, p, seg); }
  cone(x: number, y: number, z: number, r: number, h: number, seg = 14): this { return this.lathe(x, y, z, [[r, 0], [0.001, h]], seg); }
  /** A bar between two points. */
  bar(a: [number, number, number], b: [number, number, number], r = 0.04, seg = 6): this {
    const A = new Vector3(...a), d = new Vector3(...b).sub(A), l = d.length(), q = new Matrix4(), up = d.clone().normalize(), s = Math.abs(up.y) > 0.95 ? new Vector3(1, 0, 0) : new Vector3(0, 1, 0), X = new Vector3().crossVectors(s, up).normalize(), Z = new Vector3().crossVectors(X, up); q.makeBasis(X, up, Z.negate().negate()); if (q.determinant() < 0) q.makeBasis(X, up, Z.negate()); q.setPosition(A); this.stack.push(this.m.clone()); this.m.multiply(q); this.lathe(0, 0, 0, [[r, 0], [r, l]], seg); this.m = this.stack.pop()!; return this;
  }
  /** A bent pipe or a rope through many points. */
  pipe(pts: [number, number, number][], r = 0.03, seg = 5): this { for (let i = 1; i < pts.length; i++) this.bar(pts[i - 1], pts[i], r, seg); return this; }
  /** A sagging line with something hung along it. */
  swag(a: [number, number, number], b: [number, number, number], sag: number, n: number, hang?: (k: this, i: number) => void, r = 0.012): this { const at = (t: number): [number, number, number] => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - sag * 4 * t * (1 - t), a[2] + (b[2] - a[2]) * t], pts = Array.from({ length: n + 1 }, (_, i) => at(i / n)); if (r) this.pipe(pts, r, 3); const ry = Math.atan2(b[0] - a[0], b[2] - a[2]) + Math.PI / 2; if (hang) for (let i = 0; i < n; i++) { const q = at((i + 0.5) / n); this.at(q[0], q[1], q[2], (k) => hang(k, i), ry); } return this; }
  /** One flat face from four corners, seen from both sides when `two` is set. */
  quad(a: [number, number, number], b: [number, number, number], c: [number, number, number], d: [number, number, number], two = false, uv?: [number, number, number, number]): this {
    const A = new Vector3(...a), n = new Vector3(...b).sub(A).cross(new Vector3(...d).sub(A)).normalize(), w = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), h = Math.hypot(d[0] - a[0], d[1] - a[1], d[2] - a[2]), q = uv ?? [0, 0, w, h], s = this.flip();
    const f = (z: number) => { const e = [this.v(...a, n.x * z, n.y * z, n.z * z, q[0], q[1]), this.v(...b, n.x * z, n.y * z, n.z * z, q[2], q[1]), this.v(...c, n.x * z, n.y * z, n.z * z, q[2], q[3]), this.v(...d, n.x * z, n.y * z, n.z * z, q[0], q[3])]; if (z > 0 !== s) { this.t(e[0], e[1], e[2]); this.t(e[0], e[2], e[3]); } else { this.t(e[0], e[2], e[1]); this.t(e[0], e[3], e[2]); } }; f(1); if (two) f(-1); return this;
  }
  /** Any closed outline, cut from a board of the given thickness and stood up facing the camera. Convex outlines only. */
  slab(pts: [number, number][], z: number, d: number): this {
    const s = this.flip(), n = pts.length, f = this.p.length / 3; for (const [x, y] of pts) this.v(x, y, z + d / 2, 0, 0, 1, x, y); for (let i = 1; i < n - 1; i++) if (s) this.t(f, f + i + 1, f + i); else this.t(f, f + i, f + i + 1);
    const g = this.p.length / 3; for (const [x, y] of pts) this.v(x, y, z - d / 2, 0, 0, -1, x, y); for (let i = 1; i < n - 1; i++) if (s) this.t(g, g + i, g + i + 1); else this.t(g, g + i + 1, g + i);
    for (let i = 0; i < n; i++) { const a = pts[i], b = pts[(i + 1) % n], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, nx = dy / l, ny = -dx / l; this.face([this.v(a[0], a[1], z + d / 2, nx, ny, 0, 0, 0), this.v(b[0], b[1], z + d / 2, nx, ny, 0, l, 0), this.v(b[0], b[1], z - d / 2, nx, ny, 0, l, d), this.v(a[0], a[1], z - d / 2, nx, ny, 0, 0, d)]); }
    return this;
  }
  /** A striped canvas awning that slopes down toward the front, with a scalloped edge. */
  awning(w: number, d: number, back: number, front: number, z: number, a: number, b: number, n = 8, drop = 0.2, x = 0): this {
    const s = w / n; for (let i = 0; i < n; i++) {
      this.ink(i % 2 ? b : a, M.cloth, 0); const x0 = x - w / 2 + i * s, x1 = x0 + s, m = (x0 + x1) / 2, seg = 4, y = (t: number) => back + (front - back) * t - Math.sin(t * Math.PI) * 0.07; for (let j = 0; j < seg; j++) { const t0 = j / seg, t1 = (j + 1) / seg; this.quad([x0, y(t0), z + d * t0], [x0, y(t1), z + d * t1], [x1, y(t1), z + d * t1], [x1, y(t0), z + d * t0], true); }
      this.ink(i % 2 ? b : a, M.cloth, 0.35); const y1 = front, z1 = z + d; this.quad([x0, y1 - drop * 0.55, z1 + 0.01], [x1, y1 - drop * 0.55, z1 + 0.01], [x1, y1, z1], [x0, y1, z1], true); const tri = (p: [number, number, number], q: [number, number, number], r: [number, number, number]) => { const e = [this.v(...p, 0, 0, 1, 0, 0), this.v(...q, 0, 0, 1, 1, 0), this.v(...r, 0, 0, 1, 0.5, 1)]; this.t(e[0], e[1], e[2]); this.t(e[0], e[2], e[1]); }; tri([x0, y1 - drop * 0.55, z1 + 0.01], [m, y1 - drop, z1 + 0.012], [x1, y1 - drop * 0.55, z1 + 0.01]);
    } return this;
  }
  /** A round striped top, like a tent or a parasol. */
  tent(x: number, y: number, z: number, r: number, h: number, a: number, b: number, n = 12, drop = 0.16, peak = 0.04): this {
    for (let i = 0; i < n; i++) { this.ink(i % 2 ? b : a, M.cloth, 0); const f = (i / n) * Math.PI * 2, st = Math.PI * 2 / n; this.lathe(x, y, z, [[r, 0], [r * 0.62, h * 0.3], [r * 0.3, h * 0.64], [peak, h]], 2, false, st, f); this.lathe(x, y, z, [[r * 0.3, h * 0.64 - 0.012], [r, -0.012]].reverse(), 2, false, st, f); this.ink(i % 2 ? b : a, M.cloth, 0.3); this.lathe(x, y - drop, z, [[r * 1.005, 0], [r, drop]], 2, false, st, f); } return this;
  }
  /** Hung pennants. */
  bunting(a: [number, number, number], b: [number, number, number], colors: number[], n = 9, sag = 0.18, size = 0.17): this { this.ink(C.rope, M.cloth); return this.swag(a, b, sag, n, (k, i) => { k.ink(colors[i % colors.length], M.cloth, 0.7); const e = [k.v(-size * 0.5, 0, 0, 0, 0, 1, 0, 0), k.v(size * 0.5, 0, 0, 0, 0, 1, 1, 0), k.v(0, -size * 1.25, 0, 0, 0, 1, 0.5, 1)]; k.t(e[0], e[2], e[1]); k.t(e[0], e[1], e[2]); }); }
  /** Warm bulbs along a line. */
  bulbs(a: [number, number, number], b: [number, number, number], n: number, sag = 0, hex: number = C.bulb, r = 0.05): this { this.ink(C.iron); return this.swag(a, b, sag, n, (k) => { k.ink(hex, M.bulb).ball(0, -r, 0, r, 6); }, sag ? 0.01 : 0); }

  /** Darkens corners and undersides by looking for anything close by. */
  bake(ground = true, reach = 1.1, strength = 0.85, S = 0.12): this {
    const P = this.p, I = this.i, N = this.n, steps = Math.floor(reach / S), E = 1 / S; NEAR.clear();
    for (let q = 0; q < I.length; q += 3) {
      // Rows run across the shortest side, so that a long thin board takes few of them.
      let u = I[q] * 3, v = I[q + 1] * 3, w = I[q + 2] * 3; const e = (a: number, b: number): number => (P[a] - P[b]) ** 2 + (P[a + 1] - P[b + 1]) ** 2 + (P[a + 2] - P[b + 2]) ** 2, uv = e(u, v), vw = e(v, w), wu = e(w, u);
      if (uv <= vw && uv <= wu) { const o = u; u = w; w = v; v = o; } else if (wu <= vw && wu <= uv) { const o = u; u = v; v = w; w = o; }
      const ax = P[u], ay = P[u + 1], az = P[u + 2], bx = P[v] - ax, by = P[v + 1] - ay, bz = P[v + 2] - az, cx = P[w] - P[v], cy = P[w + 1] - P[v + 1], cz = P[w + 2] - P[v + 2], n = Math.min(240, Math.ceil(Math.sqrt(Math.max(uv, vw, wu)) * E * 1.25)), short = Math.sqrt(Math.min(uv, vw, wu)) * E * 1.25; let was = -1;
      for (let i = 0; i <= n; i++) { const s = n ? i / n : 0, x = ax + bx * s, y = ay + by * s, z = az + bz * s, m = Math.ceil(short * s); for (let j = 0; j <= m; j++) { const t = m ? (j / m) * s : 0, k = cell(Math.floor((x + cx * t) * E), Math.floor((y + cy * t) * E), Math.floor((z + cz * t) * E)); if (k !== was) NEAR.add(was = k); } }
    }
    const seen = new Map<number, number>();
    for (let v = 0; v < P.length / 3; v++) {
      let nx = N[v * 3], ny = N[v * 3 + 1], nz = N[v * 3 + 2]; const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l; const x = P[v * 3], y = P[v * 3 + 1], z = P[v * 3 + 2];
      const id = ((((x * 40) | 0) + 32768) * 65536 + (((z * 40) | 0) + 32768)) * 1048576 + ((((y * 40) | 0) + 1024) & 2047) * 512 + (Math.round(nx * 3) + 3) * 64 + (Math.round(ny * 3) + 3) * 8 + Math.round(nz * 3) + 3; let ao = seen.get(id);
      if (ao === undefined) {
        // Two directions along the surface, then thirteen looks away from it.
        const flat = Math.abs(ny) > 0.9, ux = flat ? 1 : 0, uy = flat ? 0 : 1; let tx = uy * nz, ty = -ux * nz, tz = ux * ny - uy * nx; const tl = Math.hypot(tx, ty, tz) || 1; tx /= tl; ty /= tl; tz /= tl; const sx = ny * tz - nz * ty, sy = nz * tx - nx * tz, sz = nx * ty - ny * tx; let hit = 0;
        for (let k = 0; k < 13; k++) { const a = LOOK[k * 3], b = LOOK[k * 3 + 1], c = LOOK[k * 3 + 2], dx = tx * a + nx * b + sx * c, dy = ty * a + ny * b + sy * c, dz = tz * a + nz * b + sz * c; for (let s = 1.7; s < steps; s++) { const h = s * S, py = y + dy * h; if ((ground && py < -0.02) || NEAR.has(cell(Math.floor((x + dx * h) * E), Math.floor(py * E), Math.floor((z + dz * h) * E)))) { hit += b * (1 - s / steps) ** 0.8; break; } } }
        ao = 1 - strength * Math.min(1, (hit / LOOKS) * 1.15); seen.set(id, ao);
      }
      this.c[v * 4 + 3] = ao;
    }
    return this;
  }
  /** The same model for seeing from far off: everything within one small cube of space, if it is the same paint, becomes one corner. */
  coarse(size: number): this {
    const from = new Map<string, number>(), N = this.n, lead: number[] = [], to: number[] = [], sum: number[] = [], P = this.p, n = P.length / 3, p: number[] = [], nn: number[] = [], c: number[] = [], k: number[] = [], u: number[] = [];
    for (let v = 0; v < n; v++) { const C = this.c, K = this.k, id = [Math.round(P[v * 3] / size), Math.round(P[v * 3 + 1] / size), Math.round(P[v * 3 + 2] / size), K[v * 2], Math.round(K[v * 2 + 1] * 4), Math.round(C[v * 4] * 9), Math.round(C[v * 4 + 1] * 9), Math.round(C[v * 4 + 2] * 9)].join(), first = from.get(id), /* The back of a thin sheet stays apart from its front, or the light on both would cancel out. */ back = first !== undefined && N[v * 3] * lead[first * 3] + N[v * 3 + 1] * lead[first * 3 + 1] + N[v * 3 + 2] * lead[first * 3 + 2] < -0.3, name = back ? `${id}b` : id; let q = from.get(name); if (q === undefined) { lead.push(N[v * 3], N[v * 3 + 1], N[v * 3 + 2]); q = sum.length; from.set(name, q); sum.push(0); for (const a of [p, nn]) a.push(0, 0, 0); c.push(0, 0, 0, 0); k.push(K[v * 2], K[v * 2 + 1]); u.push(this.u[v * 2], this.u[v * 2 + 1]); } to.push(q); sum[q]++; for (let e = 0; e < 3; e++) { p[q * 3 + e] += P[v * 3 + e]; nn[q * 3 + e] += this.n[v * 3 + e]; } for (let e = 0; e < 4; e++) c[q * 4 + e] += C[v * 4 + e]; }
    sum.forEach((m, q) => { const l = Math.hypot(nn[q * 3], nn[q * 3 + 1], nn[q * 3 + 2]) || 1; for (let e = 0; e < 3; e++) { p[q * 3 + e] /= m; nn[q * 3 + e] /= l; } for (let e = 0; e < 4; e++) c[q * 4 + e] /= m; });
    const i: number[] = [], had = new Set<string>(); for (let t = 0; t < this.i.length; t += 3) { const [x, y, z] = [to[this.i[t]], to[this.i[t + 1]], to[this.i[t + 2]]]; if (x === y || y === z || z === x) continue; const id = x < y && x < z ? `${x},${y},${z}` : y < z ? `${y},${z},${x}` : `${z},${x},${y}`; if (had.has(id)) continue; had.add(id); i.push(x, y, z); }
    this.p = p; this.n = nn; this.c = c; this.k = k; this.u = u; this.i = i; return this;
  }
  /** A pretend mesh for the mirror image, and simple counts for tests. */
  get tris(): number { return this.i.length / 3; }
  /** Soft lights round every bulb, as one mesh of squares that always face the viewer. */
  halo(): BufferGeometry | null {
    const L = this.glints; if (!L.length) return null; const g = new BufferGeometry(), p = new Float32Array(L.length * 12), q = new Float32Array(L.length * 12), c = new Uint8Array(L.length * 16), i: number[] = []; L.forEach(([x, y, z, r, h], n) => { for (let v = 0; v < 4; v++) { const o = (n * 4 + v) * 3; p[o] = x; p[o + 1] = y; p[o + 2] = z; q[o] = v & 1 ? 1 : -1; q[o + 1] = v & 2 ? 1 : -1; q[o + 2] = r; const e = (n * 4 + v) * 4; c[e] = (h >> 16) & 255; c[e + 1] = (h >> 8) & 255; c[e + 2] = h & 255; c[e + 3] = (n * 53) % 255; } i.push(n * 4, n * 4 + 1, n * 4 + 3, n * 4, n * 4 + 3, n * 4 + 2); });
    g.setAttribute('position', new BufferAttribute(p, 3)); g.setAttribute('corner', new BufferAttribute(q, 3)); g.setAttribute('tone', new BufferAttribute(c, 4, true)); g.setIndex(i); g.computeBoundingSphere(); return g;
  }
  /** The same model cut into pieces, so that the parts out of sight need not be drawn. */
  pieces(where: (x: number, z: number) => number, n: number): Kit[] { const out = Array.from({ length: n }, () => new Kit()), seen = out.map(() => new Map<number, number>()); for (let t = 0; t < this.i.length; t += 3) { const a = this.i[t] * 3, q = Math.min(n - 1, where(this.p[a], this.p[a + 2])), k = out[q]; for (let j = 0; j < 3; j++) { const v = this.i[t + j]; let w = seen[q].get(v); if (w === undefined) { w = k.p.length / 3; seen[q].set(v, w); for (let e = 0; e < 3; e++) { k.p.push(this.p[v * 3 + e]); k.n.push(this.n[v * 3 + e]); } for (let e = 0; e < 4; e++) k.c.push(this.c[v * 4 + e]); k.k.push(this.k[v * 2], this.k[v * 2 + 1]); k.u.push(this.u[v * 2], this.u[v * 2 + 1]); } k.i.push(w); } } return out; }
  geometry(): BufferGeometry {
    const g = new BufferGeometry(), q = this.p.length / 3, c = new Uint8Array(q * 4), n = new Int8Array(q * 4), k = new Uint8Array(q * 4); for (let i = 0; i < q * 4; i++) c[i] = Math.max(0, Math.min(255, Math.round(this.c[i] * 255))); for (let i = 0; i < q; i++) { for (let j = 0; j < 3; j++) n[i * 4 + j] = Math.round(this.n[i * 3 + j] * 127); k[i * 4] = this.k[i * 2]; k[i * 4 + 1] = Math.round(this.k[i * 2 + 1] * 255); }
    g.setAttribute('position', new BufferAttribute(new Float32Array(this.p), 3)); g.setAttribute('normal', new BufferAttribute(n, 4, true)); g.setAttribute('tone', new BufferAttribute(c, 4, true)); g.setAttribute('kind', new BufferAttribute(k, 4)); g.setAttribute('uv', new BufferAttribute(new Float32Array(this.u), 2)); g.setIndex(q > 65535 ? new BufferAttribute(new Uint32Array(this.i), 1) : new BufferAttribute(new Uint16Array(this.i), 1)); g.computeBoundingSphere(); g.computeBoundingBox(); return g;
  }
}

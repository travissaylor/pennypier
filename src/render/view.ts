import { CanvasTexture, Color, DepthTexture, Frustum, LessEqualCompare, LinearFilter, LinearSRGBColorSpace, Matrix4, Mesh, NearestFilter, NoToneMapping, Object3D, OrthographicCamera, PerspectiveCamera, PlaneGeometry, Plane, Raycaster, Scene, SphereGeometry, UnsignedIntType, Vector2, Vector3, WebGLRenderer, WebGLRenderTarget, type BufferGeometry, type ShaderMaterial } from 'three';
import { BAY, DEF, HALF, isRide } from '../sim/catalog.ts';
import type { Day, Placed, Visitor } from '../sim/day.ts';
import { DT } from '../sim/day.ts';
import { KIND } from '../sim/kinds.ts';
import { clamp, lerp } from '../sim/rng.ts';
import { PAINTS, type Game } from '../sim/game.ts';
import type { Regular } from '../sim/regulars.ts';
import type { Town } from '../sim/towns.ts';
import type { Sky } from '../sim/weather.ts';
import { C, Kit } from './kit.ts';
import { Light } from './light.ts';
import { dress, MODELS, type Model, type Move } from './models.ts';
import { Crowd, dressed, faceLook, type Look } from './people.ts';
import { deck, EDGE, gate, HALF_LEN, SAND_Y, SEA_Y, shore } from './scenery.ts';
import { SHADE } from './probe.ts';
import { caster, detail, haloMaterial, lit, sandMaterial, seaMaterial, skyMaterial, U, type Lit } from './shade.ts';
import { signTexture } from './signs.ts';

export interface Built { key: string; p: Placed; group: Object3D; still: Mesh; parts: { o: Mesh; move: (o: Object3D, m: Move) => void }[]; model: Model; m: Move; pop: number; x: number; z: number; ry: number }
interface Seen { x: number; z: number; yaw: number; ph: number; am: number; born: number; looks: Look[]; y: number }
export interface Free { l: number; r: number; t: number; b: number }
const cache = new Map<string, { still: BufferGeometry; parts: BufferGeometry[]; model: Model; halo: BufferGeometry | null; halos: (BufferGeometry | null)[] }>();
/** Builds a model once for each way it can look. */
export function modelOf(def: string, lv: number, paint: number, pick = ''): { still: BufferGeometry; parts: BufferGeometry[]; model: Model; halo: BufferGeometry | null; halos: (BufferGeometry | null)[] } {
  const key = `${def}/${lv}/${paint}`; let c = cache.get(key); if (c) return c; const p = PAINTS[paint], model = (MODELS[def] ?? MODELS.bin)(dress(lv, pick, paint ? p : undefined)); model.still.bake(); for (const q of model.parts ?? []) q.kit.bake(false, 0.8, 0.7); c = { still: model.still.geometry(), parts: (model.parts ?? []).map((q) => q.kit.geometry()), model, halo: model.still.halo(), halos: (model.parts ?? []).map((q) => q.kit.halo()) }; cache.set(key, c); return c;
}
const V = new Vector3(), Q = new Vector3();
/** Middle of the lot for a building, measured from the middle of the walk. */
export const lotX = (def: string): number => { const d = DEF[def]; if (def === 'coaster') return 4.4; return d.bays === 1 ? 3.05 : isRide(d) && def !== 'slide' ? 5.0 : def === 'band' ? 4.5 : 4.1; };

export class View {
  gl: WebGLRenderer; scene = new Scene(); cam = new PerspectiveCamera(30, 1, 1, 420); light = new Light(); crowd: Crowd; mat: Lit = lit(); private haloMat = haloMaterial(); private halos: Mesh[] = []; private depth: ShaderMaterial = caster(); sun = new OrthographicCamera(-1, 1, 1, -1, 1, 120); private shadow: WebGLRenderTarget; sky: ShaderMaterial = skyMaterial(); private dome: Mesh;
  built = new Map<number, Built>(); decks: Mesh[] = []; private deckKey = ''; private backdrop: Object3D | null = null; private arch: Mesh | null = null; private glow: [number, number, number, number, number][] = []; private lamps: HTMLCanvasElement; private marks: HTMLCanvasElement; private lampTex: CanvasTexture; private markTex: CanvasTexture; private lampKey = ''; more: [number, number, number, number, number][] = [];
  time = 0; w = 1; h = 1; dpr = 1; maxDpr = 2; focus = new Vector3(0, 0, -4); zoom = 1; want = { x: 0, z: 4, zoom: 1 }; free: Free = { l: 0, r: 0, t: 0, b: 0 }; private pad: Free = { l: 0, r: 0, t: 0, b: 0 }; yaw = 0; tilt = 42; ride: ((cam: PerspectiveCamera) => void) | null = null; town: Town | null = null; length = 7.2; private seen = new Map<number, Seen>(); stillLife = false; shadowSize = 2048; private frames = 0; extras: ((v: View, dt: number) => void)[] = []; few = false; /** How fast the day is running. People hold still at 0 while the sea goes on moving. */ rate = 1; /** The building being held above the boards, if any. */ lift = 0; private shake = 0; /** How far out to the sides there is something to light. */ far = 0; calm = false;
  /** A thump that travels through the boards. */
  jolt(): void { if (!this.calm) this.shake = 1; }
  constructor(readonly canvas: HTMLCanvasElement, opts: { keep?: boolean } = {}) {
    this.gl = new WebGLRenderer({ canvas, antialias: true, stencil: true, powerPreference: 'high-performance', preserveDrawingBuffer: !!opts.keep, alpha: false }); this.gl.outputColorSpace = LinearSRGBColorSpace; this.gl.toneMapping = NoToneMapping; this.gl.autoClear = false; this.gl.info.autoReset = false; this.gl.setClearColor(new Color(0x9fc9cc), 1);
    U.uDetail.value = detail(); U.uSigns.value = signTexture(); this.shadow = new WebGLRenderTarget(this.shadowSize, this.shadowSize, { minFilter: NearestFilter, magFilter: NearestFilter, depthBuffer: true, stencilBuffer: false }); const d = new DepthTexture(this.shadowSize, this.shadowSize, UnsignedIntType); if (SHADE === 'chip') { d.compareFunction = LessEqualCompare; d.minFilter = LinearFilter; d.magFilter = LinearFilter; } else { d.minFilter = NearestFilter; d.magFilter = NearestFilter; } this.shadow.depthTexture = d; this.gl.initRenderTarget(this.shadow); U.uShadow.value = d; U.uTexel.value = 1 / this.shadowSize; this.sun.layers.set(1);
    this.lamps = document.createElement('canvas'); this.lamps.width = 128; this.lamps.height = 512; this.marks = document.createElement('canvas'); this.marks.width = 256; this.marks.height = 1024; this.lampTex = new CanvasTexture(this.lamps); this.markTex = new CanvasTexture(this.marks); for (const t of [this.lampTex, this.markTex]) { t.minFilter = LinearFilter; t.magFilter = LinearFilter; t.generateMipmaps = false; } U.uLamps.value = this.lampTex; U.uMarks.value = this.markTex;
    const sea = new Mesh(new PlaneGeometry(520, 520), seaMaterial()); sea.rotation.x = -Math.PI / 2; sea.position.set(0, SEA_Y, -130); sea.renderOrder = 1; const sand = new Mesh(new PlaneGeometry(200, 40), sandMaterial()); sand.rotation.x = -Math.PI / 2; sand.position.set(0, SAND_Y, 4); sand.renderOrder = 0; this.scene.add(sea, sand); this.dome = new Mesh(new SphereGeometry(10, 24, 16), this.sky); this.dome.renderOrder = -1; this.dome.frustumCulled = false; this.dome.visible = false; this.scene.add(this.dome); this.crowd = new Crowd(this.scene); this.crowd.sees = (x, y, z) => { V.set(x, y, z); for (const p of this.frustum.planes) if (p.distanceToPoint(V) < -2.6) return false; return true; }; this.warm();
  }
  /** Hands every shader to the graphics driver at once, so that it can work on them while the models are being made. */
  private warm(): void { const s = new Scene(), g = new Kit().box(0, 0, 0, 1, 1, 1).geometry(), all = [this.mat, this.depth, this.haloMat, this.sky].map((m) => new Mesh(g, m)); s.add(...all); this.dome.visible = true; try { this.gl.compile(s, this.cam); this.gl.compile(this.scene, this.cam); } catch { /* They will be made when they are first drawn. */ } this.dome.visible = false; g.dispose(); }
  // ---- The place ----

  setTown(town: Town): void {
    this.town = town; const c = (h: number) => { const q = new Color(h); return [q.r, q.g, q.b] as const; }; U.uShallow.value.set(...c(town.look.sea)); U.uDeep.value.set(...c(town.look.deep)); U.uSand.value.set(...c(town.look.sand)); U.uShoreZ.value = 6;
    for (const m of [this.backdrop, this.arch]) if (m) { this.scene.remove(m); m.traverse((o) => (o as Mesh).geometry?.dispose()); } const s = shore(town); this.backdrop = new Object3D(); s.still.bake(false, 0.9, 0.7, 0.18).pieces((x, z) => (z > 31 ? 7 : z > 17 ? (x < 0 ? 5 : 6) : Math.abs(x) < 7.6 ? 0 : (x < 0 ? 1 : 2) + (Math.abs(x) > 18 ? 2 : 0)), 8).forEach((k, i) => { if (!k.i.length) return; const m = this.solid(k.geometry()); if (i > 2) m.layers.disable(1); this.backdrop!.add(m); }); this.glow = s.glow; const ga = gate(town.look.trim, 1).bake(); this.arch = this.solid(ga.geometry()); this.halo(s.still.halo(), this.backdrop); this.halo(ga.halo(), this.arch); this.scene.add(this.backdrop, this.arch); this.deckKey = ''; this.lampKey = ''; this.seen.clear();
  }
  halo(g: BufferGeometry | null, to: Object3D): void { if (!g) return; const m = new Mesh(g, this.haloMat); m.renderOrder = 20; m.visible = this.light.bulbs > 0.02; this.halos.push(m); to.add(m); }
  solid(g: BufferGeometry, m: ShaderMaterial = this.mat): Mesh { const q = new Mesh(g, m); q.layers.enable(1); return q; }
  /** Makes the scene match the pier: boards, buildings and lamps. */
  sync(g: Game, buildings: readonly Placed[] = g.pier.buildings): void {
    if (this.town !== g.town) this.setTown(g.town); const p = g.pier, dk = `${p.halves}/${p.broken.join()}`; this.length = g.bays * BAY;
    if (dk !== this.deckKey) { this.deckKey = dk; for (const m of this.decks) { this.scene.remove(m); m.geometry.dispose(); } const b = new Set(p.broken); this.decks = Array.from({ length: p.halves }, (_, i) => this.solid(deck(i, i === p.halves - 1, b).bake(false, 0.7, 0.55).geometry())); this.scene.add(...this.decks); this.lampKey = ''; }
    const live = new Set<number>(); for (const b of buildings) { live.add(b.id); this.place(b); } for (const [id, b] of this.built) if (!live.has(id)) { this.scene.remove(b.group); this.built.delete(id); this.lampKey = ''; }
    const lk = buildings.map((b) => `${b.def}${b.level}${b.side}${b.bay}`).join() + this.deckKey + this.town!.at; if (lk !== this.lampKey) { this.lampKey = lk; this.paintLamps(); }
  }
  private angle(b: Placed, sq?: boolean): number { if (b.def === 'coaster') return 0; return (sq ? 0 : -b.side * 0.82) + this.yaw * (sq ? 1 : 0.62); }
  private place(b: Placed): Built {
    const key = `${b.def}/${b.level}/${b.paint}${b.def === 'coaster' ? b.side : ''}`; let q = this.built.get(b.id); if (q && q.key !== key) { this.scene.remove(q.group); this.built.delete(b.id); q = undefined; }
    if (!q) { const c = modelOf(b.def === 'coaster' && b.side < 0 ? 'coasterL' : b.def, b.level, b.paint, b.pick), group = new Object3D(), still = this.solid(c.still); this.halo(c.halo, still); group.add(still); const parts = (c.model.parts ?? []).map((a, i) => { const o = this.solid(c.parts[i]); this.halo(c.halos[i], o); group.add(o); return { o, move: a.move }; }); q = { key, p: b, group, still, parts, model: c.model, m: { t: b.id * 3.7, dt: 0, on: false, run: 0, go: 0, spin: b.id, wind: 1, night: 0, pick: b.pick, busy: false }, pop: 1, x: 0, z: 0, ry: 0 }; this.built.set(b.id, q); this.scene.add(group); }
    q.p = b; q.x = b.side * lotX(b.def); q.z = -(b.bay + DEF[b.def].bays / 2) * BAY; q.ry = this.angle(b, q.model.square); q.group.position.set(q.x, 0, q.z); q.group.rotation.y = q.ry; return q;
  }
  /** Where a point on a model ends up in the world. */
  spot(b: Built, x: number, y: number, z: number): [number, number, number] { const c = Math.cos(b.ry), s = Math.sin(b.ry); return [b.x + x * c + z * s, y, b.z - x * s + z * c]; }
  private paintLamps(): void {
    const R = U.uRect.value, zTop = Math.max(60, this.length + 26); R.set(-15, -22, 30, zTop + 22); const L = this.lamps.getContext('2d')!, W = 128, H = 512; L.globalCompositeOperation = 'source-over'; L.fillStyle = '#000'; L.fillRect(0, 0, W, H); L.globalCompositeOperation = 'lighter';
    const px = (x: number) => ((x - R.x) / R.z) * W, py = (z: number) => H - ((-z - R.y) / R.w) * H, blob = (x: number, z: number, r: number, hex: number, s: number) => { const cr = (hex >> 16) & 255, cg = (hex >> 8) & 255, cb = hex & 255; L.save(); L.translate(px(x), py(z)); L.scale((r / R.z) * W, (r / R.w) * H); const g = L.createRadialGradient(0, 0, 0, 0, 0, 1); for (const [t, a] of [[0, 1], [0.25, 0.72], [0.5, 0.36], [0.75, 0.12], [1, 0]]) g.addColorStop(t, `rgba(${cr},${cg},${cb},${a * s})`); L.fillStyle = g; L.fillRect(-1, -1, 2, 2); L.restore(); };
    for (const [x, , z, r, hex] of [...this.glow, ...this.more]) blob(x, z, r, hex, 0.62); blob(0, 0.6, 5, 0xffc878, 0.55); for (const b of this.built.values()) for (const l of b.model.lights ?? []) { const [x, , z] = this.spot(b, l.x, l.y, l.z); blob(x, z, l.r, l.hex === C.bulb ? 0xffc67a : l.hex, b.p.def === 'lamp' ? 0.78 : 0.5); } this.lampTex.needsUpdate = true;
    const M = this.marks.getContext('2d')!, w = 256, h = 1024, mx = (x: number) => ((x - R.x) / R.z) * w, my = (z: number) => h - ((-z - R.y) / R.w) * h; M.globalCompositeOperation = 'source-over'; M.fillStyle = 'rgb(255,0,255)'; M.fillRect(0, 0, w, h); M.globalCompositeOperation = 'multiply'; const dark = (x0: number, z0: number, x1: number, z1: number, soft: number, col: string) => { M.save(); M.filter = `blur(${soft}px)`; M.fillStyle = col; M.fillRect(mx(x0), my(z1), mx(x1) - mx(x0), my(z0) - my(z1)); M.restore(); };
    dark(-EDGE, 0, EDGE, -this.length, 5, 'rgb(90,255,255)'); dark(-2.3, 11, 2.3, 0, 3, 'rgb(120,255,255)'); for (const b of this.built.values()) { const d = DEF[b.p.def], r = d.bays === 1 ? 0.5 : d.bays * 0.62; dark(b.x - r, b.z + r, b.x + r, b.z - r, 5, 'rgb(255,255,110)'); }
    M.globalCompositeOperation = 'lighter'; const foam = (x: number, z: number, r: number) => { M.save(); M.translate(mx(x), my(z)); M.scale((r / R.z) * w, (r / R.w) * h); const g = M.createRadialGradient(0, 0, 0.1, 0, 0, 1); g.addColorStop(0, 'rgba(0,255,0,1)'); g.addColorStop(0.45, 'rgba(0,200,0,.8)'); g.addColorStop(1, 'rgba(0,0,0,0)'); M.fillStyle = g; M.fillRect(-1, -1, 2, 2); M.restore(); }; for (let i = 0; i < this.decks.length; i++) for (const z of [i * HALF_LEN + 1.2, (i + 1) * HALF_LEN - 1.2]) if (z > 5) for (const x of [-5.6, 5.6]) foam(x, -z, 0.62); for (const x of [-5.6, -2, 2, 5.6]) foam(x, -this.length + 1.2, 0.6); this.markTex.needsUpdate = true;
  }

  // ---- The camera ----

  resize(w: number, h: number, dpr: number): void { this.w = w; this.h = h; this.dpr = dpr; this.gl.setPixelRatio(dpr); this.gl.setSize(w, h, false); }
  get tall(): boolean { return this.h >= this.w; }
  /** Meters across the short side of the screen when zoom is 1. */
  setCamera(dt: number, snap = false): void {
    const k = snap ? 1 : 1 - Math.exp(-dt * 7), tall = this.tall, yaw = tall ? 0 : 0.56; for (const q of ['l', 'r', 't', 'b'] as const) this.pad[q] += (this.free[q] - this.pad[q]) * (snap ? 1 : 1 - Math.exp(-dt * 9)); if (this.yaw !== yaw) { this.yaw = yaw; for (const b of this.built.values()) this.place(b.p); this.lampKey = ''; }
    this.focus.x += (this.want.x - this.focus.x) * k; this.focus.z += (-this.want.z - this.focus.z) * k; this.zoom += (this.want.zoom - this.zoom) * k; const c = this.cam; if (this.ride) { c.clearViewOffset(); this.ride(c); c.updateMatrixWorld(); return; }
    const fov = tall ? 28 : 21, freeW = this.w - this.pad.l - this.pad.r, freeH = this.h - this.pad.t - this.pad.b, across = tall ? 13.6 : 15; c.fov = fov; c.aspect = this.w / this.h; const need = tall ? ((across / 2) * (this.h / Math.max(200, freeW))) / Math.tan((fov / 2) * Math.PI / 180) : ((across / 2) * (this.h / Math.max(150, freeH))) / Math.tan((fov / 2) * Math.PI / 180), d = need / this.zoom, t = (this.tilt * Math.PI) / 180;
    c.position.set(this.focus.x + Math.sin(this.yaw) * Math.cos(t) * d, Math.sin(t) * d, this.focus.z + Math.cos(this.yaw) * Math.cos(t) * d); if (this.shake > 0) { this.shake = Math.max(0, this.shake - dt * 3.4); c.position.y += Math.sin(this.time * 46) * this.shake ** 2 * 0.22; } c.near = Math.max(1, d - 60); c.far = d + 190; c.lookAt(this.focus.x, 0, this.focus.z); c.setViewOffset(this.w, this.h, (this.pad.r - this.pad.l) / 2, (this.pad.b - this.pad.t) / 2, this.w, this.h); c.updateMatrixWorld();
  }
  /** Where to look, and from how near, to have all of these points in the part of the screen that is free. `most` is the nearest it may go. */
  around(points: readonly Vector3[], most = 1, edge = 34): { x: number; z: number; zoom: number } {
    const f = this.free, tall = this.tall, half = Math.tan(((tall ? 28 : 21) / 2) * Math.PI / 180), W = Math.max(150, this.w - f.l - f.r), H = Math.max(150, this.h - f.t - f.b), need = ((tall ? 13.6 : 15) / 2) * (this.h / (tall ? Math.max(200, W) : H)) / half, px = this.h / 2 / half, t = (this.tilt * Math.PI) / 180, yaw = tall ? 0 : 0.56, sy = Math.sin(yaw), cy = Math.cos(yaw), st = Math.sin(t), ct = Math.cos(t); let x = 0, z = 0, zoom = Math.min(most, 0.5); if (!points.length) return { x, z, zoom }; for (const p of points) { x += p.x / points.length; z += p.z / points.length; }
    for (let i = 0; i < 14; i++) {
      const d = need / zoom; let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (const p of points) { const a = p.x - x, b = p.z - z, k = px / Math.max(4, d - (a * sy * ct + p.y * st + b * cy * ct)), u = (a * cy - b * sy) * k, v = (-a * sy * st + p.y * ct - b * cy * st) * k; x0 = Math.min(x0, u); x1 = Math.max(x1, u); y0 = Math.min(y0, v); y1 = Math.max(y1, v); }
      const u = ((x0 + x1) / 2) * (d / px), v = ((y0 + y1) / 2) * (d / px) / st; x += u * cy - v * sy; z += -u * sy - v * cy; zoom = Math.min(most, zoom * Math.min((W - edge * 2) / Math.max(1, x1 - x0), (H - edge * 2) / Math.max(1, y1 - y0)));
    } return { x, z: -z, zoom };
  }
  private corner = [new Vector3(), new Vector3(), new Vector3(), new Vector3(), new Vector3(), new Vector3(), new Vector3(), new Vector3()];
  private setSun(): void {
    // The shadow map covers just what is on screen, in the sun's own directions.
    const c = this.cam, s = this.sun; let n = 0; for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { V.set(x, y, 0.5).unproject(c).sub(c.position).normalize(); for (const h of [0, 5]) { let t = V.y < -0.02 ? (h - c.position.y) / V.y : 90; t = Math.min(t, this.ride ? 46 : 130); const q = this.corner[n++]; q.copy(c.position).addScaledVector(V, Math.max(2, t)); q.x = clamp(q.x, -Math.max(26, this.far), Math.max(26, this.far)); q.z = clamp(q.z, -this.length - 22, 24); } }
    Q.set(0, 0, 0); for (const q of this.corner) Q.addScaledVector(q, 1 / 8); s.position.copy(Q).addScaledVector(this.light.dir, 60); s.up.set(0, 1, 0); s.lookAt(Q); s.updateMatrixWorld(); const inv = s.matrixWorldInverse.copy(s.matrixWorld).invert(); let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (const q of this.corner) { V.copy(q).applyMatrix4(inv); x0 = Math.min(x0, V.x); x1 = Math.max(x1, V.x); y0 = Math.min(y0, V.y); y1 = Math.max(y1, V.y); } const px = Math.max(x1 - x0, y1 - y0) / this.shadowSize, g = (v: number) => Math.round(v / px) * px; void g; s.left = x0 - 1; s.right = x1 + 1; s.bottom = y0 - 1; s.top = y1 + 1; s.near = 1; s.far = 130; s.updateProjectionMatrix(); U.uShadowMat.value.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(s.projectionMatrix).multiply(inv);
  }
  private ray = new Raycaster(); private ground = new Plane(new Vector3(0, 1, 0), 0); private ndc = new Vector2();
  /** The point on the boards under a finger. z counts out to sea, as the rules do. */
  under(x: number, y: number, h = 0): { x: number; z: number } { this.ndc.set((x / this.w) * 2 - 1, 1 - (y / this.h) * 2); this.ray.setFromCamera(this.ndc, this.cam); this.ground.constant = -h; const q = this.ray.ray.intersectPlane(this.ground, V); return q ? { x: q.x, z: -q.z } : { x: 0, z: 0 }; }
  at(x: number, y: number, z: number): { x: number; y: number } { V.set(x, y, -z).project(this.cam); return { x: ((V.x + 1) / 2) * this.w, y: ((1 - V.y) / 2) * this.h }; }
  /** The building under a finger, if there is one. */
  hit(x: number, y: number): Built | null { this.ndc.set((x / this.w) * 2 - 1, 1 - (y / this.h) * 2); this.ray.setFromCamera(this.ndc, this.cam); let best: Built | null = null, near = 1e9; for (const b of this.built.values()) for (const m of [b.still, ...b.parts.map((q) => q.o)]) { const h = this.ray.intersectObject(m, false)[0]; if (h && h.distance < near) { near = h.distance; best = b; } } return best; }

  // ---- People ----

  /** Finds the face of someone with a name. */
  who: (id: string) => Regular['face'] | null = () => null;

  private lives = new Map<number, Day['lives'][number]>(); private people = new Map<number, number>(); private frustum = new Frustum(); private seeing = new Matrix4();
  private person(v: Visitor, a: number, day: Day, dt: number, riders: Map<number, { b: Built; i: number }>): void {
    let s = this.seen.get(v.id); const X = lerp(v.px, v.x, a), Z = -lerp(v.pz, v.z, a); if (!s) { const looks = Array.from({ length: v.size }, (_, i) => { const f = !i && v.reg ? this.who(v.reg) : null; return f ? faceLook(f, v.kind) : dressed(v.kind, v.look, i); }); s = { x: X, z: Z, yaw: v.dir > 0 ? Math.PI : 0, ph: v.look % 7, am: 0, born: this.time, looks, y: 0 }; this.seen.set(v.id, s); }
    const on = riders.get(v.id); if (on) { for (let i = 0; i < v.size; i++) { const q = on.b.model.seat?.(on.i + i, on.b.m); if (!q) continue; const [x, y, z] = this.spot(on.b, q.x, q.y, q.z); this.crowd.person(s.looks[i], x, y, z, q.ry + on.b.ry, 0, 0, q.lean); } s.x = X; s.z = Z; return; }
    let tx = X, tz = Z, face = NaN, sit = 0; const l = v.goal ? this.lives.get(v.goal) : undefined;
    if (v.state === 'fish') { const side = Math.sign(v.x) || 1, bay = Math.floor(v.z / BAY), full = day.lives.some((q) => q.p.side === side && bay >= q.p.bay && bay < q.p.bay + q.d.bays); if (full || v.z > day.length - 3) { tx = side * (0.7 + ((v.id * 1.37) % 4.6)); tz = -day.length + 0.42; face = Math.PI; } else { tx = side * (EDGE - 0.42); face = side * Math.PI / 2; } }
    else if (v.state === 'sit' && l) { const b = this.built.get(l.p.id); if (b) { const q = this.spot(b, ((v.id % 2) - 0.5) * 0.7, 0, 0.12); tx = q[0]; tz = q[2]; face = b.ry; sit = l.d.id === 'shade' ? 0.32 : 0.36; } } else if (l && v.state === 'queue') {
      // Lines fold back on themselves, five to a row, so that a long one stays on the boards. After five rows the rest wait farther along.
      const on = v.slot % 25, past = Math.floor(v.slot / 25), row = Math.floor(on / 5), col = row % 2 ? 4 - (on % 5) : on % 5, up = l.z < 4 ? 1 : l.p.id % 2 ? 1 : -1, side = Math.sign(l.x); tx = side * (1.72 - row * 0.55) + Math.sin(v.id) * 0.06; tz = -clamp(l.z + up * (col - 0.6 + past * 5.3) * 0.62, 0.4, day.length - 0.4); face = v.slot ? (col === (row % 2 ? 4 : 0) ? side * Math.PI / 2 : (row % 2 ? -1 : 1) * up > 0 ? 0 : Math.PI) : side * Math.PI / 2;
    } else if (l && v.state === 'watch') face = l.x > 0 ? Math.PI / 2 : -Math.PI / 2; else if (v.state === 'tram' && day.tram) { let i = 0; for (const o of day.visitors) { if (o === v) break; if (o.state === 'tram') i++; } tx = (i % 2 ? 1 : -1) * 0.24; tz = -(day.tram.z + (0.5 - Math.floor(i / 2) * 0.42)); sit = 0.42; face = day.tram.dir > 0 ? Math.PI : 0; } else if (day.tram && Math.abs(X) < 0.85 && Math.abs(v.z - day.tram.z) < 2.1) tx = (X || (v.id % 2 ? 1 : -1)) > 0 ? 0.95 : -0.95;
    const dx = tx - s.x, dz = tz - s.z, dist = Math.hypot(dx, dz), max = Math.max(4.2, KIND[v.kind].speed * 2.2) * dt * (dist > 3 ? 2 : 1), st = Math.min(dist, max); if (dist > 0.0001) { s.x += (dx / dist) * st; s.z += (dz / dist) * st; } const sp = dt > 0 ? st / dt : 0, moving = sp > 0.35; s.am += ((moving ? 1 : 0) - s.am) * Math.min(1, dt * 9); s.ph += dt * (5 + sp * 3.1); if (moving && dist > 0.002) face = Math.atan2(dx, dz); if (!Number.isNaN(face)) { let d = face - s.yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); s.yaw += d * Math.min(1, dt * 8); } s.y += ((moving ? 0 : sit) - s.y) * Math.min(1, dt * 7);
    const grow = Math.min(1, (this.time - s.born) * 2.4) * (v.home && v.from === 'beach' ? clamp((v.z + 2.9) * 1.6, 0, 1) : 1), hold = holdOf(v), c = Math.cos(s.yaw), n = Math.sin(s.yaw); for (let i = 0; i < v.size; i++) { const L = s.looks[i], side = v.size === 1 ? 0 : v.size === 2 ? (i - 0.5) * 0.46 : [-0.27, 0.27, 0][i], back = i === 2 ? 0.34 : 0; this.crowd.person(L, s.x + c * side + n * back, s.y, s.z - n * side + c * back, s.yaw, s.ph + i * 1.9, s.am, sit && !moving ? -0.08 : 0, hold && (i === (v.size === 3 ? 2 : 0) || hold === 'brolly' || hold === 'scarf' || (hold === 'cup' && i < 2)) && hold !== 'hat' ? hold : '', 0xffffff, L.size * grow * 1.14, i === 0 && hold === 'hat' ? 'sunhat' : L.hat); }
  }
  /** Draws one frame. `a` is how far the picture is between two ticks of the day. */
  frame(dt: number, day: Day | null, a = 1, sky: Sky = 'clear', hour = 10, wind = 1, snap = false): void {
    this.time += dt; const live = dt * this.rate; U.uTime.value = this.time; this.light.set(day ? day.hour + (DT * a * 0) : hour, day ? day.now : sky, wind, !!day && day.lamps >= 3, dt, snap); this.setCamera(dt, snap); (this.sky.uniforms.uTop.value as Vector3).copy(this.light.top); (this.sky.uniforms.uLow.value as Vector3).copy(this.light.low); this.dome.visible = !!this.ride || this.tilt < 30; U.uFocus.value.copy(this.ride ? this.cam.position : this.focus);
    const riders = new Map<number, { b: Built; i: number }>(); this.lives.clear(); this.people.clear(); if (day) for (const l of day.lives) if (l.run > 0) { for (const v of day.visitors) this.people.set(v.id, v.size); break; } if (day) for (const l of day.lives) { this.lives.set(l.p.id, l); const b = this.built.get(l.p.id); if (!b) continue; b.m.on = l.run > 0; b.m.run = l.runLen ? 1 - Math.max(0, l.run - a * DT) / l.runLen : 0; b.m.busy = l.busy > 0; b.m.pick = l.p.pick; if (l.run > 0) { let i = 0; for (const id of l.riders) { riders.set(id, { b, i }); i += this.people.get(id) ?? 1; } } } else for (const b of this.built.values()) { b.m.on = false; b.m.busy = false; }
    for (const b of this.built.values()) { const m = b.m; m.t += live; m.dt = live; m.go += ((m.on ? 1 : 0) - m.go) * Math.min(1, live * 1.6); m.spin += live * m.go; m.wind = wind; m.night = this.light.bulbs; b.group.position.y = this.lift && b.p.id === this.lift ? 0.3 + Math.sin(this.time * 3.6) * 0.07 : 0; if (b.pop < 1) { b.pop = Math.min(1, b.pop + dt * 1.9); const t = b.pop, s = 1 + Math.sin(t * Math.PI * 2.4) * (1 - t) * 0.22; b.group.scale.set(t < 0.25 ? 0.6 + t * 1.6 : s, (t < 0.25 ? t * 4 : 2 - s) || 0.01, t < 0.25 ? 0.6 + t * 1.6 : s); } for (const q of b.parts) q.move(q.o, m); }
    this.frustum.setFromProjectionMatrix(this.seeing.multiplyMatrices(this.cam.projectionMatrix, this.cam.matrixWorldInverse)); this.crowd.begin(); if (day) { for (const v of day.visitors) this.person(v, a, day, live, riders); if (this.seen.size > day.visitors.length + 60) { const ids = new Set(day.visitors.map((v) => v.id)); for (const id of this.seen.keys()) if (!ids.has(id)) this.seen.delete(id); } } for (const f of this.extras) f(this, dt); this.crowd.shadows = !this.few; this.crowd.cut = this.zoom > 1.5 || this.ride ? 0 : this.zoom > 0.72 ? 1 : 2; this.crowd.end(); this.draw();
  }
  draw(): void { const g = this.gl; g.info.reset(); const lit = this.light.bulbs > 0.02; if (this.halos.length && this.halos[0].visible !== lit) for (const m of this.halos) m.visible = lit; if (this.halos.length > this.built.size * 4 + 60) this.halos = this.halos.filter((m) => { let o: Object3D | null = m; while (o && o !== this.scene) o = o.parent; return !!o; }); this.setSun(); if (this.light.dir.y > 0.02) { this.scene.overrideMaterial = this.depth; g.setRenderTarget(this.shadow); g.clear(true, true, false); g.render(this.scene, this.sun); this.scene.overrideMaterial = null; } g.setRenderTarget(null); g.setViewport(0, 0, this.w, this.h); g.clear(); g.render(this.scene, this.cam); this.frames++; }
  /** Paints the lamp light again after something that shines has been added. */
  relight(more: [number, number, number, number, number][]): void { this.more = more; this.lampKey = ''; }
  /** Where someone is drawn just now. */
  seenAt(id: number): { x: number; y: number; z: number } | undefined { return this.seen.get(id); }
  forget(): void { this.seen.clear(); }
}
const holdOf = (v: Visitor): string => ({ cup: 'cup', ices: 'ices', fry: 'fry', sweet: 'sweet', tea: 'tea', brolly: 'brolly', hat: 'hat', scarf: 'scarf', prize: 'prize', bear: 'bear', rod: 'rod', bait: 'bait', lantern: 'lantern', kite: 'kite', oyster: 'tea', souvenir: 'bag', photo: '' })[v.hold] ?? '';
void HALF;

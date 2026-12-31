import type { BufferGeometry, Object3D } from 'three';
import { C, Kit, M } from './kit.ts';
import { DECOR } from './decor.ts';
import { RIDES } from './rides.ts';
import { STALLS } from './stalls.ts';
import { barrel, board, crate, ends, flag, flowers, gable, glass, grander, jug, lantern, lemon, lemonCrate, planks, shelf, shop } from './parts.ts';

export interface Move { t: number; dt: number; on: boolean; /** How far through its run a ride is, 0 to 1. */ run: number; /** Turns up slowly to 1 while running. */ go: number; spin: number; wind: number; night: number; pick: string; busy: boolean }
export interface Part { kit: Kit; geo?: BufferGeometry; move: (o: Object3D, m: Move) => void }
export interface Seat { x: number; y: number; z: number; ry: number; lean: number; s?: number }
export interface Glow { x: number; y: number; z: number; r: number; hex: number }
export interface Model { still: Kit; parts?: Part[]; seat?: (i: number, m: Move) => Seat; keeper?: [number, number, number]; lights?: Glow[]; h: number; /** Set square to the pier instead of turned to the camera. */ square?: boolean }
export interface Dress { lv: number; a: number; b: number; c: number; pick: string }
type Maker = (d: Dress) => Model;
const kit = (): Kit => new Kit();

export const MODELS: Record<string, Maker> = {
  stand({ lv, a, b, c }) {
    const k = kit(), w = lv === 1 ? 2.1 : lv === 2 ? 2.5 : 2.8, y1 = C.lemon, A = a || y1, B = b || C.white, T = c || C.teal;
    if (lv === 1) {
      // Two crates, a plank, four poles and a sheet. It has to start somewhere.
      k.ink(C.plank, M.wood).box(0, 0, 0.0, 2.2, 0.06, 1.7, 0.02); planks(k, 0, 0.06, 0.5, 1.9, 0.66, 0.06, 7, C.white, A); for (const s of [1, -1]) k.at(s * 0.93, 0, 0.3, (q) => planks(q, 0, 0.06, 0, 0.4, 0.66, 0.05, 2, C.white), Math.PI / 2);
      k.ink(C.honey, M.wood).box(0, 0.72, 0.42, 2.12, 0.07, 0.62, 0.025); k.ink(C.dark, M.wood); for (const x of [-1, 1]) { k.box(x * 0.98, 0.04, 0.62, 0.075, 1.86, 0.075, 0.015); k.box(x * 0.98, 0.04, -0.66, 0.075, 2.22, 0.075, 0.015); }
      k.awning(2.3, 1.55, 2.28, 1.88, -0.78, A, B, 8, 0.22); board(k, 'stand', 0, 0.2, 0.555, 0.34, 0); jug(k, -0.55, 0.79, 0.5, 1.15); for (const [x, z] of [[-0.18, 0.56], [-0.05, 0.44], [0.08, 0.58]]) glass(k, x, 0.79, z); lemonCrate(k, 0.62, 0.79, 0.4, 0.2, 0.82); lemonCrate(k, 1.2, 0.0, 0.62, -0.4, 1.05); crate(k, -0.55, 0.06, -0.4, 0.5, 0.36, 0.4, 0.3);
      k.ink(C.cream, M.cloth).lathe(0.2, 0.06, -0.42, [[0, 0], [0.17, 0], [0.2, 0.12], [0.15, 0.3], [0.08, 0.34], [0.1, 0.38], [0, 0.37]], 9); k.ink(C.iron, M.metal).lathe(-1.16, 0, 0.5, [[0, 0.02], [0.12, 0], [0.16, 0.26], [0.145, 0.26], [0.12, 0.05]], 10); lemon(k, 0.0, 2.36, -0.62, 0.2, 0.5, true); flag(k, -0.98, 1.88, 0.62, 0.55, C.coral, C.white, 0.36);
      return { still: k, h: 2.5, keeper: [0.12, 0.06, 0.0], lights: [{ x: 0, y: 1.6, z: 0.6, r: 3.2, hex: C.bulb }] };
    }
    shop(k, { w, d: 1.95, h: 2.02, wall: B, wall2: lv === 3 ? B : A, trim: T }); if (lv === 2) board(k, 'stand', 0, 2.2, 1.02, 0.42, 0.5, T); else board(k, 'stand', 0, 2.24, 1.22, 0.5, 0.3, C.brass); shelf(k, w - 0.4, 1.25, -0.78, 6, (q, i, x) => (i % 2 ? glass(q, x, 1.295, -0.78, C.lemon, 1.3) : jug(q, x, 1.295, -0.78, 0.8, i === 2 ? C.pink : C.lemon)));
    jug(k, -0.8, 0.85, 0.82, 1.2); jug(k, -0.45, 0.85, 0.76, 1, C.pink); for (let i = 0; i < 4; i++) glass(k, -0.12 + i * 0.13, 0.85, 0.9 - (i % 2) * 0.13); lemonCrate(k, 0.8, 0.85, 0.82, -0.15, 0.85); lemonCrate(k, w / 2 + 0.28, 0, 0.66, -0.3, 1.1); barrel(k, -w / 2 - 0.22, 0, 0.62, 0.21, 0.52);
    if (lv === 2) { gable(k, w + 0.3, 2.3, 2.08, 0.72, A, B, 6, 0, -0.05); ends(k, w + 0.02, 1.9, 2.08, 0.62, B, 0.06, 0, -0.05); k.awning(w + 0.2, 0.62, 2.0, 1.72, 0.92, A, B, 9, 0.2); lemon(k, 0, 3.06, -0.05, 0.3, 0.4, true); grander(k, 2, w + 0.1, 1.95, 1.98, [C.coral, C.white, C.sea]); }
    else {
      k.ink(T).box(0, 2.06, 0, w + 0.36, 0.14, 2.3, 0.04); k.awning(w + 0.3, 0.72, 2.04, 1.7, 1.02, A, B, 11, 0.22); k.at(0, 2.2, 0, (q) => { q.ink(B).box(0, 0, 0, w - 0.3, 0.3, 1.6, 0.05); for (let i = 0; i < 5; i++) q.ink(C.glass, M.window).box(-1 + i * 0.5, 0.06, 0.79, 0.34, 0.18, 0.05, 0.01); q.ink(T).box(0, 0.3, 0, w - 0.1, 0.08, 1.8, 0.03); });
      k.ink(C.brass, M.gold).lathe(0, 2.58, 0, [[0.5, 0], [0.52, 0.05], [0.42, 0.1]], 18); lemon(k, 0, 3.12, 0, 0.62, 0.35, true); for (const x of [-1, 1]) flag(k, x * (w / 2 + 0.02), 2.2, 0.98, 0.62, C.coral, C.white, 0.4); grander(k, 3, w + 0.36, 2.3, 2.02, [C.coral, C.white, C.sea]);
    }
    return { still: k, h: lv === 2 ? 3.3 : 3.8, keeper: [0.15, 0.12, 0.25], lights: [{ x: 0, y: 1.7, z: 0.9, r: 3.6 + lv * 0.5, hex: C.bulb }] };
  },
  bench() { const k = kit(); k.ink(C.iron, M.metal); for (const x of [-0.55, 0.55]) k.pipe([[x, 0, 0.24], [x, 0.4, 0.22], [x, 0.42, -0.14], [x, 0.86, -0.28]], 0.032, 5).bar([x, 0.4, -0.12], [x, 0, -0.26], 0.03).pipe([[x, 0.42, 0.2], [x, 0.62, 0.22], [x, 0.62, -0.16]], 0.022, 4); for (let i = 0; i < 3; i++) k.ink(i % 2 ? C.teal : 0x4d8f86).box(0, 0.42, 0.18 - i * 0.14, 1.44, 0.045, 0.12, 0.015); for (let i = 0; i < 3; i++) k.ink(i % 2 ? C.teal : 0x4d8f86).at(0, 0.54 + i * 0.13, -0.19 - i * 0.04, (q) => q.box(0, 0, 0, 1.44, 0.11, 0.04, 0.015), 0, -0.28); return { still: k, h: 0.95 }; },
  bin() { const k = kit(); for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; k.ink(i % 2 ? C.teal : C.cream).at(Math.sin(a) * 0.24, 0.05, Math.cos(a) * 0.24, (q) => q.box(0, 0, 0, 0.115, 0.6, 0.035, 0.01), a); } k.ink(C.dark).cyl(0, 0.04, 0, 0.21, 0.42, 10); k.ink(C.iron, M.metal).lathe(0, 0.12, 0, [[0.262, 0], [0.275, 0.025], [0.262, 0.05]], 14).lathe(0, 0.55, 0, [[0.262, 0], [0.275, 0.025], [0.262, 0.05]], 14); k.ink(C.coral).lathe(0, 0.66, 0, [[0.29, 0], [0.3, 0.04], [0.2, 0.13], [0.14, 0.15], [0.13, 0.12]], 14); return { still: k, h: 0.85 }; },
  flowers() { const k = kit(); barrel(k, 0, 0, 0, 0.42, 0.44); k.ink(C.dark, M.soft).cyl(0, 0.36, 0, 0.36, 0.06, 12); flowers(k, 0, 0.46, 0, 0.6, 0.6, 16); k.ink(C.leaf, M.soft); for (let i = 0; i < 7; i++) { const a = i * 0.9; k.quad([Math.sin(a) * 0.3, 0.42, Math.cos(a) * 0.3], [Math.sin(a + 0.2) * 0.46, 0.4, Math.cos(a + 0.2) * 0.46], [Math.sin(a) * 0.52, 0.24, Math.cos(a) * 0.52], [Math.sin(a - 0.2) * 0.46, 0.4, Math.cos(a - 0.2) * 0.46], true); } return { still: k, h: 0.7 }; },
  shade({ a, b }) { const k = kit(); k.ink(C.dark, M.wood); for (const [x, z, h] of [[-0.72, 0.7, 2.0], [0.72, 0.7, 2.25], [-0.72, -0.7, 2.35], [0.72, -0.7, 2.05]] as const) k.cyl(x, 0, z, 0.045, h, 7); const n = 8, A = a || C.coral, B = b || C.cream, H = (u: number, v: number) => (1 - u) * (1 - v) * 1.95 + u * (1 - v) * 2.2 + (1 - u) * v * 2.3 + u * v * 2.0 - Math.sin(u * Math.PI) * Math.sin(v * Math.PI) * 0.12; for (let i = 0; i < n; i++) { k.ink(i % 2 ? A : B, M.cloth, 0.08); for (let j = 0; j < 4; j++) { const u0 = i / n, u1 = (i + 1) / n, v0 = j / 4, v1 = (j + 1) / 4, P = (u: number, v: number): [number, number, number] => [-0.8 + u * 1.6, H(u, v), 0.78 - v * 1.56]; k.quad(P(u0, v0), P(u1, v0), P(u1, v1), P(u0, v1), true); } } k.ink(C.honey, M.wood).box(0, 0.36, -0.1, 1.2, 0.06, 0.4, 0.02); for (const x of [-0.45, 0.45]) k.box(x, 0, -0.1, 0.07, 0.36, 0.34, 0.015); return { still: k, h: 2.35 }; },
  lamp() { const k = kit(); k.ink(C.teal).lathe(0, 0, 0, [[0, 0], [0.2, 0], [0.2, 0.06], [0.13, 0.12], [0.1, 0.34], [0.12, 0.38], [0.06, 0.46], [0.05, 2.1], [0.08, 2.14], [0.05, 2.2], [0.045, 2.62], [0, 2.66]], 10); for (const s of [1, -1]) { k.ink(C.teal).pipe([[0, 2.3, 0], [s * 0.2, 2.46, 0], [s * 0.42, 2.44, 0], [s * 0.5, 2.34, 0]], 0.026, 5); k.ink(C.iron, M.metal).cone(s * 0.5, 2.27, 0, 0.14, 0.12, 10); k.ink(C.bulb, M.bulb).ball(s * 0.5, 2.19, 0, 0.115, 9); } k.ink(C.brass, M.gold).ball(0, 2.72, 0, 0.07, 8); flowers(k, 0, 1.72, 0, 0.34, 0.34, 6); return { still: k, h: 2.8, lights: [{ x: 0, y: 2.2, z: 0, r: 7, hex: C.bulb }] }; },
};
Object.assign(MODELS, STALLS, RIDES, DECOR);
/** Colors for a building: its own, or the paint it has been given. */
export const dress = (lv: number, pick = '', paint?: { a: number; b: number; c: number }): Dress => ({ lv, pick, a: paint?.a ?? 0, b: paint?.b ?? 0, c: paint?.c ?? 0 });
void lantern; void crate;

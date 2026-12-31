import { C, Kit, M } from './kit.ts';
import { flowers } from './parts.ts';
import type { Dress, Model, Part } from './models.ts';

const kit = (): Kit => new Kit();
/** Things that are only there to be looked at, which is reason enough. */
export const DECOR: Record<string, (d: Dress) => Model> = {
  pinwheels() {
    const k = kit(); k.ink(C.honey, M.wood).box(0, 0, 0, 1.5, 0.3, 0.95, 0.03); k.ink(C.dark, M.soft).box(0, 0.24, 0, 1.36, 0.08, 0.8, 0.02); k.ink(C.white).box(0, 0.04, 0.48, 1.54, 0.05, 0.03, 0.01).box(0, 0.2, 0.48, 1.54, 0.05, 0.03, 0.01); flowers(k, 0, 0.32, 0, 1.3, 0.75, 12, [C.white, C.mustard, C.pink]);
    const parts: Part[] = []; const at: [number, number, number, number][] = [[-0.58, 0.95, 0.2, 0.2], [-0.24, 1.28, -0.16, 0.25], [0.14, 0.86, 0.26, 0.19], [0.36, 1.42, -0.2, 0.26], [0.62, 1.02, 0.12, 0.2], [-0.62, 1.42, -0.28, 0.22]];
    at.forEach(([x, y, z, r], i) => {
      k.ink(C.white, M.wood).cyl(x, 0.28, z, 0.016, y - 0.28, 5); const w = kit(), a = [C.coral, C.teal, C.mustard, C.navy, C.pink, C.sea][i], b = [C.white, C.cream, C.red, C.sky, C.white, C.lemon][i];
      for (let j = 0; j < 4; j++) w.at(0, 0, 0, (q) => { q.ink(a, M.cloth).quad([0, 0, 0], [r, 0, 0.0], [r, r * 0.62, 0.05], [r * 0.16, r * 0.42, 0.07], true); q.ink(b, M.cloth).quad([0, 0, 0.01], [r * 0.16, r * 0.42, 0.075], [r * 0.5, r * 0.32, 0.09], [r * 0.3, 0.02, 0.05], true); }, 0, 0, (j * Math.PI) / 2);
      w.ink(C.brass, M.gold).ball(0, 0, 0.09, 0.032, 7); parts.push({ kit: w, move: (o, m) => { o.position.set(x, y, z + 0.03); o.rotation.z = -m.t * (1.2 + m.wind * 1.7) * (0.8 + i * 0.09) - i; } });
    });
    return { still: k, parts, h: 1.8 };
  },
  well() {
    const k = kit(), n = 12; for (let row = 0; row < 4; row++) for (let i = 0; i < n; i++) { const a = ((i + (row % 2) * 0.5) / n) * Math.PI * 2; k.ink([0xc9bba4, 0xb9ab95, 0xd6c9b2][(i + row) % 3]).at(Math.sin(a) * 0.5, row * 0.15, Math.cos(a) * 0.5, (q) => q.box(0, 0, 0, 0.25, 0.145, 0.16, 0.03), a); }
    k.ink(C.white).lathe(0, 0.6, 0, [[0.4, 0], [0.62, 0], [0.62, 0.07], [0.4, 0.07]], 18); k.ink(C.blue, M.metal).cyl(0, 0.3, 0, 0.42, 0.06, 16); for (let i = 0; i < 7; i++) k.ink(C.brass, M.gold).cyl(Math.sin(i * 2.4) * 0.26, 0.36, Math.cos(i * 2.4) * 0.26, 0.04, 0.012, 8);
    k.ink(C.dark, M.wood); for (const s of [1, -1]) k.box(s * 0.54, 0.6, 0, 0.09, 1.15, 0.09, 0.02); k.bar([-0.54, 1.5, 0], [0.54, 1.5, 0], 0.035, 7); k.ink(C.rope, M.cloth).cyl(0.05, 1.12, 0, 0.012, 0.38, 4); k.ink(C.honey, M.wood).lathe(0.05, 0.9, 0, [[0, 0], [0.1, 0], [0.13, 0.2], [0.11, 0.2]], 10);
    for (const s of [1, -1]) for (let i = 0; i < 4; i++) { const t = (i + 0.5) / 4; k.ink(i % 2 ? 0xc9644d : C.coral).at(0, 1.74 + (1 - t) * 0.42, s * t * 0.62, (q) => q.box(0, 0, 0, 1.42, 0.045, 0.19, 0.012), 0, s * 0.6); } flowers(k, -0.62, 0.02, 0.44, 0.4, 0.3, 7); flowers(k, 0.62, 0.02, 0.44, 0.4, 0.3, 7); return { still: k, h: 2.3 };
  },
  clock() {
    const k = kit(); k.ink(C.teal).lathe(0, 0, 0, [[0, 0], [0.44, 0], [0.44, 0.1], [0.32, 0.18], [0.25, 0.5], [0.28, 0.56], [0.17, 0.66], [0.12, 0.8], [0.1, 2.1], [0.17, 2.2], [0.1, 2.28], [0.1, 2.42]], 14); k.ink(C.brass, M.gold).lathe(0, 0.55, 0, [[0.29, 0], [0.3, 0.03], [0.29, 0.06]], 14).lathe(0, 2.19, 0, [[0.18, 0], [0.19, 0.03], [0.18, 0.06]], 14);
    for (const s of [1, -1]) k.ink(C.teal).pipe([[s * 0.08, 1.95, 0], [s * 0.32, 2.05, 0], [s * 0.36, 2.28, 0], [s * 0.24, 2.38, 0]], 0.025, 5);
    k.at(0, 2.86, 0, (q) => { q.ink(C.teal).at(0, 0, 0, (z) => z.cyl(0, -0.17, 0, 0.5, 0.34, 22), 0, Math.PI / 2); q.ink(C.brass, M.gold); for (const s of [1, -1]) q.at(0, 0, s * 0.17, (z) => z.lathe(0, -0.02, 0, [[0.41, 0], [0.5, 0], [0.5, 0.04], [0.41, 0.05]], 22), 0, (s * Math.PI) / 2); q.ink(0xfff2cf, M.bulb); for (const s of [1, -1]) q.at(0, 0, s * 0.172, (z) => z.cyl(0, 0, 0, 0.41, 0.012, 22), 0, (s * Math.PI) / 2); q.ink(C.ink); for (const s of [1, -1]) for (let i = 0; i < 12; i++) { const a = (i * Math.PI) / 6; q.at(Math.sin(a) * 0.34, Math.cos(a) * 0.34, s * 0.192, (z) => z.box(0, -0.035, 0, i % 3 ? 0.018 : 0.034, 0.07, 0.01, 0.002), 0, 0, -a); } });
    k.ink(C.teal).lathe(0, 3.34, 0, [[0.2, 0], [0.16, 0.08], [0.07, 0.16], [0.03, 0.34], [0, 0.36]], 12); k.ink(C.brass, M.gold).ball(0, 3.74, 0, 0.06, 8); for (const s of [1, -1]) { k.ink(C.iron, M.metal).cone(s * 0.4, 2.2, 0, 0.09, 0.07, 8); k.ink(C.bulb, M.bulb).ball(s * 0.4, 2.13, 0, 0.075, 8); }
    const hand = (long: number, wide: number, rate: number): Part => { const w = kit(); w.ink(C.ink).box(0, -0.03, 0.2, wide, long, 0.012, 0.004).box(0, -long + 0.03, -0.2, wide, long, 0.012, 0.004); return { kit: w, move: (o, m) => { o.position.y = 2.86; o.rotation.z = -m.t * rate; } }; };
    return { still: k, parts: [hand(0.33, 0.026, 0.5), hand(0.23, 0.036, 0.042)], h: 3.8, lights: [{ x: 0, y: 2.9, z: 0.6, r: 4.2, hex: 0xffe2a0 }] };
  },
  fountain() {
    const k = kit(); k.ink(C.white).lathe(0, 0, 0, [[0, 0], [1.02, 0], [1.02, 0.08], [0.94, 0.12], [0.94, 0.4], [1.04, 0.46], [1.04, 0.54], [0.86, 0.54], [0.84, 0.2], [0, 0.2]], 24); k.ink(0x7cc4cf, M.metal).cyl(0, 0.36, 0, 0.86, 0.06, 24); k.ink(C.sea); for (let i = 0; i < 12; i++) k.ring(12, 0.965, (q) => q.box(0, 0.18, 0, 0.13, 0.13, 0.03, 0.01), i * 0);
    k.ink(C.white).lathe(0, 0.3, 0, [[0.3, 0], [0.14, 0.16], [0.1, 0.5], [0.16, 0.6], [0.52, 0.76], [0.55, 0.82], [0.46, 0.8], [0.1, 0.72], [0.07, 1.0], [0.1, 1.06], [0.26, 1.16], [0.28, 1.2], [0.2, 1.19], [0, 1.14]], 18); k.ink(0x7cc4cf, M.metal).cyl(0, 1.08, 0, 0.47, 0.02, 18).cyl(0, 1.47, 0, 0.21, 0.015, 14);
    const spray = (r0: number, r1: number, y0: number, y1: number, n: number, w: number): Kit => { const q = kit(); q.ink(0xd8f1f2, M.metal); for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2, P = (t: number): [number, number, number] => { const r = r0 + (r1 - r0) * t; return [Math.sin(a) * r, y0 + (y1 - y0) * t * t + Math.sin(t * Math.PI) * 0.16, Math.cos(a) * r]; }; q.pipe([P(0), P(0.25), P(0.5), P(0.75), P(1)], w, 4); } return q; }, jet = kit(); jet.ink(0xe6f7f7, M.metal).lathe(0, 0, 0, [[0.05, 0], [0.035, 0.2], [0.06, 0.34], [0.02, 0.44]], 8); for (let i = 0; i < 6; i++) jet.ball(Math.sin(i) * 0.09, 0.3 + (i % 3) * 0.06, Math.cos(i) * 0.09, 0.028, 5);
    return { still: k, h: 2, parts: [{ kit: jet, move: (o, m) => { o.position.y = 1.46; o.scale.y = 1 + Math.sin(m.t * 5.2) * 0.14 + Math.sin(m.t * 8.7) * 0.07; } }, { kit: spray(0.48, 0.72, 1.1, 0.42, 10, 0.02), move: (o, m) => { o.rotation.y = Math.sin(m.t * 1.4) * 0.05; o.scale.set(1 + Math.sin(m.t * 4) * 0.015, 1, 1 + Math.sin(m.t * 4.4) * 0.015); } }, { kit: spray(0.2, 0.38, 1.49, 1.1, 8, 0.016), move: (o, m) => { o.rotation.y = 0.3 - Math.sin(m.t * 1.7) * 0.06; } }], lights: [{ x: 0, y: 1.1, z: 0, r: 3.6, hex: 0xbfe9ff }] };
  },
  mermaid() {
    const k = kit(), S = 0x9db8ad, T = 0x86a69b; k.ink(0xa59a8c).ball(0, 0.18, 0, 0.62, 9, 0.55).ball(-0.4, 0.12, 0.2, 0.36, 8, 0.6).ball(0.42, 0.1, 0.12, 0.38, 8, 0.6); k.ink(C.white).lathe(0, 0, 0, [[0, 0], [0.86, 0], [0.86, 0.1], [0.78, 0.12]], 20); k.ink(C.brass, M.gold).box(0, 0.02, 0.86, 0.4, 0.12, 0.03, 0.01);
    k.ink(T, M.metal).pipe([[-0.02, 0.62, 0.06], [0.24, 0.6, 0.2], [0.46, 0.46, 0.22], [0.62, 0.36, 0.08], [0.66, 0.46, -0.12]], 0.12, 9); k.quad([0.66, 0.44, -0.1], [0.98, 0.72, -0.22], [0.74, 0.66, -0.2], [0.56, 0.86, -0.24], true); k.ink(S, M.metal).lathe(-0.04, 0.56, 0.02, [[0.17, 0], [0.18, 0.1], [0.11, 0.26], [0.16, 0.42], [0.13, 0.52], [0.05, 0.56], [0.045, 0.64]], 12).ball(-0.04, 1.32, 0.03, 0.135, 12); k.pipe([[-0.18, 1.04, 0.02], [-0.34, 0.86, 0.08], [-0.36, 0.6, 0.12]], 0.038, 6).pipe([[0.1, 1.05, 0.03], [0.28, 1.12, 0.12], [0.24, 1.32, 0.18]], 0.036, 6);
    k.ink(T, M.metal).pipe([[-0.06, 1.46, -0.03], [-0.2, 1.32, -0.08], [-0.2, 1.0, -0.12], [-0.12, 0.74, -0.14]], 0.07, 7).pipe([[-0.02, 1.46, -0.04], [0.08, 1.28, -0.1], [0.04, 0.98, -0.14], [-0.04, 0.76, -0.16]], 0.065, 7).ball(-0.04, 1.36, -0.01, 0.142, 10); k.ink(C.pink).ball(0.24, 1.38, 0.2, 0.07, 8, 0.7); flowers(k, -0.5, 0.3, 0.3, 0.3, 0.2, 5, [C.pink, C.white]); return { still: k, h: 1.6, lights: [{ x: 0, y: 1.2, z: 0.7, r: 3, hex: 0xcfeee6 }] };
  },
};

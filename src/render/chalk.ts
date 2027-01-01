import { BufferAttribute, BufferGeometry, Mesh, MeshBasicMaterial } from 'three';
import type { View } from './view.ts';
/** Flat marks on the boards: free places, the footprint of what is being placed, and how far it reaches. z counts out to sea. */
export interface Plot { x0: number; x1: number; z0: number; z1: number; hex: number; fill: number; line?: number; dash?: boolean }
export class Chalk {
  private mesh: Mesh | null = null; private mat = new MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, toneMapped: false });
  constructor(private view: View) { this.mat.polygonOffset = true; this.mat.polygonOffsetFactor = -2; }
  clear(): void { if (this.mesh) { this.view.scene.remove(this.mesh); this.mesh.geometry.dispose(); this.mesh = null; } }
  draw(list: Plot[]): void {
    this.clear(); if (!list.length) return; const p: number[] = [], c: number[] = [], ix: number[] = [], quad = (x0: number, x1: number, z0: number, z1: number, y: number, hex: number, a: number): void => { const i = p.length / 3; p.push(x0, y, -z0, x1, y, -z0, x1, y, -z1, x0, y, -z1); for (let k = 0; k < 4; k++) c.push(((hex >> 16) & 255) / 255, ((hex >> 8) & 255) / 255, (hex & 255) / 255, a); ix.push(i, i + 1, i + 2, i, i + 2, i + 3); };
    list.forEach((q, n) => { const y = 0.05 + n * 0.0004; if (q.fill) quad(q.x0, q.x1, q.z0, q.z1, y, q.hex, q.fill); if (!q.line) return; const w = 0.075, seg = (a: number, b: number, f: (s: number, e: number) => void): void => { if (!q.dash) { f(a, b); return; } const k = Math.max(1, Math.round((b - a) / 0.42)), s = (b - a) / k; for (let i = 0; i < k; i++) f(a + s * (i + 0.18), a + s * (i + 0.82)); }; seg(q.x0, q.x1, (s, e) => { quad(s, e, q.z0, q.z0 + w, y + 0.01, q.hex, q.line!); quad(s, e, q.z1 - w, q.z1, y + 0.01, q.hex, q.line!); }); seg(q.z0, q.z1, (s, e) => { quad(q.x0, q.x0 + w, s, e, y + 0.01, q.hex, q.line!); quad(q.x1 - w, q.x1, s, e, y + 0.01, q.hex, q.line!); }); });
    const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(new Float32Array(p), 3)); g.setAttribute('color', new BufferAttribute(new Float32Array(c), 4)); g.setIndex(ix); this.mesh = new Mesh(g, this.mat); this.mesh.renderOrder = 6; this.mesh.frustumCulled = false; this.mesh.layers.set(0); this.view.scene.add(this.mesh);
  }
}

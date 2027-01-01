import { Color, Vector3 } from 'three';
import { clamp, lerp } from '../sim/rng.ts';
import type { Sky } from '../sim/weather.ts';
import { U } from './shade.ts';

/** The light at an hour of the day. Angles are in degrees: `way` runs from the camera round to the right. */
interface Key { h: number; way: number; up: number; sun: number; s: number; sky: number; a: number; ground: number; g: number; haze: number; top: number; low: number }
const KEYS: Key[] = [
  { h: 5, way: 100, up: 6, sun: 0xffb27a, s: 1.4, sky: 0x9aa6d0, a: 0.6, ground: 0x8a7a80, g: 0.35, haze: 0xe8c4b4, top: 0x6f93c4, low: 0xffc9a0 },
  { h: 9.5, way: 58, up: 36, sun: 0xffecd0, s: 1.72, sky: 0xa6cfe4, a: 0.62, ground: 0xcfc0a4, g: 0.38, haze: 0xc6e2e6, top: 0x4f9fcf, low: 0xd9eee9 },
  { h: 13, way: 18, up: 56, sun: 0xfff6e8, s: 1.62, sky: 0xaed6ea, a: 0.62, ground: 0xd0c6b0, g: 0.38, haze: 0xc9e6ea, top: 0x3f95cc, low: 0xd6eef0 },
  { h: 16, way: -36, up: 42, sun: 0xffedd0, s: 1.78, sky: 0xaccfe2, a: 0.62, ground: 0xd2c0a0, g: 0.4, haze: 0xd3e4e0, top: 0x4b97c8, low: 0xe9ecd9 },
  { h: 18, way: -68, up: 22, sun: 0xffc27c, s: 2.2, sky: 0xb7b8cc, a: 0.62, ground: 0xd8a878, g: 0.42, haze: 0xf0d0a8, top: 0x5f8fbe, low: 0xffdca6 },
  { h: 19.2, way: -104, up: 11, sun: 0xff9458, s: 1.95, sky: 0xa58fb6, a: 0.58, ground: 0xb07d78, g: 0.36, haze: 0xf0a884, top: 0x5a6fae, low: 0xffb27c },
  { h: 19.9, way: -118, up: 7, sun: 0xe8786a, s: 0.95, sky: 0x7a76ac, a: 0.56, ground: 0x6d5a78, g: 0.3, haze: 0x9d7f9e, top: 0x3d4c8e, low: 0xe58f86 },
  { h: 20.6, way: 40, up: 46, sun: 0x8fa6e6, s: 0.42, sky: 0x4c5c9c, a: 0.52, ground: 0x3c3a64, g: 0.26, haze: 0x414b7e, top: 0x1f2a5e, low: 0x6c6698 },
  { h: 22.2, way: 34, up: 50, sun: 0x86a0ea, s: 0.46, sky: 0x36457f, a: 0.5, ground: 0x2a2c52, g: 0.24, haze: 0x2a3463, top: 0x141c44, low: 0x3d4678 },
  { h: 26, way: 30, up: 50, sun: 0x86a0ea, s: 0.46, sky: 0x334079, a: 0.5, ground: 0x2a2c52, g: 0.24, haze: 0x283160, top: 0x121940, low: 0x394272 },
];
interface Mood { sun: number; sky: number; grey: number; fog: number; wet: number; cloud: number; glint: number; dim: number }
const MOOD: Record<Sky, Mood> = { clear: { sun: 1, sky: 1, grey: 0, fog: 0, wet: 0, cloud: 0.12, glint: 1, dim: 0 }, cloud: { sun: 0.52, sky: 1.12, grey: 0.45, fog: 0.12, wet: 0, cloud: 0.42, glint: 0.3, dim: 0.04 }, rain: { sun: 0.14, sky: 1.04, grey: 0.8, fog: 0.42, wet: 0.9, cloud: 0.3, glint: 0.05, dim: 0.16 }, fog: { sun: 0.24, sky: 1.18, grey: 0.72, fog: 1, wet: 0.2, cloud: 0, glint: 0.02, dim: 0 }, storm: { sun: 0.05, sky: 0.82, grey: 0.9, fog: 0.6, wet: 1, cloud: 0.2, glint: 0, dim: 0.34 } };
const smooth = (x: number): number => x * x * (3 - 2 * x);
const A = new Color(), B = new Color(), G = new Color();
/** Moves the light of the whole scene to an hour and a sky. */
export class Light {
  hour = 11; mood: Mood = { ...MOOD.clear }; top = new Vector3(); low = new Vector3(); dir = new Vector3(0, 1, 0); private flash = 0; private lampAt = 0; bulbs = 0;
  set(hour: number, sky: Sky, wind: number, lamps: boolean, dt: number, snap = false): void {
    this.hour = hour; const to = MOOD[sky], k = snap ? 1 : 1 - Math.exp(-dt * 0.9); for (const q of Object.keys(to) as (keyof Mood)[]) this.mood[q] += (to[q] - this.mood[q]) * k; const m = this.mood; let i = 1; while (i < KEYS.length - 1 && KEYS[i].h < hour) i++; const a = KEYS[i - 1], b = KEYS[i], t = clamp((hour - a.h) / (b.h - a.h), 0, 1);
    const mixTo = (v: Vector3, x: number, y: number, s: number, grey: number) => { A.setHex(x); B.setHex(y); A.lerp(B, t); const l = A.r * 0.3 + A.g * 0.55 + A.b * 0.15; G.setRGB(l * 0.94, l, l * 1.05); A.lerp(G, grey); v.set(A.r * s, A.g * s, A.b * s); };
    const night = smooth(clamp((hour - 19.3) / 1.4, 0, 1)); mixTo(U.uSunCol.value, a.sun, b.sun, lerp(a.s, b.s, t) * lerp(m.sun, 1 - 0.6 * m.grey, night * 0.5), m.grey * 0.6); mixTo(U.uSky.value, a.sky, b.sky, lerp(a.a, b.a, t) * m.sky * (1 - m.dim), m.grey * 0.75); mixTo(U.uGround.value, a.ground, b.ground, lerp(a.g, b.g, t) * (1 - m.dim), m.grey * 0.6); mixTo(U.uFogCol.value, a.haze, b.haze, (1 - m.dim) * (1 - night * 0.25), m.grey * 0.8); mixTo(this.top, a.top, b.top, 1 - m.dim, m.grey * 0.9); mixTo(this.low, a.low, b.low, 1 - m.dim, m.grey * 0.8);
    // The sun swings round while it is up. The moon takes over behind the glow of dusk.
    const way = (a.h >= 19.8 && b.h <= 20.7 ? (t < 0.5 ? a.way : b.way) : lerp(a.way, b.way, t)) * Math.PI / 180, up = (a.h >= 19.8 && b.h <= 20.7 ? (t < 0.5 ? a.up : b.up) : lerp(a.up, b.up, t)) * Math.PI / 180; if (a.h >= 19.8 && b.h <= 20.7) U.uSunCol.value.multiplyScalar(Math.abs(t - 0.5) * 2);
    this.dir.set(Math.sin(way) * Math.cos(up), Math.sin(up), Math.cos(way) * Math.cos(up)); U.uSun.value.copy(this.dir); U.uNight.value = night; const want = Math.max(lamps ? smooth(clamp((hour - 18.4) / 1.3, 0, 1)) : smooth(clamp((hour - 18.8) / 1.4, 0, 1)) * 0.75, m.grey > 0.6 ? 0.22 + m.dim * 0.7 : 0); this.lampAt += (want - this.lampAt) * (snap ? 1 : 1 - Math.exp(-dt * 1.6)); U.uLampOn.value = this.lampAt; this.bulbs = this.lampAt;
    U.uWet.value = m.wet; U.uCloud.value = m.cloud; U.uGlint.value = m.glint; U.uWind.value += (0.12 + wind * 0.3 - U.uWind.value) * k; U.uFog.value.set(lerp(70, 26, m.fog), lerp(0.0035, 0.05, m.fog ** 1.4)); U.uExpo.value = 1.02 + night * 0.24;
    if (this.flash > 0) this.flash = Math.max(0, this.flash - dt * 3.2); U.uFlash.value = this.flash > 0.55 || (this.flash > 0.2 && this.flash < 0.4) ? this.flash : this.flash * 0.3;
  }
  strike(): void { this.flash = 1; }
}

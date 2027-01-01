import type { Evening, World } from '../sim/game.ts';
import { newWorld } from '../sim/game.ts';

/** What the player likes, kept apart from the game so that it survives everything. */
export interface Settings { music: number; sound: number; calm: boolean; few: boolean; speed: number; hat: string; zoom: number }
export const SETTINGS: Settings = { music: 0.6, sound: 0.8, calm: false, few: false, speed: 1, hat: '', zoom: 1 };
/** One save. `n` counts up, so the newest can be found. */
export interface Save { app: 'pennypier'; v: number; n: number; when: number; world: World; evening: Evening | null; first: number }
export const VERSION = 2;
const SLOTS = ['pennypier.a', 'pennypier.b', 'pennypier.c'], PREF = 'pennypier.settings';
/** A small checksum, enough to notice a save that was cut short or changed. */
export function sum(s: string): string { let a = 0x811c9dc5, b = 5381; for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); a = Math.imul(a ^ c, 0x01000193); b = (Math.imul(b, 33) + c) | 0; } return (a >>> 0).toString(36) + (b >>> 0).toString(36); }
export const pack = (s: Save): string => { const j = JSON.stringify(s); return `${sum(j)}\n${j}`; };
/** Reads a save, or returns nothing if it is damaged or belongs to something else. */
export function unpack(raw: string | null | undefined): Save | null {
  if (!raw) return null; try { const i = raw.indexOf('\n'), j = raw.slice(i + 1).trim(); if (i < 1 || sum(j) !== raw.slice(0, i).trim()) return null; const s = JSON.parse(j) as Save; if (s.app !== 'pennypier' || !s.world || !Array.isArray(s.world.piers) || !s.world.piers.length || typeof s.v !== 'number' || s.v > VERSION) return null; return upgrade(s); } catch { return null; }
}
/** Brings a save from an older version up to date. Anything a later version added starts at its default. */
export function upgrade(s: Save): Save {
  const fresh = newWorld(s.world.seed) as unknown as Record<string, unknown>, w = s.world as unknown as Record<string, unknown>; for (const k of Object.keys(fresh)) if (w[k] === undefined) w[k] = fresh[k];
  const life = (fresh.life as Record<string, unknown>), mine = w.life as Record<string, unknown>; for (const k of Object.keys(life)) if (mine[k] === undefined) mine[k] = life[k];
  const pier = (fresh.piers as Record<string, unknown>[])[0]; for (const p of w.piers as Record<string, unknown>[]) { for (const k of Object.keys(pier)) if (p[k] === undefined) p[k] = structuredClone(pier[k]); const st = pier.stats as Record<string, unknown>, my = p.stats as Record<string, unknown>; for (const k of Object.keys(st)) if (my[k] === undefined) my[k] = structuredClone(st[k]); }
  s.world.at = Math.max(0, Math.min(s.world.piers.length - 1, s.world.at | 0)); if (s.evening === undefined) s.evening = null; if (s.first === undefined) s.first = s.when; s.v = VERSION; return s;
}
export interface Shelf { getItem(k: string): string | null; setItem(k: string, v: string): void; removeItem(k: string): void }
/** Keeps the last three saves. Each write goes over the oldest, so a bad one never costs more than a moment of play. */
export class Store {
  n = 0; failed = false; damaged = 0; settings: Settings = { ...SETTINGS };
  constructor(private box: Shelf | null) { try { const s = box?.getItem(PREF); if (s) this.settings = { ...SETTINGS, ...(JSON.parse(s) as Partial<Settings>) }; } catch { /* Start with the usual settings. */ } }
  /** The highest count on the device, whether or not that save can still be read. */
  private peek(): number { let n = 0; for (const k of SLOTS) try { n = Math.max(n, +(/"n":(\d+)/.exec(this.box?.getItem(k)?.slice(0, 120) ?? '')?.[1] ?? 0)); } catch { /* Storage is closed to us. */ } return n; }
  /** Another window has saved since this one last did. */
  get behind(): boolean { return this.peek() > this.n; }
  /** Goes to the front, for when the player has picked which game to keep. */
  lead(): void { this.n = Math.max(this.n, this.peek()); }
  load(): Save | null { this.damaged = 0; let best: Save | null = null; for (const k of SLOTS) { let raw: string | null = null; try { raw = this.box?.getItem(k) ?? null; } catch { /* Storage is closed to us. */ } if (!raw) continue; const s = unpack(raw); if (!s) { this.damaged++; continue; } if (!best || s.n > best.n) best = s; } this.n = this.peek(); return best; }
  save(world: World, evening: Evening | null, first: number): boolean { const s: Save = { app: 'pennypier', v: VERSION, n: ++this.n, when: Date.now(), world, evening, first }; try { if (!this.box) throw new Error('nowhere to save'); this.box.setItem(SLOTS[this.n % SLOTS.length], pack(s)); this.failed = false; return true; } catch { this.failed = true; return false; } }
  keep(): void { try { this.box?.setItem(PREF, JSON.stringify(this.settings)); } catch { /* Nothing to be done. */ } }
  /** Holds one game that was swapped for another. */
  drawer(put?: string): string | null { try { if (put !== undefined) this.box?.setItem('pennypier.drawer', put); return this.box?.getItem('pennypier.drawer') ?? null; } catch { return null; } }
  /** Empties the slots. The count goes on, so that an old window can never outrank what comes next. */
  wipe(): void { for (const k of SLOTS) try { this.box?.removeItem(k); } catch { /* Nothing to be done. */ } }
}
/** A save as text that can be carried to another device. */
export const toText = (s: Save): string => pack(s);

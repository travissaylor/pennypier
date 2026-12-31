import { DT, type Act, type Day, type Ev } from '../sim/day.ts';
import { Game, newWorld, type Evening, type News } from '../sim/game.ts';
import { clamp } from '../sim/rng.ts';
import { Life } from '../render/life.ts';
import { Snap } from '../render/snap.ts';
import { View, type Built } from '../render/view.ts';
import { Sound } from './sound.ts';
import { Store } from './store.ts';
import { h } from '../ui/h.ts';

/** One thing on screen. The bottom one is where the player is, and panels stack on top of it. */
export interface Screen { id: string; el: HTMLElement; /** Takes the right-hand side on a wide screen, and the bottom on a tall one. */ dock?: boolean; hud?: boolean; tick?: (dt: number) => void; tap?: (x: number, y: number) => void; /** Return true to keep the drag from moving the view. */ drag?: (x: number, y: number, dx: number, dy: number, first: boolean) => boolean; hover?: (x: number, y: number) => void; key?: (k: string) => boolean; leave?: () => void; event?: (e: Ev) => void; refresh?: () => void }
type Hud = { el: HTMLElement; update: () => void };

export class App {
  store: Store; sound: Sound; view: View; life: Life; snap: Snap; game: Game; day: Day | null = null; evening: Evening | null = null; first = Date.now(); fresh = true; paused = false; base: Screen | null = null; panels: Screen[] = []; hud: Hud | null = null; private acc = 0; private last = 0; private saveIn = 0; private dayin = 0; hour = 9; private hourTo = 9; private night = 0; stopped = false; side = 372; slow = 0; frames = 0; private ease = 0;
  /** Filled in by main.ts, so that the screens can point at one another without a tangle of imports. */
  screens!: { title: () => Screen; morning: () => Screen; day: () => Screen; evening: () => Screen; news: (n: News[], then?: () => void) => Screen | null; keepsake: () => Screen | null };
  constructor(readonly root: HTMLElement, canvas: HTMLCanvasElement, store: Store) {
    this.store = store; this.sound = new Sound(); this.view = new View(canvas); this.life = new Life(this.view); this.snap = new Snap(this.view); const s = store.load(); this.game = new Game(s?.world ?? newWorld((Math.random() * 2 ** 31) >>> 0)); if (s) { this.fresh = false; this.evening = s.evening; this.first = s.first; } this.view.who = (id) => this.game.regular(id)?.face ?? null; this.apply(); this.listen(canvas); this.size();
    this.life.onThunder = () => this.sound.play('thunder'); this.life.onBurst = () => this.sound.play('firework', 0.6);
  }
  get set(): Store['settings'] { return this.store.settings; }
  /** Puts the settings to work. */
  apply(): void { const s = this.set; this.view.few = s.few; this.life.flashes = !s.calm; this.life.hat = s.hat; document.documentElement.classList.toggle('still', s.calm); this.sound.level(s.music, s.sound); }

  // ---- Moving between screens ----

  /** Leaves everything that is open and goes somewhere new. Nothing outlives the screen it belongs to. */
  go(make: () => Screen): void { this.clear(); const s = make(); this.base = s; this.root.append(s.el); this.fit(); this.hud?.update(); }
  clear(): void { for (const p of [...this.panels].reverse()) { p.leave?.(); p.el.remove(); } this.panels = []; this.base?.leave?.(); this.base?.el.remove(); this.base = null; this.root.querySelectorAll(':scope > :not(.hud)').forEach((e) => e.remove()); }
  push(s: Screen | null): void { if (!s) return; this.panels.push(s); this.root.append(s.el); this.sound.play('paper'); this.fit(); }
  pop(s: Screen | undefined = this.panels.at(-1)): void { if (!s) return; const i = this.panels.indexOf(s); if (i < 0) return; s.leave?.(); s.el.remove(); this.panels.splice(i, 1); this.sound.play('paper', 0.6); this.top?.refresh?.(); this.fit(); this.hud?.update(); }
  get top(): Screen | undefined { return this.panels.at(-1) ?? this.base ?? undefined; }
  title(): void { this.keep(); this.day = null; this.evening = this.game.world.phase === 'evening' ? this.evening : null; this.go(this.screens.title); }
  /** Goes to wherever this game was left. */
  enter(): void {
    const w = this.game.world; this.fresh = false; this.life.clear(); this.view.forget(); if (w.run) { this.day = this.game.resume(); if (this.day) { this.paused = true; this.look(); this.go(this.screens.day); return; } w.run = null; }
    this.day = null; this.look(true); if (w.phase === 'evening' && this.evening) this.go(this.screens.evening); else { if (w.phase === 'evening') { this.game.next(); this.keep(); } this.go(this.screens.morning); } if (w.offer.length) this.push(this.screens.keepsake());
  }
  /** Redraws the world after something has been built, moved or bought. */
  look(jump = false): void { const g = this.game; this.view.sync(g); this.life.sync(g, this.day); const eve = g.world.phase === 'evening' && !this.day; this.hourTo = eve ? (g.has().lamps >= 3 ? 21 : 19.35) : 8.9; if (jump || this.set.calm) this.hour = this.hourTo; }
  changed(): void { this.look(); this.hud?.update(); this.save(); }

  // ---- The day ----

  open(): void { this.day = this.game.open(); this.acc = 0; this.paused = false; this.look(); this.keep(); this.sound.play('open'); this.go(this.screens.day); }
  act(a: Act): boolean { const ok = !!this.day && this.game.act(this.day, a); if (ok) this.drain(); return ok; }
  private drain(): void { const d = this.day; if (!d) return; const e = d.events.splice(0); for (const q of e) { this.life.on(q, d); this.base?.event?.(q); this.hear(q); } }
  private hear(e: Ev): void { const s = this.sound; if (e.t === 'sale') s.play('coin', 0.5); else if (e.t === 'think') { if (e.what === 'lovely' || e.what === 'wow') s.play('happy', 0.4); } else if (['bell', 'catch', 'break', 'mend', 'shoo', 'swept', 'gull', 'won', 'sick', 'dusk', 'boat', 'soldout', 'jug'].includes(e.t)) s.play(e.t); else if (e.t === 'ride' && e.on) s.play('ride', 0.5); }
  close(): void { const d = this.day; if (!d) return; this.evening = this.game.close(d); this.day = null; this.look(); this.keep(); this.sound.play('close'); this.go(this.screens.evening); }
  /** Sleeps until morning. */
  tomorrow(): void { const n = this.game.next(); this.evening = null; this.life.clear(); this.look(); if (!this.set.calm) { this.night = 1; } this.keep(); this.go(this.screens.morning); this.push(this.screens.news(n)); }

  // ---- Keeping it safe ----

  save(): void { this.saveIn = 0.5; }
  keep(): boolean { this.saveIn = 0; if (this.fresh) return true; if (this.game.world.run && this.day) this.game.world.run.t = this.day.t; return this.store.save(this.game.world, this.evening, this.first); }
  replace(g: Game, evening: Evening | null, first: number): void { this.game = g; this.evening = evening; this.first = first; this.day = null; this.fresh = false; this.view.forget(); this.keep(); }

  // ---- The view ----

  size(): void { const w = innerWidth, H = innerHeight, area = w * H; this.side = w >= 1000 ? 420 : Math.min(372, Math.round(w * 0.46)); document.documentElement.style.setProperty('--side', `${this.side}px`); const most = Math.min(devicePixelRatio || 1, this.set.few ? 1.5 : 2.5, Math.sqrt((this.set.few ? 1.2e6 : 2.9e6) / area)); this.view.resize(w, H, Math.max(0.8, most * (1 - this.slow * 0.14))); this.fit(); }
  /** Tells the camera how much of the screen is free, so that nothing hides what it is about. */
  fit(): void {
    const tall = this.view.tall, f = { l: 0, r: 0, t: 0, b: 0 }, safe = getComputedStyle(document.getElementById('safe') ?? document.body), top = parseFloat(safe.paddingTop) || 0; const dock = this.base?.dock || this.panels.some((p) => p.dock); this.root.classList.toggle('has-side', dock && !tall); const hud = (this.top?.hud ?? this.base?.hud ?? true); if (this.hud) this.hud.el.hidden = !hud;
    if (hud) f.t = top + (tall ? 106 : 60); for (const s of [this.base, ...this.panels]) { if (!s) continue; const r = s.el.getBoundingClientRect(); if (s.dock) { if (tall) f.b = Math.max(f.b, r.height); else f.r = Math.max(f.r, r.width); } else if (s.el.classList.contains('bar')) f.b = Math.max(f.b, r.height); } this.view.free = f;
  }
  /** Looks at a place on the pier. z runs out to sea. */
  look2(z: number, zoom = this.view.want.zoom, x = 0): void { this.view.want = { x, z, zoom }; this.bound(); }
  bound(): void { const w = this.view.want, len = this.view.length; w.zoom = clamp(w.zoom, this.view.tall ? 0.55 : 0.42, 3.4); w.z = clamp(w.z, -9, len + 7); const s = Math.max(0, 3.4 + (w.zoom - 1) * 4); w.x = clamp(w.x, -Math.max(s, this.wide), Math.max(s, this.wide)); }
  wide = 0;
  private vx = 0; private vz = 0;
  private listen(c: HTMLCanvasElement): void {
    const at = new Map<number, { x: number; y: number }>(); let moved = 0, t0 = 0, pinch = 0, zoom0 = 1, taken = false, first = true, lastT = 0; const ends = (): void => { at.clear(); };
    c.addEventListener('pointerdown', (e) => { this.sound.wake(); if (e.button > 0) return; try { c.setPointerCapture(e.pointerId); } catch { /* The pointer has already gone. */ } at.set(e.pointerId, { x: e.clientX, y: e.clientY }); this.vx = this.vz = 0; if (at.size === 1) { moved = 0; t0 = performance.now(); taken = false; first = true; } if (at.size === 2) { const [a, b] = [...at.values()]; pinch = Math.hypot(a.x - b.x, a.y - b.y); zoom0 = this.view.want.zoom; moved = 99; } });
    c.addEventListener('pointermove', (e) => {
      const p = at.get(e.pointerId); if (!p) { this.top?.hover?.(e.clientX, e.clientY); return; } const dx = e.clientX - p.x, dy = e.clientY - p.y; if (at.size === 1) { moved += Math.hypot(dx, dy); if (moved < 7) return; const ox = p.x, oy = p.y; p.x = e.clientX; p.y = e.clientY; if (first || taken) { taken = !!this.top?.drag?.(e.clientX, e.clientY, dx, dy, first); first = false; if (taken) return; } if (this.view.ride) return; const a = this.view.under(ox, oy), b = this.view.under(e.clientX, e.clientY), w = this.view.want, mx = a.x - b.x, mz = a.z - b.z, now = performance.now(), k = Math.max(8, now - lastT); lastT = now; if (Math.abs(mx) + Math.abs(mz) > 30) return; w.x += mx; w.z += mz; this.bound(); this.view.focus.x += mx * 0.8; this.view.focus.z -= mz * 0.8; this.vx = this.vx * 0.6 + (mx / k) * 0.4 * 1000; this.vz = this.vz * 0.6 + (mz / k) * 0.4 * 1000; }
      else { p.x = e.clientX; p.y = e.clientY; if (at.size === 2) { const [a, b] = [...at.values()], d = Math.hypot(a.x - b.x, a.y - b.y); if (pinch > 10) { this.view.want.zoom = zoom0 * (d / pinch); this.bound(); } } }
    });
    const up = (e: PointerEvent): void => { const had = at.delete(e.pointerId); if (!had || at.size) return; if (moved < 9 && performance.now() - t0 < 600 && e.type === 'pointerup') this.top?.tap?.(e.clientX, e.clientY); else if (performance.now() - lastT > 70) this.vx = this.vz = 0; }; c.addEventListener('pointerup', up); c.addEventListener('pointercancel', up); addEventListener('blur', ends);
    c.addEventListener('wheel', (e) => { e.preventDefault(); if (this.view.ride) return; const w = this.view.want; if (e.shiftKey) w.z += e.deltaY * 0.02; else w.zoom *= Math.exp(-e.deltaY * 0.0014); this.bound(); }, { passive: false });
  }

  // ---- Every frame ----

  frame(now: number): void {
    const real = Math.min(0.1, (now - this.last) / 1000 || 0.016); this.last = now; if (this.stopped) return; const v = this.view, d = this.day, held = this.paused || this.panels.length > 0, speed = held ? 0 : this.set.speed;
    if (this.vz || this.vx) { v.want.z += this.vz * real; v.want.x += this.vx * real; const k = Math.exp(-real * 4.2); this.vx *= k; this.vz *= k; this.bound(); if (Math.abs(this.vx) + Math.abs(this.vz) < 0.15) this.vx = this.vz = 0; }
    if (d && !d.over && speed) { this.acc += real * speed; while (this.acc >= DT && !d.over) { d.step(); this.acc -= DT; if (d.events.length) this.drain(); } if ((this.dayin += real) > 4) { this.dayin = 0; this.keep(); } }
    if (this.night > 0) { this.night = Math.max(0, this.night - real / 1.5); const t = 1 - this.night; this.hour = t < 0.5 ? 21 + t * 6 : 5 + (t - 0.5) * 2 * 3.9; if (!this.night) this.hour = this.hourTo; } else if (!d) this.hour += (this.hourTo - this.hour) * Math.min(1, real * 1.6); else this.hour = d.hour;
    v.rate = d ? speed : 1; const w = this.game.weather(), sky = !d ? (this.game.world.phase === 'evening' ? w.parts[1] : w.parts[0]) : d.now; v.frame(real, d, d ? Math.min(1, this.acc / DT) : 1, sky === 'storm' && !d ? 'cloud' : sky, this.hour, w.wind); this.base?.tick?.(real); for (const p of this.panels) p.tick?.(real); if (this.snap.busy) this.snap.work(6);
    if (d?.over && !held) this.close(); if (this.saveIn > 0 && (this.saveIn -= real) <= 0) this.keep(); this.sound.tick(this);
    // Trade sharpness for smoothness on a slow device, one step at a time.
    this.frames++; this.ease += real > 0.027 ? 1 : real < 0.02 ? -0.6 : 0; this.ease = clamp(this.ease, -200, 90); if (this.ease >= 90 && this.slow < 4) { this.slow++; this.ease = 0; this.size(); if (this.slow === 4) v.few = true; }
  }
  /** What is under a finger, with buildings first. */
  hit(x: number, y: number): Built | null { return this.view.hit(x, y); }
  veil(el: HTMLElement): HTMLElement { return h('div.veil', null, el); }
}

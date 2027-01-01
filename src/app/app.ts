import { DT, type Act, type Day, type Ev } from '../sim/day.ts';
import { Game, newWorld, type Evening, type News } from '../sim/game.ts';
import { clamp } from '../sim/rng.ts';
import { Life } from '../render/life.ts';
import { Rails } from '../render/track.ts';
import { resign } from '../render/signs.ts';
import { heard, SHADE } from '../render/probe.ts';
import { Snap } from '../render/snap.ts';
import { View, type Built } from '../render/view.ts';
import { Sound } from './sound.ts';
import { Store } from './store.ts';
import { h, type Kid } from '../ui/h.ts';
import { cardsOf, keepsake, newsCards, type Card } from '../ui/news.ts';
import { toast } from '../ui/parts.ts';
import { AWARD } from '../sim/awards.ts';
import type { Cart } from '../ui/morning.ts';

/** One thing on screen. The bottom one is where the player is, and panels stack on top of it. */
const NO_CART = { spent: 0, got: { lemons: 0, sugar: 0, ice: 0, cups: 0 }, day: 0, town: -1 };
export interface Screen { id: string; el: HTMLElement; /** Takes the right-hand side on a wide screen, and the bottom on a tall one. */ dock?: boolean; hud?: boolean; /** The day goes on behind it. */ live?: boolean; tick?: (dt: number) => void; tap?: (x: number, y: number) => void; /** Return true to keep the drag from moving the view. */ drag?: (x: number, y: number, dx: number, dy: number, first: boolean) => boolean; hover?: (x: number, y: number) => void; key?: (k: string) => boolean; leave?: () => void; event?: (e: Ev) => void; refresh?: () => void; /** The player is here again after the page was out of sight. */ back?: () => void }
type Hud = { el: HTMLElement; update: () => void };

export class App {
  /** How the shadows are being looked up on this device. */
  readonly shade = `${SHADE} ${JSON.stringify(heard)}`;
  store: Store; sound: Sound; view: View; life: Life; rails: Rails; snap: Snap; game: Game; day: Day | null = null; evening: Evening | null = null; first = Date.now(); fresh = true; paused = false; base: Screen | null = null; panels: Screen[] = []; hud: Hud | null = null; private acc = 0; private last = 0; private saveIn = 0; private dayin = 0; hour = 9; private hourTo = 9; private night = 0; stopped = false; side = 372; slow = 0; frames = 0; private ease = 0;
  /** Filled in by main.ts, so that the screens can point at one another without a tangle of imports. */
  screens!: { title: () => Screen; morning: () => Screen; day: () => Screen; evening: () => Screen };
  /** Opens the card of one building. */
  openStall!: (id: number) => void; openTrack!: () => void; openBook!: (tab: string) => void; openRide!: () => void;
  cart: Cart = { ...NO_CART, got: { ...NO_CART.got } }; tab: 'mix' | 'stock' | 'stalls' | 'bill' = 'mix'; private newsRef: News[] | null = null; private newsAt = 0; private late = false;
  constructor(readonly root: HTMLElement, canvas: HTMLCanvasElement, store: Store) {
    this.store = store; this.sound = new Sound(); this.view = new View(canvas); this.life = new Life(this.view); this.rails = new Rails(this.view); this.snap = new Snap(this.view); const s = store.load(); this.game = new Game(s?.world ?? newWorld((Math.random() * 2 ** 31) >>> 0)); if (s) { this.fresh = false; this.evening = s.evening; this.first = s.first; } this.view.who = (id) => this.game.regular(id)?.face ?? null; this.apply(); this.listen(canvas); this.size();
    this.life.onThunder = () => this.sound.play('thunder'); this.life.onBurst = () => this.sound.play('firework', 0.6); this.rails.onSplash = (x, y, z) => { this.life.marks.burst(x, y, z, 26, { hex: [0xffffff, 0xd8eef0, 0x9fd3dc], speed: 3.4, up: 3.6, size: 0.17, life: 0.9, fall: 9 }); this.sound.play('splash', 0.6); };
  }
  get set(): Store['settings'] { return this.store.settings; }
  /** Puts the settings to work. */
  apply(): void { const s = this.set; this.view.few = s.few; this.view.calm = s.calm; this.life.flashes = !s.calm; this.life.hat = s.hat; document.documentElement.classList.toggle('still', s.calm); this.sound.level(s.music, s.sound); }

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
    if (this.store.behind) this.follow(); const w = this.game.world; this.fresh = false; this.life.clear(); this.view.forget(); if (w.run) { this.day = this.game.resume(); if (this.day) { this.paused = true; this.look(); this.go(this.screens.day); return; } w.run = null; }
    this.day = null; this.look(true); if (w.phase === 'evening' && this.evening) { this.game.news = this.evening.news; this.newsRef = this.game.news; this.newsAt = this.evening.told ?? 0; this.go(this.screens.evening); } else { if (w.phase === 'evening') { this.game.next(); this.keep(); } this.go(this.screens.morning); } if (w.phase === 'morning') this.offer();
  }
  /** Redraws the world after something has been built, moved or bought. */
  look(jump = false): void { const g = this.game; this.view.sync(g); this.life.sync(g, this.day); resign('coaster', g.pier.trackName.toUpperCase()); if (this.top?.id !== 'track') this.rails.sync(g); const eve = g.world.phase === 'evening' && !this.day; this.hourTo = eve ? (g.has().lamps >= 3 ? 21 : 19.35) : 8.9; if (jump || this.set.calm) this.hour = this.hourTo; }
  changed(): void { this.look(); this.hud?.update(); this.save(); }

  // ---- News ----

  private unseen(): News[] { const n = this.game.news; if (n !== this.newsRef) { this.newsRef = n; this.newsAt = 0; } return n.slice(this.newsAt); }
  /** Cards that nobody has read yet. */
  cards(): Card[] { return cardsOf(this.unseen()); }
  showNews(then?: () => void): void { const c = this.cards(); this.newsAt = this.game.news.length; if (this.evening) this.evening.told = this.newsAt; this.look(); this.hud?.update(); if (c.length) this.push(newsCards(this, c, then)); else if (!this.offer(then)) then?.(); this.save(); }
  /** Puts out the next choice of keepsakes, if there is one and it is not out already. */
  offer(then?: () => void): boolean { if (!this.game.world.offer.length) return false; if (!this.panels.some((p) => p.id === 'keepsake')) this.push(keepsake(this, then)); return true; }
  /** After a move that may have finished something: shows the cards, and a line for each small achievement. */
  announce(then?: () => void): void { const u = this.unseen(); for (const n of u) if (n.k === 'award') { const a = AWARD[n.id]; this.toast([this.snap.pic(a.icon), h('span', null, h('small', null, 'Achievement'), h('br'), h('b', null, a.name))]); this.sound.play('goal', 0.6); } this.showNews(then); }
  toast(text: Kid, act?: { name: string; go: () => void }): void { toast(this, text, act); }

  // ---- The day ----

  open(): void { this.day = this.game.open(); this.acc = 0; this.paused = false; this.look(); this.keep(); this.sound.play('open'); this.go(this.screens.day); }
  act(a: Act): boolean { const ok = !!this.day && this.game.act(this.day, a); if (ok) this.drain(); return ok; }
  private drain(): void { const d = this.day; if (!d) return; const e = d.events.splice(0); for (const q of e) { this.life.on(q, d); this.base?.event?.(q); this.hear(q); } }
  private hear(e: Ev): void { const s = this.sound; if (e.t === 'sale') s.play('coin', 0.5); else if (e.t === 'think') { if (e.what === 'lovely' || e.what === 'wow') s.play('happy', 0.4); } else if (['bell', 'catch', 'break', 'mend', 'shoo', 'swept', 'gull', 'won', 'sick', 'dusk', 'boat', 'soldout', 'jug'].includes(e.t)) s.play(e.t); else if (e.t === 'ride' && e.on) s.play('ride', 0.5); }
  close(): void { const d = this.day; if (!d) return; this.evening = this.game.close(d); this.day = null; this.look(); this.keep(); this.sound.play('close'); this.go(this.screens.evening); }
  /** Sleeps until morning. */
  tomorrow(): void { this.game.next(); this.evening = null; this.life.clear(); this.look(); if (!this.set.calm) { this.night = 1; } this.keep(); this.go(this.screens.morning); this.showNews(); }
  /** Lets the last few people go home at once, and counts the till. */
  finishDay(): void { const d = this.day; if (!d) return; while (!d.over) { d.step(); d.events.length = 0; } this.paused = false; this.close(); }

  // ---- Keeping it safe ----

  save(): void { this.saveIn = 0.5; }
  keep(): boolean {
    this.saveIn = 0; if (this.fresh) return true; if (this.store.behind) { this.late = true; return false; } if (this.game.world.run && this.day) this.game.world.run.t = this.day.t;
    const was = this.store.failed, ok = this.store.save(this.game.world, this.evening, this.first); if (!ok && !was) setTimeout(() => this.toast('This browser is not keeping your game. Save a copy in Settings before you close it.'), 900); return ok;
  }
  /** Takes up the game that another window has carried further, so that neither one goes over the other. */
  private follow(): boolean { const s = this.store.load(); if (!s) return false; this.take(new Game(s.world), s.evening, s.first); return true; }
  /** Changes to another game, one that the player picked, so it counts as the newest. */
  replace(g: Game, evening: Evening | null, first: number): void { this.take(g, evening, first); this.store.lead(); this.late = false; this.keep(); }
  /** Nothing of the last game may stay behind, least of all what was bought in it this morning. */
  private take(g: Game, evening: Evening | null, first: number): void { this.game = g; this.evening = evening; this.first = first; this.day = null; this.fresh = false; this.cart = { ...NO_CART, got: { ...NO_CART.got } }; this.view.forget(); }

  /** The page is going out of sight. The pier waits. */
  away(): void { if (this.day) this.paused = true; if (this.base?.id !== 'title') this.keep(); this.store.keep(); this.sound.rest(); this.stopped = true; }
  /** In sight again. More than one thing may say so, and only the first counts. */
  back(): void { if (!this.stopped) return; this.stopped = false; this.last = 0; this.late ||= this.store.behind; this.sound.wake(); this.base?.refresh?.(); this.base?.back?.(); }
  key(e: KeyboardEvent): void { const t = e.target as HTMLElement; if (e.ctrlKey || e.metaKey || e.altKey || ['INPUT', 'TEXTAREA', 'SELECT'].includes(t.tagName)) return; if ((e.key === 'Enter' || e.key === ' ') && t.tagName === 'BUTTON' && t.matches(':focus-visible')) return; const top = this.top; if (top?.key?.(e.key)) { e.preventDefault(); return; } if (e.key === 'Escape' && this.panels.length) { this.pop(); e.preventDefault(); return; } const w = this.view.want, k = e.key; if (k === 'g' && !this.panels.length && this.base?.id !== 'title') { this.openBook(''); e.preventDefault(); return; } if (k === 'ArrowUp' || k === 'w') w.z += 3; else if (k === 'ArrowDown' || k === 's') w.z -= 3; else if (k === 'ArrowLeft' || k === 'a') w.x -= 1.5; else if (k === 'ArrowRight' || k === 'd') w.x += 1.5; else return; this.bound(); e.preventDefault(); }

  // ---- The view ----

  size(): void { const w = innerWidth, H = innerHeight, area = w * H; this.side = w >= 1000 ? 420 : Math.min(372, Math.round(w * 0.46)); document.documentElement.style.setProperty('--side', `${this.side}px`); const most = Math.min(devicePixelRatio || 1, this.set.few ? 1.5 : 2.5, Math.sqrt((this.set.few ? 1.2e6 : 2.9e6) / area)); this.view.resize(w, H, Math.max(0.8, most * (1 - this.slow * 0.14))); this.fit(); }
  /** Tells the camera how much of the screen is free, so that nothing hides what it is about. */
  fit(): void {
    const tall = this.view.tall, f = { l: 0, r: 0, t: 0, b: 0 }, safe = getComputedStyle(document.getElementById('safe') ?? document.body), top = parseFloat(safe.paddingTop) || 0; const all = [this.base, ...this.panels].filter((q): q is Screen => !!q); let under = false; for (const q of [...all].reverse()) { q.el.hidden = under; if (!q.el.classList.contains('veil')) under = true; } const dock = all.some((q) => q.dock && !q.el.hidden); this.root.classList.toggle('has-side', dock && !tall); const hud = (this.top?.hud ?? this.base?.hud ?? true); if (this.hud) this.hud.el.hidden = !hud;
    if (hud && this.hud) f.t = Math.max(top + 40, this.hud.el.getBoundingClientRect().bottom); for (const s of all) { if (s.el.hidden) continue; const r = s.el.getBoundingClientRect(); if (!tall) { const q = s.el.querySelector('.chalk'); if (q && getComputedStyle(q).position === 'fixed') f.b = Math.max(f.b, innerHeight - q.getBoundingClientRect().top); } if (s.dock) { if (tall) f.b = Math.max(f.b, r.height); else f.r = Math.max(f.r, r.width); } else if (s.el.classList.contains('bar')) f.b = Math.max(f.b, r.height); } this.view.free = f;
  }
  /** Looks at a place on the pier. z runs out to sea. */
  look2(z: number, zoom = this.view.want.zoom, x = 0): void { this.view.want = { x, z, zoom }; this.bound(); }
  bound(): void { const w = this.view.want, len = this.view.length; const q = this.reach; w.zoom = clamp(w.zoom, q?.zoom ?? (this.view.tall ? 0.42 : 0.4), 3.4); w.z = clamp(w.z, -9, len + (q?.z ?? 7)); const s = Math.max(0, 3.4 + (w.zoom - 1) * 4); const far = Math.max(s, q?.x ?? (this.view.far ? 20 : 0)); w.x = clamp(w.x, -far, far); }
  /** Lets the view roam further while the coaster is being laid. */
  reach: { x: number; z: number; zoom: number } | null = null;
  private vx = 0; private vz = 0;
  private listen(c: HTMLCanvasElement): void {
    const at = new Map<number, { x: number; y: number }>(); let moved = 0, t0 = 0, pinch = 0, zoom0 = 1, taken = false, first = true, lastT = 0; const ends = (): void => { at.clear(); };
    c.addEventListener('pointerdown', (e) => { this.sound.wake(); if (e.button > 0) return; /* The first finger down means that no other is, even if the browser never said that it left. */ if (e.isPrimary) at.clear(); try { c.setPointerCapture(e.pointerId); } catch { /* The pointer has already gone. */ } at.set(e.pointerId, { x: e.clientX, y: e.clientY }); this.vx = this.vz = 0; if (at.size === 1) { moved = 0; t0 = performance.now(); taken = false; first = true; } if (at.size === 2) { const [a, b] = [...at.values()]; pinch = Math.hypot(a.x - b.x, a.y - b.y); zoom0 = this.view.want.zoom; moved = 99; } });
    c.addEventListener('pointermove', (e) => {
      const p = at.get(e.pointerId); if (!p) { this.top?.hover?.(e.clientX, e.clientY); return; } const dx = e.clientX - p.x, dy = e.clientY - p.y; if (at.size === 1) { moved += Math.hypot(dx, dy); if (moved < 7) return; const ox = p.x, oy = p.y; p.x = e.clientX; p.y = e.clientY; if (first || taken) { taken = !!this.top?.drag?.(e.clientX, e.clientY, dx, dy, first); first = false; if (taken) return; } if (this.view.ride) return; const a = this.view.under(ox, oy), b = this.view.under(e.clientX, e.clientY), w = this.view.want, mx = a.x - b.x, mz = a.z - b.z, now = performance.now(), k = Math.max(8, now - lastT); lastT = now; if (Math.abs(mx) + Math.abs(mz) > 30) return; w.x += mx; w.z += mz; this.bound(); this.view.focus.x += mx * 0.8; this.view.focus.z -= mz * 0.8; this.vx = this.vx * 0.6 + (mx / k) * 0.4 * 1000; this.vz = this.vz * 0.6 + (mz / k) * 0.4 * 1000; }
      else { p.x = e.clientX; p.y = e.clientY; if (at.size === 2) { const [a, b] = [...at.values()], d = Math.hypot(a.x - b.x, a.y - b.y); if (pinch > 10) { this.view.want.zoom = zoom0 * (d / pinch); this.bound(); } } }
    });
    const up = (e: PointerEvent): void => { const had = at.delete(e.pointerId); if (!had || at.size) return; if (moved < 9 && performance.now() - t0 < 600 && e.type === 'pointerup') this.top?.tap?.(e.clientX, e.clientY); else if (performance.now() - lastT > 70) this.vx = this.vz = 0; }; c.addEventListener('pointerup', up); c.addEventListener('pointercancel', up); addEventListener('blur', ends);
    c.addEventListener('wheel', (e) => { e.preventDefault(); if (this.view.ride) return; const w = this.view.want; if (e.shiftKey) w.z += e.deltaY * 0.02; else w.zoom *= Math.exp(-e.deltaY * 0.0014); this.bound(); }, { passive: false });
  }

  // ---- Every frame ----

  frame(now: number): void {
    const real = Math.min(0.1, (now - this.last) / 1000 || 0.016); this.last = now; if (this.stopped) return; if (this.late) { this.late = false; if (this.follow()) { this.look(true); this.go(this.screens.title); this.toast('You played on in another window. Here is that game.'); } } const v = this.view, d = this.day, held = this.paused || this.panels.some((p) => !p.live), speed = held ? 0 : this.set.speed;
    if (this.vz || this.vx) { v.want.z += this.vz * real; v.want.x += this.vx * real; const k = Math.exp(-real * 4.2); this.vx *= k; this.vz *= k; this.bound(); if (Math.abs(this.vx) + Math.abs(this.vz) < 0.15) this.vx = this.vz = 0; }
    if (d && !d.over && speed) { this.acc += real * speed; while (this.acc >= DT && !d.over) { d.step(); this.acc -= DT; if (d.events.length) this.drain(); } if ((this.dayin += real) > 4) { this.dayin = 0; this.keep(); } }
    if (this.night > 0) { this.night = Math.max(0, this.night - real / 1.5); const t = 1 - this.night; this.hour = t < 0.5 ? 21 + t * 6 : 5 + (t - 0.5) * 2 * 3.9; if (!this.night) this.hour = this.hourTo; } else if (!d) this.hour += (this.hourTo - this.hour) * Math.min(1, real * 1.6); else this.hour = d.hour;
    v.rate = d ? speed : 1; if (d && !v.ride) { const c = d.lives.find((l) => l.d.id === 'coaster'); this.rails.running = !!c && c.run > 0; } const w = this.game.weather(), sky = !d ? (this.game.world.phase === 'evening' ? w.parts[1] : w.parts[0]) : d.now; v.frame(real, d, d ? Math.min(1, this.acc / DT) : 1, sky === 'storm' && !d ? 'cloud' : sky, this.hour, w.wind); this.base?.tick?.(real); for (const p of this.panels) p.tick?.(real); if (this.snap.busy) this.snap.work(d && !this.panels.length ? 0 : 6);
    if (d?.over && !held) this.close(); if (this.saveIn > 0 && (this.saveIn -= real) <= 0) this.keep(); this.sound.tick(this);
    // Trade sharpness for smoothness on a slow device, one step at a time.
    this.frames++; this.ease += real > 0.027 ? 1 : real < 0.02 ? -0.6 : 0; this.ease = clamp(this.ease, -200, 90); if (this.ease >= 90 && this.slow < 4) { this.slow++; this.ease = 0; this.size(); if (this.slow === 4) v.few = true; }
  }
  /** What is under a finger, with buildings first. */
  hit(x: number, y: number): Built | null { return this.view.hit(x, y); }
  veil(el: HTMLElement): HTMLElement { return h('div.veil', null, el); }
}

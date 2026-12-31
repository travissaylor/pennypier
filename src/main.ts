import './ui/style.css';
import { App } from './app/app.ts';
import { Store } from './app/store.ts';
import { h } from './ui/h.ts';
import { hud } from './ui/hud.ts';
import { dayview } from './ui/dayview.ts';
import { evening } from './ui/evening.ts';
import { morning } from './ui/morning.ts';
import { book, type Tab } from './ui/book.ts';
import { settings } from './ui/settings.ts';
import { build, place } from './ui/build.ts';
import { stall } from './ui/stall.ts';
import { rideAlong, track } from './ui/track.ts';
import { title } from './ui/title.ts';

const root = document.getElementById('app')!, canvas = document.getElementById('pier') as HTMLCanvasElement, loading = document.getElementById('loading')!;
const shelf = ((): Storage | null => { try { const k = 'pennypier.probe'; localStorage.setItem(k, '1'); localStorage.removeItem(k); return localStorage; } catch { return null; } })();
async function start(): Promise<void> {
  await Promise.all([document.fonts.load("400 20px 'Pennypier Sign'"), document.fonts.load("700 20px 'Pennypier Sign'")]).catch(() => undefined);
  const app = new App(root, canvas, new Store(shelf)); (window as unknown as { pennypier: App }).pennypier = app;
  const go = { stall: (id: number) => app.push(stall(app, id, { move: (n: number) => { const b = app.game.find(n); if (b) app.push(place(app, b.def, n, () => undefined, go)); }, track: () => go.track(), mix: () => { app.tab = 'mix'; app.top?.refresh?.(); } })), build: () => app.push(build(app, go)), track: () => app.push(track(app)), book: (t: string) => app.push(book(app, t as Tab, go.settings)), settings: () => app.push(settings(app)), news: () => app.showNews() };
  app.openStall = go.stall; app.openTrack = go.track; app.openBook = go.book; app.openRide = () => app.push(rideAlong(app)); app.screens = { title: () => title(app, go), morning: () => morning(app, go), day: () => dayview(app, go), evening: () => evening(app, go) }; app.hud = hud(app, (t) => go.book(t)); root.append(app.hud.el);
  addEventListener('resize', () => app.size()); addEventListener('orientationchange', () => setTimeout(() => app.size(), 120));
  const hide = (): void => app.away(); document.addEventListener('visibilitychange', () => { if (document.hidden) hide(); else app.back(); }); addEventListener('pagehide', hide);
  addEventListener('keydown', (e) => app.key(e)); for (const t of ['gesturestart', 'gesturechange', 'contextmenu', 'dblclick'] as const) document.addEventListener(t, (e) => { if ((e.target as Element).tagName !== 'INPUT' && (e.target as Element).tagName !== 'TEXTAREA') e.preventDefault(); }, { passive: false });
  app.view.sync(app.game); app.go(app.screens.title); const loop = (t: number): void => { app.frame(t); requestAnimationFrame(loop); }; requestAnimationFrame((t) => { app.view.setCamera(0, true); loop(t); requestAnimationFrame(() => { loading.classList.add('gone'); setTimeout(() => loading.remove(), 600); }); });
  try { void navigator.storage?.persist?.(); } catch { /* It was only a wish. */ } if (import.meta.env.PROD && 'serviceWorker' in navigator) navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`).catch(() => undefined);
}
start().catch((e: unknown) => { console.error(e); loading.replaceChildren(h('b', null, 'Pennypier'), h('p', { style: 'font-size:17px;max-width:280px;text-align:center' }, 'This browser could not start the picture. It needs WebGL 2. Try a newer browser, or restart this one.')); });

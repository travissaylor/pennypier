// node tools/play/check.mjs <engine:size> [...] [only=name,name]: opens every screen in each engine and size and looks for buttons that are too
// small, covered or off the screen, and for words that are cut. On each it then hides and shows the page, and reloads it, and makes sure the game still answers.
import { readFileSync } from 'node:fs'; import { launch, OUT } from './lib.mjs';
const args = process.argv.slice(2), part = args.find((a) => a.startsWith('part='))?.slice(5).split('/').map(Number), only = args.find((a) => a.startsWith('only='))?.slice(5).split(','), runs = args.filter((a) => a.includes(':')).map((a) => a.split(':'));
const save = (n) => readFileSync(`dev/saves/${n}.txt`, 'utf8');

/** Runs in the page: what is wrong with the screen as it stands. */
function audit() {
  const bad = [], W = innerWidth, H = innerHeight, name = (e) => (e.getAttribute('aria-label') || e.textContent || e.className || e.tagName).trim().replace(/\s+/g, ' ').slice(0, 34), seen = (e) => { for (let p = e; p; p = p.parentElement) { const s = getComputedStyle(p); if (p.hidden || s.display === 'none' || s.visibility === 'hidden' || s.opacity === '0') return false; } return true; };
  const clip = (e) => { let r = e.getBoundingClientRect(), b = { l: r.left, t: r.top, r: r.right, b: r.bottom }; for (let p = e.parentElement; p; p = p.parentElement) { const s = getComputedStyle(p); if (/auto|scroll|hidden/.test(s.overflowY + s.overflowX)) { const q = p.getBoundingClientRect(); b = { l: Math.max(b.l, q.left), t: Math.max(b.t, q.top), r: Math.min(b.r, q.right), b: Math.min(b.b, q.bottom) }; } } return b; };
  const scrolls = (e) => { for (let p = e.parentElement; p; p = p.parentElement) if (/auto|scroll/.test(getComputedStyle(p).overflowY + getComputedStyle(p).overflowX)) return true; return false; };
  // A card with a veil behind it is meant to cover the rest.
  const veil = [...document.querySelectorAll('#app .veil')].filter(seen).pop(), within = (e) => !veil || veil.contains(e);
  for (const e of document.querySelectorAll('#app button, #app input, #app textarea')) {
    if (!seen(e) || !within(e)) continue; const r = (e.closest('label') ?? e).getBoundingClientRect(); if (!r.width) continue; const c = clip(e), w = c.r - c.l, h = c.b - c.t;
    if (r.width < 43.5 || r.height < 43.5) { const a = getComputedStyle(e, '::after'), grown = a.content !== 'none' && a.position === 'absolute'; if (!grown || r.width + 2 * Math.max(0, -parseFloat(a.left) || 0) < 43.5 || r.height + 2 * Math.max(0, -parseFloat(a.top) || 0) < 43.5) bad.push(`small ${Math.round(r.width)}x${Math.round(r.height)}: ${name(e)}`); }
    if (scrolls(e) && (h < Math.min(24, r.height * 0.6) || w < Math.min(24, r.width * 0.6))) continue;
    if (!scrolls(e) && (r.left < -1 || r.top < -1 || r.right > W + 1 || r.bottom > H + 1)) bad.push(`off the screen: ${name(e)} ${[r.left, r.top, r.right, r.bottom].map(Math.round)}`);
    const x = (c.l + c.r) / 2, y = (c.t + c.b) / 2, at = document.elementFromPoint(x, y); if (!at || !(e.contains(at) || at.contains(e))) { if (!(e.disabled && at) && !e.closest('label')?.contains(at)) bad.push(`covered: ${name(e)} by ${at ? at.tagName + '.' + at.className : 'nothing'}`); }
  }
  const T = [...document.querySelectorAll('#app .toast')].filter(seen); for (const t of T) { const q = t.getBoundingClientRect(); for (const e of document.querySelectorAll('#app button')) { if (t.contains(e) || !seen(e)) continue; const r = clip(e); if (r.r > q.left && r.l < q.right && r.b > q.top && r.t < q.bottom) bad.push(`notice over ${name(e)}`); } }
  for (const e of document.querySelectorAll('#app *')) { if (!e.childNodes.length || ![...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim()) || !seen(e) || e.tagName === 'TEXTAREA') continue; const s = getComputedStyle(e); if (e.scrollWidth > e.clientWidth + 1 && s.overflowX !== 'visible' && e.clientWidth) bad.push(`words cut: ${name(e)}`); const r = e.getBoundingClientRect(); if (!scrolls(e) && r.width && (r.right > W + 2 || r.left < -2)) bad.push(`words off the screen: ${name(e)}`); }
  // Words that run out past the edge of something that hides what does not fit.
  const walk = document.createTreeWalker(document.getElementById('app'), 4), R = document.createRange(); for (let n; (n = walk.nextNode());) { const e = n.parentElement; if (!n.textContent.trim() || !e || !seen(e) || !within(e)) continue; R.selectNodeContents(n); const r = R.getBoundingClientRect(); if (!r.width) continue; for (let p = e; p && p.id !== 'app'; p = p.parentElement) { const s = getComputedStyle(p), q = p.getBoundingClientRect(); if (/auto|scroll/.test(s.overflowX + s.overflowY)) break; if (s.overflowX === 'hidden' && (r.right > q.right + 2 || r.left < q.left - 2)) { bad.push(`words cut: ${n.textContent.trim().slice(0, 30)}`); break; } } }
  if (scrollX || scrollY || visualViewport.scale !== 1) bad.push('the page itself has moved'); if (String(getSelection())) bad.push('text is selected'); return [...new Set(bad)];
}
const A = () => window.pennypier;
/** [name, save, steps to get there] */
const S = [
  ['title', null, async () => {}], ['first', null, async (P) => { await P.say('Play'); }],
  ['mix', 's5', async () => {}], ['stock', 's5', async (P) => { await P.say('Stock'); }], ['stalls', 's5', async (P) => { await P.say('Stalls'); }], ['poster', 's5', async (P) => { await P.say('Poster'); }],
  ['shelf', 's5', async (P) => { await P.say('Build'); }], ['comforts', 's5', async (P) => { await P.say('Build'); await P.say('Comforts'); }], ['rides', 's5', async (P) => { await P.say('Build'); await P.say('Rides'); }],
  ['place', 's5', async (P) => { await P.ev(() => { window.pennypier.game.pier.cash = 9e5; }); await P.say('Build'); await P.say('Comforts'); await P.tap(P.page.locator('.ware:not(.no)').first()); }],
  ...['stand', 'ride', 'stall'].map((k) => [`card-${k}`, 's5', async (P) => { await P.ev((k) => { const a = window.pennypier, b = a.game.pier.buildings, x = k === 'stand' ? b.find((q) => q.def === 'stand') : k === 'ride' ? b.find((q) => ['carousel', 'slide', 'swings', 'wheel', 'tubs', 'ship'].includes(q.def)) : b.find((q) => ['ices', 'sweet', 'souvenir', 'hoopla', 'fry'].includes(q.def)); a.openStall(x.id); }, k); }]),
  ...['Goals', 'People', 'Crew', 'Awards', 'Almanac', 'Coast', 'Till'].map((t) => [`book-${t}`, 's5', async (P) => { await P.tap('.hud .book'); await P.tap(P.page.locator('.ribbon button', { hasText: t })); }]),
  ['settings', 's5', async (P) => { await P.tap('.hud .book'); await P.tap(P.page.locator('.book .head button[aria-label=Settings]')); }],
  ['track', 's5', async (P) => { await P.ev(() => { const a = window.pennypier, g = a.game; g.pier.cash = 9e6; for (const k of ['coaster', 'loop', 'hop', 'splash-piece', 'screw', 'helix']) g.give(k); const x = g.pier.buildings; for (let i = x.length - 1; i > 0 && !g.spots('coaster').length; i--) x.splice(i, 1); const q = g.spots('coaster')[0]; g.build('coaster', q.side, q.bay); g.pier.draft = 'ruurus'; g.news = []; a.changed(); a.openTrack(); }); }],
  ['day', 's5', async (P) => { await P.ev(() => { window.pennypier.game.stockFor(300); }); await P.say('Open the gate'); await P.wait(2500); }, true], ['runner', 's5', async (P) => { await P.ev(() => { window.pennypier.game.stockFor(300); }); await P.say('Open the gate'); await P.tap('.cups'); }, true],
  ['daycard', 's5', async (P) => { await P.ev(() => { window.pennypier.game.stockFor(300); }); await P.say('Open the gate'); await P.wait(1200); await P.ev(() => { const a = window.pennypier; a.openStall(a.game.pier.buildings[2].id); }); }, true],
  ['evening', 's5', async (P) => { await P.ev(() => { window.pennypier.game.stockFor(300); }); await P.say('Open the gate'); await P.wait(300); await P.ev(() => { const a = window.pennypier; while (a.day && a.day.t < a.day.len) { a.day.step(); a.day.events.length = 0; } }); await P.say('Count the till').catch(() => 0); await P.wait(2500); }],
  ['news', 's2', async (P) => { await P.ev(() => { const a = window.pennypier, g = a.game; g.news = []; g.news.push({ k: 'happen', id: 'fireworks', what: 'soon' }, { k: 'parcel', n: 1 }); a.showNews(); }); }], ['keepsake', 's2', async (P) => { await P.ev(() => { const a = window.pennypier; a.game.offerKeepsakes(); a.game.news = []; a.showNews(); }); }],
];
async function run([engine, size]) {
  const tag = `${engine}:${size}`; let n = 0, fails = 0; const P = await launch(engine, size, { dpr: 1 }), say = (s, x) => { fails++; console.log(`${tag} ${s}: ${x}`); };
  const idle = async () => { await P.wait(450); await P.page.waitForFunction(() => !window.pennypier?.snap.busy, null, { timeout: 20000 }).catch(() => 0); };
  const cards = async () => { for (let i = 0; i < 9; i++) { const t = await P.ev(() => window.pennypier.top?.id); if (t !== 'news' && t !== 'keepsake') return; if (t === 'keepsake') await P.tap('.unlock.keep'); await P.tap('.pop .foot .btn'); await P.wait(150); } };
  /** Does the game still answer? Presses whatever is on top, by its own way out, until the base screen is there, then its main button. */
  const alive = async (s, how) => {
    for (let i = 0; i < 8; i++) { const st = await P.ev(() => ({ panels: window.pennypier.panels.length, top: window.pennypier.top?.id })); if (!st.panels) break; if (st.top === 'news' || st.top === 'keepsake') { await cards(); continue; } const out = P.page.locator('#app > :not([hidden]):not(.hud)').last().locator('button', { hasText: /^(Cancel|Close|Back|Done|Save and leave|Leave)/ }).or(P.page.locator('#app > :not([hidden]):not(.hud) button[aria-label^="Close"]')).filter({ visible: true }).first(); await P.tap(out, { timeout: 4000 }); await P.wait(200); const now = await P.ev(() => window.pennypier.panels.length); if (now >= st.panels) { say(s, `${how}: ${st.top} will not close`); return; } }
    const before = await P.ev(() => { const a = window.pennypier; return { id: a.top?.id, t: a.day?.t ?? 0, frames: a.frames }; }); await P.wait(300); const after = await P.ev(() => window.pennypier.frames); if (after === before.frames && engine === 'chromium') say(s, `${how}: the picture has stopped`);
    if (before.id === 'morning') { await P.tap(P.page.locator('.tabs button').nth(1)); if (!(await P.ev(() => window.pennypier.tab === 'stock'))) say(s, `${how}: the tabs are dead`); } else if (before.id === 'day') { const b = P.page.locator('.speeds button').first(); if (await P.ev(() => window.pennypier.paused)) await P.tap(b); await P.wait(700); const t = await P.ev(() => window.pennypier.day?.t); if (!(t > before.t)) say(s, `${how}: the day does not go on (${before.t} to ${t})`); } else if (before.id === 'evening') { await P.say(/news|Good night/); await cards(); } else if (before.id === 'title') await P.say(/Play|Continue/);
  };
  const clock = {}, mark = (k, t) => { clock[k] = (clock[k] ?? 0) + Date.now() - t; };
  const enter = async (s) => { if (s) await P.say('Continue'); await P.wait(250); await cards(); };
  for (const [at, [name, s, go, live]] of S.entries()) {
    if ((only && !only.includes(name)) || (part && at % part[1] !== part[0] - 1)) continue; n++;
    try {
      const fresh = async () => { await P.renew(s && save(s)); await P.open(); };
      let t = Date.now(); await fresh(); mark('load', t); t = Date.now(); if (s) await enter(s); mark('enter', t); t = Date.now(); await go(P); mark('go', t); t = Date.now(); await idle(); mark('idle', t); t = Date.now(); await P.page.screenshot({ path: `${OUT}/c-${engine}-${size}-${name}.jpg`, type: 'jpeg', quality: 80 }); mark('shot', t); for (const b of await P.ev(audit)) say(name, b);
      // Out of sight and back again.
      const hide = (on) => P.ev((on) => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => on }); Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => (on ? 'hidden' : 'visible') }); document.dispatchEvent(new Event('visibilitychange')); }, on);
      await hide(true); await P.wait(200); await hide(false); await P.wait(250); t = Date.now(); await alive(name, 'after hiding'); mark('alive', t);
      // Closed for good with that screen open, and opened again.
      if (s) { if (live || name === 'evening' || name === 'track' || name === 'keepsake') { await fresh(); await enter(s); } await go(P); await P.wait(250); await P.page.reload(); await P.page.waitForFunction(() => !document.getElementById('loading'), null, { timeout: 60000 }); await enter(s); await alive(name, 'after reloading'); }
    } catch (e) { say(name, `broke: ${String(e.message).replace(/\s+/g, ' ').slice(0, 260)}`); await P.page.screenshot({ path: `${OUT}/c-${engine}-${size}-${name}-broke.jpg`, type: 'jpeg', quality: 80 }).catch(() => 0); }
  }
  for (const e of [...new Set(P.errors)].slice(0, 5)) say('console', e); console.log(`${tag}: ${n} screens, ${fails} problems ${process.env.CLOCK ? JSON.stringify(clock) : ''}`); await P.b.close();
}
let i = 0; await Promise.all([0, 1, 2].map(async () => { while (i < runs.length) await run(runs[i++]); })); void A;

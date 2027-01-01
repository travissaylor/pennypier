// node tools/play/pictures.mjs [name...]: takes the README's pictures and the sharing card from the running game. Needs the saves made by saves.ts.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'; import sharp from 'sharp'; import { launch } from './lib.mjs';
mkdirSync('docs', { recursive: true }); const only = process.argv.slice(2);
const quiet = (on) => { document.querySelectorAll('.toast, .mark').forEach((e) => { e.style.visibility = on ? 'hidden' : ''; }); };
/** Opens a kept save past its news, ready for the morning. */
async function at(size, save, dpr = 2, ctx) {
  const P = await launch('chromium', size, { dpr, ctx }); if (save) await P.renew(readFileSync(`dev/saves/${save}.txt`, 'utf8')); await P.open(); await P.say(save ? 'Continue' : 'Play'); await P.wait(300);
  for (let i = 0; i < 9; i++) { const t = await P.ev(() => window.pennypier.top?.id); if (t !== 'news' && t !== 'keepsake') break; if (t === 'keepsake') await P.tap('.unlock.keep'); await P.tap('.pop .foot .btn'); await P.wait(200); } return P;
}
/** Runs the day on to this share of its length, then looks at one place. */
const run = async (P, share, look) => { await P.ev(() => { window.pennypier.game.stockFor(window.pennypier.game.pier.day < 5 ? 60 : 900); window.pennypier.open(); }); await P.ev(([share, look]) => { const a = window.pennypier, d = a.day; while (d.t < d.len * share) { d.step(); d.events.length = 0; } a.look2(...look); }, [share, look]); await P.wait(3800); };
const keep = async (P, name, to = 780) => { await P.ev(quiet, true); const raw = await P.page.screenshot(), img = sharp(raw), m = await img.metadata(); writeFileSync(`docs/${name}.jpg`, await img.resize(Math.min(to, m.width)).jpeg({ quality: 84, mozjpeg: true }).toBuffer()); await P.b.close(); console.log(name, P.errors.length ? P.errors[0] : 'ok'); };
const JOBS = {
  start: async () => { const P = await at('tall', null); await run(P, 0.4, [4, 1, 0]); await keep(P, 'start'); },
  morning: async () => { const P = await at('tall', 's3'); await P.wait(1200); await keep(P, 'morning'); },
  busy: async () => { const P = await at('tall', 's5'); await run(P, 0.45, [13, 0.95, 0]); await keep(P, 'busy'); },
  coaster: async () => { const P = await at('tall', 'late'); await P.ev(() => { window.pennypier.openTrack(); }); await P.wait(1800); await keep(P, 'coaster'); },
  dusk: async () => { const P = await at('wide', 'late', 3); await run(P, 0.86, [20, 0.8, 0]); await keep(P, 'dusk', 1600); },
  card: async () => {
    const P = await at('lap', 'late', 1, { viewport: { width: 1200, height: 630 } }); await run(P, 0.8, [25, 0.62, 2]);
    await P.ev(() => { const a = window.pennypier; document.querySelector('#app').style.visibility = 'hidden'; const s = document.createElement('div'); s.className = 'logo'; s.style.cssText = 'position:fixed;right:64px;bottom:64px;scale:1.3;transform-origin:100% 100%;z-index:9;margin:0;visibility:visible'; s.innerHTML = '<h1>Pennypier</h1><p>One table. A lot of sea.</p>'; const t = document.createElement('div'); t.className = 'title'; t.style.cssText = 'position:fixed;inset:0;pointer-events:none;visibility:visible'; t.append(s); document.body.append(t); a.view.free = { l: 0, r: 0, t: 0, b: 0 }; a.look2(31, 0.5, 1); a.life.marks.geo.instanceCount = 0; a.life.marks.mesh.layers.disableAll(); }); await P.wait(1500);
    const raw = await P.page.screenshot(); writeFileSync('public/card.jpg', await sharp(raw).resize(1200, 630).jpeg({ quality: 82, mozjpeg: true }).toBuffer()); await P.b.close(); console.log('card', P.errors[0] ?? 'ok');
  },
};
for (const k of Object.keys(JOBS)) if (!only.length || only.includes(k)) await JOBS[k]();

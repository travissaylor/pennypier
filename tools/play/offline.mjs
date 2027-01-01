// node tools/play/offline.mjs <built folder> [engine...]: serves the finished site, visits it once, stops the server, and plays on with nothing there.
import { createServer } from 'node:http'; import { readFileSync } from 'node:fs'; import { extname, join } from 'node:path';
const [dir = 'dist', ...engines] = process.argv.slice(2), port = 5216; process.env.PIER = `http://localhost:${port}/pennypier/`; const { launch } = await import('./lib.mjs');
const TYPE = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2', '.png': 'image/png', '.jpg': 'image/jpeg', '.webmanifest': 'application/manifest+json' }; let sent = 0;
const serve = () => new Promise((up) => { const s = createServer((q, r) => { const p = new URL(q.url, 'http://x').pathname.replace('/pennypier/', ''); try { const b = readFileSync(join(dir, p || 'index.html')); sent += b.length; r.writeHead(200, { 'content-type': TYPE[extname(p || 'index.html')] ?? 'application/octet-stream' }); r.end(b); } catch { r.writeHead(404); r.end(); } }); s.listen(port, () => up(s)); });
for (const engine of engines.length ? engines : ['chromium', 'webkit', 'firefox']) {
  sent = 0; const server = await serve(), P = await launch(engine, 'tall', { dpr: 1 }); let bad = 0; const ok = (what, yes) => { if (!yes) { bad++; console.log(`${engine} WRONG: ${what}`); } };
  try {
    await P.open(); await P.ev(() => navigator.serviceWorker.ready.then((r) => new Promise((done) => { const w = r.active; if (w.state === 'activated') done(1); else w.addEventListener('statechange', () => done(1)); }))); await P.wait(800); const first = sent;
    await P.say('Play'); await P.say('Buy stock'); await P.say(/Buy the lot|Buy/); const cash = await P.ev(() => window.pennypier.game.pier.cash); await P.wait(400);
    server.closeAllConnections(); await new Promise((r) => server.close(r));
    await P.open(); ok('it opens with no server', (await P.ev(() => window.pennypier.top?.id)) === 'title'); ok('the day is kept', cash === await P.ev(() => window.pennypier.game.pier.cash));
    await P.say('Continue'); await P.say('Open the gate'); await P.wait(1500); ok('a day runs with no server', await P.ev(() => window.pennypier.day?.t > 0)); ok('the lettering is there', await P.ev(() => document.fonts.ready.then(() => [...document.fonts].some((f) => f.status === 'loaded'))));
    console.log(`${engine}: offline ${bad ? 'has problems' : 'works'}, first visit ${(first / 1e6).toFixed(2)} MB with the offline copy, ${P.errors.filter((e) => !/ERR_|Failed to load|connect/i.test(e)).length} errors`);
  } catch (e) { console.log(`${engine} BROKE: ${String(e.message).replace(/\s+/g, ' ').slice(0, 300)}`); }
  await P.b.close(); server.closeAllConnections?.(); if (server.listening) await new Promise((r) => server.close(r));
}

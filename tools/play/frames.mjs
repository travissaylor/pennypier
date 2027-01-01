// node tools/play/frames.mjs [save] [slowdown]: how long a frame takes in the busiest part of a busy day, with the processor slowed down.
import { readFileSync } from 'node:fs'; import { launch } from './lib.mjs';
const save = process.argv[2] ?? 'late', rate = Number(process.argv[3] ?? 4), sizes = (process.argv[4] ?? 'tall').split(',');
for (const size of sizes) {
  const P = await launch('chromium', size, { dpr: 3 }); await P.renew(readFileSync(`dev/saves/${save}.txt`, 'utf8')); await P.open(); await P.say('Continue'); await P.wait(300);
  for (let i = 0; i < 9; i++) { const t = await P.ev(() => window.pennypier.top?.id); if (t !== 'news' && t !== 'keepsake') break; if (t === 'keepsake') await P.tap('.unlock.keep'); await P.tap('.pop .foot .btn'); await P.wait(150); }
  await P.ev(() => { window.pennypier.game.stockFor(2000); }); await P.say('Open the gate'); const at = await P.ev(() => { const a = window.pennypier; let best = 0, when = 0; const d = a.day; while (d.t < d.len * 0.62) { d.step(); d.events.length = 0; if (d.visitors.length > best) { best = d.visitors.length; when = d.t; } } return { now: d.visitors.length, best, when, stands: a.game.pier.buildings.length }; }); await P.wait(1500);
  const c = await P.ctx.newCDPSession(P.page); await c.send('Emulation.setCPUThrottlingRate', { rate });
  for (const [name, zoom, z] of [['near', 1, 12], ['whole pier', 0.42, 20]]) {
    await P.ev(([zoom, z]) => window.pennypier.look2(z, zoom), [zoom, z]); await P.wait(1200);
    const r = await P.ev(() => new Promise((done) => { const a = window.pennypier, gap = [], work = [], f = a.frame.bind(a); let last = 0; a.frame = (t) => { const s = performance.now(); f(t); work.push(performance.now() - s); if (last) gap.push(t - last); last = t; if (gap.length >= 240) { delete a.frame; gap.sort((x, y) => x - y); work.sort((x, y) => x - y); const q = (l, k) => +l[Math.floor(l.length * k)].toFixed(1); done({ people: a.day?.visitors.length, gap50: q(gap, 0.5), gap95: q(gap, 0.95), worst: q(gap, 0.999), work50: q(work, 0.5), work95: q(work, 0.95), calls: a.view.gl.info.render.calls, tris: a.view.gl.info.render.triangles, slow: a.slow, px: `${a.view.canvas.width}x${a.view.canvas.height}` }); } }; }));
    console.log(size, `${rate}x`, name, JSON.stringify(r));
  }
  console.log(JSON.stringify(at), P.errors.slice(0, 2)); await P.b.close();
}

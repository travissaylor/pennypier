import { mkdirSync } from 'node:fs'; import { fileURLToPath } from 'node:url'; import { chromium, firefox, webkit } from 'playwright';
/** Opens the game the way a phone would and gives back a few hands to play it with. */
export const URL0 = process.env.PIER ?? 'http://localhost:5210/pennypier/', OUT = process.env.OUT ?? fileURLToPath(new URL('../../dev/out/pics', import.meta.url)); mkdirSync(OUT, { recursive: true });
export const SIZES = { tall: [390, 844, 3], wide: [844, 390, 3], lap: [1440, 860, 1], small: [375, 667, 2], big: [430, 932, 3] };
export async function launch(engine = 'chromium', size = 'tall', opt = {}) {
  const [width, height, dpr] = SIZES[size], b = await ({ chromium, firefox, webkit }[engine]).launch(engine === 'chromium' ? { args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] } : {}), touch = size !== 'lap';
  const make = () => b.newContext({ viewport: { width, height }, deviceScaleFactor: opt.dpr ?? Math.min(2, dpr), ...(engine === 'firefox' ? {} : { hasTouch: touch, isMobile: touch }), ...(opt.ctx ?? {}) }), errors = []; let ctx, page;
  const hear = () => { page.on('pageerror', (e) => errors.push(`${e.message}\n${(e.stack ?? '').split('\n').slice(1, 4).join('\n')}`)); page.on('console', (m) => { if (m.type() === 'error' || (/GL_|WebGL/.test(m.text()) && !/^\[?JavaScript Warning/.test(m.text()))) errors.push(m.text().slice(0, 300)); }); };
  ctx = await make(); page = await ctx.newPage(); hear();
  const P = { b, ctx, page, errors, touch,
    /** A phone that has never seen the game, or one that already holds this save. */
    renew: async (save) => { await P.ctx.close(); P.ctx = ctx = await make(); if (save) await ctx.addInitScript((raw) => { if (!localStorage.getItem('seeded')) { localStorage.setItem('seeded', '1'); localStorage.setItem('pennypier.a', raw); } }, save); P.page = page = await ctx.newPage(); hear(); },
    open: async (q = '') => { await page.goto(URL0 + q); await page.waitForFunction(() => !document.getElementById('loading'), null, { timeout: 60000 }); },
    tap: async (sel, o = {}) => { const l = typeof sel === 'string' ? page.locator(sel).first() : sel; if (touch && engine !== 'firefox') await l.tap({ timeout: 6000, ...o }); else await l.click({ timeout: 6000, ...o }); },
    text: (t, scope = '#app') => page.locator(`${scope} button`, { hasText: t }).first(),
    say: async (t) => P.tap(P.text(t)),
    shot: async (name, wait = 700) => { await page.waitForTimeout(wait); await page.waitForFunction(() => !window.pennypier?.snap.busy, null, { timeout: 20000 }).catch(() => undefined); await page.screenshot({ path: `${OUT}/${name}.png` }); },
    ev: (f, a) => page.evaluate(f, a), wait: (n) => page.waitForTimeout(n),
    done: async () => { if (errors.length) { console.log('ERRORS', errors.length); for (const e of [...new Set(errors)].slice(0, 6)) console.log(e); } else console.log('no errors'); await b.close(); } };
  return P;
}

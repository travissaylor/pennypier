// node tools/play/shot.mjs <url or file> <out.jpg> [width] [height] [scale] [wait ms]
import { chromium } from 'playwright'; import { pathToFileURL } from 'node:url';
const [url, out, w = 800, h = 600, s = 1, wait = 400] = process.argv.slice(2), b = await chromium.launch({ args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] }), p = await b.newPage({ viewport: { width: +w, height: +h }, deviceScaleFactor: +s });
p.on('console', (m) => { if (['error', 'warning', 'info'].includes(m.type())) console.log(m.type(), m.text().slice(0, 900)); }); p.on('pageerror', (e) => console.log('PAGE ERROR', e.message.slice(0, 900)));
await p.goto(/^https?:/.test(url) ? url : pathToFileURL(url).href); await p.waitForFunction(() => !window.__busy, null, { timeout: 60000 }); await p.waitForTimeout(+wait); await p.screenshot({ path: out, type: 'jpeg', quality: 88 }); await b.close();

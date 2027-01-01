import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { defineConfig, type Plugin } from 'vite';

/** Fills in the offline list of the service worker once the site is built. */
const offline = (out = 'dist'): Plugin => ({
  name: 'offline', apply: 'build', configResolved(c) { out = c.build.outDir; },
  closeBundle() {
    const skip = /^(sw\.js|card\.jpg)$/, files = (readdirSync(out, { recursive: true, withFileTypes: true })).filter((f) => f.isFile()).map((f) => join(f.parentPath, f.name).replaceAll('\\', '/').slice(join(out, '/').length)).filter((f) => !skip.test(f)).sort();
    const id = createHash('sha256'); for (const f of files) id.update(f).update(readFileSync(join(out, f)));
    writeFileSync(join(out, 'sw.js'), readFileSync('src/sw.js', 'utf8').replace('__VERSION__', id.digest('hex').slice(0, 12)).replace("'__FILES__'", JSON.stringify(files.map((f) => (f === 'index.html' ? './' : f))).slice(1, -1)));
  },
});

/** three.js asks that its notice travels with every copy, and minifying drops it. */
const notice = (): Plugin => ({ name: 'notice', apply: 'build', generateBundle(_, bundle) { const text = readFileSync('node_modules/three/LICENSE', 'utf8').trim(); for (const f of Object.values(bundle)) if (f.type === 'chunk' && f.isEntry) f.code += `\n/*! Includes three.js. ${text} */\n`; } });

export default defineConfig({
  base: '/pennypier/',
  build: { target: 'es2022', chunkSizeWarningLimit: 1300, assetsInlineLimit: 0 },
  plugins: [notice(), offline()],
  test: { include: ['tests/**/*.test.ts'], testTimeout: 120000, maxWorkers: 4 },
} as Parameters<typeof defineConfig>[0]);

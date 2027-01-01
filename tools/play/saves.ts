// npx vite-node tools/play/saves.ts -- <out folder>: plays with the computer player and keeps saves from along the way, for looking at later screens.
import { mkdirSync, writeFileSync } from 'node:fs';
import { pack, VERSION } from '../../src/app/store.ts';
import type { Evening, World } from '../../src/sim/game.ts';
import { play } from '../bots/run.ts';
const out = process.argv.slice(2).filter((a) => a !== '--' && !a.includes('saves.ts'))[0] ?? 'dev/saves'; mkdirSync(out, { recursive: true });
const want: Record<string, (d: number, prizes: number, town: number) => boolean> = { d3: (d) => d >= 3, d8: (d) => d >= 8, s2: (_d, p) => p >= 1, s3: (_d, p) => p >= 2, s4: (_d, p) => p >= 3, s5: (_d, p) => p >= 4, late: (d, p) => p >= 4 && d >= 107, town2: (_d, _p, t) => t >= 1 }, done = new Set<string>();
const keep = (name: string, world: World, evening: Evening | null = null): void => { writeFileSync(`${out}/${name}.txt`, pack({ app: 'pennypier', v: VERSION, n: 5, when: 0, world, evening, first: 0 })); };
const r = play('sensible', 1, { towns: 2, days: 150, onDay: (g) => { for (const [k, f] of Object.entries(want)) if (!done.has(k) && f(g.pier.day, g.pier.prizes, g.pier.town)) { done.add(k); keep(k, structuredClone(g.world)); } } }); console.log(r.days, [...done].join());

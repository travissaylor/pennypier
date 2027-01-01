import { expect, it } from 'vitest';
import { DESIGNED } from '../src/sim/towns.ts';
import { play } from '../tools/bots/run.ts';
import { legal } from './legal.ts';

it('a computer player goes from the first pier through every designed town and into the endless ones', () => {
  const r = play('expert', 2, { towns: DESIGNED + 1, days: 420, onDay: legal }); expect(r.towns.length).toBe(DESIGNED + 1); expect(r.towns.slice(0, DESIGNED).reduce((a, t) => a + t.min, 0) / 60).toBeGreaterThan(7); for (const t of r.towns.slice(1)) expect(t.days, t.name).toBeLessThan(75);
});

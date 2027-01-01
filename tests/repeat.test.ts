import { describe, expect, it } from 'vitest';
import { spell, stages } from '../tools/bots/adapt.ts';

/** From the same morning, one player goes on adapting to the day and the other repeats that morning's plan. */
const behind = (at: number, seeds: number[]): number => { let adapts = 0, repeats = 0; for (const seed of seeds) { const [w] = stages(seed, [at]); adapts += spell(w, 'sensible', seed, 16, true).net; repeats += spell(w, 'repeat', seed, 16, true).net; } return repeats / adapts; };
describe('repeating a plan falls well behind', () => {
  it('early', () => { expect(behind(5, [1, 3, 4])).toBeLessThan(0.6); });
  it('in the middle', () => { expect(behind(50, [1, 3, 4])).toBeLessThan(0.78); });
  it('late', () => { expect(behind(110, [1, 4])).toBeLessThan(0.78); });
});

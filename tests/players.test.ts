import { describe, expect, it } from 'vitest';
import { gaps, play } from '../tools/bots/run.ts';
import { legal } from './legal.ts';

describe('computer players on the first pier', () => {
  it('a sensible one finishes in four to seven hours, and always has something new coming', () => {
    const r = play('sensible', 3, { towns: 1, days: 190, onDay: legal }); expect(r.towns.length).toBe(1); expect(r.towns[0].min / 60).toBeGreaterThan(3.8); expect(r.towns[0].min / 60).toBeLessThan(7); expect(r.stretchDays[0]).toBeLessThan(25); expect(gaps(r).max).toBeLessThan(12.5);
    expect(r.awards.filter((a) => a.min <= 120).length).toBeGreaterThan(14); expect(r.slates).toBe(0);
  });
  it('a careless one is slow and never stuck', () => { const r = play('careless', 1, { towns: 1, days: 150, onDay: legal }), sum = (a: number, b: number): number => r.took.slice(a, b).reduce((x, y) => x + y, 0); expect(r.stretchDays.length).toBeGreaterThan(0); expect(sum(130, 150)).toBeGreaterThan(sum(20, 40) * 1.5); });
});

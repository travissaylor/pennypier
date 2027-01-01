import { describe, expect, it } from 'vitest';
import { DEF } from '../src/sim/catalog.ts';
import { DRAWINGS } from '../src/sim/coaster.ts';
import { DT, type Day } from '../src/sim/day.ts';
import { Game, newWorld, type World } from '../src/sim/game.ts';
import { bestRecipe, buyFor, taste, type Recipe, type Sip } from '../src/sim/lemonade.ts';
import { freshness } from '../src/sim/posters.ts';
import { forecastOf, weatherOn } from '../src/sim/weather.ts';

const MILD: Sip = { temp: 76, wind: 0, fog: false, dark: false, kettle: false }, even = { family: 1, kid: 1, teen: 1, couple: 1, elder: 1, angler: 1, tripper: 1 };
/** A pier that is ready to open, with a few things on it. */
function ready(seed = 3): Game {
  const g = new Game(newWorld(seed)); g.pier.cash = 500000; for (const id of ['planks', 'bench', 'bin', 'ices', 'brolly', 'hoopla', 'upgrades', 'stance', 'shade']) g.give(id); g.extend(); g.pier.recipe = { lemon: 5, sugar: 5, ice: 3, extra: '' }; g.stockFor(80);
  for (const id of ['ices', 'hoopla', 'bench', 'bin']) { const s = g.spots(id)[0]; if (s) g.build(id, s.side, s.bay); } return g;
}
const run = (d: Day, to = Infinity): Day => { while (!d.over && d.t < to) { d.step(); d.events.length = 0; } return d; };
const facts = (d: Day): string => JSON.stringify([d.t, d.report, d.stock, d.visitors.map((v) => [v.id, v.x, v.z, v.mood, v.purse])]);

describe('a day', () => {
  it('comes out the same every time', () => { expect(facts(run(ready().open()))).toBe(facts(run(ready().open()))); });
  it('is different for a different seed', () => { expect(facts(run(ready(3).open()))).not.toBe(facts(run(ready(4).open()))); });
  it('does not depend on how fast it is played or how smooth the screen is', () => {
    // This is how the app turns time into steps: whole steps only, whatever the frame rate and speed.
    const watch = (speed: number, fps: number): string => { const d = ready().open(); let acc = 0; while (!d.over) { acc += speed / fps; while (acc >= DT && !d.over) { d.step(); acc -= DT; } } return facts(d); };
    const slow = watch(1, 60); expect(watch(3, 60)).toBe(slow); expect(watch(1, 17)).toBe(slow); expect(watch(2, 144)).toBe(slow);
  });
  it('picks up exactly where it was left, moves included', () => {
    const g = ready(), d = g.open(); run(d, 150); g.act(d, { k: 'bell' }); run(d, 260); g.act(d, { k: 'price', cents: 60 }); run(d, 330); g.world.run!.t = d.t;
    const again = new Game(JSON.parse(JSON.stringify(g.world)) as World), e = again.resume()!; expect(facts(e)).toBe(facts(d)); run(d); run(e); expect(facts(e)).toBe(facts(d)); expect(JSON.stringify(again.close(e).report)).toBe(JSON.stringify(g.close(d).report));
  });
  it('sells no more than was in stock, and takes only what was paid', () => { const g = ready(), before = g.canPour().cups, d = run(g.open()); expect(d.report.cups).toBeGreaterThan(5); expect(d.report.cups).toBeLessThanOrEqual(before); expect(Math.min(d.stock.lemons, d.stock.sugar, d.stock.ice, d.stock.cups)).toBeGreaterThanOrEqual(0); const by = Object.values(d.report.by).reduce((a, b) => a + b.took, 0); expect(Math.abs(by - d.report.took)).toBeLessThan(1); });
  it('sends everyone home', () => { const d = run(ready().open()); expect(d.visitors.length).toBe(0); expect(d.report.heads).toBeGreaterThan(10); });
});
describe('lemonade', () => {
  it('is best near what people like, and says what is wrong when it is not', () => {
    const good = bestRecipe(even, MILD, []), bad: Recipe = { lemon: 9, sugar: 1, ice: 3, extra: '' }; expect(taste(good, 'family', MILD).q).toBeGreaterThan(0.9); expect(taste(bad, 'family', MILD)).toMatchObject({ flaw: 'sour' }); expect(taste({ ...good, sugar: 9, lemon: 2 }, 'elder', MILD).flaw).toBe('sweet'); expect(taste({ ...good, ice: 0 }, 'couple', { ...MILD, temp: 92 }).flaw).toBe('warm');
  });
  it('wants more ice on a hot day', () => { expect(bestRecipe(even, { ...MILD, temp: 94 }, []).ice).toBeGreaterThan(bestRecipe(even, { ...MILD, temp: 66 }, []).ice); });
  it('costs less by the crate', () => { const b = buyFor('lemons', 160, 1); expect(b.cost).toBe(890); expect(buyFor('lemons', 10, 1).cost / 10).toBeGreaterThan(b.cost / 160); });
  it('lets ice melt overnight and lemons go soft', () => {
    const g = ready(); g.pier.ice = 100; g.pier.lemons = [10]; run(g.open(), 5); g.world.run = null; for (let i = 0; i < 6; i++) g.next(); expect(g.pier.ice).toBe(0); expect(g.pier.lemons.reduce((a, b) => a + b, 0)).toBe(0);
  });
});
describe('building', () => {
  it('gives every cent back for a fresh mistake', () => { const g = ready(), s = g.spots('shade')[0], cash = g.pier.cash, b = g.build('shade', s.side, s.bay)!; expect(g.pier.cash).toBeLessThan(cash); g.sell(b.id); expect(g.pier.cash).toBe(cash); });
  it('gives back part of the price later', () => { const g = ready(), b = g.pier.buildings.find((x) => x.def === 'ices')!; g.close(run(g.open())); const cash = g.pier.cash, back = g.refund(b); g.sell(b.id); expect(back).toBe(Math.round(DEF.ices.cost * 0.6)); expect(g.pier.cash).toBe(cash + back); });
  it('never lets two things share a bay, and refuses what costs too much', () => { const g = ready(), b = g.pier.buildings.find((x) => x.def === 'ices')!; expect(g.build('hoopla', b.side, b.bay)).toBeNull(); expect(g.move(b.id, b.side, -1)).toBe(false); g.pier.cash = 0; const s = g.spots('bench')[0]; expect(s ? g.build('bench', s.side, s.bay) : null).toBeNull(); });
  it('makes no money out of laying a track and taking it up again, even where building is cheap', () => {
    const g = new Game(newWorld(3)); g.world.coast = 1; expect(g.travel(1)).toBe(true); g.world.keepsakes.nails = 3; g.pier.cash = 9e6; g.pier.halves = 10; for (const id of ['coaster', 'drawing:pike']) g.give(id); const t = DRAWINGS[0].track; let cash = g.pier.cash;
    for (let i = 0; i < 3; i++) { const s = g.spots('coaster')[0], b = g.build('coaster', s.side, s.bay)!; expect(g.layTrack(t)).toBe(true); g.sell(b.id); expect(g.pier.cash).toBeLessThan(cash); cash = g.pier.cash; }
    const s = g.spots('coaster')[0]; g.build('coaster', s.side, s.bay); g.layTrack(t); const longer = DRAWINGS.find((d) => d.track.length > t.length)!.track, there = g.trackBill(longer); g.layTrack(longer); expect(there + g.trackBill(t)).toBeGreaterThan(0);
  });
  it('keeps the stand for good', () => { const g = ready(), s = g.pier.buildings.find((b) => b.def === 'stand')!; expect(g.sell(s.id)).toBe(0); expect(g.find(s.id)).toBeTruthy(); });
});
describe('weather and posters', () => {
  it('is forecast well, and not perfectly', () => { const c = { temp: 76, swing: 11, clear: 2.5, cloud: 1.5, rain: 0.62, fog: 0.4, storm: 0.16, wind: 0.75 }; let right = 0; for (let d = 2; d < 302; d++) if (forecastOf(9, d, 1, c).parts[1] === weatherOn(9, d, c).parts[1]) right++; expect(right).toBeGreaterThan(180); expect(right).toBeLessThan(296); });
  it('tires people of the same poster, and lets them forget', () => { expect(freshness('lemon', [])).toBe(1); expect(freshness('lemon', ['lemon'])).toBeLessThan(0.5); expect(freshness('lemon', ['lemon', 'a', 'b', 'c', 'd', 'e'])).toBe(1); });
  it('cannot leave a player stuck: with nothing at all, the shop still helps', () => { const g = new Game(newWorld(5)); g.pier.cash = 0; expect(g.broke).toBe(true); g.borrow(); expect(g.stockFor(30)).toBeGreaterThan(10); expect(g.canPour().cups).toBeGreaterThan(9); });
});

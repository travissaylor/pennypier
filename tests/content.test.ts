import { describe, expect, it } from 'vitest';
import type { App } from '../src/app/app.ts';
import { bar, TUNES } from '../src/audio/tunes.ts';
import { dress, MODELS } from '../src/render/models.ts';
import { PICS } from '../src/render/pics.ts';
import { AWARDS } from '../src/sim/awards.ts';
import { CATALOG, DEF, earns, isRide } from '../src/sim/catalog.ts';
import { PAINTS } from '../src/sim/game.ts';
import { HANDS } from '../src/sim/hands.ts';
import { HAPPENINGS } from '../src/sim/happenings.ts';
import { KEEPSAKES } from '../src/sim/keepsakes.ts';
import { EXTRAS } from '../src/sim/lemonade.ts';
import { PARCELS } from '../src/sim/parcels.ts';
import { POSTERS } from '../src/sim/posters.ts';
import { REGULARS } from '../src/sim/regulars.ts';
import { townAt } from '../src/sim/towns.ts';
import { describe as say } from '../src/ui/words.ts';

const pics: string[] = [], app = { snap: { pic: (n: string) => { pics.push(n); return null; }, building: () => null, person: () => null } } as unknown as App;
const towns = Array.from({ length: 24 }, (_, i) => townAt(i, 77)), gives = new Set<string>();
for (const t of towns) { for (const x of t.gift) gives.add(x); for (const s of t.stretches) for (const g of [...s.rungs, s.prize]) for (const x of g.gives) gives.add(x); }
for (const a of AWARDS) for (const x of a.gives ?? []) gives.add(x); for (const r of REGULARS) for (const c of r.chapters) for (const x of c.gives) gives.add(x); for (const p of PARCELS) gives.add(p.gives);
const QUIET = /^(flag:|wonder:|coast$|coaster-ready$|paint:\d+$)/;

describe('what is in the game', () => {
  it('covers what was asked for', () => {
    const shelf = (s: string) => CATALOG.filter((d) => d.shelf === s).length; expect(CATALOG.filter((d) => earns(d) && !isRide(d)).length).toBeGreaterThanOrEqual(12); expect(CATALOG.filter(isRide).length).toBeGreaterThanOrEqual(9); expect(shelf('ease')).toBeGreaterThanOrEqual(6);
    expect(REGULARS.length).toBeGreaterThanOrEqual(12); expect(AWARDS.length).toBeGreaterThanOrEqual(50); const hidden = AWARDS.filter((a) => a.hidden).length; expect(hidden).toBeGreaterThanOrEqual(8); expect(hidden).toBeLessThanOrEqual(14); expect(townAt(0, 1).stretches.length).toBe(5); expect(HAPPENINGS.length).toBeGreaterThanOrEqual(10);
  });
  it('uses every name once', () => { for (const l of [CATALOG, AWARDS, POSTERS, HANDS, REGULARS, KEEPSAKES, HAPPENINGS, EXTRAS, PAINTS] as { id: string }[][]) expect(new Set(l.map((x) => x.id)).size).toBe(l.length); expect(new Set(AWARDS.map((a) => a.name)).size).toBe(AWARDS.length); });
  it('has words and a picture for everything it gives', () => { for (const id of gives) { if (QUIET.test(id)) continue; const d = say(app, id); expect(d, id).toBeTruthy(); d!.pic(); expect(d!.about.length, id).toBeGreaterThan(5); } for (const n of pics) expect(PICS[n], n).toBeTruthy(); });
  it('can earn everything that can be built, hired, poured or pasted', () => { const all = [...CATALOG.filter((d) => d.id !== 'stand').map((d) => d.id), ...HANDS.map((h) => `hand:${h.id}`), ...EXTRAS.filter((e) => e.id).map((e) => `extra:${e.id}`), ...POSTERS.filter((p) => p.id !== 'plain').map((p) => `poster:${p.id}`), ...PAINTS.slice(4).map((p) => `paint:${p.id}`)]; for (const id of all) expect(gives.has(id), id).toBe(true); });
  it('has a badge for every achievement and a picture for every keepsake', () => { for (const a of AWARDS) expect(PICS[a.icon], a.id).toBeTruthy(); for (const k of KEEPSAKES) expect(PICS[k.icon], k.id).toBeTruthy(); });
  it('can draw everything, at every level and in every color', () => {
    for (const d of CATALOG) for (const level of [1, 2, 3]) for (const p of [PAINTS[0], PAINTS[5]]) { const m = MODELS[d.id]?.(dress(level, d.picks?.[0].id ?? '', p)); expect(m, d.id).toBeTruthy(); const g = m.still.geometry(), pos = g.getAttribute('position').array; expect(pos.length, d.id).toBeGreaterThan(100); for (const n of pos) if (!Number.isFinite(n)) throw new Error(`${d.id} has a broken corner`); }
  });
  it('makes towns that are different and possible', () => {
    const names = new Set(towns.map((t) => t.name)); expect(names.size).toBe(towns.length); for (const t of towns.slice(1)) { expect(t.twists.length).toBeGreaterThan(0); expect(t.stretches.length).toBe(3); for (const s of t.stretches) for (const g of [...s.rungs, s.prize]) { expect(g.n, `${t.name}: ${g.text}`).toBeGreaterThan(0); const own = g.test.match(/^(?:own|sold):(\w+)/); if (own) expect(DEF[own[1]], g.test).toBeTruthy(); } }
    for (let i = 6; i < towns.length; i++) expect(towns[i].twists.map((x) => x.id).join()).not.toBe(towns[i - 1].twists.map((x) => x.id).join());
  });
  it('writes music with bars that add up', () => { expect(TUNES.length).toBeGreaterThanOrEqual(6); for (const t of TUNES) for (const l of [...t.a, ...t.b]) expect(Math.abs(bar(l, t.key).len - t.beats), `${t.id}: ${l}`).toBeLessThan(0.01); });
});

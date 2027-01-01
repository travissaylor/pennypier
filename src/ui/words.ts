import { DEF } from '../sim/catalog.ts';
import { PAINTS, WORKS } from '../sim/game.ts';
import { HAND } from '../sim/hands.ts';
import { EXTRA } from '../sim/lemonade.ts';
import { POSTER } from '../sim/posters.ts';
import type { Weather } from '../sim/weather.ts';
import { SKY_NAME } from '../sim/weather.ts';
import type { App } from '../app/app.ts';

export interface Told { name: string; about: string; kicker: string; pic: () => HTMLCanvasElement }
const PLAIN: Record<string, [string, string, string]> = {
  planks: ['Planks and nails', 'You can now build more pier, a few planks at a time.', 'planks'], upgrades: ['A better class of stall', 'Tap anything that takes money to make it bigger, faster and prettier.', 'hammer'], stance: ['Price boards', 'Set the whole pier to cheap, fair or dear each morning.', 'coins'], posters: ['Paste and paper', 'Put up a new poster each morning to call the kind of people you want.', 'poster'],
  hop: ['Bunny hop', 'A new piece for your coaster. Up, over, and everybody floats.', 'coaster'], 'splash-piece': ['Wave skim', 'A new piece for your coaster. Down to the water and out again.', 'coaster'], loop: ['Loop', 'A new piece for your coaster. All the way round, if you have the speed.', 'coaster'], screw: ['Corkscrew', 'A new piece for your coaster. A slow roll through the air.', 'coaster'], helix: ['Helix', 'A new piece for your coaster. A full circle, falling two levels.', 'coaster'],
  'song:waltz': ['The Reconciliation Waltz', "The Maestro's own tune. The band plays it in the evenings now.", 'trumpet'], 'drawing:pike': ["Roz's drawing", 'Her own design, ready to lay from the drawing board at your coaster.', 'rocket'], 'hat:lemon': ['Lemon hat', 'Wear it behind the counter. Settings has the hat stand.', 'pucker'], 'hat:top': ['Top hat', 'Wear it behind the counter. Settings has the hat stand.', 'gem'], 'hat:gull': ['Gull hat', 'It is not a real gull. Settings has the hat stand.', 'gull'], 'hat:goggles': ['Driving goggles', 'For the front seat. Settings has the hat stand.', 'clockwork'], 'hat:crown': ['Lemon crown', 'You have earned it. Settings has the hat stand.', 'crown'],
};
/** What to say about something new, whatever it is. */
export function describe(app: App, id: string): Told | null {
  const s = app.snap, d = DEF[id], [k, v] = id.split(':'); if (d) return { name: d.name, about: d.about, kicker: 'You can now build', pic: () => s.building(id) }; if (WORKS[id]) return { name: WORKS[id].name, about: WORKS[id].does, kicker: 'You can now buy', pic: () => s.pic(id) };
  if (k === 'extra') { const e = EXTRA[v]; return { name: e.name, about: `Goes in the jug. ${e.hint}`, kicker: 'New in the recipe book', pic: () => s.pic({ mint: 'leaf', berry: 'heart', ginger: 'fire', salt: 'shell', honey: 'jug', lavender: 'flowers', chili: 'bolt', smoke: 'fog', blossom: 'flowers', cucumber: 'leaf', cherry: 'heart', cinnamon: 'fire' }[v] ?? 'leaf') }; } if (k === 'poster') { const p = POSTER[v]; return { name: p.name, about: `${p.line} ${p.when}.`, kicker: 'New poster', pic: () => s.pic('poster') }; }
  if (k === 'hand') { const h = HAND[v]; return { name: h.name, about: `${h.line} ${h.does}.`, kicker: 'Looking for work', pic: () => s.person(h.look, '', h.id) }; } if (k === 'paint') { const p = PAINTS.find((x) => x.id === v); return p ? { name: p.name, about: 'New paint for anything on the pier.', kicker: 'New color', pic: () => s.pic('paint') } : null; }
  const p = PLAIN[id]; return p ? { name: p[0], about: p[1], kicker: 'New', pic: () => s.pic(p[2]) } : null;
}
/** The day's weather in a few words. */
export function skyWords(w: Weather, evening: boolean): string { const p = evening ? w.parts : w.parts.slice(0, 2), n = p.map((s) => SKY_NAME[s].toLowerCase()), cap = (s: string) => s[0].toUpperCase() + s.slice(1); if (n.every((s) => s === n[0])) return `${cap(n[0])} all day`; if (n.length > 2 && n[1] === n[2]) return `${cap(n[0])}, then ${n[1]}`; if (n.length > 2 && n[0] === n[1]) return `${cap(n[0])}, then ${n[2]} in the evening`; return `${cap(n[0])}, then ${n.slice(1).join(', then ')}`; }
export const SURE = { sure: 'Certain', likely: 'Likely', guess: 'A guess' };
export const clock = (h: number): string => { const m = Math.floor((h % 1) * 4) * 15, x = Math.floor(h); return `${((x + 11) % 12) + 1}:${String(m).padStart(2, '0')} ${x < 12 ? 'am' : 'pm'}`; };

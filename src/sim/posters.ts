import type { Kind } from './kinds.ts';
import { isWet, type Weather } from './weather.ts';

/** What the pier looks like to a poster that asks something of it. */
export interface Has { ids: Set<string>; lamps: number; benches: number; thrill: number; gentle: number; indoor: number; /** Things that are nice to look at. */ pretty: number }
export interface Poster {
  id: string; name: string; line: string;
  /** Who it brings, as a multiple of the usual number. */
  brings: Partial<Record<Kind, number>>;
  /** What it needs on the pier, in words and as a test. */
  needs: string; ready: (h: Has) => boolean;
  /** How well it goes in this weather, from 0 to 1.2. */
  suits: (w: Weather) => number; when: string;
  /** Cost as a share of a usual day's takings. */
  cost: number;
}
const dry = (s: string): boolean => s === 'clear' || s === 'cloud';
export const POSTERS: Poster[] = [
  { id: 'plain', name: 'Ordinary day', line: 'The pier is open.', brings: {}, needs: '', ready: () => true, suits: () => 1, when: 'Any day', cost: 0 },
  { id: 'family', name: 'Family day', line: 'Little ones ride for half.', brings: { family: 1.85, kid: 1.9, teen: 0.7, couple: 0.85 }, needs: 'Two gentle amusements', ready: (h) => h.gentle >= 2, suits: (w) => (isWet(w.parts[1]) ? 0.25 : w.temp > 94 ? 0.6 : w.temp < 62 ? 0.6 : 1.1), when: 'Dry and mild', cost: 0.05 },
  { id: 'match', name: 'Angling match', line: 'Heaviest fish takes the cup.', brings: { angler: 4.4, elder: 1.35, kid: 0.9 }, needs: 'Bait and tackle', ready: (h) => h.ids.has('bait'), suits: (w) => (w.parts[0] === 'storm' ? 0.1 : w.parts[0] === 'fog' || w.parts[0] === 'rain' ? 1.3 : w.parts[0] === 'cloud' ? 1.05 : w.temp > 82 ? 0.3 : 0.65), when: 'Gray or foggy mornings', cost: 0.03 },
  { id: 'penny', name: 'Penny day', line: 'Everything on the pier for less.', brings: { family: 1.55, kid: 1.7, teen: 1.6, couple: 1.3, elder: 1.5, angler: 1.2, tripper: 1.2 }, needs: '', ready: () => true, suits: (w) => (isWet(w.parts[1]) ? 0.6 : 1), when: 'Quiet weekdays, or when your good name needs mending', cost: 0 },
  { id: 'lemon', name: 'Lemon fair', line: 'Come and judge the lemonade.', brings: { family: 1.2, elder: 1.3, couple: 1.2, tripper: 1.25, kid: 1.2 }, needs: '', ready: () => true, suits: (w) => (isWet(w.parts[1]) ? 0.45 : w.temp > 80 ? 1.3 : w.temp > 72 ? 1 : 0.55), when: 'Warm days, when the recipe is right', cost: 0.05 },
  { id: 'splash', name: 'Swimming gala', line: 'First to the buoy and back.', brings: { kid: 1.9, teen: 1.9, family: 1.6, elder: 0.8 }, needs: '', ready: () => true, suits: (w) => (w.wind >= 2 || isWet(w.parts[1]) || w.parts[1] === 'fog' ? 0.1 : w.temp >= 84 ? 1.35 : w.temp >= 77 ? 0.7 : 0.15), when: 'Hot, calm days', cost: 0.06 },
  { id: 'cosy', name: 'In out of the weather', line: 'Warm, dry and open.', brings: { elder: 2.1, family: 1.7, couple: 1.6, tripper: 1.6, angler: 1.3, teen: 1.3 }, needs: 'Two places under a roof', ready: (h) => h.indoor >= 2, suits: (w) => (isWet(w.parts[1]) || w.parts[1] === 'fog' || w.wind >= 2 ? 1.35 : w.temp < 62 ? 0.8 : 0.05), when: 'Rain, fog or a cold wind', cost: 0.04 },
  { id: 'band', name: 'Band night', line: 'Dancing until ten.', brings: { couple: 2.1, elder: 1.7, tripper: 1.4, teen: 1.2 }, needs: 'A bandstand and four lamps', ready: (h) => h.ids.has('band') && h.lamps >= 4, suits: (w) => (dry(w.parts[2]) ? (w.wind >= 2 ? 0.5 : 1.2) : 0.1), when: 'Dry, still evenings', cost: 0.07 },
  { id: 'elders', name: 'Old-timers\u2019 tea', line: 'The good cups come out.', brings: { elder: 3.4, angler: 1.4, teen: 0.55, kid: 0.8 }, needs: 'A tea room and three benches', ready: (h) => h.ids.has('tea') && h.benches >= 3, suits: (w) => (w.parts[1] === 'storm' ? 0.2 : w.temp > 88 ? 0.5 : isWet(w.parts[1]) ? 0.8 : 1.1), when: 'Mild days in the week', cost: 0.04 },
  { id: 'thrill', name: 'Daredevil day', line: 'Not for the faint of stomach.', brings: { teen: 2.8, tripper: 1.5, kid: 1.2, elder: 0.45, family: 0.75 }, needs: 'Rides worth screaming on', ready: (h) => h.thrill >= 110, suits: (w) => (w.wind >= 3 || w.parts[1] === 'storm' ? 0.05 : isWet(w.parts[1]) ? 0.4 : 1.1), when: 'Dry days without a gale', cost: 0.07 },
  { id: 'castle', name: 'Sandcastle prize', line: 'Flags provided. Moats encouraged.', brings: { family: 2.1, kid: 2, elder: 1.2, teen: 0.8, angler: 0.8 }, needs: '', ready: () => true, suits: (w) => (isWet(w.parts[0]) || isWet(w.parts[1]) || w.wind >= 2 ? 0.1 : w.temp > 90 ? 0.5 : w.temp >= 70 ? 1.2 : 0.4), when: 'Dry, warm days without wind', cost: 0.05 },
  { id: 'sketch', name: 'Sketching day', line: 'Bring a pencil. The light is free.', brings: { elder: 2.1, couple: 1.9, tripper: 1.5, kid: 0.8, teen: 0.8 }, needs: 'Three pretty things', ready: (h) => h.pretty >= 3, suits: (w) => (isWet(w.parts[1]) || w.wind >= 2 ? 0.15 : w.parts[1] === 'cloud' || w.parts[1] === 'fog' ? 1.35 : w.temp > 84 ? 0.5 : 0.75), when: 'Soft light: cloud or fog, and no wind', cost: 0.05 },
  { id: 'lantern', name: 'Lantern evening', line: 'Bring a light. Leave a wish.', brings: { couple: 2.7, family: 1.6, elder: 1.5, tripper: 1.4 }, needs: 'Six lamps', ready: (h) => h.lamps >= 6, suits: (w) => (w.wind >= 2 || !dry(w.parts[2]) ? 0.1 : w.parts[2] === 'clear' ? 1.3 : 0.9), when: 'Clear evenings without wind', cost: 0.08 },
  { id: 'boat', name: 'Excursion boat', line: 'Two hundred hats on deck.', brings: { tripper: 3.6, couple: 1.2 }, needs: 'A landing stage', ready: (h) => h.ids.has('landing'), suits: (w) => (w.wind >= 2 || w.parts[1] === 'fog' || w.parts[1] === 'storm' ? 0.1 : isWet(w.parts[1]) ? 0.5 : 1.15), when: 'Calm water and a clear view', cost: 0.09 },
];
export const POSTER: Record<string, Poster> = Object.fromEntries(POSTERS.map((p) => [p.id, p]));
/** A poster people saw yesterday pulls less today. It recovers over about five days. */
export function freshness(id: string, log: readonly string[]): number {
  if (id === 'plain') return 1; let f = 1; for (let i = 0; i < Math.min(5, log.length); i++) if (log[log.length - 1 - i] === id) f -= [0.55, 0.34, 0.24, 0.14, 0.07][i];
  return Math.max(0, f);
}

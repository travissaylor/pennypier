import { clamp, mix, Rng } from './rng.ts';

export type Sky = 'clear' | 'cloud' | 'rain' | 'fog' | 'storm';
/** A day has three parts: morning, afternoon and evening. Wind goes from 0, calm, to 3, a gale. */
export interface Weather { parts: [Sky, Sky, Sky]; temp: number; wind: number }
export type Sure = 'sure' | 'likely' | 'guess';
export interface Forecast extends Weather { sure: Sure }

export interface Climate { temp: number; swing: number; clear: number; cloud: number; rain: number; fog: number; storm: number; wind: number }
export const CHANCE: Record<Sure, number> = { sure: 0.96, likely: 0.8, guess: 0.6 };
export const SKY_NAME: Record<Sky, string> = { clear: 'Sunny', cloud: 'Cloudy', rain: 'Rain', fog: 'Fog', storm: 'Storm' };
export const WIND_NAME = ['Calm', 'Breezy', 'Windy', 'Gale'];

const roll = (r: Rng, c: Climate, near?: Sky): Sky => {
  const w = [c.clear, c.cloud, c.rain, c.fog, c.storm], ids: Sky[] = ['clear', 'cloud', 'rain', 'fog', 'storm'];
  if (near) { w[ids.indexOf(near)] += 1.6; if (near === 'storm') w[0] = 0; if (near === 'clear') w[4] *= 0.3; }
  return ids[r.weigh(w)];
};

/** The true weather of one day. Neighbouring days hang together, because each leans on a slow swell in temperature. */
export function weatherOn(seed: number, day: number, c: Climate): Weather {
  const r = new Rng(mix(seed, day, 77));
  // The first days are kind, so nobody learns the game in a storm.
  if (day <= 3) return [{ parts: ['clear', 'clear', 'clear'], temp: 78, wind: 0 }, { parts: ['cloud', 'clear', 'clear'], temp: 73, wind: 1 }, { parts: ['clear', 'clear', 'cloud'], temp: 87, wind: 0 }][day - 1] as Weather;
  const slow = Math.sin((day + (seed % 17)) / 3.1) * 0.6 + Math.sin((day + (seed % 11)) / 7.7) * 0.4;
  const a = roll(r, c), b = r.chance(0.55) ? a : roll(r, c, a), e = r.chance(0.5) ? b : roll(r, c, b);
  const parts: [Sky, Sky, Sky] = [a, b, e], wet = parts.filter((s) => s === 'rain' || s === 'storm' || s === 'fog').length, storm = parts.includes('storm');
  const temp = Math.round(clamp(c.temp + slow * c.swing + r.range(-0.5, 0.5) * c.swing - wet * 3.4 + (a === 'clear' && b === 'clear' ? 3 : 0), 48, 104));
  const fog = parts.includes('fog'), wind = storm ? 3 : clamp(Math.floor(r.next() * (1.7 + c.wind) + (fog ? -0.8 : 0) + (wet && !fog ? 0.4 : 0)), 0, 3);
  return { parts, temp, wind };
}
/** What the board says tomorrow holds. How sure it is says how often it is right. */
export function forecastOf(seed: number, day: number, ahead: number, c: Climate, sharp = 0): Forecast {
  const truth = weatherOn(seed, day, c), r = new Rng(mix(seed, day, 991)), u = r.next(), wobble = r.range(-1, 1);
  const settled = truth.parts[0] === truth.parts[1] && truth.wind < 2;
  let level = ahead === 0 ? (u < (settled ? 0.72 : 0.4) ? 0 : u < 0.9 ? 1 : 2) : ahead === 1 ? (u < 0.25 ? 0 : u < 0.75 ? 1 : 2) : u < 0.35 ? 1 : 2;
  level = Math.max(0, level - sharp); if (day <= 3) level = 0;
  const sure = (['sure', 'likely', 'guess'] as const)[level], right = r.next() < CHANCE[sure], off = right ? 1 : 5;
  const temp = Math.round(truth.temp + wobble * off * (ahead ? 1.6 : 1.1)); if (right) return { ...truth, temp, sure };
  const alt = r.weigh([3, 2, 2]), next: Record<Sky, Sky[]> = { clear: ['cloud', 'rain'], cloud: ['clear', 'rain', 'fog'], rain: ['cloud', 'clear', 'storm'], fog: ['cloud', 'clear'], storm: ['rain', 'cloud'] };
  const parts = [...truth.parts] as [Sky, Sky, Sky]; if (alt !== 2) parts[1] = r.pick(next[parts[1]]); if (alt !== 1) parts[2] = r.pick(next[parts[2]]); if (alt === 2) parts[0] = r.pick(next[parts[0]]);
  return { parts, temp, wind: clamp(truth.wind + (r.chance(0.5) ? 1 : -1), 0, 3), sure };
}
export const isWet = (s: Sky): boolean => s === 'rain' || s === 'storm';
/** How many people the weather brings out, as a share of a fine day. */
export function pull(sky: Sky, temp: number, wind: number): number {
  const s = { clear: 1.08, cloud: 0.94, rain: 0.5, fog: 0.62, storm: 0.24 }[sky];
  const t = temp < 58 ? 0.72 : temp < 66 ? 0.86 : temp > 97 ? 0.86 : temp > 90 ? 1 : 1.04;
  return s * t * [1.02, 1, 0.88, 0.66][wind];
}

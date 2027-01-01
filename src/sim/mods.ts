/** Everything lasting that can bend a day: keepsakes, town twists, happenings and works. Numbers multiply unless they start at 0. */
export interface Mods {
  heads: number; keen: number; worth: number; price: number; speed: number; wages: number; build: number; cog: number; purse: number; stay: number; thirst: number; patience: number; litter: number; loud: number; fish: number; breaks: number; sight: number; lemon: number; nameUp: number; nameDown: number; goods: number; ice: number; lemons: number; sugar: number; storm: number; poster: number;
  mood: number; bells: number; iceKeep: number; lemonDays: number; sharp: number; float: number; sweeper: number; tips: number;
  night: boolean; ferry: boolean; hardy: boolean; whale: boolean; gusty: boolean; oneSide: boolean;
}
export const plainMods = (): Mods => ({
  heads: 1, keen: 1, worth: 1, price: 1, speed: 1, wages: 1, build: 1, cog: 1, purse: 1, stay: 1, thirst: 1, patience: 1, litter: 1, loud: 1, fish: 1, breaks: 1, sight: 1, lemon: 1, nameUp: 1, nameDown: 1, goods: 1, ice: 1, lemons: 1, sugar: 1, storm: 1, poster: 1,
  mood: 0, bells: 0, iceKeep: 0, lemonDays: 0, sharp: 0, float: 0, sweeper: 0, tips: 0, night: false, ferry: false, hardy: false, whale: false, gusty: false, oneSide: false,
});
const PLUS = new Set(['mood', 'bells', 'iceKeep', 'lemonDays', 'sharp', 'float', 'sweeper', 'tips']);
export function bend(m: Mods, by: Partial<Mods>, times = 1): Mods {
  for (const [k, v] of Object.entries(by)) { const key = k as keyof Mods; if (typeof v === 'boolean') (m[key] as boolean) = (m[key] as boolean) || v; else if (PLUS.has(k)) (m[key] as number) += (v as number) * times; else (m[key] as number) *= (v as number) ** times; }
  return m;
}

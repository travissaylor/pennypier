/** The people who stroll out along the pier. */
export const KINDS = ['family', 'kid', 'teen', 'couple', 'elder', 'angler', 'tripper'] as const;
export type Kind = (typeof KINDS)[number];
export type PerKind = Record<Kind, number>;

export interface KindDef {
  name: string; one: string; about: string;
  /** How many walk together. */
  size: number;
  /** What the whole party has to spend, in cents. */
  purse: number;
  speed: number; patience: number;
  /** The lemonade they like: lemons and sugar on the 1 to 9 dials. */
  lemon: number; sugar: number;
  /** How willingly they pay over the odds. */
  free: number;
  /** The thrill they are after on a ride, 0 to 100, and how much queasiness they put up with. */
  thrill: number; stomach: number;
  /** How far out they walk without a reason, in meters. */
  roam: number;
  /** Arrival curve over the day: morning, noon, afternoon, evening. */
  when: [number, number, number, number];
}

export const KIND: Record<Kind, KindDef> = {
  family: { name: 'Families', one: 'A family', about: 'Sweet drinks, gentle rides and somewhere to wash sticky hands.', size: 3, purse: 1900, speed: 2.1, patience: 15, lemon: 4.6, sugar: 6, free: 0.98, thrill: 26, stomach: 38, roam: 12, when: [0.8, 1.3, 1.2, 0.35] },
  kid: { name: 'Children', one: 'A child', about: 'A pocketful of coins and no plan at all. They love sugar and prizes.', size: 1, purse: 420, speed: 2.7, patience: 9, lemon: 3.6, sugar: 7.4, free: 0.8, thrill: 38, stomach: 50, roam: 14, when: [0.7, 1.1, 1.4, 0.2] },
  teen: { name: 'Teenagers', one: 'Two teenagers', about: 'Loud rides, hot food and staying out late. They count their change.', size: 2, purse: 1500, speed: 2.6, patience: 13, lemon: 5.8, sugar: 5.6, free: 0.86, thrill: 74, stomach: 72, roam: 18, when: [0.2, 0.7, 1.3, 1.7] },
  couple: { name: 'Couples', one: 'A couple', about: 'A quiet bench, a pretty view and the lights coming on.', size: 2, purse: 2300, speed: 1.9, patience: 17, lemon: 5.2, sugar: 5, free: 1.18, thrill: 34, stomach: 42, roam: 20, when: [0.35, 0.7, 1.1, 1.9] },
  elder: { name: 'Old-timers', one: 'An old-timer', about: 'Tea, shade, a sit down and a decent band. They remember when it was better.', size: 1, purse: 950, speed: 1.55, patience: 20, lemon: 6.2, sugar: 3.6, free: 1.02, thrill: 14, stomach: 22, roam: 9, when: [1.4, 1.2, 1, 0.5] },
  angler: { name: 'Anglers', one: 'An angler', about: 'Up early and out to the end. They like it quiet, sour and a bit grey.', size: 1, purse: 900, speed: 1.9, patience: 24, lemon: 7.4, sugar: 3, free: 0.95, thrill: 12, stomach: 60, roam: 60, when: [2.1, 1, 0.7, 0.6] },
  tripper: { name: 'Day-trippers', one: 'Two day-trippers', about: 'Here for one day, with a camera and a full purse. They want the lot.', size: 2, purse: 3400, speed: 2.1, patience: 14, lemon: 5, sugar: 5.6, free: 1.34, thrill: 48, stomach: 48, roam: 26, when: [0.5, 1.4, 1.3, 0.7] },
};
export const each = (f: (k: Kind) => number): PerKind => { const o = {} as PerKind; for (const k of KINDS) o[k] = f(k); return o; };

import type { Kind, PerKind } from './kinds.ts';
import { each } from './kinds.ts';
import { isWet, type Sky } from './weather.ts';

/** Meters along the pier taken by one bay, and bays on each side of one stretch. */
export const BAY = 1.8, PER = 8, HALF = 4;
export const usd = (n: number): number => Math.round(n * 100);

/** What a stall can see of the day when it decides how well its setting suits. */
export interface Ctx { temp: number; sky: Sky; wind: number; dark: boolean; biting: Bait; landmarks: number; gulls: boolean }
export type Bait = 'worms' | 'shrimp' | 'squid';
export interface Pick { id: string; name: string; hint: string; fit: (c: Ctx, k: Kind) => number; serve?: number; cog?: number }
export type Shelf = 'food' | 'fun' | 'ride' | 'ease' | 'grand';
export type Need = 'thirst' | 'hunger' | 'fun' | 'rest' | 'loo' | 'keep' | 'fish';

export interface Def {
  id: string; name: string; shelf: Shelf; bays: number; cost: number; about: string;
  /** What it does for the people who use it. */
  need: Need;
  /** How much each kind of visitor wants it. 1 is keen. */
  like: PerKind;
  /** How many more people it brings to the pier each day. */
  draw: number;
  price: number; cog: number; wage: number;
  /** Seconds per customer at a stall, or the length of a ride. */
  serve: number;
  seats?: number; thrill?: number; queasy?: number;
  /** Radii in meters, and how strongly spinning upsets a stomach. */
  smell?: number; noise?: number; beauty?: number; indoor?: boolean; tall?: boolean; landmark?: boolean; calm?: boolean;
  ask?: string; picks?: Pick[];
  /** At most this many on one pier. */
  max?: number;
  /** Needs to stand at the very end of the pier. */
  end?: boolean;
}
const like = (family: number, kid: number, teen: number, couple: number, elder: number, angler: number, tripper: number): PerKind => ({ family, kid, teen, couple, elder, angler, tripper });
const flat = (): number => 1;
const by = (o: Partial<PerKind>, rest = 1): ((c: Ctx, k: Kind) => number) => (_, k) => o[k] ?? rest;

const pace = (gentle: string, lively: string, wild: string): Pick[] => [
  { id: 'gentle', name: 'Gentle', hint: gentle, fit: by({ family: 1.2, kid: 1.05, elder: 1.4, couple: 1.12, teen: 0.55, tripper: 0.95, angler: 1.2 }) },
  { id: 'lively', name: 'Lively', hint: lively, fit: flat },
  { id: 'wild', name: 'Wild', hint: wild, fit: by({ family: 0.62, kid: 1.0, elder: 0.3, couple: 0.8, teen: 1.45, tripper: 1.12, angler: 0.6 }) },
];
export const PACE: Record<string, { thrill: number; queasy: number; time: number }> = { gentle: { thrill: -14, queasy: -14, time: 1.12 }, lively: { thrill: 0, queasy: 0, time: 1 }, wild: { thrill: 16, queasy: 20, time: 0.88 } };

const DEFS: Def[] = [
  // ---- Food and drink ----
  { id: 'stand', name: 'Lemonade stand', shelf: 'food', bays: 2, cost: 0, max: 1, about: 'Where it all began. Your recipe, your price.', need: 'thirst', like: like(1.05, 1.1, 1, 0.95, 0.9, 0.85, 1.05), draw: 9, price: 50, cog: 0, wage: usd(4), serve: 1.05, calm: true },
  { id: 'barrow', name: 'Lemonade barrow', shelf: 'food', bays: 1, cost: usd(110), max: 5, about: 'A second tap for your own lemonade. It pours the same recipe at the same price.', need: 'thirst', like: like(1, 1.05, 0.95, 0.9, 0.9, 0.9, 1), draw: 3, price: 50, cog: 0, wage: usd(5), serve: 1.25, calm: true },
  { id: 'ices', name: 'Ice cream cart', shelf: 'food', bays: 2, cost: usd(85), max: 2, about: 'One tub fits in the ice, so there is one flavor a day.', need: 'hunger', like: like(1.25, 1.4, 0.9, 0.95, 0.75, 0.35, 1.05), draw: 8, price: 90, cog: 0.34, wage: usd(6), serve: 1.5, calm: true,
    ask: 'Which tub goes in the ice today?', picks: [
      { id: 'vanilla', name: 'Vanilla', hint: 'Families and old-timers never tire of it.', fit: (c, k) => heat(c, 74) * (by({ family: 1.25, elder: 1.4, couple: 0.95, teen: 0.75, tripper: 0.9 })(c, k)) },
      { id: 'cherry', name: 'Cherry bomb', hint: 'Loud and pink. Children and teenagers want it.', fit: (c, k) => heat(c, 74) * by({ kid: 1.45, teen: 1.45, family: 1, elder: 0.45, couple: 0.8 })(c, k) },
      { id: 'sorbet', name: 'Lemon sorbet', hint: 'Sharp and freezing, for a proper scorcher.', fit: (c, k) => (c.temp >= 84 ? 1.5 : c.temp >= 78 ? 0.95 : 0.5) * by({ couple: 1.15, tripper: 1.15, angler: 1.3 })(c, k) },
      { id: 'toffee', name: 'Warm toffee', hint: 'Hot sauce over a small scoop. It sells when the wind is cool.', fit: (c, k) => (c.temp < 66 ? 1.55 : c.temp < 72 ? 1.05 : 0.5) * by({ elder: 1.15 })(c, k) },
    ] },
  { id: 'fry', name: 'Fry hut', shelf: 'food', bays: 2, cost: usd(360), max: 2, about: 'Hot fish and chips. The smell walks half a stretch on its own.', need: 'hunger', like: like(1.15, 0.85, 1.35, 0.8, 0.95, 1.05, 1.15), draw: 11, price: 180, cog: 0.4, wage: usd(10), serve: 2.2, smell: 13,
    ask: 'How does the cook work today?', picks: [
      { id: 'order', name: 'Fry to order', hint: 'Crisp and slow. Best when nobody is in a hurry.', fit: (c) => (c.temp < 66 ? 1.3 : 1.12), serve: 1.25 },
      { id: 'batch', name: 'Fry ahead', hint: 'Quick, for a crowd. It goes limp on a cool or windy day.', fit: (c) => (c.temp < 66 || c.wind >= 2 ? 0.68 : 1), serve: 0.62 },
      { id: 'spice', name: 'Pepper dredge', hint: 'Teenagers dare each other. Old-timers do not.', fit: by({ teen: 1.5, tripper: 1.15, angler: 1.1, family: 0.6, elder: 0.45, kid: 0.5 }), serve: 0.95 },
    ] },
  { id: 'sweet', name: 'Taffy kitchen', shelf: 'food', bays: 2, cost: usd(190), max: 1, about: 'It takes a night to set. What you boil today is on the shelf tomorrow.', need: 'hunger', like: like(1.05, 1.4, 1, 0.85, 0.85, 0.45, 1.15), draw: 7, price: 80, cog: 0.28, wage: usd(8), serve: 1.35, smell: 6, calm: true,
    ask: 'What shall we boil tonight, for tomorrow?', picks: [
      { id: 'taffy', name: 'Salt taffy', hint: 'Children and teenagers.', fit: by({ kid: 1.45, teen: 1.4, family: 1.05, elder: 0.4, tripper: 0.8, couple: 0.8 }) },
      { id: 'rock', name: 'Letter rock', hint: 'The town runs right through it. Day-trippers take it home.', fit: by({ tripper: 1.6, family: 1.2, elder: 0.7, teen: 0.75, kid: 0.95 }) },
      { id: 'humbug', name: 'Humbugs', hint: 'Old-timers and anglers, and anyone cold.', fit: (c, k) => (c.temp < 67 ? 1.35 : 0.95) * by({ elder: 1.65, angler: 1.7, teen: 0.5, kid: 0.65, couple: 0.8 })(c, k) },
      { id: 'hearts', name: 'Sugar hearts', hint: 'Couples, of course.', fit: by({ couple: 1.85, tripper: 1.05, family: 0.85, elder: 0.7, teen: 0.9, kid: 0.9 }) },
    ] },
  { id: 'tea', name: 'Tea room', shelf: 'food', bays: 2, cost: usd(640), max: 2, about: 'A hot urn and a proper cup. Folks who sit down stay longer.', need: 'thirst', like: like(0.8, 0.2, 0.35, 1.05, 1.6, 1.15, 0.95), draw: 9, price: 150, cog: 0.24, wage: usd(12), serve: 1.9, indoor: true, calm: true,
    ask: 'How shall we serve?', picks: [
      { id: 'counter', name: 'Counter', hint: 'Cup in hand and off you go. Quick when it is busy.', fit: (c) => cool(c), serve: 0.62 },
      { id: 'tables', name: 'Tables', hint: 'Everyone sits, rests and dries off. Kind on a wet day.', fit: (c) => cool(c) * (isWet(c.sky) || c.sky === 'fog' ? 1.6 : 1.05), serve: 1.15 },
      { id: 'cream', name: 'Cream tea', hint: 'Scones and silver. Couples and day-trippers pay for it on a fine day.', fit: (c, k) => (c.sky === 'clear' || c.sky === 'cloud' ? 1.35 : 0.7) * by({ couple: 1.5, tripper: 1.5, elder: 0.95, family: 0.7, angler: 0.4 })(c, k), serve: 1.35 },
    ] },
  { id: 'oyster', name: 'Oyster bar', shelf: 'food', bays: 2, cost: usd(3400), max: 1, about: 'Bought fresh at dawn. What you do not shuck by dark is lost.', need: 'hunger', like: like(0.35, 0.02, 0.2, 1.45, 0.95, 0.9, 1.5), draw: 12, price: 620, cog: 0, wage: usd(34), serve: 2.2, calm: true,
    ask: 'How many boxes from the boats?', picks: [
      { id: 'few', name: 'Two boxes', hint: '24 plates. Safe on a quiet day.', fit: flat },
      { id: 'some', name: 'Four boxes', hint: '48 plates.', fit: flat },
      { id: 'lots', name: 'Eight boxes', hint: '96 plates. Only for a grand evening.', fit: flat },
    ] },
  // ---- Fun and shopping ----
  { id: 'brolly', name: 'Hats and brollies', shelf: 'fun', bays: 2, cost: usd(32), max: 1, about: 'Dressed for the weather, people stay out longer.', need: 'keep', like: like(1, 0.7, 0.75, 1, 1.15, 0.8, 1.2), draw: 3, price: 190, cog: 0.42, wage: usd(5), serve: 1.5, calm: true,
    ask: 'What goes on the front rack?', picks: [
      { id: 'sun', name: 'Sun hats', hint: 'For a bright, hot day.', fit: (c) => (c.dark ? 0.15 : c.sky === 'clear' ? (c.temp >= 82 ? 1.7 : c.temp >= 72 ? 1.05 : 0.5) : 0.2) },
      { id: 'rain', name: 'Umbrellas', hint: 'Nobody wants one until everybody does.', fit: (c) => (isWet(c.sky) ? 2.5 : c.sky === 'fog' ? 0.6 : 0.12) },
      { id: 'wool', name: 'Scarves', hint: 'For wind, fog and cool evenings.', fit: (c) => (c.wind >= 2 || c.temp < 64 ? 1.6 : c.sky === 'fog' ? 1.35 : c.dark ? 0.7 : 0.22) },
    ] },
  { id: 'bait', name: 'Bait and tackle', shelf: 'fun', bays: 2, cost: usd(130), max: 1, about: 'The right bait means a good catch, and a good catch goes to the fry hut.', need: 'fish', like: like(0.12, 0.3, 0.1, 0.05, 0.5, 2.2, 0.25), draw: 6, price: 120, cog: 0.25, wage: usd(6), serve: 1.3, calm: true,
    ask: 'What are they biting on?', picks: (['worms', 'shrimp', 'squid'] as const).map((id) => ({ id, name: { worms: 'Lugworms', shrimp: 'Shrimp', squid: 'Squid strips' }[id], hint: { worms: 'Clear, calm water.', shrimp: 'Fog, or a gray sky.', squid: 'Wind and chop.' }[id], fit: (c: Ctx) => (c.biting === id ? 1.45 : 0.72) })) },
  { id: 'hoopla', name: 'Hoopla', shelf: 'fun', bays: 2, cost: usd(220), max: 1, about: 'Three rings a go. Winners carry their prizes past everyone else.', need: 'fun', like: like(1.05, 1.4, 1.15, 0.85, 0.35, 0.25, 0.95), draw: 8, price: 75, cog: 0.2, wage: usd(8), serve: 1.9, noise: 5,
    ask: 'How snug are the rings?', picks: [
      { id: 'easy', name: 'Easy', hint: 'Small prizes, lots of winners. Children and families love it.', fit: by({ kid: 1.35, family: 1.35, teen: 0.65, couple: 0.95, tripper: 0.85 }), cog: 0.42 },
      { id: 'fair', name: 'Fair', hint: 'A bit of everything.', fit: flat },
      { id: 'hard', name: 'Hard', hint: 'One enormous bear. Teenagers and couples empty their pockets.', fit: by({ teen: 1.55, couple: 1.4, tripper: 1.3, kid: 0.42, family: 0.55 }), cog: 0.12 },
    ] },
  { id: 'souvenir', name: 'Keepsake shop', shelf: 'fun', bays: 2, cost: usd(820), max: 1, about: 'Something to remember you by. The more sights you have, the better it sells.', need: 'keep', like: like(0.95, 0.95, 0.6, 0.9, 0.8, 0.35, 1.7), draw: 6, price: 320, cog: 0.36, wage: usd(14), serve: 1.7, indoor: true, calm: true,
    ask: 'What is in the window?', picks: [
      { id: 'cards', name: 'Postcards', hint: 'Every sight on your pier sells a few more.', fit: (c, k) => (0.72 + 0.16 * Math.min(5, c.landmarks)) * by({ tripper: 1.25, elder: 1.25 })(c, k) },
      { id: 'toys', name: 'Tin boats', hint: 'For anyone under four feet tall, and whoever pays for them.', fit: by({ kid: 1.7, family: 1.55, teen: 0.55, couple: 0.5, elder: 0.7, tripper: 0.85 }) },
      { id: 'knits', name: 'Fisher knits', hint: 'Sold by the first cold breeze.', fit: (c) => (c.temp < 64 || c.wind >= 2 ? 1.75 : c.dark || c.sky === 'fog' ? 1.25 : 0.4) },
      { id: 'glass', name: 'Sea glass', hint: 'Couples and day-trippers with time to choose.', fit: by({ couple: 1.8, tripper: 1.25, elder: 1, family: 0.6, kid: 0.55, teen: 0.7 }) },
    ] },
  { id: 'fortune', name: 'Fortune teller', shelf: 'fun', bays: 2, cost: usd(1000), max: 1, about: 'Madame Zuzanne sees whatever you ask her to see, and people go and look for it.', need: 'fun', like: like(0.5, 0.4, 1, 1.45, 0.75, 0.2, 1.3), draw: 7, price: 240, cog: 0.05, wage: usd(18), serve: 2.4, indoor: true, calm: true,
    ask: 'Where does the crystal ball send them?', picks: [
      { id: 'quiet', name: 'The quietest stall', hint: 'She fills whatever is empty.', fit: flat },
      { id: 'far', name: 'The far end', hint: '"A journey over water."', fit: flat },
      { id: 'love', name: 'True love', hint: 'Couples pay double and walk on air. Nobody goes anywhere special.', fit: by({ couple: 1.8, teen: 1.15 }) },
    ] },
  { id: 'arcade', name: 'Penny arcade', shelf: 'fun', bays: 3, cost: usd(1700), max: 1, about: 'Brass, bells and blinking lights, all under one roof.', need: 'fun', like: like(0.95, 1.5, 1.55, 0.6, 0.35, 0.35, 0.95), draw: 15, price: 130, cog: 0.1, wage: usd(24), serve: 0.75, indoor: true, noise: 7,
    ask: 'How kind are the machines?', picks: [
      { id: 'loose', name: 'Generous', hint: 'They win, they tell their friends, and your good name grows.', fit: by({ kid: 1.3, family: 1.25, elder: 1.3 }, 1.12), cog: 0.42 },
      { id: 'even', name: 'Even', hint: 'You win some, they win some.', fit: flat },
      { id: 'tight', name: 'Tight', hint: 'Fine when it pours and nobody can leave. Mean when the sun is out.', fit: (c) => (isWet(c.sky) || c.sky === 'fog' ? 1.15 : 0.72), cog: 0.02 },
    ] },
  { id: 'photo', name: 'Photo board', shelf: 'fun', bays: 2, cost: usd(1350), max: 1, about: 'Put your face through the hole. A pretty spot makes a pretty picture.', need: 'keep', like: like(1.2, 1, 1.1, 1.3, 0.5, 0.15, 1.5), draw: 7, price: 280, cog: 0.18, wage: usd(18), serve: 2, calm: true,
    ask: 'Which board is up?', picks: [
      { id: 'mermaid', name: 'Mermaid', hint: 'Families and children, by daylight.', fit: (c, k) => (c.dark ? 0.6 : 1) * by({ family: 1.45, kid: 1.35, teen: 0.75, couple: 0.8 })(c, k) },
      { id: 'strong', name: 'Strongman', hint: 'Teenagers find it very funny.', fit: (c, k) => (c.dark ? 0.75 : 1) * by({ teen: 1.6, tripper: 1.1, family: 0.95, couple: 0.65 })(c, k) },
      { id: 'moon', name: 'Paper moon', hint: 'Made for couples and evenings. It looks odd at noon.', fit: (c, k) => (c.dark ? 1.65 : 0.62) * by({ couple: 1.45, elder: 1.3, tripper: 1.05 })(c, k) },
    ] },
  { id: 'kite', name: 'Kite maker', shelf: 'fun', bays: 2, cost: usd(520), max: 1, about: 'The one stall that prays for wind.', need: 'fun', like: like(1.15, 1.5, 0.8, 0.85, 0.55, 0.4, 1.1), draw: 8, price: 230, cog: 0.32, wage: usd(11), serve: 1.7, calm: true,
    ask: 'Which kites are flying?', picks: [
      { id: 'dart', name: 'Darts', hint: 'They fly in the smallest breeze.', fit: (c) => [0.5, 1.4, 1, 0.3][c.wind] },
      { id: 'box', name: 'Box kites', hint: 'They need a real wind.', fit: (c) => [0.15, 0.7, 1.75, 1.3][c.wind] },
      { id: 'streamer', name: 'Paper streamers', hint: 'For a still day, and small hands.', fit: (c, k) => [1.05, 0.8, 0.35, 0.1][c.wind] * by({ kid: 1.4, family: 1.2 })(c, k) },
    ] },
  { id: 'lantern', name: 'Lantern maker', shelf: 'fun', bays: 2, cost: usd(780), max: 1, about: 'Paper lights to set afloat. Worth staying after dark for.', need: 'keep', like: like(1.1, 1, 0.8, 1.75, 1, 0.3, 1.45), draw: 8, price: 260, cog: 0.26, wage: usd(13), serve: 1.7, calm: true, beauty: 7,
    ask: 'What are we folding?', picks: [
      { id: 'boats', name: 'Boats', hint: 'They float on calm water after dark.', fit: (c) => (c.dark ? [1.9, 1.35, 0.6, 0.2][c.wind] : 0.45) },
      { id: 'hand', name: 'Hand lanterns', hint: 'To carry home through the fog.', fit: (c) => (c.sky === 'fog' ? 1.7 : c.dark ? 1.05 : 0.4) },
      { id: 'fans', name: 'Paper fans', hint: 'The same paper, for a hot afternoon.', fit: (c) => (c.dark ? 0.5 : c.temp >= 82 ? 1.55 : 0.55) },
    ] },
  // ---- Rides ----
  { id: 'carousel', name: 'Carousel', shelf: 'ride', bays: 4, cost: usd(420), max: 1, about: 'Twelve painted sea beasts and an organ. Everyone remembers their first.', need: 'fun', like: like(1.5, 1.5, 0.4, 0.95, 0.85, 0.15, 1.05), draw: 17, price: 60, cog: 0.06, wage: usd(9), serve: 7, seats: 12, thrill: 16, queasy: 9, noise: 6, landmark: true, beauty: 8,
    ask: 'How fast does she turn?', picks: pace('Old-timers and small children can hold on.', 'Her natural speed.', 'The beasts gallop. Teenagers approve.') },
  { id: 'slide', name: 'Helter-skelter', shelf: 'ride', bays: 2, cost: usd(760), max: 1, about: 'Up the stairs, down the outside, on a mat. The line never stops moving.', need: 'fun', like: like(1.25, 1.5, 0.95, 0.55, 0.15, 0.08, 0.95), draw: 13, price: 75, cog: 0.05, wage: usd(11), serve: 1.35, seats: 1, thrill: 34, queasy: 12, landmark: true, noise: 5,
    ask: 'How slick is the slide?', picks: pace('Dry boards. Small children like it.', 'A light polish.', 'Waxed. Hold on to your hat.') },
  { id: 'planes', name: 'Gull flyers', shelf: 'ride', bays: 3, cost: usd(1500), max: 1, about: 'Eight wooden gulls on long arms. A lever makes them swoop.', need: 'fun', like: like(1.45, 1.5, 0.7, 0.8, 0.25, 0.08, 1.05), draw: 16, price: 105, cog: 0.06, wage: usd(17), serve: 6.5, seats: 12, thrill: 30, queasy: 22, noise: 6, beauty: 5,
    ask: 'How low do they swoop?', picks: pace('A smooth glide.', 'Up and down.', 'They skim the waves.') },
  { id: 'swings', name: 'Wave swinger', shelf: 'ride', bays: 3, cost: usd(1250), max: 1, about: 'Chairs on chains, right out over the water.', need: 'fun', like: like(0.95, 1.15, 1.35, 1.05, 0.2, 0.1, 1.15), draw: 18, price: 110, cog: 0.06, wage: usd(16), serve: 6, seats: 12, thrill: 46, queasy: 34, noise: 6, tall: true, beauty: 5,
    ask: 'How wide do they swing?', picks: pace('Toes over the rail.', 'Well out over the sea.', 'Nearly sideways.') },
  { id: 'wheel', name: 'Big wheel', shelf: 'ride', bays: 4, cost: usd(2900), max: 1, about: 'You can see it from the next town. At night, couples ask for two turns.', need: 'fun', like: like(1.15, 1, 0.75, 1.7, 0.95, 0.25, 1.6), draw: 36, price: 190, cog: 0.06, wage: usd(28), serve: 9, seats: 20, thrill: 24, queasy: 9, landmark: true, tall: true, beauty: 12,
    ask: 'How many turns for a ticket?', picks: [
      { id: 'gentle', name: 'One slow turn', hint: 'Stop at the top. Couples will thank you.', fit: (c, k) => by({ couple: c.dark ? 1.6 : 1.3, elder: 1.4, teen: 0.55, kid: 0.8 })(c, k) },
      { id: 'lively', name: 'Three turns', hint: 'Good value and a steady line.', fit: flat },
      { id: 'wild', name: 'Keep it moving', hint: 'Quick rides for a long line.', fit: by({ couple: 0.68, elder: 0.7, teen: 1.1, kid: 1.15 }) },
    ] },
  { id: 'tubs', name: 'Whirling tubs', shelf: 'ride', bays: 3, cost: usd(1950), max: 1, about: 'Round and round and round. Best kept away from the fry hut.', need: 'fun', like: like(1, 1.25, 1.5, 0.75, 0.08, 0.08, 1.05), draw: 19, price: 125, cog: 0.06, wage: usd(20), serve: 5.2, seats: 14, thrill: 48, queasy: 56, noise: 7,
    ask: 'How hard do they spin?', picks: pace('Hardly dizzy at all.', 'Dizzy.', 'They will need the rail.') },
  { id: 'boats', name: 'Bumper boats', shelf: 'ride', bays: 4, cost: usd(2500), max: 1, about: 'Round boats, a ring of rope and no rules. Rough water shuts them.', need: 'fun', like: like(1.35, 1.35, 1.4, 0.75, 0.1, 0.15, 1.1), draw: 21, price: 150, cog: 0.08, wage: usd(25), serve: 7, seats: 12, thrill: 40, queasy: 20, noise: 7,
    ask: 'What are the rules?', picks: pace('Steer around each other.', 'Bump politely.', 'Full steam.') },
  { id: 'ship', name: 'Swinging lugger', shelf: 'ride', bays: 3, cost: usd(3000), max: 1, about: 'A fishing boat on a very large hinge.', need: 'fun', like: like(0.65, 0.95, 1.7, 0.75, 0.05, 0.12, 1.3), draw: 25, price: 175, cog: 0.07, wage: usd(29), serve: 6, seats: 18, thrill: 64, queasy: 44, noise: 11, tall: true, landmark: true,
    ask: 'How high does she swing?', picks: pace('A harbor swell.', 'A proper sea.', 'A storm in the strait.') },
  { id: 'cave', name: "Smugglers' cave", shelf: 'ride', bays: 4, cost: usd(3900), max: 1, about: 'A little train, a lot of dark, and something at the end. Dry in any weather.', need: 'fun', like: like(1.05, 1.1, 1.4, 1.2, 0.35, 0.15, 1.3), draw: 26, price: 210, cog: 0.07, wage: usd(34), serve: 5.5, seats: 10, thrill: 52, queasy: 12, noise: 5, indoor: true, landmark: true,
    ask: 'How frightening is it?', picks: pace('Treasure and singing crabs.', 'Cobwebs and a cold hand.', 'Bring someone to hold.') },
  { id: 'tower', name: 'Plumb drop', shelf: 'ride', bays: 3, cost: usd(6500), max: 1, about: 'Slowly up. Then not slowly.', need: 'fun', like: like(0.4, 0.75, 1.9, 0.6, 0.02, 0.05, 1.45), draw: 38, price: 280, cog: 0.06, wage: usd(48), serve: 5, seats: 12, thrill: 84, queasy: 36, noise: 14, tall: true, landmark: true,
    ask: 'How long do they hang there?', picks: pace('Straight down, with a soft stop.', 'Three breaths.', 'Until somebody begs.') },
  { id: 'coaster', name: 'Your coaster', shelf: 'ride', bays: 4, cost: usd(5200), max: 1, about: 'Every piece of it is yours, laid out over the water.', need: 'fun', like: like(0.7, 0.9, 1.9, 0.9, 0.12, 0.12, 1.7), draw: 30, price: 300, cog: 0.08, wage: usd(60), serve: 6, seats: 12, thrill: 60, queasy: 30, noise: 12, tall: true, landmark: true, beauty: 6 },
  // ---- Comforts ----
  { id: 'bench', name: 'Bench', shelf: 'ease', bays: 1, cost: usd(8), about: 'Rested people walk farther. Couples want it quiet.', need: 'rest', like: like(0.8, 0.2, 0.4, 1.4, 1.7, 0.7, 0.8), draw: 0.8, price: 0, cog: 0, wage: 0, serve: 5, seats: 2, calm: true },
  { id: 'bin', name: 'Bin', shelf: 'ease', bays: 1, cost: usd(6), about: 'Catches litter for eight meters each way, as long as it is nearer than the sea.', need: 'keep', like: each(() => 0), draw: 0.2, price: 0, cog: 0, wage: 0, serve: 1 },
  { id: 'flowers', name: 'Flower tub', shelf: 'ease', bays: 1, cost: usd(12), about: 'A pretty spot. People smile at it, and stop near it.', need: 'keep', like: each(() => 0), draw: 0.8, price: 0, cog: 0, wage: 0, serve: 1, beauty: 6 },
  { id: 'shade', name: 'Shade sail', shelf: 'ease', bays: 1, cost: usd(16), about: 'Keeps the sun off, and a little rain too.', need: 'rest', like: like(0.9, 0.3, 0.3, 0.6, 1.1, 0.4, 0.8), draw: 0.8, price: 0, cog: 0, wage: 0, serve: 4, seats: 3 },
  { id: 'loo', name: 'Washroom', shelf: 'ease', bays: 2, cost: usd(75), max: 3, about: 'Everyone who drinks your lemonade will ask where it is.', need: 'loo', like: each(() => 1), draw: 2, price: 0, cog: 0, wage: usd(4), serve: 2.4, seats: 3 },
  { id: 'lamp', name: 'Pier lamp', shelf: 'ease', bays: 1, cost: usd(22), about: 'Light for seven meters each way. People stay out where it is lit.', need: 'keep', like: each(() => 0), draw: 0.5, price: 0, cog: 0, wage: 0, serve: 1, beauty: 4 },
  { id: 'screen', name: 'Windbreak', shelf: 'ease', bays: 1, cost: usd(28), about: 'Painted glass. Behind it, a windy day feels like a mild one.', need: 'keep', like: each(() => 0), draw: 0.4, price: 0, cog: 0, wage: 0, serve: 1 },
  { id: 'pinwheels', name: 'Pinwheel garden', shelf: 'ease', bays: 1, cost: usd(34), max: 4, about: 'They go round, and nobody can look at them and stay cross. Children slow right down.', need: 'keep', like: each(() => 0), draw: 2, price: 0, cog: 0, wage: 0, serve: 1, beauty: 7 },
  { id: 'well', name: 'Wishing well', shelf: 'ease', bays: 1, cost: usd(120), max: 1, about: 'A dime a wish. It costs nothing to run, and people walk on feeling lucky.', need: 'fun', like: like(1, 1.5, 0.5, 1.4, 0.8, 0.4, 1.3), draw: 4, price: 10, cog: 0, wage: 0, serve: 0.8, seats: 1, beauty: 4 },
  { id: 'anchor', name: 'Old anchor', shelf: 'ease', bays: 1, cost: usd(55), max: 2, about: 'Up from the bay with a hundred years of barnacles on it. Anglers pat it, and it seems to work.', need: 'keep', like: each(() => 0), draw: 3, price: 0, cog: 0, wage: 0, serve: 1, beauty: 5 },
  { id: 'faceboard', name: 'Face board', shelf: 'ease', bays: 1, cost: usd(180), max: 2, about: 'Put your head through and be a strongman, or a mermaid. The line laughs as much as the people in it.', need: 'fun', like: like(1.4, 1.4, 1.1, 1.2, 0.5, 0.3, 1.6), draw: 5, price: 15, cog: 0, wage: 0, serve: 1.6, seats: 1, beauty: 3 },
  { id: 'clock', name: 'Town clock', shelf: 'ease', bays: 1, cost: usd(300), max: 1, about: 'People who can see the time stop worrying about it, and stay longer.', need: 'keep', like: each(() => 0), draw: 6, price: 0, cog: 0, wage: 0, serve: 1, beauty: 5, landmark: true },
  { id: 'fountain', name: 'Fountain', shelf: 'ease', bays: 2, cost: usd(620), max: 1, about: 'Cool air for five meters each way, and somewhere to meet.', need: 'keep', like: each(() => 0), draw: 9, price: 0, cog: 0, wage: 0, serve: 1, beauty: 9, landmark: true },
  { id: 'mermaid', name: 'Stone mermaid', shelf: 'ease', bays: 1, cost: usd(950), max: 1, about: 'Everybody wants a picture with her. She has never once blinked.', need: 'keep', like: each(() => 0), draw: 12, price: 0, cog: 0, wage: 0, serve: 1, beauty: 8, landmark: true },
  { id: 'scope', name: 'Telescope', shelf: 'ease', bays: 1, cost: usd(70), max: 3, about: 'A dime for two minutes of horizon. A reason to walk to the end.', need: 'fun', like: like(1, 1.2, 0.5, 1.1, 1, 0.5, 1.4), draw: 3, price: 20, cog: 0, wage: 0, serve: 2.6, seats: 1, landmark: true },
  // ---- Grand things ----
  { id: 'band', name: 'Bandstand', shelf: 'grand', bays: 3, cost: usd(600), max: 1, about: 'Music on the water. People stop, listen and stay for the evening.', need: 'rest', like: like(0.95, 0.5, 0.7, 1.45, 1.65, 0.45, 1.15), draw: 14, price: 0, cog: 0, wage: usd(16), serve: 8, seats: 26, noise: 6, beauty: 9, landmark: true,
    ask: 'Who is playing?', picks: [
      { id: 'brass', name: 'Brass band', hint: 'Families and old-timers tap their feet by day.', fit: (c, k) => (c.dark ? 0.8 : 1.2) * by({ elder: 1.45, family: 1.35, angler: 1.1, teen: 0.4, couple: 0.8 })(c, k) },
      { id: 'strings', name: 'String quartet', hint: 'Couples, after dark.', fit: (c, k) => (c.dark ? 1.35 : 0.8) * by({ couple: 1.7, elder: 1.25, tripper: 1.05, teen: 0.35, kid: 0.35 })(c, k) },
      { id: 'jazz', name: 'Hot jazz', hint: 'Teenagers and day-trippers dance. Old-timers leave.', fit: by({ teen: 2.1, tripper: 1.6, couple: 1.15, elder: 0.4, family: 0.85 }) },
    ] },
  { id: 'landing', name: 'Landing stage', shelf: 'grand', bays: 2, cost: usd(2100), max: 1, about: 'Boats bring day-trippers straight to it, so the far end stops being far.', need: 'keep', like: each(() => 0), draw: 24, price: 0, cog: 0, wage: usd(20), serve: 1, landmark: true },
];
/** How much a hot day helps something cold. */
function heat(c: Ctx, at: number): number { return Math.max(0.42, Math.min(1.45, 1 + (c.temp - at) / 34)) * (isWet(c.sky) ? 0.62 : 1); }
/** And how much a cool one helps something hot. */
function cool(c: Ctx): number { return Math.max(0.62, Math.min(1.6, 1.08 - (c.temp - 70) / 38)) * (isWet(c.sky) || c.sky === 'fog' ? 1.2 : 1); }

export const DEF: Record<string, Def> = Object.fromEntries(DEFS.map((d) => [d.id, d]));
export const CATALOG = DEFS;
export const OYSTERS: Record<string, number> = { few: 24, some: 48, lots: 96 };
export const isRide = (d: Def): boolean => d.shelf === 'ride';
/** Things that take money. */
export const earns = (d: Def): boolean => d.price > 0 && d.id !== 'scope';
export const SHELVES: [Shelf, string][] = [['food', 'Food'], ['fun', 'Stalls'], ['ride', 'Rides'], ['ease', 'Comforts'], ['grand', 'Grand']];

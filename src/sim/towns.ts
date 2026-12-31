import { usd } from './catalog.ts';
import type { PerKind } from './kinds.ts';
import { each } from './kinds.ts';
import type { Mods } from './mods.ts';
import { mix as seedOf, Rng } from './rng.ts';
import type { Climate } from './weather.ts';

/** Something to reach on a pier, and what reaching it brings. */
export interface Goal { id: string; text: string; short: string; test: string; n: number; money?: boolean; gives: string[]; cash?: number }
export interface Stretch { name: string; cost: number; rungs: Goal[]; prize: Goal }
export interface Twist { id: string; name: string; line: string; tip: string; mods?: Partial<Mods>; climate?: Partial<Climate>; mix?: Partial<PerKind>; week?: number[] }
export interface Town { at: number; name: string; pier: string; line: string; base: number; cash: number; mix: PerKind; climate: Climate; twists: Twist[]; stretches: Stretch[]; gift: string[]; look: Look; top: number; rocks: [number, number][] }
/** How a town looks: which backdrop stands behind the beach, and how the sea and sand are tinted. */
export interface Look { sand: number; sea: number; deep: number; back: 'row' | 'cliff' | 'dunes' | 'light' | 'quay' | 'palms'; trim: number; seed: number }

const g = (id: string, short: string, text: string, test: string, n: number, gives: string[] = [], cash = 0): Goal => ({ id, text, short, test, n, gives, cash, money: test.startsWith('take') });
const flat = (family: number, kid: number, teen: number, couple: number, elder: number, angler: number, tripper: number): PerKind => ({ family, kid, teen, couple, elder, angler, tripper });

export const TWISTS: Record<string, Twist> = Object.fromEntries(([
  { id: 'gusty', name: 'Windy corner', line: 'The wind hardly ever drops here. Tall rides shut in a gale.', tip: 'Windbreaks keep a tall ride open and people comfortable. Kites and scarves sell.', climate: { wind: 1.9, temp: 69 } },
  { id: 'fogbound', name: 'Thick fog', line: 'Most days you cannot see the end of the pier from the beach, so nobody knows it is there.', tip: 'People only find what is close. Good smells, short gaps and lamps lead them out.', climate: { fog: 2.6, clear: 0.9, temp: 65 }, mix: { angler: 1.6, elder: 1.2 } },
  { id: 'scorch', name: 'Hot rock', line: 'The beach is black sand. Ice costs double, and everyone is thirsty.', tip: 'Shade, cold drinks and dear lemonade. Watch how much ice each cup takes.', climate: { temp: 90, clear: 3.6, rain: 0.2, fog: 0.05 }, mods: { ice: 2.1, thirst: 1.4 } },
  { id: 'ferry', name: 'Ferry town', line: 'There is no road. Everyone arrives by boat, at the far end.', tip: 'Think of the pier backwards. The best spots are out at sea.', mods: { ferry: true }, mix: { tripper: 1.5 } },
  { id: 'late', name: 'Night owls', line: 'The mill lets out at sundown. Hardly a soul comes before dark.', tip: 'Lamps first. Choose things people want after dark.', mods: { night: true }, mix: { teen: 1.4, couple: 1.4, kid: 0.6 } },
  { id: 'ration', name: 'Sugar ration', line: 'Sugar costs three times as much.', tip: 'Pour it tart, for people who like it that way, or charge for the sweet stuff.', mods: { sugar: 3 }, mix: { elder: 1.3, angler: 1.3 } },
  { id: 'hush', name: 'Hush law', line: 'The town voted for quiet. Noise upsets people twice as much.', tip: 'Keep loud rides together, far from benches and tea.', mods: { loud: 2.4 }, mix: { elder: 1.7, couple: 1.3, teen: 0.6 } },
  { id: 'narrow', name: 'Half a pier', line: 'The harbor boats need the left side clear. Only the right side can be built on.', tip: 'Every bay counts. Upgrade before you add.', mods: { oneSide: true, worth: 1.14 } },
  { id: 'payday', name: 'Payday town', line: 'Fridays and Saturdays are enormous. The rest of the week is asleep.', tip: 'Stock up and save your best poster for payday. Keep wages low until then.', week: [0.6, 0.6, 0.6, 0.65, 2.1, 2.2, 0.8] },
  { id: 'rivals', name: 'Pier next door', line: 'There is another pier across the bay, and it is cheap.', tip: 'People compare. Win on taste and good name, or on price.', mods: { worth: 0.86, nameUp: 1.35, heads: 1.12 } },
  { id: 'hasty', name: 'No patience', line: 'The train home leaves early. Nobody here will stand in a line.', tip: 'Quick service. A second stall beats a bigger one.', mods: { patience: 0.55, heads: 1.12 } },
  { id: 'lemonless', name: 'Bad lemon year', line: 'Lemons cost nearly three times as much.', tip: 'Weaker, colder and dearer, with something in it to be proud of.', mods: { lemons: 2.7, lemon: 1.18 } },
  { id: 'stormy', name: 'Storm coast', line: 'Storms come through every week, and planks go with them.', tip: 'Roofs earn when nothing else does. Keep some money back for planks.', climate: { storm: 1.3, rain: 1.6, wind: 1.1, temp: 68 } },
  { id: 'thrifty', name: 'Tight purses', line: 'Plenty of people, not much money.', tip: 'Fair prices, quick stalls and a lot of them.', mods: { purse: 0.62, worth: 0.9, heads: 1.42 }, mix: { tripper: 0.5, kid: 1.4 } },
  { id: 'grand', name: 'Grand hotels', line: 'Few people, all of them rich, and none easy to please.', tip: 'Fine things at a dear price. Litter and lines cost you more than usual.', mods: { purse: 1.9, worth: 1.24, heads: 0.62, patience: 0.8 }, mix: { tripper: 1.7, couple: 1.5, kid: 0.4, teen: 0.5 } },
  { id: 'gulls', name: 'Gull colony', line: 'The birds own this beach. Wrappers go everywhere.', tip: 'Bins, and then more bins.', mods: { litter: 2, fish: 1.4 } },
] as Twist[]).map((t) => [t.id, t]));

const MILD: Climate = { temp: 76, swing: 11, clear: 2.5, cloud: 1.5, rain: 0.62, fog: 0.4, storm: 0.16, wind: 0.75 };
/** The first pier. Each stretch opens new things and ends in something worth a brass band. */
const FIRST: Stretch[] = [
  { name: 'The Foot', cost: usd(14), rungs: [
    g('a1', '10 cups', 'Sell 10 cups of lemonade', 'cups', 10, ['planks', 'bench'], usd(4)),
    g('a2', 'New planks', 'Lay the next planks', 'halves', 2, ['brolly'], usd(5)),
    g('a3', '24 cups in a day', 'Sell 24 cups in one day', 'cupsDay', 24, ['bin', 'icebox'], usd(6)),
    g('a4', '$26 in a day', 'Take $26 in one day', 'takeDay', 2600, ['ices', 'stance'], usd(10)),
    g('a5', '40 guests', 'Bring 40 guests in one day', 'guestsDay', 40, ['shade', 'hand:nell'], usd(12)),
    g('a6', 'Good name 44', 'Earn a good name of 44', 'name', 44, ['flowers', 'upgrades'], usd(15)),
  ], prize: g('a', '$85 in a day', 'Take $85 in one day', 'takeDay', 8500, ['posters', 'poster:family', 'poster:match', 'poster:penny', 'poster:lemon']) },
  { name: 'Candy Row', cost: usd(170), rungs: [
    g('b1', 'Candy Row', 'Build the first half of Candy Row', 'halves', 3, ['bait'], usd(30)),
    g('b2', '70 guests', 'Bring 70 guests in one day', 'guestsDay', 70, ['sweet', 'kettle'], usd(35)),
    g('b3', '3 posters', 'Try three different posters', 'posters', 3, ['hoopla', 'poster:splash'], usd(40)),
    g('b4', '$150 in a day', 'Take $150 in one day', 'takeDay', 15000, ['loo', 'hand:tobias'], usd(50)),
    g('b5', 'Good name 50', 'Earn a good name of 50', 'name', 50, ['carousel', 'barometer'], usd(80)),
    g('b6', '40 rides', 'Give 40 rides in one day', 'ridesDay', 40, ['fry', 'barrow'], usd(80)),
  ], prize: g('b', '$340 in a day', 'Take $340 in one day', 'takeDay', 34000, ['lamp']) },
  { name: 'The Promenade', cost: usd(950), rungs: [
    g('c1', 'The Promenade', 'Build the first half of the Promenade', 'halves', 5, ['slide'], usd(120)),
    g('c2', '4 lamps', 'Light four lamps and stay open for the evening', 'own:lamp', 4, ['band', 'poster:band'], usd(150)),
    g('c3', '30 couples', 'Bring 30 people in couples in one day', 'kind:couple', 30, ['tea', 'poster:elders'], usd(160)),
    g('c4', '$560 in a day', 'Take $560 in one day', 'takeDay', 56000, ['swings', 'screen', 'hand:odette'], usd(200)),
    g('c5', 'Good name 57', 'Earn a good name of 57', 'name', 57, ['souvenir', 'press', 'poster:cosy'], usd(240)),
    g('c6', '200 rides', 'Give 200 rides in one day', 'ridesDay', 200, ['scope'], usd(260)),
  ], prize: g('c', '$950 in a day', 'Take $950 in one day', 'takeDay', 95000, ['wheel']) },
  { name: 'The Loud End', cost: usd(3400), rungs: [
    g('d1', 'The Loud End', 'Build the first half of the Loud End', 'halves', 7, ['tubs', 'poster:lantern'], usd(300)),
    g('d2', 'Big wheel', 'Raise the big wheel', 'own:wheel', 1, ['fortune', 'hand:barnaby'], usd(400)),
    g('d3', '$1,350 in a day', 'Take $1,350 in one day', 'takeDay', 135000, ['ship', 'poster:thrill'], usd(400)),
    g('d4', 'Good name 62', 'Earn a good name of 62', 'name', 62, ['landing', 'poster:boat'], usd(500)),
    g('d5', '90 day-trippers', 'Bring 90 day-trippers in one day', 'kind:tripper', 90, ['arcade', 'tram'], usd(600)),
    g('d6', '600 rides', 'Give 600 rides in one day', 'ridesDay', 600, ['cave', 'photo', 'hand:saffron'], usd(700)),
  ], prize: g('d', '$2,300 in a day', 'Take $2,300 in one day', 'takeDay', 230000, ['coaster']) },
  { name: 'The Pier Head', cost: usd(9000), rungs: [
    g('e1', 'The Pier Head', 'Build the first half of the Pier Head', 'halves', 9, ['planes', 'coaster-ready'], usd(900)),
    g('e2', 'Open a coaster', 'Open your first coaster', 'thrill', 20, ['hop', 'oyster', 'hand:cornelius'], usd(1000)),
    g('e3', 'Thrill of 55', 'Reach a thrill of 55 on your coaster', 'thrill', 55, ['loop', 'splash-piece'], usd(1200)),
    g('e4', '$3,600 in a day', 'Take $3,600 in one day', 'takeDay', 360000, ['tower', 'boats'], usd(1500)),
    g('e5', 'Good name 70', 'Earn a good name of 70', 'name', 70, ['hand:wilhelmina'], usd(1500)),
    g('e6', 'Thrill of 72', 'Reach a thrill of 72 on your coaster', 'thrill', 72, ['screw', 'illumination'], usd(2000)),
  ], prize: g('e', 'Grand Illumination', 'Light all one thousand bulbs', 'work:illumination', 1, ['coast']) },
];

const quick = (i: number, name: string, cost: number, goals: Goal[], prize: Goal): Stretch => ({ name, cost, rungs: goals.map((x, j) => ({ ...x, id: `${i}${j}` })), prize: { ...prize, id: `${i}p` } });
/** The four towns that follow, each made by hand. */
const HAND: Omit<Town, 'at'>[] = [
  { name: 'Windle Head', pier: 'Windle Pier', line: 'A white town on a green cliff, leaning slightly to one side.', base: 1, cash: usd(320), mix: flat(1.1, 1.15, 0.9, 0.9, 1.1, 1, 0.9), climate: { ...MILD, ...TWISTS.gusty.climate }, twists: [TWISTS.gusty], gift: ['kite'], look: { sand: 0xe2cfa2, sea: 0x57b3a6, deep: 0x1d5f74, back: 'cliff', trim: 0x3f7f77, seed: 11 }, top: 8, rocks: [[6, 2]],
    stretches: [
      quick(1, 'First planks', 0, [g('', 'Kite maker', 'Open the kite maker', 'own:kite', 1, [], usd(60)), g('', '$220 in a day', 'Take $220 in one day', 'takeDay', 22000, [], usd(120)), g('', '2 windbreaks', 'Put up two windbreaks', 'own:screen', 2, [], usd(120))], g('', '$420 in a day', 'Take $420 in one day', 'takeDay', 42000)),
      quick(2, 'The Lee Side', usd(1300), [g('', 'The Lee Side', 'Build on', 'halves', 3, [], usd(200)), g('', '120 kites', 'Sell 120 kites', 'sold:kite', 120, [], usd(300)), g('', 'Good name 60', 'Earn a good name of 60', 'name', 60, [], usd(400))], g('', '$1,400 in a day', 'Take $1,400 in one day', 'takeDay', 140000)),
      quick(3, 'The Weather End', usd(5200), [g('', 'The Weather End', 'Build on', 'halves', 5, [], usd(600)), g('', '260 in a gale', 'Bring 260 guests on a windy day', 'windy', 260, [], usd(900)), g('', 'A tall ride', 'Keep two tall rides behind windbreaks', 'sheltered', 2, [], usd(900))], g('', '$2,900 in a day', 'Take $2,900 in one day', 'takeDay', 290000)),
    ] },
  { name: 'Foghorn Point', pier: 'The Long Lantern', line: 'You hear it before you see it. Some days you never see it.', base: 1, cash: usd(320), mix: flat(0.9, 0.85, 0.9, 1.25, 1.2, 1.7, 0.85), climate: { ...MILD, ...TWISTS.fogbound.climate }, twists: [TWISTS.fogbound], gift: ['lantern', 'extra:smoke'], look: { sand: 0xc9bfa9, sea: 0x6fa3a3, deep: 0x2a4f63, back: 'light', trim: 0xb6423c, seed: 23 }, top: 10, rocks: [[5, -3], [7, 3]],
    stretches: [
      quick(1, 'First planks', 0, [g('', 'Lantern maker', 'Open the lantern maker', 'own:lantern', 1, [], usd(80)), g('', '4 lamps', 'Light four lamps', 'own:lamp', 4, [], usd(120)), g('', '80 in the fog', 'Bring 80 guests on a foggy day', 'foggy', 80, [], usd(140))], g('', '$450 in a day', 'Take $450 in one day', 'takeDay', 45000)),
      quick(2, 'The Quiet Mile', usd(1400), [g('', 'The Quiet Mile', 'Build on', 'halves', 3, [], usd(200)), g('', '70 couples', 'Bring 70 people in couples in one day', 'kind:couple', 70, [], usd(350)), g('', '30 fish', 'Land 30 fish', 'catches', 30, [], usd(400))], g('', '$1,500 in a day', 'Take $1,500 in one day', 'takeDay', 150000)),
      quick(3, 'The Far Bell', usd(5600), [g('', 'The Far Bell', 'Build on', 'halves', 5, [], usd(700)), g('', '10 lamps', 'Light ten lamps', 'own:lamp', 10, [], usd(700)), g('', 'Good name 70', 'Earn a good name of 70', 'name', 70, [], usd(900))], g('', '$3,000 in a day', 'Take $3,000 in one day', 'takeDay', 300000)),
    ] },
  { name: 'Cinder Cove', pier: 'Cinder Pier', line: 'Black sand, white walls and no shade that you did not bring.', base: 1, cash: usd(360), mix: flat(1, 1, 1.15, 1.1, 0.75, 0.7, 1.45), climate: { ...MILD, ...TWISTS.scorch.climate }, twists: [TWISTS.scorch], gift: ['extra:blossom', 'helix'], look: { sand: 0x6b5f5e, sea: 0x3fb7b0, deep: 0x15607d, back: 'palms', trim: 0xe08a3c, seed: 37 }, top: 12, rocks: [[4, 3], [7, -2], [2, 5]],
    stretches: [
      quick(1, 'First planks', 0, [g('', '4 shade sails', 'Put up four shade sails', 'own:shade', 4, [], usd(100)), g('', '120 cups', 'Sell 120 cups in one day', 'cupsDay', 120, [], usd(140)), g('', '$300 in a day', 'Take $300 in one day', 'takeDay', 30000, [], usd(150))], g('', '$520 in a day', 'Take $520 in one day', 'takeDay', 52000)),
      quick(2, 'The White Awnings', usd(1600), [g('', 'White Awnings', 'Build on', 'halves', 3, [], usd(240)), g('', 'Dear and good', 'Sell 80 cups in a day at $1.50 or more', 'dearCups', 80, [], usd(400)), g('', 'Good name 64', 'Earn a good name of 64', 'name', 64, [], usd(400))], g('', '$1,800 in a day', 'Take $1,800 in one day', 'takeDay', 180000)),
      quick(3, 'The Crater', usd(6400), [g('', 'The Crater', 'Build on', 'halves', 5, [], usd(800)), g('', 'Thrill of 75', 'Reach a thrill of 75 on a coaster', 'thrill', 75, [], usd(1200)), g('', '300 cups', 'Sell 300 cups in one day', 'cupsDay', 300, [], usd(1000))], g('', '$3,600 in a day', 'Take $3,600 in one day', 'takeDay', 360000)),
    ] },
  { name: 'Saint Ebb', pier: 'Ferry Pier', line: 'An island with a bell tower, a ferry and no road.', base: 1, cash: usd(380), mix: flat(1, 0.9, 0.9, 1.2, 1, 1, 1.5), climate: { ...MILD, wind: 0.9 }, twists: [TWISTS.ferry], gift: ['flag:ebb'], look: { sand: 0xeadcb8, sea: 0x4fa9b8, deep: 0x174f78, back: 'quay', trim: 0x2f6fa3, seed: 53 }, top: 12, rocks: [[6, -4], [3, 4]],
    stretches: [
      quick(1, 'The Landing', 0, [g('', '3 at the far end', 'Put three stalls on the outer half', 'outer', 3, [], usd(100)), g('', '100 guests', 'Bring 100 guests in one day', 'guestsDay', 100, [], usd(150)), g('', 'Good name 52', 'Earn a good name of 52', 'name', 52, [], usd(150))], g('', '$560 in a day', 'Take $560 in one day', 'takeDay', 56000)),
      quick(2, 'The Bell Walk', usd(1800), [g('', 'The Bell Walk', 'Build on', 'halves', 3, [], usd(260)), g('', '150 trippers', 'Bring 150 day-trippers in one day', 'kind:tripper', 150, [], usd(450)), g('', '300 rides', 'Give 300 rides in one day', 'ridesDay', 300, [], usd(450))], g('', '$2,000 in a day', 'Take $2,000 in one day', 'takeDay', 200000)),
      quick(3, 'The Shore Gate', usd(7200), [g('', 'The Shore Gate', 'Build on', 'halves', 5, [], usd(900)), g('', 'To the beach', 'Have 60 guests walk right through to the sand in a day', 'through', 60, [], usd(1000)), g('', 'Good name 74', 'Earn a good name of 74', 'name', 74, [], usd(1200))], g('', '$4,000 in a day', 'Take $4,000 in one day', 'takeDay', 400000)),
    ] },
];

const FIRSTS = ['Tidewell', 'Marram', 'Skerry', 'Brack', 'Hollow', 'Merrow', 'Gannet', 'Cobble', 'Withy', 'Sallow', 'Larkspur', 'Dunnock', 'Kelpie', 'Osier', 'Thimble', 'Pebble', 'Sable', 'Quill', 'Anchor', 'Winkle', 'Bramble', 'Copper', 'Heron', 'Tansy'];
const LASTS = ['Sands', 'Bay', 'Point', 'Quay', 'Head', 'Cove', 'Strand', 'Haven', 'Rock', 'Mouth', 'Staithe', 'Spit', 'Reach', 'Ness'];
const LINES = ['The postcard makes it look bigger.', 'Every door is painted a different color, on purpose.', 'They have been waiting for a pier since the last one blew away.', 'Nobody agrees how to say the name.', 'The clock is right twice a day, and nobody minds.', 'Even the gulls look settled here.', 'You can smell the seaweed and the bakery.', 'They have one policeman, and the policeman wants a carousel.', 'The whole town came down to watch you unpack.', 'It has a famous sunset and very little else.'];
const NAMES = ['First planks', 'The Middle Walk', 'The Sea End'];
const BACKS: Look['back'][] = ['row', 'cliff', 'dunes', 'light', 'quay', 'palms'];
/** What a town further along the coast may ask for. Each asks for three different things, so no two climbs are alike. */
const ASKS: ((r: Rng, tier: number) => Goal)[] = [
  (r, t) => { const n = [60, 130, 260][t] + r.int(4) * 10; return g('', `${n} cups`, `Sell ${n} cups in one day`, 'cupsDay', n); }, (r, t) => { const n = [54, 62, 72][t] + r.int(3); return g('', `Good name ${n}`, `Earn a good name of ${n}`, 'name', n); }, (r, t) => { const n = [90, 190, 330][t] + r.int(5) * 10; return g('', `${n} guests`, `Bring ${n} guests in one day`, 'guestsDay', n); },
  (r, t) => { const k = r.pick(['family', 'teen', 'couple', 'elder', 'tripper'] as const), n = ({ family: [36, 75, 120], teen: [26, 60, 110], couple: [24, 56, 100], elder: [16, 36, 60], tripper: [24, 60, 120] } as const)[k][t], w = { family: 'people in families', teen: 'teenagers', couple: 'people in couples', elder: 'old-timers', tripper: 'day-trippers' }[k]; return g('', `${n} ${w.replace('people in ', '')}`, `Bring ${n} ${w} in one day`, `kind:${k}`, n); },
  (_, t) => g('', `${[80, 260, 520][t]} rides`, `Give ${[80, 260, 520][t]} rides in one day`, 'ridesDay', [80, 260, 520][t]), (_, t) => g('', `${[2, 3, 5][t]} posters`, `Have ${[2, 3, 5][t]} different posters go well`, 'hits', [2, 3, 5][t]), (_, t) => g('', `${[4, 7, 10][t]} lamps`, `Light ${[4, 7, 10][t]} lamps`, 'own:lamp', [4, 7, 10][t]),
  (_, t) => g('', `${[2, 4, 6][t]} happy days`, `Have ${[2, 4, 6][t]} days when guests go home happy (72 or more)`, 'happyDays', [2, 4, 6][t]), (_, t) => g('', `${[4, 7, 10][t]} level 3`, `Upgrade things ${[4, 7, 10][t]} times`, 'levels', [4, 7, 10][t]),
];
/** Towns beyond the ones made by hand. The number of the town decides everything about it. */
function made(at: number, seed: number): Omit<Town, 'at'> {
  const r = new Rng(seedOf(seed, at, 808)), ids = r.shuffle(Object.keys(TWISTS)), clash: Record<string, string[]> = { gusty: ['stormy', 'scorch'], fogbound: ['scorch', 'gusty'], scorch: ['fogbound', 'stormy', 'gusty'], stormy: ['scorch', 'gusty'], thrifty: ['grand'], grand: ['thrifty', 'gulls'], ration: ['lemonless'], lemonless: ['ration'], late: ['payday'], payday: ['late'], ferry: ['narrow'], narrow: ['ferry'] };
  // Yesterday's twist never comes straight back.
  const before = at > 5 ? new Rng(seedOf(seed, at - 1, 808)).shuffle(Object.keys(TWISTS))[0] : ''; const a = ids.find((t) => t !== before)!, b = ids.find((t) => t !== a && t !== before && !(clash[a] ?? []).includes(t))!, tw = [TWISTS[a], TWISTS[b]];
  const climate: Climate = { ...MILD, temp: MILD.temp + r.range(-6, 7), clear: MILD.clear * r.range(0.7, 1.4), rain: MILD.rain * r.range(0.6, 1.7), wind: MILD.wind * r.range(0.6, 1.4) }, mixOf = each(() => r.range(0.72, 1.34)); for (const t of tw) { Object.assign(climate, t.climate); for (const [k, v] of Object.entries(t.mix ?? {})) mixOf[k as keyof PerKind] *= v; }
  const asks = r.shuffle(ASKS), hard = 1 + Math.min(0.5, (at - 5) * 0.035), money = (n: number) => { const c = Math.round((n * hard) / 25) * 25; return g('', `$${c.toLocaleString('en-US')} in a day`, `Take $${c.toLocaleString('en-US')} in one day`, 'takeDay', c * 100); };
  const cash = (n: number) => Math.round(usd(n) * hard), st = [0, 1, 2].map((t) => { const own = [asks[t * 3], asks[t * 3 + 1], asks[t * 3 + 2]].map((f, j) => ({ ...f(r, t), cash: cash([110, 380, 900][t] + j * 30) })); if (t) own[0] = { ...g('', NAMES[t], 'Build on', 'halves', t * 2 + 1), cash: cash([0, 240, 800][t]) }; return quick(t + 1, NAMES[t], cash([0, 1500, 6000][t]), own, money([480, 1600, 3300][t])); });
  return { name: `${FIRSTS[(seedOf(seed, 5) + at * 7) % FIRSTS.length]} ${r.pick(LASTS)}`, pier: 'The pier', line: r.pick(LINES), base: 1, cash: cash(340), mix: mixOf, climate, twists: tw, stretches: st, gift: [`paint:${at}`], look: { sand: r.pick([0xe9d6a8, 0xd9c7a4, 0xf0dcc0, 0xc8b79a, 0x8d7f78]), sea: r.pick([0x5bb8ae, 0x4aa6b8, 0x67b59a, 0x59a0b5]), deep: r.pick([0x1d6079, 0x17506f, 0x265a6b, 0x1b4668]), back: r.pick(BACKS), trim: r.pick([0xb6423c, 0x3f7f77, 0xe0a23c, 0x2f6fa3, 0x8a4f7d]), seed: r.int(9999) }, top: 8 + r.int(5), rocks: Array.from({ length: 1 + r.int(4) }, () => [2 + r.int(6), r.int(9) - 5] as [number, number]).filter(([x, z]) => x > 2 || z > 3) };
}
export function townAt(at: number, seed: number): Town {
  if (at === 0) return { at, name: 'Pennywick Sands', pier: 'Pennypier', line: 'Four streets, one beach and the stump of a pier.', base: 1, cash: usd(18), mix: flat(1.1, 1, 0.9, 0.95, 1.1, 0.9, 0.85), climate: MILD, twists: [], stretches: FIRST, gift: [], look: { sand: 0xe9d3a0, sea: 0x5cbcb0, deep: 0x1d6a86, back: 'row', trim: 0xb6423c, seed: 7 }, top: 12, rocks: [] };
  return { at, ...(at <= HAND.length ? HAND[at - 1] : made(at, seed)) };
}
export const DESIGNED = HAND.length + 1;

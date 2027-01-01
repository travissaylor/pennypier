import type { Report } from './day.ts';
import type { Game } from './game.ts';
import { DEF, isRide } from './catalog.ts';
import { DESIGNED } from './towns.ts';

export type Tier = 'mile' | 'craft' | 'odd' | 'find' | 'kind' | 'silly';
export interface Award { id: string; name: string; text: string; tier: Tier; icon: string; hidden?: boolean; gives?: string[]; got: (g: Game, r?: Report) => [number, number] }
const A = (id: string, tier: Tier, icon: string, name: string, text: string, got: Award['got'], gives: string[] = [], hidden = false): Award => ({ id, tier, icon, name, text, got, gives, hidden });
const life = (k: 'cups' | 'took' | 'guests' | 'rides' | 'catches' | 'swept' | 'shooed' | 'mended' | 'helloes' | 'storms' | 'perfect' | 'sick' | 'rode' | 'moved' | 'wins', n: number): Award['got'] => (g) => [g.world.life[k], n];
const odd = (id: string): Award['got'] => (g) => [g.world.life.odd.includes(id) ? 1 : 0, 1];
const best = (k: 'cupsDay' | 'takeDay' | 'guestsDay' | 'ridesDay', n: number): Award['got'] => (g) => [Math.max(...g.world.piers.map((p) => p.stats[k])), n];
const own = (id: string): Award['got'] => (g) => [g.world.piers.some((p) => p.buildings.some((b) => b.def === id)) ? 1 : 0, 1];
const story = (id: string, n: number): Award['got'] => (g) => [g.world.regs[id]?.ch ?? 0, n];
const anyRide = (g: Game): number => Math.max(...g.world.piers.map((p) => new Set(p.buildings.filter((b) => isRide(DEF[b.def])).map((b) => b.def)).size));

export const AWARDS: Award[] = [
  // ---- Milestones ----
  A('first', 'mile', 'cup', 'First squeeze', 'Sell your first cup of lemonade.', life('cups', 1)),
  A('hundred', 'mile', 'jug', 'A hundred cups', 'Sell 100 cups of lemonade.', life('cups', 100), ['flag:cup']),
  A('thousand', 'mile', 'lemons', 'Sticky fingers', 'Sell 1,000 cups of lemonade.', life('cups', 1000)),
  A('tenk', 'mile', 'barrel', 'A small lake', 'Sell 10,000 cups of lemonade.', life('cups', 10000), ['wonder:jug']),
  A('fifty', 'mile', 'coins', 'Real money', 'Take $50 in one day.', best('takeDay', 5000)),
  A('grand', 'mile', 'note', 'Four figures', 'Take $1,000 in one day.', best('takeDay', 100000), ['flag:gold']),
  A('fortune', 'mile', 'chest', 'A pier of pennies', 'Take $100,000 in all.', life('took', 10000000)),
  A('crowd', 'mile', 'crowd', 'Standing room', 'Bring 100 guests in one day.', best('guestsDay', 100)),
  A('throng', 'mile', 'throng', 'Mind your elbows', 'Bring 500 guests in one day.', best('guestsDay', 500), ['paint:signal']),
  A('ride1', 'mile', 'horse', 'Round we go', 'Open your first ride.', (g) => [anyRide(g), 1]),
  A('ride8', 'mile', 'star', 'Proper amusements', 'Have eight different rides on one pier.', (g) => [anyRide(g), 8], ['flag:star']),
  A('coaster', 'mile', 'coaster', 'Out over the water', 'Open a coaster of your own.', (g) => [g.world.piers.some((p) => p.track) ? 1 : 0, 1], ['flag:coaster']),
  A('wheel', 'mile', 'wheel', 'You can see it from the train', 'Raise a big wheel.', own('wheel')),
  A('lights', 'mile', 'bulb', 'One thousand bulbs', 'Light the Grand Illumination.', (g) => [g.world.piers.some((p) => p.works.includes('illumination')) ? 1 : 0, 1], ['wonder:star']),
  A('pier1', 'mile', 'pier', 'The end of the pier', 'Finish your first pier.', (g) => [g.world.life.towns, 1]),
  A('coast3', 'mile', 'map', 'Coast road', 'Finish three piers.', (g) => [g.world.life.towns, 3], ['flag:road']),
  A('coast5', 'mile', 'compass', 'Known along the coast', `Finish ${DESIGNED} piers.`, (g) => [g.world.life.towns, DESIGNED], ['wonder:globe']),
  A('coast10', 'mile', 'gull', 'Running out of coast', 'Finish ten piers.', (g) => [g.world.life.towns, 10]),
  // ---- Mastery ----
  A('fine3', 'craft', 'spoon', 'A steady hand', 'Pour lemonade of quality 85 or more three days running.', (g) => [g.pier.stats.fineRun, 3]),
  A('perfect', 'craft', 'lemon', 'That is a ten', 'Average a quality of 110 or more over a day of 15 cups.', life('perfect', 1)),
  A('perfect10', 'craft', 'crown', 'Lemon royalty', 'Do it on ten different days.', life('perfect', 10), ['flag:crown']),
  A('name60', 'craft', 'heart', 'Well thought of', 'Earn a good name of 60.', (g) => [Math.round(g.pier.name), 60]),
  A('name80', 'craft', 'hearts', 'The good kind of famous', 'Earn a good name of 80.', (g) => [Math.round(g.pier.name), 80], ['paint:peach']),
  A('hits5', 'craft', 'poster', 'Paste and ladder', 'Have five different posters go well.', (g) => [Object.keys(g.world.life.hits).length, 5]),
  A('hits12', 'craft', 'megaphone', 'What is on today?', 'Have eleven kinds of poster go well.', (g) => [Object.keys(g.world.life.hits).length, 11], ['flag:poster']),
  A('thrill60', 'craft', 'bolt', 'White knuckles', 'Build a coaster with a thrill of 60.', (g) => [g.thrill(), 60]),
  A('thrill85', 'craft', 'skull', 'Sign here, please', 'Build a coaster with a thrill of 85.', (g) => [g.thrill(), 85], ['paint:neon']),
  A('gentle', 'craft', 'feather', 'Smooth as butter', 'Build a coaster with a thrill of 55 or more and a queasiness under 30.', (g) => { const r = g.thrillRide(); return [r?.ok && r.queasy < 30 ? r.thrill : r?.ok ? Math.min(54, r.thrill) : 0, 55]; }),
  A('level3', 'craft', 'hammer', 'Only the best', 'Upgrade five things all the way.', (g) => [Math.max(...g.world.piers.map((p) => p.buildings.filter((b) => b.level === 3).length)), 5]),
  A('clean', 'craft', 'broom', 'Not one wrapper', 'End a day of 80 guests with no litter left on the planks.', (_, r) => [r && r.heads >= 80 && r.litter - r.swept <= 0 ? 1 : 0, 1]),
  A('calm', 'craft', 'anchor', 'Sea legs', 'Give 300 rides in a day and make nobody sick.', (_, r) => [r && r.sick === 0 ? r.rides : 0, 300]),
  A('dearest', 'craft', 'penny', 'Worth every cent', 'Sell 50 cups in a day at $1.50 or more.', (g) => [Math.max(...g.world.piers.map((p) => p.stats.dearCups)), 50]),
  A('happy', 'craft', 'sun', 'Everybody smiled', 'End a day of 60 guests with a mood of 80.', odd('glow')),
  A('stormday', 'craft', 'storm', 'Business as usual', 'Take as much on a stormy day as on an ordinary one.', odd('stormday')),
  // ---- Being good to the regulars ----
  A('friend', 'kind', 'hand', 'Somebody\u2019s regular', 'Do something for a regular.', (g) => [Object.values(g.world.regs).reduce((a, r) => a + r.ch, 0), 1]),
  A('friends10', 'kind', 'hands', 'Knows everybody', 'Finish ten requests.', (g) => [Object.values(g.world.regs).reduce((a, r) => a + r.ch, 0), 10], ['paint:mint']),
  A('friends30', 'kind', 'house', 'Part of the furniture', 'Finish thirty requests.', (g) => [Object.values(g.world.regs).reduce((a, r) => a + r.ch, 0), 30], ['flag:heart']),
  A('love', 'kind', 'ring', 'Two books, one bench', 'See Iris and Jonah married.', story('iris', 4)),
  A('nana', 'kind', 'ribbon', 'Nana stood up', 'Get a ten from Nana Bellweather.', story('nana', 4)),
  A('mags', 'kind', 'lighthouse', 'Somebody is awake', 'Bring the old light home for Mags.', story('mags', 4)),
  A('maestro', 'kind', 'trumpet', 'All eleven', 'Bring the Maestro\u2019s band back together.', story('plume', 4)),
  A('roz', 'kind', 'rocket', 'Drawn on a sleeve', 'Build the coaster Roz has been drawing.', story('roz', 4)),
  A('hello', 'kind', 'wave', 'Good morning!', 'Say hello to 50 people by tapping them.', life('helloes', 50)),
  // ---- Discoveries ----
  A('seven', 'find', 'eye', 'Takes all sorts', 'Bring every kind of visitor in one day.', (_, r) => [r ? Object.values(r.kinds).filter((n) => n > 0).length : 0, 7]),
  A('extras5', 'find', 'leaf', 'Something in it', 'Try five different things in the jug.', (g) => [g.world.life.extras.length, 5]),
  A('whale', 'find', 'whale', 'She blinked', 'Be open when there is a whale offshore.', (g, r) => [r && g.whaleDay ? 1 : 0, 1]),
  A('fish100', 'find', 'fish', 'Something for supper', 'See 100 fish landed.', life('catches', 100)),
  A('storm3', 'find', 'umbrella', 'Weathered', 'Come through three storms.', life('storms', 3), ['flag:storm']),
  A('ridealong', 'find', 'ticket', 'Front seat', 'Ride your own coaster.', life('rode', 1)),
  A('happen8', 'find', 'calendar', 'Never a dull week', 'See eight different happenings.', (g) => [g.world.seen.length, 8]),
  A('mender', 'find', 'wrench', 'Percussive maintenance', 'Mend five rides with a tap.', life('mended', 5)),
  A('sweeper', 'find', 'bin', 'Leave it as you found it', 'Pick up 40 bits of litter.', life('swept', 40)),
  // ---- Odd and hidden ----
  A('sour', 'odd', 'pucker', 'A public hazard', 'Sell ten cups of the sourest lemonade there is.', odd('sour'), ['hat:lemon'], true),
  A('syrup', 'odd', 'cube', 'Spoon stands up', 'Sell ten cups of what is mostly sugar.', odd('syrup'), [], true),
  A('frost', 'odd', 'ice', 'Did not read the room', 'Serve six ice a cup on a freezing day.', odd('frost'), [], true),
  A('nickel', 'odd', 'nickel', 'A nickel a cup', 'Sell 20 cups at five cents.', odd('nickel'), [], true),
  A('gold', 'odd', 'gem', 'With a straight face', 'Sell 20 cups at $3 or more.', odd('gold'), ['hat:top'], true),
  A('green', 'silly', 'bucket', 'Mind the shoes', 'Have six people sick in one day.', odd('green'), [], true),
  A('gulls', 'silly', 'seagull', 'Off with you', 'Shoo five gulls.', life('shooed', 5), ['hat:gull']),
  A('benches', 'silly', 'bench', 'A pier of benches', 'Own ten benches at once.', odd('benches'), [], true),
  A('mover', 'silly', 'arrows', 'A bit to the left', 'Move things 25 times.', life('moved', 25), [], true),
  A('stubborn', 'silly', 'clockwork', 'Again! Again!', 'Ride your own coaster ten times.', life('rode', 10), ['hat:goggles'], true),
  A('ten', 'odd', 'medal', 'Better than perfect', 'Average a quality of 130 over a day.', odd('ten'), ['hat:crown'], true),
  A('comeback', 'odd', 'slate', 'Down, not out', 'Go broke, and pay it all back.', (g) => [g.world.life.slates > 0 && g.pier.slate === 0 && g.pier.cash > 2000 ? 1 : 0, 1], [], true),
  A('home', 'find', 'postcard', 'Just passing', 'Go back to a pier you finished.', (g) => [g.world.life.visits, 1]),
];
export const AWARD: Record<string, Award> = Object.fromEntries(AWARDS.map((a) => [a.id, a]));

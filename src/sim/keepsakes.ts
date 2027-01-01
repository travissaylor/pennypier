import type { Mods } from './mods.ts';
/** Small things you carry from pier to pier. You choose one of three at every milestone. */
export interface Keepsake { id: string; name: string; line: string; does: string; mods: Partial<Mods>; max: number; icon: string }
const K = (id: string, name: string, does: string, line: string, mods: Partial<Mods>, icon: string, max = 3): Keepsake => ({ id, name, line, does, mods, max, icon });
export const KEEPSAKES: Keepsake[] = [
  K('ladle', "Grandmother's ladle", 'Lemonade is worth 9% more', 'The handle is worn to the shape of someone else\u2019s hand.', { lemon: 1.09 }, 'ladle'),
  K('bell', 'Harbor bell', 'Ring the bell one more time each day', 'It came off a boat that did not need it any more.', { bells: 1 }, 'bell', 2),
  K('boots', 'Good boots', 'Every helper works 7% faster', 'You bought a pair for everyone.', { speed: 1.07 }, 'boot'),
  K('shell', 'Singing shell', 'People stay 8% longer', 'Hold it up and you hear a crowd.', { stay: 1.08 }, 'shell'),
  K('ledger', 'Neat ledger', 'Wages cost 8% less', 'Every column adds up. It is quite beautiful.', { wages: 0.92 }, 'book'),
  K('nails', 'Tin of nails', 'Building costs 6% less', 'Straightened by hand, every one.', { build: 0.94 }, 'nail'),
  K('hat', 'Straw hat', 'Guests arrive a little happier', 'People trust the hat.', { mood: 2 }, 'hat'),
  K('glass', 'Storm glass', 'The forecast is surer', 'The crystals grow before rain.', { sharp: 1 }, 'glass', 2),
  K('purse', 'Lucky penny', 'Start every new pier with $150 more', 'Heads on both sides.', { float: 15000 }, 'penny'),
  K('broom', 'Stiff broom', 'People drop a quarter less litter', 'It stands by itself. They tidy up when it looks at them.', { litter: 0.75 }, 'broom'),
  K('tongs', 'Ice tongs', 'A third of your ice lasts the night', 'Cold to the touch, even in August.', { iceKeep: 0.33 }, 'tongs', 2),
  K('crate', 'Straw crate', 'Lemons keep two days longer', 'Pack them so none of them touch.', { lemonDays: 2 }, 'crate', 2),
  K('spyglass', 'Brass spyglass', 'People notice things 10% farther off', 'You left it on the rail for anyone to use.', { sight: 1.1 }, 'scope'),
  K('ribbon', 'Blue ribbon', 'A good name grows 15% faster', 'First prize, for something you have forgotten.', { nameUp: 1.15 }, 'ribbon'),
  K('teapot', 'Brown teapot', 'People wait 15% longer in line', 'There is always one more cup in it.', { patience: 1.15 }, 'teapot'),
  K('drum', 'Paste pot', 'Posters bring 10% more people', 'It never comes off your sleeves.', { poster: 1.1 }, 'brush'),
  K('rope', 'Tarred rope', 'Storms break a third fewer planks', 'Three good turns and a hitch.', { storm: 0.67 }, 'rope'),
  K('oil', 'Oil can', 'Rides break down a third less', 'Two drops. Not three.', { breaks: 0.67 }, 'oil'),
  K('scale', 'Honest scale', 'Everything you buy in costs 7% less', 'The shopkeepers know you now.', { goods: 0.93, cog: 0.95 }, 'scale'),
  K('map', 'Hand-drawn map', 'A few more people find you', 'The pier is drawn slightly too large.', { heads: 1.05 }, 'map'),
  K('paint', 'Tin of good paint', 'Everything looks worth 4% more', 'Nobody can say why the stalls look better.', { worth: 1.04 }, 'paint'),
  K('cotton', 'Cotton wool', 'Noise bothers people a fifth less', 'You hand it out at the gate.', { loud: 0.8 }, 'wool'),
  K('lure', 'Silver lure', 'Fish bite a quarter more', 'It has never caught anything for you. It works for everyone else.', { fish: 1.25 }, 'hook'),
  K('sweeps', 'Two keen nephews', 'Someone picks up litter as it falls', 'They get paid in ice cream.', { sweeper: 0.35 }, 'cone', 2),
];
export const KEEPSAKE: Record<string, Keepsake> = Object.fromEntries(KEEPSAKES.map((k) => [k.id, k]));

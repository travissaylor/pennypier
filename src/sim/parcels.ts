/** Parcels from the town, one for every so many visitors over the whole game. They fill the quiet stretches between the
 * bigger things: when nothing new has happened for a few days, the next one comes early. */
export interface Parcel { at: number; gives: string; note: string }
export const QUIET = 3;
export const PARCELS: Parcel[] = [
  { at: 1000, gives: 'pinwheels', note: 'From the school. They made too many, and they are quite proud of that.' },
  { at: 2000, gives: 'extra:cucumber', note: 'From the allotments. Every single plant came up this year.' },
  { at: 3200, gives: 'poster:castle', note: 'From the lifeguards, who are tired of judging it from the chair.' },
  { at: 4500, gives: 'anchor', note: 'From the trawler Patience. It came up in the net instead of a fish.' },
  { at: 6000, gives: 'paint:butter', note: 'From the ironmonger. A tin he mixed by accident and now likes best.' },
  { at: 7600, gives: 'well', note: 'From the council. It was in a yard, granting wishes to nobody.' },
  { at: 9400, gives: 'extra:cherry', note: 'From the orchard. Mind your shirt.' },
  { at: 11400, gives: 'faceboard', note: 'From a photographer who is moving inland, where nobody wants to be a mermaid.' },
  { at: 13600, gives: 'paint:rhubarb', note: 'From the bakery on Second Street. It matches their tarts.' },
  { at: 16000, gives: 'clock', note: 'From the railway. They have bought a new one. This one is only slow when it is happy.' },
  { at: 18600, gives: 'poster:sketch', note: 'From the evening class. Eleven easels and one very good cake.' },
  { at: 21400, gives: 'paint:slate', note: 'From the roofers. They say it hides everything.' },
  { at: 24400, gives: 'extra:cinnamon', note: 'From the bakery again. They have seen you selling the hot stuff.' },
  { at: 27600, gives: 'fountain', note: 'From the mayor, who had it outside his house until his wife asked him to stop.' },
  { at: 31000, gives: 'paint:plum', note: 'From the jam factory. Do not taste it. Somebody has already asked.' },
  { at: 34600, gives: 'mermaid', note: 'From the art college. She was meant for the library. The library said no.' },
  { at: 38400, gives: 'paint:moon', note: 'From the lighthouse keeper. It is the color of three in the morning.' },
];

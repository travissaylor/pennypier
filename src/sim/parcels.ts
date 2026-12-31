/** Parcels from the town, one for every so many visitors over the whole game. They arrive between the bigger things. */
export interface Parcel { at: number; gives: string; note: string }
export const PARCELS: Parcel[] = [
  { at: 900, gives: 'pinwheels', note: 'From the school. They made too many, and they are quite proud of that.' },
  { at: 2300, gives: 'paint:butter', note: 'From the ironmonger. A tin he mixed by accident and now likes best.' },
  { at: 4300, gives: 'well', note: 'From the council. It was in a yard, granting wishes to nobody.' },
  { at: 7000, gives: 'paint:rhubarb', note: 'From the bakery on Second Street. It matches their tarts.' },
  { at: 10500, gives: 'clock', note: 'From the railway. They have bought a new one. This one is only slow when it is happy.' },
  { at: 15000, gives: 'fountain', note: 'From the mayor, who had it outside his house until his wife asked him to stop.' },
  { at: 20000, gives: 'paint:slate', note: 'From the roofers. They say it hides everything.' },
  { at: 25500, gives: 'mermaid', note: 'From the art college. She was meant for the library. The library said no.' },
  { at: 31500, gives: 'paint:plum', note: 'From the orchard. Do not taste it. Somebody has already asked.' },
  { at: 38000, gives: 'paint:moon', note: 'From the lighthouse keeper. It is the color of three in the morning.' },
];

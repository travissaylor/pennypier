/** The tunes, written for this game. Each bar is a chord and a line of melody: capitals sit low, small letters an octave up, and a comma or a tick moves an octave further. ^ sharpens, _ flattens, = is natural, z is a rest, and a number is a length in eighths. */
export interface Tune { id: string; name: string; beats: 6 | 8; /** Three to the bar, or a lilting six. */ feel: 'swing' | 'waltz' | 'calm' | 'jig'; bpm: number; key: Record<string, number>; a: string[]; b: string[] }
const T = (id: string, name: string, feel: Tune['feel'], bpm: number, key: Tune['key'], a: string, b: string): Tune => ({ id, name, feel, bpm, key, beats: feel === 'swing' || feel === 'calm' ? 8 : 6, a: a.trim().split('\n').map((x) => x.trim()), b: b.trim().split('\n').map((x) => x.trim()) });
export const TUNES: Tune[] = [
  T('planks', 'Forty-Two Planks', 'swing', 92, { F: 1 }, `G: DEGB AGE2
    E7: ^GBde2dB2
    A7: A^ceg fe^c2
    D7: dcAF EFD2
    G: DEGB AGE2
    C: cegc' bag2
    G D7: dBGB AFD2
    G: G2B2G2z2`, `C: e2ceg2e2
    C#o: e2^ceg2e2
    G: d2Bdg2d2
    E7: B2^GBe2B2
    A7: ^cBAG E2A2
    A7: ^cde^c A4
    D7: dcBA F2A2
    D7: DEFA c2z2`),
  T('stripe', 'Candy Stripe', 'swing', 104, {}, `C: EGce dcG2
    A7: ^CEGA G2E2
    Dm: DFAd cAF2
    G7: B,DFA G2F2
    C: EGce gec2
    F: f2edc2A2
    C G7: GcEG F2D2
    C: C2E2C2z2`, `Am: A2ce dcA2
    E7: ^G2Bd cB^G2
    Am: A2cea2e2
    F: fedc A2F2
    C: E2Gce2c2
    D7: ^FAd^f edA2
    G7: GBdf edB2
    G7: GABc d2z2`),
  T('gull', "The Gull's Lunch", 'jig', 112, { F: 1, C: 1 }, `D: AFAd2A
    D: FAdf2d
    G: gfedBG
    A7: ecAEAc
    D: AFAd2A
    Bm: Bdfb2f
    G A7: gecAce
    D: d3d2z`, `G: BdBg2d
    D: AdAf2d
    Em: GBeg2e
    A7: ceag2e
    G: BdBg2d
    D: fdAd2f
    A7: gececA
    D: d3D2z`),
  T('kettle', 'Before the Gate', 'calm', 74, { F: 1, C: 1 }, `D: A4F2A2
    Bm: B4F4
    G: d4B2G2
    A7: A6z2
    D: F4A2d2
    F#m: c4A4
    G A7: B2d2c2E2
    D: D6z2`, `G: B2d2g4
    A: a2g2e4
    F#m: f4c4
    Bm: d6z2
    G: B2d2e2g2
    Em: g4e4
    A7: e2d2c2B2
    A7: A6z2`),
  T('dew', 'Wet Boards', 'calm', 80, { B: -1 }, `F: c2A2F4
    C7: E2G2B4
    Dm: A2F2D4
    Bb: D2F2B2d2
    F: c4A2F2
    Gm: G2B2d2B2
    C7: c2B2G2E2
    F: F6z2`, `Bb: d4f2d2
    F: c4A4
    Gm: B2A2G2B2
    C7: c6z2
    Bb: d2f2b4
    A7: a2g2e2^c2
    Dm: d4A4
    C7: G4c2z2`),
  T('lamps', 'Lamps at Nine', 'waltz', 100, { B: -1 }, `F: c4A2
    Dm: d4A2
    Gm: B2A2G2
    C7: G4E2
    F: F2A2c2
    D7: ^f4d2
    Gm: g2f2d2
    C7: c4z2`, `F: c4A2
    F7: _e4c2
    Bb: d2f2b2
    Bbm: _d2f2b2
    F: a4f2
    C7: e2g2B2
    F C7: A2c2E2
    F: F4z2`),
  T('rail', 'Elbows on the Rail', 'waltz', 92, { F: 1 }, `G: B2d2g2
    Bm: f4d2
    C: e2g2e2
    G: d4B2
    Am: c2e2a2
    D7: f2e2c2
    G: B2A2G2
    D7: A4z2`, `Em: g4e2
    B7: ^d2f2B2
    C: e4c2
    G: B2d2g2
    A7: g2e2^c2
    D7: f2d2c2
    G D7: B2G2F2
    G: G4z2`),
  T('waltz', 'The Reconciliation Waltz', 'waltz', 112, {}, `Am: e4c2
    Am: A2c2e2
    Dm: f4d2
    Dm: A2d2f2
    E7: e2d2B2
    E7: ^G2B2d2
    Am: c4A2
    Am: A4z2`, `F: a4f2
    C: g4e2
    Dm: f2e2d2
    Am: e4c2
    Dm: d2f2a2
    E7: ^g2e2d2
    Am E7: c2B2^G2
    Am: A4z2`),
];
const STEP: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
export interface Note { at: number; len: number; midi: number }
/** Reads one bar of melody. Lengths come out in eighths. */
export function melody(line: string, key: Tune['key']): { notes: Note[]; len: number } {
  const notes: Note[] = []; let at = 0; for (const m of line.replace(/\s/g, '').matchAll(/([_^=]?)([A-Ga-gz])([,']*)(\d*)/g)) { const len = +(m[4] || 1); if (m[2] !== 'z') { const u = m[2].toUpperCase(), low = m[2] === u, oct = (low ? 60 : 72) + [...m[3]].reduce((a, c) => a + (c === ',' ? -12 : 12), 0), acc = m[1] === '^' ? 1 : m[1] === '_' ? -1 : m[1] === '=' ? 0 : key[u] ?? 0; notes.push({ at, len, midi: oct + STEP[u] + acc }); } at += len; }
  return { notes, len: at };
}
/** The notes of a chord, from the root up, as MIDI numbers around the low middle of the keyboard. */
export function chord(name: string): { root: number; tones: number[] } { const m = /^([A-G])([#b]?)(m7|maj7|m|7|o)?$/.exec(name); if (!m) return { root: 48, tones: [60, 64, 67] }; const r = STEP[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0), iv = { '': [0, 4, 7], m: [0, 3, 7], 7: [0, 4, 7, 10], m7: [0, 3, 7, 10], maj7: [0, 4, 7, 11], o: [0, 3, 6, 9] }[m[3] ?? ''] ?? [0, 4, 7]; return { root: 36 + r + (r < 4 ? 12 : 0), tones: iv.map((x) => { let n = 60 + r + x; while (n > 71) n -= 12; return n; }).sort((a, b) => a - b) }; }
export function bar(line: string, key: Tune['key']): { chords: string[]; notes: Note[]; len: number } { const [c, m] = line.split(':'); return { chords: c.trim().split(/\s+/), ...melody(m, key) }; }

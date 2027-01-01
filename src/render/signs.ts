import { CanvasTexture, LinearFilter, LinearMipmapLinearFilter, SRGBColorSpace } from 'three';

/** Painted lettering for shop fronts. Each sign is a strip in one shared picture. */
export interface Sign { text: string; bg: string; ink: string; edge?: string; w: number; small?: string; round?: boolean }
const S = 1024, H = 64, PADDING = 3;
export const SIGNS: Record<string, Sign> = {
  pier: { text: 'PENNYPIER', bg: '#f6e7c8', ink: '#b8443c', edge: '#2c4560', w: 420 }, stand: { text: 'LEMONADE', bg: '#fbf4e4', ink: '#2c4560', edge: '#e5ab45', w: 320 }, ices: { text: 'ICES', bg: '#eca79d', ink: '#fbf4e4', edge: '#fbf4e4', w: 180 }, fry: { text: 'FISH & CHIPS', bg: '#4f7f9f', ink: '#fbf4e4', edge: '#e5ab45', w: 340 }, sweet: { text: 'TAFFY', bg: '#fbf4e4', ink: '#b8443c', edge: '#eca79d', w: 210 }, tea: { text: 'TEA ROOM', bg: '#3f7f77', ink: '#f6e7c8', edge: '#f6e7c8', w: 290 },
  oyster: { text: 'OYSTERS', bg: '#2c4560', ink: '#f6e7c8', edge: '#d9a94e', w: 290 }, brolly: { text: 'HATS & BROLLIES', bg: '#e5745a', ink: '#fbf4e4', edge: '#fbf4e4', w: 420 }, bait: { text: 'BAIT', bg: '#c58c52', ink: '#2a2f3a', edge: '#2a2f3a', w: 170 }, hoopla: { text: 'HOOPLA', bg: '#e5ab45', ink: '#b8443c', edge: '#fbf4e4', w: 250 }, souvenir: { text: 'KEEPSAKES', bg: '#86b9c9', ink: '#2c4560', edge: '#fbf4e4', w: 330 },
  fortune: { text: 'MADAME ZUZANNE', bg: '#7b4b6a', ink: '#f3cf4a', edge: '#d9a94e', w: 440 }, arcade: { text: 'PENNY ARCADE', bg: '#b8443c', ink: '#f3cf4a', edge: '#f3cf4a', w: 400 }, photo: { text: 'PHOTOS', bg: '#f6e7c8', ink: '#3f7f77', edge: '#3f7f77', w: 230 }, kite: { text: 'KITES', bg: '#86b9c9', ink: '#fbf4e4', edge: '#fbf4e4', w: 200 }, lantern: { text: 'LANTERNS', bg: '#b8443c', ink: '#fbf4e4', edge: '#e5ab45', w: 300 },
  carousel: { text: 'THE GALLOPING SEA', bg: '#b8443c', ink: '#f6e7c8', edge: '#d9a94e', w: 470 }, slide: { text: 'HELTER SKELTER', bg: '#fbf4e4', ink: '#b8443c', edge: '#b8443c', w: 420 }, cave: { text: 'SMUGGLERS', bg: '#3c4a55', ink: '#e5ab45', edge: '#6d5140', w: 330 }, loo: { text: 'WASHROOM', bg: '#fbf4e4', ink: '#3f7f77', edge: '#3f7f77', w: 310 }, band: { text: 'MUSIC TODAY', bg: '#3f7f77', ink: '#f6e7c8', edge: '#d9a94e', w: 340 }, landing: { text: 'BOATS', bg: '#2c4560', ink: '#f6e7c8', edge: '#f6e7c8', w: 200 }, penny: { text: '1\u00a2', bg: '#d9a94e', ink: '#6d5140', edge: '#6d5140', w: 90 }, open: { text: 'OPEN', bg: '#3f7f77', ink: '#fbf4e4', edge: '#fbf4e4', w: 150 }, tickets: { text: 'TICKETS', bg: '#e5ab45', ink: '#2c4560', edge: '#2c4560', w: 260 }, coaster: { text: 'THE UNNAMED', bg: '#2c4560', ink: '#f3cf4a', edge: '#e5745a', w: 460 }, tower: { text: 'PLUMB DROP', bg: '#b8443c', ink: '#fbf4e4', edge: '#fbf4e4', w: 340 }, wish: { text: 'THANK YOU, PENNYPIER', bg: '#fbf4e4', ink: '#2c4560', edge: '#e5745a', w: 560 }, town: { text: 'PENNYPIER', bg: '#2c4560', ink: '#f6e7c8', edge: '#f6e7c8', w: 520 },
};
const spot: Record<string, [number, number, number, number]> = {}; let canvas: HTMLCanvasElement | null = null, tex: CanvasTexture | null = null;
{ let x = 0, y = 0; for (const [id, s] of Object.entries(SIGNS)) { if (x + s.w > S) { x = 0; y += H; } spot[id] = [x, y, s.w, H]; x += s.w; } }
/** Where a sign sits in the picture, and its shape. */
export const signUv = (id: string): [number, number, number, number] => { const [x, y, w, h] = spot[id] ?? spot.open; return [(x + PADDING) / S, 1 - (y + h - PADDING) / S, (x + w - PADDING) / S, 1 - (y + PADDING) / S]; };
export const signShape = (id: string): number => (SIGNS[id]?.w ?? 160) / H;
function paint(id: string): void {
  const c = canvas!.getContext('2d')!, s = SIGNS[id], [x, y, w, h] = spot[id]; c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip(); c.fillStyle = s.bg; c.fillRect(x, y, w, h); c.strokeStyle = s.edge ?? s.ink; c.lineWidth = 3; c.strokeRect(x + 7, y + 7, w - 14, h - 14);
  c.fillStyle = s.ink; c.textAlign = 'center'; c.textBaseline = 'alphabetic'; let f = 40; do { c.font = `700 ${f}px "Pennypier Sign", Georgia, serif`; f--; } while (c.measureText(s.text).width > w - 34 && f > 12); c.fillText(s.text, x + w / 2, y + h / 2 + f * 0.36);
  // A little of the paint has gone.
  c.globalAlpha = 0.1; c.fillStyle = '#6d5140'; for (let i = 0; i < w / 5; i++) { const a = (i * 97.3) % w, b = (i * 41.7) % h; c.fillRect(x + a, y + b, 1 + (i % 7), 1); } c.restore();
}
export function signTexture(): CanvasTexture { if (tex) return tex; canvas = document.createElement('canvas'); canvas.width = canvas.height = S; for (const id of Object.keys(SIGNS)) paint(id); tex = new CanvasTexture(canvas); tex.colorSpace = SRGBColorSpace && ''; tex.minFilter = LinearMipmapLinearFilter; tex.magFilter = LinearFilter; tex.anisotropy = 8; return tex; }
/** Repaints a sign with new words, such as the name of the coaster or of the town. */
export function resign(id: string, text: string): void { if (SIGNS[id].text === text) return; SIGNS[id].text = text; if (canvas) { paint(id); tex!.needsUpdate = true; } }

import { svg } from '../render/glyphs.ts';

export type Kid = Node | string | number | null | undefined | false | Kid[];
type Props = { [k: string]: unknown };
const put = (e: Element, k: Kid): void => { if (Array.isArray(k)) k.forEach((q) => put(e, q)); else if (k instanceof Node) e.append(k); else if (k !== null && k !== undefined && k !== false && k !== '') e.append(String(k)); };
/** Makes an element: h('button.big', { onclick }, 'Play'). */
export function h(tag: string, props?: Props | null, ...kids: Kid[]): HTMLElement {
  const [name, ...cls] = tag.split('.'), e = document.createElement(name || 'div'); if (cls.length) e.className = cls.join(' '); if (name === 'button') (e as HTMLButtonElement).type = 'button';
  for (const [k, v] of Object.entries(props ?? {})) { if (v === undefined || v === null || v === false) continue; if (k.startsWith('on')) e.addEventListener(k.slice(2), v as EventListener); else if (k === 'html') e.innerHTML = String(v); else if (k === 'style') e.setAttribute('style', String(v)); else if (k === 'class') e.className += ` ${String(v)}`; else e.setAttribute(k, v === true ? '' : String(v)); } put(e, kids); return e;
}
export const fill = (e: Element, ...kids: Kid[]): void => { e.replaceChildren(); put(e, kids); };
export const icon = (id: string, cls = ''): HTMLElement => h(`i.g${cls ? `.${cls}` : ''}`, { html: svg(id) });
/** Money, short enough for a button. */
export function cash(c: number, sign = false): string { const n = Math.abs(Math.round(c)), s = c < 0 ? '\u2212' : sign ? '+' : ''; if (n < 100) return `${s}${n}\u00a2`; if (n < 10000) return `${s}$${n % 100 ? (n / 100).toFixed(2) : n / 100}`; return `${s}$${Math.round(n / 100).toLocaleString('en-US')}`; }
export const num = (n: number): string => Math.round(n).toLocaleString('en-US');
export const plural = (n: number, one: string, many = `${one}s`): string => `${num(n)} ${Math.round(n) === 1 ? one : many}`;
/** A button that asks once more before it does anything that cannot be taken back. */
export function twice(e: HTMLElement, ask: string, go: () => void): HTMLElement { let armed = 0; const was = [...e.childNodes]; const calm = () => { armed = 0; e.classList.remove('armed'); e.replaceChildren(...was); }; e.addEventListener('click', () => { if (armed) { clearTimeout(armed); calm(); go(); return; } e.classList.add('armed'); e.replaceChildren(ask); armed = window.setTimeout(calm, 3200); }); return e; }

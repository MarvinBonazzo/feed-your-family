/** Mattoncini per i menu. */
import { Penna } from '../vista/penna';
import { suono, type Effetto } from '../audio/suono';

type Figlio = Node | string | number | null | undefined | false;
export function el<K extends keyof HTMLElementTagNameMap>(tag: K, o: Record<string, unknown> = {}, ...ff: Figlio[]): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(o)) {
    if (v === undefined || v === null || v === false) continue;
    if (k.startsWith('on')) e.addEventListener(k.slice(2), v as EventListener);
    else if (k === 'c') e.className = v as string;
    else if (k in e && k !== 'list' && !k.startsWith('aria')) (e as unknown as Record<string, unknown>)[k] = v;
    else e.setAttribute(k, String(v));
  }
  for (const f of ff) if (f !== null && f !== undefined && f !== false) e.append(f instanceof Node ? f : String(f));
  return e;
}
export function bottone(testo: Figlio, fa: () => void, c = '', suona: Effetto = 'tocco'): HTMLButtonElement {
  return el('button', { c: `b ${c}`, type: 'button', onclick: () => { suono.sveglia(); suono.fai(suona, 0.7); fa(); } }, testo);
}
/** un disegnino a pennarello */
export function disegno(w: number, h: number, come: (p: Penna, w: number, h: number) => void, seme = 1, tratto = 5): HTMLCanvasElement {
  const c = el('canvas', { width: w, height: h, 'aria-hidden': 'true' });
  come(new Penna(c.getContext('2d')!, seme, tratto), w, h);
  return c;
}
export const monetina = (): HTMLCanvasElement => disegno(64, 64, (p) => { p.forma(p.giro(32, 32, 25).slice(0, -1), '#ffcf3d', { piatto: true, w: 5 }); p.pieno([[32, 48], [16, 31], [18, 21], [26, 19], [32, 26], [38, 19], [46, 21], [48, 31]], '#e2334a', { morbido: true }); }, 2);
export const cuoricino = (pieno = true): HTMLCanvasElement => disegno(64, 64, (p) => { const q = [[32, 56], [8, 32], [10, 15], [23, 11], [32, 22], [41, 11], [54, 15], [56, 32]] as const; if (pieno) p.forma(q, '#e2334a', { piatto: true, morbido: true, w: 5 }); else p.morbida([...q, q[0]], { w: 5 }); }, 4);
export const iconcina = (n: 'pausa' | 'indietro' | 'ingranaggio' | 'gira'): HTMLCanvasElement => disegno(64, 64, (p) => {
  if (n === 'pausa') p.linea([[22, 12], [22, 52]], { w: 11 }).linea([[43, 12], [43, 52]], { w: 11 });
  else if (n === 'indietro') p.linea([[54, 32], [12, 33]], { w: 8 }).linea([[29, 13], [11, 33], [30, 52]], { w: 8 });
  else if (n === 'gira') { p.arco(32, 34, 20, 20, -0.4, 4.9, { w: 7 }); p.linea([[38, 4], [40, 17], [27, 20]], { w: 7 }); }
  else { p.tondo(32, 32, 14, 14, { w: 7 }); for (let i = 0; i < 8; i++) { const a = (i / 8) * 6.283; p.linea([[32 + Math.cos(a) * 19, 32 + Math.sin(a) * 19], [32 + Math.cos(a) * 28, 32 + Math.sin(a) * 28]], { w: 8 }); } }
}, 3);

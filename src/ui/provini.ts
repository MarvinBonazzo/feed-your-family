/** Le figurine del negozio: gli stessi accessori che si vedono in volo, ma disegnati su un foglietto. */
import type { Ago } from '../vista/ago';
import { Penna, type P } from '../vista/penna';
import { SCIE } from '../vista/scia';
import type { Capo } from '../vista/vestiti';
import type { Testi } from '../testi';
import { Foglio } from '../vista/mondo/foglio';
import { el } from './base';

type N3 = readonly [number, number, number];
const N = '#17151a', LATO = 168, INCLINA = 0.42, CO = Math.cos(INCLINA), SE = Math.sin(INCLINA);
/** Un ago finto che cuce sul foglio: vista da dietro e un po' dall'alto. */
class AgoFoglio {
  tempo = 0.6;
  readonly p: Penna;
  constructor(t: CanvasRenderingContext2D, private k: number, private cx: number, private cy: number) { this.p = new Penna(t, 7, 3, N, 0.8); }
  private q(v: readonly N3[]): P[] { return v.map(([x, y, z]) => [this.cx + x * this.k, this.cy - (y * CO - z * SE) * this.k] as P); }
  f(v: readonly N3[], c: string, o: { w?: number; bordo?: string | null; morbida?: boolean } = {}): this { const q = this.q(v); this.p.pieno(q, c, { morbido: !!o.morbida }); if (o.bordo !== null) { const w = Math.max(2.2, (o.w ?? 0.03) * this.k); if (o.morbida) this.p.morbida([...q, q[0]], { w, c: o.bordo ?? N }); else this.p.linea(q, { w, c: o.bordo ?? N, chiuso: true }); } return this; }
  l(v: readonly N3[], w: number | ((u: number) => number), c = N, o: { morbida?: boolean; alfa?: number } = {}): this {
    const q = this.q(v);
    if (typeof w === 'number') { if (o.morbida === false) this.p.linea(q, { w: Math.max(1.6, w * this.k), c, alfa: o.alfa }); else this.p.morbida(q, { w: Math.max(1.6, w * this.k), c, alfa: o.alfa }); }
    else for (let i = 0; i + 1 < q.length; i++) this.p.linea([q[i], q[i + 1]], { w: w((i + 0.5) / (q.length - 1)) * this.k, c, trema: 0.3 });
    return this;
  }
  o(x: number, y: number, z: number, rx: number, ry: number, c: string | null, o: { w?: number; bordo?: string | null; piatto?: boolean; n?: number } = {}): this {
    const n = o.n ?? 14, v: N3[] = Array.from({ length: n }, (_, i) => { const a = (i / n) * 6.283; return o.piatto ? [x + Math.cos(a) * rx, y, z + Math.sin(a) * ry] : [x + Math.cos(a) * rx, y + Math.sin(a) * ry, z]; });
    if (c) return this.f(v, c, { ...o, morbida: true });
    this.p.linea(this.q(v), { w: Math.max(1.8, (o.w ?? 0.03) * this.k), c: o.bordo ?? N, chiuso: true }); return this;
  }
  nastro(x: number, y: number, lungo: number, w: number, c: string, o: { fase?: number; righe?: string; largo?: number } = {}): this {
    const n = 7, v: N3[] = Array.from({ length: n }, (_, i) => { const u = i / (n - 1), a = this.tempo * 9 - u * 5 + (o.fase ?? 0); return [x + Math.sin(a) * 0.11 * u + (o.largo ?? 0) * u, y + Math.sin(a * 0.8 + 1) * 0.07 * u - u * u * 0.1, 0.02 + u * lungo]; });
    this.l(v, w + 0.045).l(v, w, c);
    if (o.righe) for (let i = 1; i < n - 1; i++) { const [px, py, pz] = v[i]; this.l([[px - w * 0.45, py, pz], [px + w * 0.45, py, pz]], w * 0.36, o.righe, { morbida: false }); }
    return this;
  }
}
const ali = (k = 1): N3[] => [[-0.95 * k, 0.1, 0.08], [-0.62 * k, 0.3, 0.02], [-0.28 * k, 0.17, 0], [0, 0, 0], [0.28 * k, 0.17, 0], [0.62 * k, 0.3, 0.02], [0.95 * k, 0.1, 0.08]];
const fatti = new Map<string, string>();
/** l'immagine di un articolo; si disegna una volta sola */
export function provino(c: Capo): HTMLImageElement {
  let u = fatti.get(c.id);
  if (!u) {
    const tela = el('canvas', { width: LATO, height: LATO }), t = tela.getContext('2d')!;
    if (c.arredo) { const k = Math.min(148 / c.arredo.w, 140 / c.arredo.h), h = c.arredo.h * k, w = c.arredo.w * k; t.translate((LATO - w) / 2, (LATO - h) / 2); c.arredo.disegna(new Foglio(t, (100 * c.arredo.w) / c.arredo.h, h, c.arredo.h, 5, (s) => s)); }
    else {
      const testa = c.parte === 'testa' || c.parte === 'occhi', k = testa ? 205 : c.parte === 'schiena' || c.parte === 'collo' ? 112 : 82, a = new AgoFoglio(t, k, LATO / 2, testa ? 134 : c.parte === 'collo' ? 62 : c.parte === 'schiena' ? 104 : 84), v = ali(), as = c.aspetto ?? {}, col = as.colore ?? N, w = (as.spessore ?? 0.135) * (testa ? 0.95 : 1);
      if (c.scia) { const cc = SCIE[c.scia]; cc.forEach((s, i) => { a.l([[(i - 2.5) * 0.09, 0, 0.05], [(i - 2.5) * 0.12 + 0.05, -0.1, 0.7], [(i - 2.5) * 0.16 - 0.08, 0.02, 1.4], [(i - 2.5) * 0.2, -0.06, 2.2]], 0.1, s); }); }
      if (c.parte === 'battito') for (const d of [-0.26, 0.26, 0.5]) a.l(v.map(([x, y, z]) => [x * 0.96, y + d * Math.abs(x) * 1.1, z] as N3), 0.05, '#b9b4c2');
      if (c.parte === 'mossa') { const n = 26, g: N3[] = Array.from({ length: n }, (_, i) => { const u = i / (n - 1); return [Math.sin(u * 9 + c.id.length) * (0.75 - u * 0.4), Math.cos(u * 9 + c.id.length) * 0.5 - 0.08, 0.2 + u * 1.2] as N3; }); a.l(g, 0.035, '#e2334a'); }
      a.l(v, w + 0.07, '#ffffff');
      const cc = as.tratto === 'arcobaleno' ? ['#e8483f', '#f2cf32', '#3aa66a', '#3d7fd6'] : null;
      if (cc) cc.forEach((s, i) => a.l(v.map(([x, y, z]) => [x, y + (1.5 - i) * 0.05, z] as N3), 0.055, s));
      else if (as.tratto === 'doppio') a.l(v.map(([x, y, z]) => [x, y + 0.05, z] as N3), 0.05, col).l(v.map(([x, y, z]) => [x, y - 0.05, z] as N3), 0.05, col);
      else if (as.tratto === 'punti') for (let i = 0; i < 6; i++) for (let j = 0; j < 3; j++) { const u = j / 3, [p, q] = [v[i], v[i + 1]]; a.o(p[0] + (q[0] - p[0]) * u, p[1] + (q[1] - p[1]) * u, 0, 0.05, 0.05, col, { bordo: null }); }
      else { if (as.tratto === 'neon') a.l(v, w * 2, col, { alfa: 0.3 }); a.l(v, w, col); if (as.tratto === 'neon') a.l(v, w * 0.4, '#ffffff'); if (as.tratto === 'gesso') a.l(v, w * 0.35, '#e8ecf4', { alfa: 0.7 }); }
      c.cuci?.(a as unknown as Ago);
    }
    fatti.set(c.id, (u = tela.toDataURL('image/png')));
  }
  return el('img', { src: u, alt: '', width: LATO, height: LATO, draggable: false });
}
export type ParteNome = keyof Testi['negozio']['parti'];

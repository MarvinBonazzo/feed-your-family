/** I disegnini dei poteri e degli indicatori: foglietti da 100 per 100, stessa mano incerta di tutto il resto. */
import type { CartaId } from '../gioco/poteri';
import { Foglio } from '../vista/mondo/foglio';
import { NERO } from '../vista/penna';
import { el } from './base';

const N = NERO, { sin, cos, PI } = Math;
/** la V che vola, vista da dietro */
export const vola = (f: Foglio, x: number, y: number, k: number, c = N, w = 2.6): Foglio => f.m([x - 40 * k, y - 4 * k, x - 27 * k, y - 17 * k, x - 12 * k, y - 11 * k, x, y + 6 * k, x + 12 * k, y - 11 * k, x + 27 * k, y - 17 * k, x + 40 * k, y - 4 * k], { c, w });
export const verme = (f: Foglio, x: number, y: number, k: number, c = '#ff8fa8'): Foglio => {
  const pp = [x - 26 * k, y + 8 * k, x - 14 * k, y - 9 * k, x, y + 6 * k, x + 13 * k, y - 8 * k, x + 24 * k, y - 2 * k];
  return f.m(pp, { c: N, w: 6.2 * k }).m(pp, { c, w: 4.2 * k }).x(x + 25 * k, y - 5 * k, 2 * k, N);
};
const raggi = (f: Foglio, x: number, y: number, a: number, b: number, n: number, c: string, w = 1.4): Foglio => { for (let i = 0; i < n; i++) { const q = (i / n) * PI * 2 + 0.3; f.l([x + cos(q) * a, y + sin(q) * a, x + cos(q) * b, y + sin(q) * b], { c, w }); } return f; };
const stella = (f: Foglio, x: number, y: number, r: number, c: string): Foglio => { const v: number[] = []; for (let i = 0; i < 10; i++) { const a = -PI / 2 + (i * PI) / 5, q = i % 2 ? r * 0.45 : r; v.push(x + cos(a) * q, y + sin(a) * q); } return f.f(v, c, { piatto: true }); };
const D: Record<CartaId, (f: Foglio) => unknown> = {
  calamita: (f) => { f.f([24, 14, 24, 54, 34, 76, 50, 83, 66, 76, 76, 54, 76, 14, 59, 14, 59, 52, 50, 64, 41, 52, 41, 14], '#e2334a').r(24, 13, 17, 14, '#ffffff', { piatto: true }).r(59, 13, 17, 14, '#ffffff', { piatto: true }); },
  scudo: (f) => { f.fm([54, 8, 26, 30, 20, 62, 34, 78, 58, 66, 74, 38], '#9fd4f5').m([30, 94, 34, 74, 54, 32]).l([38, 58, 27, 54]).l([44, 46, 60, 48]).l([38, 66, 54, 62]); },
  stormo: (f) => { vola(f, 50, 34, 0.95); vola(f, 28, 66, 0.55, '#4a4560', 2); vola(f, 74, 70, 0.55, '#4a4560', 2); },
  fenice: (f) => { f.fm([50, 94, 22, 72, 24, 46, 34, 54, 36, 22, 50, 6, 56, 30, 66, 24, 78, 56, 74, 78], '#ff8a2b').fm([50, 92, 38, 76, 44, 58, 50, 46, 60, 62, 62, 78], '#ffd84d', { piatto: true }); vola(f, 50, 74, 0.36); },
  vento: (f) => { f.m([6, 34, 40, 30, 66, 34, 72, 20, 60, 13, 53, 23], { w: 2.2, c: '#3aa79d' }).m([12, 52, 50, 48, 86, 52, 93, 38, 81, 31, 74, 41], { w: 2.4, c: '#2f8a83' }).m([8, 70, 36, 68, 58, 71, 63, 84, 52, 89, 46, 81], { w: 2.2, c: '#3aa79d' }); },
  attimo: (f) => { f.o(50, 54, 33, 33, '#e8e2fb').l([50, 54, 50, 32], { w: 1.8 }).l([50, 54, 64, 60], { w: 1.8 }).x(50, 54, 3, N).r(43, 8, 14, 10, '#8f7fd6'); raggi(f, 50, 54, 27, 31, 8, N, 1); },
  inchiostro: (f) => { f.f([28, 40, 72, 40, 80, 88, 20, 88], '#3f63c4').r(36, 22, 28, 18, '#ffffff', { piatto: true }).fm([12, 90, 30, 83, 50, 92, 74, 85, 90, 92, 50, 97], '#24308a', { piatto: true }).x(84, 30, 4, '#24308a').x(76, 16, 2.6, '#24308a'); },
  brodo: (f) => { f.fm([12, 50, 88, 50, 76, 82, 50, 90, 24, 82], '#ffd84d').o(50, 50, 38, 8, '#f0a63c', { piatto: true }).m([36, 38, 30, 28, 40, 20, 34, 8], { c: '#8d8894' }).m([54, 38, 48, 28, 58, 20, 52, 8], { c: '#8d8894' }).m([72, 38, 66, 28, 76, 20, 70, 8], { c: '#8d8894' }); },
  becco: (f) => { f.f([14, 26, 88, 44, 30, 52], '#ffc42e').f([20, 84, 84, 56, 28, 56], '#ff9f2e'); verme(f, 62, 50, 0.7); },
  dorata: (f) => { verme(f, 48, 56, 1.35, '#ffcf3d'); raggi(f, 48, 52, 38, 47, 9, '#e8a01e', 1.6); },
  ossa: (f) => { f.fm([22, 78, 12, 72, 16, 62, 26, 64, 66, 26, 64, 15, 74, 11, 80, 20, 90, 24, 86, 34, 76, 34, 36, 74, 38, 84, 28, 90], '#ffffff', { piatto: true }).m([12, 30, 24, 24, 36, 30], { c: '#8d8894' }).m([18, 44, 28, 39, 38, 44], { c: '#8d8894' }); },
  sangue: (f) => { f.fm([50, 8, 78, 52, 70, 80, 50, 90, 30, 80, 22, 52], '#7fc8f0').l([40, 42, 40, 76], { w: 1.3, c: '#ffffff' }).l([28, 58, 72, 58], { w: 1.3, c: '#ffffff' }).l([34, 46, 66, 72], { w: 1.3, c: '#ffffff' }).l([66, 46, 34, 72], { w: 1.3, c: '#ffffff' }); },
  carta: (f) => { f.f([20, 26, 66, 26, 66, 90, 20, 90], '#ffffff', { piatto: true }).f([28, 18, 74, 18, 74, 82, 28, 82], '#ffffff', { piatto: true }).f([36, 10, 70, 10, 82, 24, 82, 74, 36, 74], '#fff3bd', { piatto: true }).l([70, 10, 70, 24, 82, 24]).l([44, 38, 74, 38], { c: '#8fb4e8' }).l([44, 50, 74, 50], { c: '#8fb4e8' }).l([44, 62, 66, 62], { c: '#8fb4e8' }); },
  fame: (f) => { f.o(50, 50, 38, 38, '#ffffff', { piatto: true }).o(50, 50, 25, 25).l([26, 18, 26, 84], { w: 2 }).l([20, 16, 20, 36, 32, 36, 32, 16]).l([74, 84, 74, 16, 82, 30, 80, 50, 74, 52], { w: 2 }); },
  eco: (f) => { vola(f, 26, 58, 0.5); f.arco(34, 56, 20, 24, -0.3, 0.3, { c: '#3f63c4', w: 1.8 }).arco(34, 56, 35, 36, -0.3, 0.3, { c: '#3f63c4', w: 1.6 }).arco(34, 56, 50, 48, -0.3, 0.3, { c: '#3f63c4', w: 1.3 }); },
  fortuna: (f) => { for (const [x, y] of [[36, 32], [64, 32], [36, 60], [64, 60]]) f.cuore(x, y, 16, '#5fb86a'); f.m([51, 50, 54, 76, 66, 95], { c: '#2f7a45', w: 2 }); },
  zampe: (f) => { f.m([34, 6, 36, 40, 26, 62, 14, 66], { w: 2 }).m([36, 40, 40, 66, 34, 76], { w: 2 }).m([36, 40, 52, 58, 56, 72], { w: 2 }); verme(f, 48, 82, 1.2); },
  botto: (f) => { f.f([32, 46, 64, 40, 70, 86, 38, 92], '#e2334a').l([35, 60, 66, 55], { c: '#ffd84d', w: 2.4 }).m([48, 43, 46, 28, 58, 22], { w: 1.4 }); stella(f, 64, 18, 14, '#ffd84d'); },
  vortice: (f) => { f.m([50, 50, 58, 44, 62, 54, 50, 64, 36, 54, 40, 34, 60, 28, 80, 44, 76, 72, 50, 86, 20, 72, 14, 40, 32, 14], { c: '#ff4f8b', w: 2.4 }); verme(f, 78, 18, 0.6); verme(f, 20, 90, 0.6); },
  uovo: (f) => { f.fm([50, 6, 78, 46, 76, 74, 50, 92, 24, 74, 22, 46], '#b9c4d6').m([36, 32, 30, 52, 34, 66], { c: '#ffffff', w: 2 }).x(62, 40, 2.4, N).x(66, 62, 2.4, N).x(44, 78, 2.4, N); },
  artificio: (f) => { raggi(f, 38, 40, 9, 30, 12, '#e2334a', 1.8); raggi(f, 70, 64, 7, 23, 11, '#3f7be0', 1.8); raggi(f, 72, 20, 5, 14, 9, '#ffb01f', 1.6); f.m([38, 96, 40, 80, 38, 68], { c: '#8d8894' }); },
  eterno: (f) => { f.l([26, 8, 74, 8], { w: 2 }).l([26, 92, 74, 92], { w: 2 }).f([30, 9, 70, 9, 54, 50, 70, 91, 30, 91, 46, 50], '#efeaff', { piatto: true }).f([36, 24, 64, 24, 51, 48], '#ffd84d', { piatto: true }).o(50, 78, 12, 8, '#ffd84d', { piatto: true }); },
  uragano: (f) => { f.r(16, 12, 68, 76, '#dff3f8', { piatto: true }).l([50, 12, 50, 88], { w: 1.6 }).l([16, 50, 84, 50], { w: 1.6 }).m([4, 30, 34, 26, 62, 34, 96, 26], { c: '#2f8a83', w: 2.4 }).m([4, 66, 36, 72, 64, 62, 96, 70], { c: '#2f8a83', w: 2.4 }); },
  banchetto: (f) => { f.o(50, 74, 42, 11, '#ffffff', { piatto: true }).f([24, 72, 30, 50, 70, 50, 76, 72], '#ffffff', { piatto: true }).f([34, 50, 38, 32, 62, 32, 66, 50], '#ffd9e2', { piatto: true }); verme(f, 44, 22, 0.62); verme(f, 62, 24, 0.62, '#ffcf3d'); },
};
export function foglietto(lato: number, come: (f: Foglio) => unknown, seme = 3, metri = 1.7, largo = 1): HTMLCanvasElement {
  const c = el('canvas', { width: Math.round(lato * largo), height: lato, 'aria-hidden': 'true' });
  come(new Foglio(c.getContext('2d')!, 100 * largo, lato, metri, seme, (s) => s));
  return c;
}
export const potere = (id: CartaId, lato = 200): HTMLCanvasElement => foglietto(lato, D[id], id.length * 7 + 3);
export const vermino = (lato = 64): HTMLCanvasElement => foglietto(lato, (f) => verme(f, 48, 52, 1.7), 5);
export const gettoneFatto = (lato = 64): HTMLCanvasElement => foglietto(lato, (f) => { f.o(50, 50, 40, 40, '#ffcf3d', { piatto: true, w: 2 }); vola(f, 50, 56, 0.62, N, 2.2); }, 2);
/** un piccolo a becco aperto, o sazio */
export const piccolo = (sazio: boolean, c: string, lato = 96): HTMLCanvasElement => foglietto(lato, (f) => {
  f.m([10, 52, 22, 36, 38, 42, 50, 62, 62, 42, 78, 36, 90, 52], { c: sazio ? c : '#b9b4c2', w: 3.4 });
  f.x(43, 47, 3.4, sazio ? N : '#a7a2b0').x(58, 47, 3.4, sazio ? N : '#a7a2b0');
  if (sazio) f.m([44, 60, 50, 64, 57, 60], { c: '#e2334a', w: 1.8 }).cuore(80, 20, 9); else f.f([43, 58, 58, 58, 50, 74], '#ffffff', { piatto: true, w: 1.2 });
}, 9);

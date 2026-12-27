/** Capelli e vestiti di partenza: semplici, da disegno delle elementari. */
import { tinta, type CapoVestito, type Sesso } from './atlante';
import type { Attrezzi } from '../omino';

const SCURO = '#2a2024';
/** Lui: tre ciuffi dritti sulla testa. */
export const capelliLui = (c = SCURO) => (a: Attrezzi): void => {
  a.tornio([[1.06, 0.02, c], [1.0, 0.42, c], [0.74, 0.78, c], [0.36, 1.0, c], [0, 1.08, c]], { inclina: -0.62, arco: 1 });
  a.tornio([[0.86, -0.66, c], [1.03, -0.3, c], [1.06, 0.1, c]], { arco: 0.5 });
  if (a.copre) return;
  a.ciuffo([a.T(-0.1, 1.0, 0.1), a.T(-0.34, 1.4, 0.0), a.T(-0.62, 1.52, -0.1)], 0.055, c, 0.3);
  a.ciuffo([a.T(0.05, 1.04, 0.05), a.T(0.06, 1.5, -0.08), a.T(-0.08, 1.78, -0.15)], 0.06, c, 0.3);
  a.ciuffo([a.T(0.2, 1.0, 0.05), a.T(0.44, 1.38, -0.05), a.T(0.7, 1.46, -0.12)], 0.055, c, 0.3);
};
/** Lei: coda alta che frusta l'aria, e l'elastico rosso. */
export const capelliLei = (c = SCURO, elastico = '#e2334a') => (a: Attrezzi): void => {
  a.tornio([[1.07, -0.18, c], [1.08, 0.25, c], [0.88, 0.7, c], [0.45, 1.0, c], [0, 1.09, c]], { inclina: -0.55 });
  a.tornio([[0.86, -0.66, c], [1.04, -0.3, c], [1.07, 0.1, c]], { arco: 0.5 });
  const q = a.catena, r = a.T(0, 0.86, -0.78);
  // la coda vive nel mondo, non nella testa: si riporta indietro il punto d'attacco
  const [ix, iy, iz] = a.mondo(0, 0.86, -0.78), [ox, oy, oz] = a.mondo(0, 0, 0);
  q.palla = [ox, oy, oz, 0.235];
  q.passo(ix, iy, iz, a.dt, ix - ox, -0.35, iz - oz);
  const pp = [r]; for (let i = 1; i < q.n; i++) pp.push(a.pv(q.p[i * 3], q.p[i * 3 + 1], q.p[i * 3 + 2]));
  a.ciuffo(pp, 0.175, c, 0.22, false);
  a.ciuffo([a.T(-0.24, 0.92, -0.84), r, a.T(0.24, 0.92, -0.84)], 0.08, elastico, 1, false);
  a.ciuffo([a.T(0.0, 1.0, 0.45), a.T(-0.4, 0.72, 0.74), a.T(-0.74, 0.3, 0.66)], 0.05, c, 0.5);
  a.ciuffo([a.T(0.0, 1.0, 0.45), a.T(0.42, 0.74, 0.74), a.T(0.78, 0.36, 0.62)], 0.05, c, 0.5);
};
const cuore = (x: number, y: number, r: number): [number, number][] => [[x, y + r], [x - r, y - r * 0.1], [x - r * 0.55, y - r * 0.8], [x, y - r * 0.3], [x + r * 0.55, y - r * 0.8], [x + r, y - r * 0.1]];

export const BASE: Record<Sesso, readonly CapoVestito[]> = {
  m: [
    { id: 'm_mutande_base', parte: 'mutande', forme: { bacino: { largo: 0.3, su: 0.42, giu: 0.15 } }, dipingi: (z) => { for (const q of ['bacinoD', 'bacinoA'] as const) z(q, (p, w, h) => { tinta(p, w, h, '#ffffff'); for (let i = 0; i < 9; i++) p.pieno(cuore(22 + (i % 5) * 38 + (i > 4 ? 18 : 0), 46 + Math.floor(i / 5) * 42, 11), '#e2334a', { morbido: true }); p.linea([[0, 16], [w, 18]], { w: 9, c: '#e2334a' }); }); } },
    { id: 'm_pantaloni_base', parte: 'pantaloni', forme: { gamba: { su: 0.165, giu: 0.125, lunga: 0.96 }, bacino: { largo: 0.29, su: 0.36, giu: 0.1 } }, dipingi: (z) => { for (const q of ['gambaS', 'gambaD', 'bacinoD', 'bacinoA'] as const) z(q, (p, w, h) => { tinta(p, w, h, '#4d6fb3', { angolo: -1.4 }); if (q === 'bacinoD') { p.linea([[24, 48], [70, 48], [68, 92], [47, 104], [26, 92]], { w: 4, c: '#22325c', chiuso: true }); p.linea([[122, 48], [168, 48], [166, 92], [145, 104], [124, 92]], { w: 4, c: '#22325c', chiuso: true }); } if (q.startsWith('gamba')) p.linea([[w * 0.5, 0], [w * 0.5, h]], { w: 3, c: '#2f477f', trema: 2 }); }); } },
    { id: 'm_maglia_base', parte: 'maglia', forme: { busto: { spalle: 0.37, fianco: 0.21, vita: 0.03, orlo: 0.31, lunga: 0.05 }, manica: { su: 0.15, giu: 0.15, lunga: 0.4 } }, dipingi: (z) => { for (const q of ['bustoD', 'bustoA', 'manicaS', 'manicaD'] as const) z(q, (p, w, h) => { tinta(p, w, h, '#ffd23f'); if (q === 'bustoD') p.scritta('9', w / 2, h * 0.66, 120, { c: '#17151a', centro: true }); }); } },
    { id: 'm_scarpe_base', parte: 'scarpe', forme: { scarpa: { largo: 0.105, alta: 0.05, suola: 0.022, colSuola: '#ffffff' } }, dipingi: (z) => { for (const q of ['scarpa', 'scarpaSu'] as const) z(q, (p, w, h) => { tinta(p, w, h, '#d8372f'); if (q === 'scarpa') for (let i = 0; i < 3; i++) p.linea([[18, 40 + i * 20], [w - 18, 36 + i * 20]], { w: 6, c: '#fff' }); }); } },
    { id: 'm_giacca_base', parte: 'giacca', forme: { busto: { spalle: 0.42, fianco: 0.25, vita: 0.02, orlo: 0.37, lunga: 0.1, collo: '#2f8f5b' }, manica: { su: 0.165, giu: 0.13, lunga: 0.94 } }, dipingi: (z) => { for (const q of ['bustoD', 'bustoA', 'manicaS', 'manicaD'] as const) z(q, (p, w, h) => { tinta(p, w, h, '#37a869'); if (q === 'bustoA') { p.pieno([[w * 0.38, 0], [w * 0.62, 0], [w * 0.56, h], [w * 0.44, h]], '#ffd23f'); p.linea([[w * 0.38, 0], [w * 0.44, h]], { w: 6 }); p.linea([[w * 0.62, 0], [w * 0.56, h]], { w: 6 }); } if (q === 'bustoD') { p.linea([[18, 62], [w - 18, 66]], { w: 5, c: '#1f6b41' }); p.linea([[w / 2, 66], [w / 2 + 3, h]], { w: 4, c: '#1f6b41' }); } if (q.startsWith('manica')) p.linea([[0, h - 30], [w, h - 30]], { w: 5, c: '#1f6b41' }); }); } },
  ],
  f: [
    { id: 'f_mutande_base', parte: 'mutande', forme: { bacino: { largo: 0.29, su: 0.34, giu: 0.07 } }, dipingi: (z) => { for (const q of ['bacinoD', 'bacinoA'] as const) z(q, (p, w, h) => { tinta(p, w, h, '#ffffff'); for (let i = 0; i < 8; i++) p.tondo(20 + (i % 4) * 48 + (i > 3 ? 22 : 0), 44 + Math.floor(i / 4) * 44, 8, 8, { w: 7, c: '#3b7dd8' }); p.linea([[0, 14], [w, 15]], { w: 8, c: '#3b7dd8' }); }); } },
    { id: 'f_pantaloni_base', parte: 'pantaloni', forme: { gonna: { lunga: 0.34, svasa: 0.2 }, bacino: { largo: 0.27, su: 0.4, giu: 0.06 } }, dipingi: (z) => { for (const q of ['gonnaD', 'gonnaA', 'bacinoD', 'bacinoA'] as const) z(q, (p, w, h) => { tinta(p, w, h, '#3f63c4', { angolo: -1.5 }); if (q.startsWith('gonna')) { for (let i = 1; i < 6; i++) p.linea([[w * (0.5 + (i - 3) * 0.1), 30], [w * (i / 6), h]], { w: 4, c: '#22397c' }); p.linea([[0, h - 26], [w, h - 26]], { w: 7, c: '#ffffff' }); } }); } },
    { id: 'f_maglia_base', parte: 'maglia', forme: { busto: { spalle: 0.33, fianco: 0.2, vita: 0.055, orlo: 0.29, lunga: 0.0 }, manica: { su: 0.13, giu: 0.13, lunga: 0.3 } }, dipingi: (z) => { for (const q of ['bustoD', 'bustoA', 'manicaS', 'manicaD'] as const) z(q, (p, w, h) => { tinta(p, w, h, '#ffffff'); for (let i = 0; i < 9; i++) p.linea([[0, 14 + i * 30], [w, 16 + i * 30]], { w: 11, c: '#e2334a' }); }); } },
    { id: 'f_scarpe_base', parte: 'scarpe', forme: { scarpa: { largo: 0.095, alta: 0.04, suola: 0.02, colSuola: '#ffffff' } }, dipingi: (z) => { for (const q of ['scarpa', 'scarpaSu'] as const) z(q, (p, w, h) => { tinta(p, w, h, '#ffd23f'); if (q === 'scarpa') p.linea([[10, 50], [w - 10, 50]], { w: 8, c: '#17151a' }); }); } },
    { id: 'f_giacca_base', parte: 'giacca', forme: { busto: { spalle: 0.37, fianco: 0.23, vita: 0.045, orlo: 0.33, lunga: 0.03, collo: '#c22d6e' }, manica: { su: 0.145, giu: 0.115, lunga: 0.94 } }, dipingi: (z) => { for (const q of ['bustoD', 'bustoA', 'manicaS', 'manicaD'] as const) z(q, (p, w, h) => { tinta(p, w, h, '#f0559a'); if (q === 'bustoA') { p.pieno([[w * 0.36, 0], [w * 0.64, 0], [w * 0.55, h], [w * 0.45, h]], '#ffffff'); for (let i = 0; i < 6; i++) p.linea([[w * 0.42, 20 + i * 44], [w * 0.58, 21 + i * 44]], { w: 10, c: '#e2334a' }); p.linea([[w * 0.36, 0], [w * 0.45, h]], { w: 6 }); p.linea([[w * 0.64, 0], [w * 0.55, h]], { w: 6 }); } if (q === 'bustoD') { p.linea([[16, 58], [w - 16, 60]], { w: 5, c: '#a3245c' }); p.linea([[w * 0.3, 60], [w * 0.34, h]], { w: 4, c: '#a3245c' }); p.linea([[w * 0.7, 60], [w * 0.66, h]], { w: 4, c: '#a3245c' }); } }); } },
  ],
};
/** dal più interno al più esterno, togliendo quelli persi: `capi` = quanti ne restano su cinque */
export function addosso(sesso: Sesso, scelti: readonly CapoVestito[], capi = 5): CapoVestito[] {
  const ordine = ['mutande', 'pantaloni', 'maglia', 'scarpe', 'giacca'] as const;
  void sesso;
  return ordine.slice(0, capi).map((o) => scelti.find((c) => c.parte === o)!).filter(Boolean);
}

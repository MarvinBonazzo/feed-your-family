/** Ogni potere si vede addosso a chi vola, e più è alto il grado più si vede. */
import type { Ago } from './ago';
import type { CartaId, Gradi } from '../gioco/poteri';
import type { V3 } from './tratti';
const { sin, cos, PI, min, floor } = Math, N = '#17151a';
/** che colore ha ogni potere: carte, raggi, anelli */
export const TINTE: Record<CartaId, string> = { calamita: '#ff4f8b', scudo: '#3f9fe0', stormo: '#4a4560', fenice: '#ff7a1f', vento: '#5fc9c0', attimo: '#8f7fd6', inchiostro: '#24308a', brodo: '#e8a03a', becco: '#ffc42e', dorata: '#ffb300', ossa: '#8fb0c8', sangue: '#2f7be0', carta: '#c9a878', fame: '#e2574a', eco: '#9a5fe0', fortuna: '#3aa66a', zampe: '#d8743a', botto: '#ff3d5a', vortice: '#d63fb0', uovo: '#ffd27a', artificio: '#ff5fa0', eterno: '#5f6fe8', uragano: '#2fa8a0', banchetto: '#e8902a' };
const su = (p: V3, y: number): V3 => [p[0], p[1] + y, p[2]];
const COME: Record<CartaId, (a: Ago, g: number) => void> = {
  // una calamita a ferro di cavallo tenuta davanti, che tira righe rosa
  calamita: (a, g) => {
    const k = 0.75 + g * 0.17, y = 0.3, F = (l: number): [number, number, number][] => [[l * 0.13 * k, y + 0.2 * k, -0.1], [l * 0.15 * k, y + 0.06 * k, -0.1], [l * 0.1 * k, y - 0.05 * k, -0.1], [0, y - 0.09 * k, -0.1]];
    for (const l of [-1, 1]) { a.l(F(l), 0.105 * k, N, { avanti: 0.07 }).l(F(l), 0.07 * k, '#e2334a', { avanti: 0.085 }).l([[l * 0.13 * k, y + 0.2 * k, -0.1], [l * 0.137 * k, y + 0.15 * k, -0.1]], 0.07 * k, '#ffffff', { avanti: 0.1, morbida: false }); }
    for (let i = 0; i < g + 1; i++) { const u = (a.tempo * 0.9 + i / (g + 1)) % 1, q = 1.15 - u * 0.95; a.l([[-q * 0.8, y + 0.1 + q * 0.42, -0.2], [0, y + 0.18 + q * 0.62, -0.2], [q * 0.8, y + 0.1 + q * 0.42, -0.2]], 0.045, TINTE.calamita, { alfa: sin(u * PI) }); }
  },
  scudo: () => {},
  stormo: () => {},
  fenice: (a, g) => { for (let i = 0; i < 2 + g; i++) { const k = i - (1 + g) / 2, o = sin(a.tempo * 8 + i * 1.7) * 0.06; a.l([[0, 0, 0.12], [k * 0.09 + o, -0.02, 0.36], [k * 0.17 + o * 2, 0.03, 0.55 + g * 0.08]], (u) => 0.1 * (1 - u * 0.75), i % 2 ? '#ffb52e' : '#ff5a1f', { avanti: 0.01 }); } },
  vento: (a, g) => { for (const l of [-1, 1]) for (let i = 0; i < g; i++) { const f = a.tempo * 5 + i * 2.1, p = a.ala(l, 2.2 + i * 0.6), v: V3[] = Array.from({ length: 7 }, (_, j) => { const q = f + j * 0.7, r = 0.1 + j * 0.02; return [p[0] + cos(q) * r, p[1] + sin(q) * r, p[2] + j * 0.05]; }); a.libero(v, 0.022, TINTE.vento, { alfa: 0.85 }); } },
  attimo: (a, g) => { const r = 0.2 + g * 0.05; a.o(0, 0.42, 0.05, r, r, null, { w: 0.03, bordo: TINTE.attimo }); a.l([[0, 0.42, 0.05], [sin(a.tempo * 2) * r * 0.75, 0.42 + cos(a.tempo * 2) * r * 0.75, 0.05]], 0.03, TINTE.attimo, { morbida: false }).l([[0, 0.42, 0.05], [sin(a.tempo * 0.4) * r * 0.5, 0.42 + cos(a.tempo * 0.4) * r * 0.5, 0.05]], 0.035, TINTE.attimo, { morbida: false }); },
  // gocce d'inchiostro che cadono dalle ali
  inchiostro: (a, g) => {
    const n = 3 + g * 2;
    for (let i = 0; i < n; i++) {
      const u = (a.tempo * 0.95 + i * 0.37) % 1, p = a.ala(i % 2 ? 1 : -1, 0.8 + ((i * 1.3) % 2.9)), c = ['#2f49d8', '#e2334a', '#1f9e8a', '#8a3fd0'][i % (g + 1)], w = 0.075 + g * 0.018;
      a.libero([su(p, -0.04 - u * 0.1), su(p, -0.04 - u * 0.62)], (q) => w * (0.25 + q * 0.75) * (1 - u * 0.4), c, { avanti: 0.05, alfa: 1 - u * u, morbida: false });
      a.libero([su(p, -0.04 - u * 0.6), su(p, -0.07 - u * 0.62)], w * 1.5 * (1 - u * 0.4), c, { avanti: 0.055, alfa: 1 - u * u, morbida: false });
    }
  },
  // una scodella che fuma, in equilibrio sulla schiena
  brodo: (a, g) => {
    const k = 0.8 + g * 0.16, d = sin(a.tempo * 3) * 0.02;
    a.f([[-0.2 * k, 0.17 + d, 0.06], [0.2 * k, 0.17 - d, 0.06], [0.14 * k, 0.05, 0.06], [-0.14 * k, 0.05, 0.06]], '#fdfcf8', { avanti: 0.09 }).l([[-0.19 * k, 0.165 + d, 0.06], [0.19 * k, 0.165 - d, 0.06]], 0.05, TINTE.brodo, { avanti: 0.12, morbida: false });
    for (let i = 0; i < g + 1; i++) { const u = (a.tempo * 0.55 + i / (g + 1)) % 1, x = (i - g / 2) * 0.13; a.l([0, 1, 2, 3].map((j) => [x + sin(u * 6 + j * 1.3) * 0.05, 0.22 + u * 0.34 + j * 0.09, 0.05] as [number, number, number]), 0.045, TINTE.brodo, { alfa: sin(u * PI) }); }
  },
  // un beccone giallo che si apre e si chiude, tanto grande da vedersi anche da dietro
  becco: (a, g) => {
    const k = 0.8 + g * 0.18, o = (0.5 + 0.5 * sin(a.tempo * 7)) * 0.06 * k, y = 0.1;
    a.f([[-0.1 * k, y, -0.12], [0.1 * k, y, -0.12], [0.02 * k, y + 0.34 * k + o, -0.3]], '#ffc42e', { avanti: 0.03, w: 0.03 }).f([[-0.1 * k, y, -0.1], [0.02 * k, y, -0.1], [-0.1 * k - o, y + 0.27 * k, -0.3]], '#f09a1c', { avanti: 0.02, w: 0.03 });
    for (let i = 0; i < g; i++) { const u = (a.tempo * 1.2 + i / g) % 1, q = i * 2.1; a.l([[cos(q) * 0.3, y + 0.55 + u * 0.15, -0.2], [cos(q) * 0.3 + 0.05, y + 0.6 + u * 0.15, -0.2], [cos(q) * 0.3 + 0.1, y + 0.55 + u * 0.15, -0.2]], 0.045, '#ff8fa8', { alfa: sin(u * PI) }); }
  },
  dorata: (a, g) => { for (let i = 0; i < 2 + g; i++) { const q = a.tempo * 1.8 + (i / (2 + g)) * 6.283, x = cos(q) * 0.62, z = sin(q) * 0.42; a.f([[x, 0.17, z], [x + 0.03, 0.11, z], [x + 0.08, 0.1, z], [x + 0.03, 0.08, z], [x, 0.02, z], [x - 0.03, 0.08, z], [x - 0.08, 0.1, z], [x - 0.03, 0.11, z]], '#ffd23d', { w: 0.014, avanti: 0.02 }); } },
  ossa: (a, g) => { for (const l of [-1, 1]) for (let i = 0; i < g; i++) a.libero([a.ala(l, 0.9 + i), a.ala(l, 1.6 + i)], 0.045, '#f4f8fb', { morbida: false, avanti: 0.1 }); },
  sangue: (a, g) => { for (let i = 0; i < 3; i++) { const q = (i / 3) * PI + a.tempo * 0.6, r = 0.07 + g * 0.022; a.l([[cos(q) * r, 0.05 + sin(q) * r, 0.08], [-cos(q) * r, 0.05 - sin(q) * r, 0.08]], 0.026, '#9fdcff', { morbida: false, avanti: 0.12 }); } },
  carta: (a, g) => { for (const l of [-1, 1]) for (let i = 0; i < g; i++) { const p = a.ala(l, 0.8 + i * 1.05), q = a.ala(l, 1.5 + i * 1.05), h = 0.11 * a.u.scala; a.t.piena([su(p, h), su(q, h * 0.8), su(q, -h * 0.5), su(p, -h * 0.4)], '#fffaf0', { avanti: 0.02 }); a.libero([su(p, h), su(q, h * 0.8), su(q, -h * 0.5), su(p, -h * 0.4), su(p, h)], 0.018, '#8a7a5f', { morbida: false, avanti: 0.05 }); } },
  fame: (a, g) => { const o = sin(a.tempo * 9) * 0.04; a.f([[-0.1, 0.05, 0.03], [0.1, 0.05, 0.03], [0.13 + o, 0.03, 0.2 + g * 0.05], [o, 0.02, 0.27 + g * 0.05], [-0.13 + o, 0.03, 0.2 + g * 0.05]], '#ffffff', { avanti: 0.08, w: 0.022 }); for (let i = 0; i < g; i++) a.l([[-0.07 + o * 0.5, 0.045, 0.08 + i * 0.05], [0.07 + o * 0.5, 0.045, 0.08 + i * 0.05]], 0.02, '#e2574a', { avanti: 0.1, morbida: false }); },
  eco: (a, g) => { for (let i = 1; i <= g; i++) for (const l of [-1, 1]) a.libero([0, 1, 2, 3, 4].map((k) => { const p = a.ala(l, min(3.999, k)); return [p[0], p[1] + i * 0.12, p[2] + i * 0.2] as V3; }), 0.07 - i * 0.012, TINTE.eco, { alfa: 0.55 - i * 0.12, avanti: -0.05 }); },
  fortuna: (a, g) => { const n = 4, r = 0.05 + g * 0.012; a.l([[0.14, 0.08, -0.02], [0.17, 0.2, -0.02]], 0.02, '#2f7a45'); for (let i = 0; i < n; i++) { const q = 0.78 + (i / n) * 6.283; a.o(0.17 + cos(q) * r * 1.1, 0.27 + sin(q) * r * 1.1, -0.02, r, r, '#3aa66a', { avanti: 0.08, w: 0.014, n: 7 }); } },
  // zampe lunghe che stringono il mucchio dai due lati
  zampe: (a, g) => {
    for (const l of [-1, 1]) {
      const o = sin(a.tempo * 8 + l) * 0.02, w = 0.045 + g * 0.012, x = l * (0.24 + g * 0.02), y = -0.24 - g * 0.05;
      a.l([[l * 0.1, 0, 0.05], [x + o, -0.1, 0.1], [x + o, y, 0.12]], w + 0.035, N, { avanti: 0.1 }).l([[l * 0.1, 0, 0.05], [x + o, -0.1, 0.1], [x + o, y, 0.12]], w, '#f0932b', { avanti: 0.115 });
      for (let i = 0; i < 3; i++) a.l([[x + o, y, 0.12], [x + o - l * (0.1 - i * 0.02), y - 0.02 - i * 0.05, 0.12]], w * 0.8, '#f0932b', { morbida: false, avanti: 0.115 });
    }
  },
  // petardi legati dietro, con la miccia accesa
  botto: (a, g) => {
    for (let i = 0; i < g; i++) {
      const x = (i - (g - 1) / 2) * 0.17, s = 0.06 * (i - (g - 1) / 2), k = floor(a.tempo * 14 + i * 3) % 3;
      a.f([[x - 0.055, 0.04, 0.05], [x + 0.055, 0.04, 0.05], [x + s + 0.055, 0.27, 0.05], [x + s - 0.055, 0.27, 0.05]], '#e2334a', { avanti: 0.1, w: 0.024 }).l([[x + s * 0.4 - 0.05, 0.13, 0.05], [x + s * 0.4 + 0.05, 0.13, 0.05]], 0.035, '#ffd23d', { avanti: 0.13, morbida: false }).l([[x + s, 0.27, 0.05], [x + s + 0.03, 0.34, 0.05]], 0.022, N, { morbida: false, avanti: 0.1 });
      for (let j = 0; j < 5; j++) { const q = j * 1.257 + k, r = 0.07 + 0.03 * ((j + k) % 2); a.l([[x + s + 0.03, 0.36, 0.05], [x + s + 0.03 + cos(q) * r, 0.36 + sin(q) * r, 0.05]], 0.028, j % 2 ? '#ff8a1f' : '#ffd23d', { morbida: false, avanti: 0.12 }); }
    }
  },
  vortice: (a) => { for (let k = 0; k < 3; k++) { const v: [number, number, number][] = Array.from({ length: 12 }, (_, i) => { const u = i / 11, q = a.tempo * 6 + u * 5 + k * 2.09, r = 0.25 + u * 0.95; return [cos(q) * r, sin(q) * r * 0.5, -0.2 - u * 0.5]; }); a.l(v, (u) => 0.055 * (1 - u * 0.6), ['#ff4f8b', '#d63fb0', '#8f5fd6'][k], { alfa: 0.75, avanti: -0.05 }); } },
  uovo: (a) => { const r = 1 + sin(a.tempo * 3) * 0.02; a.o(0, 0.06, 0, 0.55 * r, 0.68 * r, null, { w: 0.05, bordo: '#ffd27a' }).o(0, 0.06, 0, 0.5 * r, 0.62 * r, null, { w: 0.018, bordo: '#ffffff' }); COME.fenice(a, 3); },
  artificio: (a) => {
    COME.inchiostro(a, 3);
    for (let b = 0; b < 3; b++) { const u = (a.tempo * 0.9 + b / 3) % 1, cx = (b - 1) * 0.75, cy = 0.45 + (b % 2) * 0.2, c = ['#ffb52e', '#ff4f8b', '#3f9fe0'][b]; for (let i = 0; i < 9; i++) { const q = i * 0.698 + b, r = 0.08 + u * 0.36; a.l([[cx + cos(q) * r * 0.55, cy + sin(q) * r * 0.55, 0.1], [cx + cos(q) * r, cy + sin(q) * r, 0.1]], 0.045 * (1 - u * 0.5), c, { alfa: 1 - u * u, morbida: false, avanti: 0.05 }); } }
  },
  eterno: (a) => { a.o(0, 0.05, 0.1, 0.72, 0.52, null, { w: 0.04, bordo: '#5f6fe8' }); for (let i = 0; i < 12; i++) { const q = (i / 12) * 6.283; a.l([[cos(q) * 0.66, 0.05 + sin(q) * 0.47, 0.1], [cos(q) * 0.58, 0.05 + sin(q) * 0.41, 0.1]], 0.026, '#5f6fe8', { morbida: false }); } a.l([[0, 0.05, 0.1], [sin(a.tempo) * 0.5, 0.05 + cos(a.tempo) * 0.38, 0.1]], 0.03, '#9fdcff', { morbida: false }); },
  uragano: (a) => { COME.vento(a, 3); for (let i = 0; i < 4; i++) { const q = a.tempo * 7 + i * 1.57, r = 0.55 + i * 0.12; a.l(Array.from({ length: 7 }, (_, j) => [cos(q + j * 0.25) * r, -0.16 - i * 0.05, sin(q + j * 0.25) * r * 0.55] as [number, number, number]), 0.034, i % 2 ? '#2fa8a0' : '#bfeee8', { alfa: 0.85 }); } },
  banchetto: (a) => { COME.becco(a, 3); COME.fame(a, 3); COME.fortuna(a, 3); for (let i = 0; i < 9; i++) { const q = a.tempo * 1.6 + i * 0.698, x = cos(q) * 0.86, y = 0.08 + sin(q) * 0.5; a.l([[x - 0.06, y, 0.05], [x, y + 0.05 * sin(a.tempo * 9 + i), 0.05], [x + 0.06, y, 0.05]], 0.055, i % 3 ? '#ff8fa8' : '#ffc42e', { avanti: 0.1 }); } },
};
/** la piuma che para un colpo: gira attorno a chi vola finché non serve */
export function piuma(a: Ago, grado: number): void { const q = a.tempo * 2.2, x = cos(q) * 0.95, z = sin(q) * 0.6, y = 0.12 + sin(a.tempo * 3) * 0.06, k = 0.85 + grado * 0.12; a.f([[x - 0.03 * k, y - 0.2 * k, z], [x - 0.11 * k, y + 0.02 * k, z], [x - 0.02 * k, y + 0.24 * k, z], [x + 0.09 * k, y + 0.1 * k, z], [x + 0.06 * k, y - 0.1 * k, z]], '#8fd4ff', { morbida: true, avanti: 0.05 }).l([[x - 0.03 * k, y - 0.26 * k, z], [x, y + 0.14 * k, z]], 0.024, '#ffffff', { avanti: 0.09 }); }
/** quelli che stanno in mezzo al corpo: se ne porta in vista uno solo, il più forte; gli altri stanno sulle ali, nella scia o attorno */
const IN_MEZZO: readonly CartaId[] = ['calamita', 'becco', 'brodo', 'attimo', 'botto', 'fortuna', 'fame', 'sangue'];
/** `pericolo` 0..1: con qualcosa davanti, quello che sta in mezzo diventa quasi trasparente */
export function poteriAddosso(a: Ago, g: Gradi, scudo: boolean, pericolo = 0): void {
  const primo = IN_MEZZO.reduce<CartaId | null>((b, id) => ((g[id] ?? 0) > (b ? g[b] ?? 0 : 0) ? id : b), null);
  for (const [id, n] of Object.entries(g) as [CartaId, number][]) {
    // chi si è fuso mostra la fusione, non i due pezzi
    if (!n || (n && ((g.vortice && (id === 'calamita' || id === 'stormo')) || (g.uovo && (id === 'scudo' || id === 'fenice')) || (g.artificio && (id === 'inchiostro' || id === 'botto')) || (g.eterno && (id === 'attimo' || id === 'sangue')) || (g.uragano && (id === 'vento' || id === 'ossa')) || (g.banchetto && (id === 'becco' || id === 'fortuna'))))) continue;
    if (IN_MEZZO.includes(id) && id !== primo) continue;
    const al = a.alfa; if (id === primo) a.alfa = al * (1 - 0.7 * pericolo);
    COME[id](a, n); a.alfa = al;
  }
  if (scudo) piuma(a, g.scudo ?? 3);
}

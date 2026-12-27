/** Un vestito da solo, steso su un foglietto trasparente: è quello che vola via dopo un colpo e quello che si ritrova per strada. */
import * as THREE from 'three/webgpu';
import { Penna, type P } from '../penna';
import type { CapoVestito, Dipinge, Modello, ZonaId } from './atlante';

const N = 384, NERO = '#141217';
const GRANDI: Record<ZonaId, [number, number]> = { bustoD: [256, 256], bustoA: [256, 256], manicaS: [96, 256], manicaD: [96, 256], gambaS: [128, 256], gambaD: [128, 256], bacinoD: [192, 128], bacinoA: [192, 128], scarpa: [96, 128], scarpaSu: [96, 64], gonnaD: [256, 256], gonnaA: [256, 256], mantello: [256, 288], extra: [256, 256], bianco: [20, 20] };
/** quelli che hanno il bello sulla schiena, che poi è il lato che si vede correndo */
const DIETRO = new Set(['m_m_evaso', 'm_m_mamma', 'm_m_armatura', 'm_g_chiodo', 'm_g_jeans', 'm_g_accappatoio', 'f_m_dieci', 'f_g_pelle', 'f_g_salvataggio']);
/** le scarpe viste di fianco, in metri: punta a destra, terra a zero. `alta` è quanto sale il gambale */
const SCARPE: Record<Modello | 'normale', (alta: number) => number[]> = {
  normale: (a) => [-0.12, -a, 0.02, -a, 0.05, -0.09, 0.17, -0.05, 0.19, 0.03, -0.12, 0.03],
  ciabatta: () => [-0.15, -0.005, -0.06, -0.012, 0.08, -0.004, 0.19, -0.012, 0.2, 0.03, -0.15, 0.03],
  ballerina: () => [-0.13, -0.075, -0.1, -0.08, -0.06, -0.03, 0.05, -0.02, 0.1, -0.055, 0.17, -0.035, 0.2, 0.012, 0.17, 0.03, -0.13, 0.03],
  zeppa: () => [-0.13, -0.2, -0.03, -0.2, 0.02, -0.14, 0.13, -0.12, 0.19, -0.075, 0.19, -0.05, -0.13, -0.05],
  rotelle: () => [-0.13, -0.3, 0.02, -0.3, 0.05, -0.14, 0.16, -0.11, 0.19, -0.05, 0.19, -0.03, -0.13, -0.03],
  cowboy: () => [-0.13, -0.42, -0.05, -0.38, 0.04, -0.43, 0.03, -0.12, 0.14, -0.06, 0.25, 0.0, 0.23, 0.025, 0.02, 0.02, -0.04, -0.015, -0.05, 0.045, -0.13, 0.045],
  clown: () => [-0.12, -0.13, 0.0, -0.13, 0.05, -0.08, 0.13, -0.13, 0.24, -0.14, 0.31, -0.07, 0.31, 0.03, -0.12, 0.03],
  coniglio: () => [-0.14, -0.1, -0.02, -0.1, 0.06, -0.14, 0.17, -0.12, 0.23, -0.04, 0.2, 0.03, -0.14, 0.03],
  unicorno: () => [-0.14, -0.1, -0.02, -0.1, 0.06, -0.14, 0.17, -0.12, 0.23, -0.04, 0.2, 0.03, -0.14, 0.03],
  stivale: () => [-0.13, -0.5, 0.05, -0.5, 0.03, -0.12, 0.13, -0.07, 0.19, 0.0, 0.17, 0.02, 0.02, 0.015, -0.05, -0.02, -0.06, 0.07, -0.11, 0.07],
  anfibio: () => [-0.13, -0.31, 0.03, -0.31, 0.06, -0.13, 0.15, -0.11, 0.2, -0.04, 0.2, 0.0, -0.13, 0.0],
};
/** quelli che stesi non si capirebbero: hanno un disegno tutto loro, su un foglio da cento */
const APPOSTA: Record<string, (p: Penna, w: number) => void> = {
  // il pallone a spicchi, le corde e la cesta: ci si infila dentro
  f_m_mongolfiera: (p, w) => {
    const C = ['#e2334a', '#ffd23f', '#3b7dd8', '#ffd23f', '#e2334a'], su = 6, giu = 66, largo = (u: number, k: number): P => { const a = Math.sin(Math.PI * Math.min(1, 0.14 + u * 0.72)) ** 0.75; return [50 + k * 40 * a, su + (giu - su) * u]; };
    C.forEach((c, i) => { const l: P[] = [], r: P[] = []; for (let j = 0; j <= 10; j++) { l.push(largo(j / 10, (i / 5) * 2 - 1)); r.push(largo(j / 10, ((i + 1) / 5) * 2 - 1)); } p.pieno([...l, ...r.reverse()], c); });
    const orlo: P[] = []; for (let j = 0; j <= 12; j++) orlo.push(largo(j / 12, -1)); for (let j = 12; j >= 0; j--) orlo.push(largo(j / 12, 1)); p.linea(orlo, { w, chiuso: true });
    for (const k of [-0.6, -0.2, 0.2, 0.6]) p.linea(Array.from({ length: 9 }, (_, j) => largo(j / 8, k)), { w: w * 0.4 });
    p.linea([[33, 66], [38, 79]], { w: w * 0.5 }).linea([[67, 66], [62, 79]], { w: w * 0.5 }).linea([[50, 67], [50, 79]], { w: w * 0.4 });
    p.pieno([[34, 78], [66, 78], [62, 97], [38, 97]], '#c08a4e'); for (const y of [84, 90]) p.linea([[36, y], [64, y]], { w: w * 0.35, c: '#7a5228' }); for (const x of [44, 50, 56]) p.linea([[x, 80], [x, 96]], { w: w * 0.35, c: '#7a5228' }); p.linea([[34, 78], [66, 78], [62, 97], [38, 97]], { w, chiuso: true });
  },
  // uno scatolone col buco per la testa, due tubi per le braccia e il cuore dipinto a mano
  m_m_armatura: (p, w) => {
    const K = '#c99a63', S = '#a87c48', T = '#e8d9b0';
    for (const d of [-1, 1]) { const q: P[] = [[50 + d * 26, 36], [50 + d * 40, 38], [50 + d * 46, 66], [50 + d * 33, 68]]; p.pieno(q, S); for (const y of [46, 55]) p.linea([[50 + d * 28, y], [50 + d * 43, y + 1]], { w: w * 0.4, c: '#7a5228' }); p.linea(q, { w, chiuso: true }); }
    p.pieno([[22, 28], [36, 16], [64, 16], [78, 28]], S); p.linea([[22, 28], [36, 16], [64, 16], [78, 28]], { w, chiuso: true }); p.pieno(p.giro(50, 22, 11, 4.5), '#3a2a1c'); p.tondo(50, 22, 11, 4.5, { w: w * 0.8 });
    const q: P[] = [[22, 28], [78, 28], [75, 90], [25, 90]]; p.pieno(q, K); p.pieno([[45, 28], [55, 28], [54, 90], [46, 90]], T); p.linea(q, { w, chiuso: true });
    p.pieno([[50, 62], [37, 49], [38, 40], [45, 39], [50, 45], [55, 39], [62, 40], [63, 49]], '#d8372f', { morbido: true }); p.scritta('FRAGILE', 50, 79, 9.6, { c: '#17151a', centro: true }); p.linea([[28, 34], [34, 34]], { w: w * 0.5, c: '#7a5228' }).linea([[66, 86], [72, 86]], { w: w * 0.5, c: '#7a5228' });
  },
};
export function figurina(c: CapoVestito, lato = N): HTMLCanvasElement {
  if (APPOSTA[c.id]) { const o = document.createElement('canvas'), t = o.getContext('2d')!; o.width = o.height = lato; t.scale(lato / 100, lato / 100); APPOSTA[c.id](new Penna(t, 5, 3, NERO, 0.7), 3); return o; }
  const out = document.createElement('canvas'), zone = new Map<ZonaId, HTMLCanvasElement>();
  out.width = out.height = lato;
  let n = 1;
  const dip: Dipinge = (z, come) => { const [w, h] = GRANDI[z], q = document.createElement('canvas'); q.width = w; q.height = h; come(new Penna(q.getContext('2d')!, (n++ * 7919 + z.length * 31) | 0, 6), w, h); zone.set(z, q); };
  c.dipingi?.(dip);
  const t = out.getContext('2d')!, pezzi: { pp: P[]; z: ZonaId; riq: [number, number, number, number] }[] = [], f = c.forme ?? {}, sopra: ((p: Penna, M: (v: P) => P, k: number) => void)[] = [];
  // misure in metri, centrate; poi si adatta tutto al foglio
  const add = (pp: P[], z: ZonaId): void => { const xs = pp.map((p) => p[0]), ys = pp.map((p) => p[1]), x0 = Math.min(...xs), y0 = Math.min(...ys); pezzi.push({ pp, z, riq: [x0, y0, Math.max(...xs) - x0, Math.max(...ys) - y0] }); };
  if (c.parte === 'scarpe') {
    const S = f.scarpa ?? { largo: 0.1, alta: 0.04, suola: 0.02, colSuola: '#17151a' }, T = S.tinta ?? '#ffd23f', su = (k: number[]): P[] => { const o: P[] = []; for (let i = 0; i < k.length; i += 2) o.push([k[i], k[i + 1]]); return o; };
    for (const [x, a] of S.modello === 'cowboy' || S.modello === 'stivale' ? [[-0.2, 0], [0.2, 0]] : [[-0.19, -0.1], [0.19, 0.1]]) {
      const q = ([u, v]: P): P => { const r = Math.cos(a), s = Math.sin(a); return [x + u * r - v * s, u * s + v * r]; }, qq = (...k: number[]): P[] => su(k).map(q);
      add(SCARPE[S.modello ?? 'normale'](0.13 + S.alta * 1.2).reduce<P[]>((o, v, i, k) => (i % 2 ? o : [...o, q([v, k[i + 1]])]), []), 'scarpa');
      const l = (pp: P[], w: number, c: string): void => void sopra.push((p, M, k) => { p.linea(pp.map(M), { w: w * k + lato * 0.04, trema: 0.8 }); p.linea(pp.map(M), { w: w * k, c, trema: 0.8 }); }), tondo = (u: number, v: number, r: number, c: string): void => void sopra.push((p, M, k) => { const m = M(q([u, v])); p.pieno(p.giro(m[0], m[1], r * k), c); p.tondo(m[0], m[1], r * k, r * k, { w: lato * 0.02 }); });
      switch (S.modello) {
        case 'ciabatta': l(qq(-0.04, 0, 0.0, -0.075, 0.12, -0.01), 0.024, T); break;
        case 'ballerina': tondo(0.115, -0.045, 0.022, '#17151a'); l(qq(-0.11, -0.07, -0.05, -0.12, 0.0, -0.1, 0.02, -0.03), 0.01, T); break;
        case 'zeppa': [S.colSuola, '#2f9a5f', '#ffd23f'].forEach((c, i) => l(qq(-0.11, 0.02 - i * 0.033, 0.17, 0.02 - i * 0.033), 0.026, c)); break;
        case 'rotelle': l(qq(-0.11, -0.012, 0.17, -0.012), 0.012, '#a9b0ba'); for (const u of [-0.085, 0.14]) { tondo(u, 0.035, 0.042, T); tondo(u, 0.035, 0.012, '#ffffff'); } tondo(0.185, -0.035, 0.02, '#e2334a'); break;
        case 'cowboy': tondo(-0.145, -0.03, 0.024, T); break;
        case 'clown': tondo(0.225, -0.055, 0.075, T); break;
        case 'coniglio': l(qq(0.06, -0.13, 0.02, -0.26), 0.034, '#ffffff'); l(qq(0.12, -0.13, 0.15, -0.26), 0.034, '#ffffff'); l(qq(0.225, -0.05, 0.228, -0.05), 0.014, T); tondo(0.13, -0.065, 0.009, '#17151a'); break;
        case 'unicorno': sopra.push((p, M) => { const c = [[0.09, -0.12], [0.15, -0.125], [0.19, -0.29]].map((v) => M(q(v as unknown as P))); p.pieno(c, T); p.linea(c, { chiuso: true, w: lato * 0.02 }); }); l(qq(0.03, -0.12, -0.04, -0.16, -0.08, -0.1), 0.03, '#ff7fb0'); tondo(0.15, -0.06, 0.009, '#17151a'); break;
        case 'stivale': l(qq(-0.12, -0.43, 0.04, -0.43), 0.016, '#ffffff'); break;
        case 'anfibio': l(qq(-0.12, 0.02, 0.19, 0.02), 0.03, S.colSuola); break;
      }
    }
  } else {
    if (f.gonna && f.gonna.svasa > 0.5 && f.gonna.lunga < 0.3) {
      // tre strati di tulle col bordo a onde, uno sull'altro, e sopra il corpetto
      for (const [w, y] of [[0.47, 0.2], [0.4, 0.13], [0.31, 0.06]]) { const n = 9, giu: P[] = Array.from({ length: n * 2 + 1 }, (_, i) => { const u = i / n - 1; return [-u * w, y + (i % 2 ? 0.035 : 0) - Math.abs(u) * 0.09] as P; }); add([[-0.13, -0.1], [0.13, -0.1], ...giu], 'gonnaA'); }
      add([[-0.12, -0.24], [-0.04, -0.21], [0.04, -0.21], [0.12, -0.24], [0.13, -0.07], [-0.13, -0.07]], 'bacinoA');
    } else if (f.gonna) { const s = f.gonna, l = s.lunga + 0.08; add([[-0.14, 0], [0.14, 0], [0.14 + s.svasa / 2 + 0.05, l], [-0.14 - s.svasa / 2 - 0.05, l]], 'gonnaA'); }
    if (f.gamba) { const g = f.gamba, l = 0.8 * g.lunga, w = g.su * 1.05; add([[-0.02, 0.06], [-0.02 - w, 0.02], [-0.08 - g.giu, l], [-0.07, l]], 'gambaS'); add([[0.02, 0.06], [0.02 + w, 0.02], [0.08 + g.giu, l], [0.07, l]], 'gambaD'); }
    if (f.bacino && c.parte === 'pantaloni' && !f.gonna) add([[-0.18, -0.07], [0.18, -0.07], [0.2, 0.09], [0.0, 0.13], [-0.2, 0.09]], 'bacinoA');
    if (c.parte === 'mutande' && f.bacino) { const g = f.bacino.giu, w = f.bacino.largo / 2 + 0.05; add(g > 0.1 ? [[-w, -0.1], [w, -0.1], [w + 0.03, 0.13], [0.03, 0.14], [0, 0.07], [-0.03, 0.14], [-w - 0.03, 0.13]] : [[-w, -0.09], [w, -0.09], [w, -0.02], [0.05, 0.12], [-0.05, 0.12], [-w, -0.02]], 'bacinoA'); }
    if (f.manica) { const m = f.manica, l = 0.52 * m.lunga + 0.05, s = f.busto?.spalle ?? 0.38, cx = m.lunga > 0.7 ? 0.42 : 0.72, cy = m.lunga > 0.7 ? 0.9 : 0.7; for (const d of [-1, 1]) add([[d * s * 0.42, -0.25], [d * (s * 0.46 + l * cx), -0.25 + l * cy], [d * (s * 0.46 + l * cx - m.giu * cy), -0.25 + l * cy + m.giu * cx * 0.86], [d * s * 0.36, -0.25 + m.su * 1.25]], d < 0 ? 'manicaS' : 'manicaD'); }
    if (f.busto) { const b = f.busto, l = 0.22 + Math.max(-0.02, b.lunga); const S = b.spalle; if (!f.manica && c.parte === 'maglia') add([[-S * 0.42, -0.34], [-S * 0.24, -0.34], [-S * 0.2, -0.2], [0, -0.13], [S * 0.2, -0.2], [S * 0.24, -0.34], [S * 0.42, -0.34], [S * 0.4, -0.18], [S * 0.56, -0.07], [b.orlo * 0.54, l], [-b.orlo * 0.54, l], [-S * 0.56, -0.07], [-S * 0.4, -0.18]], 'bustoA'); else add([[-b.spalle * 0.22, -0.28], [b.spalle * 0.22, -0.28], [b.spalle * 0.5, -0.23], [b.spalle * 0.47 - b.vita * 0.5, 0.02], [b.orlo * 0.52, l], [-b.orlo * 0.52, l], [-b.spalle * 0.47 + b.vita * 0.5, 0.02], [-b.spalle * 0.5, -0.23]], DIETRO.has(c.id) ? 'bustoD' : 'bustoA'); if (b.collo && c.parte === 'giacca') { const C = b.collo; sopra.push((p, M) => { for (const d of [-1, 1]) { const g = ([[0.02, -0.17], [0.13, -0.26], [0.09, -0.33], [0.015, -0.29]] as P[]).map(([x, y]) => M([x * d, DIETRO.has(c.id) ? y * 0.4 - 0.19 : y])); p.pieno(g, C); p.linea(g, { chiuso: true, w: lato * 0.018 }); } }); } }
  }
  if (!pezzi.length) return out;
  const x0 = Math.min(...pezzi.map((p) => p.riq[0])), y0 = Math.min(...pezzi.map((p) => p.riq[1])), x1 = Math.max(...pezzi.map((p) => p.riq[0] + p.riq[2])), y1 = Math.max(...pezzi.map((p) => p.riq[1] + p.riq[3]));
  const k = (lato * (c.parte === 'scarpe' ? 0.88 : sopra.length ? 0.8 : 0.84)) / Math.max(x1 - x0, y1 - y0), X = (x: number): number => lato / 2 + (x - (x0 + x1) / 2) * k, Y = (y: number): number => lato / 2 + (y - (y0 + y1) / 2) * k, w = lato * 0.024, penna = new Penna(t, 5, w, NERO, 1.2);
  /** l'orlo racconta la stoffa: ciuffi per il pelo, salsicciotti per la piuma */
  const orlata = (q: P[]): P[] => {
    if (!f.bordo) return q;
    const o: P[] = [], pelo = f.bordo === 'pelo', passo = lato * (pelo ? 0.035 : 0.1), m: P = [q.reduce((s, v) => s + v[0], 0) / q.length, q.reduce((s, v) => s + v[1], 0) / q.length];
    q.forEach((a, i) => { const b = q[(i + 1) % q.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(L / passo)), nx = (b[1] - a[1]) / (L || 1), ny = -(b[0] - a[0]) / (L || 1), v = nx * (a[0] - m[0]) + ny * (a[1] - m[1]) < 0 ? -1 : 1; for (let k = 0; k < n; k++) { const P0 = (u: number, d: number): P => [a[0] + ((b[0] - a[0]) * (k + u)) / n + nx * v * d, a[1] + ((b[1] - a[1]) * (k + u)) / n + ny * v * d]; o.push(P0(0, 0)); if (pelo) o.push(P0(0.55, lato * 0.028)); else o.push(P0(0.25, lato * 0.022), P0(0.5, lato * 0.03), P0(0.75, lato * 0.022)); } });
    return o;
  };
  for (const alone of [true, false]) for (const p of pezzi) {
    const q = orlata(p.pp.map(([x, y]) => [X(x), Y(y)] as P));
    if (alone) { penna.pieno(q, '#ffffff'); penna.linea(q, { w: w * 3.2, c: '#ffffff', chiuso: true, trema: 0 }); continue; }
    const z = zone.get(p.z) ?? zone.get('bustoA') ?? [...zone.values()][0];
    t.save();
    t.beginPath(); q.forEach((v, i) => (i ? t.lineTo(...v) : t.moveTo(...v))); t.closePath(); t.clip();
    if (z) t.drawImage(z, X(p.riq[0]), Y(p.riq[1]), p.riq[2] * k, p.riq[3] * k); else { t.fillStyle = '#fff'; t.fill(); }
    t.restore();
    penna.linea(q, { w, chiuso: true });
  }
  for (const g of sopra) g(penna, ([x, y]) => [X(x), Y(y)], k);
  return out;
}
/** lo stesso foglietto, da mettere nel mondo */
export function volantino(c: CapoVestito, alto = 0.95): THREE.Mesh {
  const x = new THREE.CanvasTexture(figurina(c));
  x.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(alto, alto), new THREE.MeshBasicNodeMaterial({ map: x, transparent: true, alphaTest: 0.08, side: THREE.DoubleSide, fog: false }));
  m.renderOrder = 3;
  return m;
}

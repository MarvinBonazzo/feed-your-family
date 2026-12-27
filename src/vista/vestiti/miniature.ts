/** Le figurine dell'armadio: i vestiti stesi, i cappelli e gli occhiali su una testa, le scie e le esultanze con un disegnino. */
import { Penna, type P } from '../penna';
import { schizzo } from '../schizzi';
import type { Attrezzi } from '../omino';
import type { CapoVestito, Dipinge, Sesso } from './atlante';
import { figurina } from './figurina';
import { capelliLei, capelliLui } from './base';

type V = [number, number, number];
const N = '#141217';
/** Un attrezzo finto che disegna su carta invece che nello spazio: stessa ricetta, due dimensioni. */
function carta(t: CanvasRenderingContext2D, cx: number, cy: number, R: number, dietro: boolean): Attrezzi {
  const p = new Penna(t, 7, R * 0.09, N, 1), k = 0.26, v = dietro ? -1 : 1; // vista un po' dall'alto
  const T = (x: number, y: number, z: number): V => [cx + x * R * v, cy - (y - z * v * k) * R, z * v], q = (a: V): P => [a[0], a[1]];
  const F = (x: number, y: number): V => T(x, y, Math.sqrt(Math.max(0, 1 - x * x - y * y)) * 0.4), catena = { p: new Float32Array(30), n: 6, passo() {}, trasla() {}, palla: null } as unknown as Attrezzi['catena'];
  const linea = (pp: V[], w: number, c: string, sott: number, alone: boolean): void => {
    const g = p.curva(pp.map(q), false, 4), L = w * R * 4.35;
    for (const [col, piu] of alone ? ([[N, R * 0.13], [c, 0]] as const) : ([[c, 0]] as const)) { t.fillStyle = col; g.forEach((a, i) => { const u = i / (g.length - 1), r = Math.max(0.6, (L * (1 + (sott - 1) * u) + piu) / 2); t.beginPath(); t.arc(a[0], a[1], r, 0, 7); t.fill(); }); }
  };
  return {
    copre: false, cerchio: () => {}, T, F, vede: () => !dietro, dietro, dt: 0, g: new Float32Array(60), pv: () => [cx, cy, -1], mondo: () => [0, 0, 0], catena,
    segno: (pp, w, c) => { p.linea(pp.map(q), { w: w * R * 4.35, c, trema: 0.4 }); },
    toppa: (a, r, c, ry) => { t.fillStyle = N; t.beginPath(); t.ellipse(a[0], a[1], (r + 0.014) * R * 4.35, ((ry ?? r) + 0.014) * R * 4.35, 0, 0, 7); t.fill(); t.fillStyle = c; t.beginPath(); t.ellipse(a[0], a[1], r * R * 4.35, (ry ?? r) * R * 4.35, 0, 0, 7); t.fill(); },
    ciuffo: (pp, w, c, s = 0.35, alone = true) => linea(pp, w, c, s, alone),
    tornio: (prof, o = {}) => {
      const inc = (o.inclina ?? 0) * v * 0.55, fascia = (a: readonly [number, number, string], b: readonly [number, number, string], g: number): void => {
        t.beginPath();
        const y = (h: number): number => cy - h * R, sp = inc * R;
        t.ellipse(cx + sp * a[1] * 0, y(a[1]), a[0] * R + g, a[0] * R * k + g, 0, 0, Math.PI); t.ellipse(cx, y(b[1]), Math.max(0.1, b[0] * R + g), Math.max(0.1, b[0] * R * k + g), 0, Math.PI, Math.PI * 2); t.closePath(); t.fill();
      };
      const g = R * 0.1;
      t.fillStyle = N; for (let i = 0; i + 1 < prof.length; i++) fascia(prof[i], prof[i + 1], g);
      for (let i = 0; i + 1 < prof.length; i++) { t.fillStyle = prof[i][2]; if (prof[i + 1][0] > prof[i][0] && prof[i + 1][1] <= prof[i][1] + 0.05) continue; fascia(prof[i], prof[i + 1], 0); }
    },
  };
}
function testa(t: CanvasRenderingContext2D, L: number, c: CapoVestito, s: Sesso): void {
  const alto = c.testa ? 0.24 : 0.36, cx = L / 2, cy = L * (c.testa ? 0.66 : 0.52), R = L * alto, a = carta(t, cx, cy, R, false), p = new Penna(t, 4, R * 0.1, N, 0.8);
  p.pieno(p.giro(cx, cy, R * 1.05), '#ffffff'); p.tondo(cx, cy, R, R);
  if (c.viso || !c.testa) (s === 'f' ? capelliLei : capelliLui)()({ ...a, tornio: () => { p.pieno([[cx - R * 1.04, cy - R * 0.2], [cx - R * 0.8, cy - R * 0.85], [cx, cy - R * 1.1], [cx + R * 0.8, cy - R * 0.85], [cx + R * 1.04, cy - R * 0.2], [cx + R * 0.4, cy - R * 0.52], [cx - R * 0.4, cy - R * 0.52]], '#2a2024', { morbido: true }); }, ciuffo: () => {} });
  for (const l of [-1, 1]) p.pieno(p.giro(cx + l * R * 0.34, cy + R * 0.05, R * 0.1, R * 0.14), N);
  p.linea([[cx - R * 0.17, cy + R * 0.44], [cx + R * 0.17, cy + R * 0.44]]);
  c.testa?.(a);
  if (c.visiera) { p.pieno(p.giro(cx, cy + R * 0.02, R * 0.98, R * 0.8), '#cfe9f7'); p.tondo(cx, cy + R * 0.02, R * 0.98, R * 0.8, { w: R * 0.11 }); for (const l of [-1, 1]) p.pieno(p.giro(cx + l * R * 0.3, cy, R * 0.09, R * 0.13), N); p.linea([[cx - R * 0.15, cy + R * 0.34], [cx + R * 0.15, cy + R * 0.34]]); p.arco(cx, cy, R * 0.74, R * 0.58, 3.5, 4.3, { w: R * 0.12, c: '#ffffff' }); }
  c.viso?.(a);
}
export function miniatura(c: CapoVestito, s: Sesso, L = 144): HTMLCanvasElement {
  if (c.forme && c.parte !== 'gadget') return figurina(c, L);
  const out = document.createElement('canvas'), t = out.getContext('2d')!;
  out.width = out.height = L;
  if (c.testa || c.viso) testa(t, L, c, s);
  else if (c.disegno) { t.scale(L / 128, L / 128); schizzo(c.disegno, new Penna(t, 3, 7, N, 1.6)); }
  else if (c.festa) {
    const p = new Penna(t, 3, L * 0.05, N, 1), k = L / 100, m = (...q: number[]): P[] => { const o: P[] = []; for (let i = 0; i < q.length; i += 2) o.push([q[i] * k, q[i + 1] * k]); return o; };
const r = L * 0.022;
    if (c.festa === 'robot') {
      // braccia ad angolo retto, scatti ai gomiti, antenna
      p.linea(m(50, 36, 50, 62)).linea(m(34, 94, 38, 78, 50, 62, 62, 78, 66, 94)).linea(m(24, 18, 24, 42, 50, 42, 76, 42, 76, 66)); p.pieno(m(38, 10, 62, 10, 62, 34, 38, 34), '#cfd6de'); p.linea(m(38, 10, 62, 10, 62, 34, 38, 34), { chiuso: true }); p.pieno(p.giro(45 * k, 21 * k, 2.6 * k), '#e2334a'); p.pieno(p.giro(55 * k, 21 * k, 2.6 * k), '#e2334a'); p.linea(m(44, 29, 56, 29), { w: r });
      p.linea(m(50, 10, 50, 3), { w: r }); for (const q of [m(12, 14, 17, 20), m(10, 28, 17, 28), m(83, 70, 90, 74), m(83, 58, 91, 55)]) p.linea(q, { w: r, c: '#e2334a' });
    } else {
      // tre momenti dello stesso salto, uno dopo l'altro
      const om = (x: number, y: number, a: number, g: number, c: string, w: number): void => { const R = (u: number, v: number): P => [(x + (u * Math.cos(a) - v * Math.sin(a)) * g) * k, (y + (u * Math.sin(a) + v * Math.cos(a)) * g) * k]; p.linea([R(0, -4), R(0, 10)], { c, w }).linea([R(-7, 20), R(-6, 14), R(0, 10), R(7, 13), R(5, 21)], { c, w }).linea([R(-9, -6), R(-5, 0), R(0, -2), R(5, 0), R(9, -6)], { c, w }); const h = R(0, -10); p.pieno(p.giro(h[0], h[1], 5.6 * g * k), '#ffffff'); p.tondo(h[0], h[1], 5.6 * g * k, 5.6 * g * k, { c, w }); };
      om(18, 70, 0.25, 0.95, '#b9b4c0', L * 0.035); om(80, 70, -0.2 + Math.PI * 2, 0.95, '#b9b4c0', L * 0.035); om(49, 40, Math.PI, 1.1, N, L * 0.045);
      p.arco(49 * k, 58 * k, 38 * k, 50 * k, 3.5, 5.8, { w: r * 1.2, c: '#e2334a' }).linea(m(72, 12, 81, 32, 68, 27), { w: r * 1.2, c: '#e2334a' });
    }
  } else if (c.schiena) {
    // la stoffa vera dentro alla sua sagoma
    let tela: HTMLCanvasElement | null = null; const vuole = c.schiena === 'mantello' ? 'mantello' : 'extra', W = 256, H = vuole === 'mantello' ? 288 : 256, d: Dipinge = (z, come) => { if (z !== vuole) return; tela = document.createElement('canvas'); tela.width = W; tela.height = H; come(new Penna(tela.getContext('2d')!, 9, 6), W, H); };
    c.dipingi?.(d);
    const p = new Penna(t, 5, L * 0.035, N, 1), S: Record<string, P[][]> = { zaino: [[[0.26, 0.16], [0.74, 0.16], [0.82, 0.5], [0.8, 0.88], [0.2, 0.88], [0.18, 0.5]]], mantello: [[[0.36, 0.1], [0.64, 0.1], [0.88, 0.88], [0.62, 0.82], [0.5, 0.9], [0.38, 0.82], [0.12, 0.88]]], ali: [[[0.49, 0.4], [0.38, 0.16], [0.2, 0.06], [0.05, 0.1], [0.12, 0.28], [0.02, 0.34], [0.12, 0.5], [0.06, 0.6], [0.19, 0.7], [0.18, 0.84], [0.34, 0.82], [0.49, 0.6]], [[0.51, 0.4], [0.62, 0.16], [0.8, 0.06], [0.95, 0.1], [0.88, 0.28], [0.98, 0.34], [0.88, 0.5], [0.94, 0.6], [0.81, 0.7], [0.82, 0.84], [0.66, 0.82], [0.51, 0.6]]], chitarra: [[[0.3, 0.92], [0.12, 0.76], [0.2, 0.56], [0.34, 0.52], [0.4, 0.36], [0.56, 0.44], [0.6, 0.62], [0.48, 0.68], [0.46, 0.86]]] };
    if (c.schiena === 'chitarra') p.linea([[0.5 * L, 0.46 * L], [0.88 * L, 0.08 * L]], { w: L * 0.11 }).linea([[0.5 * L, 0.46 * L], [0.88 * L, 0.08 * L]], { w: L * 0.05, c: '#6b4226' });
    for (const g of S[c.schiena]) { const q = g.map(([x, y]) => [x * L, y * L] as P), v = p.curva(q, true), xs = q.map((a) => a[0]), ys = q.map((a) => a[1]), x0 = Math.min(...xs) - 4, y0 = Math.min(...ys) - 4; t.save(); t.beginPath(); v.forEach((a, i) => (i ? t.lineTo(...(a as [number, number])) : t.moveTo(...(a as [number, number])))); t.clip(); if (tela) t.drawImage(tela, x0, y0, Math.max(...xs) - x0 + 4, Math.max(...ys) - y0 + 4); t.restore(); p.morbida(q, { chiuso: true }); }
  }
  return out;
}

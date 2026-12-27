/**
 * Il gran finale: la calamità di tutto il livello, enorme, che prende tutto lo schermo. Comincia come disegno all'orizzonte e diventa vera mentre ci si vola dentro.
 * Sta sempre fuori dalle corsie: i pericoli veri sono quelli che decide la simulazione, questa è la loro madre.
 */
import type { Ambiente } from '../gioco/livelli';
import type { Disastri } from './disastri/regia';
import type { Tinta } from './disastri/sbuffi';
import type { Istante } from './cose/attori';
import type { Fine } from './disastri/bozze';
import type { TipoId } from '../gioco/regole';

const { sin, cos, min, max, floor, random } = Math;
const liscio = (a: number, b: number, x: number): number => { const u = min(1, max(0, (x - a) / (b - a))); return u * u * (3 - 2 * u); };
const caso = (n: number): number => { const x = sin(n * 12.9898 + 4.1) * 43758.5453; return x - floor(x); };
const fra = (a: number, b: number): number => a + (b - a) * random();
/** quanto è scuro il mondo quando è al massimo */
export const BUIO: Record<Ambiente, Tinta> = { vulcano: [0.5, 0.36, 0.33], terra: [0.72, 0.63, 0.53], mare: [0.5, 0.64, 0.7], ghiaccio: [0.68, 0.78, 0.88], cielo: [0.42, 0.45, 0.5], spazio: [0.42, 0.36, 0.52] };
const VELO: Record<Ambiente, string> = { vulcano: '#4a2a26', terra: '#8a7252', mare: '#3d6672', ghiaccio: '#cfe0ec', cielo: '#4b5158', spazio: '#2a2142' };
/** cosa si vede disegnato prima che diventi vero */
const PRIMA: Record<Ambiente, readonly [TipoId, Fine]> = { vulcano: ['fontana', 'brucia'], terra: ['colonna', 'strappa'], mare: ['onda', 'cola'], ghiaccio: ['valanga', 'gela'], cielo: ['tornado', 'soffia'], spazio: ['buco', 'accende'] };

export class Gigante {
  /** 0 = niente, 1 = ci siamo dentro */
  forza = 0;
  velo = 0;
  veloC = '#3a3036';
  private ultimo = -9;
  constructor(readonly d: Disastri) {}
  azzera(): void { this.forza = this.velo = 0; this.ultimo = -9; }
  /** `finale` = da dove comincia, `lungo` = dove finisce il livello */
  aggiorna(a: Ambiente, s: number, v: number, finale: number, lungo: number, t: number): void {
    const { d } = this, k = Number.isFinite(finale) ? liscio(finale - v * 4.5, finale + v * 1.5, s) * liscio(lungo - v * 1.2, lungo - v * 3.4, s) : 0;
    this.forza = k; this.veloC = VELO[a]; this.velo = k * 0.62;
    if (k <= 0.001) return;
    const [quale, fine] = PRIMA[a], L = 165, vita = liscio(0.1, 0.8, k);
    // il disegno: tre figure alte come montagne, che si strappano una dopo l'altra
    if (k < 0.95 && s < finale + v * 3) [0, -1, 1].forEach((l, i) => d.bozze.metti(quale, l * 52, -6, L - i * 12, 64, 58 + i * 6, liscio(0, 1, vita * 1.25 - i * 0.12), 0.21 + i * 0.3, fine, { specchio: l > 0 }));
    const Q = { m: s, s, v, manca: 0, vita, esito: 0, dopo: 0, t, dt: d.dt, quadro: d.quadro, x: 0, i: -1, o: { seme: 0.37 } } as unknown as Istante;
    COME[a](d, s, t, vita, this, Q);
    // scossa di fondo, che non dà mai pace
    d.scossa = max(d.scossa, 0.35 * vita + 0.35 * vita * max(0, sin(t * 0.9)) ** 6);
  }
  /** un boato ogni tanto, con lampo e luce */
  ogni(t: number, sec: number): boolean { if (t - this.ultimo < sec) return false; this.ultimo = t; return true; }
}
type Come = (d: Disastri, s: number, t: number, k: number, g: Gigante, q: Istante) => void;
/** pareti di nuvole ai due lati, fuori dalle corsie */
const pareti = (d: Disastri, s: number, t: number, k: number, c1: Tinta, c2: Tinta, alta: number, passo: number, x0: number): void => {
  const P = passo / max(0.55, d.k);
  for (let i = floor((s - 4) / P); i * P < s + 118; i++) { const m = i * P, dd = m - s, q = caso(i), f = liscio(120, 80, dd); for (const l of [-1, 1]) { const x = l * (x0 + 5 * q + dd * 0.02), h = alta * (0.75 + 0.5 * caso(i + l * 31)); d.sbuffi.mostra('bolle', dd, x + l * h * 0.35, h * 0.32, h * (0.5 + 0.5 * k), t / 3.6 + q + l * 0.3, { c: (i + (l > 0 ? 1 : 0)) % 2 ? c1 : c2, alfa: k * f, gira: q * 6 + t * 0.06 * l, specchio: q > 0.5 }); } }
};
/** colonna di fumo enorme all'orizzonte */
const colonnaDi = (d: Disastri, t: number, k: number, L: number, c1: Tinta, c2: Tinta, alta: number, larga: number, lume = 0): void => {
  const n = floor(9 * max(0.6, d.k)) + 4; for (let i = 0; i < n; i++) { const u = i / (n - 1), y = -8 + u * alta * k, r = larga * (0.55 + u * u * 1.5), o = sin(t * 0.5 + i * 1.9) * r * 0.16; d.sbuffi.mostra('bolle', L - u * 10, o + (i % 2 ? r * 0.28 : -r * 0.26), y, r * 1.7, t / 6 + i * 0.13, { c: i % 2 ? c1 : c2, alfa: min(1, k * 1.3), gira: i * 1.3 + t * 0.03, lume: i < 3 ? lume : 0, specchio: i % 3 > 1 }); }
};
const COME: Record<Ambiente, Come> = {
  vulcano: (d, s, t, k, g) => {
    const L = 150; colonnaDi(d, t, k, L, [0.24, 0.2, 0.19], [0.36, 0.29, 0.26], 120, 46);
    // la bocca: getti alti come palazzi
    for (let i = 0; i < 6; i++) { const x = (i - 2.5) * 13, h = (34 + 22 * caso(i + floor(t * 0.5))) * k; d.sbuffi.mostra('fuoco', L - 14, x, -10, h, t * 0.42 + i * 0.31, { c: [0.3, 0.1, 0.05], arde: 6, alfa: k, base: 1, lume: 0.2, specchio: i % 2 > 0 }, h * 0.7); }
    for (let i = 0; i < 4; i++) d.sbuffi.mostra('fiammata', L - 20, (i - 1.5) * 26, 26 + 12 * sin(t + i), 34 * k, 0.08 + 0.3 * ((t * 0.3 + i * 0.27) % 1), { c: [0.3, 0.2, 0.17], arde: 5.5, alfa: k });
    pareti(d, s, t, k, [0.3, 0.25, 0.235], [0.43, 0.36, 0.33], 13, 9, 11);
    // fontane più piccole lungo le sponde, e pioggia di lapilli ai lati
    for (let i = floor(s / 26); i * 26 < s + 90; i++) for (const l of [-1, 1]) { const m = i * 26 + (l > 0 ? 13 : 0), dd = m - s; if (dd < 2) continue; const h = 10 + 5 * caso(i * 2 + l); d.sbuffi.mostra('fuoco', dd, l * 12.5, -0.4, h * k, t * 1.1 + i * 0.4, { c: [0.35, 0.12, 0.05], arde: 6, alfa: k, base: 1 }, h * 0.42); }
    for (let i = d.quante(70 * k); i > 0; i--) { const l = random() < 0.5 ? -1 : 1; d.gocce.nasci('brace', s + fra(12, 80), l * fra(8, 26), fra(8, 22), fra(-3, 3), fra(-6, 5), fra(-2, 2), fra(0.06, 0.2), 1.6, [3.4, 1, 0.16], { scia: 0.05 }); }
    d.luce(s + 26, 13, 5, 30, [1, 0.4, 0.1], k * (0.9 + 0.2 * sin(t * 19))); d.luce(s + 40, -13, 5, 30, [1, 0.4, 0.1], k * (0.9 + 0.2 * sin(t * 23)));
    const q = floor(t * 1.1); if (caso(q) < 0.55 && (t * 1.1) % 1 < 0.2) d.scarica(s + L - 10, (caso(q + 5) - 0.5) * 60, 84, s + L - 16, (caso(q + 9) - 0.5) * 40, 32, 0.55, k, q, 3);
    if (g.ogni(t, 2.4)) { d.lampo(0.35); d.rumore('tuono', 0.8, 0); d.scossa = 2; } d.caldo = max(d.caldo, k * 0.8);
  },
  terra: (d, s, t, k, g, q) => {
    const L = 150; colonnaDi(d, t, k, L, [0.5, 0.41, 0.3], [0.64, 0.54, 0.41], 84, 56); pareti(d, s, t, k, [0.53, 0.44, 0.33], [0.66, 0.56, 0.43], 12, 9, 14);
    // guglie alte come campanili che escono ai lati mentre ci si passa
    for (let i = floor((s - 8) / 11); i * 11 < s + 105; i++) for (const l of [-1, 1]) { const m = i * 11 + (l > 0 ? 5 : 0), c = caso(i * 2 + l), dd = m - s, su = liscio(96 - c * 34, 60 - c * 34, dd) * k, h = 1.5 + c * 1.9; if (su <= 0.01) continue; d.compagnia.metti('guglia', { ...q, m }, m, l * (12.5 + c * 7), -h * 5 * (1 - su) - 0.6, { yaw: c * 6, roll: -l * 0.16 * c, s: h, k: i * 2 + l, vita: 1, ombra: 0 }); if (su > 0.05 && su < 0.95 && random() < d.dt * 9 * d.k) { d.polvere(m, l * 12.5, 1, [0.6, 0.5, 0.39], 3, 9, { alfa: 0.7, dura: 1.5, vy: 2 }); d.schegge(4, m, l * 11.5, 1, 9, [0.3, 0.23, 0.17], 0.16); } }
    if (g.ogni(t, 2.1)) { d.rumore('frana', 1, 0); d.scossa = 2; }
  },
  mare: (d, s, t, k, g) => {
    // il mare si apre: due pareti d'acqua, e in mezzo una terza che viene avanti
    for (const l of [-1, 1] as const) d.parete(false, l * 9.6, l, s - 6, s + 128, 17 + 2 * sin(t * 0.8 + l), k, t * 0.01);
    for (let i = floor(s / 8); i * 8 < s + 90; i++) for (const l of [-1, 1]) { const m = i * 8 + (l > 0 ? 4 : 0), c = caso(i + l * 17); d.sbuffi.mostra('spruzzo', m - s, l * 7.4, 14 * k, 6, (t * 0.55 + c) % 1, { c: [0.95, 0.98, 1], alfa: 0.8 * k, gira: l * 0.5 }); d.sbuffi.mostra('spruzzo', m - s + 2, l * 9, -0.4, 4.4, (t * 0.6 + c + 0.3) % 1, { c: [0.95, 0.98, 1], alfa: 0.9 * k, base: 1 }); }
    for (let i = 0; i < 9; i++) d.sbuffi.mostra('bolle', 140, (i - 4) * 17, 20 + 9 * sin(i * 2.1), 48 * k, t / 5 + i * 0.17, { c: [0.72, 0.84, 0.88], alfa: 0.85 * k, gira: i });
    d.vortici.metti(-34, 132, 74 * k, 6, k, 0.3, 1.1, 2, [0.5, 0.66, 0.72], 1);
    for (let i = d.quante(120 * k); i > 0; i--) d.gocce.nasci('acqua', s + fra(4, 46), (random() < 0.5 ? -1 : 1) * fra(5, 9), fra(7, 15), fra(-3, 3), fra(-7, 1), fra(-2, 2), fra(0.04, 0.11), 1.2, [0.7, 0.9, 0.95], { scia: 0.04 });
    if (g.ogni(t, 2.6)) d.rumore('acqua', 1.3, 0);
  },
  ghiaccio: (d, s, t, k, g, q) => {
    colonnaDi(d, t, k, 146, [0.84, 0.91, 0.97], [0.97, 0.99, 1], 70, 62); pareti(d, s, t, k, [0.83, 0.9, 0.97], [0.97, 0.99, 1], 15, 8, 11);
    for (let i = floor((s - 6) / 9); i * 9 < s + 80; i++) for (const l of [-1, 1]) { const m = i * 9 + (l > 0 ? 4 : 0), c = caso(i * 3 + l); d.compagnia.metti('grandine', { ...q, m }, m, l * (10 + c * 6), 1.2 + Math.abs(sin(t * 3 + i * 1.3)) * 3.4, { roll: t * 4 * l, pitch: t * 3 + i, s: 1.8 + c * 2.4, k: i * 2 + l, vita: 1, ombra: 0 }); }
    for (let i = d.quante(150 * k); i > 0; i--) d.gocce.nasci('neve', s + fra(4, 50), (random() < 0.5 ? -1 : 1) * fra(5, 14), fra(1, 13), fra(-4, 4), fra(-4, 2), fra(-9, -2), fra(0.04, 0.12), 1.3, [0.95, 0.98, 1], { g: 1.5, scia: 0.04 });
    if (g.ogni(t, 2.2)) { d.rumore('frana', 1.1, 0); d.scossa = 1.6; }
  },
  cielo: (d, s, t, k, g, q) => {
    // un tornado grande come una città, con altri due che gli girano attorno
    d.vortici.metti(sin(t * 0.3) * 12, 138, 132 * k, 13, k, 0.1, 0.55, 2.6, [0.34, 0.34, 0.35], 0); d.vortici.metti(-52 + sin(t * 0.5) * 10, 118, 78 * k, 6, k, 0.5, 0.9, 2.2, [0.42, 0.4, 0.38], 0);
    for (let i = 0; i < 12; i++) { const a = (i / 12) * 6.283 + t * 0.25; d.sbuffi.mostra('bolle', 132 + sin(a) * 9, cos(a) * 58, 62 + sin(i * 2.7) * 9, 52 * k, t / 7 + i * 0.1, { c: i % 2 ? [0.3, 0.31, 0.34] : [0.42, 0.43, 0.46], alfa: k, gira: a }); }
    pareti(d, s, t, k, [0.38, 0.39, 0.42], [0.52, 0.52, 0.53], 12, 12, 14);
    ['mucca', 'covone', 'auto', 'tavolo', 'valigia', 'mucca', 'materasso', 'auto'].forEach((id, i) => { if (!d.compagnia.schiere.has(id)) return; const a = t * (0.7 - i * 0.04) + i * 0.9, r = 15 + (i % 4) * 5; d.compagnia.metti(id, { ...q, m: s + 62 }, s + 62 + sin(a) * r * 1.5, cos(a) * r, 11 + (i % 5) * 4 + sin(t + i) * 2, { yaw: -a, roll: sin(t * 0.9 + i) * 0.7, pitch: cos(t * 0.7 + i) * 0.5, s: 1.7, k: 20 + i, vita: 1, ombra: 0 }); });
    const n = floor(t * 1.6); if (caso(n) < 0.5 && (t * 1.6) % 1 < 0.22) { const x = (caso(n + 3) < 0.5 ? -1 : 1) * fra(16, 34); d.scarica(s + 74, x * 0.7, 46, s + 66, x, -2, 0.24, k, n, 4); d.luce(s + 40, x * 0.6, 8, 60, [0.6, 0.7, 1], k); }
    if (g.ogni(t, 1.9)) { d.lampo(0.5); d.rumore('tuono', 1, 0); }
    for (let i = d.quante(110 * k); i > 0; i--) { const l = random() < 0.5 ? -1 : 1; d.gocce.nasci('scheggia', s + fra(5, 50), l * fra(5, 14), fra(0, 9), -l * fra(4, 12), fra(-1, 4), fra(-6, 0), fra(0.04, 0.12), 0.9, random() < 0.5 ? [0.5, 0.36, 0.12] : [0.3, 0.27, 0.22], { g: 0, scia: 0.015 }); }
  },
  spazio: (d, s, t, k, g, q) => {
    // il buco nero: un disco di plasma che gira attorno al niente, e tutto ci cade dentro
    const L = 136, N = floor(34 * max(0.6, d.k)); for (let i = 0; i < N; i++) { const a = (i / N) * 6.283 + t * 0.8, r = 44 + 8 * sin(i * 2.4), dav = sin(a); d.sbuffi.mostra(i % 3 ? 'fuoco' : 'fiammata', L - dav * 30, cos(a) * r * k, 18 + dav * 9 * -1 + cos(a) * 9, 22, i % 3 ? t * 0.5 + i * 0.17 : 0.1 + 0.25 * ((t * 0.3 + i * 0.13) % 1), { c: [0.3, 0.12, 0.08], arde: 6, lume: 0.1, alfa: k, gira: a + 1.57 }, 15); }
    d.sbuffi.mostra('bolle', L, 0, 18, 58 * k, t / 9, { c: [0.004, 0.003, 0.008], alfa: k }); d.sbuffi.mostra('bolle', L - 1, 0, 18, 50 * k, t / 7 + 0.4, { c: [0.002, 0.002, 0.004], alfa: k, gira: 2 }); d.sbuffi.mostra('bolle', L - 2, 0, 18, 44 * k, t / 8 + 0.7, { c: [0, 0, 0], alfa: k, gira: 4 });
    for (const l of [-1, 1] as const) d.parete(true, l * 11, l, s + 6, s + 118, 14 + 2 * sin(t + l), k, 0);
    for (let i = 0; i < 16; i++) { const u = (t * 0.13 + i / 16) % 1, a = i * 2.39 + u * 7, r = 40 * (1 - u) + 6, id = ['sasso', 'cristallo', 'anello', 'sasso'][i % 4]; if (d.compagnia.schiere.has(id)) d.compagnia.metti(id, { ...q, m: s + 40 + u * 90 }, s + 40 + u * 90, cos(a) * r, 14 + sin(a) * r * 0.5, { roll: t + i, pitch: t * 0.8, s: 2.6 * (1 - u * 0.6), k: 30 + i, vita: 1, ombra: 0 }); }
    for (let i = d.quante(110 * k); i > 0; i--) { const l = random() < 0.5 ? -1 : 1; d.gocce.nasci('brace', s + fra(6, 70), l * fra(7, 16), fra(-3, 14), -l * fra(1, 4), fra(-1, 2), fra(8, 22), fra(0.04, 0.12), 1.2, random() < 0.6 ? [3.2, 1.7, 0.7] : [1.4, 1.8, 3.4], { g: 0, scia: 0.07 }); }
    d.luce(s + 30, 11, 4, 28, [1, 0.6, 0.25], k); d.luce(s + 30, -11, 4, 28, [1, 0.55, 0.3], k); if (g.ogni(t, 3)) { d.lampo(0.3); d.rumore('botto', 0.8, 0); }
  },
};

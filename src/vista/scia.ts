/** La scia: una pennellata che resta in aria dove si è passati. Con la combo prende colori e si allarga; al massimo è un arcobaleno che fa le onde. */
import * as THREE from 'three/webgpu';
import { Tratti, tinta, type V3 } from './tratti';
import { via } from './via';

export const SCIE = {
  base: ['#2b2833', '#e2334a', '#ffb52e', '#2f9a5f', '#3f7be0', '#9a5fe0'],
  arcobaleno: ['#e8483f', '#f2902e', '#f2cf32', '#3aa66a', '#3d7fd6', '#8f5fd6'],
  tramonto: ['#5b2a6b', '#a23b72', '#e8556a', '#ff8a4a', '#ffc04d', '#ffe9a8'],
  menta: ['#0f5f54', '#1f8f7a', '#4cc3a0', '#8fe3c4', '#c9f4e0', '#ffffff'],
  caramella: ['#ff4f8b', '#ffffff', '#ff4f8b', '#ffffff', '#ff4f8b', '#ffffff'],
  notte: ['#141a4a', '#24308a', '#4a55c8', '#8a8df0', '#ffd84d', '#ffffff'],
  brace: ['#3a1410', '#8f2010', '#e8431a', '#ff8a1f', '#ffc83d', '#fff2b0'],
  oro: ['#6b4a10', '#b8860b', '#e8b53c', '#ffd84d', '#fff2b0', '#ffffff'],
  acqua: ['#0d3b66', '#1f6fa8', '#3fa7d6', '#7fd0ea', '#c9ebf7', '#ffffff'],
} as const satisfies Record<string, readonly string[]>;
export type SciaId = keyof typeof SCIE;
const PASSO = 0.55, LUNGA = 26;
export class Scia {
  private pp: { m: number; x: number; y: number }[] = [];
  private v = new THREE.Vector3();
  private forza = 0;
  azzera(): void { this.pp.length = 0; this.forza = 0; }
  /** `calore` 0..1; `quota` = altezza del corpo rispetto al percorso */
  aggiorna(t: Tratti, s: number, x: number, quota: number, tempo: number, dt: number, calore: number, quale: SciaId, quiete: number): void {
    const p = this.pp, u = p[p.length - 1];
    if (u && s < u.m) p.length = 0;
    if (!u || s - u.m >= PASSO) { p.push({ m: s, x, y: quota }); if (p.length > LUNGA) p.shift(); }
    this.forza += (calore - this.forza) * Math.min(1, dt * 4);
    const f = this.forza, colori = SCIE[quale] ?? SCIE.base, n = f < 0.04 ? 1 : Math.min(colori.length, 2 + Math.floor(f * 4.6)), largo = 0.055 + f * 0.05, al = (0.5 + f * 0.42) * (1 - quiete * 0.35);
    if (p.length < 3) return;
    const punti = [...p, { m: s, x, y: quota }], k = punti.length;
    for (let i = 0; i < n; i++) {
      const o = (i - (n - 1) / 2) * largo * 1.02, pp: V3[] = punti.map((q, j) => { const eta = 1 - j / (k - 1), onda = Math.sin(q.m * 1.15 - tempo * 7 + i * 0.35) * 0.1 * f * eta * 2; via.punto(q.m, q.x + o * (1 + eta * 0.9 * f), q.y - 0.08 - eta * 0.42 + onda, this.v); return [this.v.x, this.v.y, this.v.z]; });
      t.linea(pp, (z) => largo * (0.3 + 0.9 * z) * (n === 1 ? 0.8 : 1.16), tinta(colori[i]), { alfa: (z) => al * Math.min(1, z * 2.6), morbida: false, seme: i + 40, trema: 0.16 });
    }
  }
}

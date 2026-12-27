/** Ago e filo: come si cuce qualcosa addosso a una V. Coordinate dell'uccello: x a destra, y in alto, z verso la coda. */
import * as THREE from 'three/webgpu';
import { Tratti, type V3 } from './tratti';
import type { Uccello } from './uccello';

type N3 = readonly [number, number, number];
export class Ago {
  private v = new THREE.Vector3();
  tempo = 0;
  t!: Tratti;
  u!: Uccello;
  alfa = 1;
  prendi(t: Tratti, u: Uccello, tempo: number, alfa = 1): this { this.t = t; this.u = u; this.tempo = tempo; this.alfa = alfa; return this; }
  P(x: number, y: number, z: number): V3 { const s = this.u.scala; this.v.set(x * s, y * s, z * s).applyMatrix4(this.u.m); return [this.v.x, this.v.y, this.v.z]; }
  /** punto su un'ala: lato -1 o 1, da 0 (petto) a 4 (punta) */
  ala(l: number, k: number): V3 { const a = this.u.ali[l < 0 ? 0 : 1], i = Math.min(3, Math.floor(k)), f = k - i, p = a[i], q = a[i + 1]; return [p[0] + (q[0] - p[0]) * f, p[1] + (q[1] - p[1]) * f, p[2] + (q[2] - p[2]) * f]; }
  private pp(v: readonly N3[]): V3[] { return v.map(([x, y, z]) => this.P(x, y, z)); }
  /** forma piena col contorno a pennarello */
  f(v: readonly N3[], c: string, o: { w?: number; bordo?: string | null; morbida?: boolean; avanti?: number; seme?: number } = {}): this {
    const q = this.pp(v), m = !!o.morbida, av = (o.avanti ?? 0.06) * this.u.scala; this.t.piena(q, c, { alfa: this.alfa, avanti: av, morbida: m });
    if (o.bordo !== null) this.t.linea([...q, q[0]], (o.w ?? 0.03) * this.u.scala, o.bordo ?? '#17151a', { alfa: this.alfa, avanti: av + 0.012, morbida: m, seme: o.seme ?? 3 }); return this;
  }
  l(v: readonly N3[], w: number | ((u: number) => number), c = '#17151a', o: { morbida?: boolean; avanti?: number; orlo?: number; seme?: number; alfa?: number } = {}): this { const s = this.u.scala; this.t.linea(this.pp(v), typeof w === 'number' ? w * s : (u) => w(u) * s, c, { alfa: this.alfa * (o.alfa ?? 1), morbida: o.morbida, avanti: (o.avanti ?? 0.07) * s, orlo: o.orlo ? o.orlo * s : undefined, seme: o.seme }); return this; }
  /** tondo visto da dietro, sul piano x-y (o x-z se `piatto`) */
  o(x: number, y: number, z: number, rx: number, ry: number, c: string | null, o: { w?: number; bordo?: string | null; piatto?: boolean; avanti?: number; n?: number } = {}): this {
    const n = o.n ?? 12, v: N3[] = Array.from({ length: n }, (_, i) => { const a = (i / n) * 6.283; return o.piatto ? [x + Math.cos(a) * rx, y, z + Math.sin(a) * ry] : [x + Math.cos(a) * rx, y + Math.sin(a) * ry, z]; });
    if (c) return this.f(v, c, { w: o.w, bordo: o.bordo, avanti: o.avanti }); const q = this.pp([...v, v[0]]); this.t.linea(q, (o.w ?? 0.03) * this.u.scala, o.bordo ?? '#17151a', { alfa: this.alfa, avanti: (o.avanti ?? 0.07) * this.u.scala, morbida: false }); return this;
  }
  /** tratto sciolto, in punti già della scena */
  libero(v: readonly V3[], w: number | ((u: number) => number), c: string, o: { alfa?: number; avanti?: number; morbida?: boolean; seme?: number } = {}): this { const s = this.u.scala; this.t.linea(v, typeof w === 'number' ? w * s : (u) => w(u) * s, c, { alfa: (o.alfa ?? 1) * this.alfa, avanti: (o.avanti ?? 0.04) * s, morbida: o.morbida, seme: o.seme }); return this; }
  /** stoffa al vento, dal collo all'indietro */
  nastro(x: number, y: number, lungo: number, w: number, c: string, o: { fase?: number; righe?: string; largo?: number } = {}): this {
    const n = 7, v: N3[] = Array.from({ length: n }, (_, i) => { const u = i / (n - 1), a = this.tempo * 9 - u * 5 + (o.fase ?? 0); return [x + Math.sin(a) * 0.09 * u + (o.largo ?? 0) * u, y + Math.sin(a * 0.8 + 1) * 0.07 * u - u * u * 0.1, 0.02 + u * lungo]; });
    this.l(v, (u) => w * (1 + u * 0.25) + 0.045, '#17151a', { avanti: 0.05 }).l(v, (u) => w * (1 + u * 0.25), c, { avanti: 0.065 });
    if (o.righe) for (let i = 1; i < n - 1; i++) { const [px, py, pz] = v[i]; this.l([[px - w * 0.45, py, pz], [px + w * 0.45, py, pz]], w * 0.36, o.righe, { avanti: 0.08, morbida: false }); }
    return this;
  }
}

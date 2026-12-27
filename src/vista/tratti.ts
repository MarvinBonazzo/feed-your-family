/** Tratti di pennarello che vivono nello spazio: si danno i punti, e ogni fotogramma diventano nastri rivolti all'obiettivo, col contorno chiaro e la mano che trema. */
import * as THREE from 'three/webgpu';
import * as TSL from 'three/tsl';
import { illumina } from './luci';
const { Fn, attribute, positionWorld, varying, vec4 } = TSL as any;

export type V3 = readonly [number, number, number];
const c0 = new THREE.Color(), note = new Map<string, V3>();
export const tinta = (c: string): V3 => { let v = note.get(c); if (!v) { c0.set(c); note.set(c, (v = [c0.r, c0.g, c0.b])); } return v; };
export const NERO = '#141217', BIANCO = '#ffffff';

export class Tratti {
  readonly mesh: THREE.Mesh;
  private pos: Float32Array;
  private col: Float32Array;
  private idx: Uint32Array;
  private nv = 0;
  private ni = 0;
  private geo = new THREE.BufferGeometry();
  private cx = 0; private cy = 0; private cz = 0;
  /** quale dei disegni alternati */
  quadro = 0;
  constructor(readonly max = 6000, ordine = 4, luce = true) {
    this.pos = new Float32Array(max * 3); this.col = new Float32Array(max * 4); this.idx = new Uint32Array(max * 6);
    const { geo } = this;
    for (const [n, a, k] of [['position', this.pos, 3], ['tinta', this.col, 4]] as const) { const b = new THREE.BufferAttribute(a, k); b.setUsage(THREE.DynamicDrawUsage); geo.setAttribute(n, b); }
    const i = new THREE.BufferAttribute(this.idx, 1); i.setUsage(THREE.DynamicDrawUsage); geo.setIndex(i);
    const mat = new THREE.MeshBasicNodeMaterial({ name: 'tratti', forceSinglePass: true, side: THREE.DoubleSide, transparent: true, depthWrite: true, fog: false, toneMapped: false });
    const c = varying(attribute('tinta', 'vec4')) as any;
    mat.colorNode = Fn(() => vec4(luce ? illumina(c.rgb, positionWorld) : c.rgb, c.a))();
    this.mesh = new THREE.Mesh(geo, mat);
    this.mesh.frustumCulled = false; this.mesh.renderOrder = ordine;
  }
  inizia(camera: THREE.Camera): void { this.nv = this.ni = 0; const e = camera.matrixWorld.elements; this.cx = e[12]; this.cy = e[13]; this.cz = e[14]; }
  fine(): void {
    const { geo } = this;
    geo.setDrawRange(0, this.ni);
    this.mesh.visible = this.ni > 0;
    for (const n of ['position', 'tinta']) { const a = geo.attributes[n] as THREE.BufferAttribute; a.clearUpdateRanges(); a.addUpdateRange(0, this.nv * a.itemSize); a.needsUpdate = true; }
    const i = geo.index!; i.clearUpdateRanges(); i.addUpdateRange(0, this.ni); i.needsUpdate = true;
  }
  private v(x: number, y: number, z: number, c: V3, a: number): number {
    if (this.nv >= this.max) return this.max - 1;
    const i = this.nv++;
    this.pos[i * 3] = x; this.pos[i * 3 + 1] = y; this.pos[i * 3 + 2] = z;
    this.col[i * 4] = c[0]; this.col[i * 4 + 1] = c[1]; this.col[i * 4 + 2] = c[2]; this.col[i * 4 + 3] = a;
    return i;
  }
  private t(a: number, b: number, c: number): void { if (this.ni + 3 <= this.idx.length) { this.idx[this.ni++] = a; this.idx[this.ni++] = b; this.idx[this.ni++] = c; } }
  private trema(i: number): number { const n = Math.sin(i * 12.9898 + this.quadro * 78.233) * 43758.5453; return (n - Math.floor(n) - 0.5) * 2; }

  /** curva morbida per i punti dati */
  static morbida(pp: readonly V3[], per = 5): V3[] {
    const out: V3[] = [], n = pp.length;
    for (let i = 0; i + 1 < n; i++) {
      const a = pp[Math.max(0, i - 1)], b = pp[i], c = pp[i + 1], d = pp[Math.min(n - 1, i + 2)];
      for (let j = 0; j < per; j++) { const u = j / per, u2 = u * u, u3 = u2 * u; out.push([0, 1, 2].map((k) => 0.5 * (2 * b[k] + (c[k] - a[k]) * u + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * u2 + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * u3)) as unknown as V3); }
    }
    out.push(pp[n - 1]);
    return out;
  }
  /**
   * Una linea spessa `w` metri (o `w(u)` lungo la linea). `orlo` = contorno chiaro attorno, `avanti` = quanto sta più vicina all'obiettivo di dov'è davvero.
   */
  linea(pp: readonly V3[], w: number | ((u: number) => number), colore: string | V3, o: { alfa?: number | ((u: number) => number); orlo?: number; orloC?: string; avanti?: number; trema?: number; seme?: number; morbida?: boolean } = {}): void {
    const q = o.morbida === false ? pp : Tratti.morbida(pp);
    if (o.orlo) this.nastro(q, (u) => (typeof w === 'number' ? w : w(u)) + o.orlo! * 2, tinta(o.orloC ?? BIANCO), o.alfa ?? 1, (o.avanti ?? 0) - 0.12, o.trema ?? 0.12, o.seme ?? 1);
    this.nastro(q, w, typeof colore === 'string' ? tinta(colore) : colore, o.alfa ?? 1, o.avanti ?? 0, o.trema ?? 0.12, o.seme ?? 1);
  }
  private nastro(q: readonly V3[], w: number | ((u: number) => number), c: V3, alfa: number | ((u: number) => number), avanti: number, trema: number, seme: number): void {
    const n = q.length, { cx, cy, cz } = this;
    let l0 = -1, r0 = -1;
    for (let i = 0; i < n; i++) {
      const a = q[Math.max(0, i - 1)], b = q[Math.min(n - 1, i + 1)], p = q[i], u = n > 1 ? i / (n - 1) : 0;
      let ex = cx - p[0], ey = cy - p[1], ez = cz - p[2];
      const el = Math.hypot(ex, ey, ez) || 1; ex /= el; ey /= el; ez /= el;
      const tx = b[0] - a[0], ty = b[1] - a[1], tz = b[2] - a[2];
      let sx = ty * ez - tz * ey, sy = tz * ex - tx * ez, sz = tx * ey - ty * ex;
      const sl = Math.hypot(sx, sy, sz) || 1, larga = (typeof w === 'number' ? w : w(u)) * 0.5, k = larga * (1 + this.trema(i * 3 + seme * 17) * trema) / sl, k2 = larga * (1 + this.trema(i * 3 + seme * 31 + 1) * trema) / sl, al = typeof alfa === 'number' ? alfa : alfa(u);
      const x = p[0] + ex * avanti, y = p[1] + ey * avanti, z = p[2] + ez * avanti;
      const l = this.v(x + sx * k, y + sy * k, z + sz * k, c, al), r = this.v(x - sx * k2, y - sy * k2, z - sz * k2, c, al);
      if (l0 >= 0) { this.t(l0, r0, l); this.t(r0, r, l); }
      // punte tonde
      if ((i === 0 || i === n - 1) && larga > 0.004) {
        sx /= sl; sy /= sl; sz /= sl;
        const tl = Math.hypot(tx, ty, tz) || 1, g = i === 0 ? -1 : 1, fx = (tx / tl) * g, fy = (ty / tl) * g, fz = (tz / tl) * g, m = this.v(x, y, z, c, al);
        let prima = l;
        for (let j = 1; j <= 5; j++) { const an = (j / 6) * Math.PI, ca = Math.cos(an) * larga, sa = Math.sin(an) * larga, nn = this.v(x + sx * ca + fx * sa, y + sy * ca + fy * sa, z + sz * ca + fz * sa, c, al); this.t(m, prima, nn); prima = nn; }
        this.t(m, prima, r);
      }
      l0 = l; r0 = r;
    }
  }
  /** una forma piena, piatta, dai punti del bordo */
  piena(pp: readonly V3[], colore: string | V3, o: { alfa?: number; avanti?: number; morbida?: boolean } = {}): void {
    const q = o.morbida ? Tratti.morbida([...pp, pp[0]], 4) : pp, c = typeof colore === 'string' ? tinta(colore) : colore, av = o.avanti ?? 0, al = o.alfa ?? 1;
    let mx = 0, my = 0, mz = 0;
    for (const p of q) { mx += p[0]; my += p[1]; mz += p[2]; }
    mx /= q.length; my /= q.length; mz /= q.length;
    const sp = (p: V3): number => { const ex = this.cx - p[0], ey = this.cy - p[1], ez = this.cz - p[2], l = Math.hypot(ex, ey, ez) || 1; return this.v(p[0] + (ex / l) * av, p[1] + (ey / l) * av, p[2] + (ez / l) * av, c, al); };
    const m = sp([mx, my, mz]), ii = q.map(sp);
    for (let i = 0; i < ii.length; i++) this.t(m, ii[i], ii[(i + 1) % ii.length]);
  }
  libera(): void { this.geo.dispose(); (this.mesh.material as THREE.Material).dispose(); }
}

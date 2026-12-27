/**
 * Il percorso visto da chi vola: l'uccello sta sempre nell'origine e il mondo gli si piega davanti. A ogni fotogramma i prossimi metri finiscono in una piccola
 * tabella che la scheda video usa per curvare terreno ed effetti; le cose rigide si mettono al loro posto da qui.
 */
import * as THREE from 'three/webgpu';
import * as TSL from 'three/tsl';
import { relativa } from '../gioco/terna';
import type { Tracciato } from '../gioco/tracciato';
const { Fn, clamp, float, floor, int, ivec2, mix, normalize, textureLoad, uniform, vec2, vec3 } = TSL as any;

/** metri dietro e davanti, e ogni quanto un campione */
export const DIETRO_V = 24, PASSO_V = 2, CAMPIONI = 136;
export const LONTANO_V = CAMPIONI * PASSO_V - DIETRO_V - PASSO_V * 2;

class Via {
  private dati = new Float32Array(CAMPIONI * 4 * 4);
  readonly tex = new THREE.DataTexture(this.dati, CAMPIONI, 4, THREE.RGBAFormat, THREE.FloatType);
  /** metri volati, a giri di 960 perché i numeri restino precisi sulla scheda video */
  readonly s = uniform(0);
  /** quanto è inclinato il mondo rispetto a chi vola: serve al cielo */
  readonly mondo = new THREE.Quaternion();
  sv = 0;
  private A = new Float32Array(12);
  private T = new Float32Array(12);
  private R = new Float32Array(12);
  private ang = [0, 0, 0, 0, 0];
  private m = new THREE.Matrix4();
  private tr: Tracciato | null = null;
  constructor() { this.tex.minFilter = this.tex.magFilter = THREE.NearestFilter; this.tex.needsUpdate = true; }

  aggiorna(tr: Tracciato, s: number): void {
    const { A, T, R, dati: d } = this;
    this.tr = tr; this.sv = s;
    this.s.value = ((s % 960) + 960) % 960;
    tr.terna(s, A);
    for (let i = 0; i < CAMPIONI; i++) {
      const q = s - DIETRO_V + i * PASSO_V;
      tr.terna(q, T); relativa(A, T, R);
      const st = q > 0 ? tr.angoli(q, this.ang)[3] : 0;
      for (let r = 0; r < 4; r++) { const k = (r * CAMPIONI + i) * 4; d[k] = R[r * 3]; d[k + 1] = R[r * 3 + 1]; d[k + 2] = R[r * 3 + 2]; d[k + 3] = r === 0 ? st : 0; }
    }
    this.tex.needsUpdate = true;
    // il mondo: come appare a chi vola, capriole comprese
    const c = tr.angoli(s, this.ang)[4], cr = Math.cos(c), sr = Math.sin(c);
    const D = [A[3], A[4], A[5]], U = [A[6], A[7], A[8]], F = [A[9], A[10], A[11]];
    const dd = D.map((x, i) => x * cr + U[i] * sr), uu = U.map((x, i) => x * cr - D[i] * sr);
    this.m.set(dd[0], dd[1], dd[2], 0, uu[0], uu[1], uu[2], 0, -F[0], -F[1], -F[2], 0, 0, 0, 0, 1);
    this.mondo.setFromRotationMatrix(this.m);
  }
  /** mette una cosa nel punto (x di lato, y in alto) a `m` metri dalla partenza */
  matrice(m: number, x: number, y: number, out: THREE.Matrix4): THREE.Matrix4 {
    const { A, T, R } = this;
    this.tr!.terna(this.sv, A); this.tr!.terna(m, T); relativa(A, T, R);
    return out.set(R[3], R[6], -R[9], R[0] + R[3] * x + R[6] * y, R[4], R[7], -R[10], R[1] + R[4] * x + R[7] * y, R[5], R[8], -R[11], R[2] + R[5] * x + R[8] * y, 0, 0, 0, 1);
  }
  punto(m: number, x: number, y: number, out: THREE.Vector3): THREE.Vector3 {
    const { A, T, R } = this;
    this.tr!.terna(this.sv, A); this.tr!.terna(m, T); relativa(A, T, R);
    return out.set(R[0] + R[3] * x + R[6] * y, R[1] + R[4] * x + R[7] * y, R[2] + R[5] * x + R[8] * y);
  }
  stretto(m: number): number { return this.tr ? this.tr.angoli(Math.max(0, m), this.ang)[3] : 0; }
}
export const via = new Via();

/** piega un punto: x di lato, y in alto, d = metri davanti a chi vola */
export const piega = Fn(([p]: any) => {
  const f = clamp(p.z.add(DIETRO_V).div(PASSO_V), 0, CAMPIONI - 2).toVar(), i = int(floor(f)).toVar(), u = f.sub(floor(f)).toVar();
  const l = (r: number): any => mix(textureLoad(via.tex, ivec2(i, int(r))).xyz, textureLoad(via.tex, ivec2(i.add(1), int(r))).xyz, u);
  return l(0).add(l(1).mul(p.x)).add(l(2).mul(p.y));
});
/** gira una direzione (x di lato, y in alto, z = in avanti) nel punto a `d` metri */
export const gira = Fn(([v, d]: any) => {
  const i = int(clamp(floor(d.add(DIETRO_V).div(PASSO_V).add(0.5)), 0, CAMPIONI - 1)).toVar(), l = (r: number): any => textureLoad(via.tex, ivec2(i, int(r))).xyz;
  return normalize(l(1).mul(v.x).add(l(2).mul(v.y)).add(l(3).mul(v.z)));
});
/** quanto è stretta la gola a `d` metri */
export const stretta = Fn(([d]: any) => {
  const f = clamp(d.add(DIETRO_V).div(PASSO_V), 0, CAMPIONI - 2).toVar(), i = int(floor(f)).toVar();
  return mix(textureLoad(via.tex, ivec2(i, int(0))).w, textureLoad(via.tex, ivec2(i.add(1), int(0))).w, f.sub(floor(f)));
});
export { float, vec2, vec3 };

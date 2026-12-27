/** Tante figurine piatte in un colpo solo, sempre girate verso l'obiettivo: vermi, disegni dello sfondo, schizzi, numeri, scintille. */
import * as THREE from 'three/webgpu';
import * as TSL from 'three/tsl';
import { illumina } from './luci';
const { Fn, attribute, cameraProjectionMatrix, cameraViewMatrix, clamp, cos, mix, sin, texture, varying, vec2, vec4 } = TSL as any;

const PASSO = 16;
export class Stuolo {
  readonly mesh: THREE.Mesh;
  private dati: Float32Array;
  private buf: THREE.InstancedInterleavedBuffer;
  private geo = new THREE.InstancedBufferGeometry();
  n = 0;
  constructor(readonly max: number, readonly tex: THREE.Texture, o: { ordine?: number; profondita?: boolean; scrive?: boolean; luce?: boolean } = {}) {
    const g = this.geo, b = (this.buf = new THREE.InstancedInterleavedBuffer((this.dati = new Float32Array(max * PASSO)), PASSO, 1));
    b.setUsage(THREE.DynamicDrawUsage);
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-0.5, -0.5, 0, 0.5, -0.5, 0, -0.5, 0.5, 0, 0.5, 0.5, 0]), 3));
    g.setIndex([0, 1, 2, 2, 1, 3]);
    ['ia', 'ib', 'ic', 'id'].forEach((k, i) => g.setAttribute(k, new THREE.InterleavedBufferAttribute(b, 4, i * 4)));
    g.instanceCount = 0;
    const m = new THREE.MeshBasicNodeMaterial({ name: 'stuolo', forceSinglePass: true, transparent: true, depthWrite: !!o.scrive, depthTest: o.profondita !== false, fog: false, toneMapped: false, side: THREE.DoubleSide });
    // colore già moltiplicato: la stessa passata fa figurine coprenti e scintille che sommano luce
    m.blending = THREE.CustomBlending; m.blendSrc = THREE.OneFactor; m.blendDst = THREE.OneMinusSrcAlphaFactor; m.blendSrcAlpha = THREE.OneFactor; m.blendDstAlpha = THREE.OneMinusSrcAlphaFactor;
    const p = attribute('position', 'vec3') as any, A = attribute('ia', 'vec4') as any, B = attribute('ib', 'vec4') as any, C = attribute('ic', 'vec4') as any, D = attribute('id', 'vec4') as any;
    const vuv = varying(vec2(0)) as any, vc = varying(vec4(0)) as any, vb = varying(vec2(0)) as any, vp = varying(vec4(0)) as any;
    m.vertexNode = Fn(() => {
      const c = cos(A.w), s = sin(A.w), q = vec2(p.x.mul(B.x), p.y.mul(B.y)), r = vec2(q.x.mul(c).sub(q.y.mul(s)), q.x.mul(s).add(q.y.mul(c)));
      vuv.assign(vec2(C.x.add(p.x.add(0.5).mul(C.z)), C.y.add(p.y.negate().add(0.5).mul(C.w)))); vc.assign(D); vb.assign(B.zw); vp.assign(vec4(A.xyz, 1));
      const v = cameraViewMatrix.mul(vec4(A.xyz, 1));
      return cameraProjectionMatrix.mul(vec4(v.x.add(r.x), v.y.add(r.y), v.z, 1));
    })();
    m.fragmentNode = Fn(() => {
      const t = texture(tex, vuv), a = t.a.mul(vc.a).toVar(), c = t.rgb.mul(vc.rgb).toVar();
      a.lessThan(0.01).discard();
      if (o.luce !== false) c.assign(mix(c, illumina(c, vp.xyz), clamp(vb.y, 0, 1)));
      return vec4(c.mul(a), a.mul(vb.x.oneMinus()));
    })();
    this.mesh = new THREE.Mesh(g, m);
    this.mesh.frustumCulled = false; this.mesh.renderOrder = o.ordine ?? 0;
  }
  inizia(): void { this.n = 0; }
  /** centro, misure, rotazione; ritaglio del foglio; colore; `somma` 1 = luce pura; `luce` 1 = prende la luce del mondo */
  metti(x: number, y: number, z: number, w: number, h: number, rot: number, u: number, v: number, du: number, dv: number, r = 1, g = 1, b = 1, a = 1, somma = 0, luce = 1): void {
    if (this.n >= this.max || a <= 0) return;
    const d = this.dati, k = this.n++ * PASSO;
    d[k] = x; d[k + 1] = y; d[k + 2] = z; d[k + 3] = rot; d[k + 4] = w; d[k + 5] = h; d[k + 6] = somma; d[k + 7] = luce;
    d[k + 8] = u; d[k + 9] = v; d[k + 10] = du; d[k + 11] = dv; d[k + 12] = r; d[k + 13] = g; d[k + 14] = b; d[k + 15] = a;
  }
  fine(): void { this.geo.instanceCount = this.n; this.mesh.visible = this.n > 0; this.buf.clearUpdateRanges(); this.buf.addUpdateRange(0, this.n * PASSO); this.buf.needsUpdate = true; }
  libera(): void { this.geo.dispose(); (this.mesh.material as THREE.Material).dispose(); }
}
/** un foglio di figurine: ogni disegno ha la sua casella */
export function foglioDi(lato: number, col: number, n: number, disegna: (t: CanvasRenderingContext2D, i: number, lato: number) => void): { tex: THREE.CanvasTexture; cella: (i: number) => readonly [number, number, number, number] } {
  const righe = Math.ceil(n / col), c = document.createElement('canvas');
  c.width = col * lato; c.height = righe * lato;
  const t = c.getContext('2d')!;
  for (let i = 0; i < n; i++) { t.save(); t.translate((i % col) * lato, Math.floor(i / col) * lato); t.beginPath(); t.rect(1, 1, lato - 2, lato - 2); t.clip(); disegna(t, i, lato); t.restore(); }
  const x = new THREE.CanvasTexture(c);
  x.colorSpace = THREE.SRGBColorSpace; x.flipY = false; x.anisotropy = 2;
  return { tex: x, cella: (i) => [(i % col) / col, Math.floor(i / col) / righe, 1 / col, 1 / righe] };
}

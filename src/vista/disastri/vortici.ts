/** Imbuti che girano: tornado, trombe marine, mulinelli di neve. Gusci concentrici di polvere che scorre, fitta sui bordi e trasparente al centro. */
import * as THREE from 'three/webgpu';
import * as TSL from 'three/tsl';
import { luceIn, luci } from '../luci';
import { gira, piega } from '../via';
import { trama } from './trama';
const { Fn, abs, attribute, cameraPosition, clamp, cos, dot, float, mix, normalize, pow, sin, smoothstep, time, varying, vec2, vec3, vec4 } = TSL as any;
const MAX = 12, K = 12;
export class Vortici {
  readonly mesh: THREE.Mesh;
  private d = new Float32Array(MAX * K);
  private b = new THREE.InstancedInterleavedBuffer(this.d, K, 1);
  private g = new THREE.InstancedBufferGeometry();
  private n = 0;
  constructor(gusci: number) {
    const { g, b } = this, pp: number[] = [], ii: number[] = [], NA = 28, NH = 22; b.setUsage(THREE.DynamicDrawUsage);
    for (let q = 0; q < gusci; q++) { const k0 = pp.length / 3; for (let h = 0; h <= NH; h++) for (let a = 0; a <= NA; a++) pp.push(a / NA, h / NH, gusci > 1 ? q / (gusci - 1) : 1); for (let h = 0; h < NH; h++) for (let a = 0; a < NA; a++) { const k = k0 + h * (NA + 1) + a; ii.push(k, k + 1, k + NA + 1, k + 1, k + NA + 2, k + NA + 1); } }
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pp), 3)); g.setIndex(ii);
    ['va', 'vb', 'vc'].forEach((k, i) => g.setAttribute(k, new THREE.InterleavedBufferAttribute(b, 4, i * 4)));
    const m = new THREE.MeshBasicNodeMaterial({ name: 'vortici', forceSinglePass: true, transparent: true, depthWrite: false, fog: false, toneMapped: false, side: THREE.DoubleSide });
    const P = attribute('position', 'vec3') as any, A = attribute('va', 'vec4') as any, B = attribute('vb', 'vec4') as any, C = attribute('vc', 'vec4') as any, U = varying(vec4(0)) as any, V = varying(vec4(0)) as any, N = varying(vec3(0)) as any, W = varying(vec3(0)) as any, Q = varying(vec3(0)) as any;
    // A: x d alta raggio | B: forza seme giro svaso | C: colore, bagnato
    m.positionNode = Fn(() => {
      const t = time as any, h = P.y, a = P.x.mul(6.2832), g0 = P.z, r0 = A.w.mul(mix(0.55, 1.12, g0)), bocca = pow(h, 1.7).mul(B.w).add(0.3).add(pow(h.oneMinus(), 6).mul(0.55));
      const bitorzoli = sin(a.mul(3).add(h.mul(9)).sub(t.mul(B.z).mul(3.1))).mul(0.07).add(sin(a.mul(5).sub(h.mul(14)).sub(t.mul(B.z).mul(4.3))).mul(0.045)), r = r0.mul(bocca).mul(bitorzoli.add(1)).toVar();
      const sx = sin(h.mul(3.2).add(t.mul(1.9)).add(B.y.mul(20))).mul(h).mul(A.w).mul(0.75).add(sin(t.mul(0.9).add(B.y.mul(9))).mul(h).mul(A.w).mul(0.8)), sz = cos(h.mul(2.6).add(t.mul(1.5)).add(B.y.mul(13))).mul(h).mul(A.w).mul(0.6);
      const q = piega(vec3(A.x.add(sx).add(cos(a).mul(r)), h.mul(A.z).mul(smoothstep(0, 0.35, B.x)), A.y.add(sz).add(sin(a).mul(r)))).toVar();
      N.assign(gira(vec3(cos(a), 0.12, sin(a)), A.y)); U.assign(vec4(P.x, h, g0, B.y)); V.assign(vec4(B.x, B.z, 0, C.w)); Q.assign(C.xyz); W.assign(luceIn(q));
      return q;
    })();
    m.colorNode = Fn(() => {
      const t = time as any, h = U.y, g0 = U.z, sp = V.y, qui = normalize(cameraPosition.sub(TSL.positionWorld)), nv = abs(dot(normalize(N), qui)).toVar();
      const uv = vec2(U.x.mul(2).add(h.mul(1.5)).sub(t.mul(sp).mul(mix(0.55, 0.36, g0))), h.mul(1.25).sub(U.x.mul(0.6)).add(g0.mul(0.37)).add(U.w)), n = trama(uv) as any, n2 = trama(uv.mul(vec2(2, 3.1)).add(0.3)) as any;
      const dens = smoothstep(mix(0.2, 0.42, g0), 0.85, n.r.mul(0.6).add(n2.b.mul(0.45))), fili = pow(n2.a, 2);
      const a = dens.mul(pow(nv, 0.75)).mul(mix(0.95, 0.62, g0)).mul(smoothstep(1, 0.72, h)).mul(smoothstep(0, 0.4, V.x)).toVar();
      const l = dot(normalize(N), normalize(vec3(-0.72, 0.5, 0.45))).mul(0.42).add(0.66), base = Q.mul(mix(0.55, 1.25, n.g)).mul(l).toVar();
      base.assign(mix(base, vec3(0.96, 0.99, 1), V.w.mul(smoothstep(0.55, 0.95, n2.b.mul(0.7).add(fili.mul(0.5))))));
      return vec4(clamp(base.mul((luci.giorno as any)).add(W.mul(base).mul(1.6)).add((luci.lampo as any).mul(0.35)), 0, 1.1), clamp(a, 0, 1));
    })();
    this.mesh = new THREE.Mesh(g, m); this.mesh.frustumCulled = false; this.mesh.renderOrder = 7;
  }
  inizia(): void { this.n = 0; }
  metti(x: number, d: number, alta: number, raggio: number, forza: number, seme: number, giro: number, svaso: number, c: readonly [number, number, number], bagnato = 0): void {
    if (this.n >= MAX || forza <= 0.01 || d < -6) return;
    this.d.set([x, d, alta, raggio, forza, seme % 1, giro, svaso, c[0], c[1], c[2], bagnato], this.n++ * K);
  }
  fine(): void { this.g.instanceCount = this.n; this.mesh.visible = this.n > 0; this.b.needsUpdate = true; }
  libera(): void { this.g.dispose(); (this.mesh.material as THREE.Material).dispose(); }
}
export { float };

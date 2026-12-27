/** Muri che si arricciano: l'onda gigante e la protuberanza solare. Una sezione che si avvolge su se stessa, tirata lungo il percorso. */
import * as THREE from 'three/webgpu';
import * as TSL from 'three/tsl';
import { luceIn, luci } from '../luci';
import { gira, piega, via } from '../via';
import { trama } from './trama';
const { Fn, attribute, cameraPosition, clamp, dot, exp, float, max, mix, normalize, positionWorld, pow, reflect, sin, smoothstep, time, varying, vec2, vec3, vec4 } = TSL as any;
/** profilo: quanto fuori dal bordo (+ = dentro al muro), quanto in alto; dal dorso alla cresta, al labbro, alla pancia, ai piedi */
const PROFILO: readonly (readonly [number, number])[] = [[26, -0.02], [18, 0.13], [12, 0.38], [7.6, 0.7], [4.2, 0.92], [2, 1.0], [0.4, 0.99], [-1.1, 0.91], [-1.75, 0.79], [-1.3, 0.77], [-0.2, 0.86], [1.2, 0.84], [2.05, 0.66], [2.1, 0.44], [1.6, 0.24], [0.8, 0.1], [0, 0.03], [-1, -0.01]];
const MAX = 6, K = 12;
export class Onde {
  readonly mesh: THREE.Mesh;
  private d = new Float32Array(MAX * K);
  private b = new THREE.InstancedInterleavedBuffer(this.d, K, 1);
  private g = new THREE.InstancedBufferGeometry();
  private n = 0;
  constructor(readonly plasma: boolean) {
    const { g, b } = this, NU = 44, NV = 44; b.setUsage(THREE.DynamicDrawUsage);
    const c = new THREE.CatmullRomCurve3(PROFILO.map(([x, y]) => new THREE.Vector3(x * 0.1, y, 0)), false, 'centripetal'), pp: number[] = [], nn: number[] = [], ii: number[] = [];
    for (let u = 0; u <= NU; u++) for (let v = 0; v <= NV; v++) { const p = c.getPoint(v / NV), t = c.getTangent(v / NV); pp.push(p.x * 10, p.y, u / NU); const l = Math.hypot(t.x * 10, t.y * 6) || 1; nn.push((-t.y * 6) / l, (t.x * 10) / l, v / NV); }
    for (let u = 0; u < NU; u++) for (let v = 0; v < NV; v++) { const k = u * (NV + 1) + v; ii.push(k, k + 1, k + NV + 1, k + 1, k + NV + 2, k + NV + 1); }
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pp), 3)); g.setAttribute('prof', new THREE.BufferAttribute(new Float32Array(nn), 3)); g.setIndex(ii);
    ['oa', 'ob', 'oc'].forEach((k, i) => g.setAttribute(k, new THREE.InterleavedBufferAttribute(b, 4, i * 4)));
    const m = new THREE.MeshBasicNodeMaterial({ name: 'onde', forceSinglePass: true, transparent: true, depthWrite: true, fog: false, toneMapped: false, side: THREE.DoubleSide, alphaTest: 0.05 });
    const P = attribute('position', 'vec3') as any, N0 = attribute('prof', 'vec3') as any, A = attribute('oa', 'vec4') as any, B = attribute('ob', 'vec4') as any, C = attribute('oc', 'vec4') as any, L = varying(vec4(0)) as any, D = varying(float(0)) as any, N = varying(vec3(0)) as any, V = varying(vec4(0)) as any, W = varying(vec3(0)) as any;
    // A: x del bordo, verso (+1 il muro sta a destra), da, db | B: alta, vita, seme | C: lontano (1 = non può coprire chi vola)
    m.positionNode = Fn(() => {
      const t = time as any, d = mix(A.z, A.w, P.z).toVar(), s = d.add(via.s), capi = smoothstep(0, 0.12, P.z).mul(smoothstep(1, 0.84, P.z)).toVar();
      // sul dorso l'acqua ha i suoi rigonfi: mai una superficie liscia
      const dorso0 = smoothstep(2, 7, P.x).mul(smoothstep(26, 16, P.x)), gobbe = sin(s.mul(0.23).add(t.mul(1.1))).mul(0.09).add(sin(s.mul(0.61).sub(t.mul(1.7))).mul(0.045)).add(1), h = B.x.mul(gobbe).mul(capi.mul(0.94).add(0.06)).mul(B.y).mul(sin(s.mul(0.9).add(P.x.mul(0.8)).add(t.mul(1.4))).mul(0.09).add(sin(s.mul(1.7).sub(P.x.mul(0.5)).sub(t.mul(1.9))).mul(0.05)).mul(dorso0).add(1)).toVar();
      const out = P.x.mul(B.x.div(6)).mul(mix(1, capi, 0.4)).add(sin(s.mul(0.8).add(t.mul(2.3))).mul(0.22).mul(P.y)).toVar();
      N.assign(gira(normalize(vec3(N0.x.mul(A.y), N0.y, sin(s.mul(0.23).add(t.mul(1.1))).mul(-0.12))), d)); D.assign(smoothstep(-0.6, 2.6, d).max(C.x)); L.assign(vec4(s, N0.z, P.y, capi)); V.assign(vec4(B.y, B.z, B.x, P.x));
      const q = piega(vec3(A.x.add(out.mul(A.y)), h.mul(P.y), d)).toVar(); W.assign(luceIn(q)); return q;
    })();
    m.colorNode = Fn(() => {
      const t = time as any, v = L.y, alt = L.z, s = L.x, qui = normalize(cameraPosition.sub(positionWorld)).toVar(), n1 = normalize(N) as any, n0 = n1.mul(dot(n1, qui).lessThan(0).select(-1, 1)).toVar(), sole = normalize(vec3(-0.72, 0.66, 0.34));
      const uv = vec2(s.mul(0.075), v.mul(1.9)), r1 = trama(uv.mul(vec2(1.6, 0.7)).add(vec2(0, t.mul(-0.16)))) as any, r2 = trama(uv.mul(vec2(4.7, 1.5)).add(vec2(t.mul(0.03), t.mul(-0.3)))) as any;
      if (plasma) {
        // fili di fuoco che risalgono l'arco, ognuno per conto suo: fra l'uno e l'altro si vede attraverso
        const onda = r2.r.sub(0.5).mul(0.05).add(sin(v.mul(6).add(s.mul(0.4)).add(t.mul(1.3))).mul(0.035)), f1 = trama(vec2(s.mul(0.115).add(onda), v.mul(0.2).sub(t.mul(0.07)))) as any, f2 = trama(vec2(s.mul(0.34).add(onda.mul(1.7)).add(0.4), v.mul(0.42).sub(t.mul(0.17)))) as any, brace = trama(vec2(s.mul(0.05), v.mul(0.8).sub(t.mul(0.28)))) as any;
        const fili = pow(clamp(f1.b, 0, 1), 5).mul(1.25).add(pow(clamp(f2.b, 0, 1), 6).mul(0.95)), massa = smoothstep(0.42, 0.85, brace.r.mul(0.7).add(brace.g.mul(0.4))).mul(0.34), cal = clamp(fili.mul(brace.r.mul(0.9).add(0.5)).add(massa), 0, 1.6).toVar();
        const c = vec3(1).sub(exp(vec3(pow(cal, 0.62).mul(3).add(0.12), pow(cal, 1.35).mul(1.05), pow(cal, 3).mul(0.2)).mul(-1.3))), orlo = pow(clamp(TSL.abs(dot(n0, qui)), 0, 1), 0.6);
        const a = clamp(smoothstep(0.08, 0.62, cal).mul(1.05), 0, 1).mul(orlo.mul(0.45).add(0.55)).mul(smoothstep(0, 0.35, V.x)).mul(smoothstep(0, 0.06, alt.add(0.03))).mul(smoothstep(0.03, 0.55, L.w)).mul(smoothstep(0, 0.16, v)).mul(D);
        return vec4(c, a);
      }
      const n = normalize(n0.add(vec3(r1.r.sub(0.5), r2.r.sub(0.5), r1.g.sub(0.5)).mul(vec3(0.85, 0.6, 0.85)))).toVar(), fr = pow(clamp(dot(n, qui), 0, 1).oneMinus(), 4).mul(0.5).add(0.04), rf = reflect(qui.negate(), n);
      const cielo = mix(vec3(0.55, 0.74, 0.8), vec3(1, 1, 1), smoothstep(-0.1, 0.55, rf.y)), sottile = smoothstep(0.35, 1, alt).mul(smoothstep(0.98, 0.55, v)), controluce = pow(clamp(dot(qui.negate(), normalize(sole.add(n.mul(0.6)))), 0, 1), 2);
      const corpo = mix(vec3(0.004, 0.115, 0.185), vec3(0.03, 0.46, 0.52), sottile.mul(0.85).add(r1.g.mul(0.24))).add(vec3(0.1, 0.62, 0.52).mul(controluce.add(0.25)).mul(sottile).mul(0.75)).toVar();
      const spec = pow(clamp(dot(rf, sole), 0, 1), 60).mul(1.6).add(pow(clamp(dot(rf, sole), 0, 1), 9).mul(0.16)), c = mix(corpo, cielo, fr).add(spec).toVar();
      // schiuma: sul labbro, a strisce lungo la pancia, a ribollire ai piedi
      const labbro = smoothstep(0.4, 0.47, v).mul(smoothstep(0.62, 0.48, v)), vene = smoothstep(0.6, 0.86, r1.b.mul(0.72).add(r2.b.mul(0.36))), piedi = smoothstep(0.84, 0.95, v), dorso = smoothstep(0.47, 0.41, v).toVar();
      // il dorso: acqua scura e gonfia, rigata dal vento, con la schiuma che ci cola sopra dalla cresta
      const larga = V.w.mul(V.z.div(6)), w1 = trama(vec2(s.mul(0.09).add(larga.mul(0.02)), larga.mul(0.05).add(t.mul(0.06)))) as any, w2 = trama(vec2(s.mul(0.31).sub(t.mul(0.03)), larga.mul(0.085).add(t.mul(0.13)))) as any, w3 = trama(vec2(s.mul(0.055), larga.mul(0.11).add(t.mul(0.09)))) as any, cola = smoothstep(0.74, 1.02, w1.b.mul(0.52).add(w2.b.mul(0.5)).add(w3.r.mul(0.28)).add(smoothstep(6, -1, larga).mul(0.2)).sub(0.12)), onde2 = w1.r.mul(0.5).add(w3.g.mul(0.6));
      c.assign(mix(c, mix(vec3(0.012, 0.15, 0.22), vec3(0.09, 0.5, 0.56), onde2.mul(onde2).mul(1.25)).add(spec.mul(0.5)).add(fr.mul(0.35)), dorso));
      const sch = clamp(labbro.mul(r2.r.mul(1.3).add(0.25)).add(vene.mul(0.36).mul(dorso.oneMinus())).add(piedi.mul(r2.g.mul(1.6).add(0.3))).add(dorso.mul(cola).mul(0.9)), 0, 1);
      c.assign(mix(c, vec3(0.93, 0.985, 1).mul(r2.a.mul(0.22).add(0.8)).mul(clamp(dot(n, sole).mul(0.28).add(0.8), 0.45, 1.1)), sch));
      c.assign(c.mul((luci.giorno as any)).add(W.mul(0.4)).add((luci.lampo as any).mul(0.3)));
      // quello che resta fra l'obiettivo e chi vola si scioglie: non deve coprirlo
      // la cresta è sfrangiata: il labbro finisce in schiuma, non in un bordo dritto
      const vicino = D.oneMinus().toVar(), frangia = max(smoothstep(0.075, 0.0, TSL.abs(v.sub(0.468))).mul(0.92), vicino.mul(1.25)), strappo = smoothstep(frangia.sub(0.12), frangia.add(0.06), r2.r.mul(0.55).add(r1.b.mul(0.4)).add(0.1));
      return vec4(clamp(c, 0, 1.1), smoothstep(0.02, 0.3, L.w).mul(smoothstep(0, 0.3, V.x)).mul(smoothstep(0, 0.12, D)).mul(strappo));
    })();
    this.mesh = new THREE.Mesh(g, m); this.mesh.frustumCulled = false; this.mesh.renderOrder = 6;
  }
  inizia(): void { this.n = 0; }
  metti(x: number, verso: number, da: number, db: number, alta: number, vita: number, seme: number, lontano = false): void { if (this.n >= MAX || vita <= 0.01) return; this.d.set([x, verso, da, db, alta, vita, seme % 1, 0, lontano ? 1 : 0, 0, 0, 0], this.n++ * K); }
  fine(): void { this.g.instanceCount = this.n; this.mesh.visible = this.n > 0; this.b.needsUpdate = true; }
  libera(): void { this.g.dispose(); (this.mesh.material as THREE.Material).dispose(); }
}
export { float, max };

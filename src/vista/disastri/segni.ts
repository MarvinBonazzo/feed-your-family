/** Quello che resta sul foglio dopo: bruciature, bagnato, crepe, brina, polvere. */
import * as THREE from 'three/webgpu';
import * as TSL from 'three/tsl';
import { luci } from '../luci';
import { piega } from '../via';
import { trama } from './trama';
const { Fn, abs, attribute, atan, clamp, exp, float, length, max, mix, sin, smoothstep, time, varying, vec2, vec3, vec4 } = TSL as any;
export const SEGNI = { bruciato: 0, bagnato: 1, crepe: 2, brina: 3, polvere: 4 } as const;
export type Segno = keyof typeof SEGNI;
interface Uno { m: number; x: number; w: number; l: number; tipo: number; seme: number; eta: number }
const MAX = 40, K = 12;
export class Segni {
  readonly mesh: THREE.Mesh;
  private tutti: Uno[] = [];
  private d = new Float32Array(MAX * K);
  private b = new THREE.InstancedInterleavedBuffer(this.d, K, 1);
  private g = new THREE.InstancedBufferGeometry();
  constructor() {
    const { g, b } = this; b.setUsage(THREE.DynamicDrawUsage);
    const pp: number[] = [], ii: number[] = [], N = 6;
    for (let y = 0; y <= N; y++) for (let x = 0; x <= 2; x++) pp.push(x / 2 - 0.5, y / N - 0.5, 0);
    for (let y = 0; y < N; y++) for (let x = 0; x < 2; x++) { const k = y * 3 + x; ii.push(k, k + 1, k + 3, k + 1, k + 4, k + 3); }
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pp), 3)); g.setIndex(ii);
    ['ka', 'kb', 'kc'].forEach((k, i) => g.setAttribute(k, new THREE.InterleavedBufferAttribute(b, 4, i * 4)));
    const m = new THREE.MeshBasicNodeMaterial({ name: 'segni', forceSinglePass: true, transparent: true, depthWrite: false, fog: false, toneMapped: false, side: THREE.DoubleSide });
    const P = attribute('position', 'vec3') as any, A = attribute('ka', 'vec4') as any, B = attribute('kb', 'vec4') as any, U = varying(vec4(0)) as any, V = varying(vec4(0)) as any;
    m.positionNode = Fn(() => { U.assign(vec4(P.xy.mul(2), P.x.mul(A.w), P.y.mul(B.x))); V.assign(vec4(B.yzw, 0)); return piega(vec3(A.x.add(P.x.mul(A.w)), 0.035, A.z.add(P.y.mul(B.x)))); })();
    m.colorNode = Fn(() => {
      const u = U.xy, w = U.zw, tipo = V.x, seme = V.y, eta = V.z, n = trama(w.mul(0.16).add(seme)) as any, r = length(u).add(n.r.sub(0.5).mul(0.75)).toVar(), pieno = smoothstep(0.95, 0.55, r), fibre = n.a;
      // bruciato: nero al centro, bruno al bordo, e un filo di brace che si spegne
      const orlo = exp(abs(r.sub(0.72)).mul(-14)).mul(exp(eta.mul(-1.1))).mul(n.b.mul(1.3)), br = vec4(mix(vec3(0.02, 0.016, 0.016), vec3(0.24, 0.13, 0.05), smoothstep(0.35, 0.8, r)).add(vec3(1.6, 0.45, 0.06).mul(orlo).mul(sin((time as any).mul(9).add(w.x.mul(5))).mul(0.2).add(0.8))), smoothstep(0.98, 0.62, r).mul(0.93));
      const ba = vec4(vec3(0.3, 0.42, 0.5).mul((luci.giorno as any)), smoothstep(0.92, 0.8, r).mul(fibre.mul(0.16).add(0.24)).add(exp(abs(r.sub(0.86)).mul(-26)).mul(0.3)));
      const an = atan(u.y, u.x), raggi = abs(TSL.fract(an.div(6.283).mul(7).add(n.r.mul(1.3)).add(seme)).sub(0.5)), cr = vec4(vec3(0.07, 0.06, 0.08), smoothstep(0.075, 0.02, raggi.mul(length(u)).add(length(u).mul(0.045))).mul(smoothstep(1, 0.5, length(u))).mul(0.95).add(smoothstep(0.32, 0.1, r).mul(0.5)));
      const bn = vec4(vec3(0.86, 0.95, 1).mul((luci.giorno as any)), max(smoothstep(0.62, 0.8, n.b).mul(pieno), pieno.mul(0.45))), po = vec4(vec3(0.44, 0.37, 0.3).mul((luci.giorno as any)), pieno.mul(n.r.mul(0.7).add(0.1)));
      const c = tipo.lessThan(0.5).select(br, tipo.lessThan(1.5).select(ba, tipo.lessThan(2.5).select(cr, tipo.lessThan(3.5).select(bn, po))));
      return vec4(clamp(c.rgb, 0, 1.2), c.a.mul(smoothstep(0, 0.12, eta)));
    })();
    this.mesh = new THREE.Mesh(g, m); this.mesh.frustumCulled = false; this.mesh.renderOrder = -13;
  }
  lascia(tipo: Segno, m: number, x: number, w: number, l: number): void { if (this.tutti.length >= MAX) this.tutti.shift(); this.tutti.push({ m, x, w, l, tipo: SEGNI[tipo], seme: Math.random(), eta: 0 }); }
  aggiorna(s: number, dt: number): void {
    let n = 0; const t = this.tutti;
    for (const q of t) { if (q.m + q.l < s - 8) continue; q.eta += dt; this.d.set([q.x, 0, q.m - s, q.w, q.l, q.tipo, q.seme, q.eta, 0, 0, 0, 0], n * K); t[n++] = q; }
    t.length = n; this.g.instanceCount = n; this.mesh.visible = n > 0; this.b.needsUpdate = true;
  }
  azzera(): void { this.tutti.length = 0; }
  libera(): void { this.g.dispose(); (this.mesh.material as THREE.Material).dispose(); }
}
export { float, vec2 };

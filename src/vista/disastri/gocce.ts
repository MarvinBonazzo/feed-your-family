/** Tutto quello che schizza: lapilli, scintille, gocce, schegge, fiocchi. Volano per conto loro e si allungano nella direzione in cui vanno. */
import * as THREE from 'three/webgpu';
import * as TSL from 'three/tsl';
import { luceIn, luci } from '../luci';
import { piega } from '../via';
const { Fn, attribute, cameraPosition, clamp, cross, exp, float, length, max: maggiore, mix, normalize, smoothstep, varying, vec2, vec3, vec4 } = TSL as any;

/** cosa sono: luce che si raffredda, scheggia opaca, goccia d'acqua, fiocco */
export const GOCCIA = { brace: 0, scheggia: 1, acqua: 2, neve: 3 } as const;
export type TipoGoccia = keyof typeof GOCCIA;
const K = 12;
export class Gocce {
  readonly mesh: THREE.Mesh;
  private p: Float32Array;
  private v: Float32Array;
  private z: Float32Array;
  private c: Float32Array;
  private d: Float32Array;
  private b: THREE.InstancedInterleavedBuffer;
  private g = new THREE.InstancedBufferGeometry();
  private vive = 0;
  private gira = 0;
  constructor(readonly max: number) {
    this.p = new Float32Array(max * 3); this.v = new Float32Array(max * 3); this.z = new Float32Array(max * 6); this.c = new Float32Array(max * 3); this.d = new Float32Array(max * K);
    const { g } = this, b = (this.b = new THREE.InstancedInterleavedBuffer(this.d, K, 1)); b.setUsage(THREE.DynamicDrawUsage);
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, 0, 0, 1, 0, 0, -1, 1, 0, 1, 1, 0]), 3)); g.setIndex([0, 1, 2, 1, 3, 2]);
    ['ga', 'gb', 'gc'].forEach((k, i) => g.setAttribute(k, new THREE.InterleavedBufferAttribute(b, 4, i * 4)));
    const m = new THREE.MeshBasicNodeMaterial({ name: 'gocce', forceSinglePass: true, transparent: true, depthWrite: false, fog: false, toneMapped: false, side: THREE.DoubleSide });
    m.blending = THREE.CustomBlending; m.blendSrc = THREE.OneFactor; m.blendDst = THREE.OneMinusSrcAlphaFactor; m.blendSrcAlpha = THREE.OneFactor; m.blendDstAlpha = THREE.OneMinusSrcAlphaFactor;
    const P = attribute('position', 'vec3') as any, A = attribute('ga', 'vec4') as any, B = attribute('gb', 'vec4') as any, C = attribute('gc', 'vec4') as any, U = varying(vec4(0)) as any, V = varying(vec4(0)) as any, W = varying(vec3(0)) as any;
    // A: x y d grossa | B: scia (tre metri) e tipo | C: colore e vita (1 appena nata, 0 finita)
    m.positionNode = Fn(() => {
      const a = piega(A.xyz).toVar(), z = piega(A.xyz.sub(B.xyz)).toVar(), qui = normalize(cameraPosition.sub(a)).toVar(), asse = a.sub(z).toVar(), l = length(asse).toVar();
      const dir = mix(vec3(0, 1, 0), asse.div(maggiore(l, 1e-4)), smoothstep(0, 0.02, l)).toVar(), lato = normalize(cross(dir, qui)).toVar(), r = A.w;
      const q = mix(z.sub(dir.mul(r)), a.add(dir.mul(r)), P.y).add(lato.mul(P.x).mul(r)).toVar();
      U.assign(vec4(P.x, P.y, l.div(r.add(1e-4)), B.w)); V.assign(C); W.assign(luceIn(a));
      return q;
    })();
    m.fragmentNode = Fn(() => {
      // capsula: tonda in testa, che si assottiglia dietro
      const lun = U.z.add(2), y = U.y.mul(lun).toVar(), testa = lun.sub(1), t = clamp(y.sub(1).div(maggiore(testa.sub(1), 1e-3)), 0, 1), cy = clamp(y, 1, testa), r = length(vec2(U.x, y.sub(cy))).div(mix(0.35, 1, t)).toVar();
      const forma = smoothstep(1, 0.72, r), tipo = U.w, giorno = luci.giorno as any;
      // braci
      const cal = V.w.mul(mix(0.35, 1, t)).toVar(), nucleo = exp(r.mul(r).mul(-2.6)), calda = vec3(1).sub(exp(V.rgb.mul(cal.mul(cal).mul(1.75).add(0.1)).mul(-1))).mul(nucleo);
      const brace = vec4(calda.mul(1.15), clamp(nucleo.mul(smoothstep(0.02, 0.2, cal)).mul(1.2), 0, 1).mul(0.9));
      const luce = giorno.mul(float(0.62).add(U.x.mul(-0.3)).add(t.mul(0.12))).add(W), sc = vec4(V.rgb.mul(luce).mul(forma), forma).mul(smoothstep(0, 0.15, V.w));
      const orlo = smoothstep(0.3, 0.95, r), ac = mix(V.rgb.mul(0.72), vec3(1), orlo.mul(0.4).add(smoothstep(0.35, 0.1, length(vec2(U.x.add(0.35), y.sub(cy).sub(0.3)))))), aA = forma.mul(orlo.mul(0.5).add(0.42)).mul(smoothstep(0, 0.2, V.w)), acqua = vec4(ac.mul(giorno.add(W)).mul(aA), aA);
      const nA = exp(r.mul(r).mul(-3.2)).mul(smoothstep(0, 0.2, V.w)), neve = vec4(V.rgb.mul(giorno.add(W.mul(0.7))).mul(nA), nA);
      return tipo.lessThan(0.5).select(brace, tipo.lessThan(1.5).select(sc, tipo.lessThan(2.5).select(acqua, neve)));
    })();
    this.mesh = new THREE.Mesh(g, m); this.mesh.frustumCulled = false; this.mesh.renderOrder = 9;
  }
  /** una goccia: dove, con che velocità (di lato, in su, in avanti), quanto grossa e quanto dura */
  nasci(tipo: TipoGoccia, m: number, x: number, y: number, vx: number, vy: number, vm: number, r: number, dura: number, c: readonly [number, number, number], o: { g?: number; aria?: number; scia?: number } = {}): void {
    let i = this.vive;
    if (i >= this.max) i = this.gira = (this.gira + 1) % this.max; else this.vive++;
    this.p.set([m, x, y], i * 3); this.v.set([vm, vx, vy], i * 3); this.c.set(c, i * 3); this.z.set([r, dura, dura, o.g ?? 9.8, o.aria ?? 0.3, GOCCIA[tipo] + Math.min(0.49, (o.scia ?? 0.05))], i * 6);
  }
  aggiorna(s: number, dt: number): void {
    const { p, v, z, c, d } = this; let n = 0;
    for (let i = 0; i < this.vive; i++) {
      const a = i * 3, b = i * 6;
      z[b + 1] -= dt;
      const f = Math.exp(-dt * z[b + 4]); v[a] *= f; v[a + 1] *= f; v[a + 2] = v[a + 2] * f - z[b + 3] * dt;
      p[a] += v[a] * dt; p[a + 1] += v[a + 1] * dt; p[a + 2] += v[a + 2] * dt;
      if (p[a + 2] < 0.04 && v[a + 2] < 0 && z[b + 3] > 1) { p[a + 2] = 0.04; const r = Math.floor(z[b + 5] + 0.01) === 1 ? 0.35 : 0.12; v[a + 2] *= -r; v[a + 1] *= 0.5; v[a] *= 0.5; if (r < 0.2) z[b + 1] = Math.min(z[b + 1], 0.25); }
      if (z[b + 1] <= 0 || p[a] < s - 4) continue;
      if (n !== i) { p.copyWithin(n * 3, a, a + 3); v.copyWithin(n * 3, a, a + 3); c.copyWithin(n * 3, a, a + 3); z.copyWithin(n * 6, b, b + 6); }
      const k = n * K, e = n * 3, h = n * 6, tipo = Math.floor(z[h + 5]), sc = z[h + 5] - tipo;
      d[k] = p[e + 1]; d[k + 1] = p[e + 2]; d[k + 2] = p[e] - s; d[k + 3] = z[h];
      d[k + 4] = v[e + 1] * sc; d[k + 5] = v[e + 2] * sc; d[k + 6] = v[e] * sc; d[k + 7] = tipo;
      d[k + 8] = c[e]; d[k + 9] = c[e + 1]; d[k + 10] = c[e + 2]; d[k + 11] = z[h + 1] / z[h + 2];
      n++;
    }
    this.vive = n;
    this.g.instanceCount = n; this.mesh.visible = n > 0; this.b.clearUpdateRanges(); this.b.addUpdateRange(0, n * K); this.b.needsUpdate = true;
  }
  azzera(): void { this.vive = 0; }
  libera(): void { this.g.dispose(); (this.mesh.material as THREE.Material).dispose(); }
}

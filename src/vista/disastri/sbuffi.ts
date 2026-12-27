/** Fuoco, fumo, polvere, neve e spruzzi: simulazioni vere ridotte a sequenze di immagini, messe in fila dal fondo verso chi guarda e illuminate da quello che succede. */
import * as THREE from 'three/webgpu';
import * as TSL from 'three/tsl';
import { luceIn, luci } from '../luci';
import { gira, piega, via } from '../via';
import { trama } from './trama';
import { alteSuolo } from '../mondo/terreno';
const { Fn, attribute, cameraPosition, clamp, cos, cross, exp, float, max: maggiore, mix, normalize, pow, sin, smoothstep, texture, uniform, varying, vec2, vec3, vec4 } = TSL as any;

/** dove sta ogni sequenza sull'atlante (riquadri da un mezzo per un terzo): colonne, righe, fotogrammi, larghezza su altezza, ciclo */
export const SEQUENZE = {
  fuoco: { q: 0, c: 11, r: 6, n: 60, a: 0.55, ciclo: true, dura: 2.5 },
  fumo: { q: 1, c: 8, r: 8, n: 64, a: 1, ciclo: false, dura: 2.6 },
  scoppio: { q: 2, c: 6, r: 10, n: 59, a: 1.54, ciclo: false, dura: 2.2 },
  fiammata: { q: 3, c: 8, r: 8, n: 62, a: 0.9, ciclo: false, dura: 2.2 },
  spruzzo: { q: 4, c: 6, r: 8, n: 48, a: 1.3, ciclo: false, dura: 1.6 },
  bolle: { q: 5, c: 8, r: 8, n: 64, a: 1, ciclo: true, dura: 3.4 },
} as const;
export type Sequenza = keyof typeof SEQUENZE;
export type Tinta = readonly [number, number, number];
export interface Come {
  /** colore della materia quando è in piena luce */
  c?: Tinta;
  alfa?: number;
  /** quanto brucia: moltiplica il calore della sequenza */
  arde?: number;
  /** luce propria, dello stesso colore: braci dentro al fumo, plasma */
  lume?: number;
  gira?: number; specchio?: boolean;
  /** 0 = il punto è il centro, 1 = il punto è la base */
  base?: number;
}
const K = 20;
export class Sbuffi {
  readonly mesh: THREE.Mesh;
  /** colore del fuoco: 0 = arancione di fiamma, 1 = azzurro da plasma */
  readonly caldo = uniform(0);
  private d: Float32Array;
  private o: Float32Array;
  private b: THREE.InstancedInterleavedBuffer;
  private g = new THREE.InstancedBufferGeometry();
  private n = 0;
  private ordine: number[] = [];
  constructor(tex: THREE.Texture, readonly max: number, fini: boolean) {
    this.d = new Float32Array(max * K); this.o = new Float32Array(max * K);
    const { g } = this, b = (this.b = new THREE.InstancedInterleavedBuffer(this.o, K, 1)); b.setUsage(THREE.DynamicDrawUsage);
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-0.5, 0, 0, 0.5, 0, 0, -0.5, 1, 0, 0.5, 1, 0]), 3)); g.setIndex([0, 1, 2, 1, 3, 2]);
    ['sa', 'sb', 'sc', 'sd', 'se'].forEach((k, i) => g.setAttribute(k, new THREE.InterleavedBufferAttribute(b, 4, i * 4)));
    const m = new THREE.MeshBasicNodeMaterial({ name: 'sbuffi', forceSinglePass: true, transparent: true, depthWrite: false, fog: false, toneMapped: false, side: THREE.DoubleSide });
    m.blending = THREE.CustomBlending; m.blendSrc = THREE.OneFactor; m.blendDst = THREE.OneMinusSrcAlphaFactor; m.blendSrcAlpha = THREE.OneFactor; m.blendDstAlpha = THREE.OneMinusSrcAlphaFactor;
    const P = attribute('position', 'vec3') as any, A = attribute('sa', 'vec4') as any, B = attribute('sb', 'vec4') as any, C = attribute('sc', 'vec4') as any, D = attribute('sd', 'vec4') as any, E = attribute('se', 'vec4') as any;
    const vU = varying(vec4(0)) as any, vC = varying(vec4(0)) as any, vE = varying(vec4(0)) as any, vL = varying(vec3(0)) as any, vQ = varying(vec4(0)) as any, vH = varying(float(0)) as any, vB = varying(float(0)) as any;
    // A: x y d larga | B: alta gira base alfa | C: uv dei due fotogrammi | D: lato del riquadro, miscela, seme | E: colore, arde (la parte intera è il lume a decimi)
    m.positionNode = Fn(() => {
      const c = piega(A.xyz).toVar(), su = gira(vec3(0, 1, 0), A.z).toVar(), qui = normalize(cameraPosition.sub(c)).toVar();
      const dx = normalize(cross(su, qui)).toVar(), alto = normalize(cross(qui, dx)).toVar();
      const x = P.x, y = P.y.sub(float(0.5).mul(B.z.oneMinus())), sr = sin(B.y), cr = cos(B.y), xr = x.mul(A.w).mul(cr).sub(y.mul(B.x).mul(sr)), yr = x.mul(A.w).mul(sr).add(y.mul(B.x).mul(cr));
      const q = c.add(dx.mul(xr)).add(alto.mul(yr)).toVar();
      // quanto sta sopra al terreno: dove lo tocca sfuma, invece di finire con un taglio
      vH.assign(A.y.add(yr).sub(alteSuolo(A.x.add(xr), A.z.add(via.s), float(0)).max(-3)).add(smoothstep(5, 8, B.x).mul(40)));
      const u = P.x.add(0.5), v = P.y.oneMinus(); vB.assign(B.z);
      vU.assign(vec4(u.mul(D.x), v.mul(D.y), D.z, D.w)); vC.assign(C); vE.assign(vec4(E.xyz, B.w)); vQ.assign(vec4(E.w, u, v, A.w));
      vL.assign(luceIn(c.add(alto.mul(B.x.mul(0.3)))));
      return q;
    })();
    m.fragmentNode = Fn(() => {
      const uv = vU.xy.toVar();
      if (fini) { const n = trama(vec2(vQ.y, vQ.z).mul(1.7).add(vU.w)).rg.sub(0.5) as any; uv.addAssign(n.mul(vec2(0.05, 0.05)).mul(vU.xy.mul(0).add(vec2(0.09, 0.12)))); }
      const t = mix(texture(tex, vC.xy.add(uv)), texture(tex, vC.zw.add(uv)), vU.z).toVar();
      const lum = t.rgb.mul(t.rgb).toVar(), a = t.a.toVar();
      if (fini) { const n = trama(vec2(vQ.y.mul(vQ.w.mul(0.2).add(1)), vQ.z.mul(vQ.w.mul(0.2).add(1))).add(vU.w)).a as any; a.assign(clamp(a.mul(1.22).sub(n.mul(a.oneMinus()).mul(0.34)), 0, 1)); }
      // il bordo del riquadro non si deve mai indovinare: sfuma largo e storto, anche sotto se la nuvola sta per aria
      const st = trama(vec2(vQ.y.add(vU.w), vQ.z).mul(1.3)).rg.sub(0.5).mul(0.16) as any, eu = vQ.y.add(st.x), ev = vQ.z.add(st.y);
      const orlo = smoothstep(0.02, 0.17, eu).mul(smoothstep(0.98, 0.83, eu)).mul(smoothstep(0.01, 0.13, ev)).mul(smoothstep(0.99, 0.84, ev).max(vB)).toVar(); a.mulAssign(orlo);
      a.mulAssign(smoothstep(-0.12, 0.5, vH)); a.mulAssign(vE.w);
      const giorno = luci.giorno as any, arde = maggiore(TSL.fract(vQ.x.add(0.0005)).sub(0.001), 0).mul(10) as any, lume = TSL.floor(vQ.x.add(0.0005)).mul(0.1) as any;
      const luce = giorno.mul(lum.r.mul(1.15).add(lum.g.mul(0.62)).add(0.16)).add(vL.mul(lum.g.mul(0.5).add(lum.r.mul(0.5)).add(0.35))).add((luci.lampo as any).mul(0.6));
      const c = vE.rgb.mul(luce).toVar();
      // il calore: rosso cupo ai bordi, giallo quasi bianco dentro
      const b = lum.b.mul(arde).div(3.2).mul(orlo).toVar(), fiamma = mix(vec3(b.mul(3.4), pow(b, 1.4).mul(1.5), pow(b, 3).mul(0.28)), vec3(pow(b, 2.4).mul(0.6), pow(b, 1.5).mul(1.3), b.mul(3.2)), this.caldo);
      const em = vec3(1).sub(exp(fiamma.negate())).toVar();
      c.addAssign(vE.rgb.mul(lume));
      const forte = clamp(maggiore(em.r, em.b).mul(1.25), 0, 1).mul(smoothstep(-0.12, 0.3, vH)), coperto = maggiore(a, forte.mul(0.92).mul(smoothstep(0.02, 0.3, vE.w)));
      return vec4(clamp(c, 0, 1.4).mul(a).mul(forte.mul(0.85).oneMinus()).add(em.mul(smoothstep(0, 0.4, vE.w)).mul(1.06).mul(smoothstep(-0.12, 0.3, vH))), coperto);
    })();
    this.mesh = new THREE.Mesh(g, m); this.mesh.frustumCulled = false; this.mesh.renderOrder = 8;
  }
  inizia(): void { this.n = 0; }
  /** `u` = a che punto è la sequenza, 0..1 (se è un ciclo, qualsiasi numero) */
  mostra(quale: Sequenza, d: number, x: number, y: number, alta: number, u: number, o: Come = {}, larga = 0): void {
    if (this.n >= this.max || d < -5 || (o.alfa ?? 1) < 0.01) return;
    const raro = d < 1.6 ? 1 - Math.min(1, (1.6 - d) / 1.8) * 0.9 * Math.min(1, Math.max(0, (alta * 0.75 + 1 - Math.abs(x - this.eroe)) / 1.2)) : 1;
    const s = SEQUENZE[quale], f = s.ciclo ? (u - Math.floor(u)) * s.n : Math.min(0.999, Math.max(0, u)) * (s.n - 1), i = Math.floor(f) % s.n, j = s.ciclo ? (i + 1) % s.n : Math.min(s.n - 1, i + 1), w = 0.5 / s.c, h = 1 / 3 / s.r, ox = (s.q % 2) * 0.5, oy = Math.floor(s.q / 2) / 3, k = this.n++ * K, D = this.d, c = o.c ?? [0.5, 0.48, 0.46], sp = o.specchio ? 1 : 0;
    D[k] = x; D[k + 1] = y; D[k + 2] = d; D[k + 3] = (larga || alta * s.a) * (sp ? -1 : 1);
    D[k + 4] = alta; D[k + 5] = o.gira ?? 0; D[k + 6] = o.base ?? 0; D[k + 7] = (o.alfa ?? 1) * raro;
    D[k + 8] = ox + (i % s.c) * w; D[k + 9] = oy + Math.floor(i / s.c) * h; D[k + 10] = ox + (j % s.c) * w; D[k + 11] = oy + Math.floor(j / s.c) * h;
    D[k + 12] = w; D[k + 13] = h; D[k + 14] = f - Math.floor(f); D[k + 15] = (x * 0.37 + y * 0.71) % 1;
    D[k + 16] = c[0]; D[k + 17] = c[1]; D[k + 18] = c[2]; D[k + 19] = Math.min(0.998, (o.arde ?? 0) / 10) + Math.round((o.lume ?? 0) * 10);
  }
  fine(): void {
    const { n, d, o, ordine: q } = this;
    q.length = n; for (let i = 0; i < n; i++) q[i] = i;
    q.sort((a, b) => d[b * K + 2] - d[a * K + 2]);
    for (let i = 0; i < n; i++) { const a = q[i] * K; for (let j = 0; j < K; j++) o[i * K + j] = d[a + j]; }
    this.g.instanceCount = n; this.mesh.visible = n > 0; this.b.clearUpdateRanges(); this.b.addUpdateRange(0, n * K); this.b.needsUpdate = true;
  }
  /** dove sta chi vola: gli sbuffi che gli finiscono davanti all'obiettivo si diradano */
  eroe = 0;
  get piene(): number { return this.n; }
  libera(): void { this.g.dispose(); (this.mesh.material as THREE.Material).dispose(); }
}

/** Le nuvolette che vivono da sole: nascono, si gonfiano, si spostano, svaniscono. */
interface Nuvola { q: Sequenza; m: number; x: number; y: number; vm: number; vx: number; vy: number; da: number; a: number; eta: number; dura: number; o: Come; gira: number; vg: number; alfa: number }
export class Nuvole {
  private vive: Nuvola[] = [];
  constructor(readonly s: Sbuffi, readonly max: number) {}
  nasci(q: Sequenza, m: number, x: number, y: number, o: Come & { da?: number; a?: number; dura?: number; vx?: number; vy?: number; vm?: number; vg?: number } = {}): void {
    if (this.vive.length >= this.max) this.vive.shift();
    this.vive.push({ q, m, x, y, vm: o.vm ?? 0, vx: o.vx ?? 0, vy: o.vy ?? 0.6, da: o.da ?? 1, a: o.a ?? 3, eta: 0, dura: o.dura ?? SEQUENZE[q].dura, o, gira: o.gira ?? 0, vg: o.vg ?? 0, alfa: o.alfa ?? 1 });
  }
  aggiorna(s: number, dt: number): void {
    const v = this.vive; let k = 0;
    for (const p of v) {
      p.eta += dt; const u = p.eta / p.dura;
      if (u >= 1 || p.m < s - 5) continue;
      p.x += p.vx * dt; p.y += p.vy * dt; p.m += p.vm * dt; p.gira += p.vg * dt; const f = Math.exp(-dt * 1.4); p.vx *= f; p.vm *= f;
      p.o.gira = p.gira; p.o.alfa = p.alfa * Math.min(1, u * 9) * Math.min(1, (1 - u) * 2.2);
      this.s.mostra(p.q, p.m - s, p.x, p.y, p.da + (p.a - p.da) * (1 - (1 - u) * (1 - u)), u, p.o);
      v[k++] = p;
    }
    v.length = k;
  }
  azzera(): void { this.vive.length = 0; }
}

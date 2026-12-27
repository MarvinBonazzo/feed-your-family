/** Dove colpirà: disegnato per terra a pennarello rosso, molto prima. Tratteggio, righe che si infittiscono, frecce verso dove andrà. */
import * as THREE from 'three/webgpu';
import * as TSL from 'three/tsl';
import { CORSIE, LARGA, TIPI, avantiDi, lungaDi, spostoDi, xDi, type Ostacolo, type TipoId } from '../gioco/regole';
import { piega, via } from './via';
const { Fn, abs, attribute, float, floor, fract, fwidth, max, min, mix, sin, smoothstep, step, uniform, varying, vec2, vec3, vec4 } = TSL as any;

const MAX = 80, APRE = new Set<TipoId>(['crepa', 'voragine', 'lastra', 'gorgo', 'buco', 'fiamme']);
export class Avvisi {
  readonly mesh: THREE.Mesh;
  readonly quadro = uniform(0);
  /** quanto stanno sopra al piano delle corsie */
  readonly alto = uniform(0.05);
  private a = new Float32Array(MAX * 4);
  private b = new Float32Array(MAX * 4);
  private geo = new THREE.InstancedBufferGeometry();
  private n = 0;
  constructor() {
    const g = this.geo, pp: number[] = [], ii: number[] = [], R = 14;
    for (let r = 0; r <= R; r++) for (const x of [0, 1]) pp.push(x, r / R, 0);
    for (let r = 0; r < R; r++) { const k = r * 2; ii.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pp), 3)); g.setIndex(ii);
    for (const [n, v] of [['ia', this.a], ['ib', this.b]] as const) { const q = new THREE.InstancedBufferAttribute(v, 4); q.setUsage(THREE.DynamicDrawUsage); g.setAttribute(n, q); }
    const m = new THREE.MeshBasicNodeMaterial({ name: 'avvisi', forceSinglePass: true, transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false, toneMapped: false });
    const p = attribute('position', 'vec3') as any, A = attribute('ia', 'vec4') as any, B = attribute('ib', 'vec4') as any, L = varying(vec4(0)) as any, V = varying(vec4(0)) as any, U = varying(vec2(0)) as any;
    m.positionNode = Fn(() => {
      const w = A.y.sub(A.x), h = A.w.sub(A.z);
      L.assign(vec4(p.x.mul(w), p.y.mul(h), w, h)); V.assign(B); U.assign(vec2(A.x.add(p.x.mul(w)), A.z.add(p.y.mul(h)).add(via.s)));
      return piega(vec3(A.x.add(p.x.mul(w)), this.alto, A.z.add(p.y.mul(h))));
    })();
    // ib: forza, quanto è vicino (0..1), freccia (-1, 0, 1), tipo di segno (0 zona, 1 traccia)
    m.colorNode = Fn(() => {
      // 0 zona, 1 traccia, 2 zona dove si apre qualcosa: lì le righe lasciano il posto al buco vero
      const buco = step(1.5, V.w).toVar(), scia = step(0.5, V.w).mul(buco.oneMinus()).toVar();
      const q = this.quadro, x = L.x.add(sin(L.y.mul(2.3).add(q.mul(2.7))).mul(0.045)), y = L.y.add(sin(L.x.mul(3.1).add(q.mul(1.9))).mul(0.06)), aa = max(fwidth(L.x), fwidth(L.y).mul(0.5)).add(0.012).toVar();
      const bx = min(x, L.z.sub(x)), by = min(y, L.w.sub(y)), b = min(bx, by).toVar(), lungo = mix(y, x, step(by, bx));
      const pezzo = fract(lungo.mul(0.72).add(q.mul(0.13))), tr = smoothstep(0.03, 0.1, pezzo).mul(smoothstep(0.74, 0.66, pezzo));
      const bordo = smoothstep(float(0.085).add(aa), float(0.085).sub(aa).max(0), abs(b.sub(0.14))).mul(max(tr, V.y.sub(0.55).mul(3).clamp(0, 1))).mul(mix(float(1), smoothstep(0.74, 0.56, V.y), buco));
      // righe storte dentro, che si infittiscono quando sta per arrivare
      const r = abs(fract(U.x.mul(0.9).add(U.y.mul(0.9)).add(sin(U.y.mul(1.3).add(q)).mul(0.05))).sub(0.5)), fitto = mix(float(0.05), float(0.2), V.y), righe = smoothstep(fitto.add(aa), fitto.sub(aa).max(0), r).mul(step(0.16, b)).mul(0.62).mul(mix(float(1), smoothstep(0.62, 0.45, V.y), buco));
      // freccia: una punta che corre verso dove andrà
      const f = V.z, u = fract(x.div(1.25).mul(f).sub(float(q).mul(0.2))), v = abs(y.sub(L.w.mul(0.5))), punta = smoothstep(aa.add(0.1), 0.02, abs(u.sub(0.82).add(v.mul(0.55))).mul(1.25)).mul(step(v, 0.95)).mul(abs(f));
      const zona = max(bordo, max(righe.mul(mix(1, 0.35, abs(f))), punta));
      const traccia = max(smoothstep(float(0.06).add(aa), float(0.06).sub(aa).max(0), abs(bx.sub(0.25))), punta).mul(tr);
      return vec4(mix(vec3(0.79, 0.045, 0.07), vec3(1, 0.1, 0.03), V.y), mix(zona, traccia, scia).mul(V.x));
    })();
    this.mesh = new THREE.Mesh(g, m); this.mesh.frustumCulled = false; this.mesh.renderOrder = -12;
    // un secondo passaggio, leggero, sopra a fumo, neve e polvere: il pericolo non sparisce mai dietro al suo stesso effetto
    const m2 = m.clone() as THREE.MeshBasicNodeMaterial, c2 = m.colorNode as any; m2.positionNode = m.positionNode; m2.colorNode = Fn(() => { const c = c2.toVar(); return vec4(c.rgb, c.a.mul(0.5)); })();
    const sopra = new THREE.Mesh(g, m2); sopra.frustumCulled = false; sopra.renderOrder = 9.5; this.mesh.add(sopra);
  }
  inizia(quadro: number, alto = 0.05): void { this.n = 0; this.quadro.value = quadro; this.alto.value = alto; }
  private zona(xa: number, xb: number, da: number, db: number, forza: number, vicino: number, freccia = 0, tipo = 0): void {
    if (this.n >= MAX || db < -8 || forza <= 0.01) return;
    const k = this.n++ * 4;
    this.a.set([xa, xb, Math.max(da, -10), db], k); this.b.set([forza, vicino, freccia, tipo], k);
  }
  /** `t` = secondi all'impatto */
  segna(o: Ostacolo, s: number, v: number): void {
    const t = (o.m - s) / v, T = TIPI[o.tipo], forza = Math.min(1, Math.max(0, (3.4 - t) / 0.5)), vicino = Math.min(1, Math.max(0, 1 - t / 2.6)), l = lungaDi(o);
    if (forza <= 0) return;
    if (o.via) {
      // si sposta: la corsia di adesso, e una freccia verso la prossima
      const da = Math.max(o.m, s + 0.4), fine = o.m + l, ora = spostoDi(o, s), poi = spostoDi(o, s + (o.ritmo ?? 14) * 0.75), db = Math.min(fine, da + 13), vv = s >= o.m ? 0.7 : vicino * 0.7;
      if (db - da < 0.5) return;
      for (let c = 0; c < CORSIE; c++) if (o.corsie & (1 << c)) {
        this.zona(xDi(c) + ora - LARGA / 2, xDi(c) + ora + LARGA / 2, da - s, db - s, forza, vv);
        if (Math.abs(poi - ora) > 0.3 && s > o.m - v * 0.8) this.zona(xDi(c) + poi - LARGA / 2, xDi(c) + poi + LARGA / 2, da - s + 2, db - s + 3, 0.75, 0.25, Math.sign(poi - ora));
      }
      return;
    }
    let a = -1;
    for (let c = 0; c <= CORSIE; c++) {
      const si = c < CORSIE && o.corsie & (1 << c);
      if (si && a < 0) a = c;
      if (!si && a >= 0) { const xa = xDi(a) - LARGA / 2 + 0.1, xb = xDi(c - 1) + LARGA / 2 - 0.1; this.zona(xa, xb, o.m - s, o.m + Math.max(l, 1.8) - s, forza * (T.modo === 'fisso' && T.fam !== 'calamita' ? 0.7 : 1), vicino, o.verso ?? 0, APRE.has(o.tipo) ? 2 : 0); if (T.passo) this.zona(xa, xb, o.m + l - s, avantiDi(o, s) - s, forza * 0.8, 0.2, 0, 1); a = -1; }
    }
  }
  fine(): void { this.geo.instanceCount = this.n; this.mesh.visible = this.n > 0; for (const n of ['ia', 'ib']) { const q = this.geo.attributes[n] as THREE.InstancedBufferAttribute; q.clearUpdateRanges(); q.addUpdateRange(0, this.n * 4); q.needsUpdate = true; } }
  libera(): void { this.geo.dispose(); (this.mesh.material as THREE.Material).dispose(); }
}
export { floor };

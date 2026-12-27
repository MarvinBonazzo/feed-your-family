/** Le calamità quando sono ancora scarabocchi: cartoncini disegnati a pennarello che tremano, si gonfiano e poi si strappano, ognuno a modo suo. */
import * as THREE from 'three/webgpu';
import * as TSL from 'three/tsl';
import { illumina, luci } from '../luci';
import { gira, piega } from '../via';
import { Penna, type P } from '../penna';
import { trama } from './trama';
import type { TipoId } from '../../gioco/regole';
const { Fn, attribute, clamp, cross, dot, float, max, mix, normalize, positionWorld, pow, sin, smoothstep, texture, uniform, varying, vec2, vec3, vec4 } = TSL as any;

/** come se ne va il disegno: strappato, bruciato dal basso, colato, gelato, sfilato dal vento, acceso */
export const FINE = { strappa: 0, brucia: 1, cola: 2, gela: 3, soffia: 4, accende: 5 } as const;
export type Fine = keyof typeof FINE;
const LATO = 384, COL = 6;
const R = (n: number): number => (n * Math.PI) / 180;
type Mano = (p: Penna, j: number) => void;
/** foglietto 100x100, la base è a 96; j = quale dei due disegni alternati */
const sassi = (p: Penna, x: number, y: number, r: number, c = '#b7a58f'): void => { const v = p.giro(x, y, r, r * 0.86).filter((_, i, a) => i % Math.max(1, Math.floor(a.length / 7)) === 0) as P[]; p.forma(v, c, { fuori: 1.5, riga: 3.4 }); };
const faccia = (p: Penna, x: number, y: number, r: number, rabbia = true): void => { for (const l of [-1, 1]) { p.pieno(p.giro(x + l * r * 0.45, y, r * 0.24), '#fff').tondo(x + l * r * 0.45, y, r * 0.24, r * 0.24, { w: 1.2 }).pieno(p.giro(x + l * r * 0.4, y + r * 0.05, r * 0.09), '#17151a'); if (rabbia) p.linea([[x + l * r * 0.75, y - r * 0.5], [x + l * r * 0.2, y - r * 0.28]], { w: 1.8 }); } p.morbida([[x - r * 0.35, y + r * 0.6], [x, y + r * 0.45], [x + r * 0.35, y + r * 0.62]], { w: 1.8 }); };
const nuvolone = (p: Penna, c: string, x: number, y: number, l: number, h: number): void => { const n = 11, v: P[] = Array.from({ length: n }, (_, i) => { const a = (i / n) * 6.283 - 1.6, k = i % 2 ? 1 : 0.8; return [x + Math.cos(a) * l * k, y + Math.sin(a) * h * k]; }); p.forma(v, c, { morbido: true, fuori: 2, riga: 4.4, w: 2.6 }); };
const spira = (p: Penna, x: number, y0: number, y1: number, r0: number, r1: number, giri: number, c: string, w = 2.2): void => { const v: P[] = []; for (let i = 0; i <= giri * 12; i++) { const u = i / (giri * 12), a = u * giri * 6.283, r = r0 + (r1 - r0) * u; v.push([x + Math.cos(a) * r, y0 + (y1 - y0) * u + Math.sin(a) * r * 0.22]); } p.morbida(v, { w, c, trema: 1.1 }); };
const getto = (p: Penna, c: string, c2: string): void => { p.forma([[40, 97], [44, 60], [38, 34], [22, 20], [12, 34], [16, 14], [34, 6], [50, 14], [64, 4], [84, 14], [88, 36], [78, 22], [63, 34], [57, 60], [62, 97]], c, { morbido: true, fuori: 2, riga: 4.4, w: 2.4 }); p.colora([[46, 95], [48, 55], [46, 24], [54, 24], [53, 55], [56, 95]], c2, { w: 3 }); for (const [x, y] of [[8, 52], [92, 54], [18, 66], [84, 70], [26, 4], [74, 2]]) p.forma(p.giro(x, y, 3, 4).filter((_, i) => i % 2 === 0) as P[], c, { w: 1.6, riga: 2.4 }); };
const DISEGNI: Partial<Record<TipoId, Mano>> = {
  fiamme: (p) => { p.forma([[16, 96], [8, 66], [20, 44], [24, 60], [34, 26], [44, 48], [52, 6], [64, 46], [72, 28], [76, 58], [86, 42], [92, 70], [84, 96]], '#ff7a2a', { morbido: true, fuori: 3, riga: 5, w: 2.8 }); p.colora([[30, 94], [28, 72], [42, 56], [52, 36], [62, 58], [72, 74], [70, 94]], '#ffd23a', { w: 4.4 }); faccia(p, 51, 74, 15); },
  fontana: (p) => { getto(p, '#ff7a2a', '#ffd23a'); faccia(p, 50, 70, 9); },
  lapilli: (p) => { for (const [x, l] of [[38, 40], [50, 52], [63, 36]]) p.morbida([[x + 8, 58 - l], [x + 4, 56 - l * 0.5], [x, 56]], { w: 2.4, c: '#ff7a2a' }); p.colora([[36, 60], [44, 14], [52, 30], [60, 8], [66, 60]], '#ffc23a', { w: 4 }); sassi(p, 50, 74, 21, '#8a7470'); faccia(p, 50, 73, 14); },
  nube: (p) => { nuvolone(p, '#a99c9a', 50, 54, 47, 42); nuvolone(p, '#8d8080', 34, 72, 26, 22); faccia(p, 54, 46, 20); for (let i = 0; i < 4; i++) p.arco(20 + i * 20, 84, 8, 6, 3.3, 6.1, { w: 2 }); },
  valanga: (p) => { nuvolone(p, '#dfeef8', 50, 52, 47, 42); nuvolone(p, '#c6e0f0', 66, 74, 26, 20); faccia(p, 46, 46, 20); for (const [x, y] of [[12, 90], [30, 94], [84, 93]]) p.tondo(x, y, 5, 5, { w: 2 }); },
  frana: (p) => { sassi(p, 46, 60, 27); sassi(p, 80, 80, 15, '#a08e78'); sassi(p, 16, 84, 12, '#cbb99c'); faccia(p, 46, 58, 16); for (const [x, y] of [[74, 28], [84, 44], [66, 14]]) p.linea([[x, y], [x + 11, y - 7]], { w: 2 }); },
  colonna: (p) => { p.forma([[26, 97], [32, 62], [28, 40], [42, 24], [50, 3], [60, 26], [70, 42], [66, 66], [76, 97]], '#b99d7c', { fuori: 2, riga: 4.4, w: 2.6 }); p.linea([[42, 40], [48, 56], [41, 74]], { w: 1.8 }).linea([[58, 34], [55, 48]], { w: 1.8 }); faccia(p, 51, 60, 12); for (const x of [14, 86]) p.linea([[x, 96], [x + (x < 50 ? -6 : 6), 86]], { w: 2 }); },
  crepa: (p) => { for (const [x, h] of [[18, 26], [36, 44], [55, 36], [76, 50]]) p.forma([[x - 8, 97], [x - 3, 97 - h], [x + 4, 97 - h * 0.8], [x + 10, 97]], '#c9b294', { fuori: 1.4, riga: 3.6, w: 2.2 }); p.scritta('CRAC', 50, 34, 24, { centro: true, storta: 0.3 }); },
  voragine: (p) => { for (const [x, h] of [[12, 30], [30, 18], [70, 22], [90, 34]]) p.forma([[x - 8, 97], [x - 3, 97 - h], [x + 4, 97 - h * 0.8], [x + 9, 97]], '#c9b294', { fuori: 1.4, riga: 3.6, w: 2.2 }); for (const [x, y] of [[34, 44], [50, 30], [66, 46]]) p.morbida([[x, y], [x - 2, y + 14], [x, y + 28]], { w: 2.2 }).linea([[x - 5, y + 20], [x, y + 29], [x + 5, y + 20]], { w: 2.2 }); },
  onda: (p) => { p.forma([[3, 97], [10, 60], [28, 26], [56, 10], [82, 18], [93, 38], [86, 50], [74, 36], [60, 40], [54, 62], [68, 84], [96, 97]], '#6fc3e6', { morbido: true, fuori: 2.4, riga: 5, w: 2.8 }); for (const [x, y] of [[84, 54], [74, 42], [92, 44]]) p.tondo(x, y, 4, 4, { w: 2 }); p.morbida([[16, 84], [26, 52], [46, 30]], { w: 2, c: '#fff' }); faccia(p, 38, 62, 14, false); },
  geyser: (p) => { getto(p, '#8fd6f2', '#e3f6ff'); faccia(p, 50, 72, 9, false); }, tromba: (p) => { p.colora([[36, 96], [44, 50], [18, 8], [84, 6], [58, 52], [64, 96]], '#a6dcf0', { w: 5 }); spira(p, 50, 94, 8, 10, 36, 6, '#2f5f80', 2.4); }, gorgo: (p) => { for (const x of [18, 50, 82]) p.morbida([[x - 14, 96], [x - 4, 84], [x + 4, 94], [x + 14, 82]], { w: 2.4, c: '#2f6f90' }); p.scritta('glu', 32, 60, 20, { storta: 0.4 }).scritta('glu', 58, 42, 26, { storta: 0.4 }); },
  tornado: (p) => { p.colora([[40, 96], [36, 54], [8, 8], [94, 5], [66, 54], [56, 96]], '#bfb7ad', { w: 5 }); spira(p, 50, 95, 8, 6, 42, 7, '#3b3640', 2.6); faccia(p, 52, 34, 16); }, bufera: (p) => { p.colora([[34, 96], [30, 50], [14, 12], [88, 10], [70, 52], [64, 96]], '#d9edf8', { w: 5 }); spira(p, 50, 92, 12, 14, 38, 5, '#6f98b5', 2.4); for (const [x, y] of [[10, 40], [90, 60], [80, 30], [18, 74]]) p.linea([[x - 4, y], [x + 4, y]], { w: 1.8 }).linea([[x, y - 4], [x, y + 4]], { w: 1.8 }); },
  grandine: (p) => { sassi(p, 50, 62, 29, '#cfe9f7'); faccia(p, 50, 62, 18); for (const x of [32, 50, 68]) p.linea([[x, 28], [x, 8]], { w: 2.2 }); }, stalattite: (p) => { p.forma([[20, 4], [80, 4], [62, 40], [50, 96], [38, 40]], '#cfe9f7', { w: 2.6, riga: 4 }); },
  lastra: (p) => { for (const [x, h, k] of [[20, 40, -6], [46, 56, 4], [74, 44, 9]]) p.forma([[x - 12, 97], [x - 8 + k, 97 - h], [x + 8 + k, 97 - h * 0.86], [x + 12, 97]], '#cdeaf8', { fuori: 1.6, riga: 3.8, w: 2.4 }); p.scritta('CRIC', 50, 30, 22, { centro: true, storta: 0.3 }); },
  fulmine: (p) => { p.forma([[56, 2], [26, 52], [46, 50], [34, 97], [76, 38], [54, 42], [74, 4]], '#ffe14a', { fuori: 2, riga: 4.4, w: 3 }); }, vento: (p) => { for (const [y, l] of [[22, 70], [44, 88], [66, 76], [86, 60]]) p.morbida([[6, y + 4], [l * 0.5, y], [l, y - 2], [l + 6, y - 12], [l - 4, y - 14], [l - 6, y - 7]], { w: 2.8, c: '#6d7f92' }); for (const [x, y] of [[20, 34], [60, 56], [40, 76]]) p.forma([[x, y], [x + 8, y - 5], [x + 13, y + 1], [x + 5, y + 5]], '#d98a3a', { w: 1.6, riga: 2.4 }); },
  grandinata: (p) => { nuvolone(p, '#c9d3dc', 50, 20, 42, 16); faccia(p, 50, 18, 12); for (let i = 0; i < 12; i++) { const x = 12 + (i % 6) * 15 + (i > 5 ? 7 : 0), y = i > 5 ? 82 : 56; p.tondo(x, y, 4, 4, { w: 1.8 }).linea([[x, y - 8], [x, y - 16]], { w: 1.4 }); } },
  meteora: (p) => { p.colora([[34, 70], [66, 6], [96, 4], [94, 30], [54, 88]], '#ff9a3a', { w: 5 }); p.morbida([[36, 48], [58, 24], [84, 4]], { w: 2.6 }).morbida([[62, 84], [80, 56], [97, 30]], { w: 2.6 }); sassi(p, 40, 72, 22, '#9a8a90'); faccia(p, 40, 71, 14); },
  solare: (p) => { p.forma([[8, 97], [14, 52], [34, 16], [62, 8], [88, 26], [94, 60], [80, 66], [74, 40], [56, 28], [40, 44], [34, 97]], '#ffb52e', { morbido: true, fuori: 3, riga: 5, w: 2.8 }); for (let i = 0; i < 6; i++) { const a = R(i * 34 - 160); p.linea([[50 + Math.cos(a) * 46, 60 + Math.sin(a) * 52], [50 + Math.cos(a) * 54, 60 + Math.sin(a) * 60]], { w: 2.4 }); } faccia(p, 30, 60, 12); },
  buco: (p) => { p.pieno(p.giro(50, 60, 34, 30), '#17151a'); spira(p, 50, 60, 60, 4, 46, 4, '#6b4fa8', 2.6); p.scritta('?', 50, 26, 28, { centro: true }); }, detriti: (p) => { p.forma([[38, 40], [62, 34], [68, 62], [44, 68]], '#e8c65a', { riga: 3.6, w: 2.4 }); for (const s of [-1, 1]) p.forma([[50 + s * 18, 44], [50 + s * 46, 34], [50 + s * 48, 54], [50 + s * 20, 64]], '#7fa6d8', { riga: 3.6, w: 2.4 }).linea([[50 + s * 32, 39], [50 + s * 34, 59]], { w: 1.6 }); sassi(p, 24, 84, 9); sassi(p, 78, 82, 7); },
};
const MAX = 24, K = 16;
export class Bozze {
  readonly mesh: THREE.Mesh;
  readonly quadro = uniform(0);
  private tela = document.createElement('canvas');
  private tex: THREE.CanvasTexture;
  private posti = new Map<TipoId, number>();
  private d = new Float32Array(MAX * K);
  private b = new THREE.InstancedInterleavedBuffer(this.d, K, 1);
  private g = new THREE.InstancedBufferGeometry();
  private n = 0;
  private righe = 4;
  constructor() {
    this.tela.width = LATO * COL; this.tela.height = LATO * this.righe; this.tela.getContext('2d');
    const x = (this.tex = new THREE.CanvasTexture(this.tela)); x.colorSpace = THREE.SRGBColorSpace; x.flipY = false; x.anisotropy = 4;
    const { g, b } = this, pp: number[] = [], ii: number[] = [], N = 10; b.setUsage(THREE.DynamicDrawUsage);
    for (let y = 0; y <= N; y++) for (let q = 0; q <= N; q++) pp.push(q / N, y / N, 0);
    for (let y = 0; y < N; y++) for (let q = 0; q < N; q++) { const k = y * (N + 1) + q; ii.push(k, k + 1, k + N + 1, k + 1, k + N + 2, k + N + 1); }
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pp), 3)); g.setIndex(ii);
    ['ea', 'eb', 'ec', 'ed'].forEach((k, i) => g.setAttribute(k, new THREE.InterleavedBufferAttribute(b, 4, i * 4)));
    const m = new THREE.MeshBasicNodeMaterial({ name: 'bozze', forceSinglePass: true, transparent: true, depthWrite: true, fog: false, toneMapped: false, side: THREE.DoubleSide });
    const P0 = attribute('position', 'vec3') as any, A = attribute('ea', 'vec4') as any, B = attribute('eb', 'vec4') as any, C = attribute('ec', 'vec4') as any, D = attribute('ed', 'vec4') as any, U = varying(vec4(0)) as any, V = varying(vec4(0)) as any, F = varying(vec3(0)) as any;
    // A: x base d larga | B: alta, vita, seme, inclina | C: ritaglio | D: come finisce, specchio, -, -
    m.positionNode = Fn(() => {
      const u = P0.x, v = P0.y, vita = B.y, q = this.quadro, trema = smoothstep(0.05, 0.6, vita).mul(0.05).add(0.012), gonfio = smoothstep(0.08, 0.6, vita);
      const cx = u.mul(2).sub(1), cy = v.mul(2).sub(1), bombato = pow(max(cx.mul(cx).oneMinus(), 0), 0.6).mul(pow(max(cy.mul(cy).oneMinus(), 0), 0.6)).toVar();
      const ondeggia = sin(v.mul(4).add(q.mul(2.3)).add(B.z.mul(9))).mul(trema), ondeggia2 = sin(u.mul(5).add(q.mul(3.1)).add(B.z.mul(5))).mul(trema), larga = A.w.mul(gonfio.mul(0.12).add(1));
      const x = A.x.add(cx.mul(0.5).mul(larga)).add(ondeggia.mul(A.w)).add(v.mul(B.w)), y = A.y.add(v.mul(B.x).mul(gonfio.mul(0.08).add(1))).add(ondeggia2.mul(B.x)), z = A.z.sub(bombato.mul(gonfio).mul(A.w).mul(0.42)).add(ondeggia2.mul(0.6));
      U.assign(vec4(C.x.add(mix(u, u.oneMinus(), D.y).mul(C.z)), C.y.add(v.oneMinus().mul(C.w)), u, v)); V.assign(vec4(vita, B.z, D.x, gonfio));
      F.assign(gira(normalize(vec3(cx.mul(bombato.oneMinus()).mul(gonfio).mul(1.2), cy.mul(bombato.oneMinus()).mul(gonfio), -1)), A.z));
      return piega(vec3(x, y, z));
    })();
    m.fragmentNode = Fn(() => {
      const t = texture(this.tex, U.xy) as any, vita = V.x, n = trama(vec2(U.z, U.w).mul(0.7).add(V.y)) as any, f = n.r.mul(0.55).add(n.b.mul(0.25)), tipo = V.z;
      // ogni modo ha il suo ordine: dal basso, dall'alto, dal centro
      const basso = U.w.mul(0.62).add(f.mul(0.5)), alto = float(1).sub(U.w).mul(0.62).add(f.mul(0.5)), centro = TSL.length(vec2(U.z, U.w).sub(0.5)).mul(0.9).add(f.mul(0.55)), lato = U.z.mul(0.6).add(f.mul(0.5));
      const ord = tipo.lessThan(0.5).select(centro, tipo.lessThan(1.5).select(basso, tipo.lessThan(2.5).select(alto, tipo.lessThan(3.5).select(basso, tipo.lessThan(4.5).select(lato, centro))))), s = smoothstep(0.22, 0.86, vita).mul(1.3).sub(0.08).toVar(), dd = s.sub(ord).toVar();
      dd.greaterThan(0).discard(); t.a.lessThan(0.4).discard();
      const brucia = tipo.greaterThan(0.5).and(tipo.lessThan(1.5)).or(tipo.greaterThan(4.5)), luce = clamp(dot(normalize(F), normalize(vec3(-0.5, 0.7, 0.55))).mul(0.55).add(0.62), 0.35, 1.15);
      const c = illumina(t.rgb.mul(mix(float(1), luce, V.w)), positionWorld).toVar(), o = smoothstep(-0.07, -0.012, dd), carb = smoothstep(-0.2, -0.05, dd).mul(0.8);
      const orlo = brucia.select(vec3(1, 0.62, 0.16), tipo.lessThan(2.5).and(tipo.greaterThan(1.5)).select(vec3(0.28, 0.62, 0.78), tipo.lessThan(3.5).and(tipo.greaterThan(2.5)).select(vec3(0.85, 0.96, 1), vec3(0.96, 0.95, 0.92).mul((luci.giorno as any)))));
      c.assign(mix(brucia.select(c.mul(carb.oneMinus()), c), orlo, o.mul(smoothstep(0.24, 0.32, vita))));
      return vec4(c, 1);
    })();
    this.mesh = new THREE.Mesh(g, m); this.mesh.frustumCulled = false; this.mesh.renderOrder = 2;
  }
  /** disegna i cartoncini che servono */
  prepara(tipi: Iterable<TipoId>): void {
    const t = this.tela.getContext('2d')!; let nuovi = false;
    for (const id of tipi) {
      const d = DISEGNI[id];
      if (!d || this.posti.has(id)) continue;
      let i = this.posti.size;
      if (i >= (COL * this.righe) / 2) { const vecchio = [...this.posti.keys()].find((k) => !new Set(tipi).has(k)); if (!vecchio) continue; i = this.posti.get(vecchio)!; this.posti.delete(vecchio); }
      this.posti.set(id, i); nuovi = true;
      for (const j of [0, 1]) {
        const c = i * 2 + j, x = (c % COL) * LATO, y = Math.floor(c / COL) * LATO, s = LATO / 108;
        t.save(); t.beginPath(); t.rect(x + 1, y + 1, LATO - 2, LATO - 2); t.clip(); t.clearRect(x, y, LATO, LATO); t.translate(x + 4 * s, y + 7 * s); t.scale(s, s);
        d(new Penna(t, i * 7 + j * 3 + 5, 2.6, '#17151a', 0.8), j);
        t.restore();
      }
    }
    if (nuovi) this.tex.needsUpdate = true;
  }
  inizia(quadro: number): void { this.n = 0; this.quadro.value = quadro % 6; }
  metti(id: TipoId, x: number, y: number, d: number, larga: number, alta: number, vita: number, seme: number, fine: Fine, o: { inclina?: number; specchio?: boolean } = {}): void {
    const i = this.posti.get(id);
    if (i === undefined || this.n >= MAX || vita > 0.9 || d < -3) return;
    const c = i * 2 + (Math.floor(this.quadro.value) % 2), k = this.n++ * K, e = 1.5 / LATO / COL;
    this.d.set([x, y, d, larga, alta, vita, seme % 1, o.inclina ?? 0, (c % COL) / COL + e, Math.floor(c / COL) / this.righe + e, 1 / COL - 2 * e, 1 / this.righe - 2 * e, FINE[fine], o.specchio ? 1 : 0, 0, 0], k);
  }
  fine(): void { this.g.instanceCount = this.n; this.mesh.visible = this.n > 0; this.b.needsUpdate = true; }
  libera(): void { this.g.dispose(); this.tex.dispose(); (this.mesh.material as THREE.Material).dispose(); }
}
export { cross };

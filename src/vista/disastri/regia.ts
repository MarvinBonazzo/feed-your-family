/**
 * La regia dei disastri: per ogni calamità, cosa si vede da lontano, come il disegno diventa vero, cosa succede quando colpisce e cosa resta dopo.
 * Tutto quello che conta (dove e quando) lo decide la simulazione: qui si mette solo in scena.
 */
import * as THREE from 'three/webgpu';
import { ESITO } from '../../gioco/volo';
import { CORSIE, LARGA, TIPI, lungaDi, xDi, type Ostacolo, type TipoId } from '../../gioco/regole';
import { via } from '../via';
import { luci } from '../luci';
import type { Livello, Qualita } from '../scena';
import type { Attore, Istante } from '../cose/attori';
import type { Compagnia, Effetto } from '../cose/compagnia';
import { Tratti, type V3 } from '../tratti';
import { immagine } from './trama';
import { Nuvole, Sbuffi, type Come, type Tinta } from './sbuffi';
import { Gocce } from './gocce';
import { Buchi, type Fondo } from './buchi';
import { Segni, type Segno } from './segni';
import { Bozze, type Fine } from './bozze';
import { Vortici } from './vortici';
import { Onde } from './onde';
import { Nero } from './nero';

const liscio = (a: number, b: number, x: number): number => { const u = Math.min(1, Math.max(0, (x - a) / (b - a))); return u * u * (3 - 2 * u); };
const caso = (seme: number, k: number): number => { const x = Math.sin(seme * 12.9898 + k * 78.233) * 43758.5453; return x - Math.floor(x); };
const fra = (a: number, b: number): number => a + (b - a) * Math.random();
/** tratti di corsie attaccate: da x a x */
function blocchi(o: Ostacolo): [number, number][] { const r: [number, number][] = []; let a = -1; for (let c = 0; c <= CORSIE; c++) { const si = c < CORSIE && o.corsie & (1 << c); if (si && a < 0) a = c; if (!si && a >= 0) { r.push([xDi(a) - LARGA / 2, xDi(c - 1) + LARGA / 2]); a = -1; } } return r; }
const LAVA: Tinta = [3.4, 0.95, 0.14], CENERE: Tinta = [0.27, 0.235, 0.225], POLVERE: Tinta = [0.6, 0.5, 0.39], NEVE: Tinta = [0.93, 0.97, 1], VAPORE: Tinta = [0.95, 0.98, 1], TERRA: Tinta = [0.3, 0.23, 0.17];
/** che luce c'è quando arriva: colore del giorno */
const UMORE: Partial<Record<TipoId, Tinta>> = {
  fontana: [0.7, 0.57, 0.54], lapilli: [0.72, 0.6, 0.56], nube: [0.5, 0.42, 0.4], fiamme: [0.74, 0.62, 0.57], crepa: [0.86, 0.83, 0.79], frana: [0.85, 0.8, 0.73], colonna: [0.86, 0.82, 0.77], voragine: [0.76, 0.73, 0.71],
  onda: [0.76, 0.87, 0.9], tromba: [0.7, 0.79, 0.83], geyser: [0.85, 0.93, 0.95], gorgo: [0.76, 0.86, 0.88], valanga: [0.9, 0.95, 1], grandine: [0.8, 0.88, 0.95], lastra: [0.84, 0.92, 0.97], bufera: [0.86, 0.92, 0.98],
  tornado: [0.56, 0.58, 0.58], fulmine: [0.42, 0.44, 0.54], vento: [0.76, 0.75, 0.7], grandinata: [0.62, 0.66, 0.7], meteora: [0.6, 0.55, 0.62], solare: [0.66, 0.54, 0.5], buco: [0.46, 0.42, 0.56], detriti: [0.72, 0.7, 0.76],
};
type Scena = (q: Istante, d: Disastri) => void;

/** le immagini degli effetti: si possono chiedere prima ancora che ci sia dove disegnarle */
export const scorta = (q: Livello): Promise<[THREE.Texture, THREE.Texture]> => Promise.all([immagine(q === 'alta' ? 'sbuffi.webp' : 'sbuffi_p.webp'), immagine('roccia.webp', { colore: true, gira: true })]);
export class Disastri {
  readonly gruppo = new THREE.Group();
  sbuffi!: Sbuffi;
  nuvole!: Nuvole;
  readonly gocce: Gocce;
  readonly segni = new Segni();
  readonly bozze = new Bozze();
  readonly vortici: Vortici;
  readonly fulmini = new Tratti(5000, 10, false);
  private buchi = new Map<Fondo, Buchi>();
  private onda: Onde | null = null;
  private sole: Onde | null = null;
  private abisso: Nero | null = null;
  private roccia!: THREE.Texture;
  /** meno scie, meno fumo */
  readonly k: number;
  s = 0; t = 0; dt = 0; quadro = 0;
  /** scosse chieste alla telecamera in questo fotogramma */
  scossa = 0;
  /** punto più caldo sullo schermo, per far tremare l'aria */
  caldo = 0;
  /** lampi forti: mai più di tre al secondo */
  private ultimi: number[] = [];
  menoLampi = false;
  private fatte = new Map<number, Set<string>>();
  private giorno = new THREE.Color(1, 1, 1);
  private meta = new THREE.Color(1, 1, 1);
  private peso = 0;
  private col = new THREE.Color();
  readonly P = new THREE.Vector3();
  /** chiamata quando qualcosa si vede e si sente: per i suoni */
  rumore: (cosa: 'botto' | 'frana' | 'fuoco' | 'acqua' | 'tuono' | 'vento' | 'gelo', forza: number, x: number) => void = () => {};
  constructor(readonly q: Qualita, readonly compagnia: Compagnia) {
    this.k = { bassa: 0.42, media: 0.7, alta: 1 }[q.id];
    this.gocce = new Gocce(Math.round(1500 * this.k)); this.vortici = new Vortici(q.id === 'bassa' ? 2 : q.id === 'media' ? 3 : 4);
    (this.fulmini.mesh.material as THREE.Material).depthWrite = false;
    this.gruppo.add(this.gocce.mesh, this.segni.mesh, this.bozze.mesh, this.vortici.mesh, this.fulmini.mesh);
    compagnia.spara = (tipo, m, x, y, f) => this.spara(tipo, m, x, y, f);
    compagnia.fiamma = (m, x, y, alta, forza, seme) => this.fuoco(m, x, y - alta * 0.18, alta, forza, seme);
  }
  /** carica le sequenze; il resto si costruisce al bisogno */
  async carica(): Promise<void> {
    if (this.sbuffi) return;
    const [a, r] = await scorta(this.q.id);
    this.roccia = r; this.sbuffi = new Sbuffi(a, Math.round(340 * this.k), this.q.id !== 'bassa'); this.nuvole = new Nuvole(this.sbuffi, Math.round(110 * this.k)); this.gruppo.add(this.sbuffi.mesh);
  }
  prepara(tipi: Iterable<TipoId>): void {
    const tt = [...tipi].filter((t) => TIPI[t].fam === 'calamita'), B: Partial<Record<TipoId, Fondo>> = { crepa: 'roccia', voragine: 'roccia', fontana: 'lava', fiamme: 'lava', lastra: 'ghiaccio', gorgo: 'gorgo', buco: 'nero' };
    this.bozze.prepara(tt);
    for (const t of tt) { const f = B[t]; if (f) this.buco(f); }
    if (tt.includes('buco')) this.nero(); if (tt.includes('onda')) this.muroDi(false); if (tt.includes('solare')) this.muroDi(true);
  }
  private buco(f: Fondo): Buchi { let b = this.buchi.get(f); if (!b) { b = new Buchi(f, this.roccia, { bassa: 9, media: 14, alta: 22 }[this.q.id]); this.buchi.set(f, b); this.gruppo.add(b.mesh); } return b; }
  /** il buco nero grande come una città, in fondo alla strada */
  nero(): Nero { if (!this.abisso) { this.abisso = new Nero(); this.gruppo.add(this.abisso.mesh); } return this.abisso; }
  private muroDi(plasma: boolean): Onde { const c = plasma ? 'sole' : 'onda'; if (!this[c]) { this[c] = new Onde(plasma); this.gruppo.add(this[c]!.mesh); } return this[c]!; }
  azzera(): void { this.nuvole.azzera(); this.gocce.azzera(); this.segni.azzera(); this.fatte.clear(); this.giorno.setRGB(1, 1, 1); this.ultimi.length = 0; this.lampoA = 0; }

  // ---------------------------------------------------------------- un fotogramma
  inizia(s: number, x: number, t: number, dt: number, quadro: number, camera: THREE.Camera): void {
    this.s = s; this.t = t; this.dt = dt; this.quadro = quadro; this.scossa = 0; this.peso = 0; this.muro = null; this.meta.setRGB(0, 0, 0); this.caldo = 0;
    this.sbuffi.inizia(); this.sbuffi.eroe = x; this.bozze.inizia(quadro); this.vortici.inizia(); this.onda?.inizia(); this.sole?.inizia(); this.abisso?.inizia(); for (const b of this.buchi.values()) b.inizia(quadro % 5);
    this.fulmini.quadro = quadro; this.fulmini.inizia(camera);
  }
  private lampoA = 0;
  fine(): void {
    const { giorno, meta } = this, w = Math.min(1, this.peso), f = 1 - Math.exp(-this.dt * 3.2);
    if (this.peso > 0) meta.multiplyScalar(1 / this.peso);
    giorno.r += (1 + (meta.r - 1) * w - giorno.r) * f; giorno.g += (1 + (meta.g - 1) * w - giorno.g) * f; giorno.b += (1 + (meta.b - 1) * w - giorno.b) * f;
    (luci.giorno.value as THREE.Color).copy(giorno);
    this.lampoA *= Math.exp(-this.dt * 9); (luci.lampo.value as THREE.Color).setRGB(0.8 * this.lampoA, 0.86 * this.lampoA, this.lampoA);
    this.nuvole.aggiorna(this.s, this.dt); this.gocce.aggiorna(this.s, this.dt); this.segni.aggiorna(this.s, this.dt);
    this.sbuffi.fine(); this.bozze.fine(); this.vortici.fine(); this.onda?.fine(); this.sole?.fine(); this.abisso?.fine(); for (const b of this.buchi.values()) b.fine(); this.fulmini.fine();
    if (this.fatte.size > 60) for (const k of this.fatte.keys()) { this.fatte.delete(k); if (this.fatte.size < 40) break; }
  }
  /** un lampo che prende tutta la scena; restituisce falso se ce ne sono già stati troppi */
  lampo(forza: number): boolean {
    while (this.ultimi.length && this.ultimi[0] < this.t - 1.05) this.ultimi.shift();
    if (this.ultimi.length >= (this.menoLampi ? 1 : 3)) return false;
    this.ultimi.push(this.t); this.lampoA = Math.max(this.lampoA, forza * (this.menoLampi ? 0.3 : 1)); return true;
  }
  get lampi(): readonly number[] { return this.ultimi; }
  /** la prima volta che succede, per quell'ostacolo */
  una(q: Istante, cosa: string): boolean { let f = this.fatte.get(q.i); if (!f) this.fatte.set(q.i, (f = new Set())); if (f.has(cosa)) return false; f.add(cosa); return true; }
  /** quante volte succede una cosa in questo fotogramma, se ne succedono `n` al secondo */
  quante(n: number): number { const x = n * this.dt * this.k; return Math.floor(x) + (Math.random() < x % 1 ? 1 : 0); }
  tingi(u: Tinta, forza: number): void { if (forza <= 0) return; this.meta.r += u[0] * forza; this.meta.g += u[1] * forza; this.meta.b += u[2] * forza; this.peso += forza; }
  private umore(t: TipoId, forza: number): void { const u = UMORE[t]; if (!u || forza <= 0) return; this.meta.r += u[0] * forza; this.meta.g += u[1] * forza; this.meta.b += u[2] * forza; this.peso += forza; }
  luce(m: number, x: number, y: number, raggio: number, c: Tinta, forza: number): void { via.punto(m, x, y, this.P); luci.accendi(this.P.x, this.P.y, this.P.z, raggio, this.col.setRGB(c[0], c[1], c[2]), forza); }

  // ---------------------------------------------------------------- mattoni
  fuoco(m: number, x: number, y: number, alta: number, forza: number, seme: number, larga = 0): void {
    const u = this.t / 1.6 + caso(seme, 1);
    this.sbuffi.mostra('fuoco', m - this.s, x, y, alta * (0.8 + 0.4 * caso(seme, 2)), u, { c: [0.42, 0.15, 0.06], alfa: Math.min(1, forza * 1.2), arde: 6.4 * forza, lume: 0.3, base: 1, specchio: caso(seme, 3) > 0.5, gira: Math.sin(this.t * 2 + seme) * 0.05 }, larga);
    if (Math.random() < this.dt * 5 * this.k * forza) this.gocce.nasci('brace', m, x + fra(-0.3, 0.3) * alta, y + alta * fra(0.2, 0.7), fra(-0.7, 0.7), fra(1.5, 3.6), fra(-0.5, 0.5), fra(0.02, 0.045), fra(0.5, 1.3), LAVA, { g: -1.2, aria: 0.5, scia: 0.05 });
  }
  polvere(m: number, x: number, y: number, c: Tinta, da: number, a: number, o: Partial<Come> & { dura?: number; vx?: number; vy?: number; vm?: number } = {}): void { this.nuvole.nasci('fumo', m, x, y, { c, da, a, alfa: 0.85, vy: 0.8, gira: fra(-0.6, 0.6), vg: fra(-0.3, 0.3), specchio: Math.random() < 0.5, ...o }); }
  scoppio(m: number, x: number, c: Tinta, alta: number, o: Partial<Come> & { dura?: number } = {}): void { this.nuvole.nasci('scoppio', m, x, 0, { c, da: alta * 0.55, a: alta, base: 1, vy: 0, specchio: Math.random() < 0.5, ...o }); }
  schegge(n: number, m: number, x: number, y: number, forza: number, c: Tinta, r = 0.06): void { for (let i = this.quanti(n); i > 0; i--) { const k = fra(0.5, 1.2); this.gocce.nasci('scheggia', m + fra(-0.6, 0.6), x + fra(-0.7, 0.7), y, fra(-1, 1) * forza * 0.7, fra(0.5, 1.3) * forza, fra(-0.8, 0.5) * forza * 0.6, r * fra(0.5, 1.7), fra(0.7, 1.4), [c[0] * k, c[1] * k, c[2] * k], { scia: 0.02 }); } }
  braci(n: number, m: number, x: number, y: number, forza: number, r = 0.06): void { for (let i = this.quanti(n); i > 0; i--) this.gocce.nasci('brace', m + fra(-0.4, 0.4), x + fra(-0.5, 0.5), y, fra(-1, 1) * forza * 0.6, fra(0.45, 1.25) * forza, fra(-0.6, 0.5) * forza * 0.5, r * fra(0.5, 1.7), fra(0.6, 1.5), LAVA, { scia: 0.05 }); }
  spruzzi(n: number, m: number, x: number, y: number, forza: number, r = 0.07): void { for (let i = this.quanti(n); i > 0; i--) this.gocce.nasci('acqua', m + fra(-0.5, 0.5), x + fra(-0.6, 0.6), y, fra(-1, 1) * forza * 0.6, fra(0.4, 1.2) * forza, fra(-0.6, 0.5) * forza * 0.5, r * fra(0.4, 1.6), fra(0.6, 1.2), [0.62, 0.86, 0.93], { scia: 0.035 }); }
  fiocchi(n: number, m: number, x: number, y: number, forza: number, r = 0.05): void { for (let i = this.quanti(n); i > 0; i--) this.gocce.nasci('neve', m + fra(-1, 1), x + fra(-0.9, 0.9), y, fra(-1, 1) * forza * 0.7, fra(0.1, 1) * forza, fra(-0.8, 0.6) * forza * 0.6, r * fra(0.6, 1.8), fra(0.7, 1.6), NEVE, { g: 2.4, aria: 1.6, scia: 0.03 }); }
  private quanti(n: number): number { const x = n * this.k; return Math.floor(x) + (Math.random() < x % 1 ? 1 : 0); }
  segno(t: Segno, m: number, x: number, w: number, l = w): void { this.segni.lascia(t, m, x, w, l); }
  bozza(q: Istante, x: number, d: number, larga: number, alta: number, fine: Fine, y = 0): void { if (q.esito > ESITO.passato) return; this.bozze.metti(q.o.tipo, x, y, q.m + d - this.s, larga, alta, q.vita, caso(q.o.seme, x), fine, { specchio: caso(q.o.seme, 9 + x) > 0.5 }); }
  apri(f: Fondo, q: Istante, xa: number, xb: number, da: number, db: number, apre: number, segno: number, prof: number): void { this.buco(f).metti(xa, xb, da - this.s, db - this.s, apre, segno, caso(q.o.seme, xa), prof); }
  /** il muro che sta di fianco a chi vola, se c'è: l'obiettivo deve restare dalla sua parte */
  muro: { x: number; verso: number } | null = null;
  ripara(x: number, verso: number, da: number, a: number, vita: number): void { if (vita > 0.3 && da - this.s < 13 && a - this.s > -3) this.muro = { x, verso }; }
  parete(plasma: boolean, x: number, verso: number, da: number, db: number, alta: number, vita: number, seme: number, lontano = false): void { if (!lontano) this.ripara(x, verso, da, db, vita); this.muroDi(plasma).metti(x, verso, da - this.s, db - this.s, alta, vita, seme, lontano); }
  /** quello che sollevano animali e cose quando toccano terra */
  spara(tipo: Effetto, m: number, x: number, y: number, f: number): void {
    if (Math.random() > this.k + 0.25) return;
    if (tipo === 'polvere') this.polvere(m, x, y + 0.2, POLVERE, 0.5 * f, 1.8 * f, { alfa: 0.5, dura: 0.9, vy: 0.5 });
    else if (tipo === 'schizzo') { this.spruzzi(4 * f, m, x, y, 3.4 * f); if (Math.random() < 0.4) this.nuvole.nasci('spruzzo', m, x, -0.1, { c: VAPORE, da: 0.9 * f, a: 1.7 * f, base: 1, vy: 0, alfa: 0.9, dura: 0.7 }); }
    else if (tipo === 'neve') { this.fiocchi(5 * f, m, x, y, 2.6 * f); this.polvere(m, x, y + 0.2, NEVE, 0.4 * f, 1.5 * f, { alfa: 0.6, dura: 0.8 }); }
    else if (tipo === 'brace') this.braci(5 * f, m, x, y, 4.2 * f, 0.05);
    else if (tipo === 'fuoco') this.nuvole.nasci('fiammata', m, x, y, { arde: 3, da: 0.8 * f, a: 2 * f, dura: 0.8 });
    else if (tipo === 'schegge') this.schegge(6 * f, m, x, y, 4 * f, [0.8, 0.92, 1], 0.05);
    else if (tipo === 'foglie') this.gocce.nasci('scheggia', m, x, y + fra(-0.4, 0.8), fra(-3, 3), fra(-0.5, 2), fra(-2, 2), fra(0.04, 0.08), 1.4, [0.36, 0.42, 0.12], { g: 2, aria: 1 });
    else this.gocce.nasci('brace', m, x, y, fra(-2, 2), fra(1, 4), fra(-2, 2), 0.03, 0.5, [2.4, 2, 1]);
  }
  /** scarica da un punto all'altro, che si ramifica */
  scarica(m0: number, x0: number, y0: number, m1: number, x1: number, y1: number, larga: number, forza: number, seme: number, rami = 3): void {
    // si spezza a metà, e ogni metà a metà: scarti grandi prima, piccoli dopo
    const q = Math.floor(this.t * 24), alta = Math.hypot(x1 - x0, y1 - y0), r = (i: number, k: number): number => caso(seme + q * 0.137, i * 7.3 + k) - 0.5;
    let pp: [number, number, number][] = [[m0, x0, y0], [m1, x1, y1]], w = alta * 0.2;
    for (let g = 0; g < 5; g++) { const n: [number, number, number][] = [pp[0]]; for (let i = 1; i < pp.length; i++) { const a = pp[i - 1], b = pp[i]; n.push([(a[0] + b[0]) / 2 + r(i + g * 40, 1) * w * 0.5, (a[1] + b[1]) / 2 + r(i + g * 40, 2) * w, (a[2] + b[2]) / 2 + r(i + g * 40, 3) * w * 0.35], b); } pp = n; w *= 0.52; }
    const nel = (v: readonly [number, number, number][]): V3[] => v.map(([m, x, y]) => { via.punto(m, x, y, this.P); return [this.P.x, this.P.y, this.P.z] as V3; });
    const t = this.fulmini, o = { morbida: false, trema: 0 } as const, asta = nel(pp);
    t.linea(asta, larga * 8, [0.4, 0.52, 1], { ...o, alfa: 0.14 * forza }); t.linea(asta, larga * 3.4, [0.58, 0.7, 1], { ...o, alfa: 0.4 * forza });
    for (let b = 0; b < rami; b++) {
      const i0 = 3 + Math.floor((r(b, 5) + 0.5) * (pp.length - 10)), l = alta * (0.16 + 0.2 * (r(b, 9) + 0.5)), dx = (r(b, 6) > 0 ? 1 : -1) * (0.5 + Math.abs(r(b, 6))), v: [number, number, number][] = [pp[i0]]; let [m, x, y] = pp[i0];
      for (let i = 1; i <= 9; i++) { m += r(b * 19 + i, 8) * l * 0.12; x += (dx * 0.09 + r(b * 19 + i, 7) * 0.16) * l; y -= l * (0.09 + r(b * 19 + i, 4) * 0.06); v.push([m, x, y]); }
      const vv = nel(v); t.linea(vv, (u) => larga * 2.4 * (1 - u * 0.8), [0.58, 0.7, 1], { ...o, alfa: 0.32 * forza }); t.linea(vv, (u) => larga * 0.65 * (1 - u) + 0.008, [1, 1, 1], { ...o, alfa: 0.9 * forza });
    }
    t.linea(asta, larga, [1, 1, 1], { ...o, alfa: forza });
  }

  attore(t: TipoId): Attore | null {
    const f = SCENE[t];
    if (!f) return null;
    const g = this;
    return { gruppo: new THREE.Object3D(), metti() {}, aggiorna(q) { const via2 = q.esito === ESITO.spazzato || q.esito === ESITO.sciolto ? Math.max(0, 1 - q.dopo * 3) : 1; if (via2 <= 0) return; if (via2 < 1) q.vita *= via2; g.umore(t, liscio(0.12, 0.7, q.vita) * liscio(-14, -1, q.m + lungaDi(q.o) - q.s)); f(q, g); }, togli() {} };
  }
  libera(): void { this.sbuffi?.libera(); this.gocce.libera(); this.segni.libera(); this.bozze.libera(); this.vortici.libera(); this.fulmini.libera(); this.onda?.libera(); this.sole?.libera(); this.abisso?.libera(); for (const b of this.buchi.values()) b.libera(); }
}

// ------------------------------------------------------------------ le ventidue calamità
const ogniCorsia = (o: Ostacolo, f: (x: number, c: number) => void): void => { for (let c = 0; c < CORSIE; c++) if (o.corsie & (1 << c)) f(xDi(c), c); };
/** qualcosa che piomba dal cielo e resta lì, finché non si è passati */
const piomba = (cosa: string, r: number, o: { scia: (d: Disastri, m: number, x: number, y: number, u: number) => void; colpo: (d: Disastri, q: Istante, x: number) => void; resta?: (d: Disastri, q: Istante, x: number) => void; fine: Fine; alto: number }): Scena => (q, d) => {
  const da = 1.62, a = 0.62;
  ogniCorsia(q.o, (x, c) => {
    const rit = caso(q.o.seme, c) * 0.12, u = Math.min(1, Math.max(0, (da + rit - q.manca) / (da - a))), sg = caso(q.o.seme, c + 4) < 0.5 ? -1 : 1, e = u, m = q.o.m + 0.9 + (1 - e) * 13, xx = x + sg * (1 - e) * 5.5, y = r * 0.72 + (1 - e) * o.alto, qq = { ...q };
    // il disegno sta in alto e scende, poi si accende
    d.bozze.metti(q.o.tipo, x + sg * 5.5 * (1 - u), y - r * 0.8 + 0.3, m - d.s, r * 4.4, r * 4.4, q.vita, caso(q.o.seme, c), o.fine, { specchio: sg < 0 });
    if (q.vita < 0.3) return;
    qq.vita = liscio(0.3, 0.62, q.vita);
    const giro = u < 1 ? q.t * 5 : c * 1.7;
    d.compagnia.metti(cosa, qq, m, xx, y - r * 0.72 + (cosa === 'sasso' || cosa === 'grandine' ? r * 0.72 : 0), { yaw: giro, pitch: giro * 0.7, s: r * 1.9 * liscio(0.28, 0.5, q.vita), k: c, vita: qq.vita, ombra: 0.4 + 0.6 * e });
    if (u < 1) o.scia(d, m, xx, y, u);
    else { if (d.una(q, 'c' + c)) { o.colpo(d, q, x); d.scossa = Math.max(d.scossa, 1.6); } o.resta?.(d, q, x); }
  });
};
/** un vortice che attraversa le corsie, con quello che si porta via */
const vortice = (alta: number, r: number, giro: number, svaso: number, c: Tinta, bagnato: number, fine: Fine, piede: (d: Disastri, q: Istante) => void, porta: readonly string[] = []): Scena => (q, d) => {
  // superato chi vola si dirada: fra l'obiettivo e l'uccello non deve restare niente
  const x = q.x, m = q.o.m + lungaDi(q.o) / 2, v = liscio(0.15, 0.62, q.vita) * liscio(-1.4, 0.9, m - d.s);
  d.bozza({ ...q, m }, x, 0, alta * 0.55, alta * 0.92, fine);
  d.vortici.metti(x, m - d.s, alta * (0.5 + 0.5 * v), r, v, q.o.seme % 97 / 97, giro, svaso, c, bagnato);
  if (v > 0.2) piede(d, { ...q, m, vita: v });
  porta.forEach((id, i) => { if (!d.compagnia.schiere.has(id)) return; const a = q.t * (1.5 - i * 0.22) + i * 2.1, h = alta * (0.3 + 0.2 * i) + Math.sin(q.t * 1.3 + i) * 0.5, rr = r * (1.1 + h / alta * svaso * 0.9); d.compagnia.metti(id, q, m + Math.sin(a) * rr, x + Math.cos(a) * rr, h, { yaw: -a, roll: Math.sin(q.t + i) * 0.5, pitch: Math.cos(q.t * 0.8 + i) * 0.4, s: 0.8, k: i, vita: v, ombra: 0 }); });
  if (v > 0.3 && Math.random() < d.dt * 1.2) d.rumore('vento', v, x);
};
/** da che parte sta un muro, e dove arriva il suo bordo in questo momento */
function bordo(q: Istante): { x: number; verso: 1 | -1 } { const cc: number[] = []; ogniCorsia(q.o, (_, c) => cc.push(c)); const sx = cc[0] === 0 || cc[0] < CORSIE - 1 - cc[cc.length - 1], dx = q.x - (xDi(cc[0]) + xDi(cc[cc.length - 1])) / 2; return sx ? { x: xDi(cc[cc.length - 1]) + LARGA / 2 + dx, verso: -1 } : { x: xDi(cc[0]) - LARGA / 2 + dx, verso: 1 }; }
/** un muro di nuvole che ribollono: cenere o neve */
const nuvolaglia = (c1: Tinta, c2: Tinta, alta: number, fine: Fine, dentro: (d: Disastri, q: Istante, x: number, verso: number, m: number) => void): Scena => (q, d) => {
  const { x, verso } = bordo(q), v = liscio(0.18, 0.72, q.vita), da = q.o.m, a = da + lungaDi(q.o), qui = Math.max(da, q.s - 3), fin = Math.min(a, q.s + 62), P = 4.4, neve = c1[2] > 0.85;
  if (q.vita < 0.9) for (let i = 0; i < 2; i++) d.bozze.metti(q.o.tipo, x + verso * (3.4 + i * 5), -0.2, da + 1 + i * 2.4 - d.s, 8.5, alta * (0.8 + i * 0.25), q.vita, caso(q.o.seme, i), fine, { specchio: i > 0 });
  if (v <= 0.02) return;
  d.ripara(x, verso, da, a, v);
  const capo = (m: number): number => liscio(da - 1, da + 5, m) * liscio(a + 2, a - 6, m);
  for (let i = Math.floor(qui / P); i * P < fin; i++) {
    const m = i * P, k = capo(m) * v;
    if (k < 0.05) continue;
    const s0 = caso(q.o.seme, i), s1 = caso(q.o.seme, i + 91), t = q.t / 3.2, on = Math.sin(q.t * 1.7 + i * 1.3) * 0.35, scuro = neve ? 0.94 + 0.12 * s1 : 0.8 + 0.4 * s1;
    const mostra = (dx: number, y: number, h: number, u: number, c: Tinta, al: number, lume = 0): void => d.sbuffi.mostra('bolle', m + (u * 3) % 1 - d.s, x + verso * dx, y, h * (0.45 + 0.55 * k), t + u, { c: [c[0] * scuro, c[1] * scuro, c[2] * scuro], alfa: al * Math.min(1, k * 1.5), gira: s0 * 6 + q.t * 0.12 * verso, specchio: s1 > 0.5, lume });
    const lu = 0; mostra(6.2, alta * 0.72 * k, alta * 1.25, s0, c1, 1, lu); mostra(2.5 + on, alta * 0.3 * k, alta * 0.72, s1, c2, 1, lu); mostra(3.6 + on, alta * 0.78 * k + s1, alta * 0.8, s0 + 0.4, c1, 0.95, lu);
    if (d.k > 0.6) mostra(1.1 + on * 1.4, 0.55, alta * 0.36, s1 + 0.6, c2, 0.95, lu);
    if (d.k > 0.9) mostra(9, alta * 0.95, alta * 1.2, s1 + 0.2, c1, 0.9, lu);
  }
  dentro(d, { ...q, vita: v }, x, verso, Math.max(da + 2, q.s + 9));
  d.scossa = Math.max(d.scossa, 0.5 * v * liscio(da - 20, da, q.s));
};
/** massi che rotolano di traverso */
const rotolano = (principale: string, r: number, altri: string, c: Tinta, polv: Tinta, sospeso = false): Scena => (q, d) => {
  const v = q.o.verso ?? 1, m = q.o.m + 1.2, x = q.x, rot = -(x / r) * 1.0;
  d.bozza(q, x, 1, 4, 3.4, 'strappa');
  if (q.vita < 0.25) return;
  const vv = liscio(0.25, 0.7, q.vita);
  d.compagnia.metti(principale, q, m, x, sospeso ? 1.35 + Math.sin(q.t * 2) * 0.15 : 0, { roll: sospeso ? q.t * 1.4 : rot, yaw: sospeso ? q.t * 0.8 : 0.4, s: r * 0.95 * (0.5 + 0.5 * vv), vita: vv });
  for (let i = 0; i < 5; i++) { const s = caso(q.o.seme, i + 20), s2 = caso(q.o.seme, i + 40), xi = x - v * (0.9 + s * 1.5 + i * 0.22), rs = 0.3 + 0.35 * s2, salto = sospeso ? 0.6 + s * 2.2 : Math.abs(Math.sin(q.t * 5 + i * 1.7)) * 0.7 * s; d.compagnia.metti(altri, q, m - 0.9 + s2 * 2.6, xi, salto + (sospeso ? 0 : 0.1), { roll: -xi / rs + i, pitch: q.t * 2 * s2, s: rs * 1.6, k: i + 1, vita: vv }); }
  if (!sospeso) { for (let i = d.quante(16); i > 0; i--) d.polvere(m + fra(-1, 1), x - v * fra(0, 1.6), 0.4, polv, 0.9, 2.9, { alfa: 0.62 * vv, dura: 1.1, vx: -v * 1.5 }); d.scossa = Math.max(d.scossa, 0.45 * vv); }
  if (Math.random() < d.dt * 14 * d.k) d.schegge(2, m, x, 0.4, 4.4, c);
  if (d.una(q, 's') && vv > 0.5) d.rumore('frana', 1, x);
};
const SCENE: Partial<Record<TipoId, Scena>> = {
  // ---------------- vulcano
  fiamme: (q, d) => {
    const v = liscio(0.2, 0.75, q.vita), l = lungaDi(q.o), qui = Math.max(q.o.m, q.s - 3);
    for (const [xa, xb] of blocchi(q.o)) {
      const w = xb - xa, nx = Math.max(2, Math.round(w / 1.3)), pz = 2.3 / Math.max(0.6, d.k);
      if (q.vita < 0.9) for (let i = 0; i < Math.round(w / LARGA); i++) d.bozza(q, xa + LARGA * (i + 0.5), 0.2 + i * 0.8, 2.6, 2.9, 'brucia');
      d.apri('lava', q, xa + 0.15, xb - 0.15, q.o.m, q.o.m + l, 0.1 + v * 0.55, liscio(0, 0.3, q.vita), 1.1);
      if (v < 0.03) continue;
      if (d.una(q, 'b' + xa)) d.segno('bruciato', q.o.m + l / 2, (xa + xb) / 2, w * 1.5, l * 1.25);
      for (let r = 0; q.o.m + r * pz < q.o.m + l; r++) { const m = q.o.m + 0.4 + r * pz; if (m < qui) continue; const fuori = liscio(0, 0.4, v * 1.5 - r * 0.05); for (let i = 0; i < nx; i++) { const sm = r * 7.1 + i * 3.3 + q.o.seme * 0.001, alto = caso(sm, 1), h = (1.5 + 6.6 * alto ** 2.4) * fuori * (r ? 1 : 0.72), dx = (caso(sm, 5) - 0.5) * 1.5; if (caso(sm, 7) < 0.14 && r) continue; d.fuoco(m + (caso(sm, 4) - 0.25) * 3, Math.max(xa + 0.25, Math.min(xb - 0.25, xa + (w * (i + 0.5)) / nx + dx)), -0.12 - 0.05 * h, h, v * (0.72 + 0.28 * alto), sm, 0.9 + h * (0.24 + 0.2 * caso(sm, 8))); }
        // fiammelle basse e braci alla base, anche appena fuori: il piede del fuoco non è mai una riga
        for (let i = 0; i < 2; i++) { const sm = r * 5.3 + i * 9.1 + q.o.seme * 0.002, l2 = i ? 1 : -1; if (caso(sm, 2) < 0.35) continue; d.fuoco(m + caso(sm, 3) * 2.2 - 0.8, (xa + xb) / 2 + l2 * (w / 2 - 0.35 + 0.3 * caso(sm, 4)), -0.1, (0.7 + 0.9 * caso(sm, 6)) * fuori, v * 0.8, sm + 50, 0.9); } }
      for (let r = 0; r < l / 5; r++) { const m = q.o.m + 2 + r * 5; if (m < qui) continue; d.sbuffi.mostra('bolle', m - d.s, (xa + xb) / 2 + Math.sin(q.t + r) * 0.4, 4.4 + r % 2, 3.4, q.t / 3 + r * 0.3, { c: CENERE, alfa: 0.5 * v, gira: r }); }
      const ml = Math.max(q.o.m + 1.5, q.s + 6); if (ml < q.o.m + l + 3) d.luce(Math.min(ml, q.o.m + l - 1), (xa + xb) / 2, 1.4, 13, [1, 0.42, 0.1], v * (1.15 + 0.25 * Math.sin(q.t * 21) + 0.15 * Math.sin(q.t * 34)));
    }
    if (v > 0.5 && d.una(q, 's')) d.rumore('fuoco', 1, q.x);
    d.caldo = Math.max(d.caldo, v * liscio(26, 4, q.o.m - q.s));
  },
  fontana: (q, d) => {
    const pronto = liscio(0.3, 0.55, q.vita), su = liscio(1.25, 0.72, q.manca);
    ogniCorsia(q.o, (x, c) => {
      const m = q.o.m + 0.9, sm = q.o.seme * 0.001 + c;
      d.bozza(q, x, 0.6, 3.2, 5.6, 'brucia');
      d.apri('lava', q, x - 1.05, x + 1.05, m - 1.5, m + 1.5, 0.12 + 0.85 * pronto, liscio(0, 0.3, q.vita), 1.0);
      if (pronto <= 0) return;
      if (su <= 0) { if (Math.random() < d.dt * 16) d.braci(3, m, x, 0.1, 2.8, 0.06); d.luce(m, x, 0.6, 7, [1, 0.4, 0.08], pronto * 0.8); return; }
      if (d.una(q, 'g' + c)) { d.segno('bruciato', m, x, 4.6); d.nuvole.nasci('fiammata', m, x, 1.6, { arde: 4.2, c: CENERE, da: 2.4, a: 5.4, dura: 1.2, vy: 2 }); d.braci(46, m, x, 0.4, 10, 0.11); d.schegge(12, m, x, 0.3, 8, [0.12, 0.1, 0.1], 0.1); d.rumore('botto', 1, x); d.scossa = 2; }
      // ogni getto ha la sua altezza e il suo respiro
      const H = (5.6 + 3.4 * caso(q.o.seme, c)) * su * (0.88 + 0.12 * Math.sin(q.t * 7 + c * 2.3) + 0.07 * Math.sin(q.t * 17 + c));
      for (let i = 0; i < 3; i++) d.sbuffi.mostra('fuoco', m - d.s + i * 0.12, x + (i - 1) * 0.2, -0.2, H * (0.78 + 0.14 * i), q.t * 1.5 + i * 0.37 + sm, { c: [0.4, 0.1, 0.03], alfa: 1, arde: 4.6, lume: 0.4, base: 1, specchio: i === 1 }, 1.8 - i * 0.35);
      // lava vera: fili e brandelli che si tirano in aria, incandescenti in mezzo e già rossi ai lati, con la crosta scura che si stacca
      const V = Math.sqrt(2 * 9.8 * H) * 1.12;
      for (let i = d.quante(170); i > 0; i--) { const l = fra(-1, 1), f = fra(0.45, 1) * (1 - Math.abs(l) * 0.25), grosso = Math.random() < 0.12, caldo = 1 - Math.abs(l) * 0.75; d.gocce.nasci('brace', m + fra(-0.2, 0.2), x + l * 0.24, 0.2, l * 2.6 + fra(-0.4, 0.4), V * f, fra(-1.7, 1.7), grosso ? fra(0.09, 0.15) : fra(0.022, 0.06), fra(0.8, 1.7), [2.1 + 1.3 * caldo, 0.22 + 0.6 * caldo, 0.03 + 0.08 * caldo], { aria: 0.1, scia: grosso ? 0.05 : 0.1 }); }
      for (let i = d.quante(26); i > 0; i--) d.gocce.nasci('scheggia', m + fra(-0.2, 0.2), x + fra(-0.25, 0.25), 0.3, fra(-3, 3), V * fra(0.4, 0.9), fra(-2, 2), fra(0.03, 0.09), 1.5, [0.1, 0.06, 0.05], { scia: 0.02 });
      if (Math.random() < d.dt * 7 * d.k) d.polvere(m + 0.8, x + fra(-0.6, 0.6), H * 0.8, CENERE, 1.4, 4.2, { alfa: 0.55, vy: 3 });
      d.luce(m - 1.2, x, 2.6, 17, [1, 0.42, 0.1], su * (1.5 + 0.3 * Math.sin(q.t * 27 + c))); d.scossa = Math.max(d.scossa, 0.5 * su); d.caldo = Math.max(d.caldo, su * liscio(26, 4, m - q.s));
    });
  },
  lapilli: piomba('lapillo', 1.05, { alto: 17, fine: 'brucia',
    scia: (d, m, x, y, u) => { const s = m * 3.1; d.sbuffi.mostra('fuoco', m - d.s + 0.5, x, y - 0.5, 4.6, d.t * 1.7 + s, { c: CENERE, arde: 3.4, alfa: 0.95, base: 1, gira: 0.34 * Math.sign(x || 1) }, 2.1); if (Math.random() < d.dt * 40 * d.k) d.polvere(m + fra(0.4, 2.4), x + fra(-0.7, 0.7), y + fra(0.8, 2.6), CENERE, fra(0.4, 1), fra(1.5, 3.8), { alfa: fra(0.35, 0.7), dura: fra(0.8, 1.7), vy: fra(-0.6, 0.8), vx: fra(-0.8, 0.8), gira: fra(0, 6.28) }); d.braci(1.6, m, x, y, 2.4, 0.05); d.luce(m, x, y, 12, [1, 0.42, 0.1], 0.9 * u); },
    colpo: (d, q, x) => { const m = q.o.m + 0.9; d.segno('bruciato', m, x, 5.4); d.nuvole.nasci('fiammata', m, x, 0.9, { arde: 4.4, c: CENERE, da: 2, a: 4.8, dura: 1 }); d.scoppio(m + 0.3, x, CENERE, 2.6, { alfa: 0.9 }); d.braci(40, m, x, 0.3, 8.5, 0.09); d.schegge(14, m, x, 0.2, 7, [0.13, 0.11, 0.1], 0.09); d.rumore('botto', 1, x); },
    resta: (d, q, x) => { const m = q.o.m + 0.9; for (let i = 0; i < 3; i++) d.fuoco(m - 0.25 + i * 0.3, x + (i - 1) * 0.55, 0.1, 1.9 + (i % 2) * 0.7, 1, i + x); d.luce(m, x, 1, 10, [1, 0.42, 0.1], 0.95 + 0.2 * Math.sin(d.t * 24)); } }),
  nube: nuvolaglia([0.33, 0.285, 0.27], [0.47, 0.41, 0.375], 7, 'soffia', (d, q, x, verso, m) => {
    // sotto brucia, e ogni tanto scocca qualcosa
    for (let i = 0; i < 3; i++) { const mm = m + i * 9 - (q.t * 0) - ((m + i * 9) % 1), xx = x + verso * 1.7; if (mm > q.o.m + lungaDi(q.o) - 2) break; d.sbuffi.mostra('fiammata', mm - d.s, xx, 0.7, 3, 0.18 + 0.2 * (0.5 + 0.5 * Math.sin(q.t * 1.7 + i * 2)), { arde: 3.2, c: [0.2, 0.12, 0.1], alfa: 0.85 * q.vita }); }
    d.luce(m, x + verso * 1.5, 1, 13, [1, 0.35, 0.08], q.vita * (0.8 + 0.2 * Math.sin(q.t * 13)));
    if (Math.random() < d.dt * 20 * d.k) d.braci(2, m + fra(-4, 14), x + verso * 0.6, fra(0.4, 3), 3, 0.045);
    const k = Math.floor(q.t * 0.9); if (caso(k, 3) < 0.4 && (q.t * 0.9) % 1 < 0.16) { d.scarica(m + 8, x + verso * 4, 7, m + 5, x + verso * 2.2, 1.6, 0.05, 0.9, k, 2); if (d.una(q, 'f' + k)) { d.lampo(0.18); d.rumore('tuono', 0.4, x); } }
  }),
  // ---------------- terra
  crepa: (q, d) => {
    const v = liscio(0.22, 0.8, q.vita), l = lungaDi(q.o);
    for (const [xa, xb] of blocchi(q.o)) {
      const w = xb - xa; for (let i = 0; i < Math.round(w / LARGA); i++) d.bozza(q, xa + LARGA * (i + 0.5), 0.1 + i, 2.3, 2, 'strappa');
      d.apri('roccia', q, xa + 0.05, xb - 0.05, q.o.m, q.o.m + l, v * 0.96, liscio(0, 0.42, q.vita), 5.5);
      // lastroni sollevati lungo gli orli
      if (v > 0.1) for (let i = 0; i < Math.min(9, l / 1.9); i++) for (const e of [0, 1]) { const s = caso(q.o.seme, i * 2 + e), m = q.o.m + 1 + i * 2; if (m > q.o.m + l - 0.6 || m < q.s - 4) continue; d.compagnia.metti('sasso', q, m + s * 0.8, (e ? xb : xa) + (e ? -0.12 : 0.12), -0.1 + 0.28 * v * s, { yaw: s * 6, roll: (e ? 0.7 : -0.7) * v, pitch: s, s: (0.45 + 0.55 * s) * v, sy: 0.6, k: i * 2 + e, vita: v }); }
      if (v > 0.15 && v < 1) for (let i = d.quante(34); i > 0; i--) { const m = q.o.m + Math.random() * l, x = Math.random() < 0.5 ? xa : xb; d.polvere(m, x, 0.3, POLVERE, 0.7, 2.6, { alfa: 0.7, dura: 1.3, vy: 1.6 }); d.schegge(2, m, x, 0.2, 5, TERRA); }
      else if (v >= 1 && Math.random() < d.dt * 7 * d.k) d.polvere(q.o.m + Math.random() * l, fra(xa, xb), 0.1, POLVERE, 0.8, 2.4, { alfa: 0.4, vy: 1.4 });
    }
    d.scossa = Math.max(d.scossa, (v > 0.05 && v < 1 ? 1.1 : 0.3) * liscio(0.05, 0.3, v)); if (v > 0.2 && d.una(q, 's')) { d.rumore('frana', 1, q.x); d.segno('crepe', q.o.m + l / 2, q.x, 9, l * 1.3); }
  },
  voragine: (q, d) => {
    const v = liscio(0.18, 0.8, q.vita), l = lungaDi(q.o);
    for (const [xa, xb] of blocchi(q.o)) {
      const w = xb - xa; for (let i = 0; i < Math.round(w / LARGA); i++) d.bozza(q, xa + LARGA * (i + 0.5), 0.1 + i, 2.3, 2, 'strappa');
      d.apri('roccia', q, xa - 0.05, xb + 0.05, q.o.m - 0.3, q.o.m + l + 0.3, v * 1.02, liscio(0, 0.3, q.vita), 9);
      // il terreno si alza a lastroni tutto intorno, e pezzi interi scivolano giù
      if (v > 0.1) for (let i = 0; i < 14; i++) { const s = caso(q.o.seme, i + 60), u = i / 14, lungo = l + 0.6, giro = u * (w + lungo) * 2, [bx, bm, r] = giro < w ? [xa + giro, 0, 0] : giro < w + lungo ? [xb, giro - w, 1] : giro < w * 2 + lungo ? [xb - (giro - w - lungo), lungo, 0] : [xa, lungo - (giro - w * 2 - lungo), -1], m = q.o.m - 0.3 + bm; if (m < q.s - 4) continue; d.compagnia.metti('sasso', q, m, bx, -0.16 + 0.3 * v * s, { yaw: s * 6, roll: r * 0.6 * v, pitch: (r ? s - 0.5 : 0.5) * v, s: (0.5 + 0.75 * s) * v, sy: 0.55, k: 40 + i, vita: v }); }
      if (v > 0.1) for (let i = 0; i < 7; i++) { const s = caso(q.o.seme, i), s2 = caso(q.o.seme, i + 30), giu = Math.max(0, v * 1.6 - s2) * 5, m = q.o.m + 1 + s * (l - 2); if (m < q.s - 4 || giu > 5) continue; d.compagnia.metti('sasso', q, m, xa + 0.5 + s2 * (w - 1), -giu + 0.2, { yaw: s * 6, roll: giu * 0.6, pitch: s2 * 3, s: 0.9 + s, sy: 0.5, k: i, vita: v, ombra: 0 }); }
      if (v > 0.1 && v < 1) for (let i = d.quante(40); i > 0; i--) d.polvere(q.o.m + Math.random() * l, Math.random() < 0.5 ? xa : xb, 0.2, POLVERE, 1, 3.4, { alfa: 0.75, dura: 1.5, vy: 2 });
      else if (v >= 1 && Math.random() < d.dt * 9 * d.k) d.polvere(q.o.m + Math.random() * l, fra(xa, xb), -0.5, POLVERE, 1, 3, { alfa: 0.4, vy: 1.8 });
    }
    d.scossa = Math.max(d.scossa, (v > 0.05 && v < 1 ? 1.5 : 0.35) * liscio(0.05, 0.3, v)); if (v > 0.2 && d.una(q, 's')) d.rumore('frana', 1.2, q.x);
  },
  frana: rotolano('masso', 1.3, 'sasso', TERRA, POLVERE),
  colonna: (q, d) => {
    ogniCorsia(q.o, (x, c) => {
      const m = q.o.m + 0.9, u = Math.min(1, Math.max(0, (1.32 - q.manca) / 0.42)), su = u < 1 ? 1 - (1 - u) ** 3 : 1 + Math.sin(Math.min(1, (0.9 - q.manca) * 5) * Math.PI) * 0.04;
      d.bozza(q, x, 0.5, 2.7, 4.8, 'strappa');
      if (q.vita > 0.3 && d.una(q, 'k' + c)) d.segno('crepe', m, x, 5.2);
      if (u <= 0) { if (q.vita > 0.35 && Math.random() < d.dt * 14) { d.schegge(3, m, x, 0.1, 2.4, TERRA, 0.05); d.polvere(m, x + fra(-0.6, 0.6), 0.1, POLVERE, 0.4, 1.4, { alfa: 0.6, dura: 0.8 }); } return; }
      if (d.una(q, 'g' + c)) { d.scoppio(m - 0.3, x, POLVERE, 4.2, {}); for (let i = 0; i < 4; i++) d.polvere(m + fra(-1, 1), x + fra(-1.2, 1.2), 0.4, POLVERE, 1.2, 3.8, { vx: fra(-2, 2), vy: 2 }); d.schegge(36, m, x, 0.3, 9, TERRA, 0.1); d.rumore('frana', 1, x); d.scossa = 1.8; }
      if (u > 0.3) for (let i = 0; i < 7; i++) { const g = i * 0.898 + c, s = caso(q.o.seme, i + c * 9); d.compagnia.metti('sasso', q, m + Math.sin(g) * (0.85 + s * 0.35), x + Math.cos(g) * (0.85 + s * 0.4), -0.12, { yaw: s * 6, roll: s * 3, pitch: g, s: (0.5 + 0.7 * s) * liscio(0.3, 0.8, u), k: i + c * 8, vita: liscio(0.3, 0.75, q.vita) }); }
      d.compagnia.metti('guglia', q, m, x, -5.2 * (1 - su), { yaw: caso(q.o.seme, c) * 6, s: 1.05, sx: 0.85 + 0.4 * caso(q.o.seme, c + 11), sy: 0.72 + 0.34 * caso(q.o.seme, c + 12), sz: 0.9 + 0.3 * caso(q.o.seme, c + 13), k: c, vita: liscio(0.3, 0.75, q.vita) });
    });
  },
  // ---------------- mare
  onda: (q, d) => {
    const { x, verso } = bordo(q), v = liscio(0.16, 0.75, q.vita), da = q.o.m - 3, a = q.o.m + lungaDi(q.o) + 3, H = 6.6;
    if (q.vita < 0.9) for (let i = 0; i < 2; i++) d.bozze.metti('onda', x + verso * (2.6 + i * 5), -0.2, q.o.m + 0.5 + i * 3 - d.s, 7.6, 6 + i, q.vita, caso(q.o.seme, i), 'cola', { specchio: verso < 0 });
    const v0 = Math.max(da, q.s - 6), v1 = Math.min(a, q.s + 80);
    d.parete(false, x + verso * 0.35, verso, v0, v1, H, v, q.o.seme * 0.001);
    if (v > 0.25) for (let i = Math.floor(v0 / 5); i * 5 < Math.min(v1, q.s + 45); i++) { const m = i * 5 + 1, k = liscio(da, da + 7, m) * liscio(a, a - 8, m) * liscio(1, 5, m - d.s); if (k < 0.2) continue; const u = (q.t * 0.62 + caso(i, 2)) % 1; d.sbuffi.mostra('spruzzo', m - d.s, x - verso * 0.75, H * 0.74 * k * v, 1.9, u, { c: VAPORE, alfa: 0.75, gira: verso * 0.5 }); d.sbuffi.mostra('spruzzo', m - d.s + 0.6, x + verso * 0.1, -0.15, 1.9, (u + 0.4) % 1, { c: VAPORE, alfa: 0.9, base: 1 }); d.sbuffi.mostra('fumo', m - d.s + 1, x + verso * 2.6, H * 1.02 * k * v, 3, u, { c: VAPORE, alfa: 0.4 }); }
    if (v > 0.5) for (let i = d.quante(40); i > 0; i--) { const m = Math.max(da + 6, q.s + 4) + Math.random() * 26; if (m < a - 5) d.gocce.nasci('acqua', m, x - verso * 0.6, H * 0.8, -verso * fra(0.4, 3), fra(-1, 2), fra(-2, 1), fra(0.03, 0.09), 1.1, [0.7, 0.9, 0.95], { scia: 0.03 }); }
    if (v > 0.4 && d.una(q, 's')) d.rumore('acqua', 1.2, x);
  },
  tromba: vortice(9.5, 0.95, 1.5, 1.7, [0.5, 0.68, 0.74], 1, 'cola', (d, q) => { for (let i = 0; i < 9; i++) { const g = i * 0.698 + q.t * 2.2, u = (q.t * 0.95 + caso(i, 3)) % 1, r = 0.75 + 0.5 * caso(i, 4); d.sbuffi.mostra('spruzzo', q.m - d.s + Math.sin(g) * r, q.x + Math.cos(g) * r * 1.25, -0.1, 1.05 + 0.9 * caso(i, 5), u, { c: VAPORE, alfa: q.vita * 0.9, base: 1, specchio: i % 2 > 0, gira: Math.cos(g) * -0.35 }); } for (let i = 0; i < 3; i++) { const u = (q.t * 0.6 + i / 3) % 1; d.sbuffi.mostra('fumo', q.m - d.s - 0.3, q.x + Math.sin(i * 2 + q.t) * 0.5, 0.5 + u * 1.1, 1.5 + u * 1.8, 0.15 + u * 0.7, { c: VAPORE, alfa: 0.42 * q.vita * Math.sin(u * 3.14), gira: i * 2 }); } if (Math.random() < d.dt * 30) d.spruzzi(4, q.m, q.x, 0.2, 5); if (d.una(q, 's')) d.rumore('acqua', 0.9, q.x); }),
  geyser: (q, d) => {
    const su = liscio(1.25, 0.75, q.manca);
    ogniCorsia(q.o, (x, c) => {
      const m = q.o.m + 0.9; d.bozza(q, x, 0.6, 3.2, 5.8, 'cola');
      if (q.vita > 0.3 && su <= 0) { if (Math.random() < d.dt * 18) d.nuvole.nasci('spruzzo', m + fra(-0.5, 0.5), x + fra(-0.6, 0.6), -0.1, { c: VAPORE, da: 0.5, a: 1.1, base: 1, vy: 0, dura: 0.5 }); return; }
      if (su <= 0) return;
      if (d.una(q, 'g' + c)) { d.nuvole.nasci('spruzzo', m, x, -0.2, { c: VAPORE, da: 2.4, a: 4.6, base: 1, vy: 0, dura: 1.1 }); d.spruzzi(50, m, x, 0.3, 11, 0.09); d.rumore('acqua', 1, x); d.scossa = 1.2; }
      const H = 7 * su, f = q.t * 1.9;
      // il getto: colonne d'acqua che salgono sfilacciandosi, vapore che si stacca in cima, corona di spruzzi al piede
      for (let i = 0; i < 4; i++) d.sbuffi.mostra('fuoco', m - d.s + i * 0.07, x + (i - 1.5) * 0.17, -0.25, H * [0.98, 0.8, 0.92, 0.64][i], f * 0.95 + i * 0.29, { c: i % 2 ? [0.62, 0.86, 0.95] : [0.98, 1.06, 1.1], alfa: 0.95, base: 1, specchio: i % 2 > 0, lume: 0.6, gira: (i - 1.5) * 0.035 }, [1.5, 1.9, 1.25, 2.3][i]);
      for (let i = 0; i < 5; i++) { const u = (q.t * 0.55 + i / 5) % 1; d.sbuffi.mostra('fumo', m - d.s + 0.5, x + Math.sin(i * 2.4 + q.t * 0.4) * (0.3 + u * 0.9), H * (0.68 + 0.36 * u), 1.1 + u * 2.2, 0.12 + u * 0.75, { c: [1.05, 1.1, 1.14], alfa: 0.55 * Math.sin(u * 3.14), gira: i * 1.7 + u }); }
      for (let i = 0; i < 6; i++) { const g = i * 1.047 + 0.4, u = (q.t * 1.05 + caso(i, 7)) % 1; d.sbuffi.mostra('spruzzo', m - d.s + Math.sin(g) * 0.6 - 0.2, x + Math.cos(g) * 0.8, -0.1, 0.9 + 0.7 * caso(i, 8), u, { c: VAPORE, alfa: 0.9, base: 1, specchio: i % 2 > 0, gira: Math.cos(g) * -0.4 }); }
      for (let i = d.quante(110); i > 0; i--) d.gocce.nasci('acqua', m + fra(-0.2, 0.2), x + fra(-0.25, 0.25), 0.3, fra(-2, 2), 12.6 * fra(0.6, 1) * su, fra(-1.6, 1.6), fra(0.04, 0.11), 1.5, [0.66, 0.88, 0.94], { scia: 0.04 });
    });
  },
  gorgo: (q, d) => {
    const v = liscio(0.16, 0.8, q.vita), l = lungaDi(q.o);
    for (const [xa, xb] of blocchi(q.o)) {
      const w = xb - xa, n = Math.max(1, Math.round(l / (w * 1.35))), L = l / n; d.bozza(q, (xa + xb) / 2, 0.3, 3.4, 2.6, 'cola');
      for (let i = 0; i < n; i++) { const a = q.o.m + i * L, c = a + L / 2; if (c < q.s - 5) continue; d.apri('gorgo', q, xa - 0.3, xb + 0.3, a - 0.3, a + L + 0.3, v, liscio(0, 0.35, q.vita), 5); if (i === 0 && v > 0.35 && d.compagnia.schiere.has('deriva')) { const g = q.t * 1.9 + i * 2, r = 0.62 + 0.1 * Math.sin(q.t * 0.7 + i); d.compagnia.metti('deriva', q, c + Math.sin(g) * r * L * 0.5, (xa + xb) / 2 + Math.cos(g) * r * w * 0.5, -0.12, { yaw: -g, roll: 0.25, s: 0.24, k: i, vita: v, ombra: 0 }); } if (v > 0.2) for (let j = 0; j < 3; j++) { const u = (q.t * 0.9 + j / 3) % 1, g = q.t * 1.6 + j * 2.1 + i; d.sbuffi.mostra('spruzzo', c + Math.sin(g) * L * 0.42 - d.s, (xa + xb) / 2 + Math.cos(g) * w * 0.42, -0.1, 0.85 * v, u, { c: VAPORE, alfa: 0.9, base: 1 }); } if (Math.random() < d.dt * 22) d.spruzzi(2, c, (xa + xb) / 2 + fra(-0.4, 0.4) * w, 0.1, 4); }
    }
    if (v > 0.3 && d.una(q, 's')) d.rumore('acqua', 0.8, q.x);
  },
  // ---------------- ghiaccio
  valanga: nuvolaglia([0.84, 0.93, 1.05], [1.02, 1.08, 1.14], 5.4, 'soffia', (d, q, x, verso, m) => {
    for (let i = d.quante(60); i > 0; i--) { const mm = m + fra(-6, 22); if (mm < q.o.m + lungaDi(q.o) - 3) d.fiocchi(1, mm, x + verso * fra(-0.5, 1), fra(0.2, 4), 4.6, 0.06); }
    for (let i = 0; i < 7; i++) { const mm = m - 6 + ((i * 5.3 + q.o.seme % 7) % 30), s = caso(q.o.seme, i + 60); if (mm < q.o.m + 2 || mm > q.o.m + lungaDi(q.o) - 3) continue; d.compagnia.metti('grandine', q, mm, x + verso * (0.7 + s * 1.2), 0.3 + Math.abs(Math.sin(q.t * 4.4 + i * 2)) * (0.5 + s), { roll: verso * q.t * 5, pitch: q.t * 3 + i, s: 0.7 + s * 0.8, k: i, vita: q.vita }); }
    if (d.una(q, 's')) { d.rumore('frana', 1.2, x); d.segno('brina', q.o.m + 12, x, 9, 30); }
  }),
  grandine: piomba('grandine', 0.95, { alto: 17, fine: 'gela',
    scia: (d, m, x, y) => { d.fiocchi(1.4, m, x, y, 2, 0.05); if (Math.random() < d.dt * 26 * d.k) d.polvere(m + 0.8, x, y + 1.2, NEVE, 0.5, 1.7, { alfa: 0.5, dura: 0.9, vy: 0 }); },
    colpo: (d, q, x) => { const m = q.o.m + 0.9; d.segno('crepe', m, x, 4.4); d.segno('brina', m, x, 5); d.scoppio(m, x, NEVE, 3.4); d.schegge(34, m, x, 0.4, 7.5, [0.72, 0.9, 1], 0.09); d.fiocchi(20, m, x, 0.4, 6, 0.07); d.rumore('gelo', 1, x); } }),
  lastra: (q, d) => {
    const v = liscio(0.2, 0.8, q.vita), l = lungaDi(q.o);
    for (const [xa, xb] of blocchi(q.o)) {
      const w = xb - xa; for (let i = 0; i < Math.round(w / LARGA); i++) d.bozza(q, xa + LARGA * (i + 0.5), 0.1 + i, 2.3, 2, 'gela');
      d.apri('ghiaccio', q, xa + 0.05, xb - 0.05, q.o.m, q.o.m + l, v * 0.98, liscio(0, 0.42, q.vita), 3.2);
      if (v > 0.1) for (let i = 0; i < Math.min(18, l / 1.05); i++) { const s = caso(q.o.seme, i), s2 = caso(q.o.seme, i + 30), m = q.o.m + 0.6 + i * 1.08; if (m > q.o.m + l - 0.6 || m < q.s - 4) continue; d.compagnia.metti('lastrone', q, m, xa + 0.55 + s * (w - 1.1), -0.9 + 0.75 * v + Math.sin(q.t * 1.4 + i) * 0.12, { yaw: s2 * 6, roll: (s - 0.5) * 1.6 * v + Math.sin(q.t + i) * 0.08, pitch: (s2 - 0.5) * 1.4 * v, s: 0.75 + s2 * 0.5, k: i, vita: v, ombra: 0 }); }
      if (v > 0.15 && v < 1) for (let i = d.quante(26); i > 0; i--) { const m = q.o.m + Math.random() * l, x = fra(xa, xb); d.schegge(3, m, x, 0.2, 5.5, [0.72, 0.9, 1], 0.07); d.spruzzi(2, m, x, 0.1, 4); d.polvere(m, x, 0.2, NEVE, 0.5, 1.7, { alfa: 0.6, dura: 0.9 }); }
    }
    d.scossa = Math.max(d.scossa, v > 0.05 && v < 1 ? 0.8 : 0); if (v > 0.2 && d.una(q, 's')) d.rumore('gelo', 1, q.x);
  },
  bufera: vortice(7, 1.1, 1.8, 1.6, [1.0, 1.06, 1.12], 0.8, 'soffia', (d, q) => { for (let i = 0; i < 3; i++) d.sbuffi.mostra('bolle', q.m - d.s + (i - 1) * 0.8, q.x + (i - 1) * 0.7, 0.8 + i * 0.6, 3, q.t / 2 + i * 0.33, { c: [1.02, 1.07, 1.12], alfa: 0.75 * q.vita, lume: 0.2 }); for (let i = d.quante(70); i > 0; i--) { const a = Math.random() * 6.28, r = fra(0.8, 2.6); d.gocce.nasci('neve', q.m + Math.sin(a) * r, q.x + Math.cos(a) * r, fra(0.2, 5), -Math.sin(a) * 9, fra(0, 2), Math.cos(a) * 9, fra(0.03, 0.07), 0.6, NEVE, { g: 0, aria: 0.4, scia: 0.05 }); } if (d.una(q, 's')) d.segno('brina', q.m, q.x, 7); }),
  // ---------------- cielo
  tornado: vortice(11, 1.05, 1.6, 2.2, [0.4, 0.36, 0.32], 0, 'soffia', (d, q) => { for (let i = 0; i < 4; i++) d.sbuffi.mostra('bolle', q.m - d.s + (i - 1.5) * 0.7, q.x + (i - 1.5) * 0.85, 0.7 + (i % 2) * 0.5, 3.2, q.t / 2 + i * 0.27, { c: [0.52, 0.45, 0.38], alfa: 0.85 * q.vita, gira: q.t * 0.5 + i }); for (let i = d.quante(44); i > 0; i--) { const a = Math.random() * 6.28, r = fra(1, 3.4), h = fra(0.2, 6); d.gocce.nasci('scheggia', q.m + Math.sin(a) * r, q.x + Math.cos(a) * r, h, -Math.sin(a) * 11, fra(0, 3), Math.cos(a) * 11, fra(0.03, 0.1), 0.7, Math.random() < 0.4 ? [0.3, 0.34, 0.12] : [0.25, 0.2, 0.16], { g: 0, aria: 0.3, scia: 0.02 }); } d.scossa = Math.max(d.scossa, 0.35 * q.vita); }, ['mucca', 'covone', 'auto', 'tavolo', 'valigia']),
  fulmine: (q, d) => {
    const colpisce = q.manca < 0.72;
    ogniCorsia(q.o, (x, c) => {
      const m = q.o.m + 0.8, sm = q.o.seme * 0.001 + c * 3; d.bozza(q, x, 0.3, 2.8, 6.4, 'accende', 0.1);
      const v = liscio(0.15, 0.5, q.vita); if (v <= 0) return;
      for (let i = 0; i < 2; i++) d.sbuffi.mostra('bolle', m - d.s + i, x + (i - 0.5) * 1.6, 8.2 + i * 0.5 + caso(sm, 3) * 1.1, 4.2 + caso(sm, i) * 1.8, q.t / 4 + i * 0.4 + sm, { c: [0.3, 0.31, 0.37], alfa: 0.95 * v });
      if (!colpisce) { if (q.vita > 0.45) { const f = caso(Math.floor(q.t * 18), c); if (f > 0.35) d.scarica(m, x, 8, m, x + (f - 0.6) * 2, 8 - 5.5 * liscio(1.5, 0.75, q.manca), 0.025, 0.6, sm, 2); if (Math.random() < d.dt * 14) d.gocce.nasci('brace', m + fra(-0.6, 0.6), x + fra(-0.8, 0.8), 0.1, fra(-0.5, 0.5), fra(1, 3), 0, 0.03, 0.4, [0.8, 1.2, 3], { g: -2 }); } return; }
      if (d.una(q, 'g' + c)) { d.lampo(0.55); d.segno('bruciato', m, x, 4.6); d.scoppio(m, x, [0.4, 0.38, 0.4], 2.2); for (let i = 0; i < 30 * d.k; i++) d.gocce.nasci('brace', m, x, 0.2, fra(-6, 6), fra(2, 8), fra(-5, 4), fra(0.03, 0.07), fra(0.4, 0.9), [1.6, 2, 3.6], { scia: 0.05 }); d.rumore('tuono', 1, x); d.scossa = 1.6; }
      d.scarica(m, x + Math.sin(sm) * 1.2, 8.6, m, x, 0, 0.085, 1, sm, 4); d.scarica(m + 0.2, x - 0.4, 8.6, m, x + 0.12, 0, 0.04, 0.8, sm + 5, 1);
      d.luce(m, x, 2.4, 16, [0.55, 0.68, 1], 1.25 + 0.5 * caso(Math.floor(q.t * 20), c));
    });
  },
  vento: (q, d) => {
    const v = liscio(0.16, 0.7, q.vita), l = lungaDi(q.o), dir = caso(q.o.seme, 1) < 0.5 ? -1 : 1;
    for (const [xa, xb] of blocchi(q.o)) {
      const w = xb - xa, cx = (xa + xb) / 2; for (let i = 0; i < Math.round(w / LARGA); i++) d.bozza(q, xa + LARGA * (i + 0.5), 0.2 + i, 2.7, 3.2, 'soffia');
      if (v < 0.05) continue;
      for (let r = 0; r < l / 2.6; r++) { const m = q.o.m + 0.8 + r * 2.6; if (m < q.s - 3 || m > q.o.m + l) continue; for (let i = 0; i < 2; i++) { const u = (q.t * 1.5 + caso(r, i)) % 1; d.sbuffi.mostra('fumo', m - d.s, cx + dir * (u - 0.5) * w * 0.8, 0.45 + i * 0.7, 1.5, q.t / 1.7 + r * 0.3 + i * 0.5, { c: [0.66, 0.58, 0.46], alfa: 0.46 * v * Math.sin(u * Math.PI) }, w * 0.8); }
        // l'aria si vede da quello che trascina: strisce lunghe e tese, ognuna con la sua corsa
        const f = d.fulmini; for (let i = 0; i < 2; i++) { const u = (q.t * (1.1 + 0.6 * caso(r, i + 4)) + caso(r, i + 7)) % 1, y0 = 0.5 + 3.2 * caso(r, i + 9), x0 = cx + dir * (u * 1.5 - 0.75) * (w + 3), lun = 1.6 + 1.8 * caso(r, i + 2), pp: V3[] = [0, 0.25, 0.5, 0.75, 1].map((z) => { via.punto(m + z * 0.4, Math.max(xa - 0.6, Math.min(xb + 0.6, x0 - dir * z * lun)), y0 + Math.sin(z * 4 + q.t * 5 + r) * 0.14, d.P); return [d.P.x, d.P.y, d.P.z]; }); f.linea(pp, (z) => 0.05 * Math.sin(z * Math.PI) + 0.006, [0.93, 0.91, 0.86], { alfa: 0.75 * v * Math.sin(u * Math.PI), trema: 0 }); } }
      for (let i = d.quante(150); i > 0; i--) { const m = Math.max(q.o.m, q.s) + Math.random() * Math.min(l, 24); if (m > q.o.m + l) continue; const foglia = Math.random() < 0.45; d.gocce.nasci(foglia ? 'scheggia' : 'neve', m, dir > 0 ? xa : xb, fra(0.15, 4), dir * fra(13, 22), fra(-0.6, 0.8), fra(-1, 1), foglia ? fra(0.08, 0.17) : 0.022, w / 17, foglia ? [[0.55, 0.3, 0.08], [0.3, 0.36, 0.1], [0.6, 0.42, 0.12]][i % 3] as unknown as Tinta : [0.75, 0.72, 0.66], { g: 0, aria: 0, scia: foglia ? 0.008 : 0.055 }); }
      for (const [n, id] of ['ramo', 'foglie', 'valigia', 'scala', 'foglie', 'ramo'].entries()) if (d.compagnia.schiere.has(id)) { const i = n * 0.61, u = (q.t * (0.75 + 0.1 * (n % 3)) + i) % 1, m = q.o.m + 1.2 + ((n * 0.37) % 1) * (l - 2); if (m > q.s - 3) d.compagnia.metti(id, q, m, cx + dir * (u - 0.5) * w, 0.9 + (n % 3) * 0.9, { roll: q.t * (4 + n), yaw: q.t * 3 + n, s: 0.62 * Math.min(1, 3 * Math.sin(u * Math.PI)), k: n, vita: v, ombra: 0 }); }
    }
    if (v > 0.3 && d.una(q, 's')) d.rumore('vento', 1.2, q.x);
  },
  grandinata: (q, d) => {
    const cade = q.manca < 1.35;
    ogniCorsia(q.o, (x, c) => {
      const m = q.o.m + 0.8, v = liscio(0.15, 0.5, q.vita); d.bozza(q, x, 0.3, 3, 3.6, 'gela', 1.6);
      if (v <= 0) return;
      for (let i = 0; i < 2; i++) d.sbuffi.mostra('bolle', m - d.s + i, x + (i - 0.5) * 1.4, 7.2 + i * 0.4 + caso(c, 3) * 1.1, 3.8 + caso(c, i) * 1.8, q.t / 4 + i * 0.4 + c, { c: [0.5, 0.53, 0.58], alfa: 0.9 * v });
      if (!cade) return;
      for (let i = d.quante(130); i > 0; i--) d.gocce.nasci('scheggia', m + fra(-1, 1), x + fra(-0.95, 0.95), 7, fra(-0.6, 0.6), -17, fra(-0.5, 0.5), fra(0.07, 0.17), 0.85, [0.97, 1.02, 1.06], { scia: 0.0035, g: 12, aria: 0 });
      for (let i = 0; i < 6; i++) { const s = caso(q.o.seme, i + c * 7), u = (q.t * 1.7 + s) % 1, su = Math.sin(u * Math.PI) * (0.4 + s); d.compagnia.metti('grandine', q, m - 0.8 + s * 1.7, x + (caso(q.o.seme, i + 50) - 0.5) * 1.7, 0.16 + su, { yaw: s * 6, roll: q.t * 6 * s, s: 0.34 + 0.24 * s, k: i + c * 8, vita: v }); }
      if (Math.random() < d.dt * 20) { d.schegge(4, m, x, 0.1, 4, [0.85, 0.95, 1], 0.04); d.polvere(m, x + fra(-0.7, 0.7), 0.2, NEVE, 0.4, 1.4, { alfa: 0.6, dura: 0.7 }); }
      if (d.una(q, 'g' + c)) { d.segno('brina', m, x, 4.8); d.rumore('gelo', 0.7, x); }
    });
  },
  // ---------------- spazio
  meteora: piomba('meteora', 1.15, { alto: 20, fine: 'accende',
    scia: (d, m, x, y, u) => { const s = m * 2.3; for (let i = 0; i < 2; i++) d.sbuffi.mostra('fuoco', m - d.s + 0.4 + i * 0.3, x, y - 0.7, 7.5 - i * 1.6, d.t * 2 + s + i * 0.4, { c: [0.3, 0.2, 0.2], arde: 4.4, alfa: 1, base: 1, gira: 0.32 * Math.sign(x || 1) }, 2.9 - i * 0.7); d.braci(2.6, m, x, y, 3, 0.06); if (Math.random() < d.dt * 34 * d.k) d.polvere(m + fra(0.5, 3), x + fra(-0.9, 0.9), y + fra(1.4, 4), [0.34, 0.27, 0.27], fra(0.5, 1.3), fra(1.8, 4.6), { alfa: fra(0.35, 0.7), dura: fra(0.8, 1.9), vy: fra(-0.8, 0.8), vx: fra(-1, 1), gira: fra(0, 6.28) }); d.luce(m, x, y, 15, [1, 0.5, 0.2], 1.1 * u); },
    colpo: (d, q, x) => { const m = q.o.m + 0.9; d.segno('bruciato', m, x, 6.4); d.segno('crepe', m, x, 6); d.nuvole.nasci('fiammata', m, x, 1.1, { arde: 6, c: CENERE, da: 2.6, a: 6, dura: 1.1 }); d.braci(54, m, x, 0.4, 10, 0.11); d.schegge(18, m, x, 0.3, 8, [0.2, 0.17, 0.18], 0.11); d.lampo(0.25); d.rumore('botto', 1.3, x); },
    resta: (d, q, x) => { const m = q.o.m + 0.9; for (let i = 0; i < 3; i++) d.fuoco(m - 0.2 + i * 0.3, x + (i - 1) * 0.65, 0, 2.2 + (i % 2), 1.1, i + x); d.luce(m, x, 1.2, 13, [1, 0.45, 0.14], 1.2); } }),
  solare: (q, d) => {
    const { x, verso } = bordo(q), v = liscio(0.16, 0.75, q.vita), da = q.o.m - 3, a = q.o.m + lungaDi(q.o) + 3, H = 7.4;
    if (q.vita < 0.9) for (let i = 0; i < 2; i++) d.bozze.metti('solare', x + verso * (2.8 + i * 5), -0.2, q.o.m + 0.5 + i * 3 - d.s, 8, 6.6 + i, q.vita, caso(q.o.seme, i), 'accende', { specchio: verso < 0 });
    const v0 = Math.max(da, q.s - 6), v1 = Math.min(a, q.s + 80); d.parete(true, x + verso * 0.35, verso, v0, v1, H, v, 0);
    if (v > 0.2) { for (let i = Math.floor(v0 / 4); i * 4 < Math.min(v1, q.s + 44); i++) { const m = i * 4 + 1, k = liscio(da, da + 7, m) * liscio(a, a - 8, m); if (k < 0.2) continue; d.sbuffi.mostra('fuoco', m - d.s, x + verso * 0.7, -0.4, 4.6 * k, q.t * 1.3 + i * 0.37, { c: [0.8, 0.32, 0.14], arde: 6, alfa: v, base: 1, gira: verso * -0.2 }, 3.4); d.sbuffi.mostra('fiammata', m + 1.5 - d.s, x + verso * 3.6, H * 0.85 * k, 4.6, 0.12 + 0.28 * ((q.t * 0.4 + caso(i, 1)) % 1), { c: [0.95, 0.42, 0.2], arde: 6, alfa: 0.55 * v, lume: 0.2 }); } }
    for (let i = d.quante(80 * v); i > 0; i--) { const m = Math.max(da + 4, q.s + 3) + Math.random() * 28; if (m < a - 4) d.gocce.nasci('brace', m, x + verso * fra(-0.3, 1), fra(0.2, H), -verso * fra(0, 3), fra(-1, 5), fra(-2, 2), fra(0.03, 0.09), 0.9, [3.4, 1.5, 0.4], { g: -1, scia: 0.06 }); }
    const ml = Math.max(q.o.m + 2, q.s + 8); d.luce(ml, x + verso, 2.4, 18, [1, 0.55, 0.18], v * (1.35 + 0.2 * Math.sin(q.t * 17))); d.luce(ml + 16, x + verso, 2.4, 18, [1, 0.55, 0.18], v); d.caldo = Math.max(d.caldo, v); if (v > 0.4 && d.una(q, 's')) d.rumore('fuoco', 1.3, x);
  },
  buco: (q, d) => {
    const v = liscio(0.14, 0.8, q.vita), l = lungaDi(q.o);
    for (const [xa, xb] of blocchi(q.o)) {
      const w = xb - xa, n = Math.max(1, Math.round(l / (w * 1.45))), L = l / n, cx = (xa + xb) / 2; d.bozza(q, cx, 0.4, 3.4, 3.4, 'soffia');
      for (let i = 0; i < n; i++) {
        const a = q.o.m + i * L, c = a + L / 2; if (c < q.s - 5) continue;
        d.apri('nero', q, xa - 0.2, xb + 0.2, a - 0.2, a + L + 0.2, v, liscio(0, 0.35, q.vita), 6);
        if (v > 0.2) { for (let j = d.quante(80); j > 0; j--) { const g = Math.random() * 6.28, r = fra(0.55, 1.15); d.gocce.nasci('brace', c + Math.sin(g) * r * L * 0.5, cx + Math.cos(g) * r * w * 0.55, fra(0.3, 2.6), -Math.sin(g) * 7 - Math.cos(g) * 4, fra(-3.4, -1), Math.cos(g) * 7 - Math.sin(g) * 4, fra(0.02, 0.055), 0.7, Math.random() < 0.6 ? [3, 1.7, 0.9] : [1.4, 1.6, 3.4], { g: 0, aria: 0, scia: 0.09 }); } d.luce(c, cx, 0.8, 9, [1, 0.7, 0.45], v * 0.8); }
        for (let j = 0; j < 3; j++) { const u = (q.t * 0.4 + j / 3) % 1, g = q.t * (1.2 + u * 3) + j * 2.1, r = 1.15 - u; d.compagnia.metti('sasso', q, c + Math.sin(g) * r * L * 0.5, cx + Math.cos(g) * r * w * 0.5, 1.6 * (1 - u) - 0.2, { roll: q.t * 3, pitch: q.t * 2, s: 0.5 * (1 - u * 0.8), k: i * 3 + j, vita: v, ombra: 0 }); }
      }
    }
    d.scossa = Math.max(d.scossa, 0.3 * v * liscio(20, 2, q.o.m - q.s)); if (v > 0.3 && d.una(q, 's')) d.rumore('vento', 1, q.x);
  },
  detriti: (q, d) => { rotolano('satellite', 1.6, 'sasso', [0.7, 0.7, 0.75], CENERE, true)(q, d); if (q.vita > 0.5 && Math.random() < d.dt * 26 * d.k) d.gocce.nasci('brace', q.o.m + 1.2, q.x + fra(-0.8, 0.8), fra(0.6, 2.2), fra(-3, 3), fra(-2, 3), fra(-3, 3), 0.035, 0.6, [2, 2.4, 3.4], { g: 0, scia: 0.04 }); },
};
/** le cose vere che servono alle calamità */
export const COSE_CAL: Partial<Record<TipoId, readonly string[]>> = {
  crepa: ['sasso'], voragine: ['sasso'], frana: ['masso', 'sasso'], colonna: ['guglia', 'sasso'], lapilli: ['lapillo'], valanga: ['grandine'], grandine: ['grandine'], lastra: ['lastrone'], grandinata: ['grandine'], meteora: ['meteora'], buco: ['sasso'], detriti: ['satellite', 'sasso'], tornado: ['mucca', 'covone', 'auto', 'tavolo'], vento: ['ramo', 'foglie', 'valigia', 'scala'], gorgo: ['deriva'],
};

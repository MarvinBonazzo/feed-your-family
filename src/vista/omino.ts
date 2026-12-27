/**
 * L'omino a pennarello. Ogni fotogramma si prendono i giunti nello spazio e si disegnano sul piano dello schermo: linee spesse, forme piatte, contorno chiaro.
 * Da qualunque parte lo si guardi resta un disegno, ma mani e piedi stanno davvero dove sono.
 */
import * as THREE from 'three/webgpu';
import * as TSL from 'three/tsl';
const { texture, uv, attribute } = TSL as any;
import { G, MISURE, NG } from './moto/pose';
import { ZONE, type Zona, type Aspetto, type Forme } from './vestiti/atlante';

const MAX = 12000;
type V = [number, number, number];
const LINEA = 0.058, ORLO = 0.026, ALONE = 0.034;
const colore = new THREE.Color();
const rgb = (c: string): V => { colore.set(c); return [colore.r, colore.g, colore.b]; };
const NERO = rgb('#141217'), BIANCO = rgb('#ffffff'), MATITA = rgb('#a9a5b6');
/** quanti istanti ricorda la scia dei piedi */
const ORME = 9;
const nota = new Map<string, V>(), tinta = (c: string): V => { let v = nota.get(c); if (!v) nota.set(c, (v = rgb(c))); return v; };

/** come girare il taglio di una stoffa: direzione sullo schermo e quanto conta, 0..1 */
type Assi = (u: number) => readonly [number, number, number];
/** una catenella che dondola: codini, sciarpe, mantelli */
class Catena {
  p: Float32Array;
  private q: Float32Array;
  private viva = false;
  constructor(readonly n: number, readonly lunga: number, private peso = 9, private aria = 2.2) { this.p = new Float32Array(n * 3); this.q = new Float32Array(n * 3); }
  trasla(d: number): void { for (let i = 0; i < this.n; i++) { this.p[i * 3 + 2] += d; this.q[i * 3 + 2] += d; } }
  /** una palla che la catenella non attraversa: x, y, z, raggio */
  palla: readonly [number, number, number, number] | null = null;
  passo(x: number, y: number, z: number, dt: number, tx = 0, ty = -0.2, tz = 1): void {
    const { p, q, n } = this, l = this.lunga / (n - 1);
    if (!this.viva || Math.hypot(p[0] - x, p[1] - y, p[2] - z) > 3) { for (let i = 0; i < n; i++) { p[i * 3] = q[i * 3] = x + tx * l * i; p[i * 3 + 1] = q[i * 3 + 1] = y + ty * l * i; p[i * 3 + 2] = q[i * 3 + 2] = z + tz * l * i; } this.viva = true; }
    const h = Math.min(dt, 1 / 30), a = Math.exp(-h * this.aria);
    for (let i = 1; i < n; i++) for (let j = 0; j < 3; j++) { const k = i * 3 + j, o = p[k]; p[k] += (p[k] - q[k]) * a + (j === 1 ? -this.peso * h * h : 0); q[k] = o; }
    p[0] = x; p[1] = y; p[2] = z;
    for (let g = 0; g < 3; g++) for (let i = 1; i < n; i++) {
      const a3 = (i - 1) * 3, b = i * 3, dx = p[b] - p[a3], dy = p[b + 1] - p[a3 + 1], dz = p[b + 2] - p[a3 + 2], k = l / (Math.hypot(dx, dy, dz) || 1);
      p[b] = p[a3] + dx * k; p[b + 1] = p[a3 + 1] + dy * k; p[b + 2] = p[a3 + 2] + dz * k;
      if (this.palla) { const [ox, oy, oz, r] = this.palla, ex = p[b] - ox, ey = p[b + 1] - oy, ez = p[b + 2] - oz, m = Math.hypot(ex, ey, ez) || 1; if (m < r) { p[b] = ox + (ex / m) * r; p[b + 1] = oy + (ey / m) * r; p[b + 2] = oz + (ez / m) * r; } }
    }
  }
}

/** `labbra`: il punto del mondo che si sta baciando; la bocca va lì, sul bordo della testa, invece che in mezzo alla faccia */
export interface Faccia { occhi: 'aperti' | 'chiusi' | 'spalancati' | 'dolci'; bocca: number; ciglia: number; labbra?: readonly [number, number, number] }
export const FACCIA: Faccia = { occhi: 'aperti', bocca: 0, ciglia: 0 };

export class Omino {
  readonly mesh: THREE.Mesh;
  readonly codino = new Catena(6, 0.5);
  readonly sciarpa = new Catena(7, 0.75, 7, 1.6);
  readonly mantello = new Catena(6, 0.95, 8, 2.4);
  faccia: Faccia = { ...FACCIA };
  /** scarabocchio che censura: 0 niente, 1 tutto */
  censura = 0;
  /** quanto si vede: lampeggia dopo un colpo */
  visibile = true;
  private pos = new Float32Array(MAX * 3);
  private uv = new Float32Array(MAX * 2);
  private col = new Float32Array(MAX * 3);
  private idx = new Uint16Array(MAX * 3);
  private nv = 0;
  private ni = 0;
  private geo = new THREE.BufferGeometry();
  private vista = new THREE.Matrix4();
  private v = new Float32Array(NG * 3);
  private quadro = 0;
  /** l'obiettivo è addosso: servono più punti */
  private vicina = false;
  /** le braccia davanti di chi abbraccia stanno sopra a quelle dell'altro: metri in più verso l'obiettivo */
  davanti = 0;
  /** 0..1: scia di pennarello dietro ai piedi */
  scia = 0;
  /** grandezza del cuore che si disegna dove due bocche si toccano; lo disegna uno solo dei due */
  cuore = 0;
  private tempo = 0;

  constructor(public aspetto: Aspetto) {
    const { geo } = this;
    for (const [n, a, k] of [['position', this.pos, 3], ['uv', this.uv, 2], ['color', this.col, 3]] as const) { const b = new THREE.BufferAttribute(a, k); b.setUsage(THREE.DynamicDrawUsage); geo.setAttribute(n, b); }
    const i = new THREE.BufferAttribute(this.idx, 1); i.setUsage(THREE.DynamicDrawUsage); geo.setIndex(i);
    geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e6);
    const mat = new THREE.MeshBasicNodeMaterial({ side: THREE.DoubleSide, toneMapped: false, fog: false });
    // la stoffa si cambia al volo: un nodo solo, senza rifare il programma della scheda video
    this.stoffe = texture(aspetto.texture, uv());
    mat.colorNode = (this.stoffe as any).mul(attribute('color', 'vec3'));
    this.mesh = new THREE.Mesh(geo, mat);
    this.mesh.frustumCulled = false;
    this.mesh.matrixAutoUpdate = false;
  }
  private stoffe: { value: THREE.Texture };
  cambia(a: Aspetto): void { this.aspetto = a; this.stoffe.value = a.texture; }
  /** le coordinate del mondo sono state spostate di `d` metri */
  trasla(d: number): void { for (let i = 2; i < this.orme.length; i += 3) this.orme[i] += d; this.codino.trasla(d); this.sciarpa.trasla(d); this.mantello.trasla(d); }
  libera(): void { this.geo.dispose(); (this.mesh.material as THREE.Material).dispose(); }

  // ---------------------------------------------------------------- mattoni, in coordinate della camera (z negativa davanti)

  private vert(x: number, y: number, z: number, u: number, w: number, c: V): number {
    const i = this.nv++;
    if (i >= MAX) { this.nv = MAX; return MAX - 1; }
    this.pos[i * 3] = x; this.pos[i * 3 + 1] = y; this.pos[i * 3 + 2] = z;
    this.uv[i * 2] = u; this.uv[i * 2 + 1] = w;
    this.col[i * 3] = c[0]; this.col[i * 3 + 1] = c[1]; this.col[i * 3 + 2] = c[2];
    return i;
  }
  private tri(a: number, b: number, c: number): void { if (this.ni + 3 > this.idx.length) return; this.idx[this.ni++] = a; this.idx[this.ni++] = b; this.idx[this.ni++] = c; }
  /** la mano trema, otto disegni al secondo */
  private trema(i: number, k: number): number { const n = Math.sin(i * 12.9898 + this.quadro * 78.233 + k * 37.719) * 43758.5453; return (n - Math.floor(n) - 0.5) * 2; }

  /** allontana un punto dalla camera di `d` metri (negativo: lo avvicina) senza spostarlo sullo schermo */
  private static verso(p: V, d: number): V { const k = 1 - d / p[2]; return [p[0] * k, p[1] * k, p[2] * k]; }

  /** il contorno chiaro sta tutto dietro alla figura: la stacca dallo sfondo, ma non taglia mai un braccio dalla giacca */
  private fondo = -9;
  private dietro(p: V): V { return p[2] > this.fondo ? Omino.verso(p, p[2] - this.fondo) : p; }

  /** punti morbidi lungo una spezzata: gli arti si curvano, non si spezzano */
  private morbida(pp: V[], per = 4): V[] {
    const out: V[] = [], n = pp.length, T = 0.36;
    for (let i = 0; i + 1 < n; i++) {
      const a = pp[Math.max(0, i - 1)], b = pp[i], c = pp[i + 1], d = pp[Math.min(n - 1, i + 2)];
      for (let j = 0; j < per; j++) {
        const u = j / per, u2 = u * u, u3 = u2 * u, h1 = 2 * u3 - 3 * u2 + 1, h2 = u3 - 2 * u2 + u, h3 = -2 * u3 + 3 * u2, h4 = u3 - u2;
        out.push([0, 1, 2].map((k) => h1 * b[k] + h2 * T * (c[k] - a[k]) + h3 * c[k] + h4 * T * (d[k] - b[k])) as V);
      }
    }
    out.push(pp[n - 1]);
    return out;
  }
  /** i due bordi di una striscia larga `w(u)` attorno ai punti */
  private bordi(pp: V[], w: (u: number) => number, seme: number, trema = 0.004, assi?: Assi): [V[], V[]] {
    const s: V[] = [], d: V[] = [], n = pp.length;
    for (let i = 0; i < n; i++) {
      const a = pp[Math.max(0, i - 1)], b = pp[Math.min(n - 1, i + 1)], p = pp[i];
      let tx = b[0] / b[2] - a[0] / a[2], ty = b[1] / b[2] - a[1] / a[2];
      const l = Math.hypot(tx, ty);
      if (l < 1e-5) { tx = 0; ty = -1; } else { tx /= -l; ty /= -l; }
      if (assi) { const [ax, ay, k] = assi(i / (n - 1)), v = ax * -ty + ay * tx < 0 ? -1 : 1; let cx = -ty + (ax * v + ty) * k, cy = tx + (ay * v - tx) * k; const m = Math.hypot(cx, cy) || 1; cx /= m; cy /= m; ty = -cx; tx = cy; }
      const r = w(i / (n - 1)) / 2, e = this.trema(i, seme) * trema, f = this.trema(i + 50, seme) * trema;
      s.push([p[0] - ty * (r + e), p[1] + tx * (r + e), p[2]]);
      d.push([p[0] + ty * (r + f), p[1] - tx * (r + f), p[2]]);
    }
    return [s, d];
  }
  private striscia(s: V[], d: V[], c: V, z: Zona | null, colonne = 1): void {
    const n = s.length, B = ZONE.bianco, base = this.nv;
    for (let i = 0; i < n; i++) for (let j = 0; j <= colonne; j++) {
      const k = j / colonne, a = s[i], b = d[i];
      this.vert(a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k, z ? z.u0 + (z.u1 - z.u0) * k : B.u0, z ? z.v0 + ((z.v1 - z.v0) * i) / (n - 1) : B.v0, c);
    }
    const q = colonne + 1;
    for (let i = 0; i + 1 < n; i++) for (let j = 0; j < colonne; j++) { const a = base + i * q + j; this.tri(a, a + q, a + 1); this.tri(a + 1, a + q, a + q + 1); }
  }
  private disco(p: V, r: number, c: V, ry = r, n = 14, seme = 0, trema = 0): void {
    n = Math.max(n, Math.min(56, Math.round((r / Math.max(0.5, -p[2])) * 620)));
    const B = ZONE.bianco, o = this.vert(p[0], p[1], p[2], B.u0, B.v0, c), f1 = this.quadro * 2.1 + seme, f2 = this.quadro * 3.7 + seme * 1.7;
    // il bordo ondeggia piano, come un tondo fatto a mano: niente spigoli
    for (let i = 0; i <= n; i++) { const a = (i / n) * Math.PI * 2, e = trema ? 1 + trema * (Math.sin(a * 2 + f1) * 0.7 + Math.sin(a * 3 + f2) * 0.55 + Math.sin(a * 5 + f1 * 1.3) * 0.25) : 1; this.vert(p[0] + Math.cos(a) * r * e, p[1] + Math.sin(a) * ry * e, p[2], B.u0, B.v0, c); if (i) this.tri(o, o + i, o + i + 1); }
  }
  /** una linea di pennarello con le punte tonde e l'alone chiaro attorno */
  private linea(pp: V[], w: number, c: V, seme: number, alone = true, sottile = 1): void {
    const lw = (u: number): number => w * (1 + (sottile - 1) * u);
    if (alone) {
      const q = pp.map((p) => this.dietro(p)), k = q.map((p, i) => p[2] / pp[i][2]), a = (u: number): number => k[Math.round(u * (k.length - 1))], [s, d] = this.bordi(q, (u) => (lw(u) + ALONE * 2) * a(u), seme, 0);
      this.striscia(s, d, BIANCO, null);
      this.disco(q[0], (w / 2 + ALONE) * k[0], BIANCO, undefined, 10); this.disco(q[q.length - 1], ((w * sottile) / 2 + ALONE) * k[k.length - 1], BIANCO, undefined, 10);
    }
    const [s, d] = this.bordi(pp, lw, seme);
    this.striscia(s, d, c, null);
    this.disco(pp[0], w / 2, c, undefined, 9); this.disco(pp[pp.length - 1], (w * sottile) / 2, c, undefined, 9);
  }
  /** un pezzo di stoffa attorno a una linea: colore dall'atlante, bordi neri */
  private stoffa(pp: V[], w: (u: number) => number, z: Zona, seme: number, o: { orloSu?: boolean; orloGiu?: boolean; bias?: number; colonne?: number; assi?: Assi; bordo?: Forme['bordo']; tinta?: string; salsicce?: number } = {}): void {
    if (o.bordo) { const [p2, w2] = this.gonfia(pp, w, o.bordo, o.salsicce ?? 6, seme); pp = p2; w = w2; }
    const q = pp.map((p) => Omino.verso(p, -(o.bias ?? 0.02))), [s, d] = this.bordi(q, w, seme, 0.006, o.assi);
    const dietro = (v: V[], k: number): V[] => v.map((p) => Omino.verso(p, k)), al = q.map((p) => this.dietro(p)), kk = al.map((p, i) => p[2] / q[i][2]), [hs, hd] = this.bordi(al, (u) => (w(u) + (ORLO + ALONE) * 2) * kk[Math.round(u * (kk.length - 1))], seme, 0, o.assi);
    this.striscia(hs, hd, BIANCO, null);
    this.striscia(s, d, BIANCO, z, o.colonne ?? 1);
    const avanti = -0.006;
    for (const [v, k] of [[s, 1], [d, 2]] as const) { const [a, b] = this.bordi(dietro(v, avanti), () => ORLO, seme + k * 7, 0.003); this.striscia(a, b, NERO, null); }
    const orlo = (a: V, b: V, k: number): void => { const m: V = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], pp2 = dietro([a, m, b], avanti), [x, y] = this.bordi(pp2, () => ORLO, seme + k, 0.004); this.striscia(x, y, NERO, null); this.disco(pp2[0], ORLO / 2, NERO, undefined, 7); this.disco(pp2[2], ORLO / 2, NERO, undefined, 7); };
    if (o.orloSu !== false) orlo(s[0], d[0], 3);
    if (o.bordo === 'pelo' && o.tinta) this.balza(s[s.length - 1], d[d.length - 1], Math.max(4, Math.round(Math.hypot(s[s.length - 1][0] - d[d.length - 1][0], s[s.length - 1][1] - d[d.length - 1][1]) / 0.05)), o.tinta, 1.2);
    else if (o.orloGiu !== false) orlo(s[s.length - 1], d[d.length - 1], 4);
  }
  /** la sagoma dice di che stoffa è: salsicciotti di piuma, oppure ciuffi di pelo */
  private gonfia(pp: V[], w: (u: number) => number, tipo: 'pelo' | 'gonfio', quante: number, seme: number): [V[], (u: number) => number] {
    const n = tipo === 'gonfio' ? quante * 6 : 26, out: V[] = [], m = pp.length - 1;
    for (let i = 0; i <= n; i++) { const x = (i / n) * m, k = Math.min(m - 1, Math.floor(x)), f = x - k, a = pp[k], b = pp[k + 1]; out.push([a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f]); }
    if (tipo === 'gonfio') return [out, (u) => w(u) * (0.9 + 0.17 * Math.sqrt(Math.abs(Math.sin(u * quante * Math.PI))))];
    return [out, (u) => { const i = Math.round(u * n); return w(u) + (i % 2 ? 0.034 : -0.012) * (0.75 + 0.25 * Math.sin(i * 2.7 + seme)); }];
  }
  /** una fila di ricci lungo un orlo: tulle, pelo, volant */
  private balza(a: V, b: V, n: number, c: string, k = 1): void {
    const r = (Math.hypot(a[0] - b[0], a[1] - b[1]) / n) * 0.62 * k, p = (i: number): V => { const u = (i + 0.5) / n; return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u]; }, col = tinta(c);
    for (let i = 0; i < n; i++) { const q = p(i); this.disco(this.dietro(q), r + ORLO + ALONE, BIANCO, undefined, 12); this.disco(Omino.verso(q, -0.004), r + ORLO * 0.9, NERO, undefined, 14); }
    for (let i = 0; i < n; i++) this.disco(Omino.verso(p(i), -0.0075), r, col, undefined, 14);
  }

  private orme = new Float32Array(2 * ORME * 3);
  private tOrme = 0;
  private frusta: [number, number] = [0, 0];
  /** dove sono passati i talloni negli ultimi istanti: due colpi di pennarello che si assottigliano */
  private strie(g: Float32Array, dt: number, pv: (x: number, y: number, z: number) => V): void {
    const { orme } = this, salta = Math.hypot(orme[0] - g[G.cavigliaS * 3], orme[2] - g[G.cavigliaS * 3 + 2]) > 3;
    this.tOrme += dt;
    const nuovo = this.tOrme > 1 / 62 || salta;
    if (nuovo) this.tOrme = 0;
    for (const l of [0, 1]) {
      const b = l * ORME * 3, c = (G.cavigliaS + l) * 3;
      if (nuovo) for (let i = ORME - 1; i > 0; i--) for (let j = 0; j < 3; j++) orme[b + i * 3 + j] = salta ? g[c + j] : orme[b + (i - 1) * 3 + j];
      for (let j = 0; j < 3; j++) orme[b + j] = g[c + j];
      if (this.scia < 0.05) continue;
      const pp: V[] = [], P = (i: number, j: number): number => orme[b + i * 3 + j];
      // corta: un colpo di pennarello, non un laccio
      for (let i = 0, resta = 0.62; i < ORME && resta > 0; i++) { let k = 1; if (i) { const l2 = Math.hypot(P(i, 0) - P(i - 1, 0), P(i, 1) - P(i - 1, 1), P(i, 2) - P(i - 1, 2)); k = Math.min(1, resta / (l2 || 1)); resta -= l2; } const q = Math.max(0, i - 1), c3 = [0, 1, 2].map((j) => P(q, j) + (P(i, j) - P(q, j)) * k); pp.push(Omino.verso(pv(c3[0], c3[1] - 0.02, c3[2]), 0.4)); }
      if (pp.length < 3) continue;
      const [s, d] = this.bordi(this.morbida(pp, 2), (u) => 0.06 * this.scia * Math.sin(Math.min(1, u * 5 + 0.2) * Math.PI / 2) * (1 - u) ** 1.1, 141 + l, 0.002);
      this.striscia(s, d, MATITA, null);
    }
  }
  private ritardo: [number, number] = [0, 0];
  /** visto da davanti, uno stinco piegato all'indietro sparirebbe insieme alla scarpa: resta sempre un po' di gamba sotto al ginocchio */
  private allunga(gin: V, cav: V, pun: V, davanti: boolean): boolean {
    if (!davanti || cav[2] > gin[2] - 0.05) return false;
    const min = MISURE.stinco * 0.6, dx = cav[0] - gin[0], dy = cav[1] - gin[1];
    if (dy < 0 && Math.hypot(dx, dy) >= min) return false;
    const giu = -Math.sqrt(Math.max(0.01, min * min - Math.min(dx * dx, min * min * 0.6))), k = Math.min(1, (gin[2] - 0.05 - cav[2]) / 0.1), su = (giu - dy) * k;
    if (su >= 0) return false;
    cav[1] += su; pun[1] += su; return true;
  }
  // ---------------------------------------------------------------- il disegno

  /** Ricostruisce tutta la figura per come si vede da `cam`. */
  disegna(g: Float32Array, guarda: Float32Array, petto: Float32Array, cam: THREE.Camera, dt: number): void {
    this.tempo += dt;
    this.quadro = Math.floor(this.tempo * 8) % 3;
    this.nv = this.ni = 0;
    this.mesh.visible = this.visibile;
    this.mesh.matrix.copy(cam.matrixWorld);
    this.mesh.matrixWorld.copy(cam.matrixWorld);
    const M = this.vista.copy(cam.matrixWorldInverse).elements, { v } = this, a = this.aspetto;
    const pv = (x: number, y: number, z: number): V => [M[0] * x + M[4] * y + M[8] * z + M[12], M[1] * x + M[5] * y + M[9] * z + M[13], M[2] * x + M[6] * y + M[10] * z + M[14]];
    const dv = (d: ArrayLike<number>): V => [M[0] * d[0] + M[4] * d[1] + M[8] * d[2], M[1] * d[0] + M[5] * d[1] + M[9] * d[2], M[2] * d[0] + M[6] * d[1] + M[10] * d[2]];
    for (let i = 0; i < NG; i++) { const p = pv(g[i * 3], g[i * 3 + 1], g[i * 3 + 2]); v[i * 3] = p[0]; v[i * 3 + 1] = p[1]; v[i * 3 + 2] = p[2]; }
    this.fondo = 0; for (let i = 0; i < NG; i++) this.fondo = Math.min(this.fondo, v[i * 3 + 2]); this.fondo -= 0.16;
    const J = (k: keyof typeof G): V => [v[G[k] * 3], v[G[k] * 3 + 1], v[G[k] * 3 + 2]];
    const mix = (p: V, q: V, k: number): V => [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k, p[2] + (q[2] - p[2]) * k];

    const bac = J('bacino'), vita = J('vita'), collo = J('collo'), testa = J('testa'), c0 = testa, sS = J('spallaS'), sD = J('spallaD');
    const pe = dv(petto), davanti = pe[2] > 0.08, asse: V = [sD[0] - sS[0], sD[1] - sS[1], sD[2] - sS[2]], la = Math.hypot(...asse) || 1, faccia = Math.min(1, Math.hypot(asse[0], asse[1]) / la);
    /** quanto è largo il busto visto da qui: di fianco si assottiglia */
    const largo = (fronte: number, lato: number): number => Math.sqrt((fronte * faccia) ** 2 + (lato * Math.sqrt(1 - faccia * faccia)) ** 2);

    // di fianco la gamba più vicina sporge verso chi guarda: gonna e giacca devono restarle davanti
    const sporge = (fin: number): number => { let m = 0; for (const l of ['S', 'D'] as const) { const h = J(`anca${l}`), k = J(`ginocchio${l}`); m = Math.max(m, h[2] - bac[2], (h[2] + (k[2] - h[2]) * fin) - bac[2]); } return Math.min(0.2, m); };
    this.vicina = c0[2] > -3.4;
    this.strie(g, dt, pv);
    // ---- gambe
    const f = a.forme;
    for (const l of ['S', 'D'] as const) {
      const anca = J(`anca${l}`), gin = J(`ginocchio${l}`), cav = J(`caviglia${l}`), pun = J(`punta${l}`), seme = l === 'S' ? 11 : 23, corta = this.allunga(gin, cav, pun, davanti), gamba = this.morbida([mix(bac, anca, 0.7), gin, cav], 5);
      void corta;
      this.linea(gamba, LINEA, NERO, seme);
      if (f.gamba) {
        const n = Math.max(3, Math.round((gamba.length - 1) * f.gamba.lunga) + 1), st = gamba.slice(0, n), G0 = f.gamba;
        this.stoffa(st, (u) => G0.su + (G0.giu - G0.su) * u, l === 'S' ? ZONE.gambaS : ZONE.gambaD, seme + 1, { orloSu: false, bias: 0.022 });
      }
      const piede: V[] = [mix(cav, [cav[0] * 2 - pun[0], cav[1] * 2 - pun[1], cav[2] * 2 - pun[2]], 0.28), mix(cav, pun, 0.45), mix(cav, pun, 1.02)];
      // visto di punta un piede piatto sparisce: si disegna il tallone, mai più corto di così
      const lp = Math.hypot(piede[2][0] - piede[0][0], piede[2][1] - piede[0][1]), corto = Math.min(1, Math.max(0, 1 - lp / 0.17) * 1.8), incontro = pun[2] > cav[2];
      if (corto > 0) for (let i = 0; i < 3; i++) { piede[i][0] += (cav[0] - piede[i][0]) * corto; piede[i][1] += (cav[1] + (incontro ? 0.03 - i * 0.05 : i * 0.065 - 0.075) - piede[i][1]) * corto; if (incontro) piede[i][0] += (pun[0] - cav[0]) * corto * i * 0.4; }
      // e mai una scheggia: lunga almeno così, e dritta
      if (corto > 0) { const dx = piede[2][0] - piede[0][0], dy = piede[2][1] - piede[0][1], l2 = Math.hypot(dx, dy), min = 0.125; if (l2 < min) { const ux = l2 > 0.02 ? dx / l2 : 0, uy = l2 > 0.02 ? dy / l2 : incontro ? -1 : 1, m = mix(piede[0], piede[2], 0.5); for (const [i, k] of [[0, -0.5], [2, 0.5]] as const) { piede[i][0] = m[0] + ux * min * k; piede[i][1] = m[1] + uy * min * k; } } piede[1] = mix(piede[1], mix(piede[0], piede[2], 0.5), corto); }
      // la scarpa sta sempre davanti all'orlo dei pantaloni, anche quando la punta guarda dall'altra parte
      for (const p of piede) if (p[2] < cav[2] - 0.01) { const k = (cav[2] - 0.01) / p[2]; p[0] *= k; p[1] *= k; p[2] *= k; }
      if (f.scarpa) {
        const s = f.scarpa;
        if (s.alta > 0.02) this.stoffa([mix(cav, gin, s.alta / MISURE.stinco), mix(cav, gin, 0.02)], () => s.largo * 1.02, ZONE.scarpaSu, seme + 3, { orloGiu: false, bias: 0.03 });
        if (s.suola > 0.01) {
          // di punta o di tallone la suola è solo una striscia in basso
          const q = piede[0][1] < piede[2][1] ? piede[0] : piede[2], y = q[1] - s.suola * 0.3, x = q[0], d = s.largo * 0.46;
          this.linea(corto > 0.3 ? [[x - d, y, cav[2]], [x, y, cav[2]], [x + d, y, cav[2]]] : piede.map((p) => [p[0], p[1] - s.suola, p[2]] as V), corto > 0.3 ? 0.014 + s.suola * 0.6 : s.largo * 0.92, tinta(s.colSuola), seme + 5, true);
        }
        const M = s.modello, T = tinta(s.tinta ?? '#ffd23f'), su = (k: number, y: number): V => { const p = corto > 0.3 ? mix(piede[0], piede[2], Math.max(0, Math.min(1, incontro ? k : 1 - k))) : mix(cav, pun, k); return [p[0], p[1] + y, p[2]]; }, pal = (p: V, r: number, c: V): void => { this.disco(Omino.verso(p, -0.042), r + 0.012, NERO, undefined, 14); this.disco(Omino.verso(p, -0.046), r, c, undefined, 12); };
        if (M === 'ciabatta') { this.linea([cav, mix(cav, pun, 1)], LINEA * 0.95, NERO, seme + 2); this.linea([su(0.15, 0.045), su(0.5, 0.035), su(0.95, -0.005)].map((p) => Omino.verso(p, -0.03)), 0.022, T, seme + 6, true); continue; }
        if (M === 'rotelle') { if (corto > 0.3) for (const d of [-0.035, 0.035]) { const p = su(incontro ? 1 : 0, -0.035); pal([p[0] + d, p[1], p[2]], 0.026, T); } else for (const k of [-0.05, 0.85]) pal(su(k, -0.075), 0.034, T); }
        if (M === 'zeppa') [['#2f9a5f', 0.052], ['#ffd23f', 0.025]].forEach(([c, y], i) => this.linea((corto > 0.3 ? [-1, 0, 1].map((d) => { const p = su(incontro ? 1 : 0, 0.01); return [p[0] + d * s.largo * 0.42, p[1], p[2]] as V; }) : piede).map((p) => Omino.verso([p[0], p[1] - (y as number), p[2]], -0.01 - i * 0.004)), 0.03, tinta(c as string), seme + 7 + i, true));
        if (M === 'coniglio') for (const d of [-0.028, 0.028]) this.linea([su(0.7, 0.03), [su(0.6, 0.13)[0] + d, su(0.6, 0.13)[1], su(0.6, 0.13)[2]] as V].map((p) => Omino.verso(p, -0.036)), 0.03, d < 0 ? BIANCO : T, seme + 8, true);
        if (M === 'unicorno') this.linea([su(0.75, 0.03), su(1.05, 0.15)].map((p) => Omino.verso(p, -0.036)), 0.035, T, seme + 8, true, 0.15);
        if (M === 'clown') pal(su(1.12, corto > 0.3 ? 0.03 : 0.01), corto > 0.3 ? 0.055 : 0.07, T);
        if (M === 'cowboy') pal(su(-0.32, 0.03), 0.016, T);
        this.stoffa(this.morbida(piede, 6), (u) => s.largo * (0.3 + 1.0 * Math.sin((0.09 + 0.83 * u) * Math.PI) ** 0.6 + 0.12 * u), ZONE.scarpa, seme + 4, { bias: 0.034 });
      } else this.linea([cav, mix(cav, pun, 1)], LINEA * 0.95, NERO, seme + 2);
    }
    // l'orlo di giacca e gonna arriva sempre un attimo dopo il corpo
    const bx = g[G.bacino * 3], by = g[G.bacino * 3 + 1], kr = 1 - Math.exp(-dt * 11), R0 = this.ritardo;
    if (Math.hypot(bx - R0[0], by - R0[1]) > 1) { R0[0] = bx; R0[1] = by; }
    R0[0] += (bx - R0[0]) * kr; R0[1] += (by - R0[1]) * kr;
    const lim = (x: number, m: number): number => Math.max(-m, Math.min(m, x)), svola = dv([lim((R0[0] - bx) * 1.5, 0.13), lim((R0[1] - by) * 1.9, 0.09), 0]), resta = (p: V, k: number): V => [p[0] + svola[0] * k, p[1] + svola[1] * k, p[2]];
    this.frusta = [svola[0] * 1.6, svola[1] * 1.5];
    // spalle e fianchi girano in versi opposti: il busto non è mai una tavola
    const aS = J('ancaS'), aD = J('ancaD'), dirS: V = [sD[0] - sS[0], sD[1] - sS[1], 0], dirF: V = [aD[0] - aS[0], aD[1] - aS[1], 0], nS = Math.hypot(dirS[0], dirS[1]) || 1, nF = Math.hypot(dirF[0], dirF[1]) || 1, conta = faccia * faccia * 0.9;
    const assi: Assi = (u) => { const k = u * u * (3 - 2 * u); return [(dirS[0] / nS) * (1 - k) + (dirF[0] / nF) * k, ((dirS[1] / nS) * (1 - k) + (dirF[1] / nF) * k) * 1.5, conta]; };
    // ---- busto: la schiena c'è sempre, i vestiti le stanno attorno
    const schiena = this.morbida([bac, vita, collo], 4);
    this.linea([...schiena, mix(collo, testa, 0.35)], LINEA, NERO, 31);
    const giu = ((): V => { const k = [J('ginocchioS'), J('ginocchioD')], m = mix(k[0], k[1], 0.5), d: V = [m[0] - bac[0], m[1] - bac[1], m[2] - bac[2]], q = Math.hypot(...d) || 1; const s: V = [bac[0] - vita[0], bac[1] - vita[1], bac[2] - vita[2]], sl = Math.hypot(...s) || 1; const e: V = [0, 1, 2].map((i) => (d[i] / q) * 0.6 + (s[i] / sl) * 0.4) as V, el = Math.hypot(...e) || 1; return e.map((x) => x / el) as V; })();
    const sotto = (k: number): V => [bac[0] + giu[0] * k, bac[1] + giu[1] * k, bac[2] + giu[2] * k];
    // i mutandoni hanno le gambe, e le gambe seguono le cosce
    const corti = !!f.bacino && !f.gamba && f.bacino.giu > 0.12, Zb = davanti ? ZONE.bacinoA : ZONE.bacinoD;
    if (corti) for (const [l, k] of [['S', davanti ? 1 : 0], ['D', davanti ? 0 : 1]] as const) { const h = mix(bac, J(`anca${l}`), 0.8), q = J(`ginocchio${l}`), um = (Zb.u0 + Zb.u1) / 2; this.stoffa([mix(h, q, -0.02), mix(h, q, 0.2), mix(h, q, 0.4)], (u) => 0.165 + 0.03 * u, { u0: k ? um : Zb.u0, u1: k ? Zb.u1 : um, v0: Zb.v0 + (Zb.v1 - Zb.v0) * 0.45, v1: Zb.v1 }, 45 + k, { bias: 0.028, orloSu: false }); }
    if (f.bacino) this.stoffa([mix(bac, vita, f.bacino.su), bac, sotto(corti ? 0.05 : f.bacino.giu)], (u) => largo(f.bacino!.largo * (1 - 0.1 * u), f.bacino!.largo * 0.72), davanti ? ZONE.bacinoA : ZONE.bacinoD, 41, { bias: 0.03 });
    if (f.gonna && !(f.busto && f.busto.lunga > f.gonna.lunga)) {
      const s = f.gonna, k1 = J('ginocchioS'), k2 = J('ginocchioD'), apre = Math.min(0.5, Math.hypot(k1[0] - k2[0], k1[1] - k2[1]) * 0.75);
      this.stoffa([mix(bac, vita, 0.55), bac, resta(sotto(s.lunga * 0.5), 0.5), resta(sotto(s.lunga), 1)], (u) => largo(0.27, 0.22) + (s.svasa + apre * (s.lunga > 0.3 ? 0.9 : 0.4)) * u ** 1.3, davanti ? ZONE.gonnaA : ZONE.gonnaD, 43, { bias: 0.075 + sporge(Math.min(1, s.lunga / MISURE.coscia)), colonne: 3 });
      if (s.balze) {
        // tulle: una nuvola a tre piani, larga e corta
        const asse2: V = [giu[1], -giu[0], 0], m = Math.hypot(asse2[0], asse2[1]) || 1, B0 = 0.1 + sporge(Math.min(1, s.lunga / MISURE.coscia));
        s.balze.forEach((c, i) => { const u = 1 - i * 0.3, q = resta(sotto(s.lunga * u), u), l = (largo(0.27, 0.24) + s.svasa * u ** 1.1 + apre * 0.3) / 2, z = Omino.verso(q, -(B0 + i * 0.012)); this.balza([z[0] - (asse2[0] / m) * l, z[1] - (asse2[1] / m) * l, z[2]], [z[0] + (asse2[0] / m) * l, z[1] + (asse2[1] / m) * l, z[2]], 9 - i, c, 1.08); });
      }
    }
    if (f.busto) {
      const b = f.busto, alto = mix(collo, testa, 0.02), fino: V[] = b.lunga <= 0 ? [resta(mix(bac, vita, Math.min(0.9, -b.lunga / MISURE.vita)), 0.7)] : [resta(bac, 0.4), resta(sotto(b.lunga), 1)];
      const pp = [alto, mix(collo, vita, 0.22), mix(collo, vita, 0.62), vita, ...fino], n = pp.length - 1;
      const larghezza = (u: number): number => { const i = u * n; return i < 1 ? largo(b.spalle * (0.52 + 0.48 * Math.sqrt(i)), b.fianco * (0.7 + 0.3 * i)) : largo(b.spalle + (b.orlo - b.spalle) * ((i - 1) / (n - 1)) - b.vita * Math.sin(Math.min(1, (i - 1) / (n - 1)) * Math.PI), b.fianco + (b.orlo - b.spalle) * 0.6 * ((i - 1) / (n - 1))); };
      this.stoffa(pp, larghezza, davanti ? ZONE.bustoA : ZONE.bustoD, 47, { bias: (davanti ? 0.045 : 0.12) + (f.gonna ? sporge(Math.min(1, f.gonna.lunga / MISURE.coscia)) : b.lunga > 0 ? sporge(0) : 0) + (f.gonna && b.lunga > f.gonna.lunga * 0.95 ? 0.05 : 0), colonne: 4, assi, bordo: f.bordo, tinta: f.tintaBordo, salsicce: 6 });
      if (b.collo) this.linea([mix(alto, sS, 0.34), mix(collo, testa, 0.16), mix(alto, sD, 0.34)].map((p) => Omino.verso(p, -0.07)), 0.05, tinta(b.collo), 49, true);
    }
    if (a.schiena) this.indosso(a.schiena, collo, vita, bac, testa, sS, sD, pe, davanti, largo, pv, dt);
    // ---- braccia: davanti o dietro al busto a seconda di dove sono davvero
    for (const l of ['S', 'D'] as const) {
      const sp = J(`spalla${l}`), go = J(`gomito${l}`), po = J(`polso${l}`), ma = J(`mano${l}`), seme = l === 'S' ? 61 : 73, z = (go[2] + po[2]) / 2 - (collo[2] + vita[2]) / 2, k = Math.max(-1, Math.min(1, z / 0.12)) * 0.11;
      const spinto = (p: V): V => Omino.verso(p, -(k + (k > 0 ? this.davanti : 0))), braccio = this.morbida([mix(collo, sp, 0.55), sp, go, po, ma].map(spinto), 4);
      this.linea(braccio, LINEA * 0.94, NERO, seme);
      this.disco(Omino.verso(braccio[braccio.length - 1], -0.004), 0.043, NERO, undefined, 10);
      if (f.manica) { const m = f.manica, tot = braccio.length - 1, n = Math.max(3, Math.round((tot - 3) * m.lunga) + 1); this.stoffa(braccio.slice(2, 2 + n), (u) => m.su + (m.giu - m.su) * u, l === 'S' ? ZONE.manicaS : ZONE.manicaD, seme + 1, { bias: 0.018, orloSu: false, bordo: f.bordo, tinta: f.tintaBordo, salsicce: 5 }); }
    }
    if (this.corda) { const q = mix(J('cavigliaS'), J('cavigliaD'), 0.5), su = pv(...this.corda), m = mix(q, su, 0.5); m[0] += Math.sin(this.tempo * 1.3) * 0.03; this.linea(this.morbida([q, m, su], 5).map((p) => Omino.verso(p, 0.03)), 0.028, tinta('#8d8896'), 131, true); this.disco(Omino.verso(q, -0.05), 0.05, tinta('#8d8896'), 0.035, 10); }
    if (this.ombrello > 0.01) this.apri(J('manoS'), this.ombrello);
    this.capo(testa, collo, dv(guarda), pv, dt, g);
    if (this.censura > 0) this.scarabocchio(bac, sotto(0.12));

    const at = this.geo.attributes;
    for (const n of ['position', 'uv', 'color'] as const) { const b = at[n] as THREE.BufferAttribute; b.clearUpdateRanges(); b.addUpdateRange(0, this.nv * b.itemSize); b.needsUpdate = true; }
    const ix = this.geo.index!; ix.clearUpdateRanges(); ix.addUpdateRange(0, this.ni); ix.needsUpdate = true;
    this.geo.setDrawRange(0, this.ni);
  }

  /** La testa: un tondo bianco dal bordo nero. Faccia, capelli e cappello girano davvero attorno, ma restano piatti. */
  private capo(c: V, collo: V, gu: V, pv: (x: number, y: number, z: number) => V, dt: number, g: Float32Array): void {
    const R = MISURE.testa, a = this.aspetto, su0: V = [c[0] - collo[0], c[1] - collo[1], c[2] - collo[2]], ls = Math.hypot(...su0) || 1, su = su0.map((x) => x / ls) as V;
    const pr = gu[0] * su[0] + gu[1] * su[1] + gu[2] * su[2]; let av: V = [gu[0] - su[0] * pr, gu[1] - su[1] * pr, gu[2] - su[2] * pr]; const lv = Math.hypot(...av) || 1; av = av.map((x) => x / lv) as V;
    const de: V = [av[1] * su[2] - av[2] * su[1], av[2] * su[0] - av[0] * su[2], av[0] * su[1] - av[1] * su[0]];
    /** un punto della testa: destra, alto, avanti, in raggi */
    const T = (x: number, y: number, z: number): V => [0, 1, 2].map((k) => c[k] + (de[k] * x + su[k] * y + av[k] * z) * R) as V;
    const vicino = (p: V, d: number): V => Omino.verso(p, -d);
    const cd = this.dietro(c); this.disco(cd, (R + 0.028 + ALONE) * (cd[2] / c[2]), BIANCO, undefined, 24);
    this.disco(vicino(c, -0.05), R + 0.026, NERO, undefined, 26, 91, 0.018);
    this.disco(vicino(c, -0.03), R - 0.02, BIANCO, undefined, 24, 92, 0.016);
    // da dietro si vede solo la nuca: niente spicchio bianco, che sembrava una bocca
    if (av[2] < -0.25 && a.capelli) { this.disco(vicino(c, -0.024), R - 0.006, tinta('#2a2024'), undefined, 24, 93, 0.016); }
    // dallo schermo al mondo: per ciò che pende e deve sentire la gravità
    const W = this.mesh.matrix.elements, mondo = (x: number, y: number, z: number): V => { const p = T(x, y, z); return [W[0] * p[0] + W[4] * p[1] + W[8] * p[2] + W[12], W[1] * p[0] + W[5] * p[1] + W[9] * p[2] + W[13], W[2] * p[0] + W[6] * p[1] + W[10] * p[2] + W[14]]; };
    // ---- faccia, solo se la si vede
    const segno = (pp: V[], w: number, col: V = NERO): void => { const [s, d] = this.bordi(pp, () => w, 95, 0.002); this.striscia(s, d, col, null); this.disco(pp[0], w / 2, col, undefined, 7); this.disco(pp[pp.length - 1], w / 2, col, undefined, 7); };
    const F = (x: number, y: number): V => vicino(T(x, y, Math.sqrt(Math.max(0, 1 - x * x - y * y))), 0.02), vede = (x: number): boolean => av[2] * Math.sqrt(1 - x * x) + de[2] * x > 0.12;
    const comuni: Omit<Attrezzi, 'catena'> = {
      tornio: this.tornio(T, R), T, F, vede, copre: !!a.copre, cerchio: (r, w, col, k = 0) => { const p = vicino(c, 0.03 + k); for (const [x, y, q] of [[w + 0.028, 0, NERO], [w, 0.006, tinta(col)]] as const) { const pp: V[] = []; for (let i = 0; i <= 30; i++) { const u = (i / 30) * Math.PI * 2; pp.push(vicino([p[0] + Math.cos(u) * r * R, p[1] + Math.sin(u) * r * R, p[2]], y)); } const [s, d] = this.bordi(pp, () => x, 98, 0.002); this.striscia(s, d, q, null); } }, g, pv, mondo, dt, dietro: av[2] < 0,
      // le punte dei capelli arrivano un attimo dopo la testa
      ciuffo: (pp, w, col, sott = 0.35, alone = true) => this.linea(this.morbida(pp.map((p) => { const k = Math.max(0, Math.hypot(p[0] - c[0], p[1] - c[1]) / R - 1.02); return vicino([p[0] + this.frusta[0] * k, p[1] + this.frusta[1] * k, p[2]], 0.012); }), 4), w, tinta(col), 97, alone, sott),
      segno: (pp, w, col) => segno(pp.map((p) => vicino(p, 0.012)), w, tinta(col)),
      toppa: (p, r, col, ry) => { this.disco(vicino(p, 0.01), r + 0.012, NERO, (ry ?? r) + 0.012, 14); this.disco(vicino(p, 0.016), r, tinta(col), ry ?? r, 14); },
    };
    const fc = this.faccia, donna = a.sesso === 'f';
    for (const l of [-1, 1]) {
      if (!vede(l * 0.34)) continue;
      const y = 0.08;
      if (fc.occhi === 'chiusi' || fc.occhi === 'dolci') { const su = fc.occhi === 'dolci' ? 0.14 : -0.13, pp: V[] = []; for (let i = 0; i <= 8; i++) { const u = i / 8; pp.push(F(l * (0.17 + 0.34 * u), y + su * Math.sin(u * Math.PI))); } segno(pp, 0.02); if (fc.occhi === 'chiusi') for (const u of donna ? [0.55, 0.78, 1] : [1]) { const x = l * (0.17 + 0.34 * u), q = y + su * Math.sin(u * Math.PI); segno([F(x, q), F(x + l * 0.07, q - 0.09)], 0.013); } }
      else { const r = fc.occhi === 'spalancati' ? 0.036 : 0.025; this.disco(F(l * 0.33, y), r, NERO, r * 1.35, 12); this.disco(vicino(F(l * 0.33 + 0.05, y + 0.08), 0.004), r * 0.34, BIANCO, undefined, 7); }
      // a occhi chiusi niente ciglia: di profilo sembrano sopracciglia arrabbiate
      if (donna && fc.occhi !== 'chiusi') { segno([F(l * 0.44, y + 0.1), F(l * 0.58, y + 0.24)], 0.012); segno([F(l * 0.47, y + 0.02), F(l * 0.64, y + 0.1)], 0.012); }
      segno([F(l * 0.2, 0.36 + fc.ciglia * 0.1), F(l * 0.48, 0.38 - fc.ciglia * 0.12)], donna ? 0.014 : 0.022);
    }
    // il nasino spunta solo di profilo: dice subito da che parte guarda
    if (!fc.labbra && av[2] > -0.35 && av[2] < 0.5 && !a.visiera) { const n = T(0, -0.14, 1.05); n[0] *= c[2] / n[2]; n[1] *= c[2] / n[2]; n[2] = c[2]; this.disco(vicino(n, -0.052), 0.04, NERO, undefined, 14); this.disco(vicino(n, -0.028), 0.021, BIANCO, undefined, 12); }
    if (fc.occhi === 'chiusi') for (const l of [-1, 1]) { const k = av[2] * 0.83 + de[2] * l * 0.52; if (k > 0.45) this.disco(vicino(F(l * 0.52, -0.24), 0.001), 0.036 * Math.min(1, k * 1.3), tinta('#ffb1bf'), 0.026, 12); }
    if (fc.labbra) {
      const m = pv(...(fc.labbra as V)), dx = m[0] - c[0], dy = m[1] - c[1], q = Math.hypot(dx, dy) || 1, ux = dx / q, uy = dy / q, L = (r: number, n: number, z: number): V => vicino([c[0] + ux * r - uy * n, c[1] + uy * r + ux * n, c[2]], z);
      // un bacio da disegno: dove le bocche si toccano nasce un cuore, che si schiaccia e si rigonfia, con lo schiocco attorno
      if (this.cuore > 0.01) {
        const k = this.cuore * (1 + 0.1 * Math.sin(this.tempo * 6.5)), r = R + 0.013, giro = (n: number, s: number): V[] => { const o: V[] = []; for (let i = 0; i <= n; i++) { const t = (i / n) * Math.PI * 2, x = 0.82 * Math.sin(t) ** 3, y = (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) / 16; o.push([x * s, y * s, 0]); } return o; };
        const pieno = (s: number, z: number, cc: V): void => { const B = ZONE.bianco, m = L(r, 0, z), o = this.vert(m[0], m[1] - 0.004, m[2], B.u0, B.v0, cc); giro(40, s).forEach((p, i) => { this.vert(m[0] + p[0], m[1] + p[1] + 0.006, m[2], B.u0, B.v0, cc); if (i) this.tri(o, o + i, o + i + 1); }); };
        pieno(0.094 * k, 0.07, BIANCO); pieno(0.08 * k, 0.074, NERO); pieno(0.06 * k, 0.078, tinta('#f0304a'));
        const lu = L(r, 0, 0.082); this.disco([lu[0] - 0.024 * k, lu[1] + 0.026 * k, lu[2]], 0.009 * k, BIANCO, undefined, 10);
        // tre trattini sopra e tre sotto
        for (const s of [-1, 1]) for (const a of [-0.62, 0.62]) { const q = s * Math.PI / 2 + a, m = L(r, 0, 0.076), d0 = (0.13 + 0.012 * Math.sin(this.tempo * 9 + a * 5)) * k, d1 = d0 + (a ? 0.045 : 0.062) * k; segno([[m[0] + Math.cos(q) * d0, m[1] + Math.sin(q) * d0, m[2]], [m[0] + Math.cos(q) * d1, m[1] + Math.sin(q) * d1, m[2]]], 0.016); }
      }
    } else if (vede(0)) {
      if (fc.bocca > 0.05) this.disco(F(0, -0.4), 0.026 + fc.bocca * 0.012, NERO, 0.012 + fc.bocca * 0.035, 12);
      else segno([F(-0.17, -0.38), F(0, -0.41), F(0.17, -0.38)], 0.017);
    } else { const l = de[2] > 0 ? 1 : -1; if (vede(l * 0.3)) { if (fc.bocca > 0.05) this.disco(F(l * 0.24, -0.42), 0.02, NERO, 0.012 + fc.bocca * 0.03, 12); else segno([F(l * 0.14, -0.42), F(l * 0.36, -0.38)], 0.017); } }
    a.viso?.({ ...comuni, catena: this.sciarpa });
    // ---- capelli e cappello: solidi veri, tinta piatta e bordo nero
    a.capelli?.({ ...comuni, catena: this.codino });
    a.cappello?.({ ...comuni, ciuffo: (pp, w, col, sott = 1, alone = true) => this.linea(this.morbida(pp.map((p) => vicino(p, 0.03)), 4), w, tinta(col), 99, alone, sott), catena: this.sciarpa });
  }
  /**
   * Solido di rotazione sulla testa: profilo [raggio, altezza, colore] dal basso in alto. `giro` limita l'arco (capelli solo dietro), `inclina` lo butta indietro.
   * Il bordo nero è lo stesso solido un po' più grosso, visto da dentro.
   */
  private tornio(T: (x: number, y: number, z: number) => V, R: number) {
    return (prof: readonly (readonly [number, number, string])[], o: { arco?: number; inclina?: number; schiaccia?: number; bordo?: number; ovale?: number; avanti?: number } = {}): void => {
      const N0 = this.vicina ? 34 : 18, arco = o.arco ?? 1, inc = o.inclina ?? 0, ci = Math.cos(inc), si = Math.sin(inc), ov = o.ovale ?? 1, B = ZONE.bianco;
      const punto = (r: number, h: number, i: number, gr: number): V => { const an = Math.PI / 2 + (i / N0 - 0.5) * Math.PI * 2 * arco, x = Math.cos(an) * r, z = -Math.sin(an) * r * ov + (o.avanti ?? 0), y = h; void gr; return T(x, y * ci - z * si, y * si + z * ci); };
      const passa = (gr: number, nero: boolean): void => {
        for (let j = 0; j + 1 < prof.length; j++) {
          const [r1, h1, c1] = prof[j], [r2, h2] = prof[j + 1], col = nero ? NERO : tinta(c1), g1 = gr / R, giu = j === 0 ? -g1 : 0, su = j === prof.length - 2 ? g1 : 0;
          for (let i = 0; i < N0; i++) {
            const e = nero ? 1 + 0.012 * Math.sin((i / N0) * 11 + j * 2 + this.quadro * 2.1) : 1, a = punto(r1 * e + g1, h1 + giu, i, gr), e2 = nero ? 1 + 0.012 * Math.sin(((i + 1) / N0) * 11 + j * 2 + this.quadro * 2.1) : 1, b = punto(r1 * e2 + g1, h1 + giu, i + 1, gr), c = punto(r2 * e + g1 * (r2 > 0.02 ? 1 : 0), h2 + su, i, gr), d = punto(r2 * e2 + g1 * (r2 > 0.02 ? 1 : 0), h2 + su, i + 1, gr);
            // quale lato si vede, sullo schermo
            const ar = (b[0] / b[2] - a[0] / a[2]) * (c[1] / c[2] - a[1] / a[2]) - (b[1] / b[2] - a[1] / a[2]) * (c[0] / c[2] - a[0] / a[2]);
            if (nero && ar < 0) continue;
            const q = nero ? [a, b, c, d].map((p) => Omino.verso(p, 0.02)) : [a, b, c, d], n = q.map((p) => this.vert(p[0], p[1], p[2], B.u0, B.v0, col));
            this.tri(n[0], n[1], n[2]); this.tri(n[1], n[3], n[2]);
          }
        }
      };
      passa(o.bordo ?? 0.024, true);
      passa(0, false);
    };
  }
  /** zaini, mantelli, ali e chitarre: stanno sulla schiena, quindi da dietro coprono il busto e da davanti spuntano */
  private indosso(che: NonNullable<Aspetto['schiena']>, collo: V, vita: V, bac: V, testa: V, sS: V, sD: V, pe: V, davanti: boolean, largo: (a: number, b: number) => number, pv: (x: number, y: number, z: number) => V, dt: number): void {
    const m = (p: V, q: V, k: number): V => [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k, p[2] + (q[2] - p[2]) * k], dietro = (p: V, d: number): V => [p[0] - pe[0] * d, p[1] - pe[1] * d, p[2] - pe[2] * d], bias = davanti ? -0.12 : 0.1;
    if (che === 'zaino') {
      this.stoffa([m(collo, vita, 0.02), m(collo, vita, 0.3), m(vita, bac, 0.1), m(vita, bac, 0.75)].map((p) => dietro(p, 0.13)), () => largo(0.31, 0.2), ZONE.extra, 111, { bias, colonne: 2 });
      if (davanti) for (const s of [sS, sD]) this.linea([m(collo, s, 0.62), m(m(collo, s, 0.7), vita, 0.55)].map((p) => Omino.verso(p, -0.09)), 0.035, NERO, 113, false);
    } else if (che === 'chitarra') {
      const a = dietro(m(bac, sS, 0.1), 0.15), b = dietro(m(collo, sD, 1.2), 0.15), c: V = [b[0] + (b[0] - a[0]) * 0.55, b[1] + (b[1] - a[1]) * 0.55, b[2]];
      this.linea([b, c].map((p) => Omino.verso(p, -bias)), 0.05, tinta('#6b4226'), 115, true);
      this.stoffa([a, m(a, b, 0.35), m(a, b, 0.62), b], (u) => 0.27 + 0.09 * Math.cos(u * 9.4) - u * 0.07, ZONE.extra, 116, { bias, colonne: 2 });
    } else if (che === 'ali') {
      for (const [s, k] of [[sS, 1], [sD, 2]] as const) { const r = m(collo, vita, 0.35), d: V = [s[0] - collo[0], s[1] - collo[1], s[2] - collo[2]], su: V = [testa[0] - vita[0], testa[1] - vita[1], testa[2] - vita[2]], q = (x: number, y: number): V => dietro([r[0] + d[0] * x + su[0] * y, r[1] + d[1] * x + su[1] * y, r[2] + d[2] * x + su[2] * y], 0.12); this.stoffa([q(0.2, 0), q(1.7, 0.42), q(3.0, 0.2), q(3.5, -0.42)], (u) => 0.16 + 0.24 * Math.sin(Math.min(1, u * 0.9 + 0.1) * Math.PI), ZONE.extra, 117 + k, { bias, colonne: 2 }); }
    } else {
      const W = this.mesh.matrix.elements, c = dietro(collo, 0.07), x = W[0] * c[0] + W[4] * c[1] + W[8] * c[2] + W[12], y = W[1] * c[0] + W[5] * c[1] + W[9] * c[2] + W[13], z = W[2] * c[0] + W[6] * c[1] + W[10] * c[2] + W[14], q = this.mantello, b = dietro(bac, 0), bx = W[0] * b[0] + W[4] * b[1] + W[8] * b[2] + W[12], by = W[1] * b[0] + W[5] * b[1] + W[9] * b[2] + W[13], bz = W[2] * b[0] + W[6] * b[1] + W[10] * b[2] + W[14];
      q.palla = null; void bx; void by; void bz;
      q.passo(x, y, z, dt, 0, -0.8, 0.6);
      // non attraversa la schiena e non scappa di lato: resta un mantello, non una sciarpa
      const ox = W[0] * pe[0] + W[4] * pe[1] + W[8] * pe[2], oz = W[2] * pe[0] + W[6] * pe[1] + W[10] * pe[2], on = Math.hypot(ox, oz) || 1;
      for (let i = 1; i < q.n; i++) { const j = i * 3, rx = q.p[j] - x, rz = q.p[j + 2] - z, f = (rx * ox + rz * oz) / on, l = (rx * oz - rz * ox) / on, f2 = Math.min(f, -0.03 - i * 0.012), l2 = Math.max(-0.05 * i, Math.min(0.05 * i, l)); q.p[j] = x + (ox * f2 + oz * l2) / on; q.p[j + 2] = z + (oz * f2 - ox * l2) / on; }
      const pp: V[] = [c]; for (let i = 1; i < q.n; i++) pp.push(pv(q.p[i * 3], q.p[i * 3 + 1], q.p[i * 3 + 2]));
      this.stoffa(pp, (u) => largo(0.3, 0.14) + 0.26 * u, ZONE.mantello, 121, { bias: davanti ? -0.16 : 0.12, colonne: 3 });
      this.linea([m(sS, collo, 0.35), m(collo, testa, 0.1), m(sD, collo, 0.35)].map((p) => Omino.verso(p, -0.1)), 0.045, tinta('#b81f36'), 122, true);
    }
  }
  /** se c'è, l'omino pende da lì: un punto del mondo */
  corda: V | null = null;
  /** 0 chiuso, 1 aperto: contro i lapilli */
  ombrello = 0;
  /** di quanto la cupola è spostata rispetto alla mano */
  sporge = 0.1;
  private apri(m: V, k: number): void {
    const N0 = 24, h = 0.5, r = 0.2 + 0.78 * k, cx = m[0] + this.sporge * k, cy = m[1] + h, z = m[2], su: V[] = [], giu: V[] = [];
    this.linea([[m[0], m[1] - 0.12, z], [cx, cy, z]].map((p) => Omino.verso(p as V, 0.05)), 0.036, NERO, 133, true);
    for (let i = 0; i <= N0; i++) { const x = (i / N0) * 2 - 1; su.push(Omino.verso([cx + x * r, cy + 0.36 * k * Math.sqrt(Math.max(0, 1 - x * x)), z], 0.04)); giu.push(Omino.verso([cx + x * r, cy - 0.055 * Math.abs(Math.sin((i / N0) * Math.PI * 4)) + 0.02, z], 0.04)); }
    const giro = [...su, ...[...giu].reverse(), su[0]];
    this.linea(giro.map((p) => Omino.verso(p, 0.02)), 0.05 + ALONE * 2, BIANCO, 134, false);
    this.striscia(su, giu, tinta('#f0415f'), null);
    // uno spicchio sì e uno no
    for (const q of [1, 3]) { const a0 = (q * N0) / 4, b0 = a0 + N0 / 4; if (b0 <= N0) this.striscia(su.slice(a0, b0 + 1).map((p) => Omino.verso(p, -0.004)), giu.slice(a0, b0 + 1).map((p) => Omino.verso(p, -0.004)), tinta('#ffd23f'), null); }
    this.linea(giro.map((p) => Omino.verso(p, -0.008)), 0.028, NERO, 135, false);
    this.disco(Omino.verso([cx, cy + 0.36 * k + 0.03, z], -0.01), 0.03, NERO, undefined, 10);
  }
  private scarabocchio(a: V, b: V): void {
    const n = Math.max(2, Math.round(26 * this.censura)), pp: V[] = [];
    for (let i = 0; i < n; i++) { const u = i / 26, x = (i % 2 ? 1 : -1) * (0.15 + 0.05 * this.trema(i, 5)), m = Omino.verso([a[0] + (b[0] - a[0]) * u * 1.3, a[1] + 0.09 + (b[1] - a[1] - 0.12) * u * 1.15, a[2]], -0.2); pp.push([m[0] + x, m[1] + 0.02 * this.trema(i, 6), m[2]]); }
    const [s, d] = this.bordi(pp, () => 0.034, 101, 0.004);
    this.striscia(s, d, NERO, null);
  }
}
export type Attrezzi = {
  tornio: (prof: readonly (readonly [number, number, string])[], o?: { arco?: number; inclina?: number; schiaccia?: number; bordo?: number; ovale?: number; avanti?: number }) => void;
  T: (x: number, y: number, z: number) => V;
  /** un punto della faccia, e se si vede da qui */
  F: (x: number, y: number) => V;
  vede: (x: number) => boolean;
  /** linea piatta appoggiata sulla faccia */
  segno: (pp: V[], w: number, c: string) => void;
  /** tondo pieno col bordo nero */
  toppa: (p: V, r: number, c: string, ry?: number) => void;
  ciuffo: (pp: V[], w: number, c: string, sottile?: number, alone?: boolean) => void;
  /** porta un cappello che chiude: niente ciuffi in cima */
  copre: boolean;
  /** anello attorno alla testa, sempre rivolto a chi guarda: raggio in teste, spessore in metri */
  cerchio: (r: number, w: number, c: string, avanti?: number) => void;
  g: Float32Array;
  pv: (x: number, y: number, z: number) => V;
  /** un punto della testa, nel mondo */
  mondo: (x: number, y: number, z: number) => V;
  catena: Catena;
  dt: number;
  dietro: boolean;
};

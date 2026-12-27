/** Le pose dell'omino: per ogni osso solo il verso, da cui si ricostruiscono i giunti. Destra = +x, alto = +y, avanti = -z. */
import riprese from './riprese.json';

export const OSSO = {
  ancaS: 0, ancaD: 1, vita: 2, torace: 3, collo: 4, spallaS: 5, spallaD: 6, omeroS: 7, omeroD: 8, avamS: 9, avamD: 10, manoS: 11, manoD: 12,
  cosciaS: 13, cosciaD: 14, stincoS: 15, stincoD: 16, piedeS: 17, piedeD: 18, guarda: 19, petto: 20,
} as const;
export type OssoId = keyof typeof OSSO;
export const N = 21;
/** I giunti ricostruiti, tre numeri l'uno. */
export const G = {
  bacino: 0, ancaS: 1, ancaD: 2, vita: 3, collo: 4, testa: 5, spallaS: 6, spallaD: 7, gomitoS: 8, gomitoD: 9, polsoS: 10, polsoD: 11, manoS: 12, manoD: 13,
  ginocchioS: 14, ginocchioD: 15, cavigliaS: 16, cavigliaD: 17, puntaS: 18, puntaD: 19,
} as const;
export const NG = 20;
export const MISURE = { anca: 0.085, vita: 0.22, torace: 0.25, collo: 0.29, spalla: 0.15, omero: 0.27, avam: 0.25, mano: 0.06, coscia: 0.42, stinco: 0.42, piede: 0.15, testa: 0.185 };
export const GAMBA = MISURE.coscia + MISURE.stinco;
const LUNGO = [MISURE.anca, MISURE.anca, MISURE.vita, MISURE.torace, MISURE.collo, MISURE.spalla, MISURE.spalla, MISURE.omero, MISURE.omero, MISURE.avam, MISURE.avam, MISURE.mano, MISURE.mano, MISURE.coscia, MISURE.coscia, MISURE.stinco, MISURE.stinco, MISURE.piede, MISURE.piede];
const DA = [0, 0, 0, 3, 4, 4, 4, 6, 7, 8, 9, 10, 11, 1, 2, 14, 15, 16, 17], A = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19];

export class Posa {
  d = new Float32Array(N * 3);
  /** altezza del bacino da terra, in metri */
  h = 0.9;
  copia(p: Posa): this { this.d.set(p.d); this.h = p.h; return this; }
  clona(): Posa { return new Posa().copia(this); }
  /** va verso `p` di una parte `k` */
  verso(p: Posa, k: number): this {
    for (let i = 0; i < this.d.length; i++) this.d[i] += (p.d[i] - this.d[i]) * k;
    this.h += (p.h - this.h) * k;
    return this.norma();
  }
  /** come sopra, ma solo per alcune ossa */
  versoOssa(p: Posa, ossa: readonly OssoId[], k: number): this {
    for (const o of ossa) for (let j = 0; j < 3; j++) { const i = OSSO[o] * 3 + j; this.d[i] += (p.d[i] - this.d[i]) * k; }
    return this.norma();
  }
  norma(): this {
    const { d } = this;
    for (let i = 0; i < d.length; i += 3) { const l = Math.hypot(d[i], d[i + 1], d[i + 2]) || 1; d[i] /= l; d[i + 1] /= l; d[i + 2] /= l; }
    return this;
  }
  metti(o: OssoId, x: number, y: number, z: number): this {
    const i = OSSO[o] * 3, l = Math.hypot(x, y, z) || 1;
    this.d[i] = x / l; this.d[i + 1] = y / l; this.d[i + 2] = z / l;
    return this;
  }
  /** gira tutto il corpo: beccheggio (in avanti), rollio (verso destra), imbardata (verso destra) */
  gira(becco: number, rollio = 0, imba = 0): this {
    const { d } = this, cb = Math.cos(becco), sb = Math.sin(becco), cr = Math.cos(rollio), sr = Math.sin(rollio), ci = Math.cos(imba), si = Math.sin(imba);
    for (let i = 0; i < d.length; i += 3) {
      let x = d[i], y = d[i + 1], z = d[i + 2], t: number;
      t = y * cb + z * sb; z = -y * sb + z * cb; y = t;
      t = x * cr + y * sr; y = -x * sr + y * cr; x = t;
      t = x * ci - z * si; z = x * si + z * ci; x = t;
      d[i] = x; d[i + 1] = y; d[i + 2] = z;
    }
    return this;
  }
  /** scambia destra e sinistra */
  specchia(): this {
    const { d } = this;
    for (let i = 0; i < N; i++) d[i * 3] *= -1;
    for (const [a, b] of [[0, 1], [5, 6], [7, 8], [9, 10], [11, 12], [13, 14], [15, 16], [17, 18]]) for (let j = 0; j < 3; j++) { const t = d[a * 3 + j]; d[a * 3 + j] = d[b * 3 + j]; d[b * 3 + j] = t; }
    return this;
  }
  /** i giunti rispetto al bacino */
  giunti(out: Float32Array): Float32Array {
    out[0] = out[1] = out[2] = 0;
    for (let i = 0; i < LUNGO.length; i++) { const a = DA[i] * 3, b = A[i] * 3, l = LUNGO[i]; for (let j = 0; j < 3; j++) out[b + j] = out[a + j] + this.d[i * 3 + j] * l; }
    return out;
  }
}

/** Scrive una posa a mano. Ogni osso: [destra, alto, avanti]; quello che non si dice resta come nella posa di base. */
export type Scritta = Partial<Record<OssoId, readonly [number, number, number]>> & { h?: number };
export function posa(s: Scritta, base: Posa = RITTO): Posa {
  const p = base.clona();
  for (const [k, v] of Object.entries(s)) if (Array.isArray(v)) p.metti(k as OssoId, v[0], v[1], -v[2]);
  if (s.h !== undefined) p.h = s.h;
  return p;
}
const vuota = new Posa();
export const RITTO: Posa = posa({
  ancaS: [-1, -0.1, 0], ancaD: [1, -0.1, 0], vita: [0, 1, 0.03], torace: [0, 1, 0.05], collo: [0, 1, 0.08], spallaS: [-1, -0.12, 0], spallaD: [1, -0.12, 0], omeroS: [-0.22, -1, -0.02], omeroD: [0.22, -1, -0.02], avamS: [-0.1, -1, 0.2], avamD: [0.1, -1, 0.2],
  manoS: [0, -1, 0.2], manoD: [0, -1, 0.2], cosciaS: [-0.06, -1, 0.04], cosciaD: [0.06, -1, 0.04], stincoS: [-0.02, -1, -0.04], stincoD: [0.02, -1, -0.04], piedeS: [-0.3, -0.12, 1], piedeD: [0.3, -0.12, 1], guarda: [0, 0, 1], petto: [0, 0, 1], h: 0.89,
}, vuota);

export type RipresaId = keyof typeof riprese;
interface Dati { n: number; ciclo: boolean; durata: number; passo: number; alto: number[]; dati: string }
/** Un movimento ripreso dal vero: si chiede la posa a un punto fra 0 e 1. */
export class Ripresa {
  readonly durata: number;
  /** metri percorsi */
  readonly passo: number;
  private pose: Posa[];
  constructor(id: RipresaId) {
    const r = (riprese as unknown as Record<string, Dati>)[id], b = atob(r.dati), g = new Float32Array(NG * 3);
    this.durata = r.durata;
    this.passo = r.passo * GAMBA;
    this.ciclo = r.ciclo;
    let suolo = 9;
    this.pose = r.alto.map((h, k) => {
      const p = new Posa();
      for (let i = 0; i < N * 3; i++) p.d[i] = ((b.charCodeAt(k * N * 3 + i) << 24) >> 24) / 127;
      p.norma();
      p.h = h * GAMBA;
      p.giunti(g);
      for (const j of [G.puntaS, G.puntaD, G.cavigliaS, G.cavigliaD]) suolo = Math.min(suolo, p.h + g[j * 3 + 1] - (j >= G.puntaS ? 0 : 0.05));
      return p;
    });
    for (const p of this.pose) p.h -= suolo;
  }
  readonly ciclo: boolean;
  a(u: number, out: Posa): Posa {
    const n = this.pose.length, x = this.ciclo ? (((u % 1) + 1) % 1) * n : Math.max(0, Math.min(1, u)) * (n - 1), i = Math.floor(x), f = x - i;
    return out.copia(this.pose[Math.min(n - 1, i)]).verso(this.pose[this.ciclo ? (i + 1) % n : Math.min(n - 1, i + 1)], f);
  }
}
const fatte = new Map<RipresaId, Ripresa>();
export const ripresa = (id: RipresaId): Ripresa => { let r = fatte.get(id); if (!r) fatte.set(id, (r = new Ripresa(id))); return r; };
/** piega un arto perché la sua punta arrivi in x, y, z */
export function arto(g: Float32Array, a: number, m: number, p: number, l1: number, l2: number, x: number, y: number, z: number): void {
  const ax = g[a * 3], ay = g[a * 3 + 1], az = g[a * 3 + 2];
  let dx = x - ax, dy = y - ay, dz = z - az, d = Math.hypot(dx, dy, dz) || 1e-5;
  const max = (l1 + l2) * 0.999;
  if (d > max) { const q = max / d; dx *= q; dy *= q; dz *= q; d = max; }
  // il gomito (o il ginocchio) resta dalla parte dov'era
  let mx = g[m * 3] - ax, my = g[m * 3 + 1] - ay, mz = g[m * 3 + 2] - az;
  const t = (mx * dx + my * dy + mz * dz) / (d * d);
  mx -= dx * t; my -= dy * t; mz -= dz * t;
  let l = Math.hypot(mx, my, mz);
  if (l < 1e-4) { mx = 0; my = 0; mz = -1; l = 1; }
  const q = Math.max(-1, Math.min(1, (l1 * l1 + d * d - l2 * l2) / (2 * l1 * d))), alto = l1 * Math.sqrt(Math.max(0, 1 - q * q));
  g[m * 3] = ax + (dx / d) * l1 * q + (mx / l) * alto;
  g[m * 3 + 1] = ay + (dy / d) * l1 * q + (my / l) * alto;
  g[m * 3 + 2] = az + (dz / d) * l1 * q + (mz / l) * alto;
  g[p * 3] = ax + dx; g[p * 3 + 1] = ay + dy; g[p * 3 + 2] = az + dz;
}

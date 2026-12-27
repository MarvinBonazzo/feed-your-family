/** Un omino che recita: va verso la posa che gli si chiede, respira, tiene i piedi per terra e le mani dove servono. Per i baci, la vergogna e i menu. */
import { G, MISURE, NG, OSSO, Posa, RITTO, arto } from './pose';

export class Attore {
  readonly g = new Float32Array(NG * 3);
  readonly guarda = new Float32Array(3);
  readonly petto = new Float32Array(3);
  readonly posa = RITTO.clona();
  private tmp = new Posa();
  x = 0;
  y = 0;
  z = 0;
  /** verso cui è girato: 0 = in fondo, +90° = a destra */
  imba = 0;
  becco = 0;
  rollio = 0;
  /** 1 = piedi inchiodati al pavimento */
  terra = 1;
  /** respiro: quanto e quanto in fretta */
  affanno = 0.3;
  private t = Math.random() * 9;
  /** dove deve arrivare ogni mano, e con che forza */
  mani: ({ x: number; y: number; z: number; w: number } | null)[] = [null, null];
  /** `k`: prontezza; 4 = lento, 14 = scattante */
  passo(meta: Posa, dt: number, k = 8): void {
    this.t += dt * (1 + this.affanno * 2.2);
    this.posa.verso(meta, 1 - Math.exp(-dt * k));
    const p = this.tmp.copia(this.posa), r = Math.sin(this.t * 2.4), f = 0.02 + this.affanno * 0.07;
    // respiro: il petto si alza, le spalle seguono
    p.d[OSSO.torace * 3 + 2] += r * f;
    for (const o of ['spallaS', 'spallaD'] as const) p.d[OSSO[o] * 3 + 1] += r * f * 1.6;
    p.h += r * 0.004;
    p.norma().gira(this.becco, this.rollio, this.imba).giunti(this.g);
    for (let i = 0; i < NG; i++) { this.g[i * 3] += this.x; this.g[i * 3 + 1] += this.y + p.h; this.g[i * 3 + 2] += this.z; }
    for (let j = 0; j < 3; j++) { this.guarda[j] = p.d[OSSO.guarda * 3 + j]; this.petto[j] = p.d[OSSO.petto * 3 + j]; }
    if (this.terra > 0) for (const l of [0, 1]) this.piede(l);
    this.mani.forEach((m, l) => { if (m && m.w > 0.01) { const { g } = this, q = G.polsoS + l, n = G.manoS + l; arto(g, G.spallaS + l, G.gomitoS + l, q, MISURE.omero, MISURE.avam, g[q * 3] + (m.x - g[q * 3]) * m.w, g[q * 3 + 1] + (m.y - g[q * 3 + 1]) * m.w, g[q * 3 + 2] + (m.z - g[q * 3 + 2]) * m.w); const dx = g[q * 3] - g[(G.gomitoS + l) * 3], dy = g[q * 3 + 1] - g[(G.gomitoS + l) * 3 + 1], dz = g[q * 3 + 2] - g[(G.gomitoS + l) * 3 + 2], d = Math.hypot(dx, dy, dz) || 1; g[n * 3] = g[q * 3] + (dx / d) * MISURE.mano; g[n * 3 + 1] = g[q * 3 + 1] + (dy / d) * MISURE.mano; g[n * 3 + 2] = g[q * 3 + 2] + (dz / d) * MISURE.mano; } });
  }
  private piede(l: number): void {
    const { g } = this, cav = G.cavigliaS + l, pun = G.puntaS + l, min = this.y + 0.045, ox = g[pun * 3] - g[cav * 3], oy = g[pun * 3 + 1] - g[cav * 3 + 1], oz = g[pun * 3 + 2] - g[cav * 3 + 2];
    if (g[cav * 3 + 1] < min) arto(g, G.ancaS + l, G.ginocchioS + l, cav, MISURE.coscia, MISURE.stinco, g[cav * 3], min, g[cav * 3 + 2]);
    g[pun * 3] = g[cav * 3] + ox; g[pun * 3 + 1] = Math.max(this.y + 0.03, g[cav * 3 + 1] + oy); g[pun * 3 + 2] = g[cav * 3 + 2] + oz;
  }
  /** sposta tutto il corpo, anche i giunti già calcolati */
  sposta(x: number, y: number, z: number): void { this.x += x; this.y += y; this.z += z; for (let i = 0; i < NG; i++) { this.g[i * 3] += x; this.g[i * 3 + 1] += y; this.g[i * 3 + 2] += z; } }
  giunto(k: keyof typeof G): [number, number, number] { const i = G[k] * 3; return [this.g[i], this.g[i + 1], this.g[i + 2]]; }
}

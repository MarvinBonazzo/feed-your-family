/** Con quanto anticipo si vede un pericolo: si ripercorre il volo all'indietro e si guarda se la cosa sta nel quadro e se il terreno o le pareti la coprono. */
import { CORSIE, LARGA, alteDi, spostoDi, xDi, type Ostacolo } from './regole';
import { occhio, type Occhio } from './occhio';
import { relativa, type Tracciato } from './tracciato';
import type { Percorso } from './volo';

const E: Occhio = { x: 0, y: 0, z: 0, gx: 0, gy: 0, gz: 0, rollio: 0, campo: 60 }, A = new Float32Array(12), B = new Float32Array(12), R = new Float32Array(12);
/** quanto è sceso il terreno sotto al percorso in un punto (in metri, negativo) */
export const SUOLO = 0;
/** il punto alto `h` metri sul percorso in `m`, spostato di `lato`, si vede quando chi vola è in `s`? */
export function siVede(tr: Tracciato, s: number, x: number, m: number, lato: number, h: number, aspetto: number): boolean {
  occhio(tr, s, x, aspetto, 0, E);
  tr.terna(s, A); tr.terna(m, B); relativa(A, B, R);
  const P = [0, 1, 2].map((k) => R[k] + R[3 + k] * lato + R[6 + k] * h), O = [E.x, E.y, E.z], F = [E.gx - O[0], E.gy - O[1], E.gz - O[2]], fl = Math.hypot(...F), f = F.map((q) => q / fl);
  // destra e su dell'obiettivo, senza rollio
  const dl = Math.hypot(f[2], f[0]), d = [-f[2] / dl, 0, f[0] / dl], u = [d[1] * f[2] - d[2] * f[1], d[2] * f[0] - d[0] * f[2], d[0] * f[1] - d[1] * f[0]], V = P.map((q, i) => q - O[i]);
  const z = V[0] * f[0] + V[1] * f[1] + V[2] * f[2], tv = Math.tan((E.campo * Math.PI) / 360);
  if (z < 0.5) return false;
  const sx = (V[0] * d[0] + V[1] * d[1] + V[2] * d[2]) / (z * tv * aspetto), sy = (V[0] * u[0] + V[1] * u[1] + V[2] * u[2]) / (z * tv);
  if (Math.abs(sx) > 0.97 || Math.abs(sy) > 0.95) return false;
  // il terreno in mezzo: lungo la linea di vista nessun punto deve finire sotto al suolo
  for (let q = 6; q < m - s - 2; q += 4) {
    tr.terna(s + q, B); relativa(A, B, R);
    // si trova il punto della linea che sta all'altezza di questa terna
    const n = [R[9], R[10], R[11]], a = (R[0] - O[0]) * n[0] + (R[1] - O[1]) * n[1] + (R[2] - O[2]) * n[2], b = V[0] * n[0] + V[1] * n[1] + V[2] * n[2], k = a / b;
    if (k <= 0 || k >= 1) continue;
    const alto = (O[0] + V[0] * k - R[0]) * R[6] + (O[1] + V[1] * k - R[1]) * R[7] + (O[2] + V[2] * k - R[2]) * R[8];
    if (alto < SUOLO + 0.05) return false;
  }
  return true;
}
/** secondi fra quando lo si comincia a vedere (e non lo si perde più) e quando può colpire */
export function preavviso(tr: Tracciato, p: Percorso, o: Ostacolo, aspetto: number): number {
  const h = alteDi(o) * 0.8, v = p.velocita(o.m), sp = o.via ? spostoDi(o, o.m) : 0;
  let t = 0;
  for (let q = 0.4; q <= 2.6; q += 0.2) {
    const s = o.m - v * q;
    if (s < 0) return 9;
    // chi vola può essere in qualunque corsia; quando manca poco conta solo chi ci sta finendo contro
    const [a, b] = p.aperte(s);
    for (let c = a; c <= b; c++) {
      const x = xDi(c);
      let lato = 99;
      for (let e = 0; e < CORSIE; e++) if (o.corsie & (1 << e) && Math.abs(xDi(e) + sp - x) < Math.abs(lato - x)) lato = xDi(e) + sp;
      if (q < 1 && Math.abs(lato - x) > LARGA * 1.2) continue;
      if (!siVede(tr, s, x, o.m, lato, h, aspetto)) return t;
    }
    t = q;
  }
  return t;
}

/** Il percorso di un volo, controllato: se una curva nasconde qualcosa per troppo tempo si rifà più dolce. Il volo infinito si controlla per il primo tratto; oltre, le mosse sono già ridotte dalla velocità. */
export function tracciatoPer(p: Percorso, calmo = false): Tracciato {
  let t = new Tracciato(p, calmo);
  for (const m of [0.85, 0.7, 0.55]) {
    if (p.ostacoli.every((o) => o.m > 6000 || (preavviso(t, p, o, 1.78) >= 1.99 && preavviso(t, p, o, 0.46) >= 1.99))) break;
    t = new Tracciato(p, calmo, m);
  }
  return t;
}

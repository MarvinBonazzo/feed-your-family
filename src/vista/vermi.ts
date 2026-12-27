/** I vermi: disegnati, buffi e vivi. Si dimenano sul percorso, e quando li si prende volano verso il becco con una curva elastica. */
import * as THREE from 'three/webgpu';
import { Penna, type P } from './penna';
import { Stuolo, foglioDi } from './stuolo';
import { via } from './via';
import { VERMI, type Verme, type VermeTipo } from '../gioco/regole';
import { QUOTA } from '../gioco/occhio';
import type { Volo } from '../gioco/volo';

const TIPI_V: readonly VermeTipo[] = ['verme', 'dorato', 'curativo', 'gigante'], POSE = 4, LATO = 160;
/** un verme in una delle sue pose: il corpo fa le onde, la faccia guarda sempre da un'altra parte */
export function disegnaVerme(p: Penna, tipo: VermeTipo, posa: number, n = LATO): void {
  const k = n / 160, c = { verme: ['#ff8fa8', '#e0607f'], dorato: ['#ffcf3a', '#e09a10'], curativo: ['#7bd88f', '#3a9d59'], gigante: ['#b98cf0', '#7d4fc0'] }[tipo], onda = (posa / POSE) * Math.PI * 2, grosso = tipo === 'gigante' ? 40 : 30;
  const pp: P[] = Array.from({ length: 7 }, (_, i) => [(30 + i * 16.5) * k, (88 + Math.sin(i * 1.25 + onda) * 21 - i * 2.2) * k] as P);
  p.t.lineCap = p.t.lineJoin = 'round';
  p.morbida(pp, { c: '#ffffff', w: (grosso + 17) * k, trema: 0.5 }).morbida(pp, { c: '#17151a', w: (grosso + 7) * k, trema: 0.7 }).morbida(pp, { c: c[0], w: grosso * k, trema: 0.4 });
  // anelli sul corpo, storti
  for (let i = 1; i < 6; i++) { const [x, y] = pp[i]; p.linea([[x - 2 * k, y - grosso * 0.36 * k], [x + 3 * k, y + grosso * 0.36 * k]], { c: c[1], w: 4 * k, trema: 0.8 }); }
  const [tx, ty] = pp[6];
  for (const l of [0, 1]) { const ex = tx - 5 * k + l * 15 * k, ey = ty - 12 * k - l * 2 * k; p.pieno(p.giro(ex, ey, 8.5 * k, 9.5 * k), '#ffffff'); p.tondo(ex, ey, 8.5 * k, 9.5 * k, { w: 3.4 * k, trema: 0.5 }); p.pieno(p.giro(ex + (posa % 2 ? 2 : -1.5) * k, ey + (posa > 1 ? 2.5 : -1) * k, 3.6 * k), '#17151a'); }
  if (tipo === 'gigante') p.morbida([[tx - 6 * k, ty + 9 * k], [tx + 3 * k, ty + 13 * k], [tx + 12 * k, ty + 7 * k]], { w: 4 * k }); else p.arco(tx + 4 * k, ty + 5 * k, 6 * k, 5 * k, 0.1, 2.9, { w: 3.6 * k });
  if (tipo === 'dorato') p.linea([[tx - 12 * k, ty - 24 * k], [tx - 10 * k, ty - 38 * k], [tx - 1 * k, ty - 29 * k], [tx + 6 * k, ty - 41 * k], [tx + 11 * k, ty - 29 * k], [tx + 20 * k, ty - 37 * k], [tx + 19 * k, ty - 23 * k]], { c: '#17151a', w: 5 * k });
  if (tipo === 'curativo') { const [x, y] = pp[3]; p.linea([[x - 9 * k, y - 27 * k], [x + 9 * k, y - 27 * k]], { c: '#e2334a', w: 7 * k }).linea([[x, y - 36 * k], [x, y - 18 * k]], { c: '#e2334a', w: 7 * k }); }
}
interface Preso { i: number; tipo: number; x: number; y: number; z: number; t: number; fase: number; chi: number; vale: number }

export class Vermi {
  readonly stuolo: Stuolo;
  private cella: (i: number) => readonly [number, number, number, number];
  private presi: Preso[] = [];
  private q = new THREE.Vector3();
  /** chiamata quando un verme arriva davvero al becco */
  arrivato: ((tipo: VermeTipo, x: number, y: number, z: number) => void) | null = null;
  constructor(alfaLuce = 0.6) {
    const f = foglioDi(LATO, 8, TIPI_V.length * POSE, (t, i, n) => disegnaVerme(new Penna(t, i + 5, 5), TIPI_V[Math.floor(i / POSE)], i % POSE, n));
    this.cella = f.cella; this.luce = alfaLuce;
    this.stuolo = new Stuolo(320, f.tex, { ordine: 3 });
  }
  private luce: number;
  private figura(tipo: number, x: number, y: number, z: number, g: number, t: number, fase: number, a: number, rot = 0): void {
    const [u, v, du, dv] = this.cella(tipo * POSE + (Math.floor(t * 9 + fase) % POSE));
    this.stuolo.metti(x, y, z, g, g, rot, u, v, du, dv, 1, 1, 1, a, 0, this.luce);
  }
  prendi(v: Volo, i: number, tipo: VermeTipo, vale: number, chi: number): void { const w = v.p.vermi[i]; via.punto(w.m, w.x, QUOTA, this.q); if (this.presi.length < 90) this.presi.push({ i, tipo: TIPI_V.indexOf(tipo), x: this.q.x, y: this.q.y, z: this.q.z, t: 0, fase: w.m, chi, vale }); }
  azzera(): void { this.presi.length = 0; this.fuori.length = 0; }
  private fuori: number[][] = [];
  /** un verme in più, messo a mano: quelli che si portano addosso */
  mostra(tipo: number, x: number, y: number, z: number, g: number, t: number, fase: number, rot: number): void { this.fuori.push([tipo, x, y, z, g, t, fase, rot]); }
  /** `becchi`: dove arrivano, in ordine: chi guida, poi i compagni */
  aggiorna(v: Volo, s: number, t: number, dt: number, becchi: readonly (readonly [number, number, number])[]): void {
    const { stuolo, q } = this, vv = v.p.vermi;
    stuolo.inizia();
    for (const [ti, x, y, z, g, tt, f, r] of this.fuori) this.figura(ti, x, y, z, g, tt, f, 1, r);
    this.fuori.length = 0;
    for (let i = v.daQuiVermi; i < vv.length && vv[i].m < s + 105; i++) {
      if (v.preso(i)) continue;
      const w: Verme = vv[i], d = w.m - s, g = w.tipo === 'gigante' ? 2.1 : w.tipo === 'verme' ? 0.98 : 1.35;
      via.punto(w.m, w.x, QUOTA + Math.sin(t * 3.2 + w.m) * 0.09, q);
      // da lontano sbucano uno alla volta, con un saltino
      const n = Math.min(1, Math.max(0, (105 - d) / 14)), k = g * (n < 1 ? n * (2.2 - 1.2 * n) : 1);
      this.figura(TIPI_V.indexOf(w.tipo), q.x, q.y, q.z, k, t, w.m * 3.7, 1, Math.sin(t * 5 + w.m * 2) * 0.16);
    }
    this.presi = this.presi.filter((w) => {
      w.t += dt * 4.4;
      const b = becchi[Math.min(w.chi, becchi.length - 1)], u = w.t;
      if (u >= 1) { this.arrivato?.(TIPI_V[w.tipo], b[0], b[1], b[2]); return false; }
      // elastico: prima si tira indietro, poi scatta
      const e = u * u * (2.9 * u - 1.9), arco = Math.sin(u * Math.PI) * 0.9;
      w.z += 0; // il mondo scorre, ma chi è preso non ci appartiene più
      this.figura(w.tipo, w.x + (b[0] - w.x) * e, w.y + (b[1] - w.y) * e + arco, w.z + (b[2] - w.z) * e, 1.05 * (1 - u * 0.55), t, w.fase, 1, u * 7);
      return true;
    });
    stuolo.fine();
  }
  libera(): void { this.stuolo.libera(); this.stuolo.tex.dispose(); }
}
export { VERMI };

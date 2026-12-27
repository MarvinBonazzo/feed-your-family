/** Le scene: sei baci, uno per livello, quello in fondo alla corsa infinita, e la sconfitta. Tutto serio, in mezzo a un mondo che non lo è. */
import type { CorsaId } from '../gioco/livelli';
import type { Omino } from './omino';
import { Attore } from './moto/attore';
import { G, MISURE, OSSO, Posa, RITTO, posa, ripresa } from './moto/pose';
import { VERGOGNA } from './moto/anima';
import type { Telecamera } from './telecamera';
import type { Schizzi } from './schizzi';
import type { Festa } from './vestiti/atlante';
import * as THREE from 'three/webgpu';

const sat = (x: number): number => (x < 0 ? 0 : x > 1 ? 1 : x), liscio = (x: number): number => { const u = sat(x); return u * u * (3 - 2 * u); }, tra = (t: number, a: number, b: number): number => liscio((t - a) / (b - a)), M90 = Math.PI / 2;

// ------------------------------------------------------------------ pose: [destra, alto, avanti]
const FIATONE = posa({ vita: [0, 0.72, 0.7], torace: [0, 0.6, 0.8], collo: [0, 0.85, 0.5], omeroS: [-0.28, -0.95, 0.12], omeroD: [0.28, -0.95, 0.12], avamS: [0.12, -0.98, 0.05], avamD: [-0.12, -0.98, 0.05], cosciaS: [-0.14, -0.9, 0.42], cosciaD: [0.14, -0.9, 0.42], stincoS: [0, -0.94, -0.36], stincoD: [0, -0.94, -0.36], h: 0.74 });
const TENDE = posa({ omeroS: [-0.1, -0.62, 0.8], avamS: [0.05, -0.08, 1], omeroD: [0.1, -0.62, 0.8], avamD: [-0.05, -0.08, 1], vita: [0, 1, 0.08], torace: [0, 0.98, 0.14] });
const CINGE = posa({ omeroS: [-0.45, -0.62, 0.7], avamS: [0.34, -0.1, 0.95], omeroD: [0.45, -0.62, 0.7], avamD: [-0.34, -0.1, 0.95], vita: [0, 0.99, 0.13], torace: [0, 0.96, 0.24], collo: [0, 0.96, 0.28], cosciaS: [-0.08, -1, -0.02], cosciaD: [0.08, -0.97, 0.2] });
const AL_COLLO = posa({ omeroS: [-0.3, 0.34, 0.9], avamS: [0.2, -0.2, 0.95], omeroD: [0.3, 0.34, 0.9], avamD: [-0.2, -0.2, 0.95], vita: [0, 0.99, 0.1], torace: [0, 0.98, 0.18], collo: [0, 0.97, 0.24] });
const PIEDINO = AL_COLLO.clona().metti('cosciaS', -0.06, -1, 0.12).metti('stincoS', 0, 0.12, 1).metti('piedeS', 0, 0.75, 0.66);
const INGINOCCHIATO = posa({ vita: [0, 1, 0.05], torace: [0, 0.99, 0.12], collo: [0, 0.94, -0.12], cosciaD: [0.1, 0.02, 1], stincoD: [0.02, -1, 0.02], piedeD: [0, -0.1, 1], cosciaS: [-0.08, -1, -0.02], stincoS: [0, -0.12, -1], piedeS: [0, -0.5, -0.8], omeroD: [0.1, -0.35, 0.9], avamD: [-0.05, 0.35, 0.92], omeroS: [-0.55, -0.8, 0.2], avamS: [0.86, 0.42, 0.3], h: 0.45 });
const MANO_BACIATA = posa({ omeroD: [0.05, -0.85, 0.55], avamD: [-0.02, -0.12, 1], omeroS: [-0.3, -0.75, 0.3], avamS: [0.75, 0.55, 0.35], collo: [0, 0.94, 0.32], vita: [0, 1, 0.03] });
const REGGE = posa({ vita: [0, 0.76, 0.65], torace: [0, 0.52, 0.86], collo: [0, 0.5, 0.86], omeroS: [-0.4, -0.75, 0.62], avamS: [0.4, -0.18, 0.92], omeroD: [0.4, -0.75, 0.62], avamD: [-0.4, -0.18, 0.92], cosciaD: [0.14, -0.72, 0.72], stincoD: [0, -0.96, -0.22], cosciaS: [-0.14, -0.9, -0.42], stincoS: [0, -0.92, -0.36], h: 0.72 });
const CASQUE = posa({ vita: [0, 0.62, -0.78], torace: [0, 0.3, -0.95], collo: [0, 0.35, -0.92], omeroS: [-0.4, 0.5, 0.75], avamS: [0.35, 0.72, 0.6], omeroD: [0.75, -0.55, -0.35], avamD: [0.5, -0.85, -0.2], cosciaS: [-0.05, -0.55, 0.85], stincoS: [0, -0.98, -0.12], cosciaD: [0.1, 0.42, 0.92], stincoD: [0, -0.25, 0.97], piedeD: [0, 0.4, 0.9], h: 0.66 });
const SOLLEVA = posa({ vita: [0, 0.97, -0.24], torace: [0, 0.96, -0.28], collo: [0, 0.92, -0.38], omeroS: [-0.42, 0.25, 0.86], avamS: [0.3, 0.75, 0.6], omeroD: [0.42, 0.25, 0.86], avamD: [-0.3, 0.75, 0.6], cosciaS: [-0.26, -0.92, 0.34], stincoS: [-0.04, -0.93, -0.36], cosciaD: [0.28, -0.94, 0.12], stincoD: [0.02, -0.95, -0.3], h: 0.85 });
const SOLLEVATA = posa({ vita: [0, 0.95, 0.3], torace: [0, 0.85, 0.52], collo: [0, 0.6, 0.8], omeroS: [-0.4, -0.55, 0.75], avamS: [0.2, -0.75, 0.6], omeroD: [0.4, -0.55, 0.75], avamD: [-0.2, -0.75, 0.6], cosciaS: [-0.1, -0.85, -0.5], stincoS: [0, 0.1, -1], piedeS: [0, 0.6, -0.8], cosciaD: [0.1, -0.95, -0.3], stincoD: [0, -0.3, -0.95], piedeD: [0, 0.4, -0.9] });
const MANI_GIUNTE = posa({ omeroS: [-0.12, -0.78, 0.6], avamS: [0.12, 0.3, 0.95], omeroD: [0.12, -0.78, 0.6], avamD: [-0.12, 0.3, 0.95], vita: [0, 0.99, 0.1], torace: [0, 0.96, 0.26], collo: [0, 0.95, 0.3], cosciaS: [-0.08, -0.98, -0.16], cosciaD: [0.08, -1, 0.08] });
const SOTTOSOPRA = posa({ vita: [0, 1, -0.06], torace: [0, 1, -0.02], collo: [0, 1, 0.06], omeroS: [-0.4, -0.25, -0.9], avamS: [-0.2, 0.5, -0.85], omeroD: [0.4, 0.1, -0.9], avamD: [0.2, 0.7, -0.7], cosciaS: [-0.1, -0.95, 0.3], stincoS: [0, -0.5, -0.86], piedeS: [0, -0.8, -0.6], cosciaD: [0.1, -1, -0.12], stincoD: [0, -0.94, -0.34], piedeD: [0, -0.9, 0.4], h: 0.89 });
const CAPOVOLTA = posa({ vita: [0, 0.7, 0.7], torace: [0, 0.5, 0.86], collo: [0, 0.5, 0.86], omeroS: [-0.3, -0.5, 0.8], avamS: [0.1, -0.6, 0.8], omeroD: [0.3, -0.5, 0.8], avamD: [-0.1, -0.6, 0.8], cosciaS: [-0.1, -0.1, 1], stincoS: [0, -0.8, -0.6], cosciaD: [0.1, -0.1, 1], stincoD: [0, -0.8, -0.6], h: 0.7 });
const FLUTTUA = posa({ vita: [0, 0.96, 0.28], torace: [0, 0.94, 0.34], omeroS: [-0.6, -0.2, 0.75], avamS: [-0.1, 0.25, 0.95], omeroD: [0.6, -0.2, 0.75], avamD: [0.1, 0.25, 0.95], cosciaS: [-0.12, -0.9, -0.4], stincoS: [0, -0.75, -0.66], piedeS: [0, -0.7, -0.7], cosciaD: [0.12, -0.96, 0.2], stincoD: [0, -0.7, -0.7], piedeD: [0, -0.8, -0.6] });
export const SALUTA = posa({ omeroD: [0.62, 0.75, 0.1], avamD: [0.2, 1, 0.1], manoD: [0, 1, 0], omeroS: [-0.25, -0.95, 0.1], vita: [0.04, 1, 0.02] });
const CUORE_MANO = posa({ omeroS: [-0.35, -0.8, 0.45], avamS: [0.78, 0.42, 0.45], omeroD: [0.35, -0.8, 0.45], avamD: [-0.78, 0.42, 0.45], collo: [0.06, 0.96, 0.26] });

const ROBOT = [posa({ omeroS: [-1, 0.05, 0], avamS: [0, 1, 0.1], omeroD: [1, 0.05, 0], avamD: [0, -1, 0.1] }), posa({ omeroS: [-1, 0.05, 0], avamS: [0, -1, 0.1], omeroD: [1, 0.05, 0], avamD: [0, 1, 0.1], vita: [0.12, 1, 0] }), posa({ omeroS: [-0.3, -0.6, 0.75], avamS: [0, 0, 1], omeroD: [0.3, -0.6, 0.75], avamD: [0, 0.2, 1], collo: [0.25, 0.95, 0] }), posa({ omeroS: [-0.3, -0.6, 0.75], avamS: [0, 0.9, 0.4], omeroD: [0.9, 0.4, 0], avamD: [0.9, 0.3, 0], collo: [-0.25, 0.95, 0] })];
const RACCOLTO = posa({ vita: [0, 0.8, 0.6], torace: [0, 0.55, 0.84], collo: [0, 0.4, 0.9], omeroS: [-0.2, -0.5, 0.85], avamS: [0.1, -0.7, 0.7], omeroD: [0.2, -0.5, 0.85], avamD: [-0.1, -0.7, 0.7], cosciaS: [-0.1, 0.1, 1], stincoS: [0, -0.7, -0.7], cosciaD: [0.1, 0.1, 1], stincoD: [0, -0.7, -0.7], h: 0.55 });
/** la mossa di chi ha comprato un'esultanza, dal primo secondo in poi */
export function esulta(a: Attore, f: Festa, t: number, dt: number): void {
  if (f === 'robot') { a.terra = 1; a.passo(ROBOT[Math.floor(t * 2.6) % 4], dt, 22); return; }
  const u = (t % 1.7) / 0.85;
  if (u < 1) { a.y = Math.sin(u * Math.PI) * 1.15; a.terra = 0; a.becco = -u * Math.PI * 2; a.passo(u > 0.12 && u < 0.82 ? RACCOLTO : SALUTA, dt, 20); } else { a.y = 0; a.becco = 0; a.terra = 1; a.passo(SALUTA, dt, 12); }
  a.y = Math.max(0, a.y);
}

export type Esito = 'bacio' | 'nudo';
export class Regia {
  readonly E = new Attore();
  readonly A = new Attore();
  t = 0;
  /** da quando si possono mostrare i punti */
  get pronta(): boolean { return this.t > this.dura; }
  private dura = 6.7;
  private fase = 0;
  private da = { x: 0, y: 0, z: 0 };
  private cx = 0;
  private cz = 0;
  private cam = { o: new THREE.Vector3(), m: new THREE.Vector3(), f: 60 };
  private cuori = 0;
  private x0 = 0;
  constructor(readonly tipo: Esito, readonly id: CorsaId, private eroe: Omino, private amata: Omino, private occhio: Telecamera, private schizzi: Schizzi, partenza: { posa: Posa; x: number; y: number; z: number; fase: number }, xa: number, za: number, private suono: (n: string) => void) {
    const { E, A } = this;
    E.posa.copia(partenza.posa);
    E.x = this.da.x = partenza.x; E.y = this.da.y = partenza.y; E.z = this.da.z = partenza.z;
    this.fase = partenza.fase;
    this.x0 = partenza.x;
    A.x = xa; A.z = za; A.imba = Math.PI;
    A.posa.copia(SALUTA);
    this.cx = xa; this.cz = za;
    this.cam.o.copy(occhio.occhio); this.cam.m.copy(occhio.mira); this.cam.f = occhio.camera.fov;
    if (tipo === 'nudo') this.dura = 2.3;
    eroe.faccia = { occhi: 'aperti', bocca: 0.5, ciglia: 0.3 };
  }
  private inquadra(ox: number, oy: number, oz: number, mx: number, my: number, mz: number, fov: number, k: number, dt: number): void {
    if (this.vicino > 0) { const q = this.vicino, l = this.labbra, z = 1 - 0.46 * q, dx = ox - mx, dy = oy - my, dz = oz - mz; mx += (l[0] - mx) * q; my += (l[1] - 0.13 - my) * q; ox = mx + dx * z; oy = my + dy * z; oz = mz + dz * z; k = Math.max(k, 3.6 * q); }
    // finito il primo piano ci si allontana: c'è tutto un mondo che applaude
    const l2 = tra(this.finale * 4, 2.2, 3.6); ox = mx + (ox - mx) * (1 + 0.3 * l2); oz = mz + (oz - mz) * (1 + 0.36 * l2); oy += 0.12 * l2; my += 0.1 * l2;
    const a = this.occhio.camera.aspect, w = a < 1 ? 1.3 + (1 - a) * 0.5 : 1, u = 1 - Math.exp(-k * dt), { o, m } = this.cam;
    o.lerp(v.set(mx + (ox - mx) * w, oy, mz + (oz - mz) * w), u);
    m.lerp(v.set(mx, my, mz), u);
    this.cam.f += (fov - this.cam.f) * u;
    this.occhio.ferma(o.x, o.y, o.z, m.x, m.y, m.z, this.cam.f);
  }
  /** corre fino al punto d'incontro e si gira verso di lei, o di lui */
  private arriva(dt: number, T: number, tx: number, tz: number): void {
    const { E, t } = this, u = sat(t / T), k = 1 - (1 - u) ** 2, px = E.x, pz = E.z;
    E.x = this.da.x + (tx - this.da.x) * liscio(u);
    E.z = this.da.z + (tz - this.da.z) * k;
    E.y = Math.max(0, this.da.y - 5 * t * t);
    const vx = (E.x - px) / Math.max(1e-3, dt), vz = (E.z - pz) / Math.max(1e-3, dt), sp = Math.hypot(vx, vz);
    this.fase = (this.fase + (sp * dt) / 3.6) % 1;
    const meta = ripresa('corsa').a(this.fase, tmp).verso(RITTO, sat((u - 0.6) / 0.4));
    E.imba = M90 * liscio((u - 0.5) / 0.5);
    E.affanno = 1;
    E.passo(meta, dt, 16);
  }
  /** a che punto è il gran finale: il cuore dietro, la gente che arriva */
  finale = 0;
  /** quanto esulta il mondo di carta, 0..1 */
  mondo = 0;
  /**
   * Porta le due teste a un soffio l'una dall'altra, sulla stessa linea: si spostano i corpi interi, mai solo la testa.
   * `pari`: quanto la testa di chi è arrivato può stare più in alto; senza, l'altezza resta quella della posa.
   */
  private unisci(w: number, dt: number, pari?: number, tetto?: number): void {
    const { E, A } = this, e = E.giunto('testa'), a = A.giunto('testa'), D = 2 * MISURE.testa + 0.026, lato = a[0] < e[0] ? -1 : 1, k = 1 - Math.exp(-dt * (1.5 + w * w * 26)) * 1;
    let dy = a[1] - e[1];
    if (pari !== undefined) { const su = (dy + pari) * k; E.sposta(0, su, 0); dy -= su; }
    // chi sta più in alto si abbassa finché le bocche si possono incontrare
    if (tetto !== undefined && dy > tetto) { const giu = (dy - tetto) * k; A.sposta(0, -giu, 0); dy -= giu; }
    const vuole = lato * Math.sqrt(Math.max(0.03, D * D - Math.min(dy * dy, D * D * 0.8))), c = (a[0] - e[0] - vuole) * 0.5 * k * sat(w * 1.5), z = (a[2] - e[2]) * 0.5 * k;
    E.sposta(c, 0, z); A.sposta(-c, 0, -z);
    // si guardano, un po' voltati verso chi guarda: di profilo stretto la faccia sparirebbe
    const f = E.giunto('testa'), b = A.giunto('testa'), dx = b[0] - f[0], ddy = b[1] - f[1], q = Math.hypot(dx, ddy) || 1;
    for (const [o, m] of [[E, 1], [A, -1]] as const) { o.guarda[0] += ((m * dx) / q - o.guarda[0]) * w; o.guarda[1] += ((m * ddy) / q - o.guarda[1]) * w; o.guarda[2] += (0.8 - o.guarda[2]) * w; }
    this.labbra = [(f[0] + b[0]) / 2, (f[1] + b[1]) / 2, (f[2] + b[2]) / 2];
  }
  private labbra: [number, number, number] = [0, 0, 0];
  /** quanto si è addosso alle due facce, 0..1: solo attorno al momento del bacio */
  private vicino = 0;
  /** appoggia una mano su un punto del corpo dell'altro */
  private posaMano(chi: Attore, l: 0 | 1, su: Attore, dove: keyof typeof G, dx: number, dy: number, dz: number, w: number): void { const p = su.giunto(dove); chi.mani[l] = w > 0.01 ? { x: p[0] + dx, y: p[1] + dy, z: p[2] + dz, w } : null; }
  private cuoricini(dt: number, ogni: number, x = this.cx, y = 1.75, d: 'cuore' | 'bolla' | 'fiore' | 'stella' | 'nota' = 'cuore'): void { if ((this.cuori -= dt) < 0) { this.cuori = ogni; this.schizzi.fai(d, 1, x + (Math.random() - 0.5) * 0.5, y, this.cz - 0.4, { v: v.set(0, 0.55, 0).clone(), sparso: 0.35, lato: 0.24, vita: 2.2, gira: 0.8 }); } }
  private botti = 0;
  /** ogni mondo festeggia a modo suo: petali, bolle, stelle, lava, note, fuochi */
  private attorno(dt: number): void {
    const { cx, cz, schizzi: z } = this, c = (n: number): number => (Math.random() - 0.5) * 2 * n;
    if ((this.botti -= dt) > 0) return;
    const l = Math.random() < 0.5 ? -1 : 1, V = (x: number, y: number, w = 0): THREE.Vector3 => new THREE.Vector3(x, y, w);
    if (this.id === 'matrimonio') { this.botti = 0.1; z.fai('fiore', 1, cx + c(3.4), 3.3, cz - 1 + c(0.8), { v: V(0, -0.5), sparso: 0.5, lato: 0.2, vita: 3, peso: 0.35, gira: 3 }); }
    else if (this.id === 'ufficio') { this.botti = 0.07; z.fai('bolla', 1, cx + c(3.4), 0.1, cz - 1 + c(1), { v: V(0, 1.6), sparso: 0.5, lato: 0.24, vita: 2.4, peso: -0.6 }); }
    else if (this.id === 'supermercato') { this.botti = 0.12; z.fai('stella', 1, cx + c(3.2), 0.6 + Math.random() * 2.8, cz - 1.4, { v: V(0, 0.3), sparso: 0.3, lato: 0.24, vita: 1.6, gira: 1 }); }
    else if (this.id === 'condominio') { this.botti = 0.05; if (Math.random() < 0.6) z.fai('fiamma', 1, cx + l * 2.3, 0.1, cz - 1.6, { v: V(-l * 0.4, 5.6), sparso: 0.7, lato: 0.3, vita: 1.7, peso: 5, gira: 1.5 }); else z.fai('fiamma', 1, cx + c(0.8), 2.42, cz + 0.05, { v: V(l * (0.8 + Math.random()), 1.6), sparso: 0.4, lato: 0.17, vita: 0.9, peso: 7, gira: 3 }); }
    else if (this.id === 'fattoria') { this.botti = 0.13; z.fai(Math.random() < 0.7 ? 'nota' : 'zampa', 1, cx + l * (1.5 + Math.random() * 1.6), 0.5 + Math.random(), cz - 1.2, { v: V(0, 1.3), sparso: 0.4, lato: 0.26, vita: 1.9, gira: 0.8 }); }
    else { this.botti = 0.42; const x = cx + l * (1.2 + Math.random() * 1.8), y = 2 + Math.random() * 1.1; z.fai('stella', 9, x, y, cz - 2, { sparso: 2.4, lato: 0.19, vita: 0.9, peso: 0.8, gira: 3 }); }
  }

  passo(dt: number): void {
    const prima = this.t;
    this.t += dt;
    const ora = (x: number): boolean => prima < x && this.t >= x;
    if (this.tipo === 'nudo') this.nudo(dt, ora); else if (this.festa && this.t > this.dura + 0.9) this.esultanza(dt); else this.bacio(dt, ora);
    for (const [o, a] of [[this.eroe, this.E], [this.amata, this.A]] as const) if (o !== this.amata || this.tipo === 'bacio') o.disegna(a.g, a.guarda, a.petto, this.occhio.camera, dt);
  }

  /** l'esultanza comprata: dopo il bacio, davanti a tutti */
  festa: Festa | undefined;
  private esultanza(dt: number): void {
    const { E, A, cx, cz } = this, s = this.t - this.dura - 0.9, k = 1 - Math.exp(-dt * 6), giu = Math.exp(-dt * 7);
    this.eroe.corda = null; this.eroe.ombrello = 0;
    E.terra = A.terra = 1; E.rollio *= giu; A.rollio *= giu; E.mani[0] = E.mani[1] = A.mani[0] = A.mani[1] = null;
    E.affanno = A.affanno = 0.2;
    E.x += (cx - 0.72 - E.x) * k; A.x += (cx + 0.62 - A.x) * k; E.z += (cz - E.z) * k; A.z += (cz - A.z) * k; A.y *= giu;
    E.imba += (Math.PI - E.imba) * k * 1.6; A.imba += (-M90 - A.imba) * k;
    this.eroe.faccia = { occhi: 'aperti', bocca: 0.7, ciglia: 0.6 }; this.amata.faccia = { occhi: 'aperti', bocca: 0.6, ciglia: 0.5 };
    if (s < 0.5) { E.y *= giu; E.becco *= giu; E.passo(RITTO, dt, 9); } else esulta(E, this.festa!, s - 0.5, dt);
    A.becco = 0; A.passo(CUORE_MANO, dt, 7);
    this.cuoricini(dt, 0.5, cx + 0.6);
    this.inquadra(cx - 0.1, 1.45, cz + 5.2, cx - 0.05, 1.12, cz, 40, 2.6, dt);
  }
  // ---------------------------------------------------------------- baci
  private bacio(dt: number, ora: (x: number) => boolean): void {
    const { E, A, t, cx, cz, eroe, amata } = this, T = 1.05;
    this.eroe.visibile = this.amata.visibile = true;
    A.affanno = 0.3;
    const verso = (a: Attore, m: number, k = 9): void => { a.imba += (m - a.imba) * (1 - Math.exp(-k * dt)); };
    const baciano = (b: boolean): void => { const labbra = this.labbra; eroe.faccia = b ? { occhi: 'chiusi', bocca: 0.12, ciglia: 0.75, labbra } : { occhi: 'aperti', bocca: t < 2 ? 0.35 : 0, ciglia: 0.35 }; amata.faccia = b ? { occhi: 'chiusi', bocca: 0.12, ciglia: 0.75, labbra } : { occhi: 'aperti', bocca: 0, ciglia: 0.4 }; };
    if (t < T) {
      this.arriva(dt, T, cx - 0.62, cz);
      A.x = cx + 0.3 + 0.32 * liscio(t / T);
      verso(A, t < 0.45 ? Math.PI : -M90, 7);
      if (A.imba > Math.PI) A.imba = Math.PI;
      A.passo(t < 0.5 ? SALUTA : RITTO, dt, 7);
      baciano(false);
      this.inquadra(cx + 0.4, 1.42, cz + 4.6, cx, 1.06, cz, 40, 3.4, dt);
      return;
    }
    E.affanno = Math.max(0.25, 1 - (t - T) * 0.3);
    const s = t - T;
    verso(A, this.id === 'supermercato' && s > 1 ? M90 : -M90); verso(E, M90);
    // le mani: di chi è arrivato sulla schiena, dell'altra persona dietro la nuca
    let vitaE = 0, nucaA = 0, pari: number | undefined;
    tmpE.copia(RITTO); tmpA.copia(RITTO);
    let kE = 7, kA = 7, B = 2.35;
    if (this.id === 'matrimonio') {
      // fiatone, uno sguardo, le mani, e il bacio col piedino alzato
      if (s < 0.95) tmpE.copia(FIATONE); else if (s < 1.75) { tmpE.copia(TENDE); tmpA.copia(TENDE); } else { tmpE.copia(CINGE); tmpA.copia(s > 2.7 ? PIEDINO : AL_COLLO); }
      kE = s < 0.95 ? 9 : 6; kA = 6; vitaE = nucaA = tra(s, 1.8, 2.4); pari = 0;
      this.inquadra(cx + 0.15, 1.36, cz + 4.4 - 0.65 * tra(s, 1.2, 4), cx, 1.08, cz, 37, 1.8, dt);
    } else if (this.id === 'ufficio') {
      // in fondo al mare: ci si solleva da terra senza accorgersene
      const su = tra(s, 0.7, 3.4) * 0.85 + Math.sin(t * 1.3) * 0.05 * tra(s, 1.4, 2.4);
      E.terra = A.terra = su > 0.02 ? 0 : 1;
      E.y = su; A.y = su + Math.sin(t * 1.3 + 1) * 0.03;
      if (s < 0.6) tmpE.copia(FIATONE); else if (s < 1.9) { tmpE.copia(FLUTTUA); tmpA.copia(FLUTTUA); } else { tmpE.copia(FLUTTUA).versoOssa(CINGE, BRACCIA, 1); tmpA.copia(FLUTTUA).versoOssa(AL_COLLO, BRACCIA, 1); }
      E.rollio = Math.sin(t * 0.9) * 0.05; A.rollio = -E.rollio;
      kE = kA = 3.4; B = 2.6; vitaE = nucaA = tra(s, 2, 2.7); pari = 0;
      if (s < 5) this.cuoricini(dt, 0.12, cx + (Math.random() - 0.5) * 2.4, 0.2 + Math.random() * 1.4, 'bolla');
      this.inquadra(cx - 0.8 + 1.4 * tra(s, 0, 5), 1.2 + su * 0.9, cz + 4.6 - 0.9 * tra(s, 1, 4), cx, 1.02 + su, cz, 38, 2, dt);
    } else if (this.id === 'supermercato') {
      // sulla luna i salti durano di più: la scavalca con una capriola, resta a testa in giù, e va benissimo così
      const u = tra(s, 0.55, 2.05), su = 1.52 * liscio(u) + 0.95 * Math.sin(u * Math.PI);
      if (u > 0) { E.terra = 0; E.y = u < 1 ? su : E.y; E.becco = -Math.PI * u; if (u < 1) { E.x = cx - 0.62 + 1.3 * u; A.x = cx + 0.62 - 0.4 * u; } }
      if (s < 0.55) tmpE.copia(FIATONE).verso(RITTO, 0.4); else if (u < 0.55) tmpE.copia(CAPOVOLTA); else tmpE.copia(SOTTOSOPRA);
      if (s > 2.1) { tmpA.copia(PIEDINO); this.posaMano(A, 1, E, 'testa', 0.06, -0.24, 0.04, tra(s, 2.2, 2.8)); this.posaMano(A, 0, E, 'testa', 0.14, -0.14, -0.1, tra(s, 2.2, 2.8)); }
      else if (s > 0.6) tmpA.metti('collo', 0, 0.96, -0.3);
      kE = 9; kA = 6; B = 2.75; if (u >= 1) { pari = 0; E.y += Math.sin(t * 1.6) * 0.0006; }
      eroe.corda = u > 0.3 ? [E.x + 0.25, 1.6 + 5.2 * tra(u, 0.3, 0.8), cz - 0.3] : null;
      if (ora(T + 0.56)) { this.schizzi.fai('sbuffo', 9, cx - 0.5, 0.1, cz, { sparso: 2, lato: 0.3, vita: 1.4 }); this.suono('balzo'); }
      { const k = tra(s, 0.2, 1.1); const mz2 = cx + ((E.x + A.x) / 2 - cx) * k; this.inquadra(mz2 + 0.4 * Math.sin(s * 0.4), 1.5 + 0.3 * k, cz + 4.6 + 0.95 * k, mz2, 1.1 + 0.6 * k, cz, 39, 4, dt); }
    } else if (this.id === 'condominio') {
      // in ginocchio, un bacio sulla mano; poi ci si alza e il bacio è quello vero
      if (s < 0.4) tmpE.copia(FIATONE); else if (s < 2.5) { tmpE.copia(INGINOCCHIATO); if (s > 1.2) tmpE.metti('collo', 0, 0.7, -0.7); tmpA.copia(MANO_BACIATA); } else { tmpE.copia(MANI_GIUNTE); tmpA.copia(MANI_GIUNTE); pari = 0; const w = tra(s, 2.6, 3.1), a = E.giunto('spallaD'), b = A.giunto('spallaS'), x = (a[0] + b[0]) / 2, y = (a[1] + b[1]) / 2 - 0.2; for (const o of [E, A]) for (const l of [0, 1]) if (o === A || l === 1) o.mani[l] = { x, y: y + (l ? 0.012 : -0.012), z: cz + ((o === E) === (l === 1) ? 0.13 : -0.05), w };
        // piovono lapilli: si apre l'ombrello e si continua
        const h = E.giunto('testa'); E.mani[0] = { x: h[0] - 0.3, y: h[1] - 0.06, z: cz + 0.1, w: tra(s, 2.7, 3.2) }; eroe.sporge = 0.36; eroe.ombrello = tra(s, 3, 3.3) * (1 + 0.12 * Math.sin(Math.min(1, (s - 3) / 0.6) * Math.PI)); if (ora(T + 3.05)) this.suono('balzo'); }
      if (s > 0.6 && s < 2.4) { const m = A.giunto('manoD'); E.x += (m[0] - 0.27 - E.giunto('testa')[0]) * (1 - Math.exp(-dt * 6)); A.guarda[1] = 0; E.mani[1] = { x: m[0] - 0.03, y: m[1] - 0.05, z: m[2], w: tra(s, 0.8, 1.2) * (1 - tra(s, 2.1, 2.4)) }; } else if (s < 2.5) E.mani[1] = null;
      kE = 7; kA = 5.5; B = 3.35;
      if (ora(T + 1.55)) { const m = A.giunto('manoD'); this.schizzi.fai('cuore', 3, m[0], m[1] + 0.1, cz, { lato: 0.16, vita: 1.2 }); this.suono('bacetto'); }
      this.inquadra(cx - 0.6 + tra(s, 2.2, 3.4) * 0.8, 1.1 + 0.35 * tra(s, 2.2, 3.4), cz + 4.1 - 0.7 * tra(s, 0.4, 1.6) + 1.3 * tra(s, 2.2, 3.2), cx, 0.98 + 0.3 * tra(s, 2.2, 3.4), cz, 36, 2.4, dt);
      this.dura = 7.7;
    } else if (this.id === 'fattoria') {
      // due passi di ballo e un casqué
      if (s < 0.35) { tmpE.copia(FIATONE).verso(RITTO, 0.5); } else if (s < 1.9) { const q = Math.sin((s - 0.35) * 8.1); tmpE.copia(TENDE).metti('cosciaS', -0.1, -0.9, -0.42 * q).metti('cosciaD', 0.1, -0.9, 0.42 * q); tmpA.copia(TENDE).metti('cosciaS', -0.1, -0.9, 0.42 * q).metti('cosciaD', 0.1, -0.9, -0.42 * q); const m = Math.sin((s - 0.35) * 4) * 0.012; E.x += m; A.x += m; } else { tmpE.copia(REGGE); tmpA.copia(CASQUE); }
      kE = kA = s < 1.9 ? 12 : 5; B = 2.6; if (s > 1.9) { const w = tra(s, 2, 2.6); this.posaMano(E, 1, A, 'vita', 0.02, -0.02, -0.13, w); this.posaMano(E, 0, A, 'collo', 0, -0.02, -0.1, w); this.posaMano(A, 0, E, 'collo', -0.09, 0.03, 0.12, w); }
      if (s < 1.9 && s > 0.3) this.cuoricini(dt, 0.2, cx + (Math.random() - 0.5) * 2, 1.7, 'nota');
      this.inquadra(cx + 0.9 - 1.2 * tra(s, 0.5, 4), 1.35 - 0.25 * tra(s, 1.9, 3), cz + 4.4 - 1.1 * tra(s, 1.5, 4), cx, 1.0, cz, 38, 2.2, dt);
    } else if (this.id === 'aeroporto') {
      // la solleva, girano, e il bacio arriva dall'alto
      const su = tra(s, 0.7, 1.35) * 0.5;
      A.terra = su > 0.02 ? 0 : 1; A.y = su;
      if (s < 0.6) { tmpE.copia(FIATONE).verso(TENDE, s / 0.6); tmpA.copia(TENDE); } else if (su > 0.02) { tmpE.copia(SOLLEVA); tmpA.copia(SOLLEVATA); } else { tmpE.copia(CINGE); tmpA.copia(PIEDINO); }
      const r = Math.sin(tra(s, 0.9, 2.4) * Math.PI) * 0.16; E.rollio = r; A.rollio = r;
      kE = 8; kA = 6; B = 2.3; { const w = tra(s, 0.7, 1.2); this.posaMano(E, 1, A, 'bacino', -0.02, 0.1, 0.13, w); this.posaMano(E, 0, A, 'bacino', -0.02, 0.1, -0.1, w); this.posaMano(A, 0, E, 'spallaD', -0.04, 0.03, 0.06, w); this.posaMano(A, 1, E, 'spallaS', -0.04, 0.03, 0, w); }
      if (ora(T + 0.9)) this.schizzi.fai('fiore', 14, cx, 2, cz, { sparso: 2.2, lato: 0.24, vita: 2.4, peso: 1 });
      this.inquadra(cx + 1.1 - 1.6 * tra(s, 0.6, 3.6), 1.2, cz + 4.6 - 0.6 * tra(s, 1.5, 4), cx, 1.2, cz, 39, 2.2, dt);
    } else {
      // sessanta chilometri: non hanno più fiato. Prima si siedono sulla fronte l'uno dell'altra, poi tutto il resto
      if (s < 1.6) { tmpE.copia(FIATONE); tmpA.copia(FIATONE); } else if (s < 3) { tmpE.copia(CUORE_MANO); tmpA.copia(CUORE_MANO); } else { tmpE.copia(CINGE); tmpA.copia(s > 4.4 ? PIEDINO : AL_COLLO); }
      kE = kA = 4; B = 3.7; this.dura = 8.9; vitaE = nucaA = tra(s, 3.1, 3.7); pari = 0;
      this.inquadra(cx, 1.36, cz + 5 - 1.2 * tra(s, 1.5, 6), cx, 1.08, cz, 37, 1.6, dt);
    }
    if (vitaE > 0) { this.posaMano(E, 1, A, 'vita', 0.06, 0.02, 0.12, vitaE); this.posaMano(E, 0, A, 'vita', 0.08, 0.08, -0.12, vitaE); }
    if (nucaA > 0) { this.posaMano(A, 0, E, 'collo', -0.12, -0.03, 0.12, nucaA); this.posaMano(A, 1, E, 'collo', -0.1, 0, -0.1, nucaA); }
    if (s > B) {
      const k = tra(s, B, B + 0.5), q = s - B, onda = Math.sin(q * 2.1), stringe = Math.max(0, Math.sin(q * 1.05)) ** 3, d = this.id === 'supermercato' ? 0.05 : 0.11;
      // insieme, dalla stessa parte: uno avanza, l'altra cede, e poi al contrario
      for (const [m, l] of [[tmpE, 1], [tmpA, -1]] as const) { m.d[OSSO.vita * 3 + 2] += (l * onda * d + 0.05 * stringe) * k; m.d[OSSO.torace * 3 + 2] += (l * onda * d * 0.6 + 0.08 * stringe) * k; m.d[OSSO.collo * 3] += Math.sin(q * 1.4 + 0.6) * 0.16 * k * l; m.h += 0.012 * Math.sin(q * 3.1) * k; }
      // il piedino alzato dondola, chi sta in aria sgambetta piano
      tmpA.d[OSSO.stincoS * 3 + 1] += Math.sin(q * 4.2) * 0.3 * k; if (this.id === 'ufficio' || this.id === 'aeroporto') { tmpA.d[OSSO.stincoD * 3 + 1] += Math.sin(q * 4.2 + 2) * 0.28 * k; if (this.id === 'ufficio') { tmpE.d[OSSO.stincoS * 3 + 1] += Math.sin(q * 3.6 + 1) * 0.26 * k; tmpE.d[OSSO.stincoD * 3 + 1] += Math.sin(q * 3.6 + 3) * 0.26 * k; } }
      if (this.id === 'supermercato') { eroe.corda![0] += onda * 0.12; E.rollio = onda * 0.05 * k; tmpE.d[OSSO.omeroS * 3 + 1] += onda * 0.3; tmpE.d[OSSO.omeroD * 3 + 1] -= onda * 0.3; }
      // la mano dietro la nuca accarezza
      if (A.mani[1] && nucaA > 0) A.mani[1].y += Math.sin(q * 2.6) * 0.05 * k;
    }
    // prima del bacio guardano un po' verso chi guarda, altrimenti di profilo la faccia non si vede
    tmpE.metti('guarda', 0.5, 0, -0.86); tmpA.metti('guarda', -0.5, 0, -0.86);
    E.passo(tmpE, dt, kE); A.passo(tmpA, dt, kA);
    const vicini = tra(s, this.id === 'aeroporto' ? 0.35 : B - 0.75, B);
    if (vicini > 0) this.unisci(vicini, dt, pari, this.id === 'aeroporto' ? 0.02 : undefined);
    this.vicino = tra(s, B - 0.55, B + 0.1) * (1 - tra(s, B + 1.5, B + 2.5));
    baciano(s > B - 0.2);
    this.finale = sat((s - B - 0.1) / 3.4) ** 0.8;
    // chi abbraccia sta sotto, chi è abbracciata sopra: due maniche non si mescolano mai. Il cuore fra le bocche lo disegna uno solo
    amata.davanti = 0.13; eroe.cuore = s > B ? Math.min(1, (s - B) * 5) * (1 + 0.35 * Math.max(0, 1 - (s - B) * 2.2)) : 0;
    if (ora(T + B + 0.75)) this.suono('applauso');
    if (ora(T + B)) { this.suono('bacio'); const h = this.labbra; for (const l of [-1, 1]) this.schizzi.fai('cuore', 6, h[0] + l * 0.55, h[1] + 0.25, cz - 0.6, { sparso: 1.5, lato: 0.27, vita: 2, v: v.set(l * 1.1, 1.1, 0).clone() }); }
    this.mondo = tra(s, B, B + 0.3) * (1 - 0.65 * tra(s, B + 2.6, B + 4));
    if (s > B) { this.cuoricini(dt, 0.42, this.labbra[0] + (Math.random() < 0.5 ? -0.6 : 0.6), this.labbra[1] + 0.2); if (s < B + 3.4) this.attorno(dt); }
  }

  // ---------------------------------------------------------------- sconfitta
  private nudo(dt: number, ora: (x: number) => boolean): void {
    const { E, t, eroe } = this, a = this.occhio.camera.aspect;
    eroe.visibile = true;
    // frena, si volta verso di noi, capisce, si copre, cerca un angolo dove sparire e non lo trova
    if (t < 0.7) {
      const u = 1 - (1 - t / 0.7) ** 2;
      E.z = this.da.z - 3.6 * u;
      E.y = Math.max(0, this.da.y - 5 * t * t);
      this.fase = (this.fase + (1 - t / 0.7) * dt * 2.6) % 1;
      E.passo(ripresa('corsa').a(this.fase, tmp).verso(RITTO, u), dt, 14);
      eroe.faccia = { occhi: 'aperti', bocca: 0.3, ciglia: 0.2 };
    } else if (t < 2.5) {
      E.imba += (Math.PI - E.imba) * (1 - Math.exp(-7 * dt));
      tmp.copia(t < 1.25 ? RITTO : VERGOGNA);
      if (t > 1.25) tmp.metti('collo', Math.sin(t * 6) * 0.12, 1, -0.05).metti('guarda', Math.sin(t * 3.1) * 0.5, 0, -0.9);
      E.passo(tmp, dt, t < 1.25 ? 8 : 15);
      eroe.faccia = t < 1.25 ? { occhi: 'aperti', bocca: 0, ciglia: 0 } : { occhi: 'spalancati', bocca: 0.9, ciglia: 0.9 };
    } else {
      // passettini laterali, dignitosissimi
      const via = Math.cos((t - 2.5) * 0.9 + 0.2) * (this.x0 > 0 ? 1 : -1), forza = Math.min(1, Math.abs(via) * 1.8), q = Math.sin(t * 17) * forza;
      E.x += via * dt * 0.62 * tra(t, 2.5, 3);
      tmp.copia(VERGOGNA).metti('cosciaS', -0.1 - 0.16 * q, -0.95, -0.24).metti('cosciaD', 0.1 - 0.16 * q, -0.95, -0.24).metti('guarda', Math.sin(t * 1.3) * 0.4, 0, -0.95);
      E.passo(tmp, dt, 14);
      eroe.faccia = { occhi: 'spalancati', bocca: 0.25, ciglia: 1 };
    }
    if (ora(1.22)) { this.suono('vergogna'); this.schizzi.fai('goccia', 5, E.x, 1.7, E.z, { sparso: 1.4, lato: 0.2, vita: 0.9, peso: 4 }); }
    eroe.censura = tra(t, 1.15, 1.6);
    this.inquadra(this.x0 * 0.9, 1.35, this.da.z - 3.6 + 3.5, this.x0, a < 1 ? 0.72 : 0.95, this.da.z - 3.6, 42, t < 0.7 ? 2.4 : 3.2, dt);
  }
}
const v = new THREE.Vector3(), tmp = new Posa(), tmpE = new Posa(), tmpA = new Posa();
const BRACCIA = ['omeroS', 'omeroD', 'avamS', 'avamD', 'manoS', 'manoD', 'collo'] as const;

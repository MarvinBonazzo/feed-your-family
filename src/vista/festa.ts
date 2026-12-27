/**
 * La festa: numeri che saltano, schizzi, scintille, gettoni, coriandoli. Cresce con la combo, sta ai lati e in alto, e si fa da parte quando arriva un disastro.
 * Due strati: quello attorno a chi vola (sotto l'uccello) e quello sul vetro (ai bordi dello schermo). Tutto da un foglio solo, in due colpi.
 */
import * as THREE from 'three/webgpu';
import { Penna, type P } from './penna';
import { Stuolo, foglioDi } from './stuolo';
import type { VermeTipo } from '../gioco/regole';
import type { V3 } from './tratti';

const NOMI = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9', '+', 'x', '!', 'stella', 'anello', 'scarabocchio', 'macchia1', 'macchia2', 'macchia3', 'goccia', 'riga', 'gettone', 'cuore', 'pum', 'nota', 'saetta', 'coriandolo', 'piuma', 'ricciolo', 'luce', 'fiore', 'corona', 'verme', 'fiocco', 'brace', 'raggio'] as const;
export type Figura = (typeof NOMI)[number];
const N = Object.fromEntries(NOMI.map((n, i) => [n, i])) as Record<Figura, number>;
/** bianco dove poi si colora, nero il contorno */
function figura(t: CanvasRenderingContext2D, i: number, n: number): void {
  const p = new Penna(t, i * 7 + 3, 7, '#17151a', 1.6), c = n / 2, nome = NOMI[i], F = '#ffffff';
  if (i < 13) { p.scritta(nome, c, n * 0.8, n * 0.86, { c: F, bordo: '#17151a', w: n * 0.15, centro: true, storta: 0.05 }); p.scritta(nome, c, n * 0.8, n * 0.86, { c: F, centro: true, storta: 0 }); return; }
  const raggi = (k: number, r1: number, r2: number, st = 0.12): P[] => Array.from({ length: k * 2 }, (_, j) => { const a = (j / (k * 2)) * 6.283 - 1.57 + (p.caso.n() - 0.5) * st, r = (j % 2 ? r2 : r1) * n; return [c + Math.cos(a) * r, c + Math.sin(a) * r] as P; });
  const macchia = (k: number, r: number): void => { const pp: P[] = Array.from({ length: k }, (_, j) => { const a = (j / k) * 6.283, q = r * n * (j % 2 ? 0.55 + p.caso.n() * 0.2 : 0.85 + p.caso.n() * 0.5); return [c + Math.cos(a) * q, c + Math.sin(a) * q] as P; }); p.pieno(pp, F, { morbido: true }); for (let j = 0; j < 9; j++) { const a = p.caso.n() * 6.283, q = n * (0.3 + p.caso.n() * 0.15); p.pieno(p.giro(c + Math.cos(a) * q, c + Math.sin(a) * q, n * (0.012 + p.caso.n() * 0.035)), F); } };
  switch (nome) {
    case 'stella': p.forma(raggi(5, 0.42, 0.18), F, { piatto: true, w: 9 }); break;
    case 'anello': p.tondo(c, c, n * 0.42, n * 0.42, { c: F, w: n * 0.055, doppio: true }); break;
    case 'scarabocchio': for (let j = 0; j < 3; j++) p.tondo(c + j * 2, c - j * 2, n * (0.34 + j * 0.035), n * (0.38 - j * 0.03), { c: F, w: n * 0.028 }); break;
    case 'macchia1': macchia(14, 0.3); break;
    case 'macchia2': macchia(18, 0.27); break;
    case 'macchia3': macchia(11, 0.32); break;
    case 'goccia': p.forma([[c, n * 0.12], [n * 0.68, n * 0.55], [c, n * 0.86], [n * 0.32, n * 0.55]], F, { piatto: true, morbido: true, w: 8 }); break;
    case 'riga': p.pieno([[n * 0.04, c], [n * 0.5, c - n * 0.06], [n * 0.97, c - n * 0.015], [n * 0.97, c + n * 0.02], [n * 0.5, c + n * 0.055]], F, { morbido: true }); break;
    case 'gettone': p.forma(p.giro(c, c, n * 0.36).slice(0, -1), F, { piatto: true, w: 9 }).tondo(c, c, n * 0.25, n * 0.25, { w: 4 }).morbida([[c - 15, c + 10], [c - 6, c - 8], [c + 4, c + 9], [c + 15, c - 7]], { w: 9 }); break;
    case 'cuore': p.forma([[c, n * 0.86], [n * 0.12, n * 0.46], [n * 0.2, n * 0.18], [n * 0.4, n * 0.16], [c, n * 0.34], [n * 0.6, n * 0.16], [n * 0.8, n * 0.18], [n * 0.88, n * 0.46]], F, { piatto: true, morbido: true, w: 9 }); break;
    case 'pum': p.forma(raggi(9, 0.46, 0.27, 0.3), F, { piatto: true, w: 9 }); break;
    case 'nota': p.pieno(p.giro(n * 0.36, n * 0.72, n * 0.15, n * 0.12), F).tondo(n * 0.36, n * 0.72, n * 0.15, n * 0.12, { w: 6 }).linea([[n * 0.5, n * 0.7], [n * 0.52, n * 0.18], [n * 0.76, n * 0.3]], { w: 11 }); break;
    case 'saetta': p.forma([[n * 0.58, n * 0.06], [n * 0.26, n * 0.54], [n * 0.47, n * 0.53], [n * 0.36, n * 0.94], [n * 0.76, n * 0.4], [n * 0.54, n * 0.42]], F, { piatto: true, w: 8 }); break;
    case 'coriandolo': p.pieno([[n * 0.3, n * 0.16], [n * 0.66, n * 0.3], [n * 0.7, n * 0.84], [n * 0.34, n * 0.68]], F); break;
    case 'piuma': p.forma([[n * 0.2, n * 0.9], [n * 0.26, n * 0.5], [n * 0.6, n * 0.12], [n * 0.84, n * 0.1], [n * 0.76, n * 0.42], [n * 0.44, n * 0.72]], F, { piatto: true, morbido: true, w: 6 }).linea([[n * 0.16, n * 0.94], [n * 0.7, n * 0.24]], { w: 5 }); break;
    case 'ricciolo': p.morbida([[n * 0.1, n * 0.6], [n * 0.4, n * 0.75], [n * 0.66, n * 0.5], [n * 0.5, n * 0.3], [n * 0.36, n * 0.46], [n * 0.6, n * 0.64], [n * 0.92, n * 0.4]], { c: F, w: 13 }); break;
    case 'luce': { const g = t.createRadialGradient(c, c, 0, c, c, c * 0.96); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.25, 'rgba(255,255,255,.55)'); g.addColorStop(1, 'rgba(255,255,255,0)'); t.fillStyle = g; t.fillRect(0, 0, n, n); break; }
    case 'fiore': for (let j = 0; j < 5; j++) { const a = (j / 5) * 6.283; p.forma(p.giro(c + Math.cos(a) * n * 0.21, c + Math.sin(a) * n * 0.21, n * 0.16).slice(0, -1), F, { piatto: true, w: 6 }); } p.pieno(p.giro(c, c, n * 0.11), '#ffd23d').tondo(c, c, n * 0.11, n * 0.11, { w: 5 }); break;
    case 'corona': p.forma([[n * 0.14, n * 0.8], [n * 0.1, n * 0.28], [n * 0.33, n * 0.52], [c, n * 0.16], [n * 0.67, n * 0.52], [n * 0.9, n * 0.28], [n * 0.86, n * 0.8]], F, { piatto: true, w: 9 }); break;
    case 'verme': { const pp: P[] = [[n * 0.12, n * 0.6], [n * 0.3, n * 0.42], [n * 0.5, n * 0.6], [n * 0.7, n * 0.44], [n * 0.86, n * 0.5]]; p.morbida(pp, { w: n * 0.27 }).morbida(pp, { c: F, w: n * 0.17 }); p.pieno(p.giro(n * 0.84, n * 0.45, 5), '#17151a'); break; }
    case 'fiocco': for (let j = 0; j < 3; j++) { const a = (j / 3) * 3.1416, x = Math.cos(a) * n * 0.4, y = Math.sin(a) * n * 0.4; p.linea([[c - x, c - y], [c + x, c + y]], { c: F, w: 11 }); } break;
    case 'brace': { const g = t.createRadialGradient(c, c, 0, c, c, c * 0.5); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.5, 'rgba(255,255,255,1)'); g.addColorStop(1, 'rgba(255,255,255,0)'); t.fillStyle = g; t.fillRect(0, 0, n, n); break; }
    case 'raggio': p.pieno([[c - n * 0.03, n * 0.98], [n * 0.2, n * 0.02], [n * 0.8, n * 0.02], [c + n * 0.03, n * 0.98]], F); break;
  }
}
interface Pezzo { f: number; vetro: boolean; x: number; y: number; z: number; vx: number; vy: number; vz: number; g: number; freno: number; rot: number; vr: number; w: number; cresce: number; t: number; dura: number; c: V3; a: number; somma: number; dx: number; larga: number; salta: boolean; segue: boolean }
export const FESTOSI: readonly V3[] = [[1, 0.3, 0.42], [1, 0.72, 0.12], [0.2, 0.78, 0.48], [0.18, 0.56, 0.95], [0.66, 0.36, 0.95], [1, 0.45, 0.12]];
const OCRA: V3 = [1, 0.78, 0.16], ROSA: V3 = [1, 0.5, 0.62], BIANCO: V3 = [1, 1, 1];
const caso = Math.random, fra = (a: number, b: number): number => a + (b - a) * caso(), scegli = <T,>(v: readonly T[]): T => v[Math.floor(caso() * v.length)];

export class Festa {
  readonly gruppo = new THREE.Group();
  private sotto: Stuolo;
  private vetro: Stuolo;
  private cella: (i: number) => readonly [number, number, number, number];
  private vivi: Pezzo[] = [];
  private morti: Pezzo[] = [];
  /** 0 = festa piena, 1 = silenzio: sale quando c'è da guardare la strada */
  quieto = 0;
  /** 0..1: quanta roba */
  forza = 1;
  /** impostazione: meno roba e niente lampi */
  set calmo(si: boolean) { this.forza = si ? 0.35 : 1; }
  private e = new THREE.Vector3();
  private rit = 0;
  private lungaVerticale = false;
  constructor(readonly tetto = 520) {
    const f = foglioDi(128, 8, NOMI.length, figura); this.cella = f.cella; f.tex.generateMipmaps = true;
    this.sotto = new Stuolo(tetto, f.tex, { ordine: 3, luce: false }); this.vetro = new Stuolo(tetto, f.tex, { ordine: 60, profondita: false, luce: false });
    this.gruppo.add(this.sotto.mesh, this.vetro.mesh);
  }
  azzera(): void { this.morti.push(...this.vivi); this.vivi.length = 0; this.quieto = 0; this.conto.t = 9; this.conto.pezzi.length = 0; }
  get quanti(): number { return this.vivi.length; }
  private n(f: Figura, x: number, y: number, z: number, w: number, dura: number, c: V3, o: Partial<Omit<Pezzo, 'f' | 'x' | 'y' | 'z' | 'w' | 'dura' | 'c' | 't'>> = {}): Pezzo | null {
    if (this.vivi.length >= this.tetto) return null;
    const q = this.morti.pop() ?? ({} as Pezzo);
    q.f = N[f]; q.x = x; q.y = y; q.z = z; q.w = w; q.dura = dura; q.c = c; q.t = 0; q.vetro = !!o.vetro; q.vx = o.vx ?? 0; q.vy = o.vy ?? 0; q.vz = o.vz ?? 0; q.g = o.g ?? 0; q.freno = o.freno ?? 0; q.rot = o.rot ?? 0; q.vr = o.vr ?? 0; q.cresce = o.cresce ?? 0; q.a = o.a ?? 1; q.somma = o.somma ?? 0; q.dx = o.dx ?? 0; q.larga = o.larga ?? 1; q.salta = o.salta ?? false; q.segue = o.segue ?? false;
    this.vivi.push(q); return q;
  }
  /** dov'è chi vola: i numeri gli restano accanto */
  dove: V3 = [0, 0, 0];
  /** quanto è larga mezza inquadratura dove sta chi vola, e dove ci sta lui (-1..1) */
  private mezza = 9;
  private qui = 0;
  /** dall'obiettivo verso chi vola */
  private oltre: V3 = [0, 0, -1];
  private conto = { n: 0, t: 9, lato: 1, w: 0, c: BIANCO as V3, pezzi: [] as Pezzo[] };
  /** Punti presi: un numero solo che cresce, di fianco e un po' dietro a chi vola, dove non copre niente. `forza` 0..1 = quanto è grosso il colpo */
  private punti(n: number, lato: number, c: V3, forza: number): void {
    const k = this.conto, ancora = k.t < 0.75;
    for (const q of k.pezzi) if (q.segue) q.t = q.dura;
    if (!ancora) { k.n = 0; k.w = 0; k.c = c; k.lato = lato > 0 ? 1 : -1; if (this.qui * k.lato > (this.lungaVerticale ? 0.04 : 0.3)) k.lato = -k.lato; }
    k.n += n; k.t = 0; if (forza >= k.w) { k.w = forza; k.c = c; }
    // tutto intero, da subito, e sempre dentro allo schermo
    const s = '+' + Math.round(k.n), posto = this.mezza * (1 - this.qui * k.lato) - 1.35, w = Math.min(0.34 + 0.26 * k.w, Math.max(0.3, posto / (0.62 * s.length + 0.3))); k.pezzi.length = 0;
    for (let i = 0; i < s.length; i++) { const q = this.n(s[i] as Figura, k.lato * (1.25 + w * 0.31 * s.length), -0.42 + w * 0.3, 0.9, w, 0.95, k.c, { vy: 0.2, dx: (i - (s.length - 1) / 2) * 0.62, rot: fra(-0.1, 0.1), salta: true, segue: true }); if (q) { q.t = ancora ? 0.1 : 0.02; k.pezzi.push(q); } }
  }
  /** un numero disegnato: ogni cifra salta per conto suo, un attimo dopo la precedente */
  numero(n: number, x: number, y: number, z: number, w: number, c: V3, o: { piu?: boolean; vetro?: boolean; dura?: number; vx?: number; vy?: number } = {}): void {
    const s = (o.piu === false ? '' : '+') + Math.round(n); for (let i = 0; i < s.length; i++) { const q = this.n(s[i] as Figura, x, y, z, w, o.dura ?? 0.95, c, { vetro: o.vetro, vx: o.vx ?? 0, vy: o.vy ?? 1.7, g: 1.6, freno: 1.4, dx: (i - (s.length - 1) / 2) * 0.62, rot: fra(-0.12, 0.12), salta: true }); if (q) q.t = -i * 0.03; }
  }
  // ---------------------------------------------------------------- quello che succede
  /** un verme è arrivato al becco */
  verme(tipo: VermeTipo, x: number, y: number, z: number, punti: number): void {
    const c: V3 = tipo === 'dorato' ? OCRA : tipo === 'curativo' ? [0.35, 0.85, 0.5] : tipo === 'gigante' ? [0.72, 0.5, 1] : ROSA, raro = tipo !== 'verme', k = 1 - this.quieto * 0.6;
    for (let i = 0; i < (raro ? 14 : 3) * k; i++) { const a = fra(0, 6.283), v = fra(1.6, raro ? 6 : 3.4); this.n(raro ? scegli(['stella', 'stella', 'coriandolo']) : 'riga', x, y, z, raro ? fra(0.16, 0.34) : 0.32, fra(0.28, raro ? 0.8 : 0.42), c, { vx: Math.cos(a) * v, vy: Math.sin(a) * v, vz: fra(-1, 1), freno: 3, rot: raro ? a : a, vr: raro ? fra(-6, 6) : 0, larga: raro ? 1 : 1.4 }); }
    if (raro) this.n('anello', x, y, z, 0.6, 0.36, c, { cresce: 1.7, a: 0.5 });
    if (raro) { this.punti(punti, x > 0 ? -1 : 1, c, 0.8); this.n('luce', x, y, z, 1.4, 0.4, c, { cresce: 1.2, somma: 1, a: 0.7 }); if (tipo === 'dorato') this.pioggia('gettone', 16, OCRA); }
    else this.punti(punti, 1, c, 0);
  }
  /** figurine che cadono dalla scia */
  semina(f: Figura, p: V3, colori: readonly V3[]): void { this.n(f, p[0] + fra(-0.3, 0.3), p[1] - 0.1, p[2] + 0.3, fra(0.16, 0.3), 1, f === 'gettone' ? OCRA : scegli(colori), { vy: fra(-0.6, 0.7), vz: 5, vx: fra(-0.6, 0.6), vr: fra(-5, 5), rot: fra(0, 6) }); }
  /** schizzi d'inchiostro dal lato da cui è passato il pericolo */
  schivata(lato: number, quanto: number, p: V3, punti: number, colori: readonly V3[]): void {
    const perfetta = quanto >= 1.3, k = 1 - this.quieto * 0.5, [x, y, z] = p;
    for (let i = 0; i < (perfetta ? 16 : 6) * k; i++) { const a = (lato > 0 ? 3.14 : 0) + fra(-0.9, 0.9), v = fra(2, perfetta ? 9 : 5); this.n('riga', x - lato * 0.3, y + fra(-0.2, 0.3), z, fra(0.35, perfetta ? 0.9 : 0.6), fra(0.2, 0.42), scegli(colori), { vx: Math.cos(a) * v, vy: Math.sin(a) * v + 0.6, vz: fra(0, 2), freno: 4, rot: a, larga: 1.5 }); }
    if (perfetta) {
      for (let i = 0; i < 7 * k; i++) { const a = fra(0, 6.283), r = fra(0.7, 2.2); this.n(scegli(['macchia1', 'macchia2', 'macchia3']), x - lato * r * 0.9, y + Math.sin(a) * r * 0.7 - 0.2, z + fra(0, 1.4), fra(0.35, 1.05), fra(0.55, 0.95), scegli(colori), { rot: a, vx: -lato * fra(0.4, 1.6), g: 1.3, cresce: 0.28, a: 0.92 }); }
      this.n('anello', x, y, z, 0.5, 0.22, colori[0], { cresce: 1.1, a: 0.4 }); this.n('luce', x, y, z, 1.6, 0.2, BIANCO, { cresce: 1, somma: 1, a: 0.4 * this.forza });
      for (let i = 0; i < 9 * k; i++) this.n('stella', x, y, z, fra(0.16, 0.36), fra(0.5, 0.95), scegli(FESTOSI), { vx: fra(-5, 5), vy: fra(1, 6), vz: fra(-1, 2), g: 9, vr: fra(-9, 9) });
    }
    this.punti(punti, lato, perfetta ? colori[0] : BIANCO, perfetta ? 1 : 0.35);
  }
  /** una combo con nome: gli angoli in alto esplodono */
  combo(forza: number): void {
    for (const l of [-1, 1]) { for (let i = 0; i < 18 * forza * (1 - this.quieto * 0.5); i++) this.n(scegli(['coriandolo', 'stella', 'coriandolo', 'gettone', 'ricciolo']), l * 1.02, fra(0.1, 0.5), 0, fra(0.03, 0.065), fra(0.9, 1.7), scegli(FESTOSI), { vetro: true, vx: -l * fra(0.2, 0.9), vy: fra(0.3, 1.5), g: 1.9, freno: 0.8, vr: fra(-9, 9), rot: fra(0, 6) }); this.scoppio(l, forza); }
  }
  /** lo scoppio di lato non è mai lo stesso: piccolo un fiore o una nota, grosso un botto con le sue scintille */
  private scoppio(l: number, forza: number): void {
    const f: Figura = forza < 0.7 ? scegli(['fiore', 'nota', 'ricciolo']) : forza < 1.1 ? scegli(['stella', 'cuore', 'gettone']) : 'pum', c = f === 'pum' || f === 'gettone' ? OCRA : scegli(FESTOSI), y = fra(0.36, 0.6);
    this.n(f, l * fra(0.8, 0.9), y, 0, 0.05 + 0.03 * forza, 0.32 + 0.2 * forza, c, { vetro: true, cresce: 0.7 * forza, a: 0.9, rot: fra(-0.5, 0.5), vr: f === 'pum' ? 0 : l * 3, salta: f !== 'pum' });
    if (forza > 1.1) for (let i = 0; i < 9; i++) { const a = (i / 9) * 6.283; this.n('riga', l * 0.86, y, 0, 0.05, 0.4, scegli(FESTOSI), { vetro: true, vx: Math.cos(a) * 0.5, vy: Math.sin(a) * 0.9, freno: 2, rot: a, larga: 1.6 }); }
  }
  pioggia(f: Figura, n: number, c?: V3): void { for (let i = 0; i < n * (1 - this.quieto * 0.6); i++) { const l = caso() < 0.5 ? -1 : 1, q = this.n(f, l * fra(0.5, 1), 1.12, 0, fra(0.045, 0.085), 1.5, c ?? scegli(FESTOSI), { vetro: true, vy: fra(-0.5, 0), g: 1.7, vr: fra(-6, 6), rot: fra(0, 6) }); if (q) q.t = -fra(0, 0.5); } }
  colpo(c: V3, p: V3): void {
    // lo scoppio sta dietro a chi vola, mai sopra: quello che fa ridere è la sua faccia, cioè le sue ali
    const [x, y, z] = p, [ox, oy, oz] = this.oltre, D = 1.5; this.n('pum', x + ox * D, y + oy * D + 0.1, z + oz * D, 1.7, 0.4, BIANCO, { cresce: 1.5, rot: fra(0, 6) });
    for (let i = 0; i < 5; i++) { const a = (i / 5) * 6.283; this.n(i % 2 ? 'ricciolo' : 'stella', x + Math.cos(a) * 0.7, y + 0.95 + Math.sin(a) * 0.16, z, 0.3, 0.8, i % 2 ? c : OCRA, { vx: -Math.sin(a) * 1.5, vy: 0.25, vr: 5, freno: 0.5 }); }
    for (let i = 0; i < 12; i++) { const a = fra(0, 6.283), v = fra(3, 8); this.n(i % 3 ? 'goccia' : 'piuma', x, y, z, fra(0.18, 0.38), fra(0.5, 1), i % 3 ? c : [0.25, 0.23, 0.28], { vx: Math.cos(a) * v, vy: Math.sin(a) * v, vz: fra(0, 3), g: 9, freno: 1.2, vr: fra(-8, 8), rot: a }); }
  }
  /** i vermi che cadono di mano */
  persi(n: number, p: V3): void { for (let i = 0; i < Math.min(16, n); i++) this.n('verme', p[0], p[1] - 0.2, p[2], 0.42, 1.1, ROSA, { vx: fra(-4.5, 4.5), vy: fra(2, 6.5), vz: fra(0, 5), g: 13, vr: fra(-9, 9) }); }
  cura(p: V3): void { for (let i = 0; i < 8; i++) { const q = this.n('cuore', p[0] + fra(-0.9, 0.9), p[1] + fra(-0.3, 0.3), p[2], fra(0.18, 0.34), 0.9, [1, 0.32, 0.42], { vy: fra(1.4, 2.6), vx: fra(-0.5, 0.5), rot: fra(-0.3, 0.3) }); if (q) q.t = -i * 0.05; } this.n('luce', p[0], p[1], p[2], 2.4, 0.5, [0.4, 1, 0.55], { somma: 1, a: 0.5 }); }
  /** un potere nuovo: raggi e anelli da chi vola */
  potere(c: V3, p: V3, fuso: boolean): void {
    const [x, y, z] = p; for (let i = 0; i < (fuso ? 3 : 1); i++) { const q = this.n('anello', x, y, z, 0.45, 0.5, i % 2 ? BIANCO : c, { cresce: 2.6 + i * 1.3, a: 0.55 }); if (q) q.t = -i * 0.09; }
    for (let i = 0; i < (fuso ? 40 : 20); i++) { const a = (i / (fuso ? 40 : 20)) * 6.283, v = fra(4, fuso ? 11 : 7); this.n(scegli(['stella', 'riga', 'coriandolo']), x, y, z, fra(0.2, 0.45), fra(0.5, 1.1), scegli([c, c, BIANCO, scegli(FESTOSI)]), { vx: Math.cos(a) * v, vy: Math.sin(a) * v, vz: fra(-1, 1), freno: 2.4, rot: a, g: 1.5 }); }
    this.n('luce', x, y, z, 4, 0.5, c, { cresce: 2, somma: 1, a: 0.7 * this.forza }); if (fuso) { this.combo(1.4); this.pioggia('stella', 24); }
  }
  onda(c: V3, p: V3): void { for (let i = 0; i < 2; i++) { const q = this.n('anello', p[0], p[1], p[2], 0.5, 0.5, c, { cresce: 3.4, a: 0.5 }); if (q) q.t = -i * 0.1; } }
  // ---------------------------------------------------------------- ogni fotogramma
  /** `calore` = quanto è alta la combo, 0..1 */
  aggiorna(camera: THREE.PerspectiveCamera, dt: number, calore: number, danger: number): void {
    const { sotto, vetro, e } = this, m = camera.matrixWorld.elements, D = 3, ty = Math.tan((camera.fov * Math.PI) / 360) * D, tx = ty * camera.aspect;
    { const [x, y, z] = this.dove, ax = x - m[12], ay = y - m[13], az = z - m[14], l = Math.hypot(ax, ay, az) || 1, dd = Math.max(1, -(ax * m[8] + ay * m[9] + az * m[10])), k = dd * Math.tan((camera.fov * Math.PI) / 360) * camera.aspect; this.oltre = [ax / l, ay / l, az / l]; this.mezza = k; this.qui = Math.max(-1, Math.min(1, (ax * m[0] + ay * m[1] + az * m[2]) / k)); }
    this.lungaVerticale = camera.aspect < 0.8; this.quieto += (danger - this.quieto) * Math.min(1, dt * 5);
    // la festa di fondo: più è alta la combo più i bordi si riempiono
    this.rit += dt * calore * 26 * this.forza * (1 - this.quieto * 0.75);
    while (this.rit > 1) {
      this.rit--; const l = caso() < 0.5 ? -1 : 1, orlo = this.lungaVerticale ? fra(0.72, 1.02) : fra(0.62, 1.02);
      if (calore > 0.55 && caso() < 0.45) this.n(calore > 0.8 && caso() < 0.5 ? 'gettone' : 'coriandolo', l * fra(this.lungaVerticale ? 0.35 : 0.45, 1), 1.1, 0, fra(0.026, 0.05), 1.7, calore > 0.8 ? OCRA : scegli(FESTOSI), { vetro: true, vy: fra(-0.5, -0.1), vx: fra(-0.1, 0.1), g: 0.8, vr: fra(-8, 8), rot: fra(0, 6) });
      else this.n(scegli(['stella', 'nota', 'riga', 'fiore', 'stella']), l * orlo, fra(-0.9, 0.2), 0, fra(0.022, 0.045), fra(0.7, 1.2), scegli(FESTOSI), { vetro: true, vy: fra(0.4, 0.9), vx: -l * fra(0, 0.12), vr: fra(-3, 3), rot: fra(-0.5, 0.5), a: 0.9 });
    }
    sotto.inizia(); vetro.inizia(); let j = 0; this.conto.t += dt;
    for (const q of this.vivi) {
      q.t += dt; if (q.t >= q.dura) { this.morti.push(q); continue; } this.vivi[j++] = q; if (q.t < 0) continue;
      const fr = Math.exp(-q.freno * dt); q.vx *= fr; q.vy = q.vy * fr - q.g * dt; q.vz *= fr; q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt; q.rot += q.vr * dt;
      const u = q.t / q.dura, k = q.salta ? (u < 0.16 ? 1.45 * Math.sin((u / 0.16) * 1.9) : 1 + 0.35 * Math.exp(-(u - 0.16) * 14)) : 1, w = (q.w + q.cresce * (q.vetro ? 0.1 : 1) * (1 - (1 - u) * (1 - u)) * (q.cresce ? 1 : 0)) * k * (q.cresce ? 1 : u < 0.1 ? 0.4 + u * 6 : 1), a = q.a * (u > 0.65 ? (1 - u) / 0.35 : 1) * (q.vetro ? 1 - this.quieto * 0.6 : 1), [cu, cv, du, dv] = this.cella(q.f);
      let ww = w, x = q.x, y = q.y, z = q.z; if (q.segue) { x += this.dove[0]; y += this.dove[1]; z += this.dove[2]; }
      if (q.vetro) { const X = q.x * tx, Y = q.y * ty; ww = w * ty * 2; x = m[12] - m[8] * D + m[0] * X + m[4] * Y; y = m[13] - m[9] * D + m[1] * X + m[5] * Y; z = m[14] - m[10] * D + m[2] * X + m[6] * Y; }
      if (q.dx) { x += m[0] * q.dx * ww; y += m[1] * q.dx * ww; z += m[2] * q.dx * ww; }
      e.set(x, y, z); (q.vetro ? vetro : sotto).metti(x, y, z, ww * q.larga, ww, q.rot, cu, cv, du, dv, q.c[0], q.c[1], q.c[2], a, q.somma, 0);
    }
    this.vivi.length = j; sotto.fine(); vetro.fine();
  }
  libera(): void { this.sotto.libera(); this.vetro.libera(); this.sotto.tex.dispose(); }
}

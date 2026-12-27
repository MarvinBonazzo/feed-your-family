/**
 * Il nido: sempre in un posto dove nessuno metterebbe su casa. Ci abitano chi aspetta e tre piccoli: uno ha fame da sempre, uno pensa, uno ha un po' paura.
 * Chi arriva li sfama becco contro becco; chi non mangia resta a guardare. Poi si apre il forziere.
 */
import * as THREE from 'three/webgpu';
import type { Ambiente } from '../gioco/livelli';
import { Foglio, INK } from './mondo/foglio';
import type { Lingua } from './mondo/tipi';
import { Stuolo } from './stuolo';
import type { Tratti, V3 } from './tratti';
import { Uccello, type Aspetto } from './uccello';
import type { Vermi } from './vermi';
import type { Festa } from './festa';
import { Ago } from './ago';
import { capo, type Capo } from './vestiti';
import { via } from './via';

const { sin, cos, min, max, abs, floor, PI } = Math;
const liscio = (a: number, b: number, x: number): number => { const u = min(1, max(0, (x - a) / (b - a))); return u * u * (3 - 2 * u); };
interface Posto { w: number; h: number; /** quanto è alto il nido */ su: number; onda(t: number): [x: number, y: number, gira: number]; disegna(f: Foglio): void }
// i cartelli stanno bassi e di fianco: sopra ci sono le ali di chi abita qui
const PAROLE: Record<Lingua, Record<string, string>> = {
  it: { terra: 'CASA DOLCE|CREPA', mare: 'VISTA|MARE', vulcano: 'TENERE|AL CALDO', ghiaccio: 'CHIUDERE|LA PORTA', cielo: 'ZONA|TRANQUILLA', spazio: 'DIVIETO|DI SOSTA' },
  en: { terra: 'HOME SWEET|CRACK', mare: 'SEA|VIEW', vulcano: 'KEEP|WARM', ghiaccio: 'SHUT|THE DOOR', cielo: 'QUIET|AREA', spazio: 'NO|PARKING' },
};
/** sul telefono in piedi ai lati non c'è posto: il cartello si infila sotto al nido */
const STRETTO = (): boolean => innerWidth < innerHeight * 0.9;
const cartello = (f: Foglio, id: string, x0: number, y0: number, w = 40): void => { const s = STRETTO(), x = x0 + (s ? 17 : 0), y = y0 + (s ? 9 : 0); f.l([x, y + 24, x + 1, y + 58], { w: 1.4, c: '#9c6b3f' }).r(x - w / 2, y, w, 26, '#ffffff', { piatto: true }).t(id, x, y + 12, 9, INK, w - 6); };
export const POSTI: Record<Ambiente, Posto> = {
  // una poltrona rimasta in bilico su un sasso spaccato in due
  terra: { w: 6.6, h: 4.2, su: 2.35, onda: (t) => [sin(t * 31) * 0.02 * max(0, sin(t * 0.8)), abs(sin(t * 17)) * 0.03 * max(0, sin(t * 0.8)), sin(t * 1.1) * 0.02], disegna: (f) => {
    f.f([20, 98, 34, 74, 66, 70, 74, 84, 78, 98], '#cfc4b6').f([84, 98, 86, 82, 96, 72, 124, 76, 142, 98], '#bfb2a2').m([75, 72, 80, 84, 77, 92, 82, 99], { w: 1.8 });
    f.fm([40, 44, 36, 14, 46, 4, 112, 4, 122, 14, 118, 44], '#c9603a').fm([26, 40, 40, 34, 46, 44, 46, 74, 30, 74], '#d8743a').fm([132, 40, 118, 34, 112, 44, 112, 74, 128, 74], '#d8743a').r(44, 46, 70, 18, '#e08a4a').r(42, 62, 74, 12, '#c9603a').l([50, 74, 48, 82]).l([108, 74, 111, 80]).x(60, 20, 2).x(79, 19, 2).x(98, 20, 2); cartello(f, 'terra', 18, 47, 34);
  } },
  // una vasca da bagno alla deriva, con la doccia
  mare: { w: 6.8, h: 4.4, su: 2.0, onda: (t) => [sin(t * 0.9) * 0.16, sin(t * 1.5) * 0.17, sin(t * 1.2) * 0.07], disegna: (f) => {
    f.m([124, 58, 126, 10, 112, 3, 101, 10], { w: 1.8, c: '#8a8f9a' }).f([94, 11, 108, 9, 110, 17, 92, 18], '#c9ced6').l([96, 21, 94, 29], { c: '#6fb7dd' }).l([101, 21, 101, 31], { c: '#6fb7dd' }).l([106, 21, 108, 28], { c: '#6fb7dd' });
    f.fm([14, 58, 142, 56, 136, 82, 118, 94, 40, 95, 20, 84], '#ffffff').m([10, 57, 40, 60, 90, 56, 147, 57], { w: 2.4 }).m([34, 95, 28, 99, 36, 100]).m([116, 94, 124, 99, 114, 100]).m([0, 92, 14, 87, 26, 94, 40, 88, 56, 95, 72, 88, 88, 95, 104, 88, 120, 95, 136, 88, 154, 93], { c: '#3f8fc9', w: 2.4 }).fm([126, 52, 134, 44, 146, 46, 148, 53, 138, 56], '#ffd23d').x(142, 48, 1.4).l([148, 49, 154, 51], { c: '#e8902a', w: 2 }); cartello(f, 'mare', 23, 57, 34);
  } },
  // una padella sul bordo di un cratere acceso
  vulcano: { w: 7.2, h: 4.4, su: 2.35, onda: (t) => [0, abs(sin(t * 6)) * 0.025, sin(t * 6) * 0.012], disegna: (f) => {
    f.f([6, 99, 36, 62, 60, 58, 100, 58, 124, 64, 156, 99], '#d9cdd6').fm([42, 62, 60, 56, 100, 56, 118, 62, 104, 70, 90, 64, 80, 78, 68, 66, 54, 72], '#ff8a3a').m([80, 78, 76, 90, 84, 99], { c: '#ff6a2a', w: 2.4 });
    f.fm([34, 42, 128, 42, 120, 56, 42, 56], '#3f3a48').l([128, 46, 162, 36], { w: 3.4 }).m([50, 38, 46, 30, 52, 24], { c: '#a9a2b2' }).m([112, 38, 118, 30, 111, 22], { c: '#a9a2b2' }).m([64, 60, 68, 50, 72, 58, 78, 47, 84, 58, 90, 50, 95, 60], { c: '#ff6a2a', w: 2 }); cartello(f, 'vulcano', 25, 52, 35);
  } },
  // un frigorifero aperto in mezzo ai ghiacci, che è il posto più caldo
  ghiaccio: { w: 6.4, h: 4.6, su: 2.5, onda: (t) => [sin(t * 24) * 0.012, 0, sin(t * 0.8) * 0.018], disegna: (f) => {
    f.fm([4, 99, 20, 88, 60, 92, 100, 87, 136, 99], '#dcecf7').r(36, 46, 66, 48, '#f3f7fa').r(42, 52, 54, 17, '#cfe6f3').r(42, 72, 54, 17, '#cfe6f3').f([36, 46, 14, 40, 12, 90, 36, 94], '#e4eef5').l([18, 60, 18, 72], { w: 2.2 }).r(46, 57, 9, 12, '#ffd23d').o(66, 63, 5, 6, '#e2574a').r(78, 58, 10, 11, '#8fce7a').m([46, 87, 56, 78, 66, 87], { c: '#e8902a', w: 1.8 }).r(74, 79, 16, 9, '#ffffff').m([36, 46, 40, 54, 44, 47, 50, 57, 55, 47, 62, 53, 68, 47, 76, 58, 82, 47, 90, 53, 102, 46], { c: '#9fd3ee', w: 1.6 }); f.r(1, 55, 35, 25, '#ffffff', { piatto: true }).t('ghiaccio', 18, 66, 9, INK, 30).l([15, 53, 21, 57], { w: 2.6, c: '#ffd23d' });
  } },
  // in cima a un parafulmine, sopra un tetto che nessuno ha chiesto
  cielo: { w: 6.6, h: 5.4, su: 3.1, onda: (t) => [sin(t * 1.3) * 0.12, 0, sin(t * 1.3) * 0.06], disegna: (f) => {
    f.f([18, 99, 34, 72, 90, 72, 106, 99], '#d8604a').l([28, 82, 96, 82], { w: 0.8 }).l([24, 90, 100, 90], { w: 0.8 }).r(76, 58, 12, 18, '#c9a48a').l([61, 72, 61, 42], { w: 2.6, c: '#8a8f9a' }).l([40, 48, 82, 48], { w: 2, c: '#8a8f9a' }).f([32, 48, 42, 43, 42, 53], '#ffd23d').segno('N', 50, 58, 9).segno('?', 72, 58, 9).f([98, 14, 86, 34, 94, 34, 86, 52, 106, 28, 97, 28, 106, 14], '#ffd84d'); cartello(f, 'cielo', 18, 46, 34);
  } },
  // un'astronave parcheggiata male su un sasso
  spazio: { w: 7, h: 4.4, su: 2.15, onda: (t) => [sin(t * 0.5) * 0.2, sin(t * 0.7) * 0.22, sin(t * 0.4) * 0.09], disegna: (f) => {
    f.fm([30, 90, 60, 82, 110, 84, 134, 92, 118, 99, 50, 99], '#b9b2c9').o(64, 92, 5, 2.4).o(98, 91, 7, 3).l([54, 74, 44, 90], { w: 1.8 }).l([104, 74, 114, 90], { w: 1.8 }).l([79, 76, 79, 86], { w: 1.8 });
    f.fm([14, 64, 50, 52, 110, 52, 146, 64, 112, 76, 48, 76], '#9fd0c4').o(40, 65, 4, 3, '#ffd23d').o(62, 68, 4, 3, '#ff8fa8').o(86, 69, 4, 3, '#ffd23d').o(108, 67, 4, 3, '#ff8fa8').o(126, 64, 3, 2.4, '#ffd23d').m([132, 58, 142, 40, 138, 32], { w: 1.2 }).o(138, 29, 3, 3, '#e2334a').r(70, 78, 18, 7, '#ffffff', { piatto: true }).l([73, 82, 85, 81], { w: 0.7 }); cartello(f, 'spazio', 22, 56, 34);
  } },
};
const forziere = (f: Foglio, aperto: boolean): void => {
  if (aperto) f.fm([12, 44, 10, 10, 24, 2, 100, 2, 114, 10, 112, 44], '#8a5a3a').fm([18, 48, 30, 34, 44, 40, 58, 28, 74, 38, 90, 32, 106, 48], '#ffd23d').o(40, 40, 6, 6, '#ffe98a').o(76, 40, 6, 6, '#ffe98a').m([56, 34, 62, 24, 70, 30, 77, 22], { c: '#ff8fa8', w: 3 });
  else f.fm([8, 48, 12, 24, 30, 14, 94, 14, 112, 24, 116, 48], '#b07a45').l([34, 15, 33, 48], { w: 1.4 }).l([90, 15, 91, 48], { w: 1.4 });
  f.r(8, 48, 108, 48, '#b07a45').l([33, 48, 33, 96], { w: 1.4 }).l([91, 48, 91, 96], { w: 1.4 }).l([8, 72, 116, 73], { w: 0.8 }).r(53, 42, 18, 20, '#ffd23d').x(62, 51, 2.6).l([62, 51, 62, 57]);
};
/** chi abita qui */
const CHI: readonly { x: number; z: number; s: number; a: Partial<Aspetto> }[] = [
  { x: -0.92, z: 0.1, s: 0.84, a: { colore: '#b23f2a', spessore: 0.16 } }, { x: 0.06, z: 0.3, s: 0.76, a: { colore: '#2467a6', spessore: 0.15 } }, { x: 0.95, z: 0.12, s: 0.64, a: { colore: '#3f8a2b', spessore: 0.18 } },
];
export interface Pranzo { /** secondi da quando si è arrivati; negativo = si sta ancora arrivando */ t: number; piccoli: number; dt: number }
/** quanto dura ogni momento */
export const TEMPI = { arrivo: 1.15, pasto: 1.15, abbraccio: 0.9 } as const;
export const quandoForziere = (piccoli: number): number => TEMPI.arrivo + piccoli * TEMPI.pasto + TEMPI.abbraccio;

/** dove cade il forziere: davanti e di lato, tutto fuori dal suolo, senza coprire chi mangia né il cartello */
const CASSA_QUI = (su: number): [number, number, number] => [STRETTO() ? 1.05 : 1.9, 1.0 + su, 1.7];

export class Nido {
  readonly gruppo = new THREE.Group();
  private fogli = new Map<Ambiente, { stuolo: Stuolo; tex: THREE.Texture }>();
  private arredi: { c: Capo; i: number }[] = [];
  private stuoloA: Stuolo | null = null;
  private piccoli = CHI.map((c) => new Uccello(c.a));
  private compagno = new Uccello({ colore: '#46306b', spessore: 0.13 });
  private N = new THREE.Matrix4();
  private M = new THREE.Matrix4();
  private T = new THREE.Matrix4();
  private v = new THREE.Vector3();
  private ago = new Ago();
  private ultimo = -1;
  constructor(private lingua: Lingua) { this.piccoli.forEach((p, i) => { p.scala = CHI[i].s; p.faccia = 2.15; p.girato = 1; p.fase = i * 0.37; }); this.compagno.scala = 0.98; this.compagno.faccia = 1.35; this.compagno.fase = 0.5; }
  private foglio(a: Ambiente): Stuolo {
    let f = this.fogli.get(a);
    if (!f) {
      const c = document.createElement('canvas'), L = 512, P = POSTI[a], par = (id: string): string => PAROLE[this.lingua][id] ?? id; c.width = L * 4; c.height = L * 2; const t = c.getContext('2d')!;
      for (const q of [0, 1]) { t.save(); t.beginPath(); t.rect(q * L * 2, 0, L * 2, L * 1.36); t.clip(); const h = min(L * 1.3, (L * 1.94 * P.h) / P.w); t.translate(q * L * 2 + (L * 2 - (h * P.w) / P.h) / 2, 6); P.disegna(new Foglio(t, (100 * P.w) / P.h, h, P.h, 71 + q * 9, par)); t.restore(); }
      for (let q = 0; q < 4; q++) { t.save(); t.translate(q * L + 90, L * 1.38); forziere(new Foglio(t, 124, L * 0.58, 1.6, 31 + q, par), q > 1); t.restore(); }
      const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.flipY = false; tex.anisotropy = 4;
      this.fogli.set(a, (f = { stuolo: new Stuolo(8, tex, { ordine: -4 }), tex })); this.gruppo.add(f.stuolo.mesh);
    }
    return f.stuolo;
  }
  prepara(a: Ambiente): void { this.foglio(a); }
  parla(l: Lingua): void { this.lingua = l; for (const f of this.fogli.values()) { this.gruppo.remove(f.stuolo.mesh); f.stuolo.libera(); } this.fogli.clear(); }
  /** quello che si è comprato per il nido */
  arreda(ids: readonly string[]): void {
    if (this.stuoloA) { this.gruppo.remove(this.stuoloA.mesh); this.stuoloA.tex.dispose(); this.stuoloA.libera(); this.stuoloA = null; }
    this.arredi = ids.map(capo).filter((c): c is Capo => !!c?.arredo).map((c, i) => ({ c, i })); if (!this.arredi.length) return;
    const L = 320, n = this.arredi.length, c = document.createElement('canvas'); c.width = L * 4; c.height = L * Math.ceil(n / 4); const t = c.getContext('2d')!;
    for (const { c: q, i } of this.arredi) { const A = q.arredo!, h = min(L * 0.92, (L * 0.92 * A.h) / A.w); t.save(); t.translate((i % 4) * L + (L - (h * A.w) / A.h) / 2, floor(i / 4) * L + (L - h) / 2); A.disegna(new Foglio(t, (100 * A.w) / A.h, h, A.h, 51 + i, (s) => s)); t.restore(); }
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.flipY = false; this.stuoloA = new Stuolo(n, tex, { ordine: -3 }); this.gruppo.add(this.stuoloA.mesh);
  }
  inizia(): void { for (const f of this.fogli.values()) f.stuolo.inizia(); this.stuoloA?.inizia(); }
  fine(): void { for (const f of this.fogli.values()) f.stuolo.fine(); this.stuoloA?.fine(); }
  azzera(): void { this.ultimo = -1; }
  /** dov'è un punto del nido nella scena */
  punto(x: number, y: number, z: number): V3 { this.v.set(x, y, z).applyMatrix4(this.N); return [this.v.x, this.v.y, this.v.z]; }
  /**
   * Mette in scena un nido piantato a `m` metri, `x` di lato. `sazi` = quanti piccoli hanno già mangiato; `mangia` = chi sta mangiando adesso (0..1 a che punto), altrimenti -1.
   */
  scena(a: Ambiente, m: number, x: number, t: number, dt: number, quadro: number, tratti: Tratti, o: { sazi: number; mangia: number; punto: number; festa: number; alfa?: number; forziere?: number; scala?: number }): void {
    const P = POSTI[a], st = this.foglio(a), [ox, oy, og] = P.onda(t), k = o.scala ?? 1, al = o.alfa ?? 1;
    via.matrice(m, x + ox, oy, this.N); this.N.multiply(this.T.makeScale(k, k, k)); this.N.multiply(this.T.makeRotationZ(og));
    const e = this.N.elements, rot = Math.atan2(e[1], e[0]), q = quadro % 2, H = 512 * 1.3, h = min(H, (512 * 1.94 * P.h) / P.w), w = (h * P.w) / P.h, [cx, cy, cz] = this.punto(0, P.h / 2 - 0.1, -0.5);
    st.metti(cx, cy, cz, P.w * k, P.h * k, rot, (q * 1024 + (1024 - w) / 2) / 2048, 6 / 1024, w / 2048, h / 1024, 1, 1, 1, al);
    for (const { c, i } of this.arredi) { const A = c.arredo!, R = Math.ceil(this.arredi.length / 4), hh = min(0.92, (0.92 * A.h) / A.w), ww = (hh * A.w) / A.h, [px, py, pz] = this.punto(A.x, P.su + A.y - 0.45 + A.h / 2, A.z); this.stuoloA!.metti(px, py, pz, A.w * k, A.h * k, rot + sin(t * 1.3 + i) * 0.02, ((i % 4) + (1 - ww) / 2) / 4, (floor(i / 4) + (1 - hh) / 2) / R, ww / 4, hh / R, 1, 1, 1, al); }
    if (o.forziere !== undefined && o.forziere > 0) { const f = o.forziere, g = f < 0.35 ? sin((f / 0.35) * 1.9) * 1.06 : 1 + 0.04 * sin(t * 9), [px, py, pz] = this.punto(...CASSA_QUI(max(0, 0.35 - f) * 6)), c = (f > 0.6 ? 2 : 0) + q; st.metti(px, py, pz, 2.15 * g, 1.8 * g, rot + (f > 0.35 && f < 0.6 ? sin(t * 60) * 0.06 : 0), (c * 512 + 74) / 2048, (512 * 1.36) / 1024, 400 / 2048, 318 / 1024, 1, 1, 1, al); }
    // la ciotola di rametti: scarabocchi che stanno insieme per miracolo
    const L = (n: number): number => { const z = sin(n * 91.7 + 3) * 43758.5; return z - floor(z); }, C = ['#8a5a3a', '#6b4327', '#b07a45', '#5a3a20'];
    const rami = (davanti: boolean): void => { for (let i = 0; i < 15; i++) { const y = P.su - 0.62 + (i % 5) * 0.12, r = 1.02 + (i % 5) * 0.19, z = davanti ? 1 : -1, pp: V3[] = [-1, -0.5, 0, 0.5, 1].map((u) => this.punto(u * r + (L(i) - 0.5) * 0.3, y + (L(i * 3 + u * 2) - 0.5) * 0.17 + u * u * 0.34, z * (1 - u * u) * 0.62 + (davanti ? 0.1 : 0))); tratti.linea(pp, (u) => (0.05 + L(i * 7) * 0.035) * k * (0.45 + 0.75 * sin(u * PI)), C[i % 4], { alfa: al, seme: i, orlo: 0 }); } };
    rami(false);
    this.piccoli.forEach((p, i) => {
      const c = CHI[i], sazio = i < o.sazi, ora = i === o.mangia, attesa = !sazio && !ora, z = t + i * 1.7;
      // ognuno aspetta a modo suo
      // chi aspetta tira il collo a turno, chi mangia lo tende tutto verso il becco, chi ha mangiato si accuccia; il boccone si vede scendere
      const tende = ora ? liscio(0, 0.24, o.punto) * (1 - 0.75 * liscio(0.66, 0.95, o.punto)) : 0, tira = attesa ? [0.3 + 0.7 * liscio(-0.2, 0.7, sin(z * 4.6)), 0.25 + 0.35 * liscio(0.2, 0.9, sin(z * 1.3)), 0.15 + 0.55 * liscio(0.5, 0.95, sin(z * 2.7))][i] : 0;
      p.collo = (0.34 + 0.55 * max(tende, tira * 0.75)) * (sazio && !ora ? 0.75 : 1); p.boccone = ora && o.punto > 0.62 ? (o.punto - 0.62) / 0.36 : -1;
      const salta = (p.collo - 0.3) * c.s + (attesa ? [abs(sin(z * 7)) * 0.1, 0, abs(sin(z * 15)) * 0.03][i] : ora ? 0 : abs(sin(z * 5)) * 0.16 * o.festa);
      p.posato = 1; const vuoto = o.festa * (sazio ? 0 : 1); p.apre = vuoto > 0.3 ? 0.12 + 0.1 * abs(sin(z * 2)) : ora ? (o.punto < 0.62 ? 0.5 + 1.1 * liscio(0.05, 0.3, o.punto) : max(0, 0.4 * sin(o.punto * 40))) : attesa ? [0.75 + 0.4 * sin(z * 9), 0.55 + 0.1 * sin(z * 1.4), 0.5 + 0.2 * abs(sin(z * 4))][i] : 0;
      p.girato = attesa ? 1 + [sin(z * 3) * 0.09, 0.2 * sin(z * 0.6), 0.05 * sin(z * 13)][i] : ora ? 1 - 0.13 * tende : 1 + 0.08 * sin(z * 2) - 0.1 * o.festa * (i - 1); p.scala = c.s * (sazio ? 1.22 : 1 - 0.12 * vuoto) * (ora && o.punto > 0.62 ? 1 + 0.16 * sin((o.punto - 0.62) * 16) : 1); p.orgoglio = sazio ? 0.7 : 0;
      p.muovi(0, 15, dt, vuoto > 0.3 ? -0.55 - 0.25 * sin(z * 1.6) : attesa ? 0.35 : ora ? 0.5 : 0.1); p.collo *= 1 - 0.45 * vuoto;
      this.M.copy(this.N).multiply(this.T.makeTranslation(c.x * 1.02, P.su + 0.2 + c.s * 0.35 + salta * (1 - vuoto) - 0.1 * vuoto, c.z)); p.disegna(tratti, this.M, t + i, { alfa: al });
      // la pancia: piena tonda, vuota che brontola
      if (sazio && !ora) { const b = p.misure.petto, r = 0.13 * c.s * (1 + 0.05 * sin(z * 6)), pp: V3[] = Array.from({ length: 13 }, (_, j) => { const g = (j / 12) * PI * 2; return [b[0] + cos(g) * r * 1.15, b[1] - 0.2 * c.s + sin(g) * r, b[2] + 0.04]; }); tratti.linea(pp, 0.1 * c.s, c.a.colore!, { alfa: al, avanti: 0.05, seme: 5 + i }); }
      if (vuoto > 0.3) { const b = p.misure.petto; for (let j = 0; j < 2; j++) { const y = b[1] - 0.12 - j * 0.12, w = 0.12 + 0.02 * sin(t * 9 + j); tratti.linea([[b[0] - w, y, b[2] + 0.1], [b[0] - w * 0.3, y + 0.05, b[2] + 0.1], [b[0] + w * 0.3, y - 0.05, b[2] + 0.1], [b[0] + w, y, b[2] + 0.1]], 0.028, '#fffdf6', { alfa: al * vuoto, avanti: 0.12, morbida: false }); } }
    });
    // chi è rimasto a casa: guarda verso chi arriva, poi gli si appoggia
    const b = this.compagno, vicino = o.festa; b.posato = 1; b.girato = 1 + 0.38 * (0.5 + 0.5 * vicino) + 0.03 * sin(t * 1.1); b.apre = 0.05; b.orgoglio = vicino * 0.5; b.muovi(0, 15, dt, 0.05);
    this.M.copy(this.N).multiply(this.T.makeTranslation(-1.95 + vicino * 0.25, P.su + 0.62 + sin(t * 1.6) * 0.03, -0.12)); b.disegna(tratti, this.M, t, { alfa: al });
    this.ago.prendi(tratti, b, t, al); for (let i = 0; i < 5; i++) { const g = i * 1.257 + 0.4; this.ago.o(0.1 + cos(g) * 0.055, 0.2 + sin(g) * 0.055, -0.05, 0.035, 0.035, '#ff8fc0', { w: 0.012, n: 7 }); } this.ago.o(0.1, 0.2, -0.05, 0.03, 0.03, '#ffd23d', { w: 0.01, n: 7, avanti: 0.1 });
    rami(true);
  }
  /** Il pranzo: `eroe` arriva da dove stava volando, sfama chi può, si siede. Risponde con la telecamera. */
  pranzo(a: Ambiente, m: number, da: THREE.Matrix4, p: Pranzo, t: number, quadro: number, tratti: Tratti, eroe: Uccello, vermi: Vermi, festa: Festa, vesti: () => void): void {
    const A = TEMPI.arrivo, B = TEMPI.pasto, u = (p.t - A) / B, chi = p.t < A ? -1 : u < p.piccoli ? floor(u) : -1, punto = chi < 0 ? 0 : u - chi, tutti = max(0, min(p.piccoli, floor(u))), dopo = A + p.piccoli * B, abb = liscio(dopo, dopo + 0.6, p.t), forz = p.t - quandoForziere(p.piccoli), P = POSTI[a];
    this.scena(a, m, 0, t, p.dt, quadro, tratti, { sazi: p.t < A ? 0 : tutti, mangia: chi, punto, festa: abb, forziere: forz });
    // dove sta chi è arrivato: prima in volo, poi accanto a ogni becco, poi seduto
    const posa = (i: number): [number, number, number] => [CHI[i].x + 0.52 + CHI[i].s * 0.12, P.su + 1.16 + CHI[i].s * 0.42, 0.5], seduto: [number, number, number] = [1.95 - abb * 0.12, P.su + 0.66, 0.1];
    let d: [number, number, number] = seduto, giu = 0;
    if (chi >= 0) { const s = liscio(0, 0.32, punto) * (1 - liscio(0.78, 1, punto)), q = posa(chi), da2: [number, number, number] = [1.75, P.su + 0.95, 0.35]; d = [0, 1, 2].map((i) => da2[i] + (q[i] - da2[i]) * s) as [number, number, number]; giu = -0.75 * s; }
    const arr = liscio(0, A, p.t); eroe.girato = arr * 0.62; eroe.posato = arr * (chi >= 0 ? 0.55 : 1); eroe.apre = chi >= 0 && punto > 0.25 && punto < 0.6 ? 0.8 : 0.04; eroe.orgoglio = max(eroe.orgoglio, abb * 0.4);
    eroe.muovi(0, 15, p.dt, giu);
    this.M.copy(this.N).multiply(this.T.makeTranslation(d[0], d[1] + sin(t * 1.4) * 0.03, d[2]));
    if (arr < 1) { const z = new THREE.Vector3(), w = new THREE.Quaternion(), s = new THREE.Vector3(), z2 = new THREE.Vector3(), w2 = new THREE.Quaternion(); this.M.decompose(z, w, s); da.decompose(z2, w2, s); z2.lerp(z, arr); z2.y += sin(arr * PI) * 1.1; w2.slerp(w, arr); this.M.compose(z2, w2, s.set(1, 1, 1)); }
    eroe.scala = 1.14 - 0.14 * arr; eroe.faccia = 1 + 0.35 * arr; eroe.disegna(tratti, this.M, t); vesti();
    // il verme passa di becco in becco
    if (chi >= 0 && punto > 0.12 && punto < 0.66) { const c = this.piccoli[chi].misure.becco, e = eroe.misure.becco, w = liscio(0.4, 0.62, punto); vermi.mostra(0, e[0] + (c[0] - e[0]) * w, e[1] + (c[1] - e[1]) * w - 0.05, e[2] + (c[2] - e[2]) * w + 0.12, 0.62 * (1 - w * 0.4), t, chi * 2, -0.5); }
    if (chi >= 0 && punto > 0.6 && this.ultimo < chi) { this.ultimo = chi; festa.cura(this.piccoli[chi].misure.petto); }
    if (forz > 0.6 && this.ultimo < 9) { this.ultimo = 9; const q = this.punto(1.35, 1.5, 1.8); festa.potere([1, 0.78, 0.2], q, false); festa.pioggia('gettone', 40, [1, 0.78, 0.16]); festa.pioggia('verme', 22, [1, 0.5, 0.62]); }
  }
  libera(): void { for (const f of this.fogli.values()) { f.stuolo.libera(); f.tex.dispose(); } this.stuoloA?.libera(); }
}

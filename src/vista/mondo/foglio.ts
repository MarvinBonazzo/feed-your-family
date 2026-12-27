/** Un foglietto alto 100 e largo quanto serve, su cui si disegnano le gag. Coordinate comode, mano storta. */
import { Penna, type P, type Tela, type Tratto } from '../penna';

export type Stile = { w?: number; c?: string; a?: number; storto?: number; fitto?: number; piatto?: boolean; doppio?: boolean };
/** l'inchiostro dello sfondo: più tenue di quello dei protagonisti */
export const INK = '#4a4652';
export class Foglio {
  readonly p: Penna;
  /** ci sono parole: questo disegno non si può specchiare */
  scritto = false;
  private k: number;
  private w: number;
  /** `alto` in punti, `metri` = altezza vera: la linea resta spessa uguale in ogni disegno */
  constructor(t: Tela, readonly L: number, alto: number, metri: number, seme: number, readonly parole: (id: string) => string) {
    this.k = alto / 100;
    this.w = Math.max(2.4, (0.05 / metri) * alto);
    this.p = new Penna(t, seme, this.w, INK, Math.max(1.4, this.k * 0.42));
  }
  private q(n: readonly number[]): P[] { const o: P[] = []; for (let i = 0; i < n.length; i += 2) o.push([n[i] * this.k, n[i + 1] * this.k]); return o; }
  private s(o: Stile): Tratto { return { w: o.w ? o.w * this.w : this.w, c: o.c ?? INK, alfa: o.a, doppio: o.doppio }; }
  private riempi(v: P[], c: string, morbido: boolean, o: Stile): void { if (o.piatto) this.p.pieno(v, c, { morbido }); else this.p.colora(v, c, { morbido, w: this.w * 2.7, fuori: this.w * 2.2, fitto: o.fitto ?? 0.86, alfa: 0.9 }); }
  /** spezzata */
  l(n: readonly number[], o: Stile = {}): this { this.p.linea(this.q(n), this.s(o)); return this; }
  /** linea morbida */
  m(n: readonly number[], o: Stile = {}): this { this.p.morbida(this.q(n), this.s(o)); return this; }
  /** forma chiusa a spigoli */
  f(n: readonly number[], c: string | null, o: Stile = {}): this { const v = this.q(n); if (c) this.riempi(v, c, false, o); this.p.linea(v, { ...this.s(o), chiuso: true }); return this; }
  /** forma chiusa morbida */
  fm(n: readonly number[], c: string | null, o: Stile = {}): this { const v = this.q(n); if (c) this.riempi(v, c, true, o); this.p.morbida(v, { ...this.s(o), chiuso: true }); return this; }
  r(x: number, y: number, w: number, h: number, c: string | null = null, o: Stile = {}): this { return this.f([x, y, x + w, y + 0.6, x + w - 0.5, y + h, x + 0.4, y + h - 0.4], c, o); }
  /** tondo */
  o(x: number, y: number, rx: number, ry = rx, c: string | null = null, o: Stile = {}): this {
    const k = this.k;
    if (c) this.riempi(this.p.giro(x * k, y * k, rx * k, ry * k), c, false, o);
    this.p.tondo(x * k, y * k, rx * k, ry * k, this.s(o));
    return this;
  }
  /** puntino pieno */
  x(x: number, y: number, r = 1.2, c = INK): this { const k = this.k; this.p.pieno(this.p.giro(x * k, y * k, r * k), c); return this; }
  arco(x: number, y: number, rx: number, ry: number, a: number, b: number, o: Stile = {}): this { const k = this.k; this.p.arco(x * k, y * k, rx * k, ry * k, a * Math.PI, b * Math.PI, this.s(o)); return this; }
  /** occhi: due tondi che non guardano mai dalla stessa parte */
  occhi(x: number, y: number, r: number, d = r * 2.4): this {
    for (const l of [0, 1]) { this.o(x + l * d, y + (l ? r * 0.3 : 0), r, r * (l ? 1.15 : 1), '#ffffff', { piatto: true }); this.x(x + l * d + (this.p.caso.n() - 0.5) * r, y + (this.p.caso.n() - 0.3) * r * 0.9, r * 0.36); }
    // le sopracciglia: preoccupate, arrabbiate, una su e una giù, o niente
    const s = Math.abs(Math.floor(Math.sin(x * 41.3 + y * 17.9) * 9431)) % 4, a = [0, 0.55, -0.55, 0.3][s], z = y - r * 1.75;
    if (s) this.l([x - r * 0.8, z + a * r, x + r * 0.8, z - a * r * (s === 3 ? -1 : 1)]).l([x + d - r * 0.8, z - a * r, x + d + r * 0.8, z + a * r]);
    return this;
  }
  /** bocca: su = contento */
  bocca(x: number, y: number, l: number, su = 1): this {
    // ognuno ha la sua faccia, sempre la stessa: dipende da dove sta la bocca, non dal caso
    const h = Math.abs(Math.floor(Math.sin(x * 12.9 + y * 78.2 + l * 37.7) * 43758)) % 5;
    if (su < 0) {
      if (h === 1) return this.m([x - l * 1.1, y + l * 0.1, x - l * 0.55, y - l * 0.25, x, y + l * 0.15, x + l * 0.55, y - l * 0.25, x + l * 1.1, y + l * 0.1]); // tremolina
      if (h === 2) return this.o(x, y + l * 0.1, l * 0.42, l * 0.6, INK, { piatto: true }); // oh
      if (h === 3) { this.r(x - l, y - l * 0.38, l * 2, l * 0.8, '#ffffff', { piatto: true }); return this.l([x - l, y, x + l, y], { w: 0.6 }).l([x - l * 0.35, y - l * 0.36, x - l * 0.35, y + l * 0.4], { w: 0.6 }).l([x + l * 0.35, y - l * 0.36, x + l * 0.35, y + l * 0.4], { w: 0.6 }); } // denti stretti
      if (h === 4) return this.m([x - l, y + l * 0.35, x - l * 0.2, y - l * 0.2, x + l, y - l * 0.1]); // storta
    } else {
      if (h === 1 || h === 3) { this.fm([x - l, y - l * 0.35, x, y - l * 0.2, x + l, y - l * 0.4, x + l * 0.5, y + l * 0.6, x - l * 0.45, y + l * 0.6], '#8f3038', { piatto: true }); return this; } // risata
      if (h === 2) return this.m([x - l, y + l * 0.1, x, y + l * 0.2, x + l * 1.05, y - l * 0.6]); // furbetta
    }
    return this.m([x - l, y - su * l * 0.4, x, y + su * l * 0.45, x + l, y - su * l * 0.5]);
  }
  /** testo di un cartello, preso dalle parole nella lingua scelta; va a capo dove c'è | e si stringe se non ci sta in `largo` */
  t(id: string, x: number, y: number, alta: number, c = INK, largo = 0): this {
    this.scritto = true;
    const righe = this.parole(id).split('|');
    if (largo) { const w = Math.max(...righe.map((r) => this.p.misura(r, alta * this.k))) / this.k; if (w > largo) { y -= (alta * (1 - largo / w)) * 0.35; alta *= largo / w; } }
    righe.forEach((r, i) => this.p.scritta(r, x * this.k, (y + i * alta * 1.05) * this.k, alta * this.k, { c, centro: true, storta: 0.12 }));
    return this;
  }
  /** scritta uguale in tutte le lingue */
  segno(s: string, x: number, y: number, alta: number, c = INK): this { this.scritto = true; this.p.scritta(s, x * this.k, y * this.k, alta * this.k, { c, centro: true, storta: 0.14 }); return this; }
  /** un tizio disegnato da chi non sa disegnare i tizi: `y` è dove poggia i piedi */
  tizio(x: number, y: number, h: number, o: { c?: string; braccia?: 'su' | 'giu' | 'largo'; su?: number; vestito?: boolean } = {}): this {
    const r = h * 0.17, b = o.braccia ?? 'giu', t = y - h + r;
    this.o(x, t, r, r * 1.05, '#ffffff', { piatto: true });
    this.x(x - r * 0.35, t - r * 0.1, r * 0.13).x(x + r * 0.4, t - r * 0.05, r * 0.13).bocca(x, t + r * 0.45, r * 0.4, o.su ?? 1);
    if (o.c) { if (o.vestito) this.f([x - h * 0.06, y - h * 0.62, x + h * 0.06, y - h * 0.62, x + h * 0.2, y - h * 0.2, x - h * 0.2, y - h * 0.2], o.c); else this.f([x - h * 0.1, y - h * 0.64, x + h * 0.1, y - h * 0.64, x + h * 0.11, y - h * 0.3, x - h * 0.11, y - h * 0.3], o.c); } else this.l([x, t + r, x, y - h * 0.3]);
    this.l([x - h * 0.03, y - h * (o.vestito ? 0.2 : 0.3), x - h * 0.1, y, x - h * 0.17, y]).l([x + h * 0.03, y - h * (o.vestito ? 0.2 : 0.3), x + h * 0.09, y, x + h * 0.16, y - h * 0.01]);
    const m = b === 'su' ? -0.86 : b === 'largo' ? -0.56 : -0.34, a = b === 'giu' ? 0.2 : 0.27;
    this.l([x - h * 0.07, y - h * 0.58, x - h * a, y + h * m]).l([x + h * 0.07, y - h * 0.58, x + h * a, y + h * (m + 0.05)]);
    return this;
  }
  /** erba, nuvole, cuori: roba che serve sempre */
  nuvola(x: number, y: number, l: number, c: string | null = null): this { const a = l * 0.5; return this.fm([x - a, y, x - a * 0.8, y - a * 0.42, x - a * 0.3, y - a * 0.4, x - a * 0.05, y - a * 0.72, x + a * 0.42, y - a * 0.44, x + a * 0.9, y - a * 0.4, x + a, y, x + a * 0.4, y + a * 0.16, x - a * 0.4, y + a * 0.12], c); }
  cuore(x: number, y: number, r: number, c = '#e8536a'): this { return this.fm([x, y + r, x - r, y - r * 0.1, x - r * 0.55, y - r * 0.8, x, y - r * 0.3, x + r * 0.55, y - r * 0.8, x + r, y - r * 0.1], c); }
  erba(x: number, y: number, l: number, c = '#6aa86f'): this { for (let i = 0; i < l; i += 5) this.l([x + i, y, x + i + 1.6, y - 5 - this.p.caso.n() * 4, x + i + 3, y], { c }); return this; }
}

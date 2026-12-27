/** Il pennarello: linee che tremano, colore che esce dai bordi. Disegna sfondi, vestiti, logo e menu, sempre con la stessa mano incerta. */
import { Caso } from '../gioco/caso';

export type P = readonly [number, number];
export type Tela = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;
export interface Tratto {
  c?: string;
  w?: number;
  /** quanto trema, in punti */
  trema?: number;
  /** ripassa la linea una seconda volta, un po' storta */
  doppio?: boolean;
  chiuso?: boolean;
  alfa?: number;
}
export const NERO = '#17151a', CARTA = '#fdfcf8';

export class Penna {
  readonly caso: Caso;
  constructor(readonly t: Tela, seme = 1, public w = 5, public c = NERO, public trema = 1.6) {
    this.caso = new Caso(seme);
    t.lineCap = t.lineJoin = 'round';
  }
  /** disturbo lento: la mano non trema punto per punto, sbanda */
  private onda(n: number, forza: number): number[] {
    const k = Math.max(2, Math.ceil(n / 5)), a = Array.from({ length: k + 2 }, () => (this.caso.n() * 2 - 1) * forza);
    return Array.from({ length: n }, (_, i) => {
      const u = (i / Math.max(1, n - 1)) * k, j = Math.floor(u), f = u - j, s = f * f * (3 - 2 * f);
      return a[j] * (1 - s) + a[j + 1] * s;
    });
  }
  /** spezzata -> punti fitti lungo una curva che passa dai vertici */
  curva(pp: readonly P[], chiuso = false, passo = 7): P[] {
    const n = pp.length, out: P[] = [], q = (i: number): P => (chiuso ? pp[(i + n) % n] : pp[Math.max(0, Math.min(n - 1, i))]);
    for (let i = 0; i < (chiuso ? n : n - 1); i++) {
      const [a, b, c, d] = [q(i - 1), q(i), q(i + 1), q(i + 2)], m = Math.max(2, Math.round(Math.hypot(c[0] - b[0], c[1] - b[1]) / passo));
      for (let j = 0; j < m; j++) {
        const u = j / m, u2 = u * u, u3 = u2 * u, f = (k: 0 | 1): number => 0.5 * (2 * b[k] + (c[k] - a[k]) * u + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * u2 + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * u3);
        out.push([f(0), f(1)]);
      }
    }
    out.push(chiuso ? out[0] : pp[n - 1]);
    return out;
  }
  private dritti(pp: readonly P[], chiuso: boolean): P[] {
    const out: P[] = [], v = chiuso ? [...pp, pp[0]] : pp;
    for (let i = 0; i + 1 < v.length; i++) {
      const [a, b] = [v[i], v[i + 1]], m = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 9));
      for (let j = 0; j < m; j++) out.push([a[0] + ((b[0] - a[0]) * j) / m, a[1] + ((b[1] - a[1]) * j) / m]);
    }
    out.push(v[v.length - 1]);
    return out;
  }
  private segna(pp: P[], o: Tratto): void {
    const { t } = this, w = o.w ?? this.w, tr = o.trema ?? this.trema;
    for (let giro = 0; giro < (o.doppio ? 2 : 1); giro++) {
      const n = pp.length, dx = this.onda(n, tr * (1 + giro)), dy = this.onda(n, tr * (1 + giro)), dw = this.onda(n, 0.22);
      t.strokeStyle = o.c ?? this.c;
      t.globalAlpha = o.alfa ?? 1;
      // un tratto solo per colore: spezzarlo in tanti pezzi lascerebbe i segni delle giunture
      if (n < 60 && (o.alfa ?? 1) === 1) {
        for (let i = 0; i + 1 < n; i++) {
          t.lineWidth = Math.max(0.6, w * (1 + dw[i]));
          t.beginPath();
          t.moveTo(pp[i][0] + dx[i], pp[i][1] + dy[i]);
          t.lineTo(pp[i + 1][0] + dx[i + 1], pp[i + 1][1] + dy[i + 1]);
          t.stroke();
        }
      } else {
        t.lineWidth = w;
        t.beginPath();
        pp.forEach((p, i) => (i ? t.lineTo(p[0] + dx[i], p[1] + dy[i]) : t.moveTo(p[0] + dx[0], p[1] + dy[0])));
        t.stroke();
      }
      t.globalAlpha = 1;
    }
  }
  /** spezzata coi vertici vivi */
  linea(pp: readonly P[], o: Tratto = {}): this { this.segna(this.dritti(pp, !!o.chiuso), o); return this; }
  /** linea morbida che passa dai punti */
  morbida(pp: readonly P[], o: Tratto = {}): this { this.segna(this.curva(pp, !!o.chiuso), o); return this; }
  giro(x: number, y: number, rx: number, ry = rx, da = 0, a = Math.PI * 2): P[] {
    const n = Math.max(8, Math.round((Math.max(rx, ry) * Math.abs(a - da)) / 7));
    return Array.from({ length: n + 1 }, (_, i) => { const u = da + ((a - da) * i) / n; return [x + Math.cos(u) * rx, y + Math.sin(u) * ry] as P; });
  }
  /** un tondo fatto a mano: non si chiude mai proprio dove era cominciato */
  tondo(x: number, y: number, rx: number, ry = rx, o: Tratto = {}): this {
    const da = this.caso.n() * 6, s = 1 + (this.caso.n() - 0.5) * 0.05;
    this.segna(this.giro(x, y, rx * s, ry / s, da, da + Math.PI * 2 + 0.25), o);
    return this;
  }
  arco(x: number, y: number, rx: number, ry: number, da: number, a: number, o: Tratto = {}): this { this.segna(this.giro(x, y, rx, ry, da, a), o); return this; }

  /** riempie piatto, senza bordo */
  pieno(pp: readonly P[], c: string, o: { morbido?: boolean; alfa?: number } = {}): this {
    const v = o.morbido ? this.curva(pp, true) : pp, { t } = this;
    t.fillStyle = c;
    t.globalAlpha = o.alfa ?? 1;
    t.beginPath();
    v.forEach((p, i) => (i ? t.lineTo(p[0], p[1]) : t.moveTo(p[0], p[1])));
    t.closePath();
    t.fill();
    t.globalAlpha = 1;
    return this;
  }
  /**
   * Colora a pennarellate: righe avanti e indietro che non rispettano il bordo. `fuori` = quanto sborda, `fitto` = distanza fra le righe.
   */
  colora(pp: readonly P[], c: string, o: { w?: number; angolo?: number; fuori?: number; fitto?: number; alfa?: number; morbido?: boolean; storto?: number } = {}): this {
    const v = o.morbido ? this.curva(pp, true) : pp, w = o.w ?? this.w * 2.4, an = o.angolo ?? -0.9 + this.caso.n() * 0.5, ca = Math.cos(an), sa = Math.sin(an), { t } = this;
    const g = v.map((p) => [p[0] * ca + p[1] * sa, -p[0] * sa + p[1] * ca] as P), ys = g.map((p) => p[1]), y0 = Math.min(...ys), y1 = Math.max(...ys), passo = w * (o.fitto ?? 0.78), fuori = o.fuori ?? w * 0.5;
    t.strokeStyle = c;
    t.lineWidth = w;
    t.globalAlpha = o.alfa ?? 0.85;
    let verso = 1;
    t.beginPath();
    let prima = true;
    for (let y = y0 + passo * 0.4; y < y1; y += passo) {
      const xx: number[] = [];
      for (let i = 0; i < g.length; i++) {
        const a = g[i], b = g[(i + 1) % g.length];
        if (a[1] > y !== b[1] > y) xx.push(a[0] + ((y - a[1]) / (b[1] - a[1])) * (b[0] - a[0]));
      }
      xx.sort((a, b) => a - b);
      for (let i = 0; i + 1 < xx.length; i += 2) {
        const sb = (): number => (this.caso.n() - 0.35) * fuori, a = xx[i] - sb(), b = xx[i + 1] + sb(), st = (this.caso.n() - 0.5) * passo * (o.storto ?? 0.5), q = (u: number, z: number): P => [u * ca - z * sa, u * sa + z * ca];
        const [p1, p2] = verso > 0 ? [q(a, y), q(b, y + st)] : [q(b, y), q(a, y + st)];
        if (prima || xx.length > 2) t.moveTo(p1[0], p1[1]); else t.lineTo(p1[0], p1[1]);
        t.lineTo(p2[0], p2[1]);
        prima = false;
        verso = -verso;
      }
    }
    t.stroke();
    t.globalAlpha = 1;
    return this;
  }
  /** contorno e colore insieme */
  forma(pp: readonly P[], c: string | null, o: Tratto & { morbido?: boolean; piatto?: boolean; fuori?: number; riga?: number } = {}): this {
    if (c) { if (o.piatto) this.pieno(pp, c, { morbido: o.morbido }); else this.colora(pp, c, { morbido: o.morbido, fuori: o.fuori, w: o.riga }); }
    this.segna(o.morbido ? this.curva(pp, true) : this.dritti(pp, true), o);
    return this;
  }
  /** scritta storta, lettera per lettera */
  /** quanto viene larga una scritta */
  misura(s: string, alta: number, font = 'Pennarello, "Comic Sans MS", cursive'): number { this.t.font = `${alta}px ${font}`; return this.t.measureText(s).width; }
  scritta(s: string, x: number, y: number, alta: number, o: { c?: string; bordo?: string; w?: number; font?: string; storta?: number; centro?: boolean } = {}): this {
    const { t } = this;
    t.font = `${alta}px ${o.font ?? 'Pennarello, "Comic Sans MS", cursive'}`;
    t.textBaseline = 'alphabetic';
    const largo = t.measureText(s).width;
    let u = o.centro ? x - largo / 2 : x;
    for (const l of s) {
      const q = t.measureText(l).width, r = (this.caso.n() - 0.5) * (o.storta ?? 0.16);
      t.save();
      t.translate(u + q / 2, y + (this.caso.n() - 0.5) * alta * (o.storta ?? 0.16) * 0.5);
      t.rotate(r);
      if (o.bordo) { t.strokeStyle = o.bordo; t.lineWidth = o.w ?? alta * 0.18; t.strokeText(l, -q / 2, 0); }
      t.fillStyle = o.c ?? this.c;
      t.fillText(l, -q / 2, 0);
      t.restore();
      u += q;
    }
    return this;
  }
}

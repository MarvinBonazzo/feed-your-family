/**
 * L'animatore dell'omino: guarda la simulazione e decide la posa. Il comando arriva sempre prima: quando la situazione cambia, la posa nuova parte subito
 * e quello che resta di quella vecchia si smorza in un decimo di secondo, così niente scatta e niente fa aspettare.
 */
import { TIPI, type Mossa } from '../../gioco/regole';
import type { Corsa, Evento } from '../../gioco/corsa';
import { G, MISURE, N, NG, OSSO, Posa, arto, posa, ripresa, RITTO, type OssoId, type RipresaId } from './pose';

const sat = (x: number): number => (x < 0 ? 0 : x > 1 ? 1 : x), liscio = (x: number): number => { const u = sat(x); return u * u * (3 - 2 * u); };

// ------------------------------------------------------------------ pose scritte a mano: [destra, alto, avanti]

const SCIVOLA = posa({
  vita: [0.05, 0.5, -0.86], torace: [0, 0.68, -0.72], collo: [0, 1, 0.05], omeroS: [-0.55, -0.62, -0.55], avamS: [-0.3, -0.85, -0.42], manoS: [-0.4, -0.3, -0.8], omeroD: [0.55, 0.35, 0.75], avamD: [0.25, 0.75, 0.6], manoD: [0.1, 1, 0.3],
  cosciaD: [0.16, 0.2, 1], stincoD: [0.05, -0.1, 1], piedeD: [0.05, 0.9, 0.45], cosciaS: [-0.6, 0.42, 0.68], stincoS: [0.45, -0.72, -0.5], piedeS: [0.5, -0.3, 0.8], petto: [0, 0.4, 0.9], h: 0.24,
});
const DI_LATO = posa({ // una mano sul tavolo, le gambe passano di fianco
  vita: [-0.42, 0.86, 0.22], torace: [-0.5, 0.82, 0.28], collo: [-0.05, 1, 0.25], omeroS: [-0.45, -0.88, 0.12], avamS: [0.05, -1, 0.02], manoS: [-0.2, -0.3, 0.9], omeroD: [0.75, 0.6, -0.1], avamD: [0.45, 0.8, 0.35], manoD: [0.3, 1, 0.2],
  cosciaS: [0.72, 0.1, 0.68], stincoS: [0.95, -0.12, 0.2], piedeS: [0.9, 0.1, 0.4], cosciaD: [0.9, 0.34, 0.3], stincoD: [0.95, 0.12, -0.1], piedeD: [0.9, 0.3, 0.1], h: 0.5,
});
const GATTO = posa({ // due mani avanti, le ginocchia passano in mezzo
  vita: [0, 0.34, 0.94], torace: [0, 0.18, 0.98], collo: [0, 0.62, 0.78], omeroS: [-0.3, -0.9, 0.32], omeroD: [0.3, -0.9, 0.32], avamS: [-0.02, -1, 0.05], avamD: [0.02, -1, 0.05], manoS: [0, -0.2, 1], manoD: [0, -0.2, 1],
  cosciaS: [-0.42, -0.2, 0.9], cosciaD: [0.42, -0.2, 0.9], stincoS: [0.05, -0.55, -0.84], stincoD: [-0.05, -0.55, -0.84], piedeS: [0, -0.8, -0.5], piedeD: [0, -0.8, -0.5], petto: [0, -0.6, 0.8], h: 0.66,
});
const SEDUTO = posa({ // scivola sul piano col sedere, gambe avanti
  vita: [0.06, 0.8, -0.6], torace: [0.02, 0.9, -0.42], collo: [0, 1, 0.12], omeroS: [-0.4, -0.75, -0.55], omeroD: [0.4, -0.75, -0.55], avamS: [-0.02, -1, -0.12], avamD: [0.02, -1, -0.12], manoS: [0, -0.4, 0.8], manoD: [0, -0.4, 0.8],
  cosciaS: [-0.16, 0.28, 1], cosciaD: [0.12, 0.42, 0.95], stincoS: [0, 0.06, 1], stincoD: [0, -0.05, 1], piedeS: [-0.1, 0.9, 0.5], piedeD: [0.1, 0.9, 0.5], h: 0.24,
});
const RACCOLTO = posa({ // tutto chiuso, per girare in aria
  vita: [0, 0.8, 0.5], torace: [0, 0.55, 0.8], collo: [0, 0.45, 0.88], omeroS: [-0.4, -0.7, 0.6], omeroD: [0.4, -0.7, 0.6], avamS: [0.3, -0.4, 0.85], avamD: [-0.3, -0.4, 0.85], manoS: [0.6, -0.5, 0.4], manoD: [-0.6, -0.5, 0.4],
  cosciaS: [-0.24, 0.52, 0.82], cosciaD: [0.24, 0.52, 0.82], stincoS: [0, -0.86, -0.4], stincoD: [0, -0.86, -0.4], piedeS: [0, -0.7, 0.6], piedeD: [0, -0.7, 0.6], h: 0.8,
});
const APERTO = posa({ // steso, braccia larghe
  vita: [0, 1, -0.12], torace: [0, 0.98, -0.25], collo: [0, 0.95, -0.12], omeroS: [-0.95, 0.4, 0.05], omeroD: [0.95, 0.4, 0.05], avamS: [-0.75, 0.75, 0.1], avamD: [0.75, 0.75, 0.1], manoS: [-0.4, 1, 0], manoD: [0.4, 1, 0],
  cosciaS: [-0.3, -0.95, -0.15], cosciaD: [0.3, -0.95, 0.35], stincoS: [-0.12, -0.8, -0.6], stincoD: [0.1, -1, -0.3], piedeS: [0, -0.9, 0.3], piedeD: [0, -0.9, 0.3], h: 0.9,
});
const TUFFO = posa({
  vita: [0, -0.1, 1], torace: [0, -0.2, 1], collo: [0, 0.25, 0.97], omeroS: [-0.3, -0.45, 0.9], omeroD: [0.3, -0.45, 0.9], avamS: [0.12, -0.55, 0.85], avamD: [-0.12, -0.55, 0.85], manoS: [0, -0.4, 0.9], manoD: [0, -0.4, 0.9],
  cosciaS: [-0.14, 0.3, -0.95], cosciaD: [0.14, 0.12, -1], stincoS: [0, 0.62, -0.8], stincoD: [0, 0.35, -0.95], piedeS: [0, 0.6, -0.8], piedeD: [0, 0.3, -1], petto: [0, -0.9, 0.3], h: 0.62,
});
const ACCOSCIATO = posa({ // ci si rialza spingendo con una mano, il ginocchio già avanti
  vita: [0, 0.6, 0.8], torace: [0, 0.5, 0.86], collo: [0, 0.8, 0.6], omeroS: [-0.45, -0.85, 0.2], avamS: [-0.1, -0.95, 0.25], omeroD: [0.5, -0.3, -0.8], avamD: [0.25, 0.5, -0.8],
  cosciaS: [-0.2, -0.75, -0.62], stincoS: [0, -0.45, -0.9], piedeS: [0, -0.8, 0.5], cosciaD: [0.24, 0.1, 0.97], stincoD: [0.05, -0.98, -0.2], piedeD: [0, 0, 1], h: 0.5,
});
const VOLANTE = posa({
  vita: [-0.12, 0.8, -0.55], torace: [-0.18, 0.86, -0.42], collo: [0, 1, 0.05], spallaS: [-0.8, 0, 0.6], spallaD: [0.8, 0, -0.6], omeroS: [-0.75, 0.25, 0.6], avamS: [-0.2, 0.85, 0.5], omeroD: [0.9, 0.12, -0.45], avamD: [0.75, 0.6, -0.3], manoS: [0, 1, 0.2], manoD: [0.4, 1, 0],
  cosciaD: [0.1, 0.28, 0.96], stincoD: [0.02, 0.16, 1], piedeD: [0.1, 0.9, 0.4], cosciaS: [-0.52, -0.12, 0.85], stincoS: [0.42, -0.55, -0.72], piedeS: [0.3, -0.9, 0.1], h: 0.86,
});
const SPINGE = posa({ // verso destra
  vita: [0.22, 0.97, 0.12], torace: [0.34, 0.92, 0.18], collo: [0.12, 1, 0.12], omeroD: [0.96, 0.06, 0.3], avamD: [1, 0.12, 0.12], manoD: [0.3, 1, 0], omeroS: [0.62, -0.3, 0.74], avamS: [0.95, 0.12, 0.3], manoS: [0.3, 1, 0], guarda: [0.6, 0, 0.8],
});
const CALCIO_LATO = posa({
  vita: [-0.46, 0.86, 0.12], torace: [-0.62, 0.76, 0.12], collo: [-0.15, 1, 0.1], omeroD: [0.3, 0.1, 0.95], avamD: [-0.55, 0.6, 0.6], omeroS: [-0.9, -0.2, -0.3], avamS: [-0.55, 0.75, 0.35], manoS: [-0.4, 1, 0], manoD: [-0.2, 1, 0],
  cosciaD: [1, 0.26, 0.12], stincoD: [1, 0.16, 0.05], piedeD: [0.25, 0.75, 0.6], cosciaS: [-0.12, -1, 0.12], stincoS: [0.1, -1, -0.22], guarda: [0.75, 0, 0.66], h: 0.84,
});
export const VERGOGNA = posa({
  vita: [0, 0.95, 0.3], torace: [0, 0.9, 0.42], collo: [0.08, 1, 0.05], omeroS: [-0.42, -0.9, 0.12], avamS: [0.62, -0.62, 0.48], manoS: [0.9, -0.4, 0.2], omeroD: [0.46, -0.86, -0.22], avamD: [-0.62, -0.5, -0.6], manoD: [-0.9, -0.4, 0],
  cosciaS: [0.1, -0.96, 0.28], cosciaD: [-0.14, -0.96, 0.24], stincoS: [-0.14, -0.96, -0.26], stincoD: [0.1, -0.95, -0.3], piedeS: [0.35, -0.12, 0.9], piedeD: [-0.3, -0.12, 0.95], h: 0.8,
});

const BUSTO: OssoId[] = ['vita', 'torace', 'collo', 'spallaS', 'spallaD', 'omeroS', 'omeroD', 'avamS', 'avamD', 'manoS', 'manoD', 'guarda', 'petto'];

// ------------------------------------------------------------------

/** Una molla smorzata: dà peso a inclinazioni e atterraggi. */
class Molla {
  x = 0;
  v = 0;
  constructor(private k: number, private c: number) {}
  passo(meta: number, dt: number): number {
    for (let r = dt; r > 0; r -= 1 / 120) { const h = Math.min(r, 1 / 120); this.v += ((meta - this.x) * this.k - this.v * this.c) * h; this.x += this.v * h; }
    return this.x;
  }
}
type Volo = 'raccolto' | 'raccolto2' | 'spaccata' | 'avanti' | 'indietro' | 'vite';
interface Gesto { posa: Posa; dura: number; t: number; entra: number; esce: number; solo?: OssoId[] }
interface Pezzo { id: RipresaId; da: number; a: number; dura: number; t: number }

export class Animatore {
  /** giunti nel mondo */
  readonly g = new Float32Array(NG * 3);
  readonly guarda = new Float32Array(3);
  readonly petto = new Float32Array(3);
  readonly posa = RITTO.clona();
  /** a che punto è il passo, 0..1: i piedi battono a 0,1 e a 0,6 circa */
  fase = 0;
  private meta = new Posa();
  private tmp = new Posa();
  private scarto = new Float32Array(N * 3);
  private scartoH = 0;
  private smorza = 1;
  private stato = '';
  private rollio = new Molla(260, 22);
  private schiaccia = new Molla(520, 26);
  private becco = new Molla(140, 20);
  private volo: Volo = 'raccolto';
  private durata = 0.65;
  private salti = 0;
  private gesto: Gesto | null = null;
  private pezzo: Pezzo | null = null;
  private vTipo = 0;
  private xPrima = 0;
  private lato: 1 | -1 = 1;

  /** `x`, `y`, `s` sono quelli da disegnare, già ammorbiditi fra due passi della simulazione. */
  aggiorna(c: Corsa, x: number, y: number, s: number, dt: number, nudo = false): void {
    const v = c.v, vx = dt > 0 ? (x - this.xPrima) / dt : 0;
    this.xPrima = x;
    for (const e of c.eventi) this.evento(e, c);
    const m = this.meta, o = c.preso >= 0 ? c.p.ostacoli[c.preso] : null, tipo = o && TIPI[o.tipo];
    this.fase = (this.fase + (v * dt) / (3.1 + v * 0.13)) % 1;
    let id = c.modo as string, giro = 0, vite = 0, terra = false;

    // ---- la posa che ci vuole adesso
    if (this.pezzo && (this.pezzo.t += dt) > this.pezzo.dura) this.pezzo = null;
    if (c.modo === 'terra' || c.modo === 'sopra') {
      terra = true;
      if (this.pezzo) { const q = this.pezzo; ripresa(q.id).a(q.da + ((q.a - q.da) * q.t) / q.dura, m); id = q.id; } else this.corsa(m, v);
    } else if (c.modo === 'scivola') {
      m.copia(SCIVOLA);
      if (this.lato < 0) m.specchia();
      const u = c.tModo;
      // il terreno fa tremare tutto, il braccio libero cerca l'equilibrio, la gamba davanti rimbalza
      const br = this.lato > 0 ? 'D' : 'S', scossa = Math.sin(u * 61) * 0.09, onda = Math.sin(u * 15);
      m.metti(`omero${br}`, 0.6 * this.lato, 0.45 + onda * 0.7, -0.55).metti(`avam${br}`, (0.25 + onda * 0.5) * this.lato, 0.75, -0.6).metti('collo', onda * 0.12 * this.lato, 1, 0.05 + scossa);
      m.d[OSSO.vita * 3 + 1] += 0.4 * liscio(u / 0.5); m.d[OSSO.torace * 3 + 1] += 0.25 * liscio(u / 0.5);
      m.d[(this.lato > 0 ? OSSO.cosciaD : OSSO.cosciaS) * 3 + 1] += 0.16 * Math.abs(Math.sin(u * 24)) + scossa;
      if (c.attacca) m.metti(this.lato > 0 ? 'cosciaD' : 'cosciaS', 0.1 * this.lato, 0.34, -1);
      m.h = SCIVOLA.h + 0.02 + 0.04 * Math.abs(Math.sin(u * 27));
      // di sbieco, come sulla terra battuta: da dietro si vedono le gambe che aprono la strada
      m.gira(0, 0, this.lato * (1.05 - 0.2 * liscio(u / 0.5)));
      // il corpo è di traverso, ma gli occhi restano sulla strada
      m.metti('guarda', this.lato * 0.3 + onda * 0.08, 0.06, -1);
      // rialzarsi comincia un attimo prima della fine
      if (u > 0.4) { m.verso(ACCOSCIATO, liscio((u - 0.4) / 0.13)); if (u > 0.52) { this.corsa(this.tmp, v); m.verso(this.tmp, liscio((u - 0.52) / 0.16)); } terra = u > 0.56; }
    } else if (c.modo === 'sale') {
      const u = sat(c.tModo / Math.max(0.05, c.sale));
      ripresa('salto').a(0.04 + 0.3 * u, m);
      if (tipo?.modo === 'scavalca') m.verso(this.volteggio(), liscio((u - 0.45) / 0.5));
    } else if (c.modo === 'volteggio') m.copia(this.volteggio(sat((s - o!.m) / (tipo!.lunga + 0.15))));
    else if (c.attacca === 'volante') m.copia(RACCOLTO).verso(VOLANTE, liscio(c.tModo / 0.12));
    else if (c.cade) m.copia(TUFFO);
    else {
      // in aria: a che punto del volo siamo
      const u = sat(c.tModo / this.durata);
      id = 'aria' + this.salti;
      if (this.volo === 'raccolto') ripresa('salto').a(0.14 + 0.84 * u, m);
      else if (this.volo === 'raccolto2') ripresa('salto2').a(0.14 + 0.84 * u, m);
      else if (this.volo === 'spaccata') ripresa('spaccata').a(0.1 + 0.88 * u, m);
      else {
        const k = liscio(u / 0.24) * (1 - liscio((u - 0.68) / 0.24));
        m.copia(APERTO).verso(this.volo === 'vite' ? APERTO : RACCOLTO, k);
        if (u > 0.78) m.verso(ripresa('salto').a(0.92, this.tmp), liscio((u - 0.78) / 0.22));
        const q = liscio((u - 0.06) / 0.8) * Math.PI * 2;
        if (this.volo === 'vite') vite = q; else giro = this.volo === 'avanti' ? q : -q;
      }
    }
    if (nudo) m.versoOssa(VERGOGNA, BUSTO.filter((b) => b !== 'guarda' && b !== 'petto'), 0.92);
    if (this.gesto) {
      const q = this.gesto;
      q.t += dt;
      const k = liscio(q.t / q.entra) * (1 - liscio((q.t - q.dura + q.esce) / q.esce));
      if (q.solo) m.versoOssa(q.posa, q.solo, k); else m.verso(q.posa, k);
      if (q.t > q.dura) this.gesto = null;
    }
    if (giro || vite) m.gira(giro, 0, vite);

    // ---- cambio di situazione: si parte dalla posa che si vede e se ne smorza la differenza
    if (id !== this.stato) {
      this.stato = id;
      for (let i = 0; i < m.d.length; i++) this.scarto[i] = this.posa.d[i] - m.d[i];
      this.scartoH = this.posa.h - m.h;
      this.smorza = 1;
    }
    this.smorza *= Math.exp(-dt * 17);
    const k = this.smorza;
    for (let i = 0; i < m.d.length; i++) this.posa.d[i] = m.d[i] + this.scarto[i] * k;
    this.posa.h = m.h + this.scartoH * k;
    this.posa.norma();

    // ---- il corpo intero: si inclina di lato e in avanti con il suo peso
    const r = this.rollio.passo(Math.max(-0.42, Math.min(0.42, vx * 0.034)), dt), b = this.becco.passo(terra ? 0.1 + v * 0.017 : 0, dt), sc = this.schiaccia.passo(0, dt);
    // il peso passa da un piede all'altro: il corpo intero dondola
    const dondola = terra && !this.pezzo && c.modo !== 'scivola' ? Math.sin((this.fase + 0.15) * Math.PI * 2) * Math.min(1, v / 9) : 0;
    this.tmp.copia(this.posa).gira(b, r + dondola * 0.075, r * 0.7);
    // cambiando corsia parte prima il busto, le gambe spingono dall'altra parte e la testa resta dritta
    if (terra) {
      const { d } = this.tmp, su = (o: OssoId, x: number): void => { d[OSSO[o] * 3] += x; };
      su('vita', r * 0.35); su('torace', r * 0.45); su('collo', -r * 1.05); su('cosciaS', -Math.max(0, r) * 0.9); su('cosciaD', Math.max(0, -r) * 0.9); this.tmp.norma();
    }
    this.tmp.giunti(this.g);
    const base = terra ? y : y, h = this.posa.h + sc * (terra ? 1 : 0.2);
    for (let i = 0; i < NG; i++) { this.g[i * 3] += x - dondola * 0.035; this.g[i * 3 + 1] += base + h; this.g[i * 3 + 2] -= s; }
    for (let j = 0; j < 3; j++) { this.guarda[j] = this.tmp.d[OSSO.guarda * 3 + j]; this.petto[j] = this.tmp.d[OSSO.petto * 3 + j]; }
    // la testa resta quasi ferma: è quello che fa sembrare vivo chi corre
    if (terra) { this.guarda[0] = this.guarda[0] * 0.45 + r * 0.6; this.guarda[1] *= 0.3; }

    // ---- piedi a terra, mani sugli oggetti
    if (terra || c.modo === 'scivola') for (const l of [0, 1]) this.piede(l, y);
    else if (!(c.modo === 'aria' && c.vy > 0)) for (const l of [0, 1]) this.piede(l, 0);
    if (o && tipo && (c.modo === 'sale' || c.modo === 'volteggio') && tipo.modo === 'scavalca') {
      const z = -(o.m + Math.min(tipo.lunga * 0.55, 0.45)), cx = x;
      const w = c.modo === 'sale' ? liscio((c.tModo / c.sale - 0.55) / 0.4) : 1 - liscio((s - o.m - tipo.lunga * 0.7) / 0.35);
      if (this.vTipo !== 0) this.mano(1, cx + 0.24, tipo.alto + 0.03, z, w);
      this.mano(0, cx - (this.vTipo === 0 ? 0.42 : 0.24), tipo.alto + 0.03, z, w);
    }
  }

  private corsa(m: Posa, v: number): void {
    ripresa('corsa').a(this.fase, m);
    const { d } = m, i = (o: OssoId): number => OSSO[o] * 3, z = (o: OssoId): number => d[i(o) + 2];
    // più va forte, più la falcata si allunga
    const k = 1 + Math.min(0.5, (v - 6) * 0.045);
    for (const o of ['cosciaS', 'cosciaD'] as const) d[i(o) + 2] *= k;
    // La ripresa dal vero, vista da dietro, è un palo: qui si apre come la disegnerebbe un animatore. Gomiti larghi, un pugno su e uno giù, spalle che girano contro le anche.
    const a = Math.max(-1, Math.min(1, (z('cosciaS') - z('cosciaD')) * 0.85)), b = Math.max(-1, Math.min(1, (Math.max(0, z('stincoS')) - Math.max(0, z('stincoD'))) * 1.2));
    const va = (o: OssoId, x: number, y: number, q: number, w: number): void => { const n = i(o), l = Math.hypot(x, y, q); d[n] += (x / l - d[n]) * w; d[n + 1] += (y / l - d[n + 1]) * w; d[n + 2] += (q / l - d[n + 2]) * w; };
    for (const [l, g] of [['S', -1], ['D', 1]] as const) {
      const co = i(`coscia${l}`), st = i(`stinco${l}`), piega = Math.max(0, d[st + 2]), f = liscio((a * -g + 1) / 2), q = (x: number, y: number): number => x + (y - x) * f;
      d[co] = g * (0.11 + 0.09 * piega); d[st] = g * (0.02 + 0.2 * piega); d[st + 1] += 0.68 * piega; d[i(`piede${l}`)] = g * (0.16 + 0.3 * piega);
      va(`omero${l}`, g * q(0.8, 0.62), q(-0.42, -0.72), q(0.62, -0.42), 0.8);
      va(`avam${l}`, g * q(0.34, 0.16), q(-0.92, 0.9), q(-0.12, -0.5), 0.85);
      va(`mano${l}`, g * q(0.2, 0.05), q(-0.9, 0.95), q(-0.2, -0.3), 0.85);
    }
    const gs = 0.66 * a, ga = -0.34 * a;
    va('spallaS', -Math.cos(gs), -0.1 + 0.16 * b, -Math.sin(gs), 1); va('spallaD', Math.cos(gs), -0.1 - 0.16 * b, Math.sin(gs), 1);
    va('ancaS', -Math.cos(ga), -0.1 - 0.12 * b, -Math.sin(ga), 1); va('ancaD', Math.cos(ga), -0.1 + 0.12 * b, Math.sin(ga), 1);
    va('petto', Math.sin(gs), 0, -Math.cos(gs), 1);
    d[i('vita')] += 0.3 * b; d[i('torace')] -= 0.2 * b; d[i('collo')] -= 0.24 * b;
    // a ogni falcata si vola per un attimo
    m.h += 0.02 * k + 0.085 * k * Math.abs(Math.sin((this.fase + 0.15) * Math.PI * 2)) ** 1.3;
    m.norma();
  }
  /** la mossa scelta per questo oggetto, al punto `u` del passaggio */
  private volteggio(u = 0): Posa {
    const p = this.tmp;
    if (this.vTipo === 0) p.copia(DI_LATO).verso(SEDUTO, liscio((u - 0.55) / 0.6) * 0.45);
    else if (this.vTipo === 1) p.copia(GATTO).verso(SEDUTO, liscio((u - 0.35) / 0.6) * 0.8);
    else p.copia(SEDUTO).verso(DI_LATO, liscio((0.3 - u) / 0.3) * 0.4);
    return p;
  }
  private parte(volo: Volo, durata: number): void { this.volo = volo; this.durata = durata; this.salti++; }
  private evento(e: Evento, c: Corsa): void {
    if (e.t === 'salto') this.parte(this.salti % 3 === 1 ? 'raccolto2' : this.salti % 3 === 2 ? 'spaccata' : 'raccolto', c.y > 0.5 ? 0.85 : 0.65);
    else if (e.t === 'scivola') this.lato = this.lato > 0 ? -1 : 1;
    else if (e.t === 'atterra') {
      this.schiaccia.v -= 4.8;
      if (this.stato === 'aria-giu' || this.posa.d[OSSO.vita * 3 + 1] < 0.35) this.pezzo = { id: 'capriola', da: 0.36, a: 0.94, dura: 0.46, t: 0 };
    } else if (e.t === 'colpo') {
      this.pezzo = { id: 'inciampo', da: 0.1, a: 0.95, dura: 0.85, t: 0 };
      this.gesto = null;
      this.schiaccia.v -= 3;
    } else if (e.t === 'sbatte') this.rollio.v += 5 * (Math.random() < 0.5 ? 1 : -1);
    else if (e.t === 'mossa') this.mossa(e.mossa, c);
  }
  private mossa(m: Mossa, c: Corsa): void {
    const verso = c.x < (c.corsia - 2) * 1.9 ? 1 : -1;
    if (m === 'spinta' || m === 'laterale') {
      const p = (m === 'spinta' ? SPINGE : CALCIO_LATO).clona();
      if (verso < 0) p.specchia();
      this.gesto = { posa: p, dura: m === 'spinta' ? 0.34 : 0.4, t: 0, entra: 0.06, esce: 0.16, solo: m === 'spinta' ? BUSTO : undefined };
    } else if (m === 'rimbalzo' || m === 'trampolino') this.parte((['avanti', 'vite', 'indietro', 'spaccata'] as const)[this.salti % 4], 0.88);
    else if (m === 'parkour') this.vTipo = (this.vTipo + 1) % 3;
  }

  // ---------------------------------------------------------------- arti che arrivano dove devono

  private arto(a: number, m: number, p: number, l1: number, l2: number, x: number, y: number, z: number): void { arto(this.g, a, m, p, l1, l2, x, y, z); }
  /** mai sotto al pavimento: se la gamba ci finirebbe, si piega */
  private piede(l: number, suolo: number): void {
    const { g } = this, cav = G.cavigliaS + l, pun = G.puntaS + l, ox = g[pun * 3] - g[cav * 3], oy = g[pun * 3 + 1] - g[cav * 3 + 1], oz = g[pun * 3 + 2] - g[cav * 3 + 2], minimo = suolo + 0.045;
    if (g[cav * 3 + 1] < minimo) this.arto(G.ancaS + l, G.ginocchioS + l, cav, MISURE.coscia, MISURE.stinco, g[cav * 3], minimo, g[cav * 3 + 2]);
    g[pun * 3] = g[cav * 3] + ox; g[pun * 3 + 1] = Math.max(suolo + 0.03, g[cav * 3 + 1] + oy); g[pun * 3 + 2] = g[cav * 3 + 2] + oz;
    if (g[(G.ginocchioS + l) * 3 + 1] < suolo + 0.04) g[(G.ginocchioS + l) * 3 + 1] = suolo + 0.04;
  }
  private mano(l: number, x: number, y: number, z: number, w: number): void {
    if (w <= 0.01) return;
    const { g } = this, p = G.polsoS + l, m = G.manoS + l;
    this.arto(G.spallaS + l, G.gomitoS + l, p, MISURE.omero, MISURE.avam, g[p * 3] + (x - g[p * 3]) * w, g[p * 3 + 1] + (y - g[p * 3 + 1]) * w, g[p * 3 + 2] + (z - g[p * 3 + 2]) * w);
    g[m * 3] = g[p * 3]; g[m * 3 + 1] = g[p * 3 + 1] + 0.005; g[m * 3 + 2] = g[p * 3 + 2] - MISURE.mano;
  }
}

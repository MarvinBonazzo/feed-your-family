/**
 * Il volo: passo fisso, niente grafica, niente orologio, niente funzioni trascendenti. Dagli stessi comandi agli stessi passi esce sempre la stessa partita:
 * è così che chi guarda la classifica può rigiocarla e controllarla.
 */
import { Caso } from './caso';
import type { Ambiente } from './livelli';
import { EFFETTI, FUSI, FUSIONI, GRADI, offerte, type CartaId, type Gradi } from './poteri';
import {
  COMBO, COMBO_REGOLE, DT, GESTI, LARGA, PASTI, RISCHIO, TIPI, VERMI, VOLO, dopoDi, inRotta, primaDi, xDi,
  type Azione, type Botta, type Gesto, type Ostacolo, type Verme, type VermeTipo,
} from './regole';

/** una calamità intera: da dove a dove, e cosa la compone */
export interface Tratto { tipo: Ostacolo['tipo']; da: number; a: number; finale?: boolean }
export interface Percorso {
  seme: number;
  /** in ordine di incontro */
  ostacoli: readonly Ostacolo[];
  vermi: readonly Verme[];
  calamita: readonly Tratto[];
  /** nel volo infinito: dove si passa accanto a un nido e si lasciano i vermi */
  nidi: readonly number[];
  /** metri */
  lungo: number;
  /** da qui comincia il gran finale; Infinity se non c'è */
  finale: number;
  velocita(s: number): number;
  /** prima e ultima corsia aperta */
  aperte(s: number): readonly [number, number];
  ambiente(s: number): Ambiente;
  /** la via sicura attorno a cui è costruito: metri e corsia */
  sicura: readonly (readonly [number, number])[];
}
export type Stato = 'vola' | 'scelta' | 'nido' | 'perso';
export type Evento =
  | { t: 'verme'; i: number; tipo: VermeTipo; vale: number; punti: number; serie: number; /** chi l'ha preso: 0 il becco, altrimenti un compagno dello stormo */ chi: number }
  | { t: 'gesto'; gesto: Gesto; punti: number; molt: number; rischio: number; o: number; lato: number }
  | { t: 'combo'; id: string; punti: number }
  | { t: 'finecombo'; molt: number; lunga: number }
  | { t: 'colpo'; o: number; danno: number; botta: Botta; persi: number }
  | { t: 'parato' | 'ventata'; o: number }
  | { t: 'cambio'; verso: -1 | 1 }
  | { t: 'scelta'; carte: readonly CartaId[] }
  | { t: 'sfoglia'; quale: number }
  | { t: 'potere'; id: CartaId; grado: number }
  | { t: 'attimo'; quanto: number }
  | { t: 'botto'; quanti: number }
  | { t: 'consegna'; vermi: number; punti: number }
  | { t: 'cura'; quanto: number }
  | { t: 'calamita'; i: number; pulita: boolean }
  | { t: 'scudo' | 'bordo' | 'fenice' | 'nido' | 'perso' };

const ANELLO = 512;
/** com'è andata con un ostacolo: niente, schivato, colpito, spazzato via, tornato scarabocchio */
export const ESITO = { ignoto: 0, passato: 1, colpito: 2, spazzato: 3, sciolto: 4 } as const;
const NIENTE: readonly Azione[] = [];
/** quanti vermi servono per la prima scelta, e quanti in più ogni volta */
const BARRA = 30, BARRA_IN_PIU = 14;

export class Volo {
  k = 0;
  s = 0;
  corsia = 2;
  x = 0;
  stato: Stato = 'vola';
  vita: number = VOLO.vita;
  /** secondi di invulnerabilità rimasti */
  salvo = 0;
  /** 1 = passo pieno; dopo un colpo scende e risale */
  passo = 1;
  punti = 0;
  molt = 1;
  comboLunga = 0;
  comboMassima = 0;
  moltMassimo = 1;
  colpi = 0;
  /** vermi addosso, vermi già lasciati ai nidi, vermi persi */
  vermi = 0;
  consegnati = 0;
  persi = 0;
  /** vermi presi uno dietro l'altro */
  serie = 0;
  /** quanti piccoli hanno mangiato, alla fine */
  piccoli = 0;
  gradi: Gradi = {};
  /** quanto è piena la barra dei poteri, e quanto ci vuole */
  barra = 0;
  piena = BARRA;
  scelte = 0;
  /** le carte sul tavolo mentre si sceglie */
  carte: CartaId[] = [];
  quale = 1;
  tScelta = 0;
  /** piuma scudo pronta */
  scudo = false;
  feniceUsata = false;
  /** secondi di tempo lento rimasti */
  attimo = 0;
  eventi: Evento[] = [];
  private tScudo = 0;
  private tVento = 0;
  private tPulito = 0;
  private perfette = 0;
  private contati = 0;
  private serieT = 0;
  private filaVermi = 0;
  private fatti = new Uint8Array(ANELLO);
  private presi = new Uint8Array(ANELLO);
  /** per ogni ostacolo: l'ultimo passo in cui si era sulla sua strada */
  private inMezzo = new Int32Array(ANELLO);
  private primo = 0;
  private primoV = 0;
  private primaC = 0;
  private colpiC = 0;
  private primoN = 0;
  private codaA: Azione | '' = '';
  private codaT = 0;
  private comboT = 0;
  private fila: Gesto[] = [];
  private cambi: number[] = [];
  private resto = 0;
  private caso: Caso;

  constructor(readonly p: Percorso) { this.caso = new Caso(p.seme ^ 0x5bd1e995); this.inMezzo.fill(-9999); }
  esito(i: number): number { return i < this.primo ? ESITO.passato : this.fatti[i & (ANELLO - 1)]; }
  preso(i: number): boolean { return i < this.primoV || this.presi[i & (ANELLO - 1)] === 1; }
  get daQui(): number { return this.primo; }
  get daQuiVermi(): number { return this.primoV; }
  get t(): number { return this.k * DT; }
  /** metri al secondo adesso, senza contare il tempo lento */
  get v(): number { return this.p.velocita(this.s) * this.passo; }
  /** quanto scorre il tempo del mondo: 1 normale */
  get tempo(): number { return this.stato === 'scelta' ? 0.03 : this.attimo > 0 ? 0.42 : 1; }
  get finito(): boolean { return this.stato === 'nido' || this.stato === 'perso'; }
  /** quanto manca alla fine della combo, da 1 a 0 */
  get resta(): number { return this.comboLunga ? Math.max(0, this.comboT / COMBO_REGOLE.attesa) : 0; }

  /** Una copia da far volare per conto suo: la usa chi cerca una strada. */
  copia(): Volo {
    const c = Object.create(Volo.prototype) as Volo;
    Object.assign(c, this);
    c.fatti = this.fatti.slice(); c.presi = this.presi.slice(); c.inMezzo = this.inMezzo.slice();
    c.fila = this.fila.slice(); c.cambi = this.cambi.slice(); c.gradi = { ...this.gradi }; c.carte = this.carte.slice();
    c.caso = Object.assign(new Caso(0), this.caso);
    c.eventi = [];
    return c;
  }

  // ---------------------------------------------------------------- un passo

  passa(comandi: readonly Azione[] = NIENTE): void {
    if (this.finito) return;
    this.k++;
    if (this.stato === 'scelta') { this.scegli(comandi); return; }
    for (const a of comandi) if ((a === 'sx' || a === 'dx') && !this.sposta(a)) { this.codaA = a; this.codaT = VOLO.memoria; }
    if (this.codaA && (this.codaT -= DT) < 0) { this.codaA = ''; this.eventi.push({ t: 'bordo' }); }
    if (this.codaA && this.sposta(this.codaA)) this.codaA = '';

    const g = this.gradi, dt = DT * this.tempo, dx = (LARGA / EFFETTI.cambio(g)) * DT, meta = xDi(this.corsia);
    this.attimo = Math.max(0, this.attimo - DT);
    this.s += this.v * dt;
    this.x = Math.abs(meta - this.x) <= dx ? meta : this.x + Math.sign(meta - this.x) * dx;
    this.passo = Math.min(1, this.passo + dt * 0.7);
    this.salvo = Math.max(0, this.salvo - dt);
    this.resto += this.v * dt * COMBO_REGOLE.metro;
    const n = Math.floor(this.resto);
    this.punti += n; this.resto -= n;
    this.corpo(dt);
    this.urti();
    if (this.stato !== 'vola') return;
    this.raccogli();
    if (this.comboLunga && (this.comboT -= dt) < 0) this.finecombo();
    if (this.serie && (this.serieT -= dt) < 0) { this.serie = 0; this.filaVermi = 0; }
    while (this.primaC < this.p.calamita.length && this.p.calamita[this.primaC].a < this.s) {
      const pulita = this.colpi === this.colpiC;
      this.eventi.push({ t: 'calamita', i: this.primaC, pulita });
      this.primaC++; this.colpiC = this.colpi;
      if (pulita) this.gesto('calamita', 1, -1);
    }
    if (this.primaC < this.p.calamita.length && this.s < this.p.calamita[this.primaC].da) this.colpiC = this.colpi;
    if (this.primoN < this.p.nidi.length && this.s >= this.p.nidi[this.primoN]) { this.primoN++; this.consegna(); }
    if (this.s >= this.p.lungo) { this.arriva(); return; }
    if (this.barra >= this.piena) this.offri();
  }
  /** quello che succede da solo: brodo, piuma, vento, tratto pulito */
  private corpo(dt: number): void {
    const g = this.gradi, b = EFFETTI.brodo(g), sc = EFFETTI.scudo(g);
    if (b && this.vita < VOLO.vita) this.vita = Math.min(VOLO.vita, this.vita + b * dt);
    if (sc && !this.scudo && (this.tScudo += dt) >= sc) { this.scudo = true; this.tScudo = 0; this.eventi.push({ t: 'scudo' }); }
    this.tVento += dt;
    if ((this.tPulito += dt) >= COMBO_REGOLE.pulito) { this.tPulito = 0; this.gesto('pulito', 1, -1); }
  }

  // ---------------------------------------------------------------- comandi

  private sposta(a: Azione): boolean {
    const d = a === 'sx' ? -1 : 1, [da, fino] = this.p.aperte(this.s), c = this.corsia + d;
    if (c < da || c > fino) return false;
    this.corsia = c;
    this.eventi.push({ t: 'cambio', verso: d });
    this.cambi.push(this.k);
    if (this.cambi.length > 4) this.cambi.shift();
    // quattro cambi di fila contano solo se attorno c'è qualcosa da cui scappare
    if (this.cambi.length === 4 && this.k - this.cambi[0] < 1.7 / DT && this.vicino()) { this.cambi.length = 0; this.gesto('zigzag', 1, -1); }
    return true;
  }
  private vicino(): boolean {
    const oo = this.p.ostacoli;
    for (let i = this.primo; i < oo.length && oo[i].m - this.s < this.v * 0.9; i++) if (oo[i].m > this.s - 4) return true;
    return false;
  }

  // ---------------------------------------------------------------- incontri

  private urti(): void {
    const oo = this.p.ostacoli, v = this.v, A = ANELLO - 1;
    while (this.primo < oo.length && dopoDi(oo[this.primo]) + 3 < this.s) { const j = this.primo++ & A; this.fatti[j] = 0; this.inMezzo[j] = -9999; }
    for (let i = this.primo; i < oo.length; i++) {
      const o = oo[i], j = i & A, da = primaDi(o);
      if (da - this.s > v * VOLO.schivata) break;
      if (this.fatti[j] > ESITO.passato) continue;
      // prima dell'incontro conta dove sarà, non dove sembra essere adesso
      const rotta = inRotta(o, this.s < o.m ? o.m : this.s, this.x);
      if (this.s < da) { if (rotta) this.inMezzo[j] = this.k; continue; }
      if (rotta && this.s <= dopoDi(o)) { this.incontra(i, o); if (this.stato !== 'vola') return; continue; }
      if (this.fatti[j] === ESITO.ignoto) { this.fatti[j] = ESITO.passato; this.schivato(i, o); }
      // chi accompagna il volo si può schivare più volte: ogni volta che si sposta addosso
      else if (o.via && this.s <= dopoDi(o) && inRotta(o, this.s + v * 0.5, this.x)) this.inMezzo[j] = this.k;
      else if (o.via && this.inMezzo[j] > 0 && this.s <= dopoDi(o) && this.k - this.inMezzo[j] < 0.5 / DT && this.k - this.inMezzo[j] > 2) this.schivato(i, o);
    }
  }
  private schivato(i: number, o: Ostacolo): void {
    const j = i & (ANELLO - 1), da = (this.k - this.inMezzo[j]) * DT * this.tempo, t = TIPI[o.tipo], g = this.gradi;
    this.inMezzo[j] = -9999;
    const lato = Math.sign(this.x - (xDi(2) + this.centro(o))) || 1;
    // fra due pericoli: occupate tutte e due le corsie accanto, alla stessa altezza
    if (this.stretto(o)) this.gesto('filo', 1, i, lato);
    if (da >= VOLO.schivata) return;
    const perfetta = EFFETTI.perfetta(g);
    if (da < perfetta) {
      this.gesto('perfetta', 1 + (perfetta - da) / perfetta, i, lato);
      const a = EFFETTI.attimo(g), b = EFFETTI.botto(g);
      if (a) { this.attimo = a; this.eventi.push({ t: 'attimo', quanto: a }); }
      if (b && ++this.perfette >= b) { this.perfette = 0; this.botto(); }
    } else this.gesto(t.fam === 'animale' ? 'bestia' : 'schivata', 1 + (VOLO.schivata - da) * 0.6, i, lato);
  }
  private centro(o: Ostacolo): number { let a = 0, n = 0; for (let c = 0; c < 5; c++) if (o.corsie & (1 << c)) { a += xDi(c); n++; } return a / n; }
  private ultimoFilo = -99;
  private stretto(o: Ostacolo): boolean {
    if (o.m - this.ultimoFilo < 4) return false;
    let sx = false, dx = false;
    const oo = this.p.ostacoli;
    for (let i = this.primo; i < oo.length && oo[i].m < o.m + 2; i++) {
      const q = oo[i];
      if (q.m < o.m - 2 || this.esito(i) > ESITO.passato) continue;
      if (inRotta(q, this.s, xDi(this.corsia - 1), 0.5)) sx = true;
      if (inRotta(q, this.s, xDi(this.corsia + 1), 0.5)) dx = true;
    }
    if (sx && dx) this.ultimoFilo = o.m;
    return sx && dx;
  }
  private incontra(i: number, o: Ostacolo): void {
    const j = i & (ANELLO - 1);
    // passarci attraverso mentre non ci si può fare male non è una schivata
    if (this.salvo > 0) { this.fatti[j] = ESITO.passato; this.inMezzo[j] = -9999; return; }
    const t = TIPI[o.tipo], g = this.gradi, vento = EFFETTI.vento(g);
    if (vento && this.tVento >= vento && t.fam !== 'calamita' && t.fam !== 'animale') { this.tVento = 0; this.fatti[j] = ESITO.spazzato; this.eventi.push({ t: 'ventata', o: i }); return; }
    if (this.scudo) { this.scudo = false; this.tScudo = 0; this.salvo = VOLO.invulnerabile; this.fatti[j] = o.via ? ESITO.passato : ESITO.colpito; this.eventi.push({ t: 'parato', o: i }); return; }
    this.fatti[j] = o.via ? ESITO.passato : ESITO.colpito;
    const danno = Math.round(t.danno * EFFETTI.danno(g)), cadono = Math.min(this.vermi, Math.round(Math.max(this.vermi * VOLO.perde, 2) * (1 - EFFETTI.zampe(g))));
    this.vita = Math.max(0, this.vita - danno);
    this.vermi -= cadono; this.persi += cadono;
    this.colpi++;
    this.salvo = VOLO.invulnerabile;
    this.passo = 0.62;
    this.tPulito = 0; this.serie = 0; this.filaVermi = 0; this.perfette = 0;
    this.finecombo();
    this.eventi.push({ t: 'colpo', o: i, danno, botta: t.botta ?? 'botta', persi: cadono });
    if (this.vita > 0) return;
    const f = EFFETTI.fenice(g);
    if (f && !this.feniceUsata) { this.feniceUsata = true; this.vita = f; this.salvo = 2; this.eventi.push({ t: 'fenice' }); return; }
    this.stato = 'perso';
    this.eventi.push({ t: 'perso' });
  }

  // ---------------------------------------------------------------- vermi

  private raccogli(): void {
    const vv = this.p.vermi, g = this.gradi, r = VOLO.becco + EFFETTI.raggio(g), st = EFFETTI.stormo(g), avanti = 0.5 + Math.min(7, EFFETTI.raggio(g));
    while (this.primoV < vv.length && vv[this.primoV].m + 1.2 < this.s) this.presi[this.primoV++ & (ANELLO - 1)] = 0;
    for (let i = this.primoV; i < vv.length && vv[i].m < this.s + avanti; i++) {
      if (this.presi[i & (ANELLO - 1)]) continue;
      const w = vv[i], d = Math.abs(w.x - this.x);
      let chi = d < r ? 0 : -1;
      if (chi < 0 && w.m < this.s + 0.6) for (let n = 1; n <= st; n++) if (Math.abs(w.x - this.x - COMPAGNI[n - 1] * LARGA) < VOLO.becco) { chi = n; break; }
      if (chi >= 0) this.prendi(i, chi);
    }
  }
  private prendi(i: number, chi: number): void {
    const g = this.gradi;
    this.presi[i & (ANELLO - 1)] = 1;
    let tipo = this.p.vermi[i].tipo;
    this.contati++;
    const fo = EFFETTI.fortuna(g), dp = EFFETTI.doppi(g), dor = EFFETTI.dorata(g);
    if (tipo === 'verme' && fo && this.contati % fo === 0) tipo = (this.contati / fo) % 2 && this.vita < VOLO.vita ? 'curativo' : 'gigante';
    else if (tipo === 'verme' && dor && this.contati % dor === 0) tipo = 'dorato';
    const w = VERMI[tipo], vale = w.vale * (dp && this.contati % dp === 0 ? 2 : 1);
    this.serie++; this.serieT = 1.6;
    const punti = Math.round(w.punti * this.molt * EFFETTI.punti(g));
    this.vermi += vale; this.punti += punti;
    this.barra += w.barra * EFFETTI.barra(g);
    if (w.vita) { const q = Math.min(w.vita, VOLO.vita - this.vita); this.vita += q; this.eventi.push({ t: 'cura', quanto: q }); }
    this.eventi.push({ t: 'verme', i, tipo, vale, punti, serie: this.serie, chi });
    if (tipo !== 'verme') this.gesto('raro', 1, -1);
    if (++this.filaVermi >= COMBO_REGOLE.fila) { this.filaVermi = 0; this.gesto('fila', 1, -1); }
  }
  /** raccoglie tutto quello che c'è davanti, su ogni corsia */
  private botto(): void {
    const vv = this.p.vermi;
    let n = 0;
    for (let i = this.primoV; i < vv.length && vv[i].m < this.s + 45 && n < 40; i++) if (!this.presi[i & (ANELLO - 1)] && vv[i].m > this.s) { this.prendi(i, 0); n++; }
    this.eventi.push({ t: 'botto', quanti: n });
  }

  // ---------------------------------------------------------------- poteri

  /** tre carte, ma solo quando attorno c'è calma: mai dentro una calamità e mai con qualcosa addosso */
  private offri(): void {
    const oo = this.p.ostacoli, qui = this.s;
    if (qui > this.p.finale - this.v || this.p.lungo - qui < this.v * 5) return;
    for (let i = this.primo; i < oo.length && oo[i].m < qui + this.v * 0.55; i++) if (dopoDi(oo[i]) > qui - 1 || oo[i].via) return;
    const { fusioni, poteri } = offerte(this.gradi), carte: CartaId[] = fusioni.slice(0, 2), tutti = poteri.slice();
    while (carte.length < 3 && tutti.length) {
      // chi è già cominciato esce più spesso, e ancora di più se il suo compagno è già al massimo: così chi ci punta riesce a fonderli
      const t = this.caso.pesato(tutti, (p) => (this.gradi[p] ? 3.5 : 1) * (FUSI.some((f) => { const [a, b] = FUSIONI[f]; return (a === p && (this.gradi[b] ?? 0) >= GRADI) || (b === p && (this.gradi[a] ?? 0) >= GRADI); }) ? 3 : 1));
      carte.push(t);
      tutti.splice(tutti.indexOf(t), 1);
    }
    this.barra -= this.piena;
    this.piena = BARRA + BARRA_IN_PIU * Math.min(12, ++this.scelte);
    if (!carte.length) { this.punti += 5000; return; }
    this.carte = carte; this.quale = Math.min(1, carte.length - 1); this.tScelta = VOLO.scelta;
    this.stato = 'scelta';
    this.eventi.push({ t: 'scelta', carte });
  }
  private scegli(comandi: readonly Azione[]): void {
    this.s += this.v * DT * this.tempo;
    this.raccogli();
    this.tScelta -= DT;
    let deciso = this.tScelta <= 0;
    for (const a of comandi) {
      if (deciso) break;
      if (a === 'sx' || a === 'dx') { const q = this.quale + (a === 'sx' ? -1 : 1); if (q >= 0 && q < this.carte.length) { this.quale = q; this.eventi.push({ t: 'sfoglia', quale: q }); } } else if (a === 'ok') deciso = true;
      else { const q = a === 'uno' ? 0 : a === 'due' ? 1 : 2; if (q < this.carte.length) { this.quale = q; deciso = true; } }
    }
    if (!deciso) return;
    const id = this.carte[this.quale], g = this.gradi;
    g[id] = (g[id] ?? 0) + 1;
    if (id in FUSIONI) for (const p of FUSIONI[id as keyof typeof FUSIONI]) g[p] = 3;
    if (id === 'scudo' || id === 'uovo') { this.scudo = true; this.tScudo = 0; }
    if (id === 'vento' || id === 'uragano') this.tVento = 99;
    this.carte = [];
    this.stato = 'vola';
    // un secondo di quiete: quello che stava arrivando torna uno scarabocchio
    const oo = this.p.ostacoli, fino = this.s + this.v * VOLO.quiete;
    for (let i = this.primo; i < oo.length && primaDi(oo[i]) <= fino; i++) if (dopoDi(oo[i]) > this.s) this.fatti[i & (ANELLO - 1)] = ESITO.sciolto;
    this.eventi.push({ t: 'potere', id, grado: g[id]! });
    this.gesto('dono', 1, -1);
  }

  // ---------------------------------------------------------------- nido

  private consegna(): void {
    if (!this.vermi) return;
    const punti = this.vermi * COMBO_REGOLE.verme;
    this.eventi.push({ t: 'consegna', vermi: this.vermi, punti });
    this.consegnati += this.vermi; this.vermi = 0; this.punti += punti;
    if (this.vita < VOLO.vita) { const q = Math.min(20, VOLO.vita - this.vita); this.vita += q; this.eventi.push({ t: 'cura', quanto: q }); }
  }
  private arriva(): void {
    this.finecombo();
    let tot = 0;
    for (const w of this.p.vermi) tot += VERMI[w.tipo].vale;
    this.piccoli = 1 + (this.vermi >= tot * PASTI[1] ? 1 : 0) + (this.vermi >= tot * PASTI[2] ? 1 : 0);
    this.punti += COMBO_REGOLE.nido + this.piccoli * COMBO_REGOLE.piccolo + this.vermi * COMBO_REGOLE.verme + Math.round(this.vita) * COMBO_REGOLE.vita;
    this.consegnati += this.vermi;
    this.stato = 'nido';
    this.eventi.push({ t: 'nido' });
  }

  // ---------------------------------------------------------------- punti

  private gesto(m: Gesto, rischio: number, o: number, lato = 1): void {
    const n = this.fila.length;
    // variare e rischiare fa crescere, ripetersi fa calare
    if (n && this.fila[n - 1] === m) this.molt = Math.max(1, this.molt - 0.15);
    else this.molt = Math.min(COMBO_REGOLE.massimo, this.molt + RISCHIO[m] * (n > 1 && this.fila[n - 2] === m ? 0.6 : 1));
    this.fila.push(m);
    if (this.fila.length > 8) this.fila.shift();
    this.comboLunga++;
    this.comboT = COMBO_REGOLE.attesa;
    this.comboMassima = Math.max(this.comboMassima, this.comboLunga);
    this.moltMassimo = Math.max(this.moltMassimo, this.molt);
    const punti = Math.round((GESTI[m] * rischio * this.molt * EFFETTI.punti(this.gradi)) / 5) * 5;
    this.punti += punti;
    this.eventi.push({ t: 'gesto', gesto: m, punti, molt: this.molt, rischio, o, lato });
    // vince la combo più lunga che finisce adesso
    let bella: (typeof COMBO)[number] | null = null;
    for (const c of COMBO) {
      const l = c.gesti.length;
      if (l > this.fila.length || (bella && bella.gesti.length >= l)) continue;
      let uguale = true;
      for (let q = 0; q < l; q++) if (this.fila[this.fila.length - l + q] !== c.gesti[q]) { uguale = false; break; }
      if (uguale) bella = c;
    }
    if (!bella) return;
    const p = Math.round((bella.punti * this.molt * EFFETTI.eco(this.gradi)) / 10) * 10;
    this.punti += p;
    this.eventi.push({ t: 'combo', id: bella.id, punti: p });
  }
  private finecombo(): void {
    if (!this.comboLunga) return;
    this.eventi.push({ t: 'finecombo', molt: this.molt, lunga: this.comboLunga });
    this.molt = 1;
    this.comboLunga = 0;
    this.fila.length = 0;
  }
}
/** dove volano i compagni dello stormo, in corsie da chi li guida */
export const COMPAGNI: readonly number[] = [1, -1, 2];
export { FUSI };

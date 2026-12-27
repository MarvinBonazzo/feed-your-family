/**
 * La simulazione della corsa: passo fisso, niente grafica, niente orologio, niente funzioni trascendenti. Dagli stessi comandi agli stessi passi esce sempre
 * la stessa partita: è così che chi guarda la classifica può rigiocarla e controllarla.
 */
import {
  CAPI, COMBO, COMBO_REGOLE, DT, FISICA, LARGA, MOSSE, TIPI, corsieDi, latoDi, xDi, type Azione, type Capo, type Mossa, type Ostacolo,
} from './regole';

export interface Percorso {
  /** in ordine di incontro */
  ostacoli: readonly Ostacolo[];
  /** vestiti da raccogliere: compaiono solo se ne manca uno */
  vestiti: readonly { corsia: number; m: number }[];
  /** metri; Infinity per la corsa infinita */
  lungo: number;
  velocita(s: number): number;
  /** prima e ultima corsia aperta */
  aperte(s: number): readonly [number, number];
}
export type Stato = 'corre' | 'bacio' | 'nudo';
export type Modo = 'terra' | 'aria' | 'scivola' | 'sale' | 'volteggio' | 'sopra';
export type Evento =
  | { t: 'mossa'; mossa: Mossa; punti: number; molt: number; rischio: number; o: number }
  | { t: 'combo'; id: string; punti: number }
  | { t: 'finecombo'; molt: number; lunga: number }
  | { t: 'colpo'; capo: Capo; o: number }
  | { t: 'ripreso'; capo: Capo; v: number }
  | { t: 'salto' | 'scivola' | 'picchiata' | 'atterra' | 'cambio' | 'bacio' | 'nudo' | 'sbatte' };

const ANELLO = 128;
const morbido = (u: number): number => (u <= 0 ? 0 : u >= 1 ? 1 : u * u * (3 - 2 * u));

export class Corsa {
  k = 0;
  s = 0;
  corsia = 2;
  x = 0;
  y = 0;
  vy = 0;
  modo: Modo = 'terra';
  /** da quanto è in questo modo */
  tModo = 0;
  stato: Stato = 'corre';
  /** quanti vestiti ha addosso */
  capi = CAPI.length;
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
  /** ostacolo su cui si sta facendo parkour, oppure bersaglio del calcio o dell'atterramento */
  preso = -1;
  attacca: '' | 'volante' | 'atterramento' = '';
  cade = false;
  /** altezza da cui è partita la salita, e quanto dura */
  y0 = 0;
  sale = 0;
  private rischioP = 1;
  eventi: Evento[] = [];
  /** 1 superato, 2 atterrato o spinto, 3 lo ha colpito. Sono anelli: si ricordano solo le cose vicine */
  private fatti = new Uint8Array(ANELLO);
  private presi = new Uint8Array(ANELLO);
  private primo = 0;
  private primoV = 0;
  private coda: Azione | '' = '';
  private codaT = 0;
  private comboT = 0;
  /** ultime mosse, per moltiplicatore e combo */
  private fila: Mossa[] = [];
  /** ultima corsia lasciata, e quando */
  private lasciata = -1;
  private lasciataK = -9999;
  private inVolo = false;
  private resto = 0;

  constructor(readonly p: Percorso) {}
  private f(i: number): number { return this.fatti[i & (ANELLO - 1)]; }
  private segna(i: number, n: number): void { this.fatti[i & (ANELLO - 1)] = n; }
  /** com'è andata con un ostacolo ancora vicino */
  esito(i: number): number { return i < this.primo ? 1 : this.f(i); }
  preso_(i: number): boolean { return i < this.primoV || this.presi[i & (ANELLO - 1)] === 1; }
  get t(): number { return this.k * DT; }
  get v(): number { return this.p.velocita(this.s) * this.passo; }
  /** alza lo sguardo: il primo ostacolo che può ancora contare */
  get daQui(): number { return this.primo; }
  /** quanto manca alla fine della combo, da 1 a 0 */
  get resta(): number { return this.comboLunga ? Math.max(0, this.comboT / COMBO_REGOLE.attesa) : 0; }

  /** Una copia da far correre per conto suo: la usa chi cerca una strada. */
  copia(): Corsa {
    const c = Object.create(Corsa.prototype) as Corsa;
    Object.assign(c, this);
    c.fatti = this.fatti.slice();
    c.presi = this.presi.slice();
    c.fila = this.fila.slice();
    c.eventi = [];
    return c;
  }
  /** quello che conta per decidere se due momenti sono lo stesso momento */
  chiave(): string {
    return `${this.corsia}|${Math.round(this.x * 5)}|${this.modo}|${Math.round(this.y * 5)}|${Math.round(this.vy)}|${Math.round(this.tModo * 12)}|${this.preso}|${this.attacca}|${this.capi}|${this.coda}`;
  }

  // ---------------------------------------------------------------- un passo

  passa(comandi: readonly Azione[] = NIENTE): void {
    if (this.stato !== 'corre') return;
    this.k++;
    for (const a of comandi) if (!this.esegui(a)) { this.coda = a; this.codaT = FISICA.memoria; }
    if (this.coda && (this.codaT -= DT) < 0) this.coda = '';
    if (this.coda && this.esegui(this.coda)) this.coda = '';

    const v = this.v, prima = this.s;
    this.s += v * DT;
    this.passo = Math.min(1, this.passo + DT * 0.55);
    this.salvo = Math.max(0, this.salvo - DT);
    this.metri();
    const meta = xDi(this.corsia), dx = (LARGA / FISICA.cambio) * DT;
    this.x = Math.abs(meta - this.x) <= dx ? meta : this.x + Math.sign(meta - this.x) * dx;
    this.tModo += DT;
    this.muovi();
    this.urti(prima);
    this.raccogli();
    if (this.comboLunga && (this.comboT -= DT) < 0) this.finecombo();
    if (this.stato === 'corre' && this.s >= this.p.lungo) {
      this.finecombo();
      this.punti += COMBO_REGOLE.bacio + this.capi * COMBO_REGOLE.capo;
      this.stato = 'bacio';
      this.eventi.push({ t: 'bacio' });
    }
  }
  private metri(): void {
    this.resto += this.v * DT * COMBO_REGOLE.metro;
    const n = Math.floor(this.resto);
    this.punti += n;
    this.resto -= n;
  }
  private in(m: Modo): void { this.modo = m; this.tModo = 0; }

  private muovi(): void {
    const o = this.preso >= 0 ? this.p.ostacoli[this.preso] : null, t = o && TIPI[o.tipo];
    switch (this.modo) {
      case 'sale': {
        this.y = this.y0 + (t!.alto - this.y0) * morbido(this.tModo / this.sale);
        if (this.tModo < this.sale) break;
        if (this.f(this.preso) !== 3) this.mossa(t!.modo === 'rimbalza' ? 'rimbalzo' : t!.modo === 'corri' ? 'tetto' : 'parkour', this.rischioP, this.preso);
        if (t!.modo === 'rimbalza') this.lancia(FISICA.rimbalzo);
        else this.in(t!.modo === 'corri' ? 'sopra' : 'volteggio');
        break;
      }
      case 'volteggio': // la mano è sull'oggetto, le gambe passano
        this.y = t!.alto;
        if (this.s > o!.m + t!.lunga + 0.15) { this.vy = 1; this.in('aria'); this.preso = -1; }
        break;
      case 'sopra':
        this.y = t!.alto;
        if (this.s > o!.m + t!.lunga || Math.abs(this.x - latoDi(o!, this.s)) > LARGA * 0.6) { this.vy = 2.2; this.in('aria'); this.preso = -1; this.inVolo = true; }
        break;
      case 'scivola':
        if (this.tModo > FISICA.scivola) { this.in('terra'); this.attacca = ''; this.preso = -1; }
        break;
      case 'aria':
        this.vy -= FISICA.g * DT;
        this.y += this.vy * DT;
        if (this.y > 0) break;
        this.y = 0;
        this.vy = 0;
        this.cade = this.inVolo = false;
        this.attacca = '';
        this.preso = -1;
        this.in('terra');
        this.eventi.push({ t: 'atterra' });
        break;
      case 'terra':
        break;
    }
  }
  private lancia(vy: number): void {
    this.vy = vy;
    this.preso = -1;
    this.attacca = '';
    this.cade = false;
    this.inVolo = true;
    this.in('aria');
  }

  // ---------------------------------------------------------------- comandi

  /** falso se adesso non si può: il comando resta in memoria un attimo */
  private esegui(a: Azione): boolean {
    if (a === 'sx' || a === 'dx') { this.sposta(a === 'sx' ? -1 : 1); return true; }
    if (a === 'su') {
      if (this.modo === 'aria' || this.modo === 'sale' || this.modo === 'volteggio') return false;
      const i = this.davanti(this.corsia);
      if (i >= 0) {
        const o = this.p.ostacoli[i], t = TIPI[o.tipo], q = (o.m - this.s) / this.v;
        if (t.classe === 'sopra' && q < FISICA.parkour && t.alto > this.y + 0.1) { this.parkour(i, q); return true; }
        if (t.classe === 'persona' && q < FISICA.attacco) {
          this.preso = i;
          this.attacca = 'volante';
          this.vy = 6.4;
          this.in('aria');
          this.eventi.push({ t: 'salto' });
          return true;
        }
      }
      this.preso = -1;
      this.attacca = '';
      this.vy = FISICA.salto;
      this.inVolo = this.modo === 'sopra';
      this.in('aria');
      this.eventi.push({ t: 'salto' });
      return true;
    }
    if (this.modo === 'terra') {
      const i = this.davanti(this.corsia);
      this.attacca = '';
      this.preso = -1;
      if (i >= 0 && TIPI[this.p.ostacoli[i].tipo].classe === 'persona' && (this.p.ostacoli[i].m - this.s) / this.v < FISICA.attacco) { this.attacca = 'atterramento'; this.preso = i; }
      this.in('scivola');
      this.eventi.push({ t: 'scivola' });
      return true;
    }
    if ((this.modo === 'aria' && !this.cade) || this.modo === 'sopra') {
      if (this.y > 0.8 && this.occasione(this.corsia)) this.mossa('picchiata', 1, -1);
      this.attacca = '';
      this.preso = -1;
      this.cade = true;
      this.vy = -FISICA.picchiata;
      if (this.modo === 'sopra') this.y += 0.3;
      this.in('aria');
      this.eventi.push({ t: 'picchiata' });
      return true;
    }
    return false;
  }
  private parkour(i: number, q: number): void {
    this.preso = i;
    this.attacca = '';
    this.cade = false;
    this.y0 = this.y;
    this.sale = Math.max(0.1, q);
    this.segna(i, 1);
    this.rischioP = 1 + Math.max(0, 0.32 - q) * 2.5; // più tardi si salta, più vale
    this.in('sale');
  }
  private sposta(d: -1 | 1): void {
    const [a, b] = this.p.aperte(this.s), c = this.corsia + d;
    if (c < a || c > b) return;
    const v = this.v;
    for (let i = this.primo; i < this.p.ostacoli.length; i++) {
      const o = this.p.ostacoli[i], t = TIPI[o.tipo];
      if (o.m - this.s > v * FISICA.attacco) break;
      if (this.f(i) >= 2 || !this.occupa(o, c) || this.scavalca(o)) continue;
      const q = (o.m - this.s) / v, fine = o.m + t.lunga - this.s;
      if (fine < -FISICA.mezzo) continue;
      if (t.spinge && q > -0.02 && q < FISICA.spinta) {
        this.segna(i, 2);
        const bene = q < FISICA.spinta * 0.45;
        this.mossa(bene ? 'laterale' : 'spinta', 1 + (FISICA.spinta - q), i);
        break;
      }
      // c'è già qualcosa di fianco: ci si sbatte contro e si resta dov'era
      if (q < FISICA.mezzo / v + 0.04 && t.classe !== 'lancio' && !this.sotto(o)) {
        if (this.salvo <= 0) this.colpo(i, false);
        this.eventi.push({ t: 'sbatte' });
        return;
      }
    }
    if ((this.inVolo || this.modo === 'volteggio') && this.occasione(this.corsia)) { this.inVolo = false; this.mossa('involo', 1, -1); }
    this.lasciata = this.corsia;
    this.lasciataK = this.k;
    this.corsia = c;
    if (this.modo === 'sale') { this.segna(this.preso, 0); this.vy = 4; this.in('aria'); this.preso = -1; }
    if (this.modo === 'volteggio') { this.vy = 1.5; this.in('aria'); this.preso = -1; }
    if (this.attacca) { this.attacca = ''; this.preso = -1; }
    this.eventi.push({ t: 'cambio' });
  }

  // ---------------------------------------------------------------- incontri

  private occupa(o: Ostacolo, c: number): boolean { return c >= o.corsia && c < o.corsia + corsieDi(o); }
  /** è abbastanza in alto da passarci sopra? */
  private scavalca(o: Ostacolo): boolean {
    const t = TIPI[o.tipo];
    return t.classe === 'lancio' ? o.tipo === 'lancio_basso' && this.y > t.alto : t.classe === 'sotto' ? this.y > 1.9 : this.y > t.alto - 0.3;
  }
  private sotto(o: Ostacolo): boolean {
    const t = TIPI[o.tipo];
    return this.modo === 'scivola' && (t.classe === 'sotto' || o.tipo === 'lancio_alto');
  }
  /** il primo ostacolo ancora da superare nella corsia */
  private davanti(c: number): number {
    for (let i = this.primo; i < this.p.ostacoli.length; i++) {
      const o = this.p.ostacoli[i];
      if (o.m - this.s > 14) return -1;
      if (o.m > this.s - 0.1 && this.f(i) === 0 && this.occupa(o, c)) return i;
    }
    return -1;
  }
  /** c'è qualcosa da superare qui vicino? Senza, saltellare a vuoto non dà punti. */
  private occasione(c: number): boolean {
    const v = this.v;
    for (let i = this.primo; i < this.p.ostacoli.length; i++) {
      const o = this.p.ostacoli[i];
      if (o.m - this.s > v) return false;
      if (this.occupa(o, c)) return true;
    }
    return false;
  }

  private urti(prima: number): void {
    const oo = this.p.ostacoli;
    while (this.primo < oo.length && oo[this.primo].m + 6 < this.s) this.fatti[this.primo++ & (ANELLO - 1)] = 0;
    for (let i = this.primo; i < oo.length; i++) {
      const o = oo[i], t = TIPI[o.tipo];
      if (o.m - this.s > FISICA.mezzo + 0.6) break;
      if (this.f(i) >= 2 || i === this.preso && this.modo !== 'aria' && this.modo !== 'scivola') continue;
      const dentro = this.s + FISICA.mezzo > o.m && this.s - FISICA.mezzo < o.m + t.lunga;
      const vicino = Math.abs(this.x - latoDi(o, this.s)) < FISICA.fianco + (corsieDi(o) - 1) * LARGA / 2;
      if (dentro && vicino) this.incontra(i, o);
      if (this.stato !== 'corre') return;
      // superato di lato, dopo essersi tolti all'ultimo
      if (prima < o.m && this.s >= o.m && !vicino && this.f(i) === 0 && this.lasciata >= 0 && this.occupa(o, this.lasciata)) {
        const da = (this.k - this.lasciataK) * DT;
        if (da < 0.5) { this.segna(i, 1); this.mossa('schivata', 1 + (0.5 - da) * 2, i); }
      }
    }
  }
  private incontra(i: number, o: Ostacolo): void {
    const t = TIPI[o.tipo];
    if (t.classe === 'persona') {
      if (this.preso === i && this.attacca) {
        this.segna(i, 2);
        const q = Math.min(this.tModo, FISICA.attacco);
        this.mossa(this.attacca, 1 + (FISICA.attacco - q) * 2, i);
        if (this.attacca === 'volante') this.vy = Math.max(this.vy, 3.4);
        this.attacca = '';
        this.preso = -1;
        return;
      }
      if (this.modo === 'aria' && this.cade && this.y > 0.5) {
        this.segna(i, 2);
        this.lancia(FISICA.trampolino);
        this.mossa('trampolino', 1.2, i);
        return;
      }
      if (this.scavalca(o)) return;
      // chi scivola comunque, anche se era partito presto, la fa cadere
      if (this.modo === 'scivola') { this.segna(i, 2); this.mossa('atterramento', 1, i); return; }
      this.colpo(i, true);
      return;
    }
    if (this.sotto(o)) { if (!this.f(i)) { this.segna(i, 1); this.mossa('scivolata', 1 + Math.max(0, 0.3 - this.tModo) * 2, i); } return; }
    if (t.classe === 'sopra') {
      if (this.modo === 'sopra') return;
      if (this.modo === 'aria' && this.vy <= 0 && this.y > t.alto - 0.45 && this.y < t.alto + 0.12) {
        // ci atterra sopra
        const gia = this.f(i);
        this.segna(i, 1);
        this.preso = i;
        if (t.modo === 'rimbalza') { const forte = this.cade; this.y = t.alto; this.lancia(forte ? FISICA.rimbalzo + 1 : FISICA.rimbalzo); if (!gia) this.mossa('rimbalzo', forte ? 1.4 : 1.1, i); return; }
        this.y = t.alto;
        this.vy = 0;
        this.cade = false;
        this.in('sopra');
        if (!gia) this.mossa(t.modo === 'corri' ? 'tetto' : 'parkour', 1, i);
        return;
      }
      // un salto dato troppo presto: se le mani ci arrivano, si tira su
      if (this.modo === 'aria' && this.y > t.alto * 0.35 && this.y < t.alto && this.s < o.m + 0.2) { this.parkour(i, 0); return; }
    }
    if (this.scavalca(o)) return;
    this.colpo(i, t.classe !== 'lancio' && t.classe !== 'sotto');
  }

  // ---------------------------------------------------------------- colpi e vestiti

  private colpo(i: number, solido: boolean): void {
    this.segna(i, 3);
    const o = this.p.ostacoli[i], t = TIPI[o.tipo];
    if (solido && t.classe !== 'persona') this.rimbalzaVia(i, o);
    if (this.salvo > 0) return;
    const capo = CAPI[CAPI.length - this.capi];
    this.capi--;
    this.colpi++;
    this.salvo = FISICA.invulnerabile;
    this.passo = 0.55;
    this.finecombo();
    this.eventi.push({ t: 'colpo', capo, o: i });
    if (this.capi > 0) return;
    this.stato = 'nudo';
    this.eventi.push({ t: 'nudo' });
  }
  /** Contro una cosa solida non ci si passa attraverso: si finisce nella corsia libera più vicina, oppure ci si ruzzola sopra. */
  private rimbalzaVia(i: number, o: Ostacolo): void {
    const [a, b] = this.p.aperte(this.s);
    for (const d of this.x >= latoDi(o, this.s) ? [1, -1] : [-1, 1]) {
      const c = this.corsia + d;
      if (c < a || c > b) continue;
      let libera = true;
      for (let j = this.primo; j < this.p.ostacoli.length && this.p.ostacoli[j].m < this.s + 3; j++) {
        const q = this.p.ostacoli[j];
        if (j !== i && this.occupa(q, c) && q.m + TIPI[q.tipo].lunga > this.s - 0.5) libera = false;
      }
      if (!libera) continue;
      this.corsia = c;
      this.lasciata = -1;
      if (this.modo !== 'aria') { this.vy = 3; this.in('aria'); }
      return;
    }
    this.preso = i;
    this.attacca = '';
    this.y0 = this.y;
    this.sale = 0.12;
    this.in('sale');
  }
  private raccogli(): void {
    const vv = this.p.vestiti;
    while (this.primoV < vv.length && vv[this.primoV].m + 1 < this.s) this.presi[this.primoV++ & (ANELLO - 1)] = 0;
    for (let i = this.primoV; i < vv.length && vv[i].m < this.s + 0.5; i++) {
      if (this.presi[i & (ANELLO - 1)] || this.capi >= CAPI.length || Math.abs(this.x - xDi(vv[i].corsia)) > 0.8 || this.y > 1.6) continue;
      this.presi[i & (ANELLO - 1)] = 1;
      this.capi++;
      this.punti += COMBO_REGOLE.raccolto;
      this.eventi.push({ t: 'ripreso', capo: CAPI[CAPI.length - this.capi], v: i });
    }
  }

  // ---------------------------------------------------------------- punti

  private mossa(m: Mossa, rischio: number, o: number): void {
    const n = this.fila.length;
    if (n && this.fila[n - 1] === m) this.molt = Math.max(1, this.molt - COMBO_REGOLE.scende);
    else if (n) this.molt = Math.min(COMBO_REGOLE.massimo, this.molt + (n > 1 && this.fila[n - 2] === m ? COMBO_REGOLE.sale / 2 : COMBO_REGOLE.sale));
    this.fila.push(m);
    if (this.fila.length > 8) this.fila.shift();
    this.comboLunga++;
    this.comboT = COMBO_REGOLE.attesa;
    this.comboMassima = Math.max(this.comboMassima, this.comboLunga);
    this.moltMassimo = Math.max(this.moltMassimo, this.molt);
    const punti = Math.round((MOSSE[m] * rischio * this.molt) / 5) * 5;
    this.punti += punti;
    this.eventi.push({ t: 'mossa', mossa: m, punti, molt: this.molt, rischio, o });
    // vince la combo più lunga che finisce adesso
    let bella: (typeof COMBO)[number] | null = null;
    for (const c of COMBO) {
      const l = c.mosse.length;
      if (l > this.fila.length || (bella && bella.mosse.length >= l)) continue;
      let uguale = true;
      for (let j = 0; j < l; j++) if (this.fila[this.fila.length - l + j] !== c.mosse[j]) { uguale = false; break; }
      if (uguale) bella = c;
    }
    if (!bella) return;
    const p = Math.round((bella.punti * this.molt) / 10) * 10;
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
const NIENTE: readonly Azione[] = [];

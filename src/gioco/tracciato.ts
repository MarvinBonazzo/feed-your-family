/**
 * La linea nello spazio lungo cui si vola: curva, scende in picchiata, risale, si inclina, si avvita, si stringe e si apre. Chi conta i punti non ne sa niente:
 * per le regole il percorso è dritto, qui prende forma. Mai più di sei secondi uguali.
 */
import { Caso } from './caso';
import type { Ambiente } from './livelli';
import type { Percorso } from './volo';
import { GUARDA, preavviso } from './visibile';
import type { Terna } from './terna';

export type Mossa = 'dritto' | 'curvaSx' | 'curvaDx' | 'picchiata' | 'risalita' | 'avvitamento' | 'gola' | 'onde' | 'spirale' | 'dorso';
export interface Pezzo { mossa: Mossa; da: number; a: number; /** cambio di direzione, di pendenza e di rollio, in radianti, alla fine del pezzo */ giro: number; pend: number; rollio: number; /** quanto gira tutto il mondo attorno a chi vola, senza torcere la strada davanti: così un avvitamento non nasconde niente */ capriola: number; /** quanto si stringono le pareti, 0..1 */ stretto: number }
/** oltre queste curvature qualcosa sparirebbe dallo schermo prima del tempo (radianti al metro) */
export const CURVA_MAX = 0.0165, DOSSO_MAX = 0.0085, CONCA_MAX = 0.014, TORSIONE_MAX = 0.0135;
const liscio = (u: number): number => (u <= 0 ? 0 : u >= 1 ? 1 : u * u * (3 - 2 * u));

/** quali mosse ama ogni ambiente */
const GUSTI: Record<Ambiente, Partial<Record<Mossa, number>>> = {
  terra: { curvaSx: 3, curvaDx: 3, picchiata: 4, risalita: 3, gola: 2.5, onde: 3.5, spirale: 2.5, avvitamento: 1.5 },
  mare: { curvaSx: 2.5, curvaDx: 2.5, onde: 5, picchiata: 3.5, risalita: 3.5, spirale: 3, avvitamento: 2 },
  vulcano: { curvaSx: 3, curvaDx: 3, picchiata: 4, risalita: 3, gola: 3, avvitamento: 1.5 },
  ghiaccio: { curvaSx: 4, curvaDx: 4, picchiata: 4, risalita: 2.5, gola: 3, avvitamento: 2 },
  cielo: { curvaSx: 3, curvaDx: 3, spirale: 4, avvitamento: 4, onde: 2, picchiata: 3, risalita: 2 },
  spazio: { avvitamento: 5, dorso: 5, spirale: 3, curvaSx: 3, curvaDx: 3, picchiata: 2, risalita: 2 },
};
const PASSO = 2;
/** quanto si addolciscono, un tentativo dopo l'altro, i pezzi che nascondono qualcosa */
const DOLCE = [1, 0.8, 0.6, 0.42, 0.26, 0.12];
/** ogni quanti metri, al massimo, si deve essere saliti, scesi e aver curvato da tutte e due le parti */
const VARIA = 620;

export class Tracciato {
  readonly pezzi: Pezzo[] = [];
  /** ogni 2 metri: direzione, pendenza, rollio della strada, stretta, capriola del mondo; e posizione */
  private ang: number[] = [];
  private pos: number[] = [];
  private caso: Caso;
  /** fin dove si è costruito, e fin dove si è anche controllato: da lì in poi un pezzo può ancora cambiare */
  private fatto = 0;
  private certo = 0;
  private giro = 0;
  private pend = 0;
  private rollio = 0;
  private capriola = 0;
  private ultima: Mossa = 'dritto';
  private latoCurva = 1;
  private morbido = 1;
  /** dove si è saliti, scesi, curvato a sinistra e a destra l'ultima volta */
  private fatte: Record<'su' | 'giu' | 'sx' | 'dx', number> = { su: 0, giu: 0, sx: 0, dx: 0 };
  /** com'era prima di ognuno degli ultimi due pezzi */
  private prima: (() => void)[] = [];
  private controllo: { i: number; fino: number; giri: number } | null = null;
  private visti = 0;
  private provo = false;
  constructor(readonly p: Percorso, readonly calmo = false) { this.caso = new Caso(p.seme ^ 0x2c1b3c6d); this.pos.push(0, 0, 0); this.ang.push(0, 0, 0, 0, 0); this.finoA(400); }

  /** da qui si può tornare: tutto com'era prima del pezzo che sta per nascere */
  private segna(): () => void {
    const { fatto, giro, pend, rollio, capriola, ultima, latoCurva } = this, fatte = { ...this.fatte }, punto = this.caso.punto, n = this.pezzi.length, np = this.pos.length, na = this.ang.length;
    return () => { Object.assign(this, { fatto, giro, pend, rollio, capriola, ultima, latoCurva }); this.fatte = { ...fatte }; this.caso.punto = punto; this.pezzi.length = n; this.pos.length = np; this.ang.length = na; };
  }
  private nuovo(): void { if (this.prima.length > 1) this.prima.shift(); this.prima.push(this.segna()); this.pezzo(); }
  /**
   * Un passo di lavoro: nasce un pezzo, oppure si guarda se un ostacolo si vede in tempo, in largo e in alto. Se una curva lo nasconde si rifanno più dolci
   * gli ultimi due pezzi, con le stesse mosse; quello che è già `certo` non cambia mai, quindi ci si può volare sopra mentre il resto nasce.
   */
  private lavora(): void {
    const { p } = this, oo = p.ostacoli, c = this.controllo;
    if (!c) { this.morbido = 1; this.nuovo(); this.controllo = { i: this.visti, fino: this.fatto - GUARDA, giri: 0 }; return; }
    if (c.i >= oo.length || oo[c.i].m > c.fino) { this.controllo = null; this.visti = c.i; this.certo = this.pezzi[this.pezzi.length - 1].da; return; }
    this.provo = true;
    const bene = preavviso(this, p, oo[c.i], 1.78) >= 1.99 && preavviso(this, p, oo[c.i], 0.46) >= 1.99;
    this.provo = false;
    if (bene || c.giri >= DOLCE.length - 1) { c.i++; return; }
    // cambiano gli ultimi due pezzi: si riguarda anche chi stava nel primo dei due
    this.morbido = DOLCE[++c.giri]; c.i = this.visti;
    while (c.i > 0 && oo[c.i - 1].m >= this.certo - GUARDA) c.i--;
    const quanti = this.prima.length;
    this.prima[0](); this.prima.length = 0;
    for (let i = 0; i < quanti; i++) this.nuovo();
  }
  /** un pezzetto di lavoro per fotogramma, molto prima che serva: così in volo non si aspetta mai */
  avanti(s: number, quanto = 2): void { for (let i = 0; i < quanto && this.certo < s; i++) this.lavora(); }

  private pezzo(): void {
    const { caso, p } = this, da = this.fatto, v = p.velocita(da), arrivo = p.lungo - da < v * 9;
    let mossa: Mossa;
    if (da === 0) mossa = 'dritto';
    else if (arrivo) mossa = 'dritto';
    else {
      const g = Object.entries(GUSTI[p.ambiente(da + 10)]) as [Mossa, number][];
      // dopo una discesa si risale, dopo una curva si cambia: mai due volte la stessa
      const buone = g.filter(([m]) => m !== this.ultima && !(m === 'picchiata' && this.pend < -0.25) && !(m === 'risalita' && this.pend > 0.25) && !(m === 'avvitamento' && this.ultima === 'dorso'));
      mossa = caso.pesato(buone, (x) => x[1] * (x[0] === 'risalita' && this.pend < -0.3 ? 4 : 1) * ((x[0] === 'curvaSx' && this.latoCurva < 0) || (x[0] === 'curvaDx' && this.latoCurva > 0) ? 0.35 : 1))[0];
      // quello che manca da troppo tempo passa davanti
      const f = this.fatte, manca = ([['risalita', f.su], ['picchiata', f.giu], ['curvaSx', f.sx], ['curvaDx', f.dx]] as const).filter(([m, dove]) => da - dove > VARIA && m !== this.ultima).sort((a, b) => a[1] - b[1])[0];
      if (manca) mossa = manca[0];
    }
    const sec = da === 0 ? 2.2 : arrivo ? 12 : caso.fra(2.6, 4.4), a = Math.round((da + v * sec) / PASSO) * PASSO, L = a - da, k = this.calmo ? 0.55 : 1;
    // con una rampa morbida la curvatura massima è una volta e mezza quella media (`pieno`)
    // più si va forte più i dossi e le torsioni si allargano: davanti si deve vedere lontano uguale
    const pieno = L / 1.5, lento = Math.min(1, (20.5 / v) ** 2.3), DOSSO = DOSSO_MAX * lento * this.morbido, TORSIONE = TORSIONE_MAX * lento * this.morbido, CURVA = CURVA_MAX * this.morbido, piega = pieno * this.morbido;
    // anche spianare dopo una salita è un dosso: se nasconde qualcosa si spiana più piano
    const q: Pezzo = { mossa, da, a, giro: 0, pend: -this.pend * 0.6 * (this.pend > 0 ? this.morbido : 1), rollio: 0, capriola: 0, stretto: 0 };
    const segno = caso.si(0.5) ? 1 : -1;
    // la strada si torce poco, il resto lo fa il mondo intero che gira
    const torci = Math.min(0.75, pieno * TORSIONE) * k, verso = (r: number): number => Math.max(-torci, Math.min(torci, r - this.rollio));
    const gira = (tot: number): void => { q.rollio = verso(Math.sign(tot) * torci); q.capriola = tot - this.capriola - (this.rollio + q.rollio); };
    switch (mossa) {
      case 'dritto': q.pend = -this.pend; q.rollio = verso(0); break;
      case 'curvaSx': case 'curvaDx': { const s = mossa === 'curvaSx' ? 1 : -1; this.latoCurva = s; q.giro = s * Math.min(1.25, pieno * CURVA * caso.fra(0.8, 1)); q.rollio = verso(s * caso.fra(0.3, 0.6)); break; }
      case 'picchiata': q.pend = -Math.min(this.pend + 0.85, pieno * DOSSO) * (this.calmo ? 0.6 : 1); q.giro = segno * piega * 0.004; q.rollio = verso(segno * 0.12); break;
      case 'risalita': q.pend = Math.min(0.7 - this.pend, pieno * CONCA_MAX * 0.8) * (this.calmo ? 0.6 : 1); q.giro = segno * piega * 0.004; q.rollio = verso(0); break;
      case 'avvitamento': if (this.calmo) q.rollio = verso(segno * 0.4); else gira(this.capriola + this.rollio + segno * Math.PI * 2); q.giro = segno * piega * 0.005; break;
      case 'spirale': q.giro = segno * pieno * CURVA * 0.72; q.pend = Math.max(-pieno * DOSSO * 0.5, -0.6 - this.pend); q.rollio = verso(segno * 0.42); break;
      case 'dorso': if (this.calmo) q.rollio = verso(segno * 0.35); else gira(this.capriola + this.rollio + segno * Math.PI * caso.fra(0.8, 1.05)); q.giro = -segno * piega * 0.006; break;
      case 'gola': q.stretto = 1; q.giro = segno * piega * 0.0075; q.rollio = verso(-segno * 0.3); break;
      case 'onde': q.giro = segno * piega * 0.006; q.rollio = verso(segno * 0.22); break;
    }
    // dopo un volo a testa in giù il mondo si raddrizza da solo, nel verso più corto
    if (mossa !== 'avvitamento' && mossa !== 'dorso') q.capriola = Math.round((this.capriola + this.rollio) / (Math.PI * 2)) * Math.PI * 2 - this.capriola;
    this.ultima = mossa;
    this.pezzi.push(q);
    const g0 = this.giro, p0 = this.pend, r0 = this.rollio, c0 = this.capriola;
    let [x, y, z] = this.pos.slice(-3);
    for (let s = da + PASSO; s <= a; s += PASSO) {
      const u = (s - da) / L, e = liscio(u);
      let pend = p0 + q.pend * e;
      // onde: due gobbe che si sommano alla pendenza, e tornano a zero ai bordi
      if (mossa === 'onde') pend += Math.sin(u * Math.PI * 4) * Math.min(0.3, (L * DOSSO) / (Math.PI * 4)) * (this.calmo ? 0.5 : 1);
      const giro = g0 + q.giro * e, cp = Math.cos(pend);
      x += -Math.sin(giro) * cp * PASSO; y += Math.sin(pend) * PASSO; z += -Math.cos(giro) * cp * PASSO;
      this.pos.push(x, y, z);
      if (pend > 0.14) this.fatte.su = s; else if (pend < -0.14) this.fatte.giu = s;
      this.ang.push(giro, pend, r0 + q.rollio * e, q.stretto * Math.min(1, Math.min(u, 1 - u) * 4), c0 + q.capriola * e);
    }
    if (q.giro > 0.12) this.fatte.sx = a; else if (q.giro < -0.12) this.fatte.dx = a;
    this.giro += q.giro; this.pend += q.pend; this.rollio += q.rollio; this.capriola += q.capriola;
    this.fatto = a;
  }
  finoA(s: number): void { if (!this.provo) while (this.certo < s) this.lavora(); }
  /** angoli in un punto: direzione, pendenza, rollio, stretta, capriola */
  angoli(s: number, out: number[] = [0, 0, 0, 0, 0]): number[] {
    this.finoA(s + PASSO * 2);
    const u = Math.max(0, s) / PASSO, i = Math.floor(u), f = u - i, a = this.ang;
    for (let j = 0; j < 5; j++) out[j] = a[i * 5 + j] + (a[i * 5 + 5 + j] - a[i * 5 + j]) * f;
    return out;
  }
  private t4 = [0, 0, 0, 0, 0];
  /** posizione, destra, su, avanti nel mondo; prima della partenza il percorso è dritto */
  terna(s: number, out: Terna, da = 0): void {
    const [g, p, r] = this.angoli(s, this.t4), u = Math.max(0, s) / PASSO, i = Math.floor(u), f = u - i, q = this.pos;
    const cg = Math.cos(g), sg = Math.sin(g), cp = Math.cos(p), sp = Math.sin(p), cr = Math.cos(r), sr = Math.sin(r);
    const fx = -sg * cp, fy = sp, fz = -cg * cp;
    for (let j = 0; j < 3; j++) out[da + j] = q[i * 3 + j] + (q[i * 3 + 3 + j] - q[i * 3 + j]) * f;
    if (s < 0) { out[da] += fx * s; out[da + 1] += fy * s; out[da + 2] += fz * s; }
    // destra e su senza rollio, poi si gira attorno all'avanti: rollio positivo = inclinati a sinistra
    const dx = cg, dy = 0, dz = -sg, ux = sg * sp, uy = cp, uz = cg * sp;
    out[da + 3] = dx * cr + ux * sr; out[da + 4] = dy * cr + uy * sr; out[da + 5] = dz * cr + uz * sr;
    out[da + 6] = ux * cr - dx * sr; out[da + 7] = uy * cr - dy * sr; out[da + 8] = uz * cr - dz * sr;
    out[da + 9] = fx; out[da + 10] = fy; out[da + 11] = fz;
  }
  /** che pezzo è, in un punto */
  pezzoIn(s: number): Pezzo { this.finoA(s + PASSO * 2); let a = 0, b = this.pezzi.length - 1; while (a < b) { const m = (a + b + 1) >> 1; if (this.pezzi[m].da <= s) a = m; else b = m - 1; } return this.pezzi[a]; }
}

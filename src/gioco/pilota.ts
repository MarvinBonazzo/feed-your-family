/** Un giocatore finto che usa solo sinistra e destra: guarda avanti, sceglie una strada che si può fare, e ogni tanto la rifà. Serve alle prove, alla schermata iniziale e all'anteprima del negozio. */
import { cerca, type Via } from './cerca';
import { VOLO, bit, dopoDi, inRotta, xDi, type Azione } from './regole';
import { ESITO, type Volo } from './volo';

const VISTA = 230, RIFA = 90;
export class Pilota {
  private via: Via = [];
  private i = 0;
  private fino = -1;
  private attesa = 0;
  private stato = '';
  private colpi = 0;
  /** quando ha trovato la strada chiusa: non deve succedere mai */
  bloccato = 0;
  /** `goloso` devia verso i vermi quando può; `carta`: quale potere prende, -1 = lascia scadere il tempo */
  constructor(readonly modo: 'prudente' | 'goloso' = 'prudente', readonly carta: (c: Volo) => number = () => 1) {}
  decide(c: Volo): readonly Azione[] {
    if (c.stato === 'scelta') {
      if (this.stato !== 'scelta') { this.stato = 'scelta'; this.attesa = 70; }
      if (--this.attesa > 0) return [];
      const q = Math.min(this.carta(c), c.carte.length - 1);
      this.attesa = 25;
      return q < 0 ? [] : q === c.quale ? ['ok'] : [q < c.quale ? 'sx' : 'dx'];
    }
    if (this.stato === 'scelta' || c.s > this.fino || c.colpi !== this.colpi) { this.stato = 'vola'; this.colpi = c.colpi; this.pensa(c); }
    const out: Azione[] = [];
    while (this.i < this.via.length && this.via[this.i][0] <= c.s) out.push(this.via[this.i++][1]);
    if (!out.length && this.modo === 'goloso' && c.k % 12 === 0) { const a = this.tenta(c); if (a) { out.push(a); this.fino = -1; } }
    return out;
  }
  private pensa(c: Volo): void {
    const a = Math.min(c.p.lungo, c.s + VISTA);
    this.fino = c.s + RIFA; this.i = 0;
    // quello che è tornato scarabocchio, o che è già passato, non conta più
    const via = (i: number): boolean => c.esito(i) > ESITO.passato;
    const v = cerca(c.p, c.s, a, c.corsia, 2, c.x, via) ?? cerca(c.p, c.s, Math.min(a, c.s + 90), c.corsia, 1, c.x, via);
    if (!v) { this.bloccato++; this.fino = c.s + 4; }
    this.via = v ?? [];
  }
  /** c'è un verme nella corsia accanto e niente in mezzo? */
  private tenta(c: Volo): Azione | null {
    const vv = c.p.vermi, [a, b] = c.p.aperte(c.s), avanti = c.v * 1.5;
    if (this.i < this.via.length && this.via[this.i][0] < c.s + avanti) return null;
    const conta = (q: number): number => { let n = 0; for (let i = c.daQuiVermi; i < vv.length && vv[i].m < c.s + avanti; i++) if (!c.preso(i) && vv[i].m > c.s + 2 && Math.abs(vv[i].x - xDi(q)) < VOLO.becco) n++; return n; };
    const libera = (q: number): boolean => { const oo = c.p.ostacoli; for (let i = c.daQui; i < oo.length && oo[i].m < c.s + avanti + 4; i++) if (dopoDi(oo[i]) > c.s && (oo[i].via || inRotta(oo[i], Math.max(c.s, oo[i].m), xDi(q)))) return false; return true; };
    const qui = conta(c.corsia);
    let meglio = 0, n = qui;
    for (const d of [-1, 1]) { const q = c.corsia + d; if (q < a || q > b) continue; const k = conta(q); if (k > n && libera(q)) { n = k; meglio = d; } }
    return meglio ? (meglio < 0 ? 'sx' : 'dx') : null;
  }
}
export { bit };

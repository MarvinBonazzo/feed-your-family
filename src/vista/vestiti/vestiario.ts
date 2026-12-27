/** Da quello che si è scelto a quello che si vede: sei aspetti già pronti, uno per ogni vestito perso, così un colpo non ferma il gioco. */
import { CAPI, type Capo } from '../../gioco/regole';
import type { Tenuta } from '../../app/memoria';
import { Guardaroba, type Aspetto, type CapoVestito, type Parte, type Posto, type Sesso } from './atlante';
import { capelliLei, capelliLui } from './base';
import { articolo, partenza } from './catalogo';

export const POSTI: readonly Posto[] = ['viso', 'schiena', 'scia', 'passi', 'festa'];
/** i cinque capi che contano, più cappello e gadget */
export function scelti(sesso: Sesso, t: Tenuta, gemelli = false): { capi: Record<Capo, CapoVestito>; extra: CapoVestito[] } {
  const capi = Object.fromEntries(CAPI.map((c) => [c, articolo(t[c])?.capo ?? partenza(sesso, gemelli).find((x) => x.parte === (c as Parte))!])) as Record<Capo, CapoVestito>;
  const extra = [t.cappello, ...POSTI.map((p) => t[p])].map((id) => articolo(id)?.capo).filter((x): x is CapoVestito => !!x);
  return { capi, extra };
}
export class Vestiario {
  /** aspetti[n] = con n vestiti addosso */
  readonly aspetti: Aspetto[] = [];
  readonly capi: Record<Capo, CapoVestito>;
  private fogli: Guardaroba[] = [];
  constructor(readonly sesso: Sesso, t: Tenuta, lato = 1024, tutti = true, gemelli = false) {
    const { capi, extra } = scelti(sesso, t, gemelli), capelli = sesso === 'f' ? (gemelli ? capelliLei('#a5522a', '#3f63c4') : capelliLei()) : capelliLui(gemelli ? '#a5522a' : undefined);
    this.capi = capi;
    const fai = (parti: Capo[]): Aspetto => { const g = new Guardaroba(lato); this.fogli.push(g); return g.vesti(sesso, [...parti.map((p) => capi[p]), ...extra], capelli); };
    const pieno = fai(['mutande', 'pantaloni', 'maglia', 'scarpe', 'giacca']);
    if (!tutti) { for (let i = 0; i < 6; i++) this.aspetti[i] = pieno; return; }
    const senza = fai(['mutande', 'pantaloni', 'maglia', 'scarpe']), nudo = fai(['mutande']);
    /** stesso foglio, sagoma con un pezzo in meno */
    const meno = (a: Aspetto, parti: Capo[]): Aspetto => ({ ...a, forme: Object.assign({}, ...parti.map((p) => capi[p].forme)) });
    this.aspetti[5] = pieno; this.aspetti[4] = senza; this.aspetti[3] = meno(senza, ['mutande', 'pantaloni', 'maglia']); this.aspetti[2] = meno(senza, ['mutande', 'pantaloni']); this.aspetti[1] = nudo; this.aspetti[0] = meno(nudo, []);
  }
  libera(): void { this.fogli.forEach((g) => g.libera()); }
}

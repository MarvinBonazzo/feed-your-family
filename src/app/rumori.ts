/** Chi fa che rumore: gli eventi del volo, le calamità, e chi si incontra per strada. */
import type { TipoId } from '../gioco/regole';
import { TIPI, centroDi, spostoDi } from '../gioco/regole';
import type { Evento, Volo } from '../gioco/volo';
import { suono, type Effetto } from '../audio/suono';

const VERSI: Partial<Record<TipoId, Effetto>> = {
  bisonte: 'grosso', cervo: 'grosso', orso: 'ringhio', cinghiale: 'ringhio', rinoceronte: 'grosso', muflone: 'passa', megattera: 'balena', squalo: 'passa', polpo: 'grosso', delfino: 'foca', pipistrelli: 'pipistrelli', lucertola: 'ringhio', corvi: 'uccelli',
  orso_polare: 'ringhio', tricheco: 'foca', pinguini: 'uccelli', lupo: 'ululato', mucca: 'muggito', aquila: 'uccelli', oche: 'uccelli', civetta: 'passa', mucca_orbita: 'muggito', gatto: 'miao', balena: 'balena', manta: 'passa',
  albero: 'cade', tronco: 'cade', sradicato: 'cade', albero_fuoco: 'fuoco', masso: 'frana', masso_fuoco: 'fuoco', auto: 'motore', impiegato: 'telefono', distratto: 'telefono', pianoforte: 'cade', armadio: 'cade', bancone: 'cade', covone: 'passa',
};
export const CALAMITA: Record<'botto' | 'frana' | 'fuoco' | 'acqua' | 'tuono' | 'vento' | 'gelo', Effetto> = { botto: 'esplode', frana: 'frana', fuoco: 'fuoco', acqua: 'acqua', tuono: 'tuono', vento: 'vento', gelo: 'gelo' };
const lato = (x: number): number => Math.max(-0.8, Math.min(0.8, x / 7));
export class Rumori {
  private i = 0;
  comincia(): void { this.i = 0; }
  /** chi sta per arrivare si fa sentire poco prima */
  passo(c: Volo): void {
    const oo = c.p.ostacoli, fino = c.s + c.v * 1.5;
    for (this.i = Math.max(this.i, c.daQui); this.i < oo.length && oo[this.i].m < fino; this.i++) {
      const o = oo[this.i], v = VERSI[o.tipo], x = centroDi(o.corsie) + spostoDi(o, o.m - 4);
      if (TIPI[o.tipo].fam === 'calamita') continue;
      if (v) suono.fai(v, v === 'telefono' ? 0.3 : 0.36, { lato: lato(x - c.x), tra: 0.9 });
      suono.fai('strappo', 0.16, { lato: lato(x - c.x), tra: 0.4 });
    }
  }
  ascolta(ee: readonly Evento[], c: Volo): void {
    for (const e of ee) switch (e.t) {
      case 'cambio': suono.fai('cambio', 0.3, { lato: e.verso * 0.3 }); break;
      case 'bordo': suono.fai('bordo', 0.3, { tra: 0.2 }); break;
      case 'verme': if (e.tipo === 'verme') suono.verme(e.serie); else suono.fai(e.tipo === 'dorato' ? 'raro' : e.tipo === 'curativo' ? 'cura' : 'gigante', 0.75); break;
      case 'gesto':
        if (e.gesto === 'perfetta') { suono.fai('perfetta', 0.85, { lato: e.lato * 0.4 }); suono.accordo([7, 9, 11], 0.3, 0.05); }
        else if (e.gesto === 'schivata' || e.gesto === 'bestia' || e.gesto === 'filo') { suono.fai('schivata', 0.4 + e.rischio * 0.3, { lato: e.lato * 0.4 }); suono.nota(4 + Math.min(10, Math.floor(e.molt)), 0.2); }
        else if (e.gesto === 'calamita') suono.accordo([0, 2, 4, 7, 9, 11], 0.42, 0.07);
        else if (e.gesto === 'fila') suono.accordo([4, 7, 9], 0.3);
        break;
      case 'combo': suono.fai('combo', 0.5); suono.accordo([4, 7, 9, 11], 0.34, 0.055); break;
      case 'finecombo': if (e.lunga > 4) suono.fai('fine_combo', 0.35); break;
      case 'colpo': suono.fai(`colpo_${e.botta}` as Effetto, 1); suono.svuota(); break;
      case 'parato': suono.fai('parato', 0.9); break;
      case 'ventata': suono.fai('ventata', 0.9); break;
      case 'scudo': suono.fai('scudo', 0.5); break;
      case 'attimo': suono.fai('attimo', 0.7); break;
      case 'botto': suono.fai('botto', 0.8); break;
      case 'fenice': suono.fai('fenice', 1); break;
      case 'cura': if (e.quanto > 3) suono.fai('cura', 0.45, { tra: 0.5 }); break;
      case 'scelta': suono.fai('scelta', 0.8); break;
      case 'sfoglia': suono.fai('sfoglia', 0.7, { tono: [0.94, 1, 1.06][e.quale] ?? 1 }); break;
      case 'potere': suono.fai(e.grado ? 'potere' : 'fusione', 0.8); suono.accordo([0, 4, 7, 11], 0.36, 0.05); break;
      case 'consegna': suono.fai('imbocca', 0.8); suono.fai('pigolio', 0.8); suono.accordo([0, 2, 4, 7], 0.4); break;
      case 'nido': suono.fai('arrivo', 0.9); break;
      case 'perso': suono.fai('accartoccia', 1); suono.fai('plana', 0.8, { quando: 0.4 }); break;
      default: break;
    }
    // vento in base alla velocità, e sotto quello che c'è nel posto
    void c;
  }
}

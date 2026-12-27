/** I sei livelli e la corsa infinita: quanto sono lunghi, quanto vanno veloci, cosa ci si trova. */
import type { TipoId } from './regole';

export type LivelloId = 'matrimonio' | 'ufficio' | 'supermercato' | 'condominio' | 'fattoria' | 'aeroporto';
export type CorsaId = LivelloId | 'infinita';
export interface Livello {
  id: CorsaId;
  /** velocità alla partenza e all'arrivo, metri al secondo */
  v0: number; v1: number;
  lungo: number;
  /** da quale metro sono aperte quali corsie */
  corsie: readonly (readonly [m: number, a: number, b: number])[];
  /** difficoltà alla partenza e all'arrivo, da 0 a 1 */
  d0: number; d1: number;
  /** cosa si incontra, e quanto spesso */
  roba: Partial<Record<TipoId, number>>;
}
export const LIVELLI: readonly Livello[] = [
  {
    id: 'matrimonio', v0: 10, v1: 12.5, lungo: 720, d0: 0.02, d1: 0.24, corsie: [[0, 1, 3]],
    roba: { tavolo: 5, tavolata: 2, auto: 3, transenna: 3, barriera: 3, scala: 3, striscione: 4, tubo: 1, pianoforte: 4, betoniera: 3, cameriere: 5, invitata: 5, distratto: 2, lancio_basso: 1 },
  },
  {
    id: 'ufficio', v0: 11.2, v1: 13.8, lungo: 860, d0: 0.2, d1: 0.4, corsie: [[0, 1, 3], [430, 0, 3]],
    roba: { tavolo: 4, divano: 5, bancone: 4, cassa: 2, tubo: 2, scala: 3, tappeto: 3, armadio: 5, frigorifero: 3, distratto: 5, cameriere: 2, traslocatore: 3, invitata: 2, lancio_alto: 2, lancio_basso: 1 },
  },
  {
    id: 'supermercato', v0: 12.2, v1: 14.8, lungo: 980, d0: 0.35, d1: 0.54, corsie: [[0, 0, 3]],
    roba: { cassa: 5, bancone: 4, materasso: 4, transenna: 2, striscione: 4, tubo: 2, frigorifero: 6, armadio: 2, corridore: 4, distratto: 4, invitata: 3, cameriere: 1, lancio_basso: 4, lancio_alto: 2 },
  },
  {
    id: 'condominio', v0: 13.2, v1: 15.9, lungo: 1120, d0: 0.48, d1: 0.68, corsie: [[0, 0, 3], [560, 0, 4]],
    roba: { divano: 5, materasso: 4, tavolo: 3, cassa: 3, scala: 5, tappeto: 5, armadio: 4, pianoforte: 4, pendola: 3, betoniera: 2, traslocatore: 6, distratto: 2, invitata: 2, lancio_alto: 5, lancio_basso: 3 },
  },
  {
    id: 'fattoria', v0: 14.2, v1: 17.2, lungo: 1260, d0: 0.6, d1: 0.82, corsie: [[0, 0, 4]],
    roba: { tavolata: 3, cassa: 5, transenna: 4, divano: 3, auto: 3, striscione: 3, tubo: 4, betoniera: 3, pianoforte: 3, frigorifero: 2, corridore: 5, cameriere: 4, invitata: 4, lancio_basso: 5, lancio_alto: 3 },
  },
  {
    id: 'aeroporto', v0: 15.2, v1: 18.6, lungo: 1450, d0: 0.75, d1: 1, corsie: [[0, 0, 4]],
    roba: { bancone: 4, transenna: 4, cassa: 3, auto: 4, materasso: 2, divano: 3, scala: 4, tappeto: 3, tubo: 3, armadio: 3, pendola: 3, pianoforte: 2, frigorifero: 1, corridore: 5, traslocatore: 4, distratto: 4, cameriere: 3, lancio_alto: 4, lancio_basso: 4 },
  },
];
/** Sessanta chilometri: nessuno lo dice, ma in fondo c'è davvero la persona amata. */
export const INFINITA: Livello = {
  id: 'infinita', v0: 11, v1: 21, lungo: 60_000, d0: 0.05, d1: 1, corsie: [[0, 1, 3], [350, 0, 3], [900, 0, 4]],
  roba: Object.fromEntries(LIVELLI.flatMap((l) => Object.entries(l.roba)).reduce((m, [k, n]) => m.set(k, (m.get(k) ?? 0) + n), new Map<string, number>())),
};
export const livello = (id: CorsaId): Livello => (id === 'infinita' ? INFINITA : LIVELLI.find((l) => l.id === id)!);
export const CORSE: readonly CorsaId[] = [...LIVELLI.map((l) => l.id), 'infinita'];

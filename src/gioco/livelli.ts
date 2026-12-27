/** I sei ambienti e il volo infinito: quanto sono lunghi, quanto si va forte, cosa ci si trova. */
import type { TipoId } from './regole';

export type Ambiente = 'terra' | 'mare' | 'vulcano' | 'ghiaccio' | 'cielo' | 'spazio';
export const AMBIENTI: readonly Ambiente[] = ['terra', 'mare', 'vulcano', 'ghiaccio', 'cielo', 'spazio'];
export type CorsaId = Ambiente | 'infinita';
type Pesi = readonly (readonly [TipoId, number])[];
/** cosa abita un ambiente, diviso per famiglia */
export interface Roba { calamita: readonly TipoId[]; animali: Pesi; natura: Pesi; oggetti: Pesi; persone: Pesi }
export const ROBA: Record<Ambiente, Roba> = {
  terra: {
    calamita: ['crepa', 'frana', 'colonna', 'voragine'],
    animali: [['bisonte', 4], ['cervo', 4], ['orso', 3], ['cinghiale', 4], ['muflone', 2], ['rinoceronte', 2]],
    natura: [['albero', 5], ['tronco', 4], ['radici', 3], ['masso', 4], ['ceppo', 2]],
    oggetti: [['tavolo', 2], ['auto', 2], ['betoniera', 2], ['cassa', 1]], persone: [['fattore', 3], ['impiegato', 2], ['nonna', 1]],
  },
  mare: {
    calamita: ['onda', 'tromba', 'geyser', 'gorgo'],
    animali: [['megattera', 3], ['squalo', 4], ['tonni', 4], ['polpo', 3], ['tartaruga', 3], ['delfino', 2]],
    natura: [['scoglio', 4], ['alga', 3], ['corallo', 4], ['deriva', 4]],
    oggetti: [['tavolata', 2], ['frigorifero', 2], ['materasso', 2], ['pianoforte', 1]], persone: [['cameriere', 3], ['invitata', 2], ['corridore', 2]],
  },
  vulcano: {
    calamita: ['fontana', 'lapilli', 'nube', 'fiamme'],
    animali: [['pipistrelli', 4], ['lucertola', 4], ['corvi', 4], ['iguana', 3]],
    natura: [['albero_fuoco', 5], ['basalto', 4], ['masso_fuoco', 4]],
    oggetti: [['bancone', 2], ['armadio', 2], ['valigia', 2], ['divano', 1]], persone: [['traslocatore', 3], ['impiegato', 2], ['zia', 1]],
  },
  ghiaccio: {
    calamita: ['valanga', 'grandine', 'lastra', 'bufera'],
    animali: [['orso_polare', 4], ['tricheco', 3], ['pinguini', 4], ['lupo', 4]],
    natura: [['pino', 5], ['stalattite', 4], ['iceberg', 4]],
    oggetti: [['frigorifero', 3], ['pendola', 2], ['divano', 2], ['scala', 1]], persone: [['cameriere', 2], ['nonna', 3], ['distratto', 2]],
  },
  cielo: {
    calamita: ['tornado', 'fulmine', 'vento', 'grandinata'],
    animali: [['mucca', 5], ['aquila', 4], ['oche', 4], ['civetta', 2]],
    natura: [['sradicato', 4], ['ramo', 3], ['covone', 4], ['foglie', 3]],
    oggetti: [['auto', 3], ['tavolo', 2], ['materasso', 2], ['scala', 2], ['valigia', 1]], persone: [['impiegato', 4], ['distratto', 2], ['fattore', 2]],
  },
  spazio: {
    calamita: ['meteora', 'solare', 'buco', 'detriti'],
    animali: [['mucca_orbita', 4], ['gatto', 4], ['balena', 3], ['manta', 3]],
    natura: [['asteroide_albero', 4], ['cristallo', 4], ['anello', 3], ['luna', 3]],
    oggetti: [['pianoforte', 2], ['pendola', 2], ['armadio', 2], ['betoniera', 1], ['bancone', 1]], persone: [['zia', 2], ['corridore', 2], ['invitata', 2]],
  },
};
export interface Livello {
  id: CorsaId;
  /** velocità alla partenza e all'arrivo, metri al secondo */
  v0: number; v1: number;
  lungo: number;
  /** da quale metro sono aperte quali corsie */
  corsie: readonly (readonly [m: number, a: number, b: number])[];
  /** difficoltà alla partenza e all'arrivo, da 0 a 1 */
  d0: number; d1: number;
}
export const LIVELLI: readonly Livello[] = [
  { id: 'terra', v0: 17, v1: 20.5, lungo: 1540, d0: 0.46, d1: 0.66, corsie: [[0, 1, 3], [560, 0, 3]] },
  { id: 'mare', v0: 17.5, v1: 21.5, lungo: 1640, d0: 0.52, d1: 0.7, corsie: [[0, 1, 3], [360, 0, 3], [1080, 0, 4]] },
  { id: 'vulcano', v0: 18.5, v1: 22.5, lungo: 1780, d0: 0.58, d1: 0.77, corsie: [[0, 0, 3], [700, 0, 4]] },
  { id: 'ghiaccio', v0: 19, v1: 23.5, lungo: 1910, d0: 0.64, d1: 0.84, corsie: [[0, 0, 3], [420, 0, 4]] },
  { id: 'cielo', v0: 19.5, v1: 24.5, lungo: 2060, d0: 0.7, d1: 0.92, corsie: [[0, 0, 4]] },
  { id: 'spazio', v0: 20.5, v1: 25.5, lungo: 2240, d0: 0.77, d1: 1, corsie: [[0, 0, 4]] },
];
/** Centoventi chilometri: nessuno ci arriva, ma se ci arrivasse c'è casa. */
export const INFINITA: Livello = { id: 'infinita', v0: 17.5, v1: 27, lungo: 120_000, d0: 0.5, d1: 1, corsie: [[0, 1, 3], [450, 0, 3], [1000, 0, 4]] };
/** nel volo infinito, ogni quanti metri cambia ambiente, e quanti ne dura il passaggio */
export const TAPPA = 900, PASSAGGIO = 140;
export const livello = (id: CorsaId): Livello => (id === 'infinita' ? INFINITA : LIVELLI.find((l) => l.id === id)!);
export const CORSE: readonly CorsaId[] = [...AMBIENTI, 'infinita'];
export const ambienteDi = (id: CorsaId, s: number): Ambiente => (id === 'infinita' ? AMBIENTI[Math.floor(Math.max(0, s) / TAPPA) % AMBIENTI.length] : id);
export const velocitaDi = (l: Livello) => (s: number): number => (l.id === 'infinita' ? l.v0 + (l.v1 - l.v0) * (s / (s + 3200)) : l.v0 + (l.v1 - l.v0) * Math.min(1, Math.max(0, s / l.lungo)));
export const durezzaDi = (l: Livello) => (s: number): number => l.d0 + (l.d1 - l.d0) * (l.id === 'infinita' ? s / (s + 2600) : Math.min(1, Math.max(0, s / l.lungo)));
export const aperteDi = (l: Livello) => (s: number): readonly [number, number] => { let r = l.corsie[0]; for (const c of l.corsie) if (s >= c[0]) r = c; return [r[1], r[2]]; };

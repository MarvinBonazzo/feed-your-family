import type { Ambiente } from '../../gioco/livelli';
import type { Penna } from '../penna';
import type { Foglio } from './foglio';

export type Lingua = 'it' | 'en';
/** dove vive un disegno dello sfondo: ai bordi, più in là, sospeso in aria, enorme e lontanissimo */
export type Dove = 'bordo' | 'dietro' | 'aria' | 'gigante';
export type Moto = 'fermo' | 'dondola' | 'salta' | 'passeggia' | 'pulsa' | 'gira';
export interface Gag { /** misure vere, in metri */ w: number; h: number; dove: Dove; moto?: Moto; /** disegno alto 100 e largo in proporzione */ disegna(f: Foglio): void }
export interface Tema {
  id: Ambiente;
  /** com'è fatto il terreno: pieno, acqua che si muove, nuvole sotto, niente */
  suolo: 'terra' | 'acqua' | 'nuvole' | 'vuoto';
  /** quanto salgono i lati, e quanto sono mossi */
  sponde: number; rughe: number;
  /** colore del foglio lontano, dove tutto sbiadisce */
  carta: string;
  /** acquerello del cielo verso l'orizzonte, e della terra lontana sotto alle montagne */
  aria: string; piana: string;
  /** tre tinte che si alternano lungo la strada, a campi: il paesaggio cambia ogni pochi secondi */
  zone: readonly [string, string, string];
  /** colore dell'inchiostro delle corsie */
  corsia: string;
  /** il terreno: un quadrato di 1024 punti che si ripete, 24 metri per lato */
  terreno(p: Penna, n: number): void;
  /** il giro d'orizzonte: 4096 x 1024; l'orizzonte sta a due terzi */
  cielo(p: Penna, w: number, h: number): void;
  gag: readonly Gag[];
  /** quale disegno fa da copertina nella scelta dei livelli */
  copertina?: number;
  parole: Record<Lingua, Record<string, string>>;
}

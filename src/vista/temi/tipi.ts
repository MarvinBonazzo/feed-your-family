import type { Foglio } from '../mondo/foglio';
import type { CorsaId } from '../../gioco/livelli';
import type { Penna } from '../penna';

/** come si muove un disegno: due fotogrammi e un po' di stupidità */
export type Moto = 'fermo' | 'dondola' | 'salta' | 'passeggia' | 'pulsa' | 'gira';
export type Lingua = 'it' | 'en';
export interface Gag {
  id: string;
  /** metri */
  w: number;
  h: number;
  dove: 'vicino' | 'lontano' | 'cielo' | 'terra';
  moto?: Moto;
  /** quanto sta sollevato da terra */
  su?: number;
  disegna: (f: Foglio) => void;
}
export interface Tema {
  id: CorsaId;
  /** rumore dei passi */
  passo: 'strada' | 'acqua' | 'luna' | 'roccia' | 'paglia' | 'legno';
  /** scritta e tinta degli striscioni sotto cui si scivola */
  striscione: Record<Lingua, string>;
  tinta: string;
  /** la gag che fa da copertina nell'elenco dei livelli */
  copertina: string;
  carta: 'quadretti' | 'righe' | 'punti' | 'pentagramma' | 'millimetrata' | 'bianca';
  /** dipinge cinque corsie, larghe 1/5 ciascuna, che si ripetono ogni 12 metri */
  strada: (p: Penna, w: number, h: number) => void;
  /** profilo dell'orizzonte: foglio largo 950 e alto 100, la terra è in basso */
  orizzonte: (f: Foglio) => void;
  gag: readonly Gag[];
  /** scritte sui cartelli; | va a capo */
  parole: Record<Lingua, Record<string, string>>;
}
/** strada a pennarellate: una tinta per corsia, tratteggio fra l'una e l'altra */
export function corsie(p: Penna, w: number, h: number, tinte: readonly string[], o: { riga?: string; angolo?: number; tratto?: number } = {}): void {
  const l = w / 5;
  tinte.forEach((c, i) => {
    p.pieno([[i * l - 1, -2], [(i + 1) * l + 1, -2], [(i + 1) * l + 1, h + 2], [i * l - 1, h + 2]], c);
    p.t.save();
    p.t.globalCompositeOperation = 'multiply';
    // le righe del pennarello, uguali in cima e in fondo perché il foglio si ripete
    for (let y = 0; y < h; y += h / 32) { const k = (p.caso.n() - 0.5) * 7; for (const d of y < 40 ? [0, h] : [0]) p.linea([[i * l + 5, y + d + k], [(i + 1) * l - 5, y + d + k + (o.angolo ?? 10)]], { c: '#d9d5df', w: h / 40, alfa: 0.38, trema: 2 }); }
    p.t.restore();
  });
  const n = o.tratto ?? 4;
  for (let i = 1; i < 5; i++) for (let j = 0; j < n; j++) p.linea([[i * l, ((j + 0.22) * h) / n], [i * l + 2, ((j + 0.78) * h) / n]], { c: o.riga ?? '#6d6875', w: 11, trema: 3 });
}

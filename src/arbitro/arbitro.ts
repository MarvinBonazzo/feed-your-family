/**
 * L'arbitro della classifica: con il seme e i comandi dati rigioca la partita dall'inizio e guarda se torna tutto, al punto.
 * Gira a parte, in un file congelato per ogni versione delle regole (`public/arbitri/N.js`, lo fa `npm run arbitro`): così una partita di oggi si può
 * controllare anche quando il gioco sarà cambiato.
 */
import { AZIONI, DT, type Azione } from '../gioco/regole';
import { Corsa } from '../gioco/corsa';
import { TACCA } from '../gioco/cerca';
import { genera } from '../gioco/genera';
import { CORSE, livello, type CorsaId } from '../gioco/livelli';
import { LEZ, gettoneBuono, semeDi } from './seme';
import { PASSI_MAX, decodifica, type Traccia } from './traccia';

export interface Esito { punti: number; combo: number; vestiti: number; metri: number; tempo: number }
export interface Partita extends Esito {
  /** la chiave pubblica di chi ha giocato */
  chi: string;
  corsa: CorsaId;
  gettone: string;
}
export const esitoDi = (c: Corsa): Esito => ({ punti: c.punti, combo: c.comboMassima, vestiti: c.capi, metri: Math.floor(c.s), tempo: Math.round(c.k * DT * 10) / 10 });
export function rigioca(corsa: CorsaId, seme: number, traccia: Traccia): Corsa {
  // la corsa infinita è lunghissima: si costruisce solo il pezzo che serve
  const l = livello(corsa), ultimo = traccia.length ? traccia[traccia.length - 1][0] : 0;
  const c = new Corsa(genera(l, seme, corsa === 'infinita' ? Math.min(l.lungo, (ultimo * DT + 30) * l.v1 + 200) : l.lungo)), az: Azione[] = [];
  for (let i = 0; c.stato === 'corre' && c.k < PASSI_MAX;) {
    az.length = 0;
    while (i < traccia.length && traccia[i][0] === c.k + 1) az.push(AZIONI[traccia[i++][1]]);
    c.passa(az);
    c.eventi.length = 0;
  }
  return c;
}
/** Un programma decide a ritmo d'orologio; una mano no. */
export function macchina(t: Traccia): boolean {
  if (t.length < 24) return false;
  const v = new Map<number, number>();
  for (const [k] of t) v.set(k % TACCA, (v.get(k % TACCA) ?? 0) + 1);
  return Math.max(...v.values()) > t.length * 0.8;
}
/** vuoto se la partita è buona, sennò cosa non va */
export function controlla(p: Partita, prova: string): string {
  const t = decodifica(prova);
  if (!t || !gettoneBuono(p.gettone) || !CORSE.includes(p.corsa) || (p.gettone[0] === LEZ && p.corsa !== 'matrimonio')) return 'illeggibile';
  for (let i = 1; i < t.length; i++) if (t[i][0] < t[i - 1][0]) return 'illeggibile';
  if (macchina(t)) return 'macchina';
  const c = rigioca(p.corsa, semeDi(p.chi, p.gettone), t), e = esitoDi(c);
  return c.stato !== 'corre' && e.punti === p.punti && e.combo === p.combo && e.vestiti === p.vestiti && e.metri === p.metri && Math.abs(e.tempo - p.tempo) < 0.2 ? '' : 'non torna';
}

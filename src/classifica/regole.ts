/** Le regole della classifica: chi ci può stare e in che ordine. Niente rete e niente schermo, così si provano da sole. */
import { CAPI } from '../gioco/regole';
import { livello, type CorsaId } from '../gioco/livelli';
import type { Esito } from '../arbitro/arbitro';

/** Come si dimostra una partita: le regole con cui è stata giocata, il gettone da cui nasce la strada, i comandi dati. */
export interface Prova { m: number; g: string; p: string }
export interface Voce extends Esito {
  /** chiave pubblica: un telefono (o un computer) */
  chi: string;
  nome: string;
  /** secondi dal 1970 */
  quando: number;
  /** il messaggio firmato: ogni partita ha il suo */
  id: string;
  prova: Prova;
}
/** cambia se cambiano le regole dei punti: una classifica nuova, senza mischiare */
export const VERSIONE = 1;
export const etichetta = (c: CorsaId): string => `wannakiss${VERSIONE}${c}`;
export const scheda = (c: CorsaId): string => `wanna-kiss/${VERSIONE}/${c}`;
/** ogni partita ha la sua casella: due partite con lo stesso nome restano due righe, di chiunque siano */
export const casella = (c: CorsaId, partita: string): string => `${scheda(c)}/${partita}`;

export const NOME_MIN = 2, NOME_MAX = 14;
const liscia = (s: string): string => s.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
export const chiaveNome = (s: string): string => liscia(s).replace(/[^a-z0-9]/g, '');
export const pulisciNome = (s: string): string => s.replace(/\s+/g, ' ').replace(/'/g, '’').trim();

/** Parolacce, bestemmie e insulti in italiano e in inglese: dentro a una parola qualsiasi, oppure (`SOLE`) solo come parola a sé, perché "Penelope" e "Negroni" vanno benissimo. */
const DENTRO =
  /cazz|stronz|merd|puttan|mignott|zoccola|bagasci|coglion|minchi|vaffan|incul|bocchin|pompin|froci|ricchion|terron|bastard|pedofil|stupr|porno|vagin|clitorid|sborr|scopat|leccac|mongoloid|hitler|mussolin|nazis|fuck|shit|cunt|nigg|faggot|bitch|whore|pussy|slut|rapist|asshole|wanker|bollock|dickhead|jerkoff|blowjob|tranny|retard|paedo|pedoph|mierda|joder|madonn|(porc|can|boia|besti|ladr|maial|merd|zozz|sudici)[aeio]*d?dio|dio(porc|can|boia|besti|ladr|maial|merd|zozz|sudici)|(porc|can|maial|besti)[aeio]*(gesu|cristo)|(gesu|cristo)(porc|can|maial|besti)/;
const SOLE = /^(dio|gesu|cristo|allah|troi[aeo]|fic[ah]e?|figa|culo|culi|negr[oai]|pene|cul|duce|puta|dick|cock|rape|kike|twat|fag|arse|ass|tits|sesso|sex|penis|anal|ano|tette|zizze)$/;
const CIFRE: Record<string, string> = { 0: 'o', 1: 'i', 3: 'e', 4: 'a', 5: 's', 7: 't', 8: 'b' };
export function nomeVietato(nome: string): boolean {
  const l = liscia(nome).replace(/[0134578]/g, (c) => CIFRE[c] ?? c), unito = l.replace(/[^a-z]/g, ''), corto = unito.replace(/(.)\1+/g, '$1'); // "caaazzzo" -> "cazo"
  if (DENTRO.test(unito) || /cazo|stronzo|merda|putana|coglion|minchia|vafan|bastardo|niger$|fagot|pusy/.test(corto)) return true;
  return SOLE.test(unito) || SOLE.test(corto) || l.split(/[^a-z]+/).some((p) => SOLE.test(p));
}
export type EsitoNome = 'ok' | 'corto' | 'lungo' | 'segni' | 'vietato';
export function controllaNome(s: string): EsitoNome {
  const n = pulisciNome(s);
  // lettere latine, numeri e poco altro; pochi numeri, così non ci finisce un telefono
  if (/[^\p{Script=Latin}\d ’.\-_]/u.test(n) || (n.match(/\d/g)?.length ?? 0) > 4) return 'segni';
  if (chiaveNome(n).length < NOME_MIN) return 'corto';
  if ([...n].length > NOME_MAX) return 'lungo';
  return nomeVietato(n) ? 'vietato' : 'ok';
}

const intero = (v: unknown, max: number): v is number => typeof v === 'number' && Number.isInteger(v) && v >= 0 && v <= max;
/** Un punteggio che nel gioco può esistere davvero? È un primo setaccio che costa niente: la risposta vera la dà l'arbitro. */
export function credibile(v: Esito, c: CorsaId): boolean {
  const l = livello(c), inf = c === 'infinita';
  if (!intero(v.punti, inf ? 5e7 : 2e6) || !intero(v.combo, 5000) || !intero(v.vestiti, CAPI.length) || !intero(v.metri, l.lungo + 5) || typeof v.tempo !== 'number') return false;
  if (v.punti < 1 || !(v.tempo >= v.metri / (l.v1 * 1.05) - 1 && v.tempo < (inf ? 5400 : 400))) return false;
  if (v.vestiti > 0 && v.metri < l.lungo - 1) return false; // chi si ferma prima non ha più niente addosso
  // non più di una mossa ogni due metri, tutte al massimo
  return v.punti <= 6000 + v.metri * 2 + (v.metri / 2) * 260 * 3 * 10;
}

/** oltre questa lunghezza gli archivi non prendono più niente: basta per più di un'ora di corsa */
const LUNGO_MAX = 60_000;
/** Dal testo di un messaggio firmato a una voce della classifica; null se qualcosa non torna. */
export function leggiVoce(chi: string, quando: number, testo: string, c: CorsaId, id: string): Voce | null {
  try {
    if (!testo || testo.length > LUNGO_MAX) return null;
    const d = JSON.parse(testo) as Record<string, unknown>;
    if (typeof d.nome !== 'string' || controllaNome(d.nome) !== 'ok') return null;
    if (!Number.isInteger(d.m) || (d.m as number) < 1 || (d.m as number) > 999 || typeof d.g !== 'string' || typeof d.p !== 'string') return null;
    const v: Voce = { chi, quando, id, nome: pulisciNome(d.nome), punti: d.punti as number, combo: d.combo as number, vestiti: d.vestiti as number, metri: d.metri as number, tempo: d.tempo as number, prova: { m: d.m as number, g: d.g, p: d.p } };
    return credibile(v, c) ? v : null;
  } catch { return null; }
}
export const scriviVoce = (nome: string, v: Esito, prova: Prova): string => JSON.stringify({ nome, punti: v.punti, combo: v.combo, vestiti: v.vestiti, metri: v.metri, tempo: v.tempo, ...prova });
/** prima chi ha più punti; a pari punti chi ha più vestiti, poi chi è arrivato prima in classifica */
export const confronta = (a: Voce, b: Voce): number => b.punti - a.punti || b.vestiti - a.vestiti || a.quando - b.quando || (a.chi < b.chi ? -1 : 1);
export const ordina = (voci: Iterable<Voce>): Voce[] => [...voci].sort(confronta);

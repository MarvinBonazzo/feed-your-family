/** Quello che resta sul dispositivo: scelte, saldo, vestiti, record. Niente altro, e niente che dica chi sei. */
import type { CorsaId } from '../gioco/livelli';
import type { Lingua } from '../vista/mondo/tipi';
import type { Parte, Posto, Sesso } from '../vista/vestiti/atlante';

export type Chi = 'io' | 'amata';
/** cosa si ha addosso: un capo per parte; niente = quello di partenza, o nessuno per cappelli e gadget */
export type Tenuta = Partial<Record<Exclude<Parte, 'gadget'> | Posto, string>>;
export interface Record_ { punti: number; combo: number; capi: number; metri: number }
export interface Dati {
  v: 1;
  lingua: Lingua | null;
  io: Sesso; amata: Sesso;
  scelto: boolean;
  lezione: boolean;
  saldo: number;
  comprati: string[];
  /** una tenuta per ogni sesso: chi cambia idea ritrova i suoi vestiti */
  addosso: Record<Chi, Record<Sesso, Tenuta>>;
  completi: { sesso: Sesso; t: Tenuta }[];
  baciati: CorsaId[];
  record: Partial<Record<CorsaId, Record_>>;
  combo: Record<string, number>;
  volumi: { musica: number; voci: number; effetti: number };
  qualita: 'auto' | 'bassa' | 'media' | 'alta';
  ridotto: boolean;
  sottotitoli: boolean;
  nick: string;
  partite: number;
  /** la grafica trovata giusta per questo dispositivo, se è automatica */
  autoQ?: 'bassa' | 'media' | 'alta';
  /** a che punto è ogni mazzo di battute */
  battute: Record<string, number>;
}
const CHIAVE = 'wanna-kiss';
const vuoti = (): Dati => ({
  v: 1, lingua: null, io: 'm', amata: 'f', scelto: false, lezione: false, saldo: 0, comprati: [], addosso: { io: { m: {}, f: {} }, amata: { m: {}, f: {} } }, completi: [], baciati: [], record: {}, combo: {},
  volumi: { musica: 0.7, voci: 0.9, effetti: 0.8 }, qualita: 'auto', ridotto: matchMedia('(prefers-reduced-motion: reduce)').matches, sottotitoli: true, nick: '', partite: 0, battute: {},
});
function leggi(): Dati {
  const base = vuoti();
  try {
    const d = JSON.parse(localStorage.getItem(CHIAVE) ?? 'null') as Partial<Dati> | null;
    if (!d || d.v !== 1) return base;
    return { ...base, ...d, volumi: { ...base.volumi, ...d.volumi }, addosso: { io: { ...base.addosso.io, ...d.addosso?.io }, amata: { ...base.addosso.amata, ...d.addosso?.amata } } };
  } catch { return base; }
}
export const dati: Dati = leggi();
export function salva(): void { try { localStorage.setItem(CHIAVE, JSON.stringify(dati)); } catch { /* navigazione privata: si gioca lo stesso, senza ricordi */ } }

export const saldo = (): number => dati.saldo;
export const possiede = (id: string, prezzo: number): boolean => prezzo === 0 || dati.comprati.includes(id);
/** vero se l'acquisto è riuscito */
export function compra(id: string, prezzo: number): boolean {
  if (possiede(id, prezzo) || dati.saldo < prezzo) return false;
  dati.saldo -= prezzo;
  dati.comprati.push(id);
  salva();
  return true;
}
/** a fine corsa: i punti diventano anche soldi, e il record si aggiorna da solo */
export function segnaCorsa(id: CorsaId, r: Record_, baciato: boolean): { nuovo: boolean } {
  dati.partite++;
  dati.saldo += r.punti;
  const v = dati.record[id], nuovo = !v || r.punti > v.punti;
  if (nuovo) dati.record[id] = r;
  if (baciato && !dati.baciati.includes(id)) dati.baciati.push(id);
  salva();
  return { nuovo };
}
export const aperto = (id: CorsaId, ordine: readonly CorsaId[]): boolean => {
  if (id === 'infinita') return dati.baciati.includes('matrimonio');
  const i = ordine.indexOf(id);
  return i <= 0 || dati.baciati.includes(id) || dati.baciati.includes(ordine[i - 1]);
};

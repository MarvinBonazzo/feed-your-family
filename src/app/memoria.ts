/** Quello che resta sul dispositivo: scelte, saldo, accessori, record. Niente altro, e niente che dica chi sei. */
import type { CorsaId } from '../gioco/livelli';
import type { Lingua } from '../vista/mondo/tipi';
import type { Tenuta } from '../vista/vestiti';
import rimborsi from './rimborsi.json';

export interface Record_ { punti: number; vermi: number; combo: number; metri: number }
export interface Dati {
  v: 2;
  lingua: Lingua | null;
  saldo: number;
  comprati: string[];
  addosso: Tenuta;
  /** arredi appesi al nido */
  nido: string[];
  /** quanti piccoli hanno mangiato, al meglio; se manca, il livello non è mai finito */
  sfamati: Partial<Record<CorsaId, number>>;
  record: Partial<Record<CorsaId, Record_>>;
  combo: Record<string, number>;
  volumi: { musica: number; effetti: number };
  qualita: 'auto' | 'bassa' | 'media' | 'alta';
  /** la grafica trovata giusta per questo dispositivo, se è automatica */
  autoQ?: 'bassa' | 'media' | 'alta';
  ridotto: boolean;
  menoLampi: boolean;
  pensieri: boolean;
  nick: string;
  voli: number;
  /** la lezione dei primi secondi è già stata fatta */
  lezione: boolean;
  /** a che punto è ogni mazzo di battute */
  battute: Record<string, number>;
  /** punti restituiti dal negozio di prima, da raccontare una volta sola */
  rimborso: number;
}
const CHIAVE = 'feed-your-family', PRIMA = 'wanna-kiss';
const calmo = (): boolean => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
export const vuoti = (): Dati => ({
  v: 2, lingua: null, saldo: 0, comprati: [], addosso: {}, nido: [], sfamati: {}, record: {}, combo: {}, volumi: { musica: 0.7, effetti: 0.8 }, qualita: 'auto', ridotto: calmo(), menoLampi: calmo(), pensieri: true, nick: '', voli: 0, lezione: false, battute: {}, rimborso: 0,
});
const numero = (n: unknown, max = 1e12): number => (typeof n === 'number' && Number.isFinite(n) ? Math.max(0, Math.min(max, Math.floor(n))) : 0);
/** Chi giocava prima non perde niente: tiene il saldo, riceve indietro quello che aveva speso, e ritrova lingua e volumi. */
export function daPrima(testo: string | null): Dati | null {
  try {
    const d = JSON.parse(testo ?? 'null') as Record<string, unknown> | null;
    if (!d || d.v !== 1) return null;
    const n = vuoti(), prezzi = rimborsi as Record<string, number>, spesi = [...new Set(Array.isArray(d.comprati) ? (d.comprati as unknown[]) : [])].reduce<number>((a, id) => a + (typeof id === 'string' && Object.hasOwn(prezzi, id) ? prezzi[id] : 0), 0), v = d.volumi as Record<string, unknown> | undefined, uno = (x: unknown, b: number): number => (typeof x === 'number' && x >= 0 && x <= 1 ? x : b);
    n.saldo = numero(d.saldo) + spesi;
    n.rimborso = spesi;
    if (d.lingua === 'it' || d.lingua === 'en') n.lingua = d.lingua;
    n.volumi = { musica: uno(v?.musica, 0.7), effetti: uno(v?.effetti, 0.8) };
    if (typeof d.nick === 'string') n.nick = d.nick.slice(0, 14);
    if (typeof d.ridotto === 'boolean') n.ridotto = n.menoLampi = d.ridotto;
    if (d.qualita === 'bassa' || d.qualita === 'media' || d.qualita === 'alta') n.qualita = d.qualita;
    return n;
  } catch { return null; }
}
export function leggi(ora: string | null, prima: string | null): Dati {
  const base = vuoti();
  try {
    const d = JSON.parse(ora ?? 'null') as Partial<Dati> | null;
    if (d && d.v === 2) return { ...base, ...d, volumi: { ...base.volumi, ...d.volumi } };
  } catch { /* rovinato: si ricomincia */ }
  return daPrima(prima) ?? base;
}
const prendi = (k: string): string | null => { try { return localStorage.getItem(k); } catch { return null; } };
export const dati: Dati = leggi(prendi(CHIAVE), prendi(PRIMA));
export function salva(): void { try { localStorage.setItem(CHIAVE, JSON.stringify(dati)); } catch { /* navigazione privata: si gioca lo stesso, senza ricordi */ } }
if (dati.rimborso) salva();

export const possiede = (id: string): boolean => dati.comprati.includes(id);
/** vero se l'acquisto è riuscito */
export function compra(id: string, prezzo: number): boolean {
  if (possiede(id) || dati.saldo < prezzo) return false;
  dati.saldo -= prezzo;
  dati.comprati.push(id);
  salva();
  return true;
}
/** a fine volo: i punti diventano anche saldo, e il record si aggiorna da solo */
export function segnaVolo(id: CorsaId, r: Record_, piccoli: number): { nuovo: boolean } {
  dati.voli++;
  dati.saldo += r.punti;
  const v = dati.record[id], nuovo = !v || r.punti > v.punti;
  if (nuovo) dati.record[id] = r;
  if (piccoli) dati.sfamati[id] = Math.max(dati.sfamati[id] ?? 0, piccoli);
  salva();
  return { nuovo };
}
export const aperto = (id: CorsaId, ordine: readonly CorsaId[]): boolean => {
  if (id === 'infinita') return !!dati.sfamati[ordine[0]];
  const i = ordine.indexOf(id);
  return i <= 0 || !!dati.sfamati[id] || !!dati.sfamati[ordine[i - 1]];
};
/** si dimentica tutto, tranne come si preferisce giocare */
export function dimentica(): void { const { lingua, volumi, qualita, autoQ, ridotto, menoLampi, pensieri } = dati; Object.assign(dati, vuoti(), { lingua, volumi, qualita, autoQ, ridotto, menoLampi, pensieri }); salva(); }

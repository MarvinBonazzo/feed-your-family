/** Le partite in classifica sono vere? Lo si chiede agli arbitri, che le rigiocano dall'inizio (vedi `src/arbitro`). */
import { MOTORE } from '../arbitro/motore';
import type { Domanda, Risposta } from '../arbitro/aiutante';
import type { Partita } from '../arbitro/arbitro';
import type { CorsaId } from '../gioco/livelli';
import type { Voce } from './regole';

const arbitri = new Map<number, Worker>(), attese = new Map<number, { motore: number; ok: (r: Risposta | null) => void }>();
let contati = 0;
/** un arbitro che non si carica o non risponde si manda via, e chi aspettava lui smette di aspettare */
function congeda(motore: number): void {
  arbitri.get(motore)?.terminate();
  arbitri.delete(motore);
  for (const a of [...attese.values()]) if (a.motore === motore) a.ok(null);
}
function chiama(motore: number): Worker {
  let a = arbitri.get(motore);
  if (!a) {
    a = new Worker(`${import.meta.env.BASE_URL}arbitri/${motore}.js`);
    a.onmessage = (e: MessageEvent<Risposta>) => attese.get(e.data.n)?.ok(e.data);
    a.onerror = (e) => { e.preventDefault(); congeda(motore); };
    arbitri.set(motore, a);
  }
  return a;
}
function domanda(motore: number, q: Omit<Domanda, 'n'>, attesa: number): Promise<Risposta | null> {
  return new Promise((ok) => {
    const n = ++contati, t = setTimeout(() => congeda(motore), attesa);
    attese.set(n, { motore, ok: (r) => { clearTimeout(t); attese.delete(n); ok(r); } });
    try { chiama(motore).postMessage({ n, ...q }); } catch { congeda(motore); }
  });
}
/** la mia partita torna? Si controlla prima di mandarla, così non si promette un posto che gli altri non vedranno */
export const torna = async (p: Partita, prova: string): Promise<boolean> => { const r = await domanda(MOTORE, { p, prova }, 40_000); return r ? !r.motivo : true; };

const POSTO = 'feed-your-family.visti', TANTI = 900, corto = (id: string): string => id.slice(0, 16);
let visti: Map<string, 0 | 1> | null = null;
function memoria(): Map<string, 0 | 1> {
  if (visti) return visti;
  try { visti = new Map(JSON.parse(localStorage.getItem(POSTO) ?? '[]') as [string, 0 | 1][]); } catch { visti = new Map(); }
  return visti;
}
export function segna(id: string, buona: boolean): void {
  const m = memoria();
  m.set(corto(id), buona ? 1 : 0);
  try { localStorage.setItem(POSTO, JSON.stringify([...m].slice(-TANTI))); } catch { /* memoria non disponibile */ }
}
/** se neanche l'arbitro di oggi si carica (un browser vecchio), si mostra quello che c'è */
let senza = false;
const persi = new Set<string>();
/** vero o falso se si sa già, null se la partita è ancora da guardare */
export function verdetto(v: Voce): boolean | null {
  const m = memoria().get(corto(v.id));
  if (m !== undefined) return m === 1;
  return senza ? true : persi.has(corto(v.id)) ? false : null;
}
export async function giudica(v: Voce, corsa: CorsaId): Promise<void> {
  const q = v.prova, r = await domanda(q.m, { p: { chi: v.chi, corsa, gettone: q.g, punti: v.punti, vermi: v.vermi, combo: v.combo, metri: v.metri, tempo: v.tempo }, prova: q.p }, 20_000);
  if (r) segna(v.id, !r.motivo);
  else if (q.m === MOTORE && !(await domanda(MOTORE, { p: {} as Partita, prova: '' }, 10_000))) senza = true;
  else persi.add(corto(v.id));
}

/** Cerca come arrivare in fondo senza farsi toccare, usando solo i quattro comandi. Serve alle prove e al giocatore finto. */
import type { Corsa } from './corsa';
import { AZIONI, DT, type Azione } from './regole';

export type Comandi = [passo: number, azione: Azione][];
/** ogni quanti passi si può decidere qualcosa: 0,1 secondi */
export const TACCA = 12;
/**
 * Prova prima a non fare niente, poi ogni comando; dove ci si fa male torna indietro. Non ripassa due volte dallo stesso punto, quindi se risponde null
 * la strada non c'è davvero (a questa finezza).
 */
export function cerca(da: Corsa, finoA: number, limite = 400_000): Comandi | null {
  interface Nodo { c: Corsa; prova: number; fatta: Azione | '' }
  const visti = new Set<string>(), ordine: readonly (Azione | '')[] = ['', ...AZIONI];
  const pila: Nodo[] = [{ c: da.copia(), prova: 0, fatta: '' }];
  let conti = 0;
  while (pila.length) {
    const n = pila[pila.length - 1];
    if (n.c.s >= finoA || n.c.stato === 'bacio') return pila.filter((x) => x.fatta).map((x) => [x.c.k - TACCA, x.fatta as Azione]);
    if (n.prova >= ordine.length) { pila.pop(); continue; }
    if (++conti > limite) return null;
    const a = ordine[n.prova++], c = n.c.copia();
    for (let i = 0; i < TACCA && c.stato === 'corre'; i++) c.passa(i === 0 && a ? [a] : undefined);
    // un urto resta un urto anche se poco prima si è raccolto un vestito
    if (c.capi < n.c.capi) continue;
    const ch = `${c.k}/${c.chiave()}`;
    if (visti.has(ch)) continue;
    visti.add(ch);
    pila.push({ c, prova: 0, fatta: a });
  }
  return null;
}
export const secondi = (k: number): number => k * DT;

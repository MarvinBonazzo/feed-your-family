/** Cerca come arrivare in fondo senza farsi toccare, usando solo sinistra e destra. Serve alle prove, al giocatore finto e a chi controlla il generatore. */
import { DT, LARGA, VOLO, dopoDi, inRotta, mezzoDi, primaDi, xDi, type Azione, type Ostacolo } from './regole';
import type { Percorso } from './volo';

/** ogni quanti passi si può decidere qualcosa: un decimo di secondo */
export const TACCA = 12;
const FINE = 3; // passi per controllo: 1/40 di secondo
/** metri di margine prima e dopo ogni ostacolo, per non passare di striscio fra un controllo e l'altro */
const MARGINE = 0.35;
export type Via = [m: number, azione: Azione][];
/**
 * Esplora tutte le posizioni possibili, un decimo di secondo alla volta. Se risponde null la strada non c'è davvero.
 * `mano`: decimi di secondo che devono passare fra un comando e l'altro.
 */
export function cerca(p: Percorso, da = 0, a = p.lungo, corsia = 2, mano = 2, x0 = xDi(corsia), ignora?: (i: number) => boolean): Via | null {
  interface Nodo { x: number; c: number; pausa: number; su: Nodo | null; m: number; az: Azione | '' }
  let fronte: Nodo[] = [{ x: x0, c: corsia, pausa: 0, su: null, m: da, az: '' }], s = da, primo = 0;
  const oo = p.ostacoli, dx = (LARGA / VOLO.cambio) * DT * FINE;
  while (primo < oo.length && dopoDi(oo[primo]) < s - 60) primo++;
  while (s < a) {
    // le stesse tappe per tutti: la strada dipende solo da quanto si è volato
    const tappe: number[] = [], vicini: Ostacolo[] = [];
    let q = s;
    for (let i = 0; i < TACCA / FINE; i++) tappe.push((q += p.velocita(q) * DT * FINE));
    while (primo < oo.length && dopoDi(oo[primo]) < s - 1 && !oo.slice(primo + 1, primo + 40).some((o) => o.m < oo[primo].m)) primo++;
    for (let i = primo; i < oo.length && oo[i].m < q + 2; i++) if (dopoDi(oo[i]) + MARGINE >= s && primaDi(oo[i]) - MARGINE <= q && !ignora?.(i)) vicini.push(oo[i]);
    const dopo = new Map<number, Nodo>(), [ca, cb] = p.aperte(s);
    for (const n of fronte) for (const az of n.pausa > 0 ? NO : TUTTO) {
      const c = n.c + (az === 'sx' ? -1 : az === 'dx' ? 1 : 0);
      if (c < ca || c > cb) continue;
      let x = n.x, bene = true;
      const meta = xDi(c);
      for (const t of tappe) {
        x = Math.abs(meta - x) <= dx ? meta : x + Math.sign(meta - x) * dx;
        for (const o of vicini) if (t >= primaDi(o) - MARGINE && t <= dopoDi(o) + MARGINE && inRotta(o, t, x, mezzoDi(o) + VOLO.fianco + 0.07)) { bene = false; break; }
        if (!bene) break;
      }
      if (!bene) continue;
      const pausa = az ? mano - 1 : Math.max(0, n.pausa - 1), k = c * 100000 + Math.round((x + 9) * 100) * 8 + pausa;
      if (!dopo.has(k)) dopo.set(k, { x, c, pausa, su: az ? n : n.su, m: az ? s : n.m, az: az || n.az });
    }
    fronte = [...dopo.values()];
    if (!fronte.length) return null;
    s = q;
  }
  const via: Via = [];
  for (let n: Nodo | null = fronte[0]; n && n.az; n = n.su) via.push([n.m, n.az]);
  return via.reverse();
}
const NO = [''] as const, TUTTO = ['', 'sx', 'dx'] as const;

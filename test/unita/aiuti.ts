import { livello } from '../../src/gioco/livelli';
import { genera } from '../../src/gioco/genera';
import { Volo, type Percorso } from '../../src/gioco/volo';
import type { Azione, Ostacolo, TipoId, Verme, VermeTipo } from '../../src/gioco/regole';

/** una strada dritta fatta a mano: 20 metri al secondo, tutte le corsie aperte */
export const strada = (o: Partial<Percorso> = {}): Percorso => ({ seme: 7, ostacoli: [], vermi: [], calamita: [], nidi: [], lungo: 4000, finale: Infinity, velocita: () => 20, aperte: () => [0, 4], ambiente: () => 'terra', sicura: [[0, 2]], ...o });
export const cosa = (tipo: TipoId, m: number, corsie: number, o: Partial<Ostacolo> = {}): Ostacolo => ({ tipo, m, corsie, seme: 1, ...o });
export const vermi = (n: number, da: number, x = 0, tipo: VermeTipo = 'verme', passo = 1): Verme[] => Array.from({ length: n }, (_, i) => ({ m: da + i * passo, x, tipo }));
/** fa volare per un po', con le azioni date al momento giusto; restituisce tutto quello che è successo */
export function vola(c: Volo, sec: number, azioni: readonly (readonly [secondi: number, a: Azione])[] = []): Volo['eventi'] {
  const t0 = c.t, tutti: Volo['eventi'] = []; let i = 0;
  while (c.t < t0 + sec && !c.finito) { c.eventi = []; const az: Azione[] = []; while (i < azioni.length && t0 + azioni[i][0] <= c.t) az.push(azioni[i++][1]); c.passa(az); tutti.push(...c.eventi); }
  return tutti;
}
export const quanti = (ee: Volo['eventi'], t: string): number => ee.filter((e) => e.t === t).length;
export const daLivello = (id: Parameters<typeof livello>[0], seme: number): Volo => new Volo(genera(livello(id), seme));

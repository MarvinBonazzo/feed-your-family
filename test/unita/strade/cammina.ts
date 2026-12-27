/** Ogni strada si può fare senza farsi toccare: si cerca davvero la via, con gli stessi quattro comandi di chi gioca, e poi la si rifà per controllo. */
import { expect, it } from 'vitest';
import { cerca } from '../../../src/gioco/cerca';
import { Corsa } from '../../../src/gioco/corsa';
import { genera } from '../../../src/gioco/genera';
import { livello, type CorsaId } from '../../../src/gioco/livelli';
import { CAPI, type Azione } from '../../../src/gioco/regole';

/** SEMI=1000 nella verifica completa; di solito ne bastano meno */
const QUANTI = +(process.env.SEMI ?? 60);
export function strade(id: CorsaId, parte = 0, parti = 1, lezione = false): void {
  const n = Math.ceil(QUANTI / parti);
  it(`${id}${lezione ? ' con la lezione' : ''}: ${n} strade, tutte superabili senza un graffio`, () => {
    const l = livello(id), fino = Math.min(l.lungo, 2600), no: number[] = [];
    for (let i = 0; i < n; i++) {
      const seme = lezione ? (i % 999) + 1 : 1000 + (i * parti + parte) * 7919, c = new Corsa(genera(l, seme, fino)), v = cerca(c, fino - 1);
      if (!v) { no.push(seme); continue; }
      for (let j = 0; c.s < fino - 1 && c.stato === 'corre';) { const a: Azione[] = []; while (j < v.length && v[j][0] === c.k) a.push(v[j++][1]); c.passa(a); c.eventi.length = 0; }
      if (c.capi !== CAPI.length) no.push(seme);
    }
    expect(no).toEqual([]);
  });
}

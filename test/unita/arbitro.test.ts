import { describe, expect, it } from 'vitest';
import { readFile } from 'node:fs/promises';
import { controlla, esitoDi, macchina, type Partita } from '../../src/arbitro/arbitro';
import { codifica, decodifica } from '../../src/arbitro/traccia';
import { gettone, gettoneBuono, semeDi } from '../../src/arbitro/seme';
import { MOTORE } from '../../src/arbitro/motore';
import { Corsa } from '../../src/gioco/corsa';
import { cerca } from '../../src/gioco/cerca';
import { genera } from '../../src/gioco/genera';
import { livello, type CorsaId } from '../../src/gioco/livelli';
import { AZIONI, type Azione } from '../../src/gioco/regole';
// @ts-expect-error: è uno script, senza tipi
import { fai } from '../../strumenti/arbitro.mjs';

const chi = 'ab'.repeat(32);
/** una partita giocata con mani un po' tremanti */
function partita(corsa: CorsaId, g: string): { p: Partita; prova: string } {
  const c = new Corsa(genera(livello(corsa), semeDi(chi, g))), fatte: [number, number][] = [];
  let n = 7;
  while (c.stato === 'corre') {
    n = (n * 48271) % 2147483647;
    const v = cerca(c, Math.min(c.p.lungo, c.s + 60), 20000)?.[0], k = v ? Math.max(c.k, v[0] - (n % 11)) : c.k + 50, fine = c.s + 58;
    while (c.k < k && c.stato === 'corre' && c.s < fine) c.passa();
    if (v && c.stato === 'corre' && c.k >= k) { fatte.push([c.k + 1, AZIONI.indexOf(v[1] as Azione)]); c.passa([v[1]]); }
    c.eventi.length = 0;
  }
  return { p: { chi, corsa, gettone: g, ...esitoDi(c) }, prova: codifica(fatte) };
}
describe('arbitro', () => {
  const g = 'abcd1234efgh', { p, prova } = partita('ufficio', g);
  it('una partita vera passa', () => expect(controlla(p, prova)).toBe(''));
  it('un punto in più, un vestito in più, un altro nome sulla chiave, un’altra strada: no', () => {
    for (const x of [{ punti: p.punti + 1 }, { vestiti: 5 - (p.vestiti === 5 ? 1 : 0) }, { chi: 'cd'.repeat(32) }, { gettone: 'abcd1234efgi' }, { corsa: 'fattoria' as const }, { combo: p.combo + 3 }]) expect(controlla({ ...p, ...x }, prova), JSON.stringify(x)).not.toBe('');
    expect(controlla(p, prova.slice(0, -4))).not.toBe('');
    expect(controlla(p, '')).not.toBe('');
    expect(controlla(p, '***')).toBe('illeggibile');
  });
  it('la strada della lezione vale solo per il primo livello', () => { const z = `z${g.slice(1)}`; expect(controlla({ ...p, gettone: z }, prova)).toBe('illeggibile'); expect(semeDi(chi, z)).toBeLessThan(1000); expect(semeDi(chi, g)).toBeGreaterThanOrEqual(1000); });
  it('chi preme a ritmo d’orologio è un programma', () => { expect(macchina(Array.from({ length: 40 }, (_, i) => [i * 24 + 1, 0]))).toBe(true); expect(macchina(Array.from({ length: 40 }, (_, i) => [i * 25 + ((i * i) % 7), 0]))).toBe(false); });
  it('i comandi si scrivono e si rileggono uguali', () => { const t: [number, number][] = [[1, 0], [1, 3], [500, 2], [70000, 1]]; expect(decodifica(codifica(t))).toEqual(t); for (let i = 0; i < 50; i++) { expect(gettoneBuono(gettone())).toBe(true); expect(gettone()[0]).not.toBe('z'); expect(gettone(true)[0]).toBe('z'); } });
  it('il file congelato è quello di queste regole', async () => { const { motore, codice } = await fai(); expect(motore).toBe(MOTORE); expect(await readFile(`public/arbitri/${MOTORE}.js`, 'utf8')).toBe(codice); });
});

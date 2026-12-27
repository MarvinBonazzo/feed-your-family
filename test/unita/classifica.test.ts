/** Chi può stare in classifica: l'arbitro rigioca i voli, i nomi si controllano, i punteggi impossibili si scartano prima. */
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { describe, expect, test } from 'vitest';
import { controlla, esitoDi, rigioca, type Partita } from '../../src/arbitro/arbitro';
import { MOTORE } from '../../src/arbitro/motore';
import { gettone, gettoneBuono, semeDi } from '../../src/arbitro/seme';
import { codifica, decodifica } from '../../src/arbitro/traccia';
import { PIU_PUNTI, PIU_VERMI, controllaNome, credibile, leggiVoce, ordina, scriviVoce, type EsitoNome, type Voce } from '../../src/classifica/regole';
import { LEZIONE, genera } from '../../src/gioco/genera';
import { CORSE, livello, type CorsaId } from '../../src/gioco/livelli';
import { AZIONI } from '../../src/gioco/regole';
import { Volo } from '../../src/gioco/volo';
import { Pilota } from '../../src/gioco/pilota';

const chi = 'ab'.repeat(32);
/** un volo vero, con i comandi spostati di qualche centesimo come farebbe una mano */
function gioca(corsa: CorsaId, g: string, metri = Infinity): { p: Partita; prova: string } {
  const c = new Volo(genera(livello(corsa), semeDi(chi, g), corsa === 'infinita' ? 5000 : undefined)), pi = new Pilota('goloso', (q) => q.scelte % 3), cc: [number, number][] = [];
  let coda: [number, number][] = [], k = 0;
  while (!c.finito) {
    // dopo un po' chi gioca all'infinito smette di schivare
    if (c.s < metri) for (const a of pi.decide(c)) coda.push([c.k + 1 + (k++ * 7) % 11, AZIONI.indexOf(a)]);
    const ora = coda.filter(([q]) => q <= c.k + 1); coda = coda.filter(([q]) => q > c.k + 1);
    for (const [, a] of ora) cc.push([c.k + 1, a]);
    c.passa(ora.map(([, a]) => AZIONI[a])); c.eventi.length = 0;
  }
  return { p: { chi, corsa, gettone: g, ...esitoDi(c) }, prova: codifica(cc) };
}
/** l'arbitro congelato, quello che gira davvero nel gioco pubblicato */
const congelato = ((): ((p: Partita, prova: string) => string) => {
  let detto = ''; const self = { postMessage: (r: { motivo: string }) => { detto = r.motivo; } } as { onmessage?: (e: unknown) => void; postMessage: unknown };
  vm.runInNewContext(readFileSync(`public/arbitri/${MOTORE}.js`, 'utf8'), { self, atob, btoa, TextEncoder, Uint8Array, Uint16Array, Int32Array, Uint32Array, Float32Array, DataView, ArrayBuffer, console });
  return (p, prova) => { detto = 'muto'; self.onmessage!({ data: { n: 1, p, prova } }); return detto; };
})();

describe('arbitro', () => {
  test('ogni corsa, rigiocata dai soli comandi, torna al punto; se si tocca qualcosa no', () => {
    for (const corsa of CORSE) {
      const { p, prova } = gioca(corsa, 'abcdef12345x', 1500);
      expect(p.punti, corsa).toBeGreaterThan(1000);
      for (const giudica of [controlla, congelato]) {
        expect(giudica(p, prova), corsa).toBe('');
        expect(giudica({ ...p, punti: p.punti + 5 }, prova)).toBe('non torna'); expect(giudica({ ...p, vermi: p.vermi + 1 }, prova)).toBe('non torna'); expect(giudica({ ...p, combo: p.combo + 1 }, prova)).toBe('non torna');
        expect(giudica({ ...p, gettone: 'abcdef12345y' }, prova)).toBe('non torna'); expect(giudica({ ...p, chi: 'cd'.repeat(32) }, prova)).toBe('non torna');
        expect(giudica(p, prova.slice(0, prova.length >> 1))).not.toBe(''); expect(giudica(p, '???')).toBe('illeggibile');
      }
      expect(credibile(p, corsa)).toBe(true);
    }
  });
  test('il file congelato corrisponde alle regole di oggi', async () => {
    // @ts-expect-error è uno strumento in JavaScript
    const { fai } = (await import('../../strumenti/arbitro.mjs')) as { fai(): Promise<{ codice: string }> };
    expect((await fai()).codice === readFileSync(`public/arbitri/${MOTORE}.js`, 'utf8')).toBe(true);
  });
  test('un programma che decide a ritmo d’orologio non passa', () => {
    // guarda la strada dieci volte al secondo, sempre allo stesso battito
    const c = new Volo(genera(livello('spazio'), semeDi(chi, 'abcdef12345x'))), pi = new Pilota('goloso'), cc: [number, number][] = [];
    while (!c.finito) { const a = c.k % 12 ? [] : pi.decide(c); for (const x of a) cc.push([c.k + 1, AZIONI.indexOf(x)]); c.passa(a); c.eventi.length = 0; }
    expect(controlla({ chi, corsa: 'spazio', gettone: 'abcdef12345x', ...esitoDi(c) }, codifica(cc))).toBe('macchina');
  });
  test('i comandi si scrivono e si rileggono uguali', () => {
    const cc: [number, number][] = [[1, 0], [1, 1], [130, 2], [131, 0], [90_000, 5]];
    expect(decodifica(codifica(cc))).toEqual(cc); expect(decodifica('')).toEqual([]); expect(decodifica('à')).toBeNull();
    expect(rigioca('terra', LEZIONE + 5, []).finito).toBe(true);
  });
  test('il gettone del primo volo porta alla lezione, gli altri no', () => {
    for (let i = 0; i < 300; i++) { const a = gettone(true), b = gettone(); expect(gettoneBuono(a) && gettoneBuono(b)).toBe(true); expect(semeDi(chi, a)).toBeLessThan(LEZIONE); expect(semeDi(chi, b)).toBeGreaterThanOrEqual(LEZIONE); }
    expect(controlla({ ...gioca('mare', 'abcdef12345x').p, gettone: 'zbcdef12345x' }, '')).toBe('illeggibile');
  });
});

describe('regole della classifica', () => {
  test('nessun volo vero supera il limite dei punteggi possibili, e resta largo', () => {
    let p = 0, w = 0;
    for (const corsa of CORSE) for (let k = 0; k < 6; k++) {
      const c = new Volo(genera(livello(corsa), 7000 + k * 131, corsa === 'infinita' ? 9000 : undefined)), pi = new Pilota('goloso', (q) => (k * 7 + q.carte.length) % 3);
      while (!c.finito && c.s < 8500) { c.passa(pi.decide(c)); c.eventi.length = 0; if (c.k % 1200 === 0 && c.s > 100) { p = Math.max(p, (c.punti - 12_000) / c.s); w = Math.max(w, (c.vermi + c.consegnati) / c.s); } }
    }
    console.log(`il miglior pilota fa ${p.toFixed(0)} punti e ${w.toFixed(2)} vermi al metro; i limiti sono ${PIU_PUNTI} e ${PIU_VERMI}`);
    expect(p * 1.5).toBeLessThan(PIU_PUNTI); expect(w * 1.5).toBeLessThan(PIU_VERMI);
  });
  test('i punteggi impossibili si scartano subito', () => {
    const v = { punti: 90_000, vermi: 200, combo: 30, metri: 1540, tempo: 84 };
    expect(credibile(v, 'terra')).toBe(true);
    for (const x of [{ punti: 2_000_000 }, { punti: -1 }, { punti: 1.5 }, { tempo: 20 }, { tempo: 900 }, { vermi: 5000 }, { metri: 9000 }, { metri: 600 }, { combo: 1e6 }]) expect(credibile({ ...v, ...x }, 'terra'), JSON.stringify(x)).toBe(false);
  });
  test('i voli fatti con le regole vecchie, quelle più facili, non entrano', () => {
    const v = { punti: 90_000, vermi: 200, combo: 30, metri: 1540, tempo: 84 }, leggi = (m: number): Voce | null => leggiVoce('a', 1, scriviVoce('Vanda', v, { m, g: 'x', p: 'AAA' }), 'terra', 'b');
    expect(leggi(MOTORE)?.punti).toBe(90_000); expect(leggi(1)).toBe(null); expect(leggi(0)).toBe(null);
  });
  test('soprannomi: quelli normali passano, insulti e dati personali no', () => {
    const v: Record<string, EsitoNome> = { 'Zia Pina': 'ok', Penelope: 'ok', Negroni: 'ok', 'Ugo_88': 'ok', Élodie: 'ok', X: 'corto', '  ': 'corto', 'Quindici lettere': 'lungo', cazzone: 'vietato', 'c4zz0': 'vietato', 'f u c k': 'vietato', 'mario@casa.it': 'segni', '3331234567': 'segni', '<b>ciao</b>': 'segni' };
    for (const [n, e] of Object.entries(v)) expect(controllaNome(n), n).toBe(e);
  });
  test('prima i punti, poi i vermi, poi chi è arrivato prima', () => {
    const v = (id: string, punti: number, vermi: number, quando: number): Voce => ({ id, punti, vermi, quando, chi: id, nome: id, combo: 1, metri: 1, tempo: 1, prova: { m: 1, g: '', p: '' } });
    expect(ordina([v('a', 5, 1, 1), v('b', 9, 1, 9), v('c', 9, 2, 9), v('d', 9, 2, 3)]).map((x) => x.id)).toEqual(['d', 'c', 'b', 'a']);
  });
});

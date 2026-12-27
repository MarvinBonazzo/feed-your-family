/** Quello che resta sul dispositivo: chi giocava alla versione di prima non perde niente. */
import { describe, expect, test } from 'vitest';
import { aperto, compra, daPrima, dati, leggi, segnaVolo, vuoti } from '../../src/app/memoria';
import { LIVELLI } from '../../src/gioco/livelli';
import rimborsi from '../../src/app/rimborsi.json';

const PREZZI = rimborsi as Record<string, number>, [a, b] = Object.keys(PREZZI);
const vecchi = (o: object = {}): string => JSON.stringify({ v: 1, saldo: 3200, comprati: [a, b, a, 'mai-esistito'], volumi: { musica: 0.2, effetti: 0 }, lingua: 'en', nick: 'Zia Pina', ...o });
describe('dati della versione 1', () => {
  test('il saldo resta e quello che si era speso torna indietro, una volta sola', () => {
    const d = daPrima(vecchi())!;
    expect(d.saldo).toBe(3200 + PREZZI[a] + PREZZI[b]); expect(d.rimborso).toBe(PREZZI[a] + PREZZI[b]);
    expect([d.lingua, d.nick, d.volumi]).toEqual(['en', 'Zia Pina', { musica: 0.2, effetti: 0 }]);
    expect(d.comprati).toEqual([]); expect(d.record).toEqual({}); expect(d.sfamati).toEqual({}); expect(d.v).toBe(2);
    // una volta passati, contano solo i dati nuovi
    const poi = leggi(JSON.stringify({ ...d, saldo: 10, rimborso: 0 }), vecchi()); expect([poi.saldo, poi.rimborso]).toEqual([10, 0]);
  });
  test('dati rovinati non fermano il gioco', () => {
    for (const s of [null, '', '{', '[]', '7', '{"v":1}', vecchi({ saldo: 'mille', comprati: 5, volumi: null })]) { const d = leggi(null, s); expect(d.v).toBe(2); expect(Number.isFinite(d.saldo)).toBe(true); }
    expect(leggi('{rotto', vecchi()).saldo).toBeGreaterThan(3200); expect(leggi(JSON.stringify({ v: 2, saldo: 5 }), null)).toEqual({ ...vuoti(), saldo: 5 });
  });
});
describe('negozio e livelli', () => {
  test('i punti si spendono dal saldo, il record non scende', () => {
    Object.assign(dati, vuoti());
    segnaVolo('terra', { punti: 9000, vermi: 80, combo: 9, metri: 1330 }, 2);
    expect(compra('x', 10_000)).toBe(false); expect(compra('x', 4000)).toBe(true); expect(compra('x', 4000)).toBe(false);
    expect(dati.saldo).toBe(5000); expect(dati.record.terra!.punti).toBe(9000);
    expect(segnaVolo('terra', { punti: 100, vermi: 1, combo: 1, metri: 100 }, 0).nuovo).toBe(false); expect(dati.record.terra!.punti).toBe(9000); expect(dati.sfamati.terra).toBe(2); expect(dati.saldo).toBe(5100);
  });
  test('un livello si apre finendo quello prima; l’infinito dopo il primo', () => {
    Object.assign(dati, vuoti()); const o = LIVELLI.map((l) => l.id);
    expect(o.filter((l) => aperto(l, o))).toEqual(['terra']); expect(aperto('infinita', o)).toBe(false);
    dati.sfamati.terra = 1; expect(aperto('infinita', o)).toBe(true); expect(o.filter((l) => aperto(l, o))).toEqual(['terra', 'mare']);
  });
});

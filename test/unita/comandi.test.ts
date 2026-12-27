/** Il dito: sempre appoggiato, solo sinistra e destra. */
import { beforeAll, describe, expect, test, vi } from 'vitest';
import type { Dito as D } from '../../src/app/comandi';
let Dito: typeof D;
beforeAll(async () => { vi.stubGlobal('matchMedia', () => ({ matches: false })); ({ Dito } = await import('../../src/app/comandi')); });
const traccia = (d: D, da: number, a: number, passi = 12): string[] => Array.from({ length: passi }, (_, i) => d.muove(da + ((a - da) * (i + 1)) / passi)).filter((x): x is 'sx' | 'dx' => !!x);
describe('dito', () => {
  test('otto e più cambi di corsia senza mai staccarlo', () => {
    const d = new Dito(30); d.giu(200); let x = 200; const v: string[] = [];
    for (let i = 0; i < 10; i++) { const a = x + (i % 2 ? -44 : 44); v.push(...traccia(d, x, a)); x = a; }
    expect(v).toEqual(Array.from({ length: 10 }, (_, i) => (i % 2 ? 'sx' : 'dx')));
  });
  test('una strisciata lunga attraversa più corsie, un tremolio nessuna', () => {
    const d = new Dito(30); d.giu(50); expect(traccia(d, 50, 220, 40).filter((a) => a === 'dx').length).toBeGreaterThanOrEqual(3);
    d.giu(100); expect([104, 97, 110, 92, 101].map((x) => d.muove(x))).toEqual([null, null, null, null, null]);
  });
});

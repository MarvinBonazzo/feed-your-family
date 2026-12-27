import { describe, expect, it } from 'vitest';
import { Corsa, type Percorso } from '../../src/gioco/corsa';
import { genera } from '../../src/gioco/genera';
import { CORSE, LIVELLI, livello } from '../../src/gioco/livelli';
import { CAPI, COMBO, COMBO_REGOLE, MOSSE, TIPI, corsieDi, type Azione, type Mossa, type Ostacolo } from '../../src/gioco/regole';

const strada = (oo: Partial<Ostacolo>[], vestiti: Percorso['vestiti'] = [], lungo = 400): Percorso => ({ ostacoli: oo.map((o, i) => ({ tipo: 'pianoforte', corsia: 2, m: 20, seme: i, ...o }) as Ostacolo), vestiti, lungo, velocita: () => 12, aperte: () => [1, 3] });
/** corre finché non succede quello che si aspetta, dando i comandi ai metri giusti */
function corri(p: Percorso, cc: [m: number, a: Azione][] = [], fino = Infinity): Corsa {
  const c = new Corsa(p); let i = 0;
  while (c.stato === 'corre' && c.s < fino) { const a: Azione[] = []; while (i < cc.length && c.s >= cc[i][0]) a.push(cc[i++][1]); c.passa(a); }
  return c;
}
const mosse = (c: Corsa): Mossa[] => c.eventi.flatMap((e) => (e.t === 'mossa' ? [e.mossa] : []));

describe('comandi', () => {
  it('un tocco, una corsia; ai bordi non si esce', () => {
    const c = corri(strada([]), [[2, 'sx'], [6, 'sx'], [10, 'sx']], 14);
    expect(c.corsia).toBe(1);
    expect(corri(strada([]), [[2, 'sx'], [6, 'dx'], [10, 'dx'], [14, 'dx']], 18).corsia).toBe(3);
  });
  it('salto, scivolata e picchiata', () => {
    expect(corri(strada([]), [[2, 'su']], 5).modo).toBe('aria');
    expect(corri(strada([]), [[2, 'giu']], 4).modo).toBe('scivola');
    const c = corri(strada([]), [[2, 'su'], [5, 'giu']], 5.5);
    expect(c.eventi.some((e) => e.t === 'picchiata')).toBe(true);
  });
  it('un comando dato un attimo prima di atterrare non si perde', () => {
    const c = new Corsa(strada([])); c.passa(['su']); let k = 0;
    while (c.modo === 'aria') { k++; c.passa(); }
    const d = new Corsa(strada([])); d.passa(['su']); for (let i = 0; i < k - 8; i++) d.passa(); d.passa(['su']); for (let i = 0; i < 12; i++) d.passa();
    expect(d.modo).toBe('aria');
  });
});
describe('mosse', () => {
  const prova = (o: Partial<Ostacolo>, cc: [number, Azione][], attesa: Mossa): void => { const c = corri(strada([o]), cc, 34); expect(mosse(c)).toContain(attesa); expect(c.capi).toBe(5); };
  it('parkour sui mobili bassi', () => prova({ tipo: 'tavolo' }, [[16, 'su']], 'parkour'));
  it('rimbalzo sul divano', () => prova({ tipo: 'divano' }, [[16, 'su']], 'rimbalzo'));
  it('di corsa sul tetto di un’auto', () => prova({ tipo: 'auto' }, [[16, 'su']], 'tetto'));
  it('scivolata sotto a una scala', () => prova({ tipo: 'scala' }, [[17, 'giu']], 'scivolata'));
  it('schivata all’ultimo', () => prova({}, [[17, 'dx']], 'schivata'));
  it('calcio volante', () => prova({ tipo: 'cameriere' }, [[16.5, 'su']], 'volante'));
  it('atterramento', () => prova({ tipo: 'cameriere' }, [[17, 'giu']], 'atterramento'));
  it('spinta di lato', () => prova({ tipo: 'cameriere', corsia: 3 }, [[16, 'dx']], 'spinta'));
  it('calcio laterale, se si aspetta', () => prova({ tipo: 'cameriere', corsia: 3 }, [[18.6, 'dx']], 'laterale'));
  it('trampolino sulla testa di qualcuno', () => { const c = corri(strada([{ tipo: 'divano', m: 20 }, { tipo: 'cameriere', m: 29.5 }]), [[16, 'su'], [28.5, 'giu']], 45); expect(mosse(c)).toContain('trampolino'); });
});
describe('vestiti', () => {
  it('cinque colpi, nell’ordine giusto, e si perde', () => {
    const c = corri(strada([1, 2, 3, 4, 5, 6].map((i) => ({ tipo: 'scala' as const, corsia: 1, m: i * 30 })).flatMap((o) => [o, { ...o, tipo: 'tubo' as const, m: o.m + 0.1 }])));
    expect(c.stato).toBe('nudo');
    expect(c.eventi.flatMap((e) => (e.t === 'colpo' ? [e.capo] : []))).toEqual([...CAPI]);
  });
  it('dopo un colpo si resta salvi per circa un secondo', () => { const c = corri(strada([{ tipo: 'tubo', corsia: 1, m: 20 }, { tipo: 'tubo', corsia: 1, m: 24 }]), [], 30); expect(c.capi).toBe(4); });
  it('un vestito raccolto torna addosso, ma solo se ne manca uno', () => {
    const v = [{ corsia: 2, m: 40 }];
    expect(corri(strada([], v), [], 60).eventi.some((e) => e.t === 'ripreso')).toBe(false);
    const c = corri(strada([{ tipo: 'tubo', corsia: 1, m: 20 }], v), [], 60);
    expect(c.capi).toBe(5);
    expect(c.eventi.find((e) => e.t === 'ripreso')).toMatchObject({ capo: 'giacca' });
  });
  it('in fondo c’è un bacio', () => { const c = corri(strada([], [], 100)); expect(c.stato).toBe('bacio'); expect(c.punti).toBeGreaterThanOrEqual(COMBO_REGOLE.bacio + 5 * COMBO_REGOLE.capo); });
});
describe('punti e combo', () => {
  const fila = (mm: readonly Mossa[]): Corsa => { const c = new Corsa(strada([])); for (const m of mm) (c as unknown as { mossa(m: Mossa, r: number, o: number): void }).mossa(m, 1, -1); return c; };
  it('ogni combo con un nome scatta davvero', () => { for (const x of COMBO) expect(fila(x.mosse).eventi.filter((e) => e.t === 'combo').at(-1), x.id).toMatchObject({ id: x.id }); });
  it('variare fa crescere il moltiplicatore, ripetersi lo fa calare', () => { const a = fila(['parkour', 'scivolata', 'schivata', 'spinta']).molt; expect(a).toBeGreaterThan(2); expect(fila(['parkour', 'scivolata', 'schivata', 'spinta', 'spinta']).molt).toBeLessThan(a); });
  it('più si aspetta, più vale', () => { const p = (m: number): number => corri(strada([{ tipo: 'tavolo' }]), [[m, 'su']], 34).eventi.flatMap((e) => (e.t === 'mossa' ? [e.punti] : []))[0]; expect(p(18.8)).toBeGreaterThan(p(14.5)); });
  it('un colpo azzera la combo', () => { const c = corri(strada([{ tipo: 'tavolo', m: 20 }, { tipo: 'tubo', corsia: 1, m: 34 }]), [[16, 'su']], 36); expect(c.comboLunga).toBe(0); expect(c.molt).toBe(1); });
});
describe('strade', () => {
  it('stesso seme, stessa strada; seme diverso, strada diversa', () => {
    for (const id of CORSE) { const l = livello(id), f = Math.min(l.lungo, 2000), a = genera(l, 4242, f); expect(genera(l, 4242, f).ostacoli).toEqual(a.ostacoli); expect(genera(l, 4243, f).ostacoli).not.toEqual(a.ostacoli); for (const o of a.ostacoli) expect(o.corsia >= 0 && o.corsia + corsieDi(o) <= 5).toBe(true); }
  });
  it('dallo stesso gioco esce sempre la stessa partita', () => { const g = (): string => { const c = new Corsa(genera(livello('fattoria'), 99999)); for (let i = 0; i < 4000; i++) c.passa(i % 97 === 0 ? ['sx'] : i % 61 === 0 ? ['su'] : i % 151 === 0 ? ['dx'] : undefined); return `${c.punti} ${c.s} ${c.capi} ${c.k}`; }; expect(g()).toBe(g()); });
  it('ogni livello dura fra 60 e 90 secondi, e va più forte del precedente', () => {
    let prima = 0;
    for (const l of LIVELLI) { const v = genera(l, 5000).velocita; let t = 0; for (let m = 0; m < l.lungo; m++) t += 1 / v(m); expect(t).toBeGreaterThan(59); expect(t).toBeLessThan(92); expect(l.v1).toBeGreaterThan(prima); prima = l.v1; }
  });
  it('quantità minime', () => { expect(Object.keys(TIPI).length).toBeGreaterThanOrEqual(20); expect(COMBO.length).toBeGreaterThanOrEqual(25); expect(new Set(COMBO.map((c) => c.id)).size).toBe(COMBO.length); expect(Object.keys(MOSSE).length).toBeGreaterThanOrEqual(10); });
});

/** Le regole del volo: vita, colpi, vermi, nido, poteri. */
import { describe, expect, test } from 'vitest';
import { Volo } from '../../src/gioco/volo';
import { COMBO, GESTI, PASTI, TIPI, VOLO, dopoDi, inRotta, xDi, type Azione, type Gesto, type TipoId } from '../../src/gioco/regole';
import { EFFETTI, FUSI, FUSIONI, GRADI, POTERI, offerte, type CartaId, type Gradi } from '../../src/gioco/poteri';
import { LIVELLI } from '../../src/gioco/livelli';
import { Pilota } from '../../src/gioco/pilota';
import { cosa, daLivello, quanti, strada, vermi, vola } from './aiuti';

describe('comandi', () => {
  test('una pressione, una corsia; al bordo ci si ferma', () => {
    const c = new Volo(strada());
    vola(c, 0.5, [[0, 'dx']]); expect(c.corsia).toBe(3);
    vola(c, 1.5, [[0, 'dx'], [0.4, 'dx'], [0.8, 'dx']]); expect(c.corsia).toBe(4);
    vola(c, 2, [[0, 'sx'], [0.3, 'sx'], [0.6, 'sx'], [0.9, 'sx']]); expect(c.corsia).toBe(0); expect(c.x).toBeCloseTo(-4.8);
  });
  test('in volo le altre azioni non fanno niente', () => {
    const c = new Volo(strada()), d = new Volo(strada());
    vola(c, 2, (['ok', 'uno', 'due', 'tre'] as Azione[]).map((a, i) => [i * 0.2, a])); vola(d, 2);
    expect([c.corsia, c.x, c.s, c.stato]).toEqual([d.corsia, d.x, d.s, d.stato]);
  });
  test('va avanti da solo e non si ferma mai', () => { const c = new Volo(strada()); vola(c, 3); expect(c.s).toBeCloseTo(60, 0); });
});

describe('vita', () => {
  test('servono da quattro a sei colpi, qualunque cosa si prenda', () => {
    for (const t of Object.keys(TIPI) as TipoId[]) {
      const c = new Volo(strada({ ostacoli: Array.from({ length: 12 }, (_, i) => cosa(t, 60 + i * 60, 0b11111, { lunga: 2 })) }));
      vola(c, 60);
      expect(c.stato, t).toBe('perso'); expect(c.colpi, t).toBeGreaterThanOrEqual(4); expect(c.colpi, t).toBeLessThanOrEqual(6);
    }
  });
  test('un colpo toglie vita, chiude la combo, fa cadere vermi; poi per un secondo non succede niente', () => {
    const c = new Volo(strada({ vermi: vermi(20, 10), ostacoli: [cosa('albero', 60, 0b100), cosa('masso', 68, 0b100), cosa('ceppo', 110, 0b100)] }));
    vola(c, 2.9); expect(c.vermi).toBe(20); expect(c.comboLunga).toBeGreaterThan(0); expect(c.vita).toBe(100);
    const e = vola(c, 1);
    expect(quanti(e, 'colpo')).toBe(1); // il masso arriva dentro al secondo di quiete
    expect(c.vita).toBe(100 - TIPI.albero.danno); expect(c.comboLunga).toBe(0); expect(c.molt).toBeLessThanOrEqual(2);
    expect(c.persi).toBeGreaterThan(0); expect(c.vermi + c.persi).toBe(20);
    expect(VOLO.invulnerabile).toBeCloseTo(1);
    vola(c, 3); expect(c.colpi).toBe(2);
  });
  test('il verme curativo ridà vita, senza passare il massimo', () => {
    const c = new Volo(strada({ ostacoli: [cosa('albero', 40, 0b100)], vermi: [...vermi(1, 80, 0, 'curativo'), ...vermi(1, 100, 0, 'curativo')] }));
    vola(c, 3); const v = c.vita; expect(v).toBeLessThan(100);
    vola(c, 3.5); expect(c.vita).toBe(100);
  });
  test('a zero si perde e tutto si ferma', () => {
    const c = new Volo(strada({ ostacoli: Array.from({ length: 9 }, (_, i) => cosa('orso', 60 + i * 60, 0b11111)) })), e = vola(c, 60);
    expect(c.vita).toBe(0); expect(quanti(e, 'perso')).toBe(1); expect(c.consegnati).toBe(0);
    const s = c.s; c.passa(['dx']); expect(c.s).toBe(s);
  });
});

describe('vermi e nido', () => {
  test('presi, persi e portati tornano sempre, in ogni livello', () => {
    for (const l of LIVELLI) for (const [k, modo] of (['prudente', 'goloso', 'cieco'] as const).entries()) {
      const c = daLivello(l.id, 4000 + k * 77), p = modo === 'cieco' ? null : new Pilota(modo, (q) => q.scelte % 3);
      let presi = 0, persi = 0;
      while (!c.finito) { c.eventi = []; c.passa(p ? p.decide(c) : []); for (const e of c.eventi) { if (e.t === 'verme') presi += e.vale; if (e.t === 'colpo') persi += e.persi; } }
      expect(persi, l.id).toBe(c.persi);
      expect(presi, `${l.id} ${modo}`).toBe(c.persi + (c.stato === 'nido' ? c.consegnati : c.vermi));
      if (p) { expect(c.stato).toBe('nido'); expect(c.piccoli).toBeGreaterThanOrEqual(1); }
    }
  });
  test('da uno a tre piccoli mangiano, secondo quanti vermi arrivano', () => {
    const porta = (n: number): number => { const c = new Volo(strada({ lungo: 300, vermi: [...vermi(n, 10), ...vermi(100 - n, 10, 4.8)].sort((a, b) => a.m - b.m) })); vola(c, 60); expect(c.consegnati).toBe(n); return c.piccoli; };
    expect(porta(5)).toBe(1); expect(porta(Math.ceil(PASTI[1] * 100))).toBe(2); expect(porta(Math.ceil(PASTI[2] * 100))).toBe(3); expect(porta(100)).toBe(3);
  });
  test('i rari valgono quello che dicono', () => {
    const c = new Volo(strada({ vermi: [...vermi(1, 20, 0, 'gigante'), ...vermi(1, 40, 0, 'dorato')] })); vola(c, 1.5); expect(c.vermi).toBe(10); const p = c.punti; vola(c, 1.5); expect(c.punti - p).toBeGreaterThan(450);
  });
  test('nel volo infinito il nido prende i vermi e ridà un po’ di vita', () => {
    const c = new Volo(strada({ vermi: vermi(12, 10), ostacoli: [cosa('orso', 40, 0b100)], nidi: [100] })), e = vola(c, 6);
    expect(quanti(e, 'consegna')).toBe(1); expect(c.vermi).toBe(0); expect(c.consegnati + c.persi).toBe(12); expect(c.vita).toBe(98); expect(c.stato).toBe('vola');
  });
});

describe('punti', () => {
  test('schivare all’ultimo vale più che schivare presto', () => {
    const prova = (quando: number): Volo['eventi'] => { const c = new Volo(strada({ ostacoli: [cosa('albero', 60, 0b100)] })); return vola(c, 4, [[quando, 'dx']]); };
    const g = (e: Volo['eventi']): string[] => e.flatMap((x) => (x.t === 'gesto' ? [x.gesto] : []));
    expect(g(prova(0.5))).not.toContain('schivata'); expect(g(prova(2.3))).toContain('schivata'); expect(g(prova(2.72))).toContain('perfetta');
  });
  test('almeno venti combo con un nome, tutte raggiungibili e tutte diverse', () => {
    expect(COMBO.length).toBeGreaterThanOrEqual(20);
    expect(new Set(COMBO.map((c) => c.gesti.join())).size).toBe(COMBO.length);
    // la fila giusta di gesti fa scattare la combo giusta, e nessuna più corta la nasconde
    for (const q of COMBO) { const c = new Volo(strada()) as unknown as { gesto(g: Gesto, r: number, o: number): void; eventi: Volo['eventi'] }; for (const g of q.gesti) { c.eventi = []; c.gesto(g, 1, -1); } expect(c.eventi.flatMap((e) => (e.t === 'combo' ? [e.id] : [])), q.id).toEqual([q.id]); }
  });
  test('ogni gesto capita davvero, volando come una persona', () => {
    const visti = new Set<string>();
    for (let k = 0; k < 10; k++) for (const l of LIVELLI) {
      // si sposta tardi, a volte tardissimo, nella corsia accanto che è libera
      const c = daLivello(l.id, 9000 + k * 13), nervi = [0.25, 0.5, 0.75][k % 3]; let fermo = 0;
      while (!c.finito) {
        const vicino = (x: number, t: number): boolean => c.p.ostacoli.slice(c.daQui, c.daQui + 12).some((o) => o.m - c.s < c.v * t && dopoDi(o) > c.s && inRotta(o, Math.max(o.m, c.s), x)), az: Azione[] = [];
        if (c.stato === 'scelta') az.push('ok');
        else if (c.k > fermo && vicino(c.x, nervi)) { const [a, b] = c.p.aperte(c.s), q = [-1, 1].filter((d) => c.corsia + d >= a && c.corsia + d <= b).sort((d, e) => +vicino(xDi(c.corsia + d), 0.9) - +vicino(xDi(c.corsia + e), 0.9))[0]; az.push(q < 0 ? 'sx' : 'dx'); fermo = c.k + 24; }
        c.eventi = []; c.passa(az); for (const e of c.eventi) if (e.t === 'gesto') visti.add(e.gesto);
      }
    }
    expect((Object.keys(GESTI) as Gesto[]).filter((g) => !visti.has(g))).toEqual([]);
  });
});

describe('poteri', () => {
  /** arriva alla prima scelta con i gradi dati */
  const allaScelta = (g: Gradi = {}, o: Parameters<typeof strada>[0] = {}): Volo => { const c = new Volo(strada({ vermi: vermi(60, 10), ...o })); Object.assign(c.gradi, g); for (let i = 0; c.stato !== 'scelta' && i < 2000; i++) c.passa(); expect(c.stato).toBe('scelta'); return c; };
  test('tre carte: sinistra e destra scelgono, Invio o un tocco confermano subito', () => {
    const c = allaScelta(); expect(c.carte).toHaveLength(3); expect(c.quale).toBe(1);
    vola(c, 0.2, [[0, 'dx']]); expect(c.quale).toBe(2); vola(c, 0.3, [[0, 'dx'], [0.1, 'sx'], [0.2, 'sx']]); expect(c.quale).toBe(0);
    const id = c.carte[0], corsia = c.corsia; vola(c, 0.05, [[0, 'ok']]); expect(c.stato).toBe('vola'); expect(c.gradi[id]).toBe(1); expect(c.corsia).toBe(corsia);
    for (const [k, a] of (['uno', 'due', 'tre'] as Azione[]).entries()) { const d = allaScelta(), x = d.carte[k]; vola(d, 0.02, [[0, a]]); expect(d.gradi[x]).toBe(1); }
  });
  test('senza far niente si conferma da sola dopo quattro secondi, e intanto il mondo è quasi fermo', () => {
    const c = allaScelta(), s = c.s, t = c.t, id = c.carte[1]; while (c.stato === 'scelta') c.passa();
    expect(c.t - t).toBeCloseTo(4, 1); expect(c.s - s).toBeLessThan(4); expect(c.gradi[id]).toBe(1);
  });
  test('dopo la scelta c’è un secondo senza pericoli', () => {
    const c = allaScelta({}, { ostacoli: [] }), p = c.p.ostacoli as ReturnType<typeof cosa>[]; p.push(cosa('orso', c.s + 14, 0b11111), cosa('masso', c.s + 45, 0b11111));
    vola(c, 0.02, [[0, 'ok']]); vola(c, 1); expect(c.colpi).toBe(0); vola(c, 2.5); expect(c.colpi).toBe(1);
  });
  test('ogni potere sale di tre gradi e ogni grado conta più di quello prima', () => {
    const misura: Record<(typeof POTERI)[number], (g: Gradi) => number> = {
      calamita: EFFETTI.raggio, scudo: (g) => -(EFFETTI.scudo(g) || 999), stormo: EFFETTI.stormo, fenice: EFFETTI.fenice, vento: (g) => -(EFFETTI.vento(g) || 999), attimo: EFFETTI.attimo, inchiostro: EFFETTI.punti, brodo: EFFETTI.brodo,
      becco: (g) => -(EFFETTI.doppi(g) || 999), dorata: (g) => -(EFFETTI.dorata(g) || 999), ossa: (g) => -EFFETTI.cambio(g), sangue: EFFETTI.perfetta, carta: (g) => -EFFETTI.danno(g), fame: EFFETTI.barra, eco: EFFETTI.eco, fortuna: (g) => -(EFFETTI.fortuna(g) || 999), zampe: EFFETTI.zampe, botto: (g) => -(EFFETTI.botto(g) || 999),
    };
    for (const p of POTERI) for (let n = 1; n <= GRADI; n++) expect(misura[p]({ [p]: n }), `${p} ${n}`).toBeGreaterThan(misura[p]({ [p]: n - 1 }));
  });
  test('due poteri al massimo offrono la loro combinazione, che prende il loro posto', () => {
    for (const f of FUSI) {
      const [a, b] = FUSIONI[f], g = { [a]: GRADI, [b]: GRADI };
      expect(offerte(g).fusioni).toEqual([f]); expect(offerte({ [a]: GRADI, [b]: GRADI - 1 }).fusioni).toEqual([]);
      const c = allaScelta(g); expect(c.carte[0]).toBe(f); vola(c, 0.05, [[0, 'uno']]); expect(c.gradi[f]).toBe(1);
      const poi = offerte(c.gradi); expect(poi.fusioni).toEqual([]); expect(poi.poteri).not.toContain(a); expect(poi.poteri).not.toContain(b);
    }
  });
  const prova = (g: Gradi, o: Parameters<typeof strada>[0], sec: number, az: Parameters<typeof vola>[2] = []): [Volo, Volo['eventi']] => { const c = new Volo(strada(o)); c.piena = 1e9; Object.assign(c.gradi, g); return [c, vola(c, sec, az)]; };
  test('ogni potere fa davvero quello che promette', () => {
    const lato = { vermi: vermi(10, 20, 2.4) }, tanti = { vermi: vermi(100, 10) }, muro = { vermi: vermi(20, 10), ostacoli: [cosa('albero', 60, 0b100)] };
    expect(prova({}, lato, 3)[0].vermi).toBe(0);
    expect(prova({ calamita: 1 }, lato, 3)[0].vermi).toBe(10); expect(prova({ stormo: 1 }, lato, 3)[0].vermi).toBe(10); expect(prova({ vortice: 1 }, { vermi: vermi(10, 20, 4.8) }, 3)[0].vermi).toBe(10);
    const nudo = prova({}, tanti, 7)[0];
    expect(prova({ inchiostro: 2 }, tanti, 7)[0].punti).toBeGreaterThan(nudo.punti); expect(prova({ artificio: 1 }, tanti, 7)[0].punti).toBeGreaterThan(prova({ inchiostro: 3 }, tanti, 7)[0].punti);
    expect(prova({ becco: 3 }, tanti, 7)[0].vermi).toBe(150); expect(prova({ banchetto: 1 }, tanti, 7)[0].vermi).toBeGreaterThanOrEqual(200);
    expect(prova({ dorata: 1 }, tanti, 7)[0].vermi).toBeGreaterThan(100); expect(prova({ fortuna: 3 }, tanti, 7)[0].vermi).toBeGreaterThan(100);
    expect(prova({ fame: 3 }, tanti, 7)[0].barra).toBeGreaterThan(nudo.barra * 1.5);
    const colpito = prova({}, muro, 3.3)[0]; expect(colpito.colpi).toBe(1);
    expect(prova({ carta: 3 }, muro, 3.3)[0].vita).toBeGreaterThan(colpito.vita); expect(prova({ zampe: 3 }, muro, 3.3)[0].persi).toBe(0);
    expect(prova({ brodo: 3 }, muro, 12)[0].vita).toBeGreaterThan(prova({}, muro, 12)[0].vita);
    const persona = { ostacoli: [cosa('fattore', 420, 0b100)] }; expect(quanti(prova({ vento: 1 }, persona, 24)[1], 'ventata')).toBe(1); expect(quanti(prova({ uragano: 1 }, { ostacoli: [cosa('fattore', 120, 0b100)] }, 9)[1], 'ventata')).toBe(1);
    const lontano = { ostacoli: [cosa('albero', 760, 0b100), cosa('masso', 820, 0b100)] }, sc = prova({ scudo: 1 }, lontano, 45); expect(quanti(sc[1], 'parato')).toBe(1); expect(sc[0].colpi).toBe(1);
    expect(quanti(prova({ uovo: 1 }, lontano, 55)[1], 'scudo')).toBeGreaterThan(1);
    const strage = { ostacoli: Array.from({ length: 7 }, (_, i) => cosa('orso', 60 + i * 40, 0b11111)) }, fe = prova({ fenice: 2 }, strage, 12); expect(quanti(fe[1], 'fenice')).toBe(1); expect(quanti(prova({}, strage, 20)[1], 'fenice')).toBe(0);
    const ultimo = { ostacoli: [cosa('albero', 60, 0b100)], vermi: vermi(20, 66, -4.8) }, az = [[2.72, 'dx']] as const;
    expect(quanti(prova({ attimo: 1 }, ultimo, 4, az)[1], 'attimo')).toBe(1); expect(quanti(prova({ eterno: 1 }, ultimo, 4, az)[1], 'attimo')).toBe(1);
    const prima = [[2.52, 'dx']] as const, perf = (g: Gradi): boolean => prova(g, ultimo, 4, prima)[1].some((e) => e.t === 'gesto' && e.gesto === 'perfetta'); expect(perf({})).toBe(false); expect(perf({ sangue: 3 })).toBe(true);
    const slalom = { ostacoli: Array.from({ length: 6 }, (_, i) => cosa('albero', 60 + i * 30, i % 2 ? 0b1000 : 0b100)), vermi: vermi(200, 60, -4.8) }, zz = Array.from({ length: 6 }, (_, i) => [2.75 + i * 1.5, i % 2 ? 'sx' : 'dx'] as const), bo = prova({ botto: 3 }, slalom, 12, zz); expect(bo[0].colpi).toBe(0); expect(quanti(bo[1], 'botto')).toBeGreaterThan(0); expect(bo[0].vermi).toBeGreaterThan(20);
    const passo = (g: Gradi): number => { const c = new Volo(strada()); Object.assign(c.gradi, g); vola(c, 0.08, [[0, 'dx']]); return c.x; }; expect(passo({ ossa: 1 })).toBeGreaterThan(passo({})); expect(passo({ uragano: 1 })).toBeGreaterThan(passo({ ossa: 3 }) * 1.05);
    const nomi = { vermi: vermi(30, 10) }, eco = (g: Gradi): number => prova(g, nomi, 3)[1].reduce((a, e) => a + (e.t === 'combo' ? e.punti : 0), 0); expect(eco({ eco: 2 })).toBeGreaterThan(eco({}));
  });
  test('in volo si arriva a scegliere ognuno dei poteri e ognuna delle combinazioni', () => {
    const presi = new Set<CartaId>();
    for (let k = 0; k < 40 && presi.size < POTERI.length + FUSI.length; k++) {
      // chi punta a una coppia di poteri alla fine li fonde
      const f = FUSI[k % FUSI.length], [a, b] = FUSIONI[f], c = daLivello('infinita', 3000 + k * 17), p = new Pilota('goloso', (q) => { const i = q.carte.indexOf(f), j = q.carte.findIndex((x) => x === a || x === b); return i >= 0 ? i : j >= 0 ? j : k % 3; });
      while (!c.finito && c.s < 9000 && !c.gradi[f]) { c.eventi = []; c.passa(p.decide(c)); for (const e of c.eventi) if (e.t === 'potere') presi.add(e.id); }
    }
    expect([...POTERI, ...FUSI].filter((x) => !presi.has(x))).toEqual([]);
  });
});

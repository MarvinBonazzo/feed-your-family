/** Il sito com'è pubblicato: in una sottocartella, senza server della classifica. Peso, schermate, lingue, musica, crediti, e dieci minuti di volo infinito. */
import { expect, test, type Page } from '@playwright/test';
import { ESPERTO, apri, parte, pulito, scritteMale, stato } from './aiuti';

type Interne = { schermi: Record<'menu' | 'livelli' | 'negozio' | 'combo' | 'pausa', () => void> & { classifica(id: string): Promise<void>; opzioni(t: () => void): void; crediti(t: () => void): void; fine(r: object, gia?: boolean): void }; lingua(l: string): void };
const dentro = (g: Page, f: (a: Interne) => void): Promise<void> => g.evaluate(`(${f.toString()})(window.app)`);

test('sotto a una sottocartella e senza classifica: si gioca lo stesso @tutti', async ({ page: g }, info) => {
  // chi tiene la classifica è spento: nessuno risponde a quell'indirizzo
  const e = await apri(g, { query: `archivio=${encodeURIComponent('http://127.0.0.1:9/api')}`, lecite: /ERR_|Failed to load/ }); const menu = e.peso();
  await expect(g).toHaveTitle('Feed your Family'); await g.waitForLoadState('networkidle'); const primo = e.peso();
  await parte(g, 'terra', { pilota: true }); await g.waitForTimeout(5000); await g.waitForLoadState('networkidle').catch(() => undefined);
  console.log(`giocabile dopo ${(e.peso() / 1e6).toFixed(1)} MB scaricati (${(menu / 1e6).toFixed(1)} per il menu, ${(primo / 1e6).toFixed(1)} con il primo livello)`);
  expect(e.peso()).toBeLessThan((info.project.name === 'telefono' ? 30 : 45) * 1e6);
  await g.evaluate(() => { window.app.passoProve = 4; }); await stato(g, 'fine'); await expect(g.locator('.fine')).toBeVisible({ timeout: 30_000 });
  await g.locator('.fine .bott .tenue').click(); await stato(g, 'menu'); await g.getByRole('button', { name: 'Classifica' }).click(); await expect(g.locator('.pieno [role=status]')).toHaveText(/non risponde/);
  // le pagine attorno al gioco esistono davvero
  for (const p of ['icona.png', 'anteprima.jpg', 'manifest.webmanifest', 'crediti.html', 'arbitri/1.js', 'arbitri/2.js']) expect((await g.request.get(p)).status(), p).toBe(200);
  pulito(e);
});
for (const [nome, w, h] of [['', 0, 0], [' su un telefono piccolo', 320, 568], [' su un telefono sdraiato', 780, 360]] as const) test(`schermate nelle due lingue${nome} @tutti`, async ({ page: g }, info) => {
  test.skip(!!w && info.project.name === 'pc', 'misure da telefono');
  if (w) await g.setViewportSize({ width: w, height: h });
  const e = await apri(g, { prima: { ...ESPERTO, saldo: 90_000, combo: { colazione: 3, giornataNo: 1 }, record: { terra: { punti: 1_234_567, vermi: 480, combo: 99, metri: 1330 } } } }), male: string[] = [];
  const voce = (o: object): object => ({ corsa: 'terra', tipo: 'nido', esito: { punti: 1_234_567, vermi: 1480, combo: 212, metri: 1330, tempo: 84 }, piccoli: 2, vita: 64, colpi: 2, nuovo: true, sblocca: 'mare', prossimo: 'mare', frase: '', ...o });
  for (const l of ['it', 'en']) {
    await g.evaluate((x) => { window.dati.lingua = x as never; window.app.lingua(x as never); }, l);
    const guarda = async (cosa: string): Promise<void> => { await g.waitForTimeout(260); for (const m of await scritteMale(g, '#schermi')) male.push(`${l} ${cosa}: ${m}`); expect(await g.evaluate(() => document.documentElement.scrollWidth <= innerWidth && scrollY === 0), `${l} ${cosa}`).toBe(true); };
    await dentro(g, (a) => a.schermi.menu()); await guarda('menu'); await dentro(g, (a) => a.schermi.livelli()); await guarda('livelli'); await dentro(g, (a) => a.schermi.combo()); await guarda('combo'); await dentro(g, (a) => a.schermi.opzioni(() => undefined)); await guarda('impostazioni');
    await dentro(g, (a) => a.schermi.crediti(() => undefined)); await guarda('crediti'); await dentro(g, (a) => void a.schermi.classifica('terra')); await guarda('classifica'); await dentro(g, (a) => a.schermi.pausa()); await guarda('pausa');
    await dentro(g, (a) => a.schermi.negozio()); await guarda('negozio'); for (const s of await g.locator('.armadio [role=tab]').all()) { await s.click(); await g.locator('.capo').first().click(); await guarda('negozio, prova'); }
    for (const o of [{}, { tipo: 'perso', piccoli: 0, prossimo: null, frase: 'Un foglio si può sempre stirare.' }]) { await g.evaluate((r) => { (window.app as unknown as Interne).schermi.fine({ ...r, carica: async () => ({ ok: true, testo: 'x' }) }, true); }, voce(o)); await guarda(`fine ${JSON.stringify(o).slice(0, 14)}`); }
    // tutto si può toccare: pulsanti grandi abbastanza, e quelli importanti sono dentro allo schermo
    const b = await g.evaluate(() => [...document.querySelectorAll<HTMLElement>('.fine .bott button')].map((x) => { const r = x.getBoundingClientRect(); return Math.min(r.height, r.width); })); expect(Math.min(...b)).toBeGreaterThanOrEqual(38);
  }
  expect([...new Set(male)]).toEqual([]); pulito(e);
});
test('pensieri: tutti, nelle due lingue, stanno in due righe, sopra al dito e dentro allo schermo @tutti', async ({ page: g }) => {
  const e = await apri(g, { prima: ESPERTO }); await parte(g, 'terra', { pilota: true });
  const { it } = await import('../../src/testi/it'), { en } = await import('../../src/testi/en'), tutti = [it, en].flatMap((x) => [...Object.values(x.battute), ...Object.values(x.momenti)].flat());
  const male = await g.evaluate((v) => { const p = document.querySelector<HTMLElement>('.pensiero')!, no: string[] = [], hud = (window.app as unknown as { hud: { pensa(s: string): void } }).hud; for (const s of v) { hud.pensa(s); const r = p.getBoundingClientRect(), st = getComputedStyle(p), righe = Math.round(r.height / parseFloat(st.lineHeight)); if (r.left < 0 || r.right > innerWidth || righe > 2) no.push(`${righe} righe: ${s}`); if (matchMedia('(pointer: coarse)').matches && innerHeight > innerWidth && r.bottom > innerHeight * 0.86) no.push(`sotto al dito (${Math.round(r.bottom)}): ${s}`); if (parseFloat(st.fontSize) < 15) no.push('troppo piccolo'); } return no; }, tutti);
  expect(male).toEqual([]); pulito(e);
});
test('musica: gli strati seguono combo, vita e ambiente, e restano a tempo', async ({ page: g }) => {
  const e = await apri(g, { prima: ESPERTO }); await g.mouse.click(5, 5); await parte(g, 'terra'); await g.evaluate(() => { const p = window.app.partita.volo.p as unknown as { ostacoli: unknown[]; calamita: unknown[]; vermi: unknown[] }; p.ostacoli.length = p.calamita.length = p.vermi.length = 0; });
  const S = (): Promise<{ brano: string; strati: number[]; insieme: boolean }> => g.evaluate(() => window.suono.stato()), aspetta = async (f: (s: number[]) => boolean, m: string): Promise<void> => { await expect.poll(async () => f((await S()).strati), { message: m, timeout: 15_000 }).toBe(true); };
  await expect.poll(async () => (await S()).brano, { timeout: 20_000 }).toBe('terra'); await aspetta((v) => v.length === 8 && v[5] < 0.05, 'piano senza combo');
  const metti = (o: { molt?: number; vita?: number }): Promise<void> => g.evaluate((q) => { const c = window.app.partita.volo as unknown as { molt: number; vita: number; comboT: number; comboLunga: number }; if (q.molt) { c.molt = q.molt; c.comboLunga = 5; c.comboT = 99; } if (q.vita) c.vita = q.vita; }, o);
  await metti({ molt: 7 }); await aspetta((v) => v[4] > 0.9 && v[5] > 0.9, 'con una combo alta entrano arpeggio e tema');
  await metti({ vita: 12 }); await aspetta((v) => v[6] > 0.9 && v[2] < 0.7, 'con poca vita si svuota e batte il cuore');
  await metti({ vita: 100 }); await aspetta((v) => v[6] < 0.05, 'la paura passa'); expect((await S()).insieme).toBe(true);
  // cambiando ambiente cambia il brano, senza silenzi
  await g.evaluate(() => { window.app.alMenu(); }); await stato(g, 'menu'); await parte(g, 'infinita', { pilota: true, passo: 6 });
  const primo = await g.evaluate(() => window.app.partita.volo.p.ambiente(0)); await expect.poll(async () => (await S()).brano, { timeout: 20_000 }).toBe(primo);
  await g.waitForFunction((a) => { const v = window.app.partita.volo; return v.p.ambiente(v.s) !== a; }, primo, { timeout: 90_000 }); const dopo = await g.evaluate(() => { const v = window.app.partita.volo; return v.p.ambiente(v.s); });
  await expect.poll(async () => (await S()).brano, { timeout: 20_000 }).toBe(dopo); expect((await S()).insieme).toBe(true);
  pulito(e);
});
test('meno lampi e movimento ridotto si sentono davvero', async ({ page: g }) => {
  const e = await apri(g, { prima: { ...ESPERTO, menoLampi: true, ridotto: true } }); await parte(g, 'cielo', { pilota: true });
  const r = await g.evaluate(() => { const d = window.app.vista.disastri; let n = 0; for (let i = 0; i < 9; i++) if (d.lampo(1)) n++; const t = window.app.partita.tracciato; t.finoA(1500); return { n, giri: t.pezzi.filter((q) => Math.abs(q.capriola) > 1).length }; });
  expect(r.n).toBeLessThanOrEqual(1); expect(r.giri).toBe(0); pulito(e);
});
test('perdere, ripartire, cambiare lingua e uscire a metà del passaggio fra due ambienti', async ({ page: g }) => {
  test.setTimeout(300_000);
  const e = await apri(g, { prima: { ...ESPERTO, qualita: 'media' } });
  const alConfine = async (prima: number): Promise<void> => { await parte(g, 'infinita', { pilota: true, passo: 5 }); await g.waitForFunction((d) => window.app.partita.volo.s > 900 - d, prima, { timeout: 120_000 }); await g.evaluate(() => { window.app.passoProve = 1; }); };
  await alConfine(60);
  // da qui non guida più nessuno e basta un colpo
  await g.evaluate(() => { window.app.partita.pilota = null; }); await expect.poll(() => g.evaluate(() => { const c = window.app.partita.volo; c.vita = Math.min(c.vita, 1); return window.app.stato; }), { timeout: 60_000, intervals: [100] }).toBe('fine');
  await g.evaluate(() => { window.app.pilotaProve = false; }); await g.locator('.fine .bott [data-primo]').click(); await stato(g, 'volo'); expect(await g.evaluate(() => { const c = window.app.partita.volo; return c.p.ambiente(c.s); })).toBe('terra'); await g.waitForTimeout(1500);
  await g.keyboard.press('Escape'); await g.locator('.pausa .tenue').click(); await stato(g, 'menu'); await g.waitForTimeout(900);
  await alConfine(40); await g.keyboard.press('Escape'); await stato(g, 'pausa'); await g.evaluate(() => { window.dati.lingua = 'en'; window.app.lingua('en'); }); await g.keyboard.press('Escape'); await stato(g, 'volo');
  await g.waitForFunction(() => window.app.partita.volo.s > 990, null, { timeout: 60_000 }); expect(await g.evaluate(() => (window.app.vista as unknown as { temaOra: string }).temaOra)).toBe(await g.evaluate(() => window.app.partita.volo.p.ambiente(window.app.partita.volo.s)));
  await g.evaluate(() => { window.app.passoProve = 5; }); await g.waitForFunction(() => window.app.partita.volo.s > 1770, null, { timeout: 120_000 }); await g.keyboard.press('Escape'); await stato(g, 'pausa'); await g.locator('.pausa .tenue').click(); await stato(g, 'menu'); await g.waitForTimeout(900);
  await parte(g, 'mare'); await g.waitForTimeout(1500); expect(await g.evaluate(() => window.app.stato)).toBe('volo');
  pulito(e);
});
test('dieci minuti di volo infinito, senza cadere e senza riempire la memoria @lunga', async ({ page: g }) => {
  test.setTimeout(900_000);
  const e = await apri(g, { prima: { ...ESPERTO, qualita: 'media' } }); await parte(g, 'infinita', { pilota: true }); const c = await g.context().newCDPSession(g), misure: { mb: number; geo: number; tex: number; s: number }[] = [], posti = new Set<string>();
  const fino = Date.now() + 600_000;
  while (Date.now() < fino) {
    await g.waitForTimeout(20_000); await c.send('HeapProfiler.collectGarbage');
    misure.push(await g.evaluate(() => { const v = window.app.partita.volo, m = (window.app.palco as unknown as { renderer: { info: { memory: { geometries: number; textures: number } } } }).renderer.info.memory; v.vita = 100; return { mb: Math.round((performance as unknown as { memory: { usedJSHeapSize: number } }).memory.usedJSHeapSize / 1e6), geo: m.geometries, tex: m.textures, s: Math.round(v.s) }; }));
    posti.add(await g.evaluate(() => { const v = window.app.partita.volo; return v.p.ambiente(v.s); })); expect(await g.evaluate(() => window.app.stato)).toBe('volo');
  }
  // dal momento in cui si sono visti tutti gli ambienti non deve più crescere
  const meta = misure.slice(Math.floor(misure.length * 0.6), Math.floor(misure.length * 0.8)), coda = misure.slice(-6), media = (v: typeof misure, k: 'mb' | 'geo' | 'tex'): number => v.reduce((a, b) => a + b[k], 0) / v.length;
  console.log(`infinita: dieci minuti, ${misure.at(-1)!.s} metri, ambienti ${[...posti].join(' ')}, memoria ${misure.map((m) => m.mb).join(' ')} MB, texture ${misure[0].tex}-${misure.at(-1)!.tex}`);
  expect(misure.at(-1)!.s).toBeGreaterThan(9000); expect(posti.size).toBe(6);
  expect(media(coda, 'mb')).toBeLessThan(media(meta, 'mb') * 1.15 + 5); expect(media(coda, 'geo')).toBeLessThanOrEqual(media(meta, 'geo') * 1.05); expect(media(coda, 'tex')).toBeLessThanOrEqual(media(meta, 'tex') * 1.05);
  pulito(e);
});

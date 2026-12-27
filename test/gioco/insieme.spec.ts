/** Il sito intero, com'è una volta pubblicato: peso, schermate nelle due lingue, funzionamento senza classifica, durata. */
import { expect, stato, test } from './aiuto';
import { it as IT } from '../../src/testi/it';
import { en as EN } from '../../src/testi/en';

test.describe('come lo trova chi arriva la prima volta', () => {
  // gli archivi pubblici qui non rispondono: il gioco deve andare lo stesso
  test.use({ permessi: [/WebSocket|ERR_/] });
  test('da una sottocartella, senza modalità di prova e con la classifica spenta: scelta, lezione, corsa @tutti', async ({ apri, page }, info) => {
    await page.routeWebSocket(/^wss:/, (w) => { void w.close(); });
    let peso = 0; const tel = info.project.name === 'telefono';
    page.on('response', (r) => { const n = Number(r.headers()['content-length'] ?? 0); peso += n; });
    const p = await apri({ dati: null, prova: false });
    expect(await p.evaluate(() => 'app' in window)).toBe(false);
    await expect(p.getByText('Tu sei')).toBeVisible(); await p.getByRole('button', { name: 'Andiamo' }).click(); // la prima volta si corre subito
    await expect(p.locator('#hud')).toBeVisible({ timeout: 60_000 });
    await expect.poll(async () => Number((await p.locator('#hud .conto').innerText()).replace(/\D/g, '')), { timeout: 30_000 }).toBeGreaterThan(20);
    await expect(p.locator('#hud')).toContainText(tel ? 'Trascina' : 'Spostati', { timeout: 20_000 });
    console.log(`${info.project.name}: primo livello giocabile dopo ${(peso / 1e6).toFixed(1)} MB`); if (tel) expect(peso).toBeLessThan(30e6);
  });
  test('la classifica spenta lo dice, e non blocca niente', async ({ apri, page }) => {
    await page.routeWebSocket(/^wss:/, (w) => { void w.close(); });
    const p = await apri({ prova: false }); await p.getByRole('button', { name: 'Classifica' }).click(); await expect(p.getByText('La classifica non risponde')).toBeVisible({ timeout: 25_000 });
    await p.getByRole('button', { name: 'Indietro' }).click(); await expect(p.getByRole('button', { name: 'Armadio' })).toBeVisible();
  });
});
for (const [l, T, X] of [['it', IT, EN], ['en', EN, IT]] as const) test(`tutte le schermate in ${l}, senza parole dell'altra lingua e senza niente che esca dai bordi @tutti`, async ({ apri }, info) => {
  const p = await apri({ dati: { lingua: l }, altro: 'q=bassa' });
  const estranei = [X.livelli, X.negozio, X.classifica, X.opzioni, X.indietro, X.musica, X.effetti, X.sottotitoli, X.personaggi, X.aiuto, X.scoperte.split(' ')[1]].filter((s) => ![T.livelli, T.negozio, T.classifica, T.opzioni, T.musica, T.effetti].includes(s));
  const guarda = async (dove: string): Promise<void> => {
    await p.waitForTimeout(350);
    const r = await p.evaluate(() => { const fuori: string[] = []; for (const e of document.querySelectorAll<HTMLElement>('#schermi button, #schermi h2, #schermi input, #schermi p')) { if (!e.offsetParent || e.closest('.schede')) continue; const b = e.getBoundingClientRect(); if (b.width && (b.left < -2 || b.right > innerWidth + 2)) fuori.push(e.innerText || e.tagName); if (e.tagName === 'BUTTON' && b.width && Math.min(b.width, b.height) < 24) fuori.push(`piccolo: ${e.innerText}`); } return { fuori, testo: document.getElementById('schermi')!.innerText }; });
    expect(r.fuori, dove).toEqual([]); expect(r.testo, dove).not.toMatch(/undefined|NaN|\{\w+\}|\[object/); const parole = r.testo.split(/\n/).map((s) => s.trim().toLowerCase()); for (const s of estranei) expect(parole, `${dove}: ${s}`).not.toContain(s.toLowerCase());
    await p.screenshot({ path: `test-results/schermate/${info.project.name}_${l}_${dove}.png` });
  };
  const torna = (): Promise<void> => p.getByRole('button', { name: T.indietro }).first().click();
  await guarda('menu');
  for (const [n, d] of [[T.livelli, 'livelli'], [T.negozio, 'armadio'], [T.combo, 'combo'], [T.opzioni, 'opzioni']] as const) { await p.getByRole('button', { name: n, exact: true }).click(); await guarda(d); await torna(); }
  await p.getByRole('button', { name: T.opzioni, exact: true }).click(); await p.getByRole('button', { name: T.crediti, exact: true }).click(); await guarda('crediti');
});
test('voci, musica e rumori si sentono, e si spengono uno per uno', async ({ apri }) => {
  const p = await apri({ dati: { volumi: { musica: 0.7, voci: 0.9, effetti: 0.8 } }, altro: 'q=bassa' });
  await p.getByRole('button', { name: 'Livelli' }).click(); await p.getByRole('button', { name: /Matrimonio in autostrada/ }).click(); await stato(p, 'corsa');
  // si misura davvero quello che esce da ognuno dei tre canali
  const forza = await p.evaluate(async () => {
    const s = (window as unknown as { suono: unknown }).suono as { c: AudioContext; musica: GainNode; effetti: GainNode; voci: GainNode }, out: Record<string, number> = {};
    await Promise.all((['musica', 'effetti', 'voci'] as const).map(async (k) => { const a = s.c.createAnalyser(); a.fftSize = 2048; s[k].connect(a); const b = new Float32Array(2048); let m = 0; for (let i = 0; i < 90; i++) { a.getFloatTimeDomainData(b); m = Math.max(m, Math.hypot(...b) / Math.sqrt(2048)); await new Promise((ok) => setTimeout(ok, 80)); } out[k] = m; }));
    return out;
  });
  console.log('volumi', JSON.stringify(forza)); expect(forza.musica).toBeGreaterThan(0.005); expect(forza.effetti).toBeGreaterThan(0.005); expect(forza.voci).toBeGreaterThan(0.01);
});
test('dieci minuti di corsa infinita, senza crolli e senza memoria che cresce @lunga', async ({ apri, page }) => {
  const minuti = +(process.env.MINUTI ?? 10); test.setTimeout((minuti + 3) * 60_000);
  const p = await apri({ altro: 'q=media' }), cdp = await page.context().newCDPSession(page), misure: { min: number; mb: number; geo: number; tex: number; nodi: number }[] = [];
  await p.evaluate(async () => { await window.giocaDaSolo(0, 'tasti'); void window.app.gioca('infinita'); }); await stato(p, 'corsa', 60_000);
  const t0 = Date.now(); let metri = 0, partite = 1;
  for (let i = 1; Date.now() - t0 < minuti * 60_000; i++) {
    while (Date.now() - t0 < (i * minuti * 60_000) / 10) { await p.waitForTimeout(1000); if (await p.evaluate(() => window.app.stato === 'fine')) { metri = Math.max(metri, await p.evaluate(() => window.app.partita!.s)); partite++; await p.getByRole('button', { name: 'Riprova' }).click(); await stato(p, 'corsa', 60_000); } }
    await cdp.send('HeapProfiler.collectGarbage'); const { usedSize } = (await cdp.send('Runtime.getHeapUsage')) as { usedSize: number };
    misure.push({ min: +((Date.now() - t0) / 60_000).toFixed(1), mb: +(usedSize / 1e6).toFixed(1), ...(await p.evaluate(() => { const m = window.app.palco.renderer.info.memory; return { geo: m.geometries, tex: m.textures, nodi: document.querySelectorAll('*').length }; })) });
  }
  metri = Math.max(metri, await p.evaluate(() => window.app.partita!.s)); console.log(`infinita: ${partite} partite, la più lunga ${Math.round(metri)} m; ${misure.map((m) => `${m.min}' ${m.mb} MB ${m.geo}g ${m.tex}t`).join(' | ')}`);
  const meta = misure.slice(2, 6), fine = misure.slice(-4), media = (v: typeof misure, k: 'mb' | 'geo' | 'tex'): number => v.reduce((a, b) => a + b[k], 0) / v.length;
  expect(media(fine, 'mb')).toBeLessThan(media(meta, 'mb') * 1.12 + 3); expect(media(fine, 'geo')).toBeLessThan(media(meta, 'geo') * 1.15 + 5); expect(media(fine, 'tex')).toBeLessThan(media(meta, 'tex') * 1.15 + 5);
});

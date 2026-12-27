/** La classifica vista da chi gioca: si scrive un soprannome e basta. Qui si parla solo con archivi finti su questo computer. */
import { expect, test, type Page } from '@playwright/test';
import { ESPERTO, apri, parte, pulito, server } from './aiuti';
// @ts-expect-error è uno strumento in JavaScript
import { apri as archivio } from '../../strumenti/archivio/finto.mjs';

/** finisce un volo vero, perdendo, e arriva ai risultati */
async function perdi(g: Page): Promise<number> { await parte(g, 'terra', { passo: 3 }); await expect(g.locator('.fine input')).toBeVisible({ timeout: 90_000 }); return g.evaluate(() => window.app.partita.volo.punti); }
const carica = async (g: Page, nome: string): Promise<void> => { await g.locator('.fine input').fill(nome); await g.locator('.fine form .b').click(); };

test('soprannome, Carica, posizione; poi si cancella tutto @tutti', async ({ page: g }) => {
  const s = await server(), a = await archivio(), e = await apri(g, { query: `archivio=${encodeURIComponent(s.url)}&archivio=${encodeURIComponent(a.url)}`, prima: ESPERTO }), punti = await perdi(g);
  await carica(g, 'cazzone'); await expect(g.locator('.esito')).not.toBeEmpty(); expect(a.schede.size).toBe(0);
  await carica(g, 'Zia Pina'); await expect(g.locator('.fatto')).toContainText('Posizione 1', { timeout: 30_000 });
  const detto = JSON.stringify([...a.schede.values()]); expect(detto).toContain('Zia Pina'); expect(detto).not.toMatch(/@|\b(\d{1,3}\.){3}\d{1,3}\b|Mozilla|Android/);
  await g.locator('.fatto .b').click(); const riga = g.locator('.tabella tr.io'); await expect(riga).toContainText('Zia Pina'); await expect(riga).toContainText(punti.toLocaleString('it-IT', { useGrouping: 'always' })); await expect(g.locator('.tabella thead th')).toHaveCount(5);
  await g.locator('.cancella .b').click(); await g.locator('.cancella .b').first().click(); await expect(riga).toHaveCount(0, { timeout: 15_000 });
  await expect.poll(async () => ((await (await fetch(`${s.url}/voli?t=feedyourfamily2terra`)).json()) as { voli: unknown[] }).voli.length).toBe(0); expect([...a.schede.values()].filter((m: { content: string }) => m.content)).toEqual([]);
  pulito(e); await s.chiudi(); await a.chiudi();
});
test('un punteggio ritoccato non compare e non si può mandare', async ({ page: g, context }) => {
  const a = await archivio(), q = `archivio=${encodeURIComponent(a.url)}`, e = await apri(g, { query: q, prima: ESPERTO });
  await perdi(g); await carica(g, 'Onesta'); await expect(g.locator('.fatto')).toBeVisible({ timeout: 30_000 });
  // chi cambia i punti nel proprio gioco prima di caricare viene fermato dall'arbitro
  await g.evaluate(() => { window.app.passoProve = 1; }); await g.locator('.fine .bott [data-primo]').click(); await g.waitForFunction(() => window.app.stato === 'volo');
  await g.evaluate(() => { window.app.partita.volo.punti += 30_000; window.app.passoProve = 3; }); await expect(g.locator('.fine input')).toBeVisible({ timeout: 90_000 }); await carica(g, 'Furbetta'); await expect(g.locator('.esito')).toHaveText(/non torna/, { timeout: 30_000 });
  // chi scrive direttamente nell'archivio, con una firma valida, viene scartato da chi guarda
  const { firma, TIPO, } = await import('../../src/classifica/messaggio'), { casella, etichetta, scriviVoce } = await import('../../src/classifica/regole');
  const io = 'a1'.repeat(32), m = firma(io, TIPO, [['d', casella('terra', 'abcdef12345x')], ['t', etichetta('terra')]], scriviVoce('Furbone', { punti: 400_000, vermi: 300, combo: 80, metri: 1540, tempo: 84 }, { m: 2, g: 'abcdef12345x', p: 'AAAA' })); a.schede.set('falso', m);
  const h = await (await context.browser()!.newContext()).newPage(), f = await apri(h, { query: q, prima: ESPERTO }); await h.evaluate(() => { void (window.app as unknown as { schermi: { classifica(id: string): Promise<void> } }).schermi.classifica('terra'); });
  await expect(h.locator('.tabella')).toContainText('Onesta', { timeout: 30_000 }); await h.waitForTimeout(1500); await expect(h.locator('.tabella')).not.toContainText('Fur');
  pulito(e); pulito(f); await h.context().close(); await a.chiudi();
});
test('senza connessione il punteggio aspetta e parte da solo; il gioco va lo stesso', async ({ page: g }) => {
  const prova = await server(), porta = prova.porta; await prova.chiudi();
  const e = await apri(g, { query: `archivio=${encodeURIComponent(`http://127.0.0.1:${porta}/api`)}`, prima: ESPERTO, lecite: /ERR_CONNECTION_REFUSED|Failed to load/ });
  await perdi(g); await carica(g, 'Paziente'); await expect(g.locator('.fatto')).toContainText(/parte da solo/, { timeout: 30_000 });
  await g.locator('.fatto .b').click(); await expect(g.locator('.tabella')).toContainText('Paziente', { timeout: 20_000 }); // si vede quella di questo dispositivo
  const s = await server(porta); await g.evaluate(() => { window.dispatchEvent(new Event('online')); });
  await expect.poll(async () => ((await (await fetch(`${s.url}/voli?t=feedyourfamily2terra`)).json()) as { voli: { content: string }[] }).voli.map((v) => JSON.parse(v.content).nome), { timeout: 20_000 }).toEqual(['Paziente']);
  pulito(e); await s.chiudi();
});

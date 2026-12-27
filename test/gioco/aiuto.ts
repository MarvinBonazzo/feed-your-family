import { expect, test as base, type Page } from '@playwright/test';
import { existsSync } from 'node:fs';
import type { App } from '../../src/app/app';
declare global { interface Window { app: App & { passoProve: number }; giocaDaSolo(strappo?: number, come?: 'tasti' | 'dito'): Promise<void>; conto: { mosse: number; alzate: number } } }
const VOCI = existsSync('dist/audio/voci/en/f');
export interface Opz { dati?: object | null; prova?: boolean; archivio?: string; altro?: string }
export const APERTI = ['matrimonio', 'ufficio', 'supermercato', 'condominio', 'fattoria', 'aeroporto'] as const;
/** chi ha già giocato: niente scelta iniziale e niente lezione */
export const PRONTO = { v: 1, lingua: 'it', io: 'm', amata: 'f', scelto: true, lezione: true, partite: 1, baciati: [...APERTI], volumi: { musica: 0.3, voci: VOCI ? 0.3 : 0, effetti: 0.3 } };
/** apre il gioco; ogni errore in console fa fallire la prova */
export const test = base.extend<{ apri: (o?: Opz) => Promise<Page>; errori: string[]; permessi: RegExp[] }>({
  permessi: async ({}, use) => { await use([]); },
  errori: [async ({ page, permessi }, use) => {
    const e: string[] = [], ok = (s: string): boolean => permessi.some((r) => r.test(s));
    page.on('pageerror', (x) => { if (!ok(String(x))) e.push(`errore: ${x.stack ?? x}`); });
    page.on('console', (m) => { if (['error', 'warning'].includes(m.type()) && !/powerPreference/.test(m.text()) && !ok(m.text())) e.push(`${m.type()}: ${m.text()}`); });
    page.on('response', (r) => { if (r.status() >= 400) e.push(`${r.status()} ${r.url()}`); });
    await use(e);
    expect(e).toEqual([]);
  }, { auto: true }],
  apri: async ({ page }, use) => {
    await page.addInitScript({ path: 'node_modules/.cache/wanna-kiss/cerca.js' });
    await page.addInitScript({ path: 'test/gioco/giocatore.js' });
    await use(async (o = {}) => {
      const { dati = {}, prova = true, archivio, altro = '' } = o;
      if (dati) await page.addInitScript((d) => { if (!localStorage.getItem('wanna-kiss')) localStorage.setItem('wanna-kiss', d); }, JSON.stringify({ ...PRONTO, ...dati }));
      await page.goto(`./?${prova ? 'prova' : ''}${archivio ? `&archivio=${archivio}` : ''}${altro ? `&${altro}` : ''}`);
      if (prova) await page.waitForFunction(() => window.app && window.app.stato !== 'carico', null, { timeout: 60_000 }); else await page.locator('.menu, .scelta').first().waitFor({ timeout: 60_000 });
      return page;
    });
  },
});
export { expect };
export const stato = (p: Page, s: string, ms = 170_000): Promise<unknown> => p.waitForFunction((x) => window.app.stato === x, s, { timeout: ms, polling: 100 });
/** gioca finché non arriva il bacio, coi comandi di chi gioca; se perde riprova come farebbe chiunque */
export async function fino(p: Page, corsa: string, come: 'tasti' | 'dito', velocita = 1, tentativi = 3): Promise<{ tentativi: number; alzate: number; mosse: number; punti: number; combo: number }> {
  await p.evaluate(async ([c, k, v]) => { window.app.passoProve = v as number; await window.giocaDaSolo(0, k as 'tasti'); void window.app.gioca(c as 'ufficio'); }, [corsa, come, velocita]);
  for (let n = 1; ; n++) {
    await stato(p, 'corsa', 60_000); await stato(p, 'fine');
    const r = await p.evaluate(() => { const c = window.app.partita!.corsa; return { stato: c.stato, punti: c.punti, combo: c.comboMassima, ...window.conto }; });
    if (r.stato === 'bacio') return { tentativi: n, ...r };
    if (n >= tentativi) throw new Error(`${corsa}: nessun bacio in ${n} tentativi`);
    await p.getByRole('button', { name: 'Riprova' }).click();
  }
}

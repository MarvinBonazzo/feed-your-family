/** Il negozio, e chi arriva dalla versione di prima. */
import { expect, test } from '@playwright/test';
import { ESPERTO, apri, pulito } from './aiuti';

test('chi giocava prima ritrova il saldo e quello che aveva speso; poi compra, mette e toglie @tutti', async ({ page: g }) => {
  const prezzi = (await import('../../src/app/rimborsi.json', { with: { type: 'json' } })).default as Record<string, number>, [a, b] = Object.keys(prezzi);
  const e = await apri(g, { crudi: { 'wanna-kiss': JSON.stringify({ v: 1, saldo: 60_000, comprati: [a, b], volumi: { musica: 0.3, effetti: 0.4 }, lingua: 'it', nick: 'Zia Pina' }) } });
  const saldo = 60_000 + prezzi[a] + prezzi[b]; expect(await g.evaluate(() => window.dati.saldo)).toBe(saldo);
  await expect(g.locator('.rimborso')).toContainText((prezzi[a] + prezzi[b]).toLocaleString('it-IT')); await g.locator('.rimborso .b').click(); await expect(g.locator('.rimborso')).toHaveCount(0);
  await g.getByRole('button', { name: 'Negozio' }).click(); await expect(g.locator('.capo').first()).toBeVisible();
  // provare non costa niente, e si vede addosso mentre si vola
  const primo = g.locator('.capo').first(), prima = await g.evaluate(() => window.app.partita.s); await primo.click(); await expect(g.locator('.provino .nome')).toBeVisible(); expect(await g.evaluate(() => window.dati.saldo)).toBe(saldo); expect(await g.evaluate(() => window.dati.addosso)).toEqual({});
  await g.waitForTimeout(500); expect(await g.evaluate(() => window.app.partita.s)).toBeGreaterThan(prima);
  await g.locator('.provino .b').click(); const d = await g.evaluate(() => ({ s: window.dati.saldo, c: window.dati.comprati, a: window.dati.addosso })); expect(d.c).toHaveLength(1); expect(d.a.testa).toBe(d.c[0]); expect(d.s).toBeLessThan(saldo);
  await expect(primo).toHaveAttribute('aria-pressed', 'true'); await primo.click(); expect(await g.evaluate(() => window.dati.addosso.testa)).toBeUndefined(); await primo.click();
  // ogni scheda ha le sue cose, e l'arredo si vede al nido
  for (const s of await g.locator('.armadio [role=tab]').all()) { await s.click(); expect(await g.locator('.capo').count()).toBeGreaterThan(0); }
  await g.locator('.capo').first().click(); expect(await g.evaluate(() => window.app.vista.vetrina)).toBe('nido');
  // resta tutto anche riaprendo il gioco, e il rimborso non torna una seconda volta
  await g.reload(); await g.waitForFunction(() => window.app?.stato === 'menu', null, { timeout: 60_000 });
  expect(await g.evaluate(() => [window.dati.saldo, window.dati.addosso.testa, window.dati.rimborso])).toEqual([d.s, d.c[0], 0]); await expect(g.locator('.rimborso')).toHaveCount(0);
  pulito(e);
});
test('quello che costa troppo non si compra', async ({ page: g }) => {
  const e = await apri(g, { prima: { ...ESPERTO, saldo: 10 } }); await g.getByRole('button', { name: 'Negozio' }).click(); await g.locator('.capo.caro').first().click(); await expect(g.locator('.provino .b')).toBeDisabled(); await expect(g.locator('.provino .piccolo')).toContainText(/\d/);
  pulito(e);
});

/** Tutto con un archivio finto sul PC: in quelli veri le prove non scrivono mai. */
import { randomBytes } from 'node:crypto';
import { hashes, schnorr } from '@noble/secp256k1';
import { sha256 } from '@noble/hashes/sha2.js';
import { bytesToHex, utf8ToBytes } from '@noble/hashes/utils.js';
import type { Page } from '@playwright/test';
// @ts-expect-error: è uno script, senza tipi
import { apri as archivio } from '../../strumenti/archivio/finto.mjs';
import { expect, fino, test } from './aiuto';
hashes.sha256 = sha256;
interface Archivio { url: string; schede: Map<string, { id: string; pubkey: string; content: string; tags: string[][]; created_at: number; kind: number; sig: string }>; chiudi(): Promise<void> }
const carica = async (p: Page, nome: string): Promise<void> => { await p.getByRole('textbox', { name: 'Il tuo nickname' }).fill(nome); await p.getByRole('button', { name: 'Carica', exact: true }).click(); };
const nomi = (p: Page): Promise<string[]> => p.locator('.tabella tbody tr td:nth-child(2)').allInnerTexts();
async function guarda(p: Page, corsa: string): Promise<void> { await p.getByRole('tab', { name: corsa }).click(); }

test('solo il nickname: si carica, un altro dispositivo lo vede, ogni livello ha la sua classifica, si cancella', async ({ apri, browser }) => {
  const a = (await archivio()) as Archivio;
  const p = await apri({ archivio: a.url, altro: 'q=bassa' }); await fino(p, 'matrimonio', 'tasti', 2);
  // chiede il nickname e basta
  expect(await p.locator('.fine input').count()).toBe(1);
  await carica(p, 'x'); await expect(p.getByText('Servono almeno 2 lettere')).toBeVisible();
  await carica(p, 'Str0nzo'); await expect(p.getByText('Questo nickname non va bene')).toBeVisible(); expect(a.schede.size).toBe(0);
  await carica(p, 'Bacio Uno'); await expect(p.getByText('Sei in classifica: 1°')).toBeVisible({ timeout: 20_000 }); expect(a.schede.size).toBe(1);
  const scheda = [...a.schede.values()][0], detto = JSON.stringify(scheda); expect(detto).not.toMatch(/@|mail|Mozilla|localhost/);
  // un altro dispositivo
  const altro = await browser.newContext({ locale: 'it-IT' }), q = await altro.newPage();
  await q.addInitScript(() => { if (!localStorage.getItem('wanna-kiss')) localStorage.setItem('wanna-kiss', '{"v":1,"lingua":"it","scelto":true,"lezione":true,"partite":1}'); });
  await q.goto(`./?prova&archivio=${a.url}&q=bassa`); await q.getByRole('button', { name: 'Classifica' }).click(); await guarda(q, 'Matrimonio in autostrada');
  await expect.poll(() => nomi(q), { timeout: 20_000 }).toEqual(['Bacio Uno']);
  await guarda(q, 'Ufficio in fondo al mare'); await expect(q.getByText('Nessuno ha ancora corso qui')).toBeVisible({ timeout: 15_000 });
  // punteggi falsi: gonfiato, copiato, scritto a mano. Entrano nell'archivio, ma nessun gioco li mostra
  const c = JSON.parse(scheda.content) as Record<string, number | string>, firma = (content: string, tags: string[][], created_at: number): void => {
    const k = randomBytes(32), pubkey = bytesToHex(schnorr.getPublicKey(k)), id = sha256(utf8ToBytes(JSON.stringify([0, pubkey, created_at, 30078, tags, content])));
    a.schede.set(bytesToHex(id), { pubkey, created_at, kind: 30078, tags, content, id: bytesToHex(id), sig: bytesToHex(schnorr.sign(id, k)) });
  };
  firma(JSON.stringify({ ...c, punti: +c.punti * 2, nome: 'Gonfiato' }), scheda.tags, scheda.created_at); firma(scheda.content, scheda.tags, scheda.created_at + 1); firma(JSON.stringify({ ...c, punti: +c.punti + 5, nome: 'Furbo' }), scheda.tags, scheda.created_at);
  a.schede.set('storta', { ...scheda, id: 'f'.repeat(64), content: JSON.stringify({ ...c, nome: 'Firma falsa' }) });
  expect(a.schede.size).toBe(5);
  await q.reload(); await q.getByRole('button', { name: 'Classifica' }).click(); await guarda(q, 'Matrimonio in autostrada'); await expect.poll(() => nomi(q), { timeout: 20_000 }).toEqual(['Bacio Uno']); await q.waitForTimeout(1500); expect(await nomi(q)).toEqual(['Bacio Uno']);
  // cancellare i propri
  await p.getByRole('button', { name: 'Menu' }).click(); await p.getByRole('button', { name: 'Impostazioni' }).click(); await p.getByRole('button', { name: 'Cancella i miei punteggi' }).click(); await p.getByRole('button', { name: 'Sì, cancella' }).click();
  await expect(p.getByText('Cancellati', { exact: true })).toBeVisible({ timeout: 15_000 }); expect([...a.schede.values()].filter((m) => m.pubkey === scheda.pubkey && m.content && m.id !== 'f'.repeat(64))).toEqual([]);
  await q.reload(); await q.getByRole('button', { name: 'Classifica' }).click(); await guarda(q, 'Matrimonio in autostrada'); await expect(q.getByText('Nessuno ha ancora corso qui')).toBeVisible({ timeout: 15_000 });
  await altro.close(); await a.chiudi();
});
test.describe('senza rete', () => {
  test.use({ permessi: [/ERR_INTERNET_DISCONNECTED|WebSocket/] });
  test('senza rete il punteggio aspetta, e parte da solo quando torna', async ({ apri, context }) => {
    const a = (await archivio()) as Archivio, p = await apri({ archivio: a.url, altro: 'q=bassa' }); await fino(p, 'matrimonio', 'tasti', 2);
    await context.setOffline(true); await carica(p, 'Isola'); await expect(p.getByText('Niente rete: parte da solo appena torna')).toBeVisible({ timeout: 20_000 }); expect(a.schede.size).toBe(0);
    await context.setOffline(false); await expect.poll(() => a.schede.size, { timeout: 20_000 }).toBe(1); await a.chiudi();
  });
});

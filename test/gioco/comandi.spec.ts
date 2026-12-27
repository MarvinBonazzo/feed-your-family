import type { Page } from '@playwright/test';
import { expect, fino, stato, test } from './aiuto';
/** tiene il conto di quello che fa l'omino, senza toccarlo */
const segna = (p: Page): Promise<void> => p.evaluate(() => { const v: string[] = ((window as unknown as { visti: string[] }).visti = []); const q = window.app.partita!, a = q.avanza.bind(q); q.avanza = (dt: number) => { a(dt); for (const e of q.eventi) v.push(e.t); }; });
const visti = (p: Page): Promise<string[]> => p.evaluate(() => (window as unknown as { visti: string[] }).visti);
const corsia = (p: Page): Promise<number> => p.evaluate(() => window.app.partita!.corsa.corsia);
/** una strada sgombra: qui si provano i comandi, non gli ostacoli */
const sgombra = (p: Page): Promise<void> => p.evaluate(() => { (window.app.partita!.corsa.p.ostacoli as unknown[]).length = 0; });

test('tasti: A, D, S, frecce e barra spaziatrice', async ({ apri }) => {
  const p = await apri({ altro: 'q=bassa' });
  await p.evaluate(() => void window.app.gioca('matrimonio')); await stato(p, 'corsa'); await sgombra(p); await segna(p);
  for (const [k, c] of [['KeyA', 1], ['KeyD', 2], ['ArrowRight', 3], ['ArrowLeft', 2]] as const) { await p.keyboard.press(k); await p.waitForTimeout(260); expect(await corsia(p), k).toBe(c); }
  await p.keyboard.press('Space'); await p.waitForTimeout(120); expect(await p.evaluate(() => window.app.partita!.corsa.modo)).toBe('aria');
  await p.keyboard.press('KeyS'); await p.waitForTimeout(500);
  await p.keyboard.press('ArrowDown'); await p.waitForTimeout(90); expect(await p.evaluate(() => window.app.partita!.corsa.modo)).toBe('scivola');
  await p.waitForTimeout(900); await p.keyboard.press('KeyS'); await p.waitForTimeout(90);
  const v = await visti(p); expect(v).toContain('salto'); expect(v).toContain('picchiata'); expect(v.filter((x) => x === 'scivola').length).toBeGreaterThanOrEqual(2);
});
test('tasti: Esc mette in pausa e riprende, senza perdere niente', async ({ apri }) => {
  const p = await apri({ altro: 'q=bassa' });
  await p.evaluate(() => void window.app.gioca('matrimonio')); await stato(p, 'corsa'); await p.waitForTimeout(500);
  await p.keyboard.press('Escape'); await stato(p, 'pausa', 3000); const s = await p.evaluate(() => window.app.partita!.s); await p.waitForTimeout(400);
  expect(await p.evaluate(() => window.app.partita!.s)).toBe(s);
  await p.keyboard.press('Escape'); await stato(p, 'corsa', 6000); await p.waitForTimeout(300); expect(await p.evaluate(() => window.app.partita!.s)).toBeGreaterThan(s);
});
test('dito mai staccato: 5 cambi di corsia, 2 salti e 2 giù di fila @telefono', async ({ apri, page }) => {
  const p = await apri({ altro: 'q=bassa' }), cdp = await page.context().newCDPSession(page);
  await p.evaluate(() => void window.app.gioca('matrimonio')); await stato(p, 'corsa'); await sgombra(p); await segna(p);
  await p.evaluate(() => { (window as unknown as { stessa: boolean }).stessa = true; });
  let x = 200, y = 480;
  const manda = (type: 'touchStart' | 'touchMove' | 'touchEnd'): Promise<unknown> => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] });
  const tira = async (dx: number, dy: number): Promise<void> => { for (let i = 0; i < 5; i++) { x += dx / 5; y += dy / 5; await manda('touchMove'); await p.waitForTimeout(14); } };
  await manda('touchStart');
  const attese = [3, 2, 1, 2, 3], versi = [1, -1, -1, 1, 1];
  for (let i = 0; i < 5; i++) { await tira(versi[i] * 62, (i % 2 ? 1 : -1) * 16); await p.waitForTimeout(210); expect(await corsia(p), `cambio ${i + 1}`).toBe(attese[i]); }
  // salto, giù (in aria: picchiata), salto, giù, giù
  for (const d of [-1, 1, -1, 1]) { await tira(d * 9, d * 78); await p.waitForTimeout(d < 0 ? 190 : 620); }
  const v = await visti(p);
  expect(v.filter((e) => e === 'cambio').length).toBe(5); expect(v.filter((e) => e === 'salto').length).toBe(2); expect(v.filter((e) => e === 'picchiata' || e === 'scivola').length).toBe(2);
  // tirare in giù non ricarica la pagina, e la pagina non scorre
  await tira(0, 260); await p.waitForTimeout(300); expect(await p.evaluate(() => [(window as unknown as { stessa: boolean }).stessa, scrollY, visualViewport?.scale])).toEqual([true, 0, 1]);
  expect(await p.evaluate(() => [getComputedStyle(document.documentElement).overscrollBehaviorY, getComputedStyle(document.getElementById('tela')!).touchAction])).toEqual(['none', 'none']);
  await manda('touchEnd');
});
test('tenuto di traverso: si gioca e ci sta tutto @telefono', async ({ apri, page }) => {
  await page.setViewportSize({ width: 786, height: 393 });
  const p = await apri({ altro: 'q=bassa' }); await fino(p, 'matrimonio', 'dito', 2);
  const b = (await p.locator('.fine').boundingBox())!; expect(b.y).toBeGreaterThanOrEqual(0); expect(b.y + b.height).toBeLessThanOrEqual(393);
  expect(await p.locator('.fine').evaluate((e) => e.scrollHeight - e.clientHeight)).toBeLessThanOrEqual(2);
});
test('indietro del browser: in corsa mette in pausa, non esce dal gioco @tutti', async ({ apri }) => {
  const p = await apri({ altro: 'q=bassa' }); await p.evaluate(() => void window.app.gioca('matrimonio')); await stato(p, 'corsa'); await p.waitForTimeout(300);
  await p.evaluate(() => history.back()); await stato(p, 'pausa', 5000);
});

/** Sinistra e destra, e niente altro. Con i tasti e con il dito. */
import { expect, test } from '@playwright/test';
import { ESPERTO, apri, corsia, dito, parte, pulito, spiana, stato } from './aiuti';

test('tasti: A, D e le frecce spostano; Spazio, W, S, su e giù no', async ({ page: g }) => {
  const e = await apri(g, { prima: ESPERTO }); await parte(g, 'terra'); await spiana(g);
  const premi = async (k: string): Promise<number> => { const a = await corsia(g); await g.keyboard.press(k); await g.waitForTimeout(230); return (await corsia(g)) - a; };
  expect([await premi('a'), await premi('d'), await premi('ArrowLeft'), await premi('ArrowRight')]).toEqual([-1, 1, -1, 1]);
  const v = await g.evaluate(() => window.app.partita.comandi.length);
  for (const k of ['Space', 'w', 's', 'ArrowUp', 'ArrowDown', 'PageDown', 'Shift', 'e', 'q']) expect(await premi(k), k).toBe(0);
  expect(await g.evaluate(() => window.app.partita.comandi.length)).toBe(v);
  expect(await g.evaluate(() => [scrollX, scrollY, window.app.stato])).toEqual([0, 0, 'volo']);
  // tenendo premuto si continua, con un ritmo che si controlla
  await g.keyboard.press('d'); await g.waitForTimeout(250); await g.keyboard.down('a'); await g.waitForTimeout(700); await g.keyboard.up('a'); expect(await corsia(g)).toBeLessThanOrEqual(1);
  await g.keyboard.press('Escape'); await stato(g, 'pausa'); await g.keyboard.press('Escape'); await stato(g, 'volo');
  pulito(e);
});
test('dito: dieci cambi di corsia senza mai staccarlo, su e giù non fanno niente @telefono', async ({ page: g }) => {
  const e = await apri(g, { prima: ESPERTO }); await parte(g, 'terra'); await spiana(g);
  const d = await dito(g), viste: number[] = []; let x = 190;
  await d('giu', x, 620);
  for (let i = 0; i < 10; i++) { for (let j = 0; j < 5; j++) { x += i % 2 ? 11 : -11; await d('muove', x, 620 + (i % 3) * 5); } await g.waitForTimeout(190); viste.push(await corsia(g)); }
  expect(viste).toEqual([1, 2, 1, 2, 1, 2, 1, 2, 1, 2]);
  const n = await g.evaluate(() => window.app.partita.comandi.length);
  for (let j = 0; j < 30; j++) await d('muove', x + (j % 3) - 1, 620 - j * 16); for (let j = 0; j < 30; j++) await d('muove', x, 140 + j * 18);
  await g.waitForTimeout(150); expect(await g.evaluate(() => window.app.partita.comandi.length)).toBe(n); expect(await g.evaluate(() => [scrollY, visualViewport!.scale])).toEqual([0, 1]);
  await d('su'); expect(await corsia(g)).toBe(2); pulito(e);
});
test('le carte dei poteri: si scelgono con gli stessi due comandi @tutti', async ({ page: g }, info) => {
  const e = await apri(g, { prima: ESPERTO }), tel = info.project.name === 'telefono'; await parte(g, 'terra'); await spiana(g);
  const scelta = async (): Promise<string[]> => { await g.evaluate(() => { const c = window.app.partita.volo; c.barra = c.piena; }); await g.waitForFunction(() => window.app.partita.volo.stato === 'scelta' && document.querySelectorAll('.carta').length === 3); return g.evaluate(() => [...window.app.partita.volo.carte]); };
  const qui = (): Promise<number> => g.evaluate(() => [...document.querySelectorAll('.carta')].findIndex((c) => c.classList.contains('qui')));
  const grado = (id: string): Promise<number> => g.evaluate((i) => window.app.partita.volo.gradi[i as never] ?? 0, id);
  let carte = await scelta(); expect(await qui()).toBe(1);
  if (tel) {
    const d = await dito(g); await d('giu', 200, 640); for (let j = 1; j < 6; j++) await d('muove', 200 + j * 11, 640); await expect.poll(qui).toBe(2); for (let j = 1; j < 16; j++) await d('muove', 255 - j * 11, 640); await expect.poll(qui).toBe(0); await d('su');
    expect(await g.evaluate(() => window.app.partita.volo.stato)).toBe('scelta');
    await d('giu', 200, 640); await d('su');
  } else { await g.keyboard.press('ArrowRight'); await expect.poll(qui).toBe(2); await g.keyboard.press('a'); await g.keyboard.press('ArrowLeft'); await expect.poll(qui).toBe(0); await g.keyboard.press('Enter'); }
  await g.waitForFunction(() => window.app.partita.volo.stato === 'vola'); expect(await grado(carte[0])).toBe(1);
  // senza toccare niente si conferma da sola dopo quattro secondi
  await g.waitForTimeout(400); carte = await scelta(); const prima = await grado(carte[1]), t = Date.now();
  await g.waitForFunction(() => window.app.partita.volo.stato === 'vola'); expect(Date.now() - t).toBeGreaterThan(3000); expect(Date.now() - t).toBeLessThan(6000); expect(await grado(carte[1])).toBe(prima + 1);
  await expect(g.locator('.poteri > span')).not.toHaveCount(0);
  pulito(e);
});
test('si perde, si accartoccia, e in meno di un secondo si riparte @tutti', async ({ page: g }) => {
  const e = await apri(g, { prima: ESPERTO }); await parte(g, 'mare', { passo: 3 });
  await g.waitForFunction(() => window.app.stato === 'fine', null, { timeout: 90_000 }); await expect(g.locator('.fine.perso')).toBeVisible({ timeout: 4000 });
  const [colpi, vita, scudi] = await g.evaluate(() => { const v = window.app.partita.volo; return [v.colpi, v.vita, Object.keys(v.gradi).length]; }); expect(vita).toBe(0); expect(colpi).toBeGreaterThanOrEqual(4);
  // chi sta fermo prende da cinque a otto colpi; un potere raccolto per caso può allungargli la vita
  if (!scudi) expect(colpi).toBeLessThanOrEqual(8);
  await g.evaluate(() => { window.app.passoProve = 1; });
  const t = await g.evaluate(async () => { const b = document.querySelector<HTMLButtonElement>('.fine .bott [data-primo]')!, da = performance.now(), prima = window.app.partita; b.click(); while (!(window.app.stato === 'volo' && window.app.partita !== prima && window.app.partita.volo.t > 0.1 && window.app.partita.volo.t < 1)) await new Promise((ok) => requestAnimationFrame(ok)); return performance.now() - da; });
  console.log(`si riparte in ${Math.round(t)} millisecondi`); expect(t).toBeLessThan(1000);
  expect(await g.evaluate(() => [window.app.partita.volo.vita, window.app.partita.volo.vermi, window.app.partita.volo.punti < 200])).toEqual([100, 0, true]);
  pulito(e);
});
test('il primo volo insegna in quindici secondi, giocando @tutti', async ({ page: g }, info) => {
  const e = await apri(g); await g.locator('[data-primo]').first().click(); await stato(g, 'volo'); await expect(g.locator('.lezione')).toBeVisible();
  await g.waitForFunction(() => document.getElementById('velo')!.classList.contains('via')); await g.waitForTimeout(500);
  const dove = await g.evaluate(() => { const r = document.querySelector('.lezione .cosa')!.getBoundingClientRect(); return [r.left, innerWidth - r.right]; }); expect(Math.min(...dove)).toBeGreaterThanOrEqual(0);
  expect(await g.locator('.lezione .dito').count()).toBe(info.project.name === 'telefono' ? 1 : 0);
  if (info.project.name === 'telefono') { const d = await dito(g); await d('giu', 200, 640); for (const s of [-1, 1, -1, 1]) { for (let j = 0; j < 5; j++) await d('muove', 200 + (s > 0 ? j - 5 : -j - 1) * 11, 640); await g.waitForTimeout(250); } await d('su'); } else for (const k of ['a', 'd', 'ArrowLeft', 'ArrowRight']) { await g.keyboard.press(k); await g.waitForTimeout(250); }
  await expect(g.locator('.lezione .cosa')).toHaveText(/vermi/i, { timeout: 4000 });
  await g.waitForFunction(() => window.dati.lezione, null, { timeout: 16_000 }); expect(await g.evaluate(() => window.app.partita.volo.t)).toBeLessThan(17); await expect(g.locator('.lezione')).toBeHidden();
  pulito(e);
});

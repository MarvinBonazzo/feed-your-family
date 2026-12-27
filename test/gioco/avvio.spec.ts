/** Partire in fretta: pochi programmi grafici, preparati prima. Se tornano a essere uno per ogni oggetto, il gioco si pianta all'inizio (in Firefox anche per mezzo minuto). */
import { expect, test } from '@playwright/test';
import { ESPERTO, apri, pulito, stato } from './aiuti';

test('dal tocco al volo in pochi secondi, in ogni livello, e poi senza scatti', async ({ page: g }) => {
  await g.addInitScript(() => {
    const w = window as unknown as { PROG: number; SALTI: number[] }; w.PROG = 0; w.SALTI = [];
    const conta = (p: object | undefined, k: string): void => { const o = p as Record<string, (...a: unknown[]) => unknown> | undefined, f = o?.[k]; if (o && f) o[k] = function (this: unknown, ...a: unknown[]) { w.PROG++; return f.apply(this, a); }; };
    conta(WebGL2RenderingContext.prototype, 'linkProgram'); const D = (window as unknown as { GPUDevice?: { prototype: object } }).GPUDevice?.prototype; conta(D, 'createRenderPipeline'); conta(D, 'createRenderPipelineAsync');
    let a = performance.now(); const f = (): void => { const q = performance.now(); w.SALTI.push(q - a); a = q; requestAnimationFrame(f); }; requestAnimationFrame(f);
  });
  const e = await apri(g, { prima: ESPERTO }), quanti = (): Promise<number> => g.evaluate(() => (window as unknown as { PROG: number }).PROG), detto: string[] = [`menu ${await quanti()} programmi`];
  for (const id of ['terra', 'mare', 'vulcano', 'ghiaccio', 'cielo', 'spazio']) {
    const t = Date.now(); await g.evaluate((x) => { window.app.pilotaProve = true; window.app.gioca(x as never); }, id); await stato(g, 'volo'); await g.waitForFunction(() => document.getElementById('velo')!.classList.contains('via')); const s = (Date.now() - t) / 1000, prima = await quanti();
    await g.waitForTimeout(700); await g.evaluate(() => { (window as unknown as { SALTI: number[] }).SALTI.length = 0; }); await g.waitForTimeout(4000);
    const v = await g.evaluate(() => (window as unknown as { SALTI: number[] }).SALTI), fps = v.length / 4, dopo = (await quanti()) - prima;
    detto.push(`${id} ${s.toFixed(1)} s, ${prima} programmi (+${dopo} in volo), ${fps.toFixed(0)} fps, attesa più lunga ${Math.max(...v).toFixed(0)} ms`);
    expect.soft(s, id).toBeLessThan(7); expect.soft(fps, id).toBeGreaterThan(40); expect.soft(dopo, `${id}: programmi preparati in volo`).toBeLessThanOrEqual(4);
    if (id === 'terra') expect(prima).toBeLessThanOrEqual(45);
    await g.evaluate(() => { window.app.alMenu(); }); await stato(g, 'menu'); await g.waitForFunction(() => document.getElementById('velo')!.classList.contains('via')); await g.waitForTimeout(300);
  }
  console.log(`avvio: ${detto.join('; ')}`); expect(await quanti()).toBeLessThanOrEqual(80); pulito(e);
});

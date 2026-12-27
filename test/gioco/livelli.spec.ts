/** I sei livelli, dall'inizio al nido, con un giocatore finto che usa solo sinistra e destra. Su PC e su telefono. */
import { expect, test } from '@playwright/test';
import { ESPERTO, apri, parte, pulito, scritteMale } from './aiuti';

for (const id of ['terra', 'mare', 'vulcano', 'ghiaccio', 'cielo', 'spazio'] as const) test(`${id}: fino al nido @tutti`, async ({ page: g }, info) => {
  const e = await apri(g, { prima: { ...ESPERTO, sfamati: { ...ESPERTO.sfamati, [id]: undefined }, qualita: 'media', pensieri: true } });
  await g.evaluate(() => {
    // si tiene nota di ogni lampo forte e di ogni pensiero mostrato
    window.LAMPI = []; window.PENSIERI = [];
    const d = window.app.vista.disastri, vero = d.lampo.bind(d); d.lampo = (f) => { const si = vero(f); if (si) window.LAMPI.push(d.t); return si; };
    const p = document.querySelector('.pensiero')!; new MutationObserver(() => { if (p.classList.contains('si')) window.PENSIERI.push(p.textContent!); }).observe(p, { attributes: true, childList: true });
  });
  await parte(g, id, { pilota: true, passo: 2 });
  const male = new Set<string>();
  for (let i = 0; i < 400 && (await g.evaluate(() => window.app.stato)) === 'volo'; i++) { for (const m of await scritteMale(g, '#hud')) male.add(m); await g.waitForTimeout(400); }
  await expect(g.locator('.fine.casa')).toBeVisible({ timeout: 30_000 });
  const r = await g.evaluate(() => { const c = window.app.partita.volo; return { stato: c.stato, colpi: c.colpi, piccoli: c.piccoli, vermi: c.consegnati, persi: c.persi, scelte: c.scelte, sfamati: window.dati.sfamati, record: window.dati.record, lampi: window.LAMPI, pensieri: window.PENSIERI, fps: window.app.palco.scala }; });
  expect(r.stato).toBe('nido'); expect(r.piccoli).toBeGreaterThanOrEqual(1); expect(r.vermi).toBeGreaterThan(50); expect(r.scelte).toBeGreaterThan(0); expect(r.sfamati[id]).toBe(r.piccoli); expect(r.record[id]!.vermi).toBe(r.vermi);
  // mai più di tre lampi forti in un secondo
  const troppi = r.lampi.filter((t, i) => i >= 3 && t - r.lampi[i - 3] < 1); expect(troppi).toEqual([]);
  expect(new Set(r.pensieri).size).toBeGreaterThan(1); expect([...male]).toEqual([]); expect(await scritteMale(g, '.fine')).toEqual([]);
  console.log(`${info.project.name}, ${id}: a casa con ${r.vermi} vermi, ${r.piccoli} piccoli su 3 sfamati, ${r.colpi} colpi, ${r.lampi.length} lampi, ${r.pensieri.length} pensieri`);
  pulito(e);
});

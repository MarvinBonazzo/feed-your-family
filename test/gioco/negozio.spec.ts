import { expect, test } from './aiuto';
const letti = (): { saldo: number; comprati: string[]; addosso: { io: Record<string, Record<string, string>>; amata: Record<string, Record<string, string>> }; completi: unknown[] } => JSON.parse(localStorage.getItem('wanna-kiss')!);
test('armadio: provare, comprare, togliere, completi, e tutto resta dopo il ricaricamento @tutti', async ({ apri }) => {
  const p = await apri({ dati: { saldo: 20_000 }, altro: 'q=bassa' });
  await p.getByRole('button', { name: 'Armadio' }).click(); await p.getByRole('tab', { name: 'Gadget' }).click();
  // costa troppo: si prova addosso, ma non si compra
  await p.getByRole('button', { name: /Ali di cartone/ }).click(); await expect(p.getByRole('button', { name: /^Compra/ })).toBeDisabled(); await expect(p.getByText('Mancano 110.000')).toBeVisible();
  await p.getByRole('button', { name: /Occhiali da sole/ }).click(); expect((await p.evaluate(letti)).comprati ?? []).toEqual([]);
  await p.getByRole('button', { name: /^Compra/ }).click();
  let d = await p.evaluate(letti); expect(d.saldo).toBe(8000); expect(d.comprati).toEqual(['g_sole']); expect(d.addosso.io.m.viso).toBe('g_sole');
  await expect(p.locator('.armadio .soldi').last()).toContainText('8.000');
  // un completo, poi si toglie tutto, poi lo si rimette
  await p.getByRole('tab', { name: 'Completi' }).click(); await p.getByRole('button', { name: 'Salva questo completo' }).click();
  await p.getByRole('tab', { name: 'Gadget' }).click(); await p.getByRole('button', { name: /Occhiali da sole/ }).click(); expect((await p.evaluate(letti)).addosso.io.m.viso).toBeUndefined();
  await p.getByRole('tab', { name: 'Completi' }).click(); await p.getByRole('button', { name: 'Indossa' }).click(); expect((await p.evaluate(letti)).addosso.io.m.viso).toBe('g_sole');
  await p.reload(); await p.waitForFunction(() => window.app && window.app.stato !== 'carico');
  d = await p.evaluate(letti); expect(d.saldo).toBe(8000); expect(d.comprati).toEqual(['g_sole']); expect(d.completi).toHaveLength(1); expect(d.addosso.io.m.viso).toBe('g_sole');
});
test('cataloghi separati per lui e per lei, con gli stessi gadget', async ({ apri }) => {
  const p = await apri({ altro: 'q=bassa' }); await p.getByRole('button', { name: 'Armadio' }).click();
  const nomi = async (): Promise<string[]> => { const v: string[] = []; for (const t of await p.getByRole('tab').all()) { const n = await t.innerText(); if (/Gadget|Completi/.test(n)) continue; await t.click(); v.push(...(await p.locator('.capi .capo > span:not(.pr)').allInnerTexts())); } return v; };
  const lui = await nomi(); await p.getByRole('button', { name: 'Chi amo' }).click(); const lei = await nomi();
  expect(lui.length).toBeGreaterThanOrEqual(40); expect(lei.length).toBeGreaterThanOrEqual(40); expect(lui.filter((n) => lei.includes(n)).length).toBeLessThanOrEqual(2);
  await p.getByRole('tab', { name: 'Gadget' }).click(); expect(await p.locator('.capi .capo').count()).toBeGreaterThanOrEqual(15);
});

import { expect, stato, test } from './aiuto';
test('cinque colpi e si perde; i vestiti comprati restano; si riprova subito', async ({ apri }) => {
  const p = await apri({ dati: { comprati: ['m_c_paglia', 'g_sole'], addosso: { io: { m: { viso: 'g_sole' }, f: {} }, amata: { m: {}, f: {} } } }, altro: 'q=bassa' });
  await p.evaluate(() => { window.app.passoProve = 3; void window.app.gioca('fattoria'); }); await stato(p, 'corsa', 60_000);
  await expect(p.locator('#hud')).toBeVisible();
  await stato(p, 'fine');
  expect(await p.evaluate(() => { const c = window.app.partita!.corsa; return [c.stato, c.capi, c.colpi >= 5]; })).toEqual(['nudo', 0, true]);
  await expect(p.getByRole('heading', { name: 'Senza più niente addosso' })).toBeVisible();
  const d = await p.evaluate(() => JSON.parse(localStorage.getItem('wanna-kiss')!)); expect(d.comprati).toEqual(['m_c_paglia', 'g_sole']); expect(d.addosso.io.m.viso).toBe('g_sole'); expect(d.saldo).toBeGreaterThan(0);
  const t = Date.now(); await p.getByRole('button', { name: 'Riprova' }).click(); await stato(p, 'corsa', 15_000); expect(Date.now() - t).toBeLessThan(2500);
  expect(await p.evaluate(() => window.app.partita!.corsa.capi)).toBe(5);
});
test('un vestito perso si può raccogliere e torna addosso', async ({ apri }) => {
  const p = await apri({ altro: 'q=bassa' });
  const presi = await p.evaluate(async () => {
    window.app.passoProve = 3; await window.giocaDaSolo(22); let n = 0;
    for (let giro = 0; giro < 6 && !n; giro++) {
      void window.app.gioca('fattoria'); await new Promise<void>((ok) => { const g = (): void => { if (window.app.stato === 'corsa') ok(); else setTimeout(g, 50); }; g(); });
      const q = window.app.partita!, a = q.avanza.bind(q); q.avanza = (dt: number) => { const prima = q.corsa.capi; a(dt); for (const e of q.eventi) if (e.t === 'ripreso' && q.corsa.capi > prima - 1) n++; };
      await new Promise<void>((ok) => { const g = (): void => { if (window.app.stato === 'fine' || n) ok(); else setTimeout(g, 50); }; g(); });
    }
    window.fermati = true; return n;
  });
  expect(presi).toBeGreaterThan(0);
});
declare global { interface Window { fermati?: boolean } }

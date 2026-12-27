import { APERTI, expect, fino, test } from './aiuto';
for (const l of APERTI) test(`${l}: di corsa fino al bacio @tutti`, async ({ apri }, info) => {
  const p = await apri({ altro: info.project.name === 'pc' ? 'q=alta' : 'q=bassa' }), r = await fino(p, l, info.project.name === 'pc' ? 'tasti' : 'dito', 1);
  await expect(p.getByRole('heading', { name: 'Bacio' })).toBeVisible();
  console.log(`${info.project.name} ${l}: bacio al tentativo ${r.tentativi}, ${r.mosse} mosse, dito alzato ${r.alzate} volte, ${r.punti} punti`);
});
for (const [io, amata] of [['m', 'f'], ['f', 'm'], ['m', 'm'], ['f', 'f']]) test(`si baciano: ${io} e ${amata}`, async ({ apri }) => {
  const p = await apri({ dati: { io, amata }, altro: 'q=media' });
  await fino(p, 'matrimonio', 'tasti', 2);
  await expect(p.getByRole('heading', { name: 'Bacio' })).toBeVisible();
});

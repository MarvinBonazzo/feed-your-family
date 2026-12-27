/** Fa le immagini del README dal gioco vero, in `docs/`. Uso: node strumenti/immagini.mjs [trasformazione] [mondi] [nido] [telefono] */
import { chromium } from '@playwright/test'; import sharp from 'sharp'; import { createServer } from 'vite'; import { mkdirSync } from 'node:fs';
const cosa = process.argv.slice(2), vuole = (n) => !cosa.length || cosa.includes(n); mkdirSync('docs', { recursive: true });
const v = await createServer({ server: { port: 5232, strictPort: false, watch: null, hmr: false }, logLevel: 'error' }); await v.listen(); const U = `http://localhost:${v.config.server.port}`;
const b = await chromium.launch({ channel: 'chromium', headless: true, args: ['--enable-gpu', '--ignore-gpu-blocklist', '--use-angle=d3d11', '--enable-unsafe-webgpu'] });
const MONDI = ['terra', 'mare', 'vulcano', 'ghiaccio', 'cielo', 'spazio'];
const apri = async (corsa, tel = false) => {
  const g = await (await b.newContext({ viewport: tel ? { width: 390, height: 844 } : { width: 1280, height: 720 }, deviceScaleFactor: tel ? 2 : 1, hasTouch: tel, isMobile: tel, locale: 'it-IT' })).newPage();
  await g.goto(`${U}/?prova&q=alta`); await g.waitForFunction(() => window.app?.stato === 'menu', null, { timeout: 90000 });
  await g.evaluate(() => { dati.lezione = true; dati.voli = 9; dati.saldo = 48200; for (const l of ['terra', 'mare', 'vulcano', 'ghiaccio', 'cielo', 'spazio']) dati.sfamati[l] = 3; app.pilotaProve = true; });
  if (corsa) await vola(g, corsa); return g;
};
const vola = async (g, corsa) => { await g.waitForFunction(() => !app.occupato); await g.evaluate((c) => app.gioca(c), corsa); await g.waitForFunction(() => app.stato === 'volo', null, { timeout: 90000 }); };
const foto = (g, clip) => g.screenshot({ type: 'png', clip });
const foglio = async (nome, ff, col, w, h, orlo = 8) => sharp({ create: { width: col * w + (col + 1) * orlo, height: Math.ceil(ff.length / col) * (h + orlo) + orlo, channels: 3, background: '#ffffff' } }).composite(await Promise.all(ff.map(async (f, i) => ({ input: await sharp(f).resize(w, h).toBuffer(), left: orlo + (i % col) * (w + orlo), top: orlo + Math.floor(i / col) * (h + orlo) })))).webp({ quality: 84 }).toFile(`docs/${nome}.webp`).then((x) => console.log(nome, Math.round(x.size / 1024), 'KB'));
/** aspetta che il primo ostacolo di quel tipo stia a tot secondi */
const mira = (g, tipo, manca) => g.waitForFunction(([t, k]) => { const c = app.partita.volo, o = c.p.ostacoli.find((x) => x.tipo === t && x.m > c.s - 3); app.passoProve = o && o.m - c.s < c.v * (k + 1.2) ? 0.35 : 3; return o && o.m - c.s <= c.v * k; }, [tipo, manca], { timeout: 200000, polling: 'raf' });
/** le strade cambiano a ogni volo: si riparte finché non ce n'è una con quello che serve, abbastanza avanti da arrivarci */
const conDentro = async (g, corsa, tipo) => { for (let i = 0; i < 25; i++) { if (await g.evaluate((t) => { const c = app.partita.volo; return c.p.ostacoli.some((x) => x.tipo === t && x.m > c.s + 80); }, tipo)) return; await g.evaluate(() => app.alMenu()); await g.waitForFunction(() => app.stato === 'menu'); await vola(g, corsa); } throw new Error(`mai visto: ${tipo}`); };
/** più pagine insieme, ma non troppe: la scheda video è una sola */
const insieme = async (cose, fai, quante = 3) => { const r = [], c = [...cose.entries()]; await Promise.all(Array.from({ length: quante }, async () => { for (let q; (q = c.shift()); ) r[q[0]] = await fai(q[1]); })); return r.flat(); };
if (vuole('trasformazione')) {
  const righe = await insieme([['terra', 'albero'], ['ghiaccio', 'tricheco'], ['vulcano', 'fontana']], async ([c, t]) => { const g = await apri(c), o = []; await conDentro(g, c, t); for (const k of [2, 1.35, 0.3]) { await mira(g, t, k); o.push(await foto(g, { x: 240, y: 205, width: 800, height: 450 })); } await g.context().close(); return o; });
  await foglio('trasformazione', righe, 3, 400, 225);
}
if (vuole('mondi')) { const ff = await insieme(MONDI, async (c) => { const g = await apri(c); await g.evaluate(() => { app.passoProve = 4; }); await g.waitForFunction(() => app.partita.volo.p.finale - app.partita.volo.s < 190, null, { timeout: 200000 }); await g.evaluate(() => { app.passoProve = 1; }); await g.waitForTimeout(3500); await g.waitForFunction(() => app.partita.volo.stato === 'vola'); const f = await foto(g); await g.context().close(); return [f]; }); await foglio('mondi', ff, 3, 480, 270); }
const alNido = async (g) => { await g.evaluate(() => { app.passoProve = 5; }); await g.waitForFunction(() => app.partita.volo.p.finale - app.partita.volo.s < 60, null, { timeout: 200000 }); await g.evaluate(() => { app.passoProve = 1; }); await g.waitForFunction(() => app.partita.volo.stato === 'nido', null, { timeout: 60000 }); };
if (vuole('nido')) { const ff = await insieme(['mare', 'vulcano'], async (c) => { const g = await apri(c); await alNido(g); await g.waitForTimeout(2300); const f = await foto(g); await g.context().close(); return [f]; }); await foglio('nido', ff, 2, 640, 360); }
if (vuole('telefono')) {
  const ff = [], g = await apri('', true); await g.waitForTimeout(2500); ff.push(await foto(g)); await vola(g, 'spazio'); await g.waitForTimeout(16000); await g.waitForFunction(() => app.partita.volo.stato === 'vola'); ff.push(await foto(g));
  await g.waitForFunction(() => app.partita.volo.stato === 'scelta', null, { timeout: 90000 }); await g.waitForTimeout(500); ff.push(await foto(g)); await g.evaluate(() => app.alMenu('negozio')); await g.waitForSelector('.capo'); await g.waitForTimeout(2500); ff.push(await foto(g)); await foglio('telefono', ff, 4, 300, 649);
}
await b.close(); await v.close();

// Le immagini vere del gioco per l'icona, l'anteprima dei link e il README. Uso: node strumenti/immagini/scatta.mjs icona | <livello>:<metri>:<nome> … | bacio:<livello>:<secondi>:<nome> … | telefono:<nome> | anteprima:<nome della foto>
//   aggiungendo ! in fondo al nome si tolgono punteggio e scritte
import { chromium } from '@playwright/test'; import { createServer } from 'vite'; import sharp from 'sharp'; import { mkdir } from 'node:fs/promises';
const cosa = process.argv[2] ?? 'icona', srv = await createServer({ root: '.', server: { port: 5400 + Math.floor(Math.random() * 200), watch: null, hmr: false }, logLevel: 'error', optimizeDeps: { noDiscovery: true, include: ['three/webgpu', 'three/tsl'] } }); await srv.listen();
const b = await chromium.launch({ channel: 'chromium', args: ['--enable-gpu', '--use-angle=d3d11', '--enable-unsafe-webgpu'] });
const base = { v: 1, lingua: 'it', io: 'm', amata: 'f', scelto: true, lezione: true, partite: 3, saldo: 48250, baciati: ['matrimonio', 'ufficio', 'supermercato', 'condominio', 'fattoria'], comprati: [], volumi: { musica: 0, voci: 0, effetti: 0 } };
async function apri(w, h, dati = {}, dpr = 1) {
  const c = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: dpr, locale: 'it-IT' }), p = await c.newPage();
  await p.addInitScript((d) => localStorage.setItem('wanna-kiss', d), JSON.stringify({ ...base, ...dati })); await p.addInitScript({ path: 'test/gioco/giocatore.js' });
  await p.goto(`http://localhost:${srv.config.server.port}/?prova&q=alta`); await p.waitForFunction(() => window.app?.stato && window.app.stato !== 'carico', null, { timeout: 60000 }); return p;
}
const corri = async (p, id, m) => { await p.evaluate((x) => { void window.app.gioca(x); }, id); await p.waitForFunction(() => window.app.stato === 'corsa', null, { timeout: 60000 }); await p.evaluate(async () => { const { cerca } = await import('/src/gioco/cerca.ts'), q = window.app.partita; q.programma = cerca(q.corsa, q.corsa.p.lungo); }); if (m) await p.waitForFunction((x) => window.app.partita.s >= x, m, { timeout: 90000, polling: 'raf' }); };
await mkdir('docs', { recursive: true });
if (cosa === 'icona') {
  // le due teste che si baciano, su un foglio giallo
  const p = await apri(1024, 1024); await corri(p, 'matrimonio'); await p.evaluate(() => { window.app.passoProve = 6; });
  await p.waitForFunction(() => window.app.stato === 'scena', null, { timeout: 60000 }); await p.evaluate(() => { window.app.passoProve = 1; });
  await p.waitForFunction(() => window.app.vista.regia.t > 4.6, null, { polling: 'raf' });
  await p.addStyleTag({ content: '#hud, #schermi { display: none !important }' });
  await p.evaluate(async () => {
    const a = window.app, v = a.vista, r = v.regia; a.stato = 'pausa'; const [e, g] = [r.E.giunto('testa'), r.A.giunto('testa')], cam = a.palco.camera, x = (e[0] + g[0]) / 2, y = (e[1] + g[1]) / 2, z = (e[2] + g[2]) / 2;
    cam.clearViewOffset(); cam.fov = 26; cam.aspect = 1; cam.position.set(x, y, z + 2.5); cam.lookAt(x, y - 0.1, z); cam.updateProjectionMatrix();
    for (const o of v.radice.children) if (![v.eroe.mesh, v.amata.mesh].some((m) => { let q = m; while (q) { if (q === o) return true; q = q.parent; } return false; })) o.visible = false;
    a.palco.disegna();
  });
  await p.waitForTimeout(150); await p.evaluate(() => window.app.palco.disegna()); await p.screenshot({ path: 'prove/icona_grande.png' });
} else if (cosa.startsWith('anteprima:')) {
  // la foto di un bacio, ritagliata, col logo dove il foglio è bianco: 1200x630 come vogliono le chat
  const p = await apri(800, 600), url = await p.evaluate(async () => { const { logo } = await import('/src/ui/logo.ts'), c = document.createElement('canvas'); logo(c, 1120); return c.toDataURL('image/png'); });
  const l = await sharp(Buffer.from(url.split(',')[1], 'base64')).resize(530).toBuffer();
  await sharp(`prove/${cosa.slice(10)}.png`).extract({ left: 0, top: 0, width: 1920, height: 1008 }).resize(1200, 630).composite([{ input: l, left: 640, top: 6 }]).jpeg({ quality: 86, mozjpeg: true }).toFile('public/anteprima.jpg');
} else if (cosa.startsWith('telefono:')) {
  const c = await b.newContext({ viewport: { width: 393, height: 786 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true, locale: 'it-IT' }), p = await c.newPage(), f = cosa.slice(9);
  await p.addInitScript((d) => localStorage.setItem('wanna-kiss', d), JSON.stringify(base)); await p.addInitScript({ path: 'test/gioco/giocatore.js' });
  await p.goto(`http://localhost:${srv.config.server.port}/?prova&q=alta`); await p.waitForFunction(() => window.app?.stato && window.app.stato !== 'carico', null, { timeout: 60000 }); await p.waitForTimeout(1500); await p.screenshot({ path: `prove/${f}_menu.png` });
  await corri(p, 'supermercato', 210); await p.screenshot({ path: `prove/${f}_corsa.png` });
  await p.evaluate(() => window.app.alMenu('armadio')); await p.waitForTimeout(4000); await p.screenshot({ path: `prove/${f}_armadio.png` });
} else for (const c of process.argv.slice(2)) {
  const bacio = c.startsWith('bacio:'), [id, m, nome] = c.replace('bacio:', '').split(':'), f = nome.replace('!', ''), nudo = nome.endsWith('!');
  const p = await apri(1280, 720, {}, 1.5); await corri(p, id, 0); await p.evaluate((k) => { window.app.passoProve = k; }, bacio ? 6 : 4);
  if (bacio) { await p.waitForFunction(() => window.app.stato === 'scena', null, { timeout: 90000 }); await p.evaluate(() => { window.app.passoProve = 1; }); await p.waitForFunction((x) => window.app.vista.regia.t >= x, +m, { polling: 'raf' }); }
  else { await p.waitForFunction((x) => window.app.partita.s >= x - 25, +m, { polling: 'raf' }); await p.evaluate(() => { window.app.passoProve = 1; }); await p.waitForFunction((x) => window.app.partita.s >= x, +m, { polling: 'raf' }); }
  if (nudo) await p.addStyleTag({ content: '#hud, #schermi { display: none !important }' });
  await p.screenshot({ path: `prove/${f}.png` }); await p.context().close();
}
await b.close(); await srv.close(); process.exit(0);

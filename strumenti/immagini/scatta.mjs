// Le immagini vere del gioco per l'icona, l'anteprima dei link e il README. Uso: node strumenti/immagini/scatta.mjs icona | <livello>:<metri>:<nome> …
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
} else { // corse: scatta.mjs matrimonio:250:nome ufficio:300:nome …
  for (const c of process.argv.slice(2)) { const [id, m, f] = c.split(':'), p = await apri(1280, 720, {}, 1.5); await corri(p, id, 0); await p.evaluate(() => { window.app.passoProve = 4; }); await p.waitForFunction((x) => window.app.partita.s >= x - 25, +m, { polling: 'raf' }); await p.evaluate(() => { window.app.passoProve = 1; }); await p.waitForFunction((x) => window.app.partita.s >= x, +m, { polling: 'raf' }); await p.screenshot({ path: `prove/${f}.png` }); await p.context().close(); }
}
await b.close(); await srv.close(); process.exit(0);

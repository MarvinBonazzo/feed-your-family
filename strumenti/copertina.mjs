/** Fa l'icona e l'immagine di anteprima dal gioco vero. Uso: node strumenti/copertina.mjs [icona] [anteprima]   (serve il gioco compilato: npm run build) */
import { chromium } from '@playwright/test'; import sharp from 'sharp'; import { createServer } from 'vite'; import { mkdirSync } from 'node:fs';
const cosa = process.argv.slice(2), vuole = (n) => !cosa.length || cosa.includes(n);
// un server di sviluppo tutto suo, che non guarda le modifiche ai file
const v = await createServer({ server: { port: 5231, strictPort: false, watch: null, hmr: false }, logLevel: 'error' }); await v.listen(); const U = `http://localhost:${v.config.server.port}`;
const b = await chromium.launch({ channel: 'chromium', headless: true, args: ['--enable-gpu', '--ignore-gpu-blocklist', '--use-angle=d3d11', '--enable-unsafe-webgpu'] });
/** l'uccello, un verme nel becco e i tre becchi della famiglia: si deve capire anche grande come un'unghia */
if (vuole('icona')) {
  const g = await b.newPage(); await g.goto(`${U}/crediti.html`);
  const dati = await g.evaluate(async () => {
    const { Penna } = await import('/src/vista/penna.ts'), c = document.createElement('canvas'); c.width = c.height = 1024; const t = c.getContext('2d'), N = '#17151a', p = new Penna(t, 7, 60, N, 3);
    t.fillStyle = '#ffd84d'; t.fillRect(0, 0, 1024, 1024);
    // passate di evidenziatore, larghe e storte
    t.globalAlpha = 0.5; for (let i = 0; i < 9; i++) p.linea([[-60, 70 + i * 118], [1084, 20 + i * 118]], { w: 96, c: i % 2 ? '#ffe27a' : '#fbcf35', trema: 9 }); t.globalAlpha = 1;
    const V = (x, y, q) => [[-92, -8], [-62, -44], [-26, -30], [0, 14], [26, -30], [62, -44], [92, -8]].map(([a, d]) => [x + a * q, y + d * q]);
    p.morbida(V(512, 372, 3.7), { w: 150, c: '#ffffff', trema: 0 }); p.morbida(V(512, 372, 3.7), { w: 88, c: N, trema: 2 });
    const verme = [[512, 440], [472, 500], [546, 548], [486, 604], [528, 652]]; p.morbida(verme, { w: 84, c: '#ffffff', trema: 0 }); p.morbida(verme, { w: 62, c: N, trema: 0 }); p.morbida(verme, { w: 38, c: '#ff8fa8', trema: 0 });
    [[270, 842, '#e2334a'], [512, 880, '#3f63c4'], [754, 842, '#2f9a5f']].forEach(([x, y, col], i) => { p.morbida(V(x, y, 1.2), { w: 74, c: '#ffffff', trema: 0 }); p.morbida(V(x, y, 1.2), { w: 46, c: col, trema: 0 }); p.forma([[x - 40, y - 74], [x + 40, y - 74], [x, y + 18 + i * 3]], '#ff9d2e', { piatto: true, w: 16 }); });
    return c.toDataURL('image/png');
  });
  await sharp(Buffer.from(dati.split(',')[1], 'base64')).resize(512, 512).png({ palette: true, quality: 90, effort: 10 }).toFile('public/icona.png'); await g.close();
}
/** un momento vero di volo, senza niente davanti, e il titolo scritto sopra */
if (vuole('anteprima')) {
  mkdirSync('prove', { recursive: true });
  const [corsa, seme, quando] = (process.env.SCENA ?? 'vulcano:5000:46').split(':'), g = await b.newPage({ viewport: { width: 1200, height: 630 } }); await g.goto(`${U}/?prova&q=alta`); await g.waitForFunction(() => window.app?.stato === 'menu', null, { timeout: 90000 });
  await g.evaluate(([c]) => { dati.lezione = true; dati.voli = 9; for (const l of ['terra', 'mare', 'vulcano', 'ghiaccio', 'cielo', 'spazio']) dati.sfamati[l] = 3; app.pilotaProve = true; app.gioca(c); }, [corsa, seme]);
  await g.waitForFunction((t) => app.stato === 'volo' && app.partita.volo.t > t, +quando, { timeout: 200000 });
  const sotto = await g.evaluate(async () => { document.getElementById('hud').style.visibility = 'hidden'; await new Promise((ok) => requestAnimationFrame(() => requestAnimationFrame(ok))); return 1; }) && await g.screenshot({ type: 'png' });
  const titolo = await g.evaluate(async () => { const { logo } = await import('/src/ui/logo.ts'), c = document.createElement('canvas'); logo(c, 1000); return c.toDataURL('image/png'); });
  const sopra = await sharp(Buffer.from(titolo.split(',')[1], 'base64')).resize(520).toBuffer();
  await sharp(sotto).composite([{ input: sopra, left: 26, top: 18 }]).jpeg({ quality: 86, mozjpeg: true }).toFile('public/anteprima.jpg'); await g.close();
}
await b.close(); await v.close();

/**
 * Serve il gioco già compilato (cartella dist), come farebbe GitHub Pages.
 *   node strumenti/servi.mjs [--porta 4173] [--sotto /wanna-kiss/] [--apri] [--telefono]
 * --telefono lo rende visibile sulla rete di casa e mostra indirizzo e codice QR.
 */
import { createServer } from 'node:http';
import { createReadStream, existsSync, statSync } from 'node:fs';
import { extname, join, normalize, resolve, sep } from 'node:path';
import { networkInterfaces } from 'node:os';
import { spawn } from 'node:child_process';
const TIPI = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.mp3': 'audio/mpeg', '.glb': 'model/gltf-binary', '.woff2': 'font/woff2', '.wasm': 'application/wasm' };
/** apre un sito fermo; risponde con la porta trovata libera */
export function servi({ cartella = 'dist', porta = 4173, sotto = '/', rete = false } = {}) {
  const R = resolve(cartella);
  const s = createServer((q, r) => {
    let u; try { u = decodeURIComponent(new URL(q.url, 'http://x').pathname); } catch { r.writeHead(400).end(); return; }
    if (sotto !== '/' && u === sotto.slice(0, -1)) { r.writeHead(301, { Location: sotto }).end(); return; }
    if (!u.startsWith(sotto)) { r.writeHead(404).end('404'); return; }
    let f = normalize(join(R, u.slice(sotto.length)));
    if (f !== R && !f.startsWith(R + sep)) { r.writeHead(403).end(); return; }
    if (existsSync(f) && statSync(f).isDirectory()) f = join(f, 'index.html');
    if (!existsSync(f)) { r.writeHead(404, { 'Content-Type': 'text/plain' }).end('404'); return; }
    const n = statSync(f).size;
    r.writeHead(200, { 'Content-Type': TIPI[extname(f).toLowerCase()] ?? 'application/octet-stream', 'Content-Length': n, 'Cache-Control': 'no-cache' });
    if (q.method === 'HEAD') r.end(); else createReadStream(f).pipe(r);
  });
  return new Promise((ok, ko) => {
    let n = porta;
    s.on('error', (e) => { if (e.code === 'EADDRINUSE' && n < porta + 30) s.listen(++n, rete ? '0.0.0.0' : '127.0.0.1'); else ko(e); });
    s.on('listening', () => ok({ porta: n, chiudi: () => new Promise((x) => { s.closeAllConnections(); s.close(x); }) }));
    s.listen(n, rete ? '0.0.0.0' : '127.0.0.1');
  });
}
/** gli indirizzi di questo PC sulla rete di casa, quelli veri per primi */
export const indirizzi = () => Object.entries(networkInterfaces()).flatMap(([n, v]) => (v ?? []).filter((x) => x.family === 'IPv4' && !x.internal && !x.address.startsWith('169.254.')).map((x) => ({ n, a: x.address, virtuale: /virtual|vethernet|wsl|docker|vmware|vpn|tailscale|hamachi/i.test(n) }))).sort((a, b) => Number(a.virtuale) - Number(b.virtuale)).map((x) => x.a);
if (process.argv[1]?.replaceAll('\\', '/').endsWith('strumenti/servi.mjs')) {
  const v = (n, d) => { const i = process.argv.indexOf(`--${n}`); return i < 0 ? d : process.argv[i + 1]; }, tel = process.argv.includes('--telefono');
  if (!existsSync('dist/index.html')) { console.error('Manca la cartella dist: prima serve "npm run build".'); process.exit(1); }
  const { porta } = await servi({ porta: +v('porta', 4173), sotto: v('sotto', '/'), rete: tel });
  const qui = `http://localhost:${porta}${v('sotto', '/')}`;
  if (tel) {
    const ii = indirizzi();
    if (!ii.length) console.log('\n  Questo PC non risulta collegato a una rete. Collegalo al Wi-Fi e riapri questa finestra.\n');
    else {
      const { default: qr } = await import('qrcode-generator'), u = `http://${ii[0]}:${porta}/`, c = qr(0, 'M');
      c.addData(u); c.make();
      const n = c.getModuleCount(), nero = (y, x) => y >= 0 && x >= 0 && y < n && x < n && c.isDark(y, x);
      let s = '';
      for (let y = -2; y < n + 2; y += 2) { s += '   '; for (let x = -2; x < n + 2; x++) { const a = nero(y, x), b = nero(y + 1, x); s += a && b ? ' ' : a ? '▄' : b ? '▀' : '█'; } s += '\n'; }
      console.log(`\n  Inquadra questo codice con la fotocamera del telefono:\n\n${s}\n  oppure scrivi nel browser del telefono:  ${u}\n`);
      if (ii.length > 1) console.log(`  Se non si apre, prova anche: ${ii.slice(1).map((a) => `http://${a}:${porta}/`).join('  ')}\n`);
      console.log('  Telefono e PC devono stare sulla stessa rete Wi-Fi.\n  Se Windows chiede se far passare Node.js, scegli "Consenti" per le reti private.');
    }
  } else console.log(`\n  Wanna Kiss è acceso: ${qui}`);
  console.log('\n  Per spegnere il gioco chiudi questa finestra.\n');
  if (process.argv.includes('--apri')) spawn('cmd', ['/c', 'start', '', qui], { detached: true, stdio: 'ignore' }).unref();
}

/**
 * Serve il gioco già compilato (cartella dist), come farebbe GitHub Pages, e fa anche da classifica locale su /api: è lo stesso codice del server vero
 * (`server/voli.ts`) con un database in un file di questo PC.
 *   node strumenti/servi.mjs [--porta 4173] [--sotto /feed-your-family/] [--apri] [--telefono] [--solo-sito]
 * --telefono lo rende visibile sulla rete di casa e mostra indirizzo e codice QR.
 */
import { createServer } from 'node:http';
import { createReadStream, existsSync, statSync } from 'node:fs';
import { extname, join, normalize, resolve, sep } from 'node:path';
import { networkInterfaces } from 'node:os';
import { spawn } from 'node:child_process';
const TIPI = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.mp3': 'audio/mpeg', '.glb': 'model/gltf-binary', '.woff2': 'font/woff2', '.wasm': 'application/wasm' };

/** un database SQLite con le stesse maniere di D1, quel tanto che basta al server */
export async function baseLocale(file = ':memory:') {
  const { DatabaseSync } = await import('node:sqlite'), db = new DatabaseSync(file), pronte = new Map();
  const prepara = (sql) => { let p = pronte.get(sql); if (!p) pronte.set(sql, (p = db.prepare(sql))); return p; };
  const domanda = (sql, v = []) => ({ bind: (...x) => domanda(sql, x), all: async () => ({ results: prepara(sql).all(...v).map((r) => ({ ...r })) }), run: async () => prepara(sql).run(...v) });
  return { prepare: (sql) => domanda(sql), batch: async (qq) => { for (const q of qq) await q.run(); }, chiudi: () => db.close() };
}
/** il codice del server, tradotto al volo */
export async function codiceServer() {
  const { build } = await import('vite');
  const r = await build({ configFile: false, root: '.', publicDir: false, logLevel: 'error', build: { write: false, target: 'es2022', minify: false, lib: { entry: 'server/voli.ts', formats: ['es'], fileName: 'v' } } });
  return import(`data:text/javascript;base64,${Buffer.from((Array.isArray(r) ? r[0] : r).output[0].code).toString('base64')}`);
}
/** la classifica locale: riceve le richieste di node e le passa al server come se arrivassero da Internet */
export async function classificaLocale(file) {
  const [db, { rispondi }] = await Promise.all([baseLocale(file), codiceServer()]);
  const fai = async (q, r) => {
    const pezzi = []; let peso = 0;
    for await (const p of q) { peso += p.length; if (peso > 1e6) { r.writeHead(413).end(); return; } pezzi.push(p); }
    const x = await rispondi(new Request(`http://qui${q.url}`, { method: q.method, headers: { 'content-type': 'application/json' }, ...(pezzi.length ? { body: Buffer.concat(pezzi) } : {}) }), db);
    r.writeHead(x.status, Object.fromEntries(x.headers)).end(Buffer.from(await x.arrayBuffer()));
  };
  return { fai, chiudi: () => db.chiudi() };
}
/** apre un sito fermo; risponde con la porta trovata libera */
export function servi({ cartella = 'dist', porta = 4173, sotto = '/', rete = false, classifica = null } = {}) {
  const R = resolve(cartella);
  const s = createServer((q, r) => {
    if (classifica && /^\/api\//.test(q.url)) { classifica.fai(q, r).catch(() => { if (!r.headersSent) r.writeHead(500); r.end(); }); return; }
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
  const { porta } = await servi({ porta: +v('porta', 4173), sotto: v('sotto', '/'), rete: tel, classifica: process.argv.includes('--solo-sito') ? null : await classificaLocale('classifica-locale.sqlite') });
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
  } else console.log(`\n  Feed your Family è acceso: ${qui}`);
  console.log('  La classifica che vedi qui sta solo su questo PC: quella di tutti non si tocca.\n\n  Per spegnere il gioco chiudi questa finestra.\n');
  if (process.argv.includes('--apri')) spawn('cmd', ['/c', 'start', '', qui], { detached: true, stdio: 'ignore' }).unref();
}

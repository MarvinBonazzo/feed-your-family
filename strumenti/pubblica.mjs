/**
 * PUBBLICA.bat: mette il gioco online su GitHub Pages e la classifica su Cloudflare, oppure aggiorna quello che c'è già. Prima controlla, poi mostra cosa
 * diventa pubblico, poi chiede. Non cancella mai niente: né file online, né punteggi.
 *
 * Nelle prove (`test/unita/pubblica.test.ts`) gh e wrangler sono finti e il sito sta su questo PC: lo dicono GH, WRANGLER, SITO e SENZA_CONTROLLI.
 */
import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createInterface } from 'node:readline';
import { controlla } from './segreti.mjs';

const NOME = 'feed-your-family', PRIMA = 'wanna-kiss', DESCRIZIONE = 'Feed your Family: a marker-pen bird, three hungry beaks, very real disasters. Endless runner da browser.';
const node = process.execPath, DOVE = 'src/classifica/indirizzo.ts', CONF = 'server/wrangler.jsonc', E = process.env;
/** un programma e i suoi argomenti: quelli finti delle prove sono script di node */
const con = (finto, vero) => (finto ? [node, finto] : vero), GH = con(E.GH, ['gh']), WR = con(E.WRANGLER, [node, 'node_modules/wrangler/bin/wrangler.js']);
const leggi = (c, ...a) => { const [p, ...r] = Array.isArray(c) ? c : [c]; return execFileSync(p, [...r, ...a], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], maxBuffer: 1 << 28, env: { ...E, WRANGLER_SEND_METRICS: 'false', NO_COLOR: '1' } }).trim(); };
const prova = (c, ...a) => { try { return leggi(c, ...a); } catch { return null; } };
const mostra = (c, a, env = {}) => { const [p, ...r] = Array.isArray(c) ? c : [c]; return spawnSync(p, [...r, ...a], { stdio: 'inherit', env: { ...E, WRANGLER_SEND_METRICS: 'false', ...env } }).status === 0; };
const dorme = (s) => new Promise((ok) => setTimeout(ok, E.SENZA_CONTROLLI ? s * 5 : s * 1000));
const basta = (s) => { console.error(`\n  ${s}\n`); process.exit(1); };
const righe = createInterface({ input: process.stdin })[Symbol.asyncIterator]();
/** solo un sì scritto vale come sì */
const chiedi = async (s) => { process.stdout.write(`\n  ${s}\n  Scrivi S per sì, qualsiasi altra cosa per no: `); const x = await righe.next(); return /^(s|si|sì)$/i.test(String(x.value ?? '').trim()); };
const cambia = (f, r, con) => { const s = readFileSync(f, 'utf8'); if (!r.test(s)) basta(`Il file ${f} non è come me lo aspetto: mi fermo.`); const n = s.replace(r, con); if (n !== s) writeFileSync(f, n); return n !== s; };
const salvato = (m) => { if (leggi('git', 'status', '--porcelain')) { leggi('git', 'add', '-A'); leggi('git', 'commit', '-m', m); return true; } return false; };

console.log('\n  FEED YOUR FAMILY: pubblicazione\n');
// ---------------------------------------------------------------- gli accessi
if (!prova('git', '--version')) basta('Serve Git: scaricalo da https://git-scm.com e riapri questo file.');
if (!prova(GH, '--version')) basta('Serve GitHub CLI: scaricalo da https://cli.github.com e riapri questo file.');
const entra = ['auth', 'login', '--hostname', 'github.com', '--git-protocol', 'https', '--web', '--scopes', 'repo,workflow'];
let chi = prova(GH, 'api', 'user', '--jq', '.login');
if (!chi) {
  console.log(prova(GH, 'auth', 'token') ? '  L’accesso a GitHub è scaduto: si apre il browser per rifarlo.\n' : '  Non sei collegato a GitHub: si apre il browser per entrare. La password la scrivi solo lì.\n');
  mostra(GH, entra); chi = prova(GH, 'api', 'user', '--jq', '.login');
  if (!chi) basta('Accesso a GitHub non riuscito, oppure manca la connessione. Riprova.');
}
mostra(GH, ['auth', 'setup-git']);
console.log(`  GitHub: collegato come ${chi}.`);
// wrangler risponde anche quando non si è collegati: conta quello che dice
const nuvola = () => { const r = prova(WR, 'whoami', '--json'); try { return JSON.parse(r).loggedIn === true; } catch { return false; } };
let cloud = nuvola();
if (!cloud) {
  const gia = /SERVER: string = '(https:[^']+)'/.exec(readFileSync(DOVE, 'utf8'))?.[1];
  console.log(`\n  La classifica di tutti può avere un server suo su Cloudflare. È gratis, ma ci vuole un account.\n  ${gia ? 'Il server c’è già e resta acceso com’è: serve entrare solo per aggiornarlo.' : 'Se dici di no il gioco va online lo stesso: i punteggi restano sul dispositivo di chi gioca\n  e passano da archivi pubblici gratuiti, che non danno garanzie.'}`);
  if (await chiedi('Entro in Cloudflare? Si apre il browser, la password la scrivi solo lì.')) { mostra(WR, ['login']); cloud = nuvola(); if (!cloud) console.log('\n  Accesso a Cloudflare non riuscito: vado avanti senza.'); }
}
console.log(cloud ? '  Cloudflare: collegato.' : '  Cloudflare: saltato.');

// ---------------------------------------------------------------- controlli, prima di far uscire qualcosa
if (salvato('Aggiornamento del gioco')) console.log('  Ho salvato le ultime modifiche.');
console.log('  Cerco password, chiavi e dati personali...');
const s = controlla();
if (s.trovati.length) basta(`Mi fermo, c'è qualcosa che non deve uscire:\n  ${s.trovati.join('\n  ')}`);
console.log(`  Niente di privato: guardate ${s.oggetti} versioni di file.`);
const provaTutto = () => { for (const [n, a] of [['Le prove non passano', ['node_modules/vitest/vitest.mjs', 'run', '--reporter=dot', '--silent']], ['Il gioco non si compila', ['node_modules/vite/bin/vite.js', 'build', '--logLevel', 'error']]]) { const r = spawnSync(node, a, { encoding: 'utf8' }); if (r.status !== 0) basta(`${n}:\n${(r.stdout + r.stderr).slice(-2500)}`); } };
if (!E.SENZA_CONTROLLI) { console.log('  Provo il gioco, ci vogliono un paio di minuti...'); provaTutto(); }

// ---------------------------------------------------------------- cosa c'è online e cosa diventa pubblico
// dopo un cambio di nome GitHub risponde ancora a quello vecchio: conta il nome che dice lui
const nomeDi = (n) => prova(GH, 'repo', 'view', `${chi}/${n}`, '--json', 'name', '--jq', '.name');
const nuovo = nomeDi(NOME) === NOME, vecchio = !nuovo && nomeDi(PRIMA) === PRIMA;
const repo = `${chi}/${NOME}`, sito = E.SITO ?? `https://${chi.toLowerCase()}.github.io/${NOME}/`, file = leggi('git', 'ls-files').split('\n'), cartelle = new Map();
for (const f of file) { const c = f.includes('/') ? `${f.split('/')[0]}/` : f; cartelle.set(c, (cartelle.get(c) ?? 0) + 1); }
console.log(`\n  ${nuovo ? 'Aggiorno' : vecchio ? 'Rinomino e aggiorno' : 'Creo'} il repository PUBBLICO  https://github.com/${repo}\n  il gioco online                 ${sito}${cloud ? '\n  e il server della classifica su Cloudflare (soprannomi e punteggi, nient’altro)' : ''}\n\n  Chiunque potrà vedere questi ${file.length} file, con tutta la loro cronologia:`);
console.log([...cartelle].map(([c, n]) => `    ${c}${n > 1 ? `  (${n} file)` : ''}`).join('\n'));
if (vecchio) {
  console.log(`\n  ATTENZIONE: online c'è ancora il gioco di prima. Il suo repository cambia nome, da "${PRIMA}" a "${NOME}",\n  e il vecchio link   https://${chi.toLowerCase()}.github.io/${PRIMA}/   SMETTERÀ DI FUNZIONARE.\n  I punteggi vecchi non si cancellano, ma non si vedono più: le regole sono cambiate e si riparte da zero.`);
  if (!(await chiedi('Va bene perdere il vecchio link e pubblicare il gioco nuovo al suo posto?'))) { console.log('\n  Non ho pubblicato né cambiato niente online.\n'); process.exit(0); }
} else if (!(await chiedi('Pubblico?'))) { console.log('\n  Non ho pubblicato niente.\n'); process.exit(0); }

// ---------------------------------------------------------------- il server della classifica
if (cloud) {
  console.log('\n  Preparo la classifica su Cloudflare...');
  let basi = []; try { basi = JSON.parse(leggi(WR, 'd1', 'list', '--json')); } catch { cloud = false; }
  // un database che c'è già si tiene, anche se si chiama come il gioco di prima
  let base = basi.find((b) => b.name === NOME) ?? basi.find((b) => b.name === PRIMA);
  if (cloud && !base) { if (mostra(WR, ['d1', 'create', NOME])) { try { base = JSON.parse(leggi(WR, 'd1', 'list', '--json')).find((b) => b.name === NOME); } catch { /* si vede sotto */ } } }
  if (cloud && base) {
    cambia(CONF, /"database_name": "[^"]*", "database_id": "[^"]*"/, `"database_name": "${base.name}", "database_id": "${base.uuid}"`);
    // l'indirizzo lo dice wrangler, in un file fatto apposta
    const t = mkdtempSync(join(tmpdir(), 'fyf-')), detto = join(t, 'uscita.ndjson'), bene = mostra(WR, ['deploy', '--config', CONF], { WRANGLER_OUTPUT_FILE_PATH: detto });
    const url = existsSync(detto) ? readFileSync(detto, 'utf8').split('\n').filter(Boolean).map((r) => JSON.parse(r)).filter((r) => r.type === 'deploy').flatMap((r) => r.targets ?? []).find((x) => /^https?:\/\//.test(x))?.replace(/\/$/, '') : null;
    rmSync(t, { recursive: true, force: true });
    if (!bene || !url) cloud = false;
    else {
      // appena nato un indirizzo ci mette un po' ad accendersi
      let vivo = false; for (let i = 0; i < 30 && !vivo; i++) { try { const r = await fetch(`${url}/voli?t=feedyourfamily2terra`); vivo = r.ok && Array.isArray((await r.json()).voli); } catch { /* ancora no */ } if (!vivo) await dorme(5); }
      if (!vivo) cloud = false;
      else { cambia(DOVE, /SERVER: string = '[^']*'/, `SERVER: string = '${url}'`); console.log(`  Classifica accesa: ${url}`); if (!E.SENZA_CONTROLLI) provaTutto(); salvato('La classifica ha il suo server'); }
    }
  } else cloud = false;
  if (!cloud) { leggi('git', 'checkout', '--', CONF, DOVE); console.log('\n  Cloudflare non ha risposto come doveva: pubblico il gioco lo stesso. Riaprendo questo file si può riprovare.'); }
}

// ---------------------------------------------------------------- GitHub
if (vecchio && !mostra(GH, ['repo', 'rename', NOME, '--repo', `${chi}/${PRIMA}`, '--yes'])) basta('GitHub non ha cambiato nome al repository. Online è tutto come prima.');
if (nuovo || vecchio) prova(GH, 'repo', 'edit', repo, '--description', DESCRIZIONE, '--homepage', sito); else if (!mostra(GH, ['repo', 'create', NOME, '--public', '--description', DESCRIZIONE, '--homepage', sito])) basta('GitHub non ha creato il repository.');
const url = `https://github.com/${repo}.git`, casa = prova('git', 'config', '--get', 'remote.origin.url'), liscio = (u) => u.replace(/\.git$/, '').toLowerCase();
if (casa === null) leggi('git', 'remote', 'add', 'origin', url);
else if (liscio(casa) === liscio(`https://github.com/${chi}/${PRIMA}`)) leggi('git', 'remote', 'set-url', 'origin', url);
else if (liscio(casa) !== liscio(url)) basta(`Questa cartella è collegata a un altro repository (${casa}). Mi fermo per non mischiare le cose.`);
const pagine = () => { if (!prova(GH, 'api', `repos/${repo}/pages`)) prova(GH, 'api', '-X', 'POST', `repos/${repo}/pages`, '-f', 'build_type=workflow'); };
pagine();
if (!mostra('git', ['push', '-u', 'origin', 'HEAD:main'])) basta('GitHub non ha accettato i file. Se il messaggio parla di "rejected", online c’è qualcosa di più nuovo che qui manca.');
pagine();
const commit = leggi('git', 'rev-parse', 'HEAD');
console.log('\n  File caricati. Ora GitHub prepara il sito: di solito ci mette due o tre minuti.');
let giro = null;
for (let i = 0; i < 24 && !giro; i++) { await dorme(5); giro = prova(GH, 'run', 'list', '--repo', repo, '--commit', commit, '--limit', '1', '--json', 'databaseId', '--jq', '.[0].databaseId') || null; }
if (giro && !prova(GH, 'run', 'watch', giro, '--repo', repo, '--exit-status', '--interval', '10')) {
  // se tutto era già a posto online, il giro può essere finito prima ancora di guardarlo
  if (prova(GH, 'run', 'view', giro, '--repo', repo, '--json', 'conclusion', '--jq', '.conclusion') !== 'success') basta(`La preparazione del sito si è fermata. Il perché è qui: https://github.com/${repo}/actions`);
}

// ---------------------------------------------------------------- funziona davvero?
const JS = /assets\/index-[\w-]+\.js/, mio = existsSync('dist/index.html') ? JS.exec(readFileSync('dist/index.html', 'utf8'))?.[0] : null; let vivo = false;
for (let i = 0; i < 40 && !vivo; i++) {
  try { const r = await fetch(`${sito}?${Date.now()}`), t = await r.text(), js = JS.exec(t)?.[0]; vivo = r.ok && /<title>Feed your Family/.test(t) && !!js && (js === mio || i > 15) && (await fetch(sito + js)).ok && (await fetch(`${sito}arbitri/2.js`)).ok && (await fetch(`${sito}cose/albero.cosa`)).ok; } catch { /* ancora no */ }
  if (!vivo) await dorme(6);
}
if (!vivo) basta(`I file sono online ma il sito non risponde ancora. Riprova fra qualche minuto: ${sito}`);
console.log(`\n  FATTO, e controllato online. Si gioca qui:\n\n      ${sito}\n${vecchio ? '\n  Il vecchio link non funziona più: chi ce l’ha salvato deve usare questo.\n' : ''}`);
process.exit(0);

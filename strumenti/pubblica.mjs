/**
 * PUBBLICA.bat: mette il gioco online su GitHub Pages, o lo aggiorna. Prima controlla, poi mostra cosa diventa pubblico, poi chiede.
 * La classifica non ha un server: sta negli archivi pubblici della rete Nostr, quindi aggiornare il gioco non tocca i punteggi.
 *   --si  salta la domanda finale (la conferma è già stata data)
 */
import { execFileSync, spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { createInterface } from 'node:readline/promises';
import { controlla } from './segreti.mjs';
const NOME = 'wanna-kiss', DESCRIZIONE = 'Wanna Kiss: uno stickman corre a dare un bacio in mezzo a persone e pianoforti veri. Endless runner da browser.';
const leggi = (c, ...a) => execFileSync(c, a, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
const prova = (c, ...a) => { try { return leggi(c, ...a); } catch { return null; } };
const mostra = (c, ...a) => spawnSync(c, a, { stdio: 'inherit' }).status === 0;
const dorme = (s) => new Promise((ok) => setTimeout(ok, s * 1000));
const basta = (s) => { console.error(`\n  ${s}\n`); process.exit(1); };
const chiedi = async (s) => { const r = createInterface({ input: process.stdin, output: process.stdout }), x = await r.question(s); r.close(); return /^s(i|ì)?$/i.test(x.trim()); };

console.log('\n  WANNA KISS: pubblicazione\n');
if (!prova('git', '--version')) basta('Serve Git: scaricalo da https://git-scm.com e riapri questo file.');
if (!prova('gh', '--version')) basta('Serve GitHub CLI: scaricalo da https://cli.github.com e riapri questo file.');
if (!prova('gh', 'auth', 'token')) {
  console.log("  Non sei collegato a GitHub: si apre il browser per entrare. La password la scrivi solo lì.\n");
  if (!mostra('gh', 'auth', 'login', '--hostname', 'github.com', '--git-protocol', 'https', '--web', '--scopes', 'repo,workflow')) basta('Accesso a GitHub non riuscito. Riprova.');
}
let chi = prova('gh', 'api', 'user', '--jq', '.login');
if (!chi) { console.log('  L’accesso a GitHub è scaduto: lo rinnovo.\n'); mostra('gh', 'auth', 'login', '--hostname', 'github.com', '--git-protocol', 'https', '--web', '--scopes', 'repo,workflow'); chi = prova('gh', 'api', 'user', '--jq', '.login'); if (!chi) basta('GitHub non risponde. Controlla la connessione e riprova.'); }
mostra('gh', 'auth', 'setup-git');

// ---- controlli prima di far uscire qualcosa
const cambi = leggi('git', 'status', '--porcelain');
if (cambi) { console.log('  Salvo le ultime modifiche.'); leggi('git', 'add', '-A'); leggi('git', 'commit', '-m', 'Aggiornamento del gioco'); }
console.log('  Cerco password, chiavi e dati personali...');
const s = controlla();
if (s.trovati.length) basta(`Mi fermo, c'è qualcosa che non deve uscire:\n  ${s.trovati.join('\n  ')}`);
console.log(`  Niente di privato: guardate ${s.oggetti} versioni di file.\n  Provo il gioco...`);
const node = process.execPath;
for (const [n, a] of [['Le prove non passano', ['node_modules/vitest/vitest.mjs', 'run', '--reporter=dot', '--silent']], ['Il gioco non si compila', ['node_modules/vite/bin/vite.js', 'build', '--logLevel', 'error']]]) { const r = spawnSync(node, a, { encoding: 'utf8' }); if (r.status !== 0) basta(`${n}:\n${(r.stdout + r.stderr).slice(-2500)}`); }

// ---- cosa diventa pubblico
const repo = `${chi}/${NOME}`, sito = `https://${chi.toLowerCase()}.github.io/${NOME}/`, esiste = prova('gh', 'repo', 'view', repo, '--json', 'visibility', '--jq', '.visibility');
const file = leggi('git', 'ls-files').split('\n'), cartelle = new Map(); for (const f of file) { const c = f.includes('/') ? `${f.split('/')[0]}/` : f; cartelle.set(c, (cartelle.get(c) ?? 0) + 1); }
console.log(`\n  ${esiste ? 'Aggiorno' : 'Creo'} il repository PUBBLICO  https://github.com/${repo}\n  e il gioco online           ${sito}\n\n  Chiunque potrà vedere questi ${file.length} file, con tutta la loro cronologia:`);
console.log([...cartelle].map(([c, n]) => `    ${c}${n > 1 ? `  (${n} file)` : ''}`).join('\n'));
if (!process.argv.includes('--si') && !(await chiedi('\n  Pubblico? Scrivi S per sì, qualsiasi altra cosa per no: '))) { console.log('\n  Non ho pubblicato niente.\n'); process.exit(0); }

// ---- si pubblica
if (!esiste && !mostra('gh', 'repo', 'create', NOME, '--public', '--description', DESCRIZIONE, '--homepage', sito)) basta('GitHub non ha creato il repository.');
const url = `https://github.com/${repo}.git`;
if (prova('git', 'remote', 'get-url', 'origin') === null) leggi('git', 'remote', 'add', 'origin', url); else if (leggi('git', 'remote', 'get-url', 'origin').replace(/\.git$/, '') !== url.replace(/\.git$/, '')) basta(`Questa cartella è collegata a un altro repository (${leggi('git', 'remote', 'get-url', 'origin')}). Mi fermo per non mischiare le cose.`);
if (!prova('gh', 'api', `repos/${repo}/pages`)) prova('gh', 'api', '-X', 'POST', `repos/${repo}/pages`, '-f', 'build_type=workflow');
if (!mostra('git', 'push', '-u', 'origin', 'HEAD:main')) basta('GitHub non ha accettato i file. Se il messaggio parla di "rejected", online c’è qualcosa di più nuovo che qui manca.');
if (!prova('gh', 'api', `repos/${repo}/pages`)) prova('gh', 'api', '-X', 'POST', `repos/${repo}/pages`, '-f', 'build_type=workflow');
const commit = leggi('git', 'rev-parse', 'HEAD');
console.log('\n  File caricati. Ora GitHub prepara il sito: di solito ci mette due o tre minuti.');
let giro = null;
for (let i = 0; i < 24 && !giro; i++) { await dorme(5); giro = prova('gh', 'run', 'list', '--repo', repo, '--commit', commit, '--limit', '1', '--json', 'databaseId', '--jq', '.[0].databaseId') || null; }
if (giro && spawnSync('gh', ['run', 'watch', giro, '--repo', repo, '--exit-status', '--interval', '10'], { stdio: 'ignore' }).status !== 0) basta(`La preparazione del sito si è fermata. Il perché è qui: https://github.com/${repo}/actions`);

// ---- funziona davvero?
const mio = /assets\/index-[\w-]+\.js/.exec(readFileSync('dist/index.html', 'utf8'))?.[0]; let vivo = false;
for (let i = 0; i < 30 && !vivo; i++) { try { const r = await fetch(`${sito}?${Date.now()}`), t = await r.text(), js = /assets\/index-[\w-]+\.js/.exec(t)?.[0]; vivo = r.ok && !!js && (js === mio || i > 11) && (await fetch(sito + js)).ok && (await fetch(`${sito}modelli/cose/misure.json`)).ok; } catch { /* ancora no */ } if (!vivo) await dorme(6); }
if (!vivo) basta(`I file sono online ma il sito non risponde ancora. Riprova fra qualche minuto: ${sito}`);
console.log(`\n  FATTO. Si gioca qui:\n\n      ${sito}\n`);

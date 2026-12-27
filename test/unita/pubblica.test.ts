/** PUBBLICA.bat dall'inizio alla fine, con GitHub, Cloudflare e il sito finti: niente esce da questo computer. */
import { execFileSync, spawn } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createServer, type Server } from 'node:http';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { afterEach, beforeEach, describe, expect, test } from 'vitest';

const QUI = resolve('.'), CHI = 'prova-finta';
interface Mondo { dentro: boolean; repo: string[]; cloud: boolean; basi: { name: string; uuid: string }[]; pagine: string[]; fatto: string[]; rompi?: string }
/** gh finto: tiene i repository in cartelle di questo PC */
const GH = `
const fs = require('fs'), cp = require('child_process'), path = require('path'), F = process.env.MONDO, m = JSON.parse(fs.readFileSync(F, 'utf8')), a = process.argv.slice(2), s = a.join(' ');
const salva = () => fs.writeFileSync(F, JSON.stringify(m)), casa = (n) => path.join(process.env.CASE, n + '.git'), no = () => { salva(); process.exit(1); }, dico = (x) => { salva(); console.log(x); process.exit(0); };
if (s === '--version') dico('gh 2');
if (s.startsWith('auth login')) { m.fatto.push('login'); m.dentro = true; dico(''); }
if (s === 'auth token') { if (m.dentro) dico('x'); no(); }
if (s.startsWith('auth setup-git')) dico('');
if (!m.dentro) no();
if (s.startsWith('api user')) dico('${CHI}');
const breve = (x) => x.split('/').pop();
if (a[0] === 'repo' && a[1] === 'view') { let n = breve(a[2]); if (m.nomi && m.nomi[n]) n = m.nomi[n]; if (m.repo.includes(n)) dico(n); no(); }
if (a[0] === 'repo' && a[1] === 'create') { m.fatto.push('crea ' + a[2]); m.repo.push(a[2]); cp.execFileSync('git', ['init', '-q', '--bare', casa(a[2])]); dico(''); }
if (a[0] === 'repo' && a[1] === 'rename') { const da = breve(a[a.indexOf('--repo') + 1]); m.fatto.push('rinomina ' + da + ' ' + a[2]); m.repo = m.repo.map((r) => (r === da ? a[2] : r)); (m.nomi ??= {})[da] = a[2]; fs.renameSync(casa(da), casa(a[2])); dico(''); }
if (a[0] === 'repo' && a[1] === 'edit') { m.fatto.push('descrive ' + breve(a[2])); dico(''); }
if (a[0] === 'repo') { m.fatto.push('VIETATO ' + s); no(); }
if (/pages/.test(s)) { const n = /repos\\/[^/]+\\/([^/]+)\\/pages/.exec(s)[1]; if (s.includes('POST')) { m.pagine.push(n); dico('{}'); } if (m.pagine.includes(n)) dico('{}'); no(); }
if (s.startsWith('run list')) dico('77');
if (s.startsWith('run watch')) { if (m.rompi === 'sito') no(); dico(''); }
if (s.startsWith('run view')) dico(m.rompi === 'sito' ? 'failure' : 'success');
m.fatto.push('VIETATO ' + s); no();
`;
const WR = `
const fs = require('fs'), F = process.env.MONDO, m = JSON.parse(fs.readFileSync(F, 'utf8')), a = process.argv.slice(2), s = a.join(' '), salva = () => fs.writeFileSync(F, JSON.stringify(m)), dico = (x) => { salva(); console.log(x); process.exit(0); };
if (s === 'whoami --json') { if (m.cloud) dico('{"loggedIn":true}'); console.log('{"loggedIn":false}'); process.exit(1); }
if (s === 'login') { m.fatto.push('login cloudflare'); m.cloud = true; dico(''); }
if (!m.cloud) process.exit(1);
if (s === 'd1 list --json') dico(JSON.stringify(m.basi));
if (s.startsWith('d1 create')) { m.fatto.push('database ' + a[2]); m.basi.push({ name: a[2], uuid: '11111111-2222-3333-4444-555555555555' }); dico(''); }
if (s.startsWith('deploy')) { const c = fs.readFileSync(a[a.indexOf('--config') + 1], 'utf8'); m.fatto.push('server ' + /"database_id": "([^"]+)"/.exec(c)[1]); if (m.rompi === 'cloud') { salva(); process.exit(1); } fs.writeFileSync(process.env.WRANGLER_OUTPUT_FILE_PATH, JSON.stringify({ type: 'wrangler-session' }) + '\\n' + JSON.stringify({ type: 'deploy', targets: [process.env.SITO + 'api'] }) + '\\n'); dico(''); }
m.fatto.push('VIETATO ' + s); salva(); process.exit(1);
`;
let D = '', S: Server, sito = '', chiesti: string[] = [];
const git = (...a: string[]): string => execFileSync('git', a, { cwd: join(D, 'gioco'), encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
beforeEach(async () => {
  D = mkdtempSync(join(tmpdir(), 'fyf-prova-')); chiesti = [];
  for (const d of ['gioco/strumenti', 'gioco/src/classifica', 'gioco/server', 'case']) mkdirSync(join(D, d), { recursive: true });
  for (const f of ['strumenti/pubblica.mjs', 'strumenti/segreti.mjs']) copyFileSync(join(QUI, f), join(D, 'gioco', f));
  // qui dentro il server può essere già scritto da una pubblicazione vera: nelle prove si parte sempre da zero
  writeFileSync(join(D, 'gioco/src/classifica/indirizzo.ts'), readFileSync(join(QUI, 'src/classifica/indirizzo.ts'), 'utf8').replace(/SERVER: string = '[^']*'/, "SERVER: string = ''"));
  writeFileSync(join(D, 'gioco/server/wrangler.jsonc'), readFileSync(join(QUI, 'server/wrangler.jsonc'), 'utf8').replace(/"database_id": "[^"]*"/, '"database_id": "da-creare"'));
  writeFileSync(join(D, 'gh.cjs'), GH); writeFileSync(join(D, 'wr.cjs'), WR);
  S = createServer((q, r) => { chiesti.push(q.url!); if (q.url!.startsWith('/api/')) r.end('{"voli":[]}'); else r.end('<title>Feed your Family</title><script src="./assets/index-abc.js">'); });
  await new Promise<void>((ok) => S.listen(0, '127.0.0.1', ok)); sito = `http://127.0.0.1:${(S.address() as { port: number }).port}/`;
  // tutto quello che andrebbe su GitHub finisce nella cartella accanto, e le impostazioni di git di chi prova non contano
  writeFileSync(join(D, 'gitconfig'), `[user]\n name = Prova\n email = 1+${CHI}@users.noreply.github.com\n[init]\n defaultBranch = main\n[url "${pathToFileURL(join(D, 'case')).href}/"]\n insteadOf = https://github.com/${CHI}/\n`);
  process.env.GIT_CONFIG_GLOBAL = join(D, 'gitconfig'); git('init', '-q', '-b', 'main'); git('add', '-A'); git('commit', '-qm', 'gioco');
});
afterEach(async () => { delete process.env.GIT_CONFIG_GLOBAL; await new Promise((ok) => S.close(ok)); rmSync(D, { recursive: true, force: true, maxRetries: 5 }); });
async function pubblica(m: Partial<Mondo>, risposte: string[], online: string[] = []): Promise<{ testo: string; codice: number; m: Mondo }> {
  const F = join(D, 'mondo.json'), mondo: Mondo = { dentro: true, repo: online, cloud: false, basi: [], pagine: [...online], fatto: [], ...m }; writeFileSync(F, JSON.stringify(mondo));
  for (const n of online) execFileSync('git', ['init', '-q', '--bare', join(D, 'case', `${n}.git`)]);
  const p = spawn(process.execPath, ['strumenti/pubblica.mjs'], { cwd: join(D, 'gioco'), env: { ...process.env, MONDO: F, CASE: join(D, 'case'), GH: join(D, 'gh.cjs'), WRANGLER: join(D, 'wr.cjs'), SITO: sito, SENZA_CONTROLLI: '1', GIT_TERMINAL_PROMPT: '0', GIT_CONFIG_NOSYSTEM: '1' } });
  let testo = ''; p.stdout.on('data', (b) => { testo += b; }); p.stderr.on('data', (b) => { testo += b; }); p.stdin.end(risposte.join('\n') + '\n');
  const codice = await new Promise<number>((ok) => p.on('close', (c) => ok(c ?? 1))), dopo = JSON.parse(readFileSync(F, 'utf8')) as Mondo;
  expect(dopo.fatto.filter((x) => x.startsWith('VIETATO')), testo).toEqual([]);
  return { testo, codice, m: dopo };
}
const indirizzo = (): string => /SERVER: string = '([^']*)'/.exec(readFileSync(join(D, 'gioco/src/classifica/indirizzo.ts'), 'utf8'))![1];
const caricato = (n: string): boolean => existsSync(join(D, 'case', `${n}.git`)) && execFileSync('git', ['--git-dir', join(D, 'case', `${n}.git`), 'rev-parse', 'main'], { encoding: 'utf8' }).trim() === git('rev-parse', 'HEAD');

describe('PUBBLICA.bat', { timeout: 60_000 }, () => {
  test('la prima volta crea tutto: repository, sito, server e database', async () => {
    const r = await pubblica({ dentro: false }, ['s', 's']);
    expect(r.codice, r.testo).toBe(0); expect(r.m.fatto).toEqual(['login', 'login cloudflare', 'database feed-your-family', 'server 11111111-2222-3333-4444-555555555555', 'crea feed-your-family']);
    expect(r.testo).toContain('Creo il repository PUBBLICO'); expect(r.testo).toContain(`Si gioca qui:\n\n      ${sito}`); expect(indirizzo()).toBe(`${sito}api`); expect(caricato('feed-your-family')).toBe(true); expect(git('status', '--porcelain')).toBe('');
  });
  test('se c’è il gioco di prima avvisa, poi gli cambia nome e tiene il database', async () => {
    git('remote', 'add', 'origin', `https://github.com/${CHI}/wanna-kiss.git`);
    const r = await pubblica({ cloud: true, basi: [{ name: 'wanna-kiss', uuid: 'aaaaaaaa-0000-0000-0000-000000000000' }] }, ['sì'], ['wanna-kiss']);
    expect(r.codice, r.testo).toBe(0); expect(r.testo).toContain('SMETTERÀ DI FUNZIONARE'); expect(r.testo.indexOf('SMETTERÀ')).toBeLessThan(r.testo.indexOf('File caricati'));
    expect(r.m.fatto).toEqual(['server aaaaaaaa-0000-0000-0000-000000000000', 'rinomina wanna-kiss feed-your-family', 'descrive feed-your-family']); expect(r.m.repo).toEqual(['feed-your-family']); expect(caricato('feed-your-family')).toBe(true);
    expect(git('config', '--get', 'remote.origin.url')).toBe(`https://github.com/${CHI}/feed-your-family.git`);
  });
  test('chi dice di no non cambia niente online', async () => {
    const r = await pubblica({ cloud: true }, ['no'], ['wanna-kiss']); expect(r.codice).toBe(0); expect(r.m.fatto).toEqual([]); expect(r.m.repo).toEqual(['wanna-kiss']); expect(r.testo).toContain('Non ho pubblicato');
    const q = await pubblica({ cloud: true }, [''], []); expect(q.m.fatto).toEqual([]);
  });
  test('la seconda volta aggiorna e basta', async () => {
    git('remote', 'add', 'origin', `https://github.com/${CHI}/feed-your-family.git`); writeFileSync(join(D, 'gioco/nuovo.txt'), 'una modifica');
    const r = await pubblica({ cloud: true, basi: [{ name: 'feed-your-family', uuid: 'bbbbbbbb-0000-0000-0000-000000000000' }] }, ['S'], ['feed-your-family']);
    expect(r.codice, r.testo).toBe(0); expect(r.testo).toContain('Aggiorno il repository'); expect(r.testo).not.toContain('ATTENZIONE'); expect(r.m.fatto).toEqual(['server bbbbbbbb-0000-0000-0000-000000000000', 'descrive feed-your-family']); expect(caricato('feed-your-family')).toBe(true);
  });
  test('saltando Cloudflare, o se si guasta, il gioco va online lo stesso', async () => {
    const r = await pubblica({}, ['n', 's']); expect(r.codice, r.testo).toBe(0); expect(r.m.fatto).toEqual(['crea feed-your-family']); expect(indirizzo()).toBe(''); expect(caricato('feed-your-family')).toBe(true);
    const q = await pubblica({ cloud: true, rompi: 'cloud' }, ['s'], []); expect(q.codice, q.testo).toBe(0); expect(q.testo).toContain('pubblico il gioco lo stesso'); expect(indirizzo()).toBe(''); expect(readFileSync(join(D, 'gioco/server/wrangler.jsonc'), 'utf8')).toContain('da-creare');
  });
  test('si ferma davanti a una password, a un’altra cartella collegata, a un sito che non si prepara', async () => {
    git('remote', 'add', 'origin', 'https://github.com/qualcun-altro/altro.git'); const r = await pubblica({}, ['n', 's']); expect(r.codice).toBe(1); expect(r.testo).toContain('altro repository'); git('remote', 'remove', 'origin');
    const c = await pubblica({ rompi: 'sito' }, ['n', 's'], ['feed-your-family']); expect(c.codice).toBe(1); expect(c.testo).toContain('si è fermata');
    writeFileSync(join(D, 'gioco/note.txt'), `${'pass'}word = "${'segretissima99'}"`); const q = await pubblica({}, ['n', 's']); expect(q.codice).toBe(1); expect(q.testo).toContain('qualcosa che non deve uscire'); expect(q.m.fatto).toEqual([]);
  });
});

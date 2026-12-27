/**
 * npm run verifica: controlla tutto, dall'inizio alla fine, sul gioco compilato. Finisce con codice 0 solo se è tutto vero. Dura una ventina di minuti.
 * Le parti che non si disturbano a vicenda vanno insieme; quelle che usano la scheda grafica vanno a gruppi.
 *   SEMI=200 npm run verifica   con meno strade, quando si ha fretta (la verifica vera ne vuole 1.000)
 */
import { spawn } from 'node:child_process';
import { mkdir, writeFile } from 'node:fs/promises';
import { cpus } from 'node:os';
const t0 = Date.now(), esiti = [], minuti = () => ((Date.now() - t0) / 60000).toFixed(1).padStart(4), SEMI = process.env.SEMI ?? '1000';
await mkdir('test-results/verifica', { recursive: true });
const DI = /a casa con|^avvio: |si riparte in|giocabile dopo|^infinita: dieci|Niente segreti|strade, tutte|^quantità|Total Upload|Tests +\d|^\s+\d+ passed/;
function fai(nome, comando, env = {}) {
  return new Promise((ok) => {
    const da = Date.now(), p = spawn(comando, { shell: true, env: { ...process.env, FORCE_COLOR: '0', NO_COLOR: '1', ...env } }); let s = '';
    for (const x of [p.stdout, p.stderr]) x.on('data', (b) => { s += b; });
    p.on('close', async (codice) => {
      const bene = codice === 0, f = `test-results/verifica/${nome.replace(/[^a-z0-9]+/gi, '_')}.txt`; await writeFile(f, s);
      esiti.push({ nome, bene }); console.log(`${minuti()}'  ${bene ? 'bene ' : 'MALE '} ${nome}  (${Math.round((Date.now() - da) / 1000)} s)`);
      for (const r of s.split('\n')) if (DI.test(r)) console.log(`          ${r.trim()}`);
      if (!bene) console.log(s.split('\n').filter((r) => /Error|error|Expected|Received|×|✘|^\s+x |>\s+\d+ \||^\s+[+-] /.test(r)).slice(0, 30).map((r) => `          ${r.trim().slice(0, 240)}`).join('\n') + `\n          tutto in ${f}`);
      ok(bene);
    });
  });
}
const pw = (nome, resto, porta, operai = 2) => fai(nome, `npx playwright test ${resto} --output test-results/${porta}`, { PORTA: String(porta), OPERAI: String(operai) });
console.log('\nVerifica di Feed your Family\n');
if (await fai('compilazione', 'npx tsc --noEmit -p . && npx vite build')) {
  // un processo per livello, senza prendersi tutto il computer
  await Promise.all([
    fai(`regole, poteri, testi, quantità, crediti, classifica, e ${SEMI} strade per livello`, 'npx vitest run --reporter=verbose', { SEMI, VITEST_MAX_WORKERS: String(Math.max(2, Math.floor(cpus().length / 2))) }),
    fai('niente password, chiavi o dati personali, nemmeno nella cronologia', 'node strumenti/segreti.mjs'),
    fai('il server della classifica si prepara per Cloudflare', 'npx wrangler deploy --dry-run --config server/wrangler.jsonc', { WRANGLER_SEND_METRICS: 'false' }),
  ]);
  // i dieci minuti di volo vanno per conto loro; accanto, prima le schermate e poi i livelli. Mai più di quattro pagine insieme: la scheda grafica le regge
  await Promise.all([
    pw('dieci minuti di volo infinito', '-g @lunga', 4331, 1),
    Promise.all([
      pw('comandi, poteri, tutorial, negozio, classifica', 'comandi negozio classifica', 4332, 1),
      pw('sito pubblicato, schermate, pensieri, musica, lampi', 'insieme --grep-invert @lunga', 4333, 1),
    ]).then(() => pw('sei livelli fino al nido, su PC e su telefono', 'livelli', 4334, 3)),
  ]);
  // da sola, perché misura i tempi
  await pw('partenza veloce e senza scatti, in ogni livello', 'avvio', 4335, 1);
}
const no = esiti.filter((e) => !e.bene);
console.log(no.length ? `\nNON VA BENE: ${no.map((e) => e.nome).join('; ')}\n` : `\nTutto bene, in ${minuti().trim()} minuti.\n`);
process.exit(no.length ? 1 : 0);

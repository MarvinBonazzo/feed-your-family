/**
 * npm run verifica: controlla tutto, dall'inizio alla fine, sul gioco compilato. Finisce con codice 0 solo se è tutto vero. Dura circa un quarto d'ora.
 * Le parti che non si disturbano a vicenda vanno insieme; quelle che usano la scheda grafica vanno a gruppi.
 */
import { spawn } from 'node:child_process';
import { mkdir, writeFile } from 'node:fs/promises';
import { cpus } from 'node:os';
const t0 = Date.now(), esiti = [], minuti = () => ((Date.now() - t0) / 60000).toFixed(1).padStart(4);
await mkdir('test-results/verifica', { recursive: true });
function fai(nome, comando, env = {}) {
  return new Promise((ok) => {
    const da = Date.now(), p = spawn(comando, { shell: true, env: { ...process.env, FORCE_COLOR: '0', ...env } }); let s = '';
    for (const x of [p.stdout, p.stderr]) x.on('data', (b) => { s += b; });
    p.on('close', async (codice) => {
      const bene = codice === 0, f = `test-results/verifica/${nome.replace(/[^a-z0-9]+/gi, '_')}.txt`; await writeFile(f, s);
      esiti.push({ nome, bene }); console.log(`${minuti()}'  ${bene ? 'bene ' : 'MALE '} ${nome}  (${Math.round((Date.now() - da) / 1000)} s)`);
      for (const r of s.split('\n')) if (/bacio al tentativo|giocabile dopo|^infinita:|^volumi|Niente segreti|strade, tutte|quantità|Tests +\d/.test(r)) console.log(`          ${r.trim()}`);
      if (!bene) console.log(s.split('\n').filter((r) => /Error|error|Expected|Received|×|✘|^\s+x |>\s+\d+ \|/.test(r)).slice(0, 25).map((r) => `          ${r.trim().slice(0, 220)}`).join('\n') + `\n          tutto in ${f}`);
      ok(bene);
    });
  });
}
const pw = (nome, resto, porta, operai = 2) => fai(nome, `npx playwright test ${resto} --output test-results/${porta}`, { PORTA: String(porta), OPERAI: String(operai) });
console.log(`\nVerifica di Wanna Kiss\n`);
if (await fai('compilazione', 'npx tsc --noEmit -p . && npx vite build')) {
  // 1.000 strade per ogni difficoltà: un processo per livello, senza prendersi tutto il computer
  await Promise.all([fai('regole, testi, voci, crediti, arbitro e 1.000 strade per livello', 'npx vitest run --reporter=verbose', { SEMI: '1000', VITEST_MAX_WORKERS: String(Math.max(2, Math.floor(cpus().length / 3))) }), fai('niente segreti né dati personali, nemmeno nella cronologia', 'node strumenti/segreti.mjs')]);
  const lunga = pw('dieci minuti di corsa infinita', '-g @lunga', 4331, 1);
  await pw('comandi, armadio, vestiti, classifica', 'comandi negozio vestiti classifica', 4332);
  await pw('sito pubblicato, schermate, suoni', 'insieme --grep-invert @lunga', 4333);
  await pw('sei livelli fino al bacio su PC e telefono, quattro coppie', 'livelli', 4334);
  await lunga;
}
const no = esiti.filter((e) => !e.bene);
console.log(no.length ? `\nNON VA BENE: ${no.map((e) => e.nome).join('; ')}\n` : `\nTutto bene, in ${minuti().trim()} minuti.\n`);
process.exit(no.length ? 1 : 0);

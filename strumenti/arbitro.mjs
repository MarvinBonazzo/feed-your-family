// Congela le regole di oggi in public/arbitri/<MOTORE>.js: è il file che rigioca le partite della classifica.
// Va rifatto solo quando cambia MOTORE in src/arbitro/motore.ts; quelli vecchi restano, perché giudicano le partite vecchie.
import { build } from 'vite';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';
export async function fai() {
  const motore = +/MOTORE\s*=\s*(\d+)/.exec(await readFile('src/arbitro/motore.ts', 'utf8'))[1];
  const r = await build({ configFile: false, root: '.', publicDir: false, logLevel: 'error', build: { write: false, target: 'es2020', minify: true, lib: { entry: 'src/arbitro/aiutante.ts', formats: ['iife'], name: 'arbitro', fileName: 'a' } } });
  return { motore, codice: (Array.isArray(r) ? r[0] : r).output[0].code };
}
if (process.argv[1]?.endsWith('arbitro.mjs')) {
  const { motore, codice } = await fai(), dove = `public/arbitri/${motore}.js`, forza = process.argv.includes('--forza');
  await mkdir('public/arbitri', { recursive: true });
  if (existsSync(dove) && (await readFile(dove, 'utf8')) !== codice && !forza) { console.error(`${dove} esiste già ed è diverso: se le regole sono cambiate alza MOTORE, se il gioco non è ancora uscito usa --forza.`); process.exit(1); }
  await writeFile(dove, codice);
  console.log(`${dove} ${(codice.length / 1024).toFixed(1)} KB`);
}

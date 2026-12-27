// Scrive l'elenco di tutto quello che va detto: una riga per lingua e sesso di chi parla.
import { createServer } from 'vite'; import { mkdir, writeFile } from 'node:fs/promises';
const s = await createServer({ server: { middlewareMode: true, watch: null, hmr: false }, logLevel: 'error', optimizeDeps: { noDiscovery: true } });
const { BATTUTE, testo } = await s.ssrLoadModule('/src/testi/battute.ts'), out = [];
for (const l of ['it', 'en']) for (const x of ['m', 'f']) for (const id of Object.keys(BATTUTE)) out.push({ id, l, x, chi: BATTUTE[id].chi, t: testo(id, l, x) });
await mkdir('sorgenti_pesanti/voci', { recursive: true }); await writeFile('sorgenti_pesanti/voci/testi.json', JSON.stringify(out, null, 1)); console.log(Object.keys(BATTUTE).length, 'battute,', out.length, 'file'); await s.close();

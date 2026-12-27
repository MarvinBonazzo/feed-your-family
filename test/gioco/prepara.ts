/** Il giocatore finto ha bisogno di vedere la strada: la ricerca del percorso si impacchetta a parte, il gioco compilato non la contiene. */
import { build } from 'vite';
export default async function prepara(): Promise<void> {
  await build({ configFile: false, publicDir: false, logLevel: 'error', build: { outDir: 'node_modules/.cache/wanna-kiss', emptyOutDir: false, rollupOptions: { output: { footer: 'window.Cerca = Cerca;' } }, lib: { entry: 'src/gioco/cerca.ts', formats: ['iife'], name: 'Cerca', fileName: () => 'cerca.js' } } });
}

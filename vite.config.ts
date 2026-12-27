import { defineConfig } from 'vite';
export default defineConfig({
  // percorsi relativi: il gioco deve funzionare anche dentro alla sottocartella di GitHub Pages
  base: './',
  build: { target: 'es2022', assetsInlineLimit: 2048, chunkSizeWarningLimit: 1600 },
  server: { watch: { ignored: ['**/.venv/**', '**/.tools/**', '**/sorgenti_pesanti/**', '**/modelli_vocali/**', '**/prove/**/*.png'] } },
});

import { defineConfig } from 'vite';
export default defineConfig({
  // percorsi relativi: il gioco deve funzionare anche dentro alla sottocartella di GitHub Pages
  base: './',
  // una copia sola di Three: gli strumenti aggiuntivi devono usare quella del renderer
  resolve: { alias: [{ find: /^three$/, replacement: 'three/webgpu' }] },
  build: { target: 'es2022', assetsInlineLimit: 2048, chunkSizeWarningLimit: 1600 },
  server: { watch: { ignored: ['**/.venv/**', '**/.tools/**', '**/sorgenti_pesanti/**', '**/modelli_vocali/**', '**/prove/**/*.png'] } },
});

/** Le prove del gioco vero: quello compilato, servito da una sottocartella come su GitHub Pages. Uso: npm run gioca:prova (dopo npm run build) */
import { defineConfig } from '@playwright/test';
const args = ['--enable-gpu', '--ignore-gpu-blocklist', '--use-angle=d3d11', '--enable-unsafe-webgpu', '--autoplay-policy=no-user-gesture-required', '--js-flags=--expose-gc'], porta = +(process.env.PORTA ?? 4319);
export default defineConfig({
  testDir: 'test/gioco', testMatch: '*.spec.ts', timeout: 240_000, workers: +(process.env.OPERAI ?? 2), fullyParallel: true, retries: 0, reporter: [['list']], outputDir: 'test-results/gioco',
  use: { baseURL: `http://localhost:${porta}/feed-your-family/`, channel: 'chromium', locale: 'it-IT', launchOptions: { args }, trace: 'off', screenshot: 'only-on-failure' },
  // un sito fermo e basta, senza la classifica locale: è quello che fa GitHub Pages
  webServer: { command: `node strumenti/servi.mjs --porta ${porta} --sotto /feed-your-family/ --solo-sito`, url: `http://localhost:${porta}/feed-your-family/`, reuseExistingServer: false },
  projects: [
    { name: 'pc', use: { viewport: { width: 1280, height: 720 } }, grepInvert: /@telefono/ },
    { name: 'telefono', use: { viewport: { width: 393, height: 786 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true, userAgent: 'Mozilla/5.0 (Linux; Android 15; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Mobile Safari/537.36' }, grep: /@telefono|@tutti/ },
  ],
});

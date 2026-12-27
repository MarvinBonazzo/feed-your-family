/** Attrezzi comuni: aprire il gioco, tenere d'occhio errori e richieste, aspettare le cose giuste. */
import { createServer } from 'node:http';
import { expect, type Page, type TestInfo } from '@playwright/test';
// @ts-expect-error è uno strumento in JavaScript
import { classificaLocale } from '../../strumenti/servi.mjs';
import type { App } from '../../src/app/app';
import type { Dati } from '../../src/app/memoria';
import type { suono as S } from '../../src/audio/suono';

declare global { interface Window { app: App; dati: Dati; suono: typeof S; LAMPI: number[]; PENSIERI: string[] } }
export interface Occhi { errori: string[]; fuori: string[]; mancano: string[]; peso: () => number }
export const telefono = (i: TestInfo): boolean => i.project.name === 'telefono';
/** apre il gioco e aspetta il menu; tutto quello che non dovrebbe succedere finisce in `errori` */
export async function apri(g: Page, o: { query?: string; prima?: Partial<Dati> | null; crudi?: Record<string, string>; lecite?: RegExp } = {}): Promise<Occhi> {
  const e: Occhi = { errori: [], fuori: [], mancano: [], peso: () => pesi.reduce((a, b) => a + b, 0) }, pesi: number[] = [];
  g.on('console', (m) => { if ((m.type() === 'error' || m.type() === 'warning') && !/powerPreference/.test(m.text()) && !o.lecite?.test(m.text())) e.errori.push(`${m.type()}: ${m.text().slice(0, 300)}`); });
  g.on('pageerror', (x) => e.errori.push(`eccezione: ${String(x.stack ?? x).slice(0, 500)}`));
  g.on('crash', () => e.errori.push('la pagina è caduta'));
  g.on('request', (r) => { const u = new URL(r.url()); if (/^(https?|wss?):$/.test(u.protocol) && !/^(localhost|127\.0\.0\.1)$/.test(u.hostname)) e.fuori.push(r.url()); });
  g.on('response', (r) => { if (r.status() >= 400 && !o.lecite?.test(r.url())) e.mancano.push(`${r.status()} ${r.url()}`); pesi.push(+(r.headers()['content-length'] ?? 0)); });
  await g.addInitScript((q) => {
    if (sessionStorage.getItem('pronto')) return;
    sessionStorage.setItem('pronto', '1');
    if (q.prima) localStorage.setItem('feed-your-family', JSON.stringify({ v: 2, ...q.prima }));
    for (const [k, v] of Object.entries(q.crudi ?? {})) localStorage.setItem(k, v);
  }, { prima: o.prima ?? null, crudi: o.crudi });
  await g.goto(`./?prova${o.query ? `&${o.query}` : ''}`);
  await g.waitForFunction(() => window.app?.stato === 'menu' && document.getElementById('velo')!.classList.contains('via'), null, { timeout: 90_000 });
  return e;
}
export const pulito = (e: Occhi): void => { expect(e.errori).toEqual([]); expect(e.fuori, 'richieste fuori da questo computer').toEqual([]); expect(e.mancano).toEqual([]); };
/** livelli già aperti, lezione già fatta */
export const ESPERTO: Partial<Dati> = { lezione: true, voli: 9, sfamati: { terra: 3, mare: 3, vulcano: 3, ghiaccio: 3, cielo: 3, spazio: 3 } };
export const stato = (g: Page, s: string, timeout = 120_000): Promise<unknown> => g.waitForFunction((x) => window.app.stato === x, s, { timeout });
export async function parte(g: Page, id: string, o: { pilota?: boolean; passo?: number } = {}): Promise<void> {
  await g.evaluate(([i, p, k]) => { window.app.pilotaProve = p as boolean; window.app.passoProve = k as number; window.app.gioca(i as never); }, [id, o.pilota ?? false, o.passo ?? 1] as const);
  await stato(g, 'volo');
  await g.waitForFunction(() => document.getElementById('velo')!.classList.contains('via'));
}
export const corsia = (g: Page): Promise<number> => g.evaluate(() => window.app.partita.volo.corsia);
/** toglie i pericoli da qui in avanti: per provare i comandi senza schivare */
export const spiana = (g: Page): Promise<void> => g.evaluate(() => { const p = window.app.partita.volo.p as unknown as { ostacoli: unknown[]; calamita: unknown[] }; p.ostacoli.length = 0; p.calamita.length = 0; });
/** un dito vero: si appoggia, si muove, si stacca */
export async function dito(g: Page): Promise<(t: 'giu' | 'muove' | 'su', x?: number, y?: number) => Promise<void>> {
  const c = await g.context().newCDPSession(g);
  return async (t, x = 0, y = 0) => { await c.send('Input.dispatchTouchEvent', { type: ({ giu: 'touchStart', muove: 'touchMove', su: 'touchEnd' } as const)[t], touchPoints: t === 'su' ? [] : [{ x, y }] }); };
}
/** la classifica del nostro server, su una porta di questo computer */
export async function server(porta = 0): Promise<{ url: string; porta: number; chiudi: () => Promise<void> }> {
  const c = await classificaLocale(), s = createServer((q, r) => { q.url = q.url!.replace(/^\/api/, ''); c.fai(q, r).catch(() => { r.writeHead(500).end(); }); });
  await new Promise<void>((ok) => s.listen(porta, '127.0.0.1', ok));
  const n = (s.address() as { port: number }).port;
  return { url: `http://127.0.0.1:${n}/api`, porta: n, chiudi: () => new Promise((ok) => { s.closeAllConnections(); s.close(() => { c.chiudi(); ok(); }); }) };
}
/** scritte tagliate, fuori dallo schermo o una sopra all'altra */
export const scritteMale = (g: Page, dove: string): Promise<string[]> => g.evaluate((sel) => {
  const male: string[] = [], W = innerWidth, H = innerHeight, box: { s: string; r: DOMRect; e: Element }[] = [];
  // quello che si sta ancora muovendo si guarda quando è arrivato
  const mosse = document.getAnimations().filter((a) => a.playState === 'running' && a.currentTime !== null && (a.effect!.getComputedTiming().progress ?? 1) < 1).map((a) => (a.effect as KeyframeEffect).target!).filter(Boolean);
  for (const e of document.querySelectorAll(`${sel} *`)) {
    const s = [...e.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent!.trim()).join(' ').trim(), st = getComputedStyle(e);
    if (!s || mosse.some((m) => m.contains(e)) || st.visibility === 'hidden' || st.display === 'none' || +st.opacity < 0.05 || !(e as HTMLElement).offsetParent && st.position !== 'fixed') continue;
    const q = document.createRange(); q.selectNodeContents(e); const R = q.getBoundingClientRect(), vuoto = Math.max(0, ((q.getClientRects()[0]?.height ?? 0) - parseFloat(st.fontSize)) / 2), r = new DOMRect(R.x, R.y + vuoto, R.width, Math.max(0, R.height - vuoto * 2)), corre = e.closest('.scorre, .schede, .menu, .pausa, .fine, .livelli');
    if (!r.width || !r.height) continue;
    if (r.left < -1 || r.right > W + 1) { if (!e.closest('.schede')) male.push(`fuori di lato: "${s.slice(0, 50)}" ${Math.round(r.left)}..${Math.round(r.right)} su ${W}`); }
    if (!corre && (r.top < -1 || r.bottom > H + 1)) male.push(`fuori in altezza: "${s.slice(0, 50)}" ${Math.round(r.top)}..${Math.round(r.bottom)} su ${H}`);
    if (st.overflow !== 'visible' && e.scrollWidth > e.clientWidth + 2) male.push(`tagliata: "${s.slice(0, 50)}"`);
    if (e.closest('button') && (r.right > e.closest('button')!.getBoundingClientRect().right + 2 || r.left < e.closest('button')!.getBoundingClientRect().left - 2)) male.push(`esce dal pulsante: "${s.slice(0, 50)}"`);
    if (r.top < H && r.bottom > 0) box.push({ s, r, e });
  }
  for (let i = 0; i < box.length; i++) for (let j = i + 1; j < box.length; j++) {
    const a = box[i], b = box[j]; if (a.e.contains(b.e) || b.e.contains(a.e)) continue;
    const w = Math.min(a.r.right, b.r.right) - Math.max(a.r.left, b.r.left), h = Math.min(a.r.bottom, b.r.bottom) - Math.max(a.r.top, b.r.top);
    if (w > 6 && h > Math.min(a.r.height, b.r.height) * 0.45) { const x = Math.max(a.r.left, b.r.left) + w / 2, y = Math.max(a.r.top, b.r.top) + h / 2, su = document.elementFromPoint(x, y); if (su && (a.e.contains(su) || b.e.contains(su) || su.contains(a.e) && su.contains(b.e))) male.push(`una sull'altra: "${a.s.slice(0, 30)}" e "${b.s.slice(0, 30)}"`); }
  }
  return male.map((m) => m.replace(/[\d.,]*\d/g, '#'));
}, dove);

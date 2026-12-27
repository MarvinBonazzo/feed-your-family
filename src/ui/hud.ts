/** Quello che si legge correndo: vestiti addosso, punti, strada, nomi delle mosse. Tutto in alto, nel cielo, dove non ci sono ostacoli. */
import { CAPI, type Capo, type Mossa } from '../gioco/regole';
import type { CapoVestito, Sesso } from '../vista/vestiti/atlante';
import { miniatura } from '../vista/vestiti/miniature';
import { con, numero, t } from '../testi';
import { cuoricino, disegno, el, iconcina } from './base';

const TINTE: Partial<Record<Mossa, string>> = { schivata: '#3f63c4', parkour: '#ff5a1f', tetto: '#ff5a1f', rimbalzo: '#ff5a1f', scivolata: '#2f9a5f', spinta: '#7b4fb0', laterale: '#e2334a', volante: '#e2334a', atterramento: '#2f9a5f', picchiata: '#3f63c4', trampolino: '#e2334a', involo: '#3f63c4' };
export type Lezione = 'lato' | 'su' | 'giu' | 'calcio';
export class Hud {
  readonly radice = document.getElementById('hud')!;
  private capi = new Map<Capo, HTMLElement>();
  private conto = el('span');
  private sotto = el('small');
  private barra = el('i');
  private strada = el('div', { c: 'strada' }, disegno(1200, 28, (p, w) => { p.linea([[4, 15], [w - 40, 14]], { w: 5, trema: 2.5 }); }, 6), this.barra);
  private grido = el('div', { c: 'grido', hidden: true });
  private gran = el('div', { c: 'gran', hidden: true });
  private lezione = el('div', { c: 'lezione', hidden: true });
  private dice = el('div', { c: 'dice', hidden: true, 'aria-live': 'polite' });
  private fps = el('div', { c: 'fps', hidden: true });
  private barraM: HTMLElement | null = null;
  private tG = 0;
  private tGran = 0;
  private codaGran: string[] = [];
  private visti = -1;
  private qualeLez: Lezione | '' = '';
  constructor(pausa: () => void) {
    const b = el('button', { c: 'b icona pausa-b', type: 'button', 'aria-label': t().pausa, onclick: pausa, tabIndex: -1 }, iconcina('pausa'));
    const a = el('div', { c: 'addosso' });
    for (const c of CAPI) { const s = el('span'); this.capi.set(c, s); a.append(s); }
    const cuore = cuoricino(); cuore.style.cssText = 'position:absolute;right:0;top:-7px;width:28px;height:28px'; this.strada.append(cuore);
    this.radice.replaceChildren(el('div', { c: 'alto' }, a, el('div', { c: 'conto' }, this.conto, this.sotto), b), this.strada, this.grido, this.gran, this.lezione, this.dice, this.fps);
  }
  prepara(capi: Record<Capo, CapoVestito>, sesso: Sesso, infinita: boolean): void {
    for (const c of CAPI) { const s = this.capi.get(c)!; s.className = ''; const x = disegno(64, 64, (p) => { p.linea([[12, 12], [52, 52]], { w: 9, c: '#e2334a' }).linea([[53, 10], [10, 54]], { w: 9, c: '#e2334a' }); }, 3); x.className = 'x'; s.replaceChildren(miniatura(capi[c], sesso, 84), x); }
    this.strada.hidden = infinita;
    this.sotto.textContent = '';
    this.grido.hidden = this.gran.hidden = this.lezione.hidden = this.dice.hidden = true;
    this.codaGran = []; this.tG = this.tGran = 0; this.visti = -1; this.qualeLez = '';
    this.punti(0);
  }
  mostra(si: boolean): void { this.radice.hidden = !si; }
  punti(n: number): void { if (n !== this.visti) { this.visti = n; this.conto.textContent = numero(n); } }
  avanti(u: number, m: number | null): void { this.barra.style.transform = `scaleX(${Math.min(1, u) * 0.965})`; if (m !== null) this.sotto.textContent = `${numero(m)} ${t().metri}`; }
  perso(c: Capo): void { this.capi.get(c)!.className = 'via'; }
  ripreso(c: Capo): void { this.capi.get(c)!.className = 'torna'; }
  mossa(m: Mossa, punti: number, molt: number, rischio: number): void {
    const s = el('div', { c: 'colpetto' }, el('span', { c: 'mossa' }, m === 'schivata' && rischio > 1.6 ? t().pelo : t().mosse[m], el('span', { c: 'piu' }, `+${numero(punti)}`)));
    (s.firstChild as HTMLElement).style.color = TINTE[m] ?? '';
    this.barraM = el('i');
    if (molt > 1) s.append(el('span', { c: 'molt' }, `×${molt.toLocaleString(undefined, { maximumFractionDigits: 1 })}`, this.barraM));
    this.grido.replaceChildren(s);
    this.grido.hidden = false;
    this.tG = 1.5;
  }
  combo(nome: string, punti = 0): void { this.codaGran.push(punti ? `${nome}|+${numero(punti)}` : nome); if (this.tGran <= 0) this.prossima(); }
  private prossima(): void { const n = this.codaGran.shift(); if (!n) { this.gran.hidden = true; return; } const [a, b] = n.split('|'); this.gran.replaceChildren(el('span', {}, a, b ? el('b', {}, b) : '')); this.gran.hidden = false; this.grido.hidden = true; this.tGran = 1.15; }
  /** `resta`: quanto manca alla fine della combo, 0..1 */
  passo(dt: number, resta: number): void {
    if (this.tGran > 0 && (this.tGran -= dt) <= 0) this.prossima();
    if (this.tG > 0 && (this.tG -= dt) <= 0 && resta <= 0) this.grido.hidden = true;
    if (this.tG <= 0 && resta <= 0) this.grido.hidden = true;
    if (this.barraM) this.barraM.style.transform = `scaleX(${resta})`;
  }
  finecombo(): void { this.tG = Math.min(this.tG, 0.5); }
  insegna(l: Lezione | null, dito: boolean): void {
    const k = l ?? '';
    if (k === this.qualeLez) return;
    this.qualeLez = k;
    this.lezione.hidden = !l;
    if (!l) return;
    const T = dito ? t().lezDito[l] : t().lez[l];
    const tasti = l === 'lato' ? ['A', 'D'] : l === 'giu' ? ['S'] : [t().spazio];
    this.lezione.replaceChildren(el('div', { c: 'cosa' }, T), dito ? this.gesto(l) : el('div', { c: 'tasti' }, ...tasti.map((x) => el('kbd', {}, x))));
  }
  private gesto(l: Lezione): HTMLCanvasElement {
    return disegno(240, 240, (p) => {
      p.tondo(120, 120, 34, 34, { w: 12 }).tondo(120, 120, 15, 15, { w: 9 });
      const f = (dx: number, dy: number): void => { const a = [120 + dx * 48, 120 + dy * 48] as const, b = [120 + dx * 106, 120 + dy * 106] as const, n = [-dy, dx] as const; p.linea([a, b], { w: 16, c: '#ff5a1f' }).linea([[b[0] - dx * 28 + n[0] * 26, b[1] - dy * 28 + n[1] * 26], b, [b[0] - dx * 28 - n[0] * 26, b[1] - dy * 28 - n[1] * 26]], { w: 16, c: '#ff5a1f' }); };
      if (l === 'lato') { f(-1, 0); f(1, 0); } else f(0, l === 'giu' ? 1 : -1);
    }, 5);
  }
  parla(s: string | null, amata = false): void { this.dice.hidden = !s; if (s) { this.dice.textContent = s; this.dice.className = amata ? 'dice amata' : 'dice'; } }
  misura(s: string): void { this.fps.hidden = false; this.fps.textContent = s; }
  avviso(modello: string, c: Capo, sesso: Sesso): void { this.combo(con(modello, { x: (sesso === 'f' ? t().capiF : t().capi)[c] })); }
}

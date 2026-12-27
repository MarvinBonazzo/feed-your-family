/** Quello che si legge in volo: vita, barra dei poteri, punti, combo, carte, pensieri, lezione. Sta in alto e in basso, mai sulla strada. */
import type { CartaId } from '../gioco/poteri';
import { FUSIONI, GRADI } from '../gioco/poteri';
import type { Azione } from '../gioco/regole';
import { VOLO } from '../gioco/regole';
import type { Volo } from '../gioco/volo';
import { TINTE } from '../vista/poteri_addosso';
import { Penna, type P } from '../vista/penna';
import { con, numero, t } from '../testi';
import { el, iconcina } from './base';
import { potere, vermino } from './icone';

export type Lezione = 'muovi' | 'vermi' | 'schiva' | 'casa' | 'bravo' | '';
const N = '#17151a', ROSSO = '#e2334a', ROSA = '#ff8fa8';
const pp = (...n: number[]): P[] => { const o: P[] = []; for (let i = 0; i < n.length; i += 2) o.push([n[i], n[i + 1]]); return o; };
export class Hud {
  private r = document.getElementById('hud')!;
  private vita = el('canvas', { width: 420, height: 84, 'aria-hidden': 'true' });
  private barra = el('canvas', { width: 520, height: 84, 'aria-hidden': 'true' });
  private punti = el('b', {}, '0');
  private molt = el('span', { c: 'molt' }, '×1');
  private vermi = el('span', {}, '0');
  private combo = el('div', { c: 'combo-nome', 'aria-live': 'off' });
  private pensiero = el('p', { c: 'pensiero', role: 'status' });
  private carte = el('div', { c: 'carte', hidden: true });
  private lez = el('div', { c: 'lezione', hidden: true });
  private poteri = el('div', { c: 'poteri' });
  private conta = 0;
  private quadro = -1;
  private vistaV = 100;
  private vistaB = 0;
  private lampoV = 0;
  private lampoB = 0;
  private lezioneOra: Lezione = '';
  private carteOra = '';
  private tCombo = 0;
  private prima = { m: '', v: -1, p: '' };
  constructor(pausa: () => void, private scegli: (a: Azione) => void) {
    this.r.replaceChildren(
      el('div', { c: 'alto' },
        el('div', { c: 'sx' }, el('div', { c: 'vita', role: 'img', 'aria-label': t().fine.vita }, this.vita), this.poteri),
        el('div', { c: 'cx' }, el('div', { c: 'barra' }, this.barra)),
        el('div', { c: 'dx' }, el('div', { c: 'punti' }, this.punti, this.molt), el('div', { c: 'vermi' }, vermino(56), this.vermi)),
        el('button', { c: 'b icona pausa-b', type: 'button', 'aria-label': t().hud.pausa, onclick: pausa }, iconcina('pausa'))),
      this.combo, this.lez, this.carte, this.pensiero);
  }
  mostra(si: boolean): void { this.r.hidden = !si; if (!si) this.pulisci(); }
  pulisci(): void { this.combo.textContent = ''; this.pensa(null); this.lezione(''); this.chiudiCarte(); }
  nuova(): void { this.conta = 0; this.vistaV = 100; this.vistaB = 0; this.lampoV = this.lampoB = 0; this.prima = { m: '', v: -1, p: '' }; this.poteri.replaceChildren(); this.pulisci(); this.r.classList.remove('finito'); }
  /** a casa o accartocciati: restano solo le cose che servono */
  finito(): void { this.r.classList.add('finito'); this.chiudiCarte(); this.combo.textContent = ''; }

  aggiorna(c: Volo, dt: number, quadro: number): void {
    // i punti corrono dietro a quelli veri
    this.conta += (c.punti - this.conta) * Math.min(1, dt * 9); if (c.punti - this.conta < 3) this.conta = c.punti;
    const p = numero(this.conta); if (p !== this.prima.p) { this.punti.textContent = p; this.prima.p = p; }
    const m = `×${(Math.floor(c.molt * 10) / 10).toLocaleString(document.documentElement.lang)}`; if (m !== this.prima.m) { this.molt.textContent = m; this.molt.style.setProperty('--k', String(Math.min(1, (c.molt - 1) / 6))); this.scatta(this.molt); this.prima.m = m; }
    if (c.vermi !== this.prima.v) { this.vermi.textContent = numero(c.vermi); if (c.vermi > this.prima.v) this.scatta(this.vermi); this.prima.v = c.vermi; }
    this.molt.style.setProperty('--resta', String(c.resta));
    this.vistaV += (c.vita - this.vistaV) * Math.min(1, dt * 7); this.vistaB += (Math.min(1, c.barra / c.piena) - this.vistaB) * Math.min(1, dt * 8);
    this.lampoV = Math.max(0, this.lampoV - dt * 1.6); this.lampoB = Math.max(0, this.lampoB - dt * 2);
    if (quadro !== this.quadro) { this.quadro = quadro; this.disegnaVita(c, quadro % 3); this.disegnaBarra(quadro % 3); }
    if (this.tCombo > 0 && (this.tCombo -= dt) <= 0) this.combo.replaceChildren();
    if (c.stato === 'scelta') this.mostraCarte(c); else if (this.carteOra) this.chiudiCarte();
  }
  private scatta(e: HTMLElement): void { e.classList.remove('scatta'); void e.offsetWidth; e.classList.add('scatta'); }
  colpo(): void { this.lampoV = 1; this.scatta(this.vita); }
  cura(): void { this.lampoV = -1; this.scatta(this.vita); }
  preso(): void { this.lampoB = Math.min(1, this.lampoB + 0.5); }

  /** una striscia storta riempita a pennarello, con un cuore davanti */
  private disegnaVita(c: Volo, seme: number): void {
    const x = this.vita.getContext('2d')!; x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, 420, 84);
    const p = new Penna(x, 21 + seme, 7, N, 1.5), u = Math.max(0, this.vistaV / VOLO.vita), poca = u < 0.36, W = 306, b = this.lampoV > 0.5 && seme % 2 ? 6 : 0;
    p.linea(pp(84, 24 + b, 84 + W, 21, 86 + W, 63, 86, 66 + b), { w: 17, c: '#ffffff', chiuso: true, trema: 0 }); p.pieno(pp(84, 24 + b, 84 + W, 21, 86 + W, 63, 86, 66 + b), '#ffffff');
    const l = W * u; if (l > 3) { const col = this.lampoV < 0 ? '#3aa66a' : poca ? ROSSO : '#ff6f52'; p.pieno(pp(88, 27 + b, 84 + l, 25, 84 + l - 6, 45, 85 + l, 61, 88, 62 + b), col); x.globalAlpha = 0.25; for (let i = 0; i < l - 14; i += 17) p.linea(pp(94 + i, 60, 106 + i, 28), { w: 4, c: '#ffffff' }); x.globalAlpha = 1; }
    p.linea(pp(84, 24 + b, 84 + W, 21, 86 + W, 63, 86, 66 + b), { w: 7, chiuso: true });
    // tacche: più o meno un colpo l'una
    for (let i = 1; i < 5; i++) p.linea(pp(84 + (W * i) / 5, 54, 84 + (W * i) / 5, 63), { w: 4 });
    const k = poca ? 1.05 + 0.09 * (seme % 2) : 1, X = (n: number): number => 46 + (n - 32) * k, Y = (n: number): number => 44 + (n - 34) * k, q = ([[32, 60], [5, 34], [8, 15], [22, 10], [32, 23], [42, 10], [56, 15], [59, 34]] as P[]).map(([a, d]) => [X(a), Y(d)] as P);
    p.linea(q, { w: 17, c: '#ffffff', chiuso: true, trema: 0 }); p.forma(q, ROSSO, { piatto: true, morbido: true, w: 7 });
    if (c.scudo) p.arco(46, 43, 37, 35, -0.6, 3.75, { w: 6, c: TINTE.scudo });
  }
  /** un verme lungo che si riempie: quando è pieno si sceglie */
  private disegnaBarra(seme: number): void {
    const x = this.barra.getContext('2d')!; x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, 520, 84);
    const p = new Penna(x, 31 + seme, 7, N, 0.8), t0 = performance.now() / 420, q = (a: number, b: number): P[] => { const v: P[] = []; for (let i = 0; i <= 24; i++) { const u = a + (b - a) * (i / 24); v.push([30 + u * 460, 44 + Math.sin(u * 15 + t0) * 11]); } return v; };
    p.linea(q(0, 1), { w: 46, c: '#ffffff', trema: 0 }); p.linea(q(0, 1), { w: 36, trema: 0.6 }); p.linea(q(0, 1), { w: 25, c: '#fdf3f3', trema: 0 });
    if (this.vistaB > 0.02) p.linea(q(0, this.vistaB), { w: 25, c: this.lampoB > 0.3 ? '#ff6f92' : ROSA, trema: 0 });
    for (let i = 1; i < 12; i++) { const [a, b] = q(i / 12, i / 12)[0]; p.linea(pp(a, b - 11, a + 2, b + 11), { w: 3, c: '#d9617d', alfa: i / 12 < this.vistaB ? 0.7 : 0.25 }); }
    const [a, b] = q(1, 1)[0]; p.pieno(p.giro(a - 2, b - 5, 7), '#ffffff'); p.pieno(p.giro(a + (this.vistaB > 0.85 ? 2 : 0), b - 5, 3.6), N);
  }

  // ---------------------------------------------------------------- combo
  nomeCombo(id: string, punti: number, nuova: boolean): void {
    this.tCombo = 1.7;
    this.combo.replaceChildren(el('span', {}, t().combo[id] ?? id, el('b', {}, ` +${numero(punti)}`), nuova ? el('i', {}, t().hud.nuovo) : null));
  }

  // ---------------------------------------------------------------- carte
  private mostraCarte(c: Volo): void {
    const T = t().hud, chi = `${c.carte.join()}/${document.documentElement.lang}`;
    if (this.carteOra !== chi) {
      this.carteOra = chi; this.r.classList.add('sceglie');
      const dito = matchMedia('(pointer: coarse)').matches;
      this.carte.replaceChildren(el('div', { c: 'titolo' }, T.scegli), el('div', { c: 'fila' }, ...c.carte.map((id, i) => {
        const g = (c.gradi[id] ?? 0) + 1, f = id in FUSIONI, b = el('button', { c: `carta ${f ? 'fusa' : ''}`, type: 'button', onpointerdown: (e: Event) => { e.preventDefault(); e.stopPropagation(); this.scegli((['uno', 'due', 'tre'] as const)[i]); } },
          potere(id), el('b', {}, t().poteri[id][0]), el('span', { c: 'cosa' }, t().poteri[id][1]), el('span', { c: 'grado' }, f ? T.fusione : g === 1 ? T.nuovo : con(T.grado, { n: g }), f ? null : el('i', {}, '●'.repeat(g) + '○'.repeat(GRADI - g))));
        b.style.setProperty('--c', TINTE[id]); return b;
      })), el('div', { c: 'tempo' }, el('i')), el('div', { c: 'come' }, dito ? T.scegliDito : T.scegliTasti));
      this.carte.hidden = false;
    }
    [...this.carte.querySelectorAll('.carta')].forEach((e, i) => e.classList.toggle('qui', i === c.quale));
    (this.carte.querySelector('.tempo i') as HTMLElement).style.transform = `scaleX(${Math.max(0, c.tScelta / VOLO.scelta)})`;
  }
  private chiudiCarte(): void { this.carteOra = ''; this.carte.hidden = true; this.carte.replaceChildren(); this.r.classList.remove('sceglie'); }
  /** i poteri che si hanno, piccoli, sotto alla vita */
  haPoteri(g: Partial<Record<CartaId, number>>): void {
    const usati = new Set<string>(Object.keys(FUSIONI).filter((f) => g[f as CartaId]).flatMap((f) => [...FUSIONI[f as keyof typeof FUSIONI]]));
    this.poteri.replaceChildren(...(Object.keys(g) as CartaId[]).filter((id) => !usati.has(id)).map((id) => { const e = el('span', { c: id in FUSIONI ? 'fuso' : '' }, potere(id, 72), id in FUSIONI ? null : el('i', {}, '●'.repeat(g[id]!))); e.style.setProperty('--c', TINTE[id]); return e; }));
  }

  // ---------------------------------------------------------------- pensieri
  pensa(s: string | null): void {
    if (s === null) { this.pensiero.classList.remove('si'); return; }
    // parola per parola, come scritte adesso
    this.pensiero.replaceChildren(...s.split(' ').flatMap((w, i) => { const e = el('span', {}, w); e.style.animationDelay = `${i * 0.045}s`; return i ? [' ', e] : [e]; }));
    this.pensiero.classList.remove('si'); void this.pensiero.offsetWidth; this.pensiero.classList.add('si');
  }

  // ---------------------------------------------------------------- lezione
  lezione(l: Lezione, modo: 'tasti' | 'dito' = 'tasti'): void {
    if (l === this.lezioneOra) return;
    this.lezioneOra = l; this.lez.hidden = !l;
    if (!l) { this.lez.replaceChildren(); return; }
    const T = t().tutorial, tasti = el('div', { c: 'tasti' }, el('kbd', {}, 'A'), el('kbd', {}, '←'), el('kbd', {}, '→'), el('kbd', {}, 'D')), dito = el('div', { c: 'dito' }, el('i'));
    this.lez.replaceChildren(el('span', { c: 'cosa' }, l === 'muovi' ? (modo === 'dito' ? T.dito : T.tasti) : l === 'vermi' ? T.vermi : l === 'schiva' ? T.schiva : l === 'casa' ? T.vita : T.bravo), l === 'muovi' ? (modo === 'dito' ? dito : tasti) : '');
  }
}

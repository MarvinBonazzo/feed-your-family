/** Dai tasti e dalle dita alle quattro azioni. Il dito può restare sempre appoggiato: contano i suoi strappi, non le sue alzate. */
import type { Azione } from '../gioco/regole';

const TASTI: Record<string, Azione> = { KeyA: 'sx', ArrowLeft: 'sx', KeyD: 'dx', ArrowRight: 'dx', Space: 'su', KeyS: 'giu', ArrowDown: 'giu' };

/** Un dito, letto un punto per volta. Sta da solo per poterlo provare senza schermo. */
export class Dito {
  private ax = 0;
  private ay = 0;
  private px = 0;
  private py = 0;
  private pt = 0;
  private ultima: Azione | '' = '';
  private ultimaT = -1e9;
  private punta = 0;
  private pronto = true;
  constructor(public soglia: number) {}
  giu(x: number, y: number, t: number): void { this.ax = this.px = x; this.ay = this.py = y; this.pt = t; this.ultima = ''; this.pronto = true; this.punta = 0; }
  muove(x: number, y: number, t: number): Azione | null {
    const dx = x - this.px, dy = y - this.py, dt = Math.max(1, t - this.pt), v = Math.hypot(dx, dy) / dt;
    this.px = x;
    this.py = y;
    this.pt = t;
    this.punta = Math.max(this.punta * Math.exp(-dt / 160), v);
    if (this.ultima) {
      const o = this.ultima === 'sx' || this.ultima === 'dx', segno = this.ultima === 'sx' || this.ultima === 'su' ? -1 : 1, lungo = (o ? dx : dy) * segno, largo = Math.abs(o ? dy : dx);
      // finché continua lo stesso strappo non conta niente di nuovo: la partenza gli va dietro
      if (!this.pronto) {
        if (lungo > 0 && lungo >= largo) { this.ax = x; this.ay = y; }
        // riparte se il dito rallenta, torna indietro, o tira dritto da un po'
        if (v < this.punta * 0.3 || lungo < 0 || t - this.ultimaT > 230) { this.pronto = true; this.punta = v; if (lungo >= 0) { this.ax = x; this.ay = y; } }
      } else if (lungo < 0 && Math.sign(((o ? x - this.ax : y - this.ay)) * segno) > 0) { // cambia idea: si misura dal punto più lontano
        if (o) this.ax = x - dx; else this.ay = y - dy;
      }
    }
    const tx = x - this.ax, ty = y - this.ay, lx = Math.abs(tx), ly = Math.abs(ty);
    if (Math.max(lx, ly) < this.soglia) return null;
    const a: Azione = lx > ly ? (tx < 0 ? 'sx' : 'dx') : ty < 0 ? 'su' : 'giu';
    if (!this.pronto && a === this.ultima) return null;
    this.ax = x;
    this.ay = y;
    this.ultima = a;
    this.ultimaT = t;
    this.pronto = false;
    return a;
  }
}

export class Comandi {
  /** chi riceve le azioni; se manca, i comandi non fanno niente */
  su: ((a: Azione) => void) | null = null;
  pausa: (() => void) | null = null;
  /** ultimo modo usato: decide quali disegni mostrare nel tutorial */
  modo: 'tasti' | 'dito' = matchMedia('(pointer: coarse)').matches ? 'dito' : 'tasti';
  private dito = new Dito(30);
  private id: number | null = null;
  constructor(zona: HTMLElement) {
    window.addEventListener('keydown', (e) => {
      if (e.defaultPrevented || e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
      if ((e.code === 'Escape' || e.code === 'KeyP') && this.pausa && !(e.target as HTMLElement).closest?.('input')) { e.preventDefault(); this.pausa(); return; }
      const a = TASTI[e.code];
      if (!a || !this.su) return;
      e.preventDefault();
      this.modo = 'tasti';
      this.su(a);
    });
    // lo spazio e le frecce non devono scorrere la pagina
    window.addEventListener('keydown', (e) => { if (this.su && TASTI[e.code]) e.preventDefault(); }, { passive: false });
    const o = { passive: false } as const;
    zona.addEventListener('touchstart', (e) => {
      if (this.su) e.preventDefault();
      this.modo = 'dito';
      const t = e.changedTouches[0];
      // il dito nuovo comanda: chi alterna i pollici non resta fermo
      this.id = t.identifier;
      this.misura();
      this.dito.giu(t.clientX, t.clientY, e.timeStamp);
    }, o);
    zona.addEventListener('touchmove', (e) => {
      if (this.su) e.preventDefault();
      for (const t of Array.from(e.changedTouches)) {
        if (t.identifier !== this.id) continue;
        const a = this.dito.muove(t.clientX, t.clientY, e.timeStamp);
        if (a) this.su?.(a);
      }
    }, o);
    const fine = (e: TouchEvent): void => { if (this.su) e.preventDefault(); for (const t of Array.from(e.changedTouches)) if (t.identifier === this.id) this.id = null; };
    zona.addEventListener('touchend', fine, o);
    zona.addEventListener('touchcancel', fine, o);
    for (const n of ['gesturestart', 'gesturechange', 'contextmenu', 'dblclick'] as const) zona.addEventListener(n, (e) => e.preventDefault());
    this.misura();
    window.addEventListener('resize', () => this.misura());
  }
  private misura(): void { this.dito.soglia = Math.max(20, Math.min(46, Math.min(innerWidth, innerHeight) * 0.072)); }
  /** durante la corsa la pagina non deve muoversi, né tornare indietro */
  blocca(si: boolean): void { document.documentElement.classList.toggle('corsa', si); }
}

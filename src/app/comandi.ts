/** Dai tasti e dalle dita a due sole azioni: sinistra e destra. Il dito può restare sempre appoggiato; su e giù non contano niente. */
import type { Azione } from '../gioco/regole';

const TASTI: Record<string, Azione> = { KeyA: 'sx', ArrowLeft: 'sx', KeyD: 'dx', ArrowRight: 'dx' };
const CONFERMA = new Set(['Enter', 'NumpadEnter']);
/** tasti che farebbero scorrere o ricaricare la pagina mentre si vola */
const MUTI = new Set(['Space', 'ArrowUp', 'ArrowDown', 'KeyW', 'KeyS', 'PageUp', 'PageDown', 'Home', 'End', 'Backspace', 'F5']);
/** tenendo premuto: quanto si aspetta prima di ripartire, e ogni quanto si ripete, in millisecondi */
export const TENUTO = { prima: 250, poi: 165 } as const;

/** Un dito, letto un punto per volta. Sta da solo per poterlo provare senza schermo. */
export class Dito {
  private da = 0;
  /** il punto più lontano toccato da quando è partito */
  private estremo = 0;
  private ultima: Azione | '' = '';
  constructor(public soglia: number) {}
  giu(x: number): void { this.da = this.estremo = x; this.ultima = ''; }
  /** ogni strappo oltre la soglia è una corsia; poi si riparte da lì. Continuare nello stesso verso chiede un po' più di strada, tornare indietro un po' meno. */
  muove(x: number): Azione | null {
    const v = this.ultima === 'dx' ? 1 : this.ultima === 'sx' ? -1 : 0;
    if (v) {
      // chi cambia idea parte dal punto più lontano in cui è arrivato
      if ((x - this.estremo) * v > 0) this.estremo = x;
      if ((this.estremo - x) * v >= this.soglia * 0.85) return this.fatto(x, v > 0 ? 'sx' : 'dx');
      return (x - this.da) * v >= this.soglia * 1.45 ? this.fatto(x, this.ultima as Azione) : null;
    }
    const d = x - this.da;
    return Math.abs(d) < this.soglia ? null : this.fatto(x, d < 0 ? 'sx' : 'dx');
  }
  private fatto(x: number, a: Azione): Azione { this.da = this.estremo = x; this.ultima = a; return a; }
}

export class Comandi {
  /** chi riceve le azioni; se manca, i comandi non fanno niente */
  su: ((a: Azione) => void) | null = null;
  pausa: (() => void) | null = null;
  /** ultimo modo usato: decide quali disegni mostrare nel tutorial */
  modo: 'tasti' | 'dito' = matchMedia('(pointer: coarse)').matches ? 'dito' : 'tasti';
  private dito = new Dito(30);
  private id: number | null = null;
  private tenuti: { codice: string; a: Azione; poi: number }[] = [];
  constructor(zona: HTMLElement) {
    window.addEventListener('keydown', (e) => {
      if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey) return;
      if ((e.code === 'Escape' || e.code === 'KeyP') && !e.repeat && this.pausa && !(e.target as HTMLElement).closest?.('input')) { e.preventDefault(); this.pausa(); return; }
      if (!this.su) return;
      if (MUTI.has(e.code)) { e.preventDefault(); return; }
      if (CONFERMA.has(e.code)) { e.preventDefault(); if (!e.repeat) this.su('ok'); return; }
      const a = TASTI[e.code];
      if (!a) return;
      e.preventDefault();
      if (e.repeat || this.tenuti.some((t) => t.codice === e.code)) return;
      this.modo = 'tasti';
      this.tenuti.push({ codice: e.code, a, poi: performance.now() + TENUTO.prima });
      this.su(a);
    }, { passive: false });
    window.addEventListener('keyup', (e) => { this.tenuti = this.tenuti.filter((t) => t.codice !== e.code); });
    window.addEventListener('blur', () => { this.tenuti = []; this.id = null; });
    const o = { passive: false } as const;
    zona.addEventListener('touchstart', (e) => {
      if (this.su) e.preventDefault();
      this.modo = 'dito';
      // il dito nuovo comanda: chi alterna i pollici non resta fermo
      const t = e.changedTouches[0];
      this.id = t.identifier;
      this.misura();
      this.dito.giu(t.clientX);
    }, o);
    zona.addEventListener('touchmove', (e) => {
      if (this.su) e.preventDefault();
      for (const t of Array.from(e.changedTouches)) if (t.identifier === this.id) { const a = this.dito.muove(t.clientX); if (a) this.su?.(a); }
    }, o);
    const fine = (e: TouchEvent): void => { if (this.su) e.preventDefault(); for (const t of Array.from(e.changedTouches)) if (t.identifier === this.id) this.id = null; };
    zona.addEventListener('touchend', fine, o);
    zona.addEventListener('touchcancel', fine, o);
    for (const n of ['gesturestart', 'gesturechange', 'contextmenu', 'dblclick'] as const) zona.addEventListener(n, (e) => e.preventDefault());
    zona.addEventListener('wheel', (e) => { if (this.su) e.preventDefault(); }, o);
    this.misura();
    window.addEventListener('resize', () => this.misura());
    // "torna indietro" durante il volo mette in pausa invece di uscire
    window.addEventListener('popstate', () => { if (!this.bloccato) return; history.pushState({ volo: 1 }, ''); this.pausa?.(); });
  }
  /** chi tiene premuto continua a spostarsi, con un ritmo che si controlla; vince l'ultimo tasto */
  ripeti(ora = performance.now()): void {
    const t = this.tenuti[this.tenuti.length - 1];
    if (!t || !this.su || ora < t.poi) return;
    t.poi = ora + TENUTO.poi;
    this.su(t.a);
  }
  lascia(): void { this.tenuti = []; }
  private misura(): void { this.dito.soglia = Math.max(20, Math.min(44, Math.min(innerWidth, innerHeight) * 0.075)); }
  private bloccato = false;
  /** durante il volo la pagina non deve muoversi, né tornare indietro */
  blocca(si: boolean): void {
    document.documentElement.classList.toggle('volo', si);
    if (si && !this.bloccato && !(history.state as { volo?: number } | null)?.volo) history.pushState({ volo: 1 }, '');
    this.bloccato = si;
    if (!si) this.tenuti = [];
  }
}

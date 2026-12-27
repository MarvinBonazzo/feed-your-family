/**
 * Musica viva e rumori. Ogni ambiente ha un brano solo, fatto di otto strati che girano insieme dall'inizio alla fine: il gioco non cambia mai canzone,
 * alza e abbassa gli strati a tempo. Tutto parte al primo tocco, come vogliono i browser.
 */
import mappa from './effetti.json';
import tempi from './tempi.json';
import { dati } from '../app/memoria';

export type Effetto = keyof typeof mappa;
export type Brano = keyof typeof tempi;
export const STRATI = ['aria', 'basso', 'ritmo', 'luogo', 'arpeggio', 'tema', 'tensione', 'nido'] as const;
/** quanto conta ogni strato nel volume di tutti: gli arpeggi nascono sottili */
const PESI = [1.25, 0.88, 1, 1, 1.6, 1.3, 1, 1];
export type Giro = 'vento' | 'fuoco' | 'acqua' | 'rombo';
interface Tempo { giro: number; bpm: number; battute: number; strati: number; nota: number; scala: number[]; accordi: number[] }
const T = tempi as Record<Brano, Tempo>, BASE = import.meta.env.BASE_URL, BORDO = 0.2;
/** com'è messo il volo: da qui si decide cosa suona */
export interface Umore { /** 0..1: quanto è alta la combo */ combo: number; /** 0..1 */ vita: number; /** si sta scegliendo un potere, o il tempo è lento */ sospeso: boolean; nido: boolean; /** gran finale */ finale: number }
/** Quanto si sente ogni strato. Sta da sola per poterla provare senza audio. */
export function mistura(u: Umore, svuota: boolean): number[] {
  if (u.nido) return [0.5, 0, 0, 0, 0, 0, 0, 1];
  const c = Math.max(u.combo, u.finale * 0.75), paura = u.vita < 0.36 ? Math.min(1, (0.36 - u.vita) / 0.16) : 0, sale = (da: number, a: number): number => Math.max(0, Math.min(1, (c - da) / (a - da)));
  if (svuota) return [1, 0.12, 0, 0, 0, 0, paura, 0];
  const v = [1, 1, 0.4 + 0.6 * sale(0.02, 0.16), sale(0.1, 0.3), sale(0.3, 0.52), sale(0.55, 0.8), paura, 0];
  if (u.sospeso) return [1, 0.3, 0, 0.35, 0.5 * v[4], 0, paura * 0.6, 0];
  // con poca vita si svuota: resta il cuore
  return v.map((x, i) => (i === 0 || i >= 6 ? x : x * (1 - paura * [0, 0.35, 0.55, 0.3, 0.6, 0.7][i])));
}
interface Pezzo { brano: Brano; da: number; g: GainNode; strati: { g: GainNode; n: AudioBufferSourceNode; v: number }[] }

class Suono {
  c: AudioContext | null = null;
  private musica!: GainNode;
  private filtro!: BiquadFilterNode;
  private effetti!: GainNode;
  private sprite: AudioBuffer | null = null;
  private giri = new Map<Giro, GainNode>();
  private pronti = new Map<string, Promise<AudioBuffer | null>>();
  private pezzo: Pezzo | null = null;
  private vuole: Brano | '' = '';
  private umore: Umore = { combo: 0, vita: 1, sospeso: false, nido: false, finale: 0 };
  private vuotoFino = 0;
  private prossima = 0;
  private ultimi = new Map<string, number>();
  private abbassa = 1;
  private chiusa = 1;
  private scala = 0;
  /** la frequenza più alta che ha senso chiedere: metà dei campioni */
  private get su(): number { return this.c ? Math.min(20000, this.c.sampleRate * 0.49) : 20000; }

  /** da chiamare dentro a un tocco o a un tasto */
  sveglia(): void {
    if (this.c) { if (this.c.state !== 'running' && !document.hidden) void this.c.resume(); return; }
    const C = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!C) return;
    // sui telefoni bastano meno campioni: metà della memoria
    const poco = matchMedia('(pointer: coarse)').matches;
    let c: AudioContext;
    try { c = new C({ latencyHint: 'interactive', ...(poco ? { sampleRate: 32000 } : {}) }); } catch { c = new C(); }
    this.c = c;
    const fine = c.createDynamicsCompressor();
    fine.threshold.value = -9; fine.ratio.value = 6; fine.attack.value = 0.003; fine.release.value = 0.16;
    fine.connect(c.destination);
    const g = (): GainNode => { const x = c.createGain(); x.connect(fine); return x; };
    this.effetti = g(); this.musica = g();
    this.filtro = c.createBiquadFilter(); this.filtro.type = 'lowpass'; this.filtro.frequency.value = this.su; this.filtro.Q.value = 0.4; this.filtro.connect(this.musica);
    this.volumi();
    void this.prendi('effetti.mp3').then((b) => { this.sprite = b; });
    for (const f of ['vento', 'fuoco', 'acqua', 'rombo'] as const) void this.prendi(`${f}.mp3`).then((b) => { if (!b) return; const n = this.gira(b, b.duration - BORDO * 2), q = c.createGain(); q.gain.value = 0; n.connect(q); q.connect(this.effetti); n.start(0, BORDO); this.giri.set(f, q); });
    document.addEventListener('visibilitychange', () => { if (document.hidden) void c.suspend(); else void c.resume(); });
    if (this.vuole) { const v = this.vuole; this.vuole = ''; this.suona(v); }
  }
  volumi(): void {
    if (!this.c) return;
    const t = this.c.currentTime, v = dati.volumi;
    this.musica.gain.setTargetAtTime(v.musica * v.musica * 0.85 * this.abbassa, t, 0.12);
    this.effetti.gain.setTargetAtTime(v.effetti * v.effetti * 1.15, t, 0.02);
  }
  private prendi(f: string): Promise<AudioBuffer | null> {
    let p = this.pronti.get(f);
    if (!p) this.pronti.set(f, (p = fetch(`${BASE}audio/${f}`).then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(String(r.status))))).then((a) => this.c!.decodeAudioData(a)).catch(() => { this.pronti.delete(f); return null; })));
    return p;
  }
  private gira(b: AudioBuffer, lungo: number): AudioBufferSourceNode { const n = this.c!.createBufferSource(); n.buffer = b; n.loop = true; n.loopStart = BORDO; n.loopEnd = BORDO + lungo; return n; }

  // ---------------------------------------------------------------- musica
  /** cambia brano: se ne sta già suonando uno, il nuovo entra sulla sua prossima battuta e i due si passano il posto */
  suona(b: Brano): void {
    if (this.vuole === b) return;
    this.vuole = b;
    if (!this.c) return;
    void Promise.all(Array.from({ length: T[b].strati }, (_, i) => this.prendi(`musica/${b}${i}.mp3`))).then((vv) => {
      const c = this.c;
      if (this.vuole !== b || this.pezzo?.brano === b || !c) return;
      const vecchio = this.pezzo, t = vecchio ? this.battuta(vecchio, 1) : c.currentTime + 0.06, passa = vecchio ? (60 / T[b].bpm) * 4 : 0.05, g = c.createGain();
      g.gain.setValueAtTime(vecchio ? 0 : 1, c.currentTime); g.gain.setValueAtTime(vecchio ? 0 : 1, t); g.gain.linearRampToValueAtTime(1, t + passa); g.connect(this.filtro);
      this.pezzo = { brano: b, da: t, g, strati: vv.map((x, i) => { const q = c.createGain(), v = i === 0 ? 1 : 0; q.gain.value = v * PESI[i]; q.connect(g); const n = x ? this.gira(x, T[b].giro) : c.createBufferSource(); n.connect(q); n.start(t, BORDO); return { g: q, n, v }; }) };
      if (vecchio) this.congeda(vecchio, t, passa);
      this.prossima = 0; this.vuotoFino = 0;
      this.aggiusta(0.08);
      // la memoria dei telefoni è corta: restano pronti solo i brani che servono
      for (const k of [...this.pronti.keys()]) if (k.startsWith('musica/') && !k.startsWith(`musica/${b}`) && !(vecchio && k.startsWith(`musica/${vecchio.brano}`)) && !k.startsWith('musica/menu') && !k.startsWith(`musica/${this.dopo}`)) this.pronti.delete(k);
    });
  }
  private congeda(p: Pezzo, t: number, passa: number): void { p.g.gain.cancelScheduledValues(t); p.g.gain.setValueAtTime(1, t); p.g.gain.linearRampToValueAtTime(0, t + passa); for (const s of p.strati) try { s.n.stop(t + passa + 0.1); } catch { /* non era partito */ } }
  private dopo = '-';
  /** scarica un brano prima che serva */
  precarica(b: Brano): void { this.dopo = b; if (this.c) for (let i = 0; i < T[b].strati; i++) void this.prendi(`musica/${b}${i}.mp3`); }
  /** quando comincia la prossima battuta (o mezza, o quarto) */
  private battuta(p: Pezzo, parti = 1): number { const c = this.c!, q = ((60 / T[p.brano].bpm) * 4) / parti, u = Math.max(0, c.currentTime + 0.03 - p.da); return p.da + Math.ceil(u / q) * q; }
  /** com'è messo il volo adesso: gli strati si spostano, ma solo quando cade il quarto giusto */
  senti(u: Umore): void {
    this.umore = u;
    const { c, pezzo } = this;
    if (!c || !pezzo || pezzo.brano === 'menu' || c.currentTime < this.prossima) return;
    // si guarda a ogni mezza battuta
    this.prossima = this.battuta(pezzo, 2) + 0.02;
    this.aggiusta(0.22);
  }
  private aggiusta(k: number): void {
    const { c, pezzo } = this;
    if (!c || !pezzo || pezzo.brano === 'menu') return;
    const t = this.battuta(pezzo, u8(k)), v = mistura(this.umore, t < this.vuotoFino);
    pezzo.strati.forEach((s, i) => { if (Math.abs(s.v - v[i]) < 0.02) return; s.v = v[i]; s.g.gain.setTargetAtTime(v[i] * PESI[i], t, k); });
    const chiusa = this.umore.nido ? 1 : this.umore.sospeso ? 0.12 : this.umore.vita < 0.36 ? 0.2 : 1;
    if (chiusa !== this.chiusa) { this.chiusa = chiusa; this.filtro.frequency.setTargetAtTime(this.su * chiusa ** 1.4, c.currentTime, 0.25); }
  }
  /** dopo un colpo la musica si svuota di botto, e riparte dalla battuta dopo */
  svuota(): void {
    const { c, pezzo } = this;
    if (!c || !pezzo || pezzo.brano === 'menu') return;
    const v = mistura(this.umore, true), t = c.currentTime;
    pezzo.strati.forEach((s, i) => { s.v = v[i]; s.g.gain.cancelScheduledValues(t); s.g.gain.setTargetAtTime(v[i] * PESI[i], t, 0.018); });
    this.vuotoFino = this.battuta(pezzo, 1) + (60 / T[pezzo.brano].bpm) * 2;
    const f = this.filtro.frequency; f.cancelScheduledValues(t); f.setValueAtTime(700, t); f.exponentialRampToValueAtTime(this.su * this.chiusa ** 1.4, t + 1.3);
    this.prossima = 0;
  }
  zitto(sec = 0.6): void { this.vuole = ''; const { c, pezzo } = this; if (c && pezzo) this.congeda(pezzo, c.currentTime + 0.01, sec); this.pezzo = null; }
  /** la musica si fa da parte: pausa */
  piano(k: number): void { if (this.abbassa === k) return; this.abbassa = k; this.volumi(); }
  /** per le prove: a che volume è ogni strato, e quanto sono sfasati fra loro */
  stato(): { brano: string; strati: number[]; insieme: boolean; tempo: number } { const p = this.pezzo; return { brano: p?.brano ?? '', strati: p?.strati.map((s) => s.v) ?? [], insieme: !!p && p.strati.every((s) => s.n.buffer !== null && s.n.loopEnd === p.strati[0].n.loopEnd && s.n.loopStart === BORDO), tempo: p && this.c ? this.c.currentTime - p.da : 0 }; }

  // ---------------------------------------------------------------- rumori
  fai(e: Effetto, vol = 1, o: { tono?: number; lato?: number; tra?: number; quando?: number; fermo?: boolean } = {}): void {
    const { c, sprite } = this;
    if (!c || !sprite || c.state !== 'running') return;
    const ora = c.currentTime + (o.quando ?? 0);
    if (ora - (this.ultimi.get(e) ?? -9) < (o.tra ?? 0.035)) return;
    this.ultimi.set(e, ora);
    const v = mappa[e], [da, dura] = v[Math.floor(Math.random() * v.length)], n = c.createBufferSource(), g = c.createGain();
    n.buffer = sprite;
    n.playbackRate.value = (o.tono ?? 1) * (o.fermo ? 1 : 0.96 + Math.random() * 0.08);
    g.gain.value = vol;
    n.connect(g);
    if (o.lato && c.createStereoPanner) { const p = c.createStereoPanner(); p.pan.value = Math.max(-1, Math.min(1, o.lato)); g.connect(p); p.connect(this.effetti); } else g.connect(this.effetti);
    n.start(ora, da, dura + 0.02);
  }
  /** Una nota in accordo con quello che la musica suona adesso: `g` = gradini sopra alla fondamentale dell'accordo. */
  nota(g: number, vol = 0.5, o: { su?: boolean; quando?: number; lato?: number } = {}): void {
    const { c, pezzo } = this, q = T[pezzo?.brano ?? 'menu'], passo = pezzo && c ? Math.floor(Math.max(0, c.currentTime + (o.quando ?? 0) - pezzo.da) / ((60 / q.bpm) * 4)) : 0, a = q.accordi[passo % q.accordi.length], n = a + g, l = q.scala.length, base = q.nota + 12 * Math.ceil((64 - q.nota) / 12), m = base + 12 * Math.floor(n / l) + q.scala[((n % l) + l) % l];
    this.fai(o.su ? 'nota_su' : 'nota', vol, { tono: 2 ** ((m - 69) / 12), fermo: true, tra: 0, quando: o.quando, lato: o.lato });
  }
  /** un verme dopo l'altro la nota sale, poi ricomincia un'ottava sotto */
  verme(serie: number): void { const g = [0, 2, 4, 7, 9, 11, 14]; this.scala = (serie - 1) % 14; const k = this.scala; this.nota(g[k % 7] + (k >= 7 ? 2 : 0), 0.34 + 0.02 * k, { su: k % 7 === 6 }); this.fai('becca', 0.22, { tra: 0.09 }); }
  /** tre o più note insieme, una dietro l'altra */
  accordo(gradi: readonly number[], vol = 0.4, passo = 0.06): void { gradi.forEach((g, i) => this.nota(g, vol, { su: i === gradi.length - 1, quando: i * passo })); }
  /** i rumori che durano: vento, fuoco, acqua, rombo */
  sotto(q: Giro, k: number): void { const g = this.giri.get(q); if (this.c && g) g.gain.setTargetAtTime(k, this.c.currentTime, 0.2); }
}
/** a che pezzo di battuta ci si aggancia: chi cambia piano aspetta la mezza, chi cambia in fretta il quarto */
const u8 = (k: number): number => (k > 0.2 ? 2 : 4);
export const suono = new Suono();

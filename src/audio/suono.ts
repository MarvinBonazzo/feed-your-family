/** Musica a strati, rumori, voci. Tutto parte al primo tocco, come vogliono i browser, e si regola con tre volumi separati. */
import mappa from './effetti.json';
import tempi from './tempi.json';
import { dati } from '../app/memoria';

export type Effetto = keyof typeof mappa;
export type Brano = keyof typeof tempi;
const BASE = import.meta.env.BASE_URL, BORDO = 0.2;
const pronti = new Map<string, Promise<AudioBuffer | null>>();
class Suono {
  c: AudioContext | null = null;
  private musica!: GainNode;
  private filtro!: BiquadFilterNode;
  private effetti!: GainNode;
  private voci!: GainNode;
  private telefono!: BiquadFilterNode;
  private strati: { g: GainNode; n: AudioBufferSourceNode }[] = [];
  private brano: Brano | '' = '';
  private vuole: Brano | '' = '';
  private una: AudioBufferSourceNode | null = null;
  private sprite: AudioBuffer | null = null;
  private ventoG: GainNode | null = null;
  private voce: AudioBufferSourceNode | null = null;
  private ultimi = new Map<string, number>();
  private abbassa = 1;
  private livello = 0;

  /** da chiamare dentro a un tocco o a un tasto */
  sveglia(): void {
    if (this.c) { if (this.c.state !== 'running' && !document.hidden) void this.c.resume(); return; }
    const C = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!C) return;
    const c = (this.c = new C({ latencyHint: 'interactive' })), fine = c.createDynamicsCompressor();
    fine.threshold.value = -9; fine.ratio.value = 6; fine.attack.value = 0.003; fine.release.value = 0.16;
    fine.connect(c.destination);
    const g = (): GainNode => { const x = c.createGain(); x.connect(fine); return x; };
    this.effetti = g(); this.voci = g(); this.musica = g();
    this.filtro = c.createBiquadFilter(); this.filtro.type = 'lowpass'; this.filtro.frequency.value = 20000; this.filtro.connect(this.musica);
    this.telefono = c.createBiquadFilter(); this.telefono.type = 'bandpass'; this.telefono.frequency.value = 1350; this.telefono.Q.value = 0.75;
    const t = c.createGain(); t.gain.value = 1.9; this.telefono.connect(t); t.connect(this.voci);
    this.volumi();
    void this.prendi('effetti.mp3').then((b) => { this.sprite = b; });
    void this.prendi('vento.mp3').then((b) => { if (!b) return; const n = this.gira(b, b.duration - BORDO * 2), q = (this.ventoG = c.createGain()); q.gain.value = 0; n.connect(q); q.connect(this.effetti); n.start(0, BORDO); });
    document.addEventListener('visibilitychange', () => { if (document.hidden) void c.suspend(); else void c.resume(); });
    if (this.vuole) { const v = this.vuole; this.vuole = ''; this.suona(v); }
  }
  volumi(): void {
    if (!this.c) return;
    const t = this.c.currentTime, v = dati.volumi;
    this.musica.gain.setTargetAtTime(v.musica * v.musica * 0.62 * this.abbassa, t, 0.12);
    this.effetti.gain.setTargetAtTime(v.effetti * v.effetti * 1.05, t, 0.02);
    this.voci.gain.setTargetAtTime(v.voci * v.voci * 1.5, t, 0.02);
  }
  prendi(f: string): Promise<AudioBuffer | null> {
    let p = pronti.get(f);
    if (!p) pronti.set(f, (p = fetch(`${BASE}audio/${f}`).then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(String(r.status))))).then((a) => this.c!.decodeAudioData(a)).catch(() => { pronti.delete(f); return null; })));
    return p;
  }
  private gira(b: AudioBuffer, lungo: number): AudioBufferSourceNode { const n = this.c!.createBufferSource(); n.buffer = b; n.loop = true; n.loopStart = BORDO; n.loopEnd = BORDO + lungo; return n; }

  // ---------------------------------------------------------------- musica
  suona(b: Brano): void {
    if (this.vuole === b) return;
    this.vuole = b;
    if (!this.c) return;
    const T = tempi[b];
    void Promise.all(Array.from({ length: T.strati }, (_, i) => this.prendi(`musica/${b}${i}.mp3`))).then((v) => {
      if (this.vuole !== b || this.brano === b || !this.c) return;
      this.taci(0.5);
      this.brano = b;
      const t = this.c.currentTime + 0.06;
      this.strati = v.map((x, i) => { const g = this.c!.createGain(); g.gain.value = i === 0 ? 1 : 0; g.connect(this.filtro); const n = x ? this.gira(x, T.giro) : this.c!.createBufferSource(); n.connect(g); n.start(t, BORDO); return { g, n }; });
      this.filtro.frequency.cancelScheduledValues(t); this.filtro.frequency.setValueAtTime(20000, t);
      this.intensita(this.livello, 0.4);
    });
  }
  /** scarica un brano prima che serva */
  precarica(b: Brano): void { if (this.c) for (let i = 0; i < tempi[b].strati; i++) void this.prendi(`musica/${b}${i}.mp3`); }
  /** quanti strati si sentono, 0..3 con le mezze misure */
  intensita(l: number, k = 0.5): void { this.livello = l; if (!this.c) return; this.strati.forEach((s, i) => s.g.gain.setTargetAtTime(i === 0 ? 1 : Math.max(0, Math.min(1, l - i + 1)), this.c!.currentTime, k)); }
  /** dopo un colpo la musica si svuota e resta ovattata, poi si riapre */
  ovatta(sec: number): void {
    if (!this.c) return;
    const t = this.c.currentTime, f = this.filtro.frequency;
    f.cancelScheduledValues(t); f.setValueAtTime(420, t); f.setValueAtTime(420, t + sec * 0.45); f.exponentialRampToValueAtTime(20000, t + sec);
  }
  taci(sec = 0.6): void {
    if (!this.c) return;
    const t = this.c.currentTime;
    for (const s of this.strati) { s.g.gain.cancelScheduledValues(t); s.g.gain.setTargetAtTime(0, t, sec / 3); try { s.n.stop(t + sec * 1.5); } catch { /* non era partito */ } }
    this.strati = []; this.brano = '';
    if (this.una) { try { this.una.stop(t + 0.05); } catch { /* già finita */ } this.una = null; }
  }
  zitto(sec = 0.6): void { this.vuole = ''; this.taci(sec); }
  /** un brano che non gira: bacio, sconfitta */
  unaVolta(f: 'bacio' | 'sconfitta'): void {
    if (!this.c) return;
    this.zitto(0.5);
    void this.prendi(`musica/${f}.mp3`).then((b) => { if (!b || this.vuole) return; const n = this.c!.createBufferSource(); n.buffer = b; n.connect(this.musica); n.start(this.c!.currentTime + 0.05); this.una = n; });
  }
  /** la musica si fa da parte mentre qualcuno parla, o in pausa */
  piano(k: number): void { if (this.abbassa === k) return; this.abbassa = k; this.volumi(); }

  // ---------------------------------------------------------------- rumori
  fai(e: Effetto, vol = 1, o: { tono?: number; lato?: number; tra?: number } = {}): void {
    const { c, sprite } = this;
    if (!c || !sprite || c.state !== 'running') return;
    const ora = c.currentTime;
    if (ora - (this.ultimi.get(e) ?? -9) < (o.tra ?? 0.035)) return;
    this.ultimi.set(e, ora);
    const v = mappa[e], [da, dura] = v[Math.floor(Math.random() * v.length)], n = c.createBufferSource(), g = c.createGain();
    n.buffer = sprite;
    n.playbackRate.value = (o.tono ?? 1) * (0.96 + Math.random() * 0.08);
    g.gain.value = vol;
    n.connect(g);
    if (o.lato && c.createStereoPanner) { const p = c.createStereoPanner(); p.pan.value = Math.max(-1, Math.min(1, o.lato)); g.connect(p); p.connect(this.effetti); } else g.connect(this.effetti);
    n.start(ora, da + 0.0, dura + 0.02);
  }
  vento(k: number): void { if (this.c && this.ventoG) this.ventoG.gain.setTargetAtTime(k, this.c.currentTime, 0.25); }

  // ---------------------------------------------------------------- voci
  /** fa sentire un file di voce; risponde quando ha finito, con quanto è durato */
  async parla(f: string, alTelefono: boolean, tono = 1): Promise<{ dura: number; fine: Promise<void> } | null> {
    if (!this.c || this.c.state !== 'running' || dati.volumi.voci <= 0) return null;
    const b = await this.prendi(f);
    if (!b || !this.c) return null;
    this.muto();
    const n = this.c.createBufferSource();
    n.buffer = b; n.playbackRate.value = tono;
    n.connect(alTelefono ? this.telefono : this.voci);
    this.voce = n;
    this.piano(0.5);
    n.start();
    return { dura: b.duration / tono, fine: new Promise((ok) => { n.onended = () => { if (this.voce === n) { this.voce = null; this.piano(1); } ok(); }; }) };
  }
  get parlando(): boolean { return this.voce !== null; }
  muto(): void { if (this.voce) { try { this.voce.stop(); } catch { /* già finita */ } this.voce = null; this.piano(1); } }
}
export const suono = new Suono();

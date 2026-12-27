/** Chi parla, e quando. Una voce per volta, mai sopra a un pericolo; se le voci mancano o sono spente restano i sottotitoli. */
import { suono } from '../audio/suono';
import { lingua } from '../testi';
import { BATTUTE, NUDO, PERSI, QUASI, SCENE, SEMPRE, STILE, TORNATI, testo, type BattutaId } from '../testi/battute';
import { TIPI, type Capo } from '../gioco/regole';
import type { CorsaId } from '../gioco/livelli';
import { dati, salva } from './memoria';
import type { Partita } from './partita';

const file = (id: BattutaId): string => `voci/${lingua()}/${BATTUTE[id].chi === 'io' ? dati.io : dati.amata}/${id}.mp3`;
export class Voce {
  private corsa: CorsaId = 'matrimonio';
  private coda: BattutaId[] = [];
  /** cambia ogni volta che si zittisce: chi parlava prima non ha più diritto di parola */
  private turno = 0;
  private parla = false;
  private prossima = 0;
  private t = 0;
  private dette = new Set<string>();
  constructor(private mostra: (s: string | null, amata: boolean) => void) {}
  /** scarica le voci di una corsa, senza far aspettare più di tanto */
  async prepara(corsa: CorsaId): Promise<void> {
    this.corsa = corsa;
    if (!suono.c || dati.volumi.voci <= 0) return;
    const s = SCENE[corsa], tutte = [...s.inizio.flat(), ...s.corsa.flat(), ...s.bacio, ...SEMPRE];
    await Promise.race([Promise.all(tutte.map((id) => suono.prendi(file(id)))), new Promise((ok) => setTimeout(ok, 2500))]);
  }
  /** la prossima di un mazzo: si ricorda dove si era arrivati anche la volta dopo */
  private pesca<T>(mazzo: string, v: readonly T[]): T { const n = dati.battute[mazzo] ?? 0; dati.battute[mazzo] = (n + 1) % v.length; return v[n % v.length]; }
  comincia(corsa: CorsaId, lezione: boolean): void {
    this.zitta();
    this.corsa = corsa;
    this.t = 0;
    this.dette.clear();
    this.prossima = lezione ? 21 : 11;
    const s = this.pesca(`${corsa}i`, SCENE[corsa].inizio);
    salva();
    const T = this.turno;
    setTimeout(() => { if (T === this.turno && !this.ferma) this.di(s); }, 700);
  }
  private ferma = false;
  zitta(): void { this.turno++; this.coda = []; this.parla = false; this.ferma = true; suono.muto(); this.mostra(null, false); }
  riprendi(): void { this.ferma = false; this.prossima = Math.max(this.prossima, this.t + 4); }
  private di(ids: readonly BattutaId[]): void { if (this.parla) return; this.coda = [...ids]; void this.avanti(); }
  private async avanti(): Promise<void> {
    const id = this.coda.shift(), T = this.turno;
    if (!id) { this.parla = false; this.mostra(null, false); return; }
    this.parla = true;
    const b = BATTUTE[id], amata = b.chi === 'amata', s = testo(id, lingua(), amata ? dati.amata : dati.io), legge = 900 + s.length * 52;
    const v = await suono.parla(file(id), amata && !this.vicini);
    if (T !== this.turno) return;
    this.mostra(s, amata);
    if (v) await v.fine; else await new Promise((ok) => setTimeout(ok, legge));
    if (T !== this.turno) return;
    await new Promise((ok) => setTimeout(ok, this.coda.length ? 180 : 420));
    if (T === this.turno) void this.avanti();
  }
  /** al bacio sono faccia a faccia: niente più telefono */
  private vicini = false;
  /** fra poco arriva qualcosa che bisogna sentire arrivare? */
  private pericolo(p: Partita): boolean { const c = p.corsa; for (let i = c.daQui; i < c.p.ostacoli.length && c.p.ostacoli[i].m < c.s + c.v * 5; i++) if (TIPI[c.p.ostacoli[i].tipo].classe === 'lancio') return true; return false; }
  passo(dt: number, p: Partita): void {
    this.t += dt;
    if (this.ferma) this.ferma = false;
    this.vicini = false;
    if (this.parla || this.t < this.prossima || p.s > p.corsa.p.lungo - p.corsa.v * 7) return;
    if (this.pericolo(p)) { this.prossima = this.t + 0.6; return; }
    this.prossima = this.t + 11 + Math.random() * 4;
    this.di(this.pesca(`${this.corsa}c`, SCENE[this.corsa].corsa));
  }
  evento(e: 'colpo' | 'ripreso' | 'mossa', dato: string, molt = 1): void {
    const una = (k: string, v: readonly BattutaId[], dopo = 550): void => {
      if (this.dette.has(k) || !v.length) return;
      this.dette.add(k);
      // chi stava parlando si interrompe, se ha appena preso un colpo
      if (e === 'colpo') { this.zitta(); this.ferma = false; } else if (this.parla) return;
      const T = this.turno;
      this.prossima = this.t + 9;
      setTimeout(() => { if (T === this.turno && !this.parla && !this.ferma) this.di([this.pesca(k, v)]); }, dopo);
    };
    if (e === 'colpo') { if (dato === 'pantaloni' && Math.random() < 0.5) una('quasi', QUASI, 700); else una(`via${dato}`, PERSI[dato as Capo], 700); }
    else if (e === 'ripreso') una('tor', TORNATI);
    else if (molt >= 5) una('sti', STILE);
  }
  finale(tipo: 'bacio' | 'nudo', corsa: CorsaId): void {
    this.zitta();
    this.ferma = false;
    this.vicini = tipo === 'bacio';
    const T = this.turno;
    if (tipo === 'nudo') this.vicini = false;
    setTimeout(() => { if (T === this.turno) this.di(tipo === 'bacio' ? SCENE[corsa].bacio : [this.pesca('nudo', NUDO)]); }, tipo === 'bacio' ? 350 : 1100);
    salva();
  }
}

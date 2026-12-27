/** Una partita: fa avanzare la simulazione a passi fissi, qualunque sia lo schermo, e tiene nota dei comandi per poterla rigiocare. */
import { AZIONI, DT, type Azione } from '../gioco/regole';
import { Volo, type Evento, type Percorso } from '../gioco/volo';
import { LEZIONE, genera } from '../gioco/genera';
import { livello, type Ambiente, type CorsaId } from '../gioco/livelli';
import type { Tracciato } from '../gioco/tracciato';
import { tracciatoPer } from '../gioco/visibile';
import type { Pilota } from '../gioco/pilota';

/** Un volo tranquillo, senza ostacoli né nidi: quello che si vede dietro al menu e mentre si provano gli accessori. */
export function giretto(seme: number, a: Ambiente): Percorso {
  const l = { ...livello('infinita'), corsie: [[0, 1, 3]] as const }, p = genera(l, LEZIONE + seme, 7000);
  return { ...p, ostacoli: [], calamita: [], nidi: [], vermi: p.vermi.filter((v) => v.tipo === 'verme'), sicura: p.sicura, ambiente: () => a, aperte: () => [1, 3], velocita: () => 13.5 };
}
export class Partita {
  readonly volo: Volo;
  readonly tracciato: Tracciato;
  /** [passo, azione]: tutto quello che serve per rifare la stessa partita */
  readonly comandi: [number, number][] = [];
  /** comandi già decisi, da eseguire al metro esatto: per il giocatore finto e le dimostrazioni */
  programma: readonly (readonly [number, Azione])[] | null = null;
  private pi = 0;
  /** chi vola al posto del giocatore */
  pilota: Pilota | null = null;
  /** successi in questo fotogramma */
  eventi: Evento[] = [];
  /** 1 = tempo vero; meno per il rallentatore */
  lento = 1;
  /** secondi di fermo immagine rimasti */
  ferma = 0;
  x = 0;
  s = 0;
  private xp = 0;
  private sp = 0;
  private resto = 0;
  private coda: Azione[] = [];
  constructor(readonly id: CorsaId, readonly seme: number, calmo = false, percorso?: Percorso) { this.volo = new Volo(percorso ?? genera(livello(id), seme)); this.tracciato = tracciatoPer(this.volo.p, calmo); }
  premi(a: Azione): void { if (!this.volo.finito) this.coda.push(a); }
  avanza(dt: number): void {
    const c = this.volo;
    c.eventi = this.eventi = [];
    if (this.ferma > 0) { this.ferma -= dt; dt *= 0.05; }
    this.resto = Math.min(this.resto + dt * this.lento, 0.1);
    while (this.resto >= DT) {
      this.resto -= DT;
      this.xp = c.x; this.sp = c.s;
      if (c.finito) { this.coda.length = 0; continue; }
      const az = this.coda.splice(0, 2);
      if (this.programma) while (this.pi < this.programma.length && this.programma[this.pi][0] <= c.s) az.push(this.programma[this.pi++][1]);
      if (this.pilota) az.push(...this.pilota.decide(c));
      for (const a of az) this.comandi.push([c.k + 1, AZIONI.indexOf(a)]);
      c.passa(az);
    }
    const u = this.resto / DT, m = (a: number, b: number): number => a + (b - a) * u;
    this.x = m(this.xp, c.x);
    this.s = m(this.sp, c.s);
  }
}

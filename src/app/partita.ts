/** Una partita: fa avanzare la simulazione a passi fissi, qualunque sia lo schermo, e tiene nota dei comandi per poterla rigiocare. */
import { AZIONI, DT, type Azione } from '../gioco/regole';
import { Corsa, type Evento } from '../gioco/corsa';
import { genera } from '../gioco/genera';
import { livello, type CorsaId } from '../gioco/livelli';

export class Partita {
  readonly corsa: Corsa;
  /** [passo, azione]: tutto quello che serve per rifare la stessa partita */
  readonly comandi: [number, number][] = [];
  /** comandi già decisi, da eseguire al passo esatto: per chi rigioca una partita, il giocatore finto e le dimostrazioni */
  programma: readonly (readonly [number, Azione])[] | null = null;
  private pi = 0;
  /** successi in questo fotogramma */
  eventi: Evento[] = [];
  /** 1 = tempo vero; meno per il rallentatore */
  lento = 1;
  /** secondi di fermo immagine rimasti */
  ferma = 0;
  x = 0;
  y = 0;
  s = 0;
  private xp = 0;
  private yp = 0;
  private sp = 0;
  private resto = 0;
  private coda: Azione[] = [];
  constructor(readonly id: CorsaId, readonly seme: number) { this.corsa = new Corsa(genera(livello(id), seme)); }
  premi(a: Azione): void { if (this.corsa.stato === 'corre') this.coda.push(a); }
  /** per il tutorial e le prove: il tempo si può congelare senza toccare la corsa */
  avanza(dt: number): void {
    const c = this.corsa;
    c.eventi = this.eventi = [];
    if (this.ferma > 0) { this.ferma -= dt; dt *= 0.04; }
    this.resto = Math.min(this.resto + dt * this.lento, 0.1);
    while (this.resto >= DT) {
      this.resto -= DT;
      this.xp = c.x; this.yp = c.y; this.sp = c.s;
      if (c.stato !== 'corre') { this.coda.length = 0; continue; }
      const az = this.coda.splice(0, 2);
      if (this.programma) while (this.pi < this.programma.length && this.programma[this.pi][0] <= c.k) az.push(this.programma[this.pi++][1]);
      for (const a of az) this.comandi.push([c.k + 1, AZIONI.indexOf(a)]);
      c.passa(az);
    }
    const u = this.resto / DT, m = (a: number, b: number): number => a + (b - a) * u;
    this.x = m(this.xp, c.x);
    this.y = m(this.yp, c.y);
    this.s = m(this.sp, c.s);
  }
}

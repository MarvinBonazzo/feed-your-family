/** Quello che passa per la testa a chi vola. Si legge solo quando si può: mai se mentre si legge c'è qualcosa di difficile da schivare. */
import { dopoDi } from '../gioco/regole';
import type { Volo } from '../gioco/volo';
import { t } from '../testi';
import type { Momento } from '../testi/it';
import { dati } from './memoria';

/** secondi che servono a leggerla con calma */
export const lettura = (s: string): number => 1.6 + s.length * 0.055;
/** Per tot secondi davanti c'è strada facile: niente calamità, e mai tre cose in un secondo e mezzo (`quante` = quante se ne sopportano in quel tempo). */
export function tranquillo(c: Volo, sec: number, quante = 2): boolean {
  if (c.stato !== 'vola' || c.s > c.p.finale - c.v * sec) return false;
  const oo = c.p.ostacoli, fino = c.s + c.v * sec, v = c.v * 1.5;
  let a = -1;
  for (let i = c.daQui; i < oo.length && oo[i].m < fino + v; i++) {
    const o = oo[i];
    if (dopoDi(o) < c.s) continue;
    if (o.cal !== undefined) return false;
    if (a < 0) a = i;
    while (oo[a].m < o.m - v) a++;
    if (i - a >= quante) return false;
  }
  return !c.p.calamita.some((q) => q.da < fino + v * 0.5 && q.a > c.s);
}
/** quanto conta ogni momento: i più importanti passano davanti */
const PESO: Partial<Record<Momento, number>> = { poca: 5, colpo: 3, casa: 4, potere: 2, mucchio: 2, bestia: 1, persona: 2, perfetta: 1, via: 4, lungo: 2 };
export class Pensieri {
  private resta = 0;
  private calma = 4;
  private vuole: { m: Momento; entro: number } | null = null;
  private detti = new Map<Momento, number>();
  private ora = 0;
  /** da quanto non dice niente: più tace, più si accontenta di un momento così così (mai con una calamità in arrivo) */
  private muto = 0;
  constructor(private mostra: (s: string | null) => void) {}
  comincia(): void { this.resta = 0; this.calma = 1.6; this.ora = this.muto = 0; this.detti.clear(); this.vuole = { m: 'via', entro: 9 }; this.mostra(null); }
  zitto(): void { this.resta = 0; this.vuole = null; this.mostra(null); }
  /** è successa una cosa: se c'è calma entro pochi secondi la commenta */
  evento(m: Momento): void {
    if (this.ora - (this.detti.get(m) ?? -99) < 16) return;
    if (!this.vuole || (PESO[m] ?? 0) >= (PESO[this.vuole.m] ?? 0)) this.vuole = { m, entro: this.ora + 5 };
  }
  /** subito, senza guardare la strada: solo a casa */
  subito(m: Momento): void { const s = this.pesca(m, 99); if (s) this.dici(s, m); }
  passo(dt: number, c: Volo): void {
    if (!dati.pensieri) return;
    this.ora += dt; this.muto += dt;
    if (this.resta > 0) { this.resta -= dt; if (this.resta <= 0) { this.mostra(null); this.calma = Math.max(this.calma, 4.5); } return; }
    this.calma -= dt;
    if (this.vuole && this.ora > this.vuole.entro) this.vuole = null;
    if (this.calma > 0 && !(this.vuole && (PESO[this.vuole.m] ?? 0) >= 3 && this.calma < 3)) return;
    const sec = [7, 5.5, 4.2, 3.4].find((x) => tranquillo(c, x, this.muto > 16 ? 4 : this.muto > 9 ? 3 : 2));
    if (!sec) return;
    const m = this.vuole?.m, s = this.pesca(m ?? null, sec, c.p.ambiente(c.s)) ?? null;
    if (!s) { if (m) this.vuole = null; this.calma = 1; return; }
    this.vuole = null;
    this.dici(s, m);
  }
  private dici(s: string, m?: Momento): void { if (m) this.detti.set(m, this.ora); this.muto = 0; this.resta = lettura(s); this.calma = 7 + Math.random() * 5; this.mostra(s); }
  /** la prossima del mazzo che si fa in tempo a leggere: nessuna si ripete finché non sono passate tutte */
  private pesca(m: Momento | null, sec: number, a: 'terra' | 'mare' | 'vulcano' | 'ghiaccio' | 'cielo' | 'spazio' = 'terra'): string | null {
    const k = m ?? a, mazzo = m ? t().momenti[m] : t().battute[a], n = mazzo.length, da = dati.battute[k] ?? 0;
    for (let i = 0; i < n; i++) { const s = mazzo[(da + i) % n]; if (lettura(s) <= sec) { dati.battute[k] = (da + i + 1) % n; return s; } }
    return null;
  }
}

/** Dove sta l'obiettivo, in numeri: serve a chi disegna e alle prove che controllano che un pericolo si veda in tempo. */
import { relativa } from './terna';
import type { Tracciato } from './tracciato';

export interface Occhio { x: number; y: number; z: number; /** punto guardato */ gx: number; gy: number; gz: number; rollio: number; campo: number }
/** metri: quanto si sta dietro e sopra a chi vola, e quanto avanti si guarda */
export const DIETRO = 6.4, SOPRA = 3.1, AVANTI = 30;
/** quota a cui si vola, sopra al terreno */
export const QUOTA = 1.7;
/** quanto in basso può finire chi vola (0 = centro, 1 = bordo): sotto deve restare il posto per i pensieri, e sul telefono per il dito */
export const FONDO = 0.57, FONDO_ALTO = 0.41;
/** fogli di brutta: chi controlla il percorso usa i suoi, perché può mettersi al lavoro mentre qualcun altro sta guardando */
export type Brutta = readonly [Float32Array, Float32Array, Float32Array];
export const brutta = (): Brutta => [new Float32Array(12), new Float32Array(12), new Float32Array(12)];
const MIA = brutta();
/**
 * L'obiettivo sta nel riferimento di chi vola (origine nel percorso, x a destra, y in alto, z indietro). Anticipa la curva guardando più avanti e si alza prima dei dossi.
 */
export function occhio(tr: Tracciato, s: number, x: number, aspetto: number, corsa: number, out: Occhio, calmo = false, [T, R, B]: Brutta = MIA): Occhio {
  tr.terna(s, B);
  const alto = aspetto < 0.8;
  // tre punti più avanti, pesati: il centro del quadro segue la curva
  let gx = 0, gy = 0, gz = 0, su = 0, giu = 0;
  for (const [d, w] of [[14, 0.25], [28, 0.4], [44, 0.35]] as const) { tr.terna(s + d, T); relativa(B, T, R); gx += (R[0] / d) * w; gy += (R[1] / d) * w; gz += (R[2] / d) * w; if (d === 44) { su = Math.max(0, -R[1]); giu = Math.max(0, R[1]); } }
  out.x = x * (alto ? 0.72 : 0.6) - gx * 3.2;
  out.y = QUOTA + SOPRA + (alto ? 0.9 : 0) + Math.min(4.2, su * 0.42) - Math.min(1.3, giu * 0.12);
  out.z = DIETRO + (alto ? 1.6 : 0) + Math.min(1.5, su * 0.12);
  out.gx = out.x * 0.55 + gx * AVANTI; out.gy = QUOTA - (alto ? 0.2 : 0.5) + gy * AVANTI * 0.92; out.gz = gz * AVANTI;
  out.rollio = 0;
  out.campo = (alto ? 74 : 58) + corsa * (calmo ? 3 : 10);
  // nelle discese ripide e nelle salite l'obiettivo si china quanto basta per non perdere chi vola
  const lon = Math.hypot(out.gx - out.x, out.z - out.gz), ora = Math.atan2(out.y - out.gy, lon), serve = Math.atan2(out.y - QUOTA, out.z) - Math.atan((alto ? FONDO_ALTO : FONDO) * Math.tan((out.campo * Math.PI) / 360)), d = serve - ora;
  // il passaggio è morbido: si comincia a chinarsi un po' prima
  out.gy = out.y - Math.tan(ora + (d > 0.06 ? d : d < -0.06 ? 0 : (d + 0.06) ** 2 / 0.24)) * lon;
  return out;
}

/** I poteri che si scelgono in volo: sedici, tre gradi l'uno, e cinque fusioni che nascono da due poteri al massimo. */
export const POTERI = [
  'calamita', 'scudo', 'stormo', 'fenice', 'vento', 'attimo', 'inchiostro', 'brodo', 'becco', 'dorata', 'ossa', 'sangue', 'carta', 'fame', 'eco', 'fortuna', 'zampe', 'botto',
] as const;
export type PotereId = (typeof POTERI)[number];
export const FUSIONI = {
  vortice: ['calamita', 'stormo'],
  uovo: ['scudo', 'fenice'],
  artificio: ['inchiostro', 'botto'],
  eterno: ['attimo', 'sangue'],
  uragano: ['vento', 'ossa'],
  banchetto: ['becco', 'fortuna'],
} as const satisfies Record<string, readonly [PotereId, PotereId]>;
export type FusioneId = keyof typeof FUSIONI;
export const FUSI = Object.keys(FUSIONI) as FusioneId[];
export type CartaId = PotereId | FusioneId;
export const GRADI = 3;
export type Gradi = Partial<Record<CartaId, number>>;
const g = (t: Gradi, id: CartaId): number => t[id] ?? 0;
const scala = (n: number, ...v: readonly number[]): number => (n <= 0 ? v[0] : v[Math.min(v.length - 1, n)]);

/** Quanto conta ogni cosa, con i poteri che si hanno. Il valore a grado zero è quello di chi non ha niente. */
export const EFFETTI = {
  /** da quanto lontano arrivano i vermi, di lato e davanti */
  raggio: (t: Gradi): number => (g(t, 'vortice') ? 99 : scala(g(t, 'calamita'), 0, 2.6, 4.0, 5.6)),
  /** ogni quanti secondi torna la piuma che para un colpo; 0 = mai */
  scudo: (t: Gradi): number => (g(t, 'uovo') ? 11 : scala(g(t, 'scudo'), 0, 34, 25, 17)),
  /** quante V volano accanto e raccolgono, corsie coperte per lato */
  stormo: (t: Gradi): number => (g(t, 'vortice') ? 3 : g(t, 'stormo')),
  /** con quanta vita ci si rialza; 0 = non ci si rialza */
  fenice: (t: Gradi): number => (g(t, 'uovo') ? 100 : scala(g(t, 'fenice'), 0, 35, 55, 80)),
  /** ogni quanti secondi il vento sposta un oggetto, una persona o un ramo che ci sta per prendere; 0 = mai */
  vento: (t: Gradi): number => (g(t, 'uragano') ? 5 : scala(g(t, 'vento'), 0, 20, 14, 9)),
  /** secondi di tempo lento dopo una schivata perfetta */
  attimo: (t: Gradi): number => (g(t, 'eterno') ? 1.3 : scala(g(t, 'attimo'), 0, 0.45, 0.7, 0.95)),
  punti: (t: Gradi): number => (g(t, 'artificio') ? 2.5 : scala(g(t, 'inchiostro'), 1, 1.25, 1.55, 2)),
  /** vita al secondo */
  brodo: (t: Gradi): number => scala(g(t, 'brodo'), 0, 0.35, 0.6, 0.9),
  /** ogni quanti vermi uno vale doppio; 0 = mai */
  doppi: (t: Gradi): number => (g(t, 'banchetto') ? 1 : scala(g(t, 'becco'), 0, 4, 3, 2)),
  /** ogni quanti vermi in fila ne salta fuori uno dorato; 0 = mai */
  dorata: (t: Gradi): number => scala(g(t, 'dorata'), 0, 40, 28, 18),
  cambio: (t: Gradi): number => (g(t, 'uragano') ? 0.09 : scala(g(t, 'ossa'), 0.17, 0.15, 0.13, 0.11)),
  perfetta: (t: Gradi): number => (g(t, 'eterno') ? 0.72 : scala(g(t, 'sangue'), 0.36, 0.44, 0.52, 0.6)),
  danno: (t: Gradi): number => scala(g(t, 'carta'), 1, 0.86, 0.73, 0.6),
  barra: (t: Gradi): number => scala(g(t, 'fame'), 1, 1.2, 1.4, 1.65),
  eco: (t: Gradi): number => scala(g(t, 'eco'), 1, 1.35, 1.7, 2.2),
  /** un verme ogni tanti diventa raro mentre lo si raccoglie; 0 = mai */
  fortuna: (t: Gradi): number => (g(t, 'banchetto') ? 14 : scala(g(t, 'fortuna'), 0, 45, 32, 22)),
  /** quanta parte dei vermi non cade, quando si prende un colpo */
  zampe: (t: Gradi): number => scala(g(t, 'zampe'), 0, 0.5, 0.75, 1),
  /** ogni quante schivate perfette parte il botto che raccoglie tutto; 0 = mai */
  botto: (t: Gradi): number => (g(t, 'artificio') ? 2 : scala(g(t, 'botto'), 0, 5, 4, 3)),
} as const;
/** le carte che si possono offrire adesso: una fusione, se pronta, vince su tutto */
export function offerte(t: Gradi): { fusioni: FusioneId[]; poteri: PotereId[] } {
  const usati = new Set<PotereId>(FUSI.filter((f) => g(t, f)).flatMap((f) => [...FUSIONI[f]]));
  return { fusioni: FUSI.filter((f) => !g(t, f) && FUSIONI[f].every((p) => g(t, p) >= GRADI)), poteri: POTERI.filter((p) => g(t, p) < GRADI && !usati.has(p)) };
}

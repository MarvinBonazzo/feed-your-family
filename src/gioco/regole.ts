/** Le misure e i tempi del gioco. Metri e secondi. Se cambia qualcosa qui, va congelato un arbitro nuovo per la classifica. */
export const DT = 1 / 120;
export type Azione = 'sx' | 'dx' | 'su' | 'giu';
export const AZIONI: readonly Azione[] = ['sx', 'dx', 'su', 'giu'];

/** Cinque corsie fisse, da 0 a 4; a ogni punto della corsa ne è aperto un tratto continuo. */
export const CORSIE = 5, LARGA = 1.9;
export const xDi = (corsia: number): number => (corsia - 2) * LARGA;

export const FISICA = {
  /** quanto ci mette a cambiare corsia */
  cambio: 0.17,
  g: 26, salto: 8.4, rimbalzo: 11.6, picchiata: 20, trampolino: 10.2,
  scivola: 0.62,
  /** entro quanto prima del contatto il salto diventa parkour */
  parkour: 0.55,
  /** entro quanto prima del contatto salto e giù diventano calcio volante e atterramento */
  attacco: 0.42,
  /** entro quanto prima del contatto uno spostamento diventa una spinta */
  spinta: 0.38,
  /** un comando dato un po' presto si ricorda per questo tempo */
  memoria: 0.15,
  invulnerabile: 1.0,
  /** mezza profondità e mezza larghezza di chi corre, più piccole di come si vede: nel dubbio ha ragione chi gioca */
  mezzo: 0.22, fianco: 0.62,
} as const;

/** Si perdono in quest'ordine. */
export const CAPI = ['giacca', 'scarpe', 'maglia', 'pantaloni', 'mutande'] as const;
export type Capo = (typeof CAPI)[number];

// ------------------------------------------------------------------ ostacoli

export type Classe = 'sopra' | 'sotto' | 'muro' | 'persona' | 'lancio';
export interface Tipo {
  classe: Classe;
  /** quanto è alto; per chi passa sotto, a che altezza comincia */
  alto: number;
  lunga: number;
  /** quante corsie occupa */
  corsie?: number;
  /** come lo si supera in parkour */
  modo?: 'scavalca' | 'rimbalza' | 'corri';
  /** si può spostare con una spinta di lato */
  spinge?: boolean;
  /** persone: passo rispetto a chi corre (0 = sta fermo) */
  passo?: number;
}
const T = <K extends string>(t: Record<K, Tipo>): Record<K, Tipo> => t;
export const TIPI = T({
  // da sopra
  tavolo: { classe: 'sopra', alto: 0.78, lunga: 1.0, modo: 'scavalca' },
  bancone: { classe: 'sopra', alto: 1.05, lunga: 0.8, modo: 'scavalca' },
  transenna: { classe: 'sopra', alto: 1.0, lunga: 0.45, modo: 'scavalca' },
  barriera: { classe: 'sopra', alto: 0.85, lunga: 0.6, modo: 'scavalca' },
  cassa: { classe: 'sopra', alto: 0.9, lunga: 1.0, modo: 'scavalca' },
  divano: { classe: 'sopra', alto: 0.55, lunga: 1.0, modo: 'rimbalza' },
  materasso: { classe: 'sopra', alto: 0.45, lunga: 1.9, modo: 'rimbalza' },
  auto: { classe: 'sopra', alto: 1.4, lunga: 4.3, modo: 'corri' },
  tavolata: { classe: 'sopra', alto: 0.78, lunga: 5.2, modo: 'corri' },
  // da sotto
  scala: { classe: 'sotto', alto: 1.15, lunga: 0.4, corsie: 2, passo: 0.1 },
  tubo: { classe: 'sotto', alto: 1.1, lunga: 0.3, corsie: 3, passo: 0.1 },
  striscione: { classe: 'sotto', alto: 1.1, lunga: 0.15, corsie: 2 },
  tappeto: { classe: 'sotto', alto: 1.05, lunga: 0.4, corsie: 2, passo: 0.1 },
  // da evitare
  pianoforte: { classe: 'muro', alto: 1.5, lunga: 1.6 },
  armadio: { classe: 'muro', alto: 2.1, lunga: 0.7 },
  betoniera: { classe: 'muro', alto: 1.6, lunga: 1.5 },
  pendola: { classe: 'muro', alto: 2.2, lunga: 0.5 },
  frigorifero: { classe: 'muro', alto: 1.9, lunga: 0.7 },
  // persone
  cameriere: { classe: 'persona', alto: 1.75, lunga: 0.3, passo: 0.14, spinge: true },
  invitata: { classe: 'persona', alto: 1.7, lunga: 0.3, passo: 0.1, spinge: true },
  corridore: { classe: 'persona', alto: 1.75, lunga: 0.3, passo: 0.28, spinge: true },
  traslocatore: { classe: 'persona', alto: 1.8, lunga: 0.5, passo: 0.09, spinge: true },
  distratto: { classe: 'persona', alto: 1.75, lunga: 0.3, passo: 0.08, spinge: true },
  // cose lanciate
  lancio_alto: { classe: 'lancio', alto: 1.05, lunga: 0.3 },
  lancio_basso: { classe: 'lancio', alto: 0.55, lunga: 0.5 },
});
export type TipoId = keyof typeof TIPI;
export const TIPO_IDS = Object.keys(TIPI) as TipoId[];

/** Una cosa sulla strada. Tutto quello che si muove è funzione di dove si trova chi corre: così l'incontro avviene sempre nel punto deciso. */
export interface Ostacolo {
  tipo: TipoId;
  /** prima corsia occupata, all'incontro */
  corsia: number;
  /** dove si trova il suo davanti nel momento in cui lo si incontra */
  m: number;
  /** corsia da cui parte, per chi attraversa */
  da?: number;
  /** quanti metri prima dell'incontro ha finito di attraversare */
  fine?: number;
  /** a caso, per chi disegna: aspetto, oggetto lanciato, gesti */
  seme: number;
  /** cose lanciate: da che lato arriva (-1 sinistra, 1 destra) */
  lato?: -1 | 1;
}
export const corsieDi = (o: Ostacolo): number => TIPI[o.tipo].corsie ?? 1;
/** centro, in metri di lato, quando chi corre è in s */
export function latoDi(o: Ostacolo, s: number): number {
  const qui = xDi(o.corsia + (corsieDi(o) - 1) / 2);
  if (o.da === undefined) return qui;
  const f = o.fine ?? 8, u = (o.m - s - f) / (f * 1.6), k = u <= 0 ? 0 : u >= 1 ? 1 : u * u * (3 - 2 * u);
  return qui + (xDi(o.da) - xDi(o.corsia)) * k;
}
/** dov'è il suo davanti lungo la strada, quando chi corre è in s */
export const avantiDi = (o: Ostacolo, s: number): number => o.m + (o.m - s) * (TIPI[o.tipo].passo ?? 0);

// ------------------------------------------------------------------ mosse, punti, combo

export const MOSSE = {
  schivata: 80, parkour: 100, tetto: 120, rimbalzo: 130, scivolata: 90, spinta: 120, laterale: 160, volante: 180, atterramento: 160, picchiata: 110, trampolino: 260, involo: 70,
} as const;
export type Mossa = keyof typeof MOSSE;
export const COMBO_REGOLE = { attesa: 2.8, sale: 0.5, scende: 1, massimo: 10, metro: 2, bacio: 2000, capo: 500, raccolto: 150 };

/** Le combo con un nome: la fila esatta di mosse che le fa scattare, e quanto valgono. */
export const COMBO: readonly { id: string; mosse: readonly Mossa[]; punti: number }[] = [
  { id: 'primoAppuntamento', mosse: ['parkour', 'scivolata'], punti: 150 },
  { id: 'cuoreInGola', mosse: ['schivata', 'parkour'], punti: 150 },
  { id: 'scusiPermesso', mosse: ['schivata', 'spinta'], punti: 180 },
  { id: 'senzaRancore', mosse: ['spinta', 'laterale'], punti: 260 },
  { id: 'colpoDiFulmine', mosse: ['parkour', 'volante'], punti: 300 },
  { id: 'gambeMolli', mosse: ['parkour', 'atterramento'], punti: 280 },
  { id: 'divanoLetto', mosse: ['rimbalzo', 'picchiata'], punti: 260 },
  { id: 'farfalleNelloStomaco', mosse: ['rimbalzo', 'involo'], punti: 220 },
  { id: 'amoreAPrimaVista', mosse: ['trampolino', 'schivata'], punti: 350 },
  { id: 'tettoCheScotta', mosse: ['tetto', 'picchiata'], punti: 260 },
  { id: 'serenata', mosse: ['tetto', 'involo'], punti: 240 },
  { id: 'sottoLeCoperte', mosse: ['picchiata', 'scivolata'], punti: 240 },
  { id: 'bacioRubato', mosse: ['volante', 'schivata'], punti: 280 },
  { id: 'gelosia', mosse: ['laterale', 'volante'], punti: 400 },
  { id: 'lettereMaiSpedite', mosse: ['schivata', 'scivolata', 'schivata'], punti: 380 },
  { id: 'traslocoInsieme', mosse: ['parkour', 'rimbalzo', 'schivata'], punti: 480 },
  { id: 'cenaDaiSuoi', mosse: ['parkour', 'spinta', 'parkour'], punti: 480 },
  { id: 'testimoneDiNozze', mosse: ['atterramento', 'parkour', 'scivolata'], punti: 520 },
  { id: 'lunaDiMiele', mosse: ['rimbalzo', 'involo', 'picchiata'], punti: 560 },
  { id: 'crisiDelSettimoAnno', mosse: ['schivata', 'spinta', 'volante'], punti: 600 },
  { id: 'cadereInPiedi', mosse: ['rimbalzo', 'picchiata', 'trampolino'], punti: 800 },
  { id: 'lancioDelBouquet', mosse: ['parkour', 'volante', 'scivolata'], punti: 640 },
  { id: 'finoAllaFine', mosse: ['parkour', 'scivolata', 'parkour', 'scivolata'], punti: 700 },
  { id: 'tuttaColpaMia', mosse: ['atterramento', 'schivata', 'volante'], punti: 660 },
  { id: 'nonTiMeriti', mosse: ['laterale', 'parkour', 'schivata'], punti: 620 },
  { id: 'sposamiDomani', mosse: ['tetto', 'picchiata', 'scivolata'], punti: 700 },
  { id: 'perSempre', mosse: ['parkour', 'rimbalzo', 'picchiata', 'scivolata'], punti: 1100 },
  { id: 'unSoloBacio', mosse: ['schivata', 'parkour', 'scivolata', 'volante', 'schivata'], punti: 2000 },
];

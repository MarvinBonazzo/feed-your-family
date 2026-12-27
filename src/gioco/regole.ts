/** Le misure e i tempi del gioco. Metri e secondi. Se cambia qualcosa qui, va congelato un arbitro nuovo per la classifica. */
export const DT = 1 / 120;
/** in volo contano solo le prime due; le altre servono a confermare un potere prima del tempo */
export type Azione = 'sx' | 'dx' | 'ok' | 'uno' | 'due' | 'tre';
export const AZIONI: readonly Azione[] = ['sx', 'dx', 'ok', 'uno', 'due', 'tre'];

/** Cinque corsie, da 0 a 4; a ogni punto del percorso ne è aperto un tratto continuo. */
export const CORSIE = 5, LARGA = 2.4, TUTTE = 0b11111;
export const xDi = (corsia: number): number => (corsia - 2) * LARGA;
export const bit = (c: number): number => 1 << c;
export const quante = (m: number): number => { let n = 0; for (let c = 0; c < CORSIE; c++) if (m & (1 << c)) n++; return n; };

export const VOLO = {
  /** quanto ci mette a cambiare corsia */
  cambio: 0.17,
  /** un comando dato un po' presto si ricorda per questo tempo */
  memoria: 0.15,
  invulnerabile: 1.0,
  /** metà della lunghezza e della larghezza dell'uccello: meno di quanto si vede, nel dubbio ha ragione chi gioca */
  mezzo: 0.3, fianco: 0.35,
  vita: 100,
  /** entro quanto prima dell'impatto una schivata è perfetta, e da quanto prima conta come schivata */
  perfetta: 0.36, schivata: 1.0,
  /** da quanto lontano, di lato, si raccoglie un verme */
  becco: 1.05,
  /** quanti vermi cadono a ogni colpo */
  perde: 0.12,
  /** secondi per scegliere un potere, e secondi senza pericoli dopo averlo scelto */
  scelta: 4, quiete: 1,
} as const;

// ------------------------------------------------------------------ ostacoli

export type Famiglia = 'calamita' | 'animale' | 'natura' | 'persona' | 'oggetto';
/** come si presenta: sta lì, taglia la strada, viene incontro, colpisce a tempo, lascia un solo varco, si sposta fra le corsie */
export type Modo = 'fisso' | 'attraversa' | 'carica' | 'tempo' | 'gruppo' | 'sposta';
/** cosa succede all'uccello se lo prende */
export type Botta = 'botta' | 'fuoco' | 'acqua' | 'gelo' | 'scossa';
export interface Tipo {
  fam: Famiglia; modo: Modo;
  /** metri di percorso in cui può colpire */
  lunga: number;
  /** mezza larghezza, quando occupa una corsia sola */
  mezzo?: number;
  danno: number; botta?: Botta;
  /** quante corsie di fila può occupare quando sta fermo di traverso */
  corsie?: number;
  /** viene incontro: metri che fa per ogni metro di chi vola */
  passo?: number;
}
const T = <K extends string>(t: Record<K, Tipo>): Record<K, Tipo> => t;
const an = (modo: Modo, lunga: number, danno: number, o: Partial<Tipo> = {}): Tipo => ({ fam: 'animale', modo, lunga, danno, ...o });
const na = (modo: Modo, lunga: number, danno: number, o: Partial<Tipo> = {}): Tipo => ({ fam: 'natura', modo, lunga, danno, ...o });
const ca = (modo: Modo, lunga: number, danno: number, botta: Botta, o: Partial<Tipo> = {}): Tipo => ({ fam: 'calamita', modo, lunga, danno, botta, ...o });
const og = (modo: Modo, lunga: number, danno: number, o: Partial<Tipo> = {}): Tipo => ({ fam: 'oggetto', modo, lunga, danno, ...o });
const pe = (modo: Modo, lunga: number, danno: number, o: Partial<Tipo> = {}): Tipo => ({ fam: 'persona', modo, lunga, danno, ...o });
export const TIPI = T({
  // terra
  crepa: ca('fisso', 9, 20, 'botta', { corsie: 2 }), frana: ca('sposta', 2.4, 20, 'botta'), colonna: ca('tempo', 1.8, 22, 'botta'), voragine: ca('fisso', 13, 24, 'botta'),
  bisonte: an('gruppo', 2.6, 20), cervo: an('attraversa', 1.4, 18), orso: an('fisso', 2, 22), cinghiale: an('carica', 1.8, 18, { passo: 0.45 }), muflone: an('attraversa', 1.4, 18), rinoceronte: an('carica', 3, 22, { passo: 0.5 }),
  albero: na('fisso', 1.2, 18, { corsie: 3 }), tronco: na('carica', 1.2, 18, { corsie: 2, passo: 0.3 }), radici: na('fisso', 1.8, 18, { corsie: 2 }), masso: na('fisso', 2, 18), ceppo: na('fisso', 1.4, 18),
  // mare
  onda: ca('sposta', 5, 22, 'acqua'), tromba: ca('sposta', 3.2, 20, 'acqua'), geyser: ca('tempo', 1.8, 20, 'acqua'), gorgo: ca('fisso', 9, 20, 'acqua', { corsie: 2 }),
  megattera: an('attraversa', 3, 22, { corsie: 2 }), squalo: an('carica', 2.4, 20, { passo: 0.4 }), tonni: an('gruppo', 1.6, 17), polpo: an('fisso', 2.2, 18, { corsie: 2 }), tartaruga: an('fisso', 1.6, 17), delfino: an('attraversa', 1.6, 17),
  scoglio: na('fisso', 2.4, 18, { corsie: 2 }), alga: na('fisso', 1, 17), corallo: na('fisso', 1.6, 18, { corsie: 2 }), deriva: na('fisso', 1.4, 18, { corsie: 3 }),
  // vulcano
  fontana: ca('tempo', 2, 22, 'fuoco'), lapilli: ca('tempo', 1.6, 18, 'fuoco'), nube: ca('sposta', 5, 20, 'fuoco'), fiamme: ca('fisso', 8, 20, 'fuoco', { corsie: 2 }),
  pipistrelli: an('gruppo', 1.4, 17), lucertola: an('attraversa', 2, 18), corvi: an('carica', 1.4, 17, { passo: 0.35 }), iguana: an('fisso', 2, 18),
  albero_fuoco: na('fisso', 1.2, 20, { corsie: 3, botta: 'fuoco' }), basalto: na('fisso', 2, 18, { corsie: 2 }), masso_fuoco: na('carica', 1.8, 20, { botta: 'fuoco', passo: 0.35 }),
  // ghiaccio
  valanga: ca('sposta', 5, 22, 'gelo'), grandine: ca('tempo', 1.6, 18, 'gelo'), lastra: ca('fisso', 9, 20, 'gelo', { corsie: 2 }), bufera: ca('sposta', 3.2, 18, 'gelo'),
  orso_polare: an('fisso', 2.2, 22), tricheco: an('fisso', 2.2, 20), pinguini: an('gruppo', 1.5, 17), lupo: an('carica', 1.7, 18, { passo: 0.5 }),
  pino: na('fisso', 1.4, 18, { corsie: 3 }), stalattite: na('tempo', 1.3, 20, { botta: 'gelo' }), iceberg: na('fisso', 2.6, 20, { corsie: 2 }),
  // cielo in tempesta
  tornado: ca('sposta', 4, 22, 'botta'), fulmine: ca('tempo', 1.4, 20, 'scossa'), vento: ca('fisso', 9, 18, 'botta', { corsie: 2 }), grandinata: ca('tempo', 1.6, 18, 'gelo'),
  mucca: an('attraversa', 2.2, 18), aquila: an('carica', 1.5, 18, { passo: 0.4 }), oche: an('gruppo', 1.5, 17), civetta: an('attraversa', 1.2, 17),
  sradicato: na('fisso', 1.6, 18, { corsie: 3 }), ramo: na('attraversa', 1, 17), covone: na('carica', 1.7, 18, { passo: 0.25 }), foglie: na('gruppo', 1.4, 17),
  // spazio
  meteora: ca('tempo', 1.9, 22, 'fuoco'), solare: ca('sposta', 5, 22, 'fuoco'), buco: ca('fisso', 11, 24, 'botta', { corsie: 2 }), detriti: ca('sposta', 2.4, 18, 'botta'),
  mucca_orbita: an('fisso', 2, 18), gatto: an('attraversa', 1.3, 17), balena: an('attraversa', 3, 22, { corsie: 2 }), manta: an('gruppo', 1.6, 17),
  asteroide_albero: na('fisso', 2, 18), cristallo: na('fisso', 1.8, 18, { corsie: 2 }), anello: na('gruppo', 1.8, 18), luna: na('carica', 2, 18, { passo: 0.3 }),
  // trascinati un po' dappertutto
  auto: og('attraversa', 2.4, 20), tavolo: og('fisso', 1.4, 17), divano: og('attraversa', 1.8, 18), pianoforte: og('fisso', 1.8, 20), frigorifero: og('carica', 1.2, 18, { passo: 0.2 }), armadio: og('fisso', 1.3, 18), pendola: og('attraversa', 1, 17), materasso: og('attraversa', 1.6, 17), cassa: og('carica', 1.2, 17, { passo: 0.2 }), valigia: og('attraversa', 1, 17), bancone: og('fisso', 1.4, 18), betoniera: og('fisso', 1.7, 18), tavolata: og('attraversa', 2, 18, { corsie: 2 }), scala: og('attraversa', 1, 17),
  impiegato: pe('attraversa', 1, 17), cameriere: pe('attraversa', 1, 17), invitata: pe('fisso', 1, 17), nonna: pe('attraversa', 1, 17), corridore: pe('carica', 1, 17, { passo: 0.15 }), traslocatore: pe('fisso', 1.2, 17), distratto: pe('attraversa', 1, 17), fattore: pe('fisso', 1, 17), zia: pe('attraversa', 1, 17),
});
export type TipoId = keyof typeof TIPI;

/** Una cosa sul percorso. Tutto quello che si muove è funzione di dove si trova chi vola, mai del tempo: così l'incontro avviene sempre nel punto deciso. */
export interface Ostacolo {
  tipo: TipoId;
  /** le corsie che occupa quando lo si incontra, un bit per corsia */
  corsie: number;
  /** dove comincia, nel momento in cui lo si incontra */
  m: number;
  /** se manca, quella del tipo */
  lunga?: number;
  /** chi attraversa: verso dove va, e quanti metri di volo dura il passaggio da una corsia all'altra */
  verso?: -1 | 1; ritmo?: number;
  /** chi accompagna il volo e cambia corsia: di quante corsie è spostato, una tappa ogni `ritmo` metri */
  via?: readonly number[];
  /** a caso, per chi disegna */
  seme: number;
  /** a quale calamità appartiene, se ne fa parte */
  cal?: number;
}
export const lungaDi = (o: Ostacolo): number => o.lunga ?? TIPI[o.tipo].lunga;
const liscio = (u: number): number => (u <= 0 ? 0 : u >= 1 ? 1 : u * u * (3 - 2 * u));
/** quanta parte di una tappa si sta fermi, prima di spostarsi: è il tempo per capire dove andrà */
export const FERMO = 0.45;
/** di quanto è spostato di lato, rispetto a dove sarà all'incontro, quando chi vola è in s */
export function spostoDi(o: Ostacolo, s: number): number {
  if (o.via) {
    const u = (s - o.m) / (o.ritmo ?? 14), n = o.via.length - 1;
    if (u <= 0) return o.via[0] * LARGA;
    if (u >= n) return o.via[n] * LARGA;
    const i = Math.floor(u);
    return (o.via[i] + (o.via[i + 1] - o.via[i]) * liscio((u - i - FERMO) / (1 - FERMO))) * LARGA;
  }
  return o.verso ? (o.verso * LARGA * (s - o.m - lungaDi(o) / 2)) / (o.ritmo ?? 14) : 0;
}
/** dov'è il suo davanti lungo il percorso, quando chi vola è in s */
export const avantiDi = (o: Ostacolo, s: number): number => (o.via ? Math.min(Math.max(o.m, s + 0.5), o.m + lungaDi(o)) : o.m + (o.m - s) * (TIPI[o.tipo].passo ?? 0));
export const centroDi = (mask: number): number => { let a = 0, n = 0; for (let c = 0; c < CORSIE; c++) if (mask & (1 << c)) { a += xDi(c); n++; } return n ? a / n : 0; };
/** quanto una corsia occupata tocca davvero: chi vola al centro di quella accanto passa sempre */
export const mezzoDi = (o: Ostacolo): number => TIPI[o.tipo].mezzo ?? 0.92;
/** da dove a dove può toccare: chi viene incontro passa più in fretta */
export const primaDi = (o: Ostacolo): number => o.m - VOLO.mezzo / (1 + (TIPI[o.tipo].passo ?? 0));
export const dopoDi = (o: Ostacolo): number => o.m + (lungaDi(o) + VOLO.mezzo) / (1 + (TIPI[o.tipo].passo ?? 0));
/** è sulla strada di chi vola in x, quando è in s? */
export function inRotta(o: Ostacolo, s: number, x: number, r = mezzoDi(o) + VOLO.fianco): boolean {
  const d = spostoDi(o, s);
  for (let c = 0; c < CORSIE; c++) if (o.corsie & (1 << c) && Math.abs(xDi(c) + d - x) < r) return true;
  return false;
}
export const tocca = (o: Ostacolo, s: number, x: number): boolean => s >= primaDi(o) && s <= dopoDi(o) && inRotta(o, s, x);
/** secondi prima dell'impatto in cui comincia a diventare vero, e in cui è vero del tutto */
export const VITA = { da: 2.9, a: 0.9 } as const;
/** quanto è vera una cosa: 0 = scarabocchio, 1 = reale. `v` = velocità di chi vola */
export function vitaDi(o: Ostacolo, s: number, v: number): number { const t = (o.m - s) / v, u = (VITA.da - t) / (VITA.da - VITA.a); return u <= 0 ? 0 : u > 1 - 1e-9 ? 1 : u ** 1.7; }

// ------------------------------------------------------------------ vermi

export type VermeTipo = 'verme' | 'dorato' | 'curativo' | 'gigante';
export interface Verme { m: number; x: number; tipo: VermeTipo }
export const VERMI: Record<VermeTipo, { vale: number; punti: number; vita: number; barra: number }> = {
  verme: { vale: 1, punti: 20, vita: 0, barra: 1 }, dorato: { vale: 3, punti: 500, vita: 0, barra: 4 }, curativo: { vale: 1, punti: 60, vita: 30, barra: 2 }, gigante: { vale: 10, punti: 250, vita: 0, barra: 6 },
};
/** quanti piccoli mangiano: con almeno questa parte dei vermi del livello */
export const PASTI = [0, 0.42, 0.72] as const;

// ------------------------------------------------------------------ punti

/** le cose che danno punti e fanno crescere il moltiplicatore */
export const GESTI = {
  fila: 200, schivata: 90, perfetta: 220, filo: 170, bestia: 130, pulito: 300, raro: 120, zigzag: 110, calamita: 600, dono: 80,
} as const;
export type Gesto = keyof typeof GESTI;
export const RISCHIO: Record<Gesto, number> = { fila: 0.1, schivata: 0.15, perfetta: 0.35, filo: 0.3, bestia: 0.2, pulito: 0.25, raro: 0.15, zigzag: 0.15, calamita: 0.5, dono: 0.1 };
export const COMBO_REGOLE = { attesa: 4, massimo: 8, metro: 2, nido: 1500, piccolo: 1000, verme: 30, vita: 12, fila: 10, pulito: 12 };

/** Le combo con un nome: la fila esatta di gesti che le fa scattare, e quanto valgono. */
export const COMBO: readonly { id: string; gesti: readonly Gesto[]; punti: number }[] = [
  { id: 'colazione', gesti: ['fila', 'fila'], punti: 250 },
  { id: 'boccaPiena', gesti: ['fila', 'schivata'], punti: 220 },
  { id: 'giroLargo', gesti: ['schivata', 'schivata'], punti: 200 },
  { id: 'crunaDellAgo', gesti: ['filo', 'filo'], punti: 420 },
  { id: 'perUnaPiuma', gesti: ['perfetta', 'perfetta'], punti: 520 },
  { id: 'padreDiFamiglia', gesti: ['fila', 'perfetta'], punti: 380 },
  { id: 'spesaVeloce', gesti: ['zigzag', 'fila'], punti: 300 },
  { id: 'buonVicinato', gesti: ['bestia', 'bestia'], punti: 340 },
  { id: 'zooDistratto', gesti: ['bestia', 'schivata', 'bestia'], punti: 560 },
  { id: 'faccendeDiCasa', gesti: ['schivata', 'fila', 'schivata'], punti: 420 },
  { id: 'traffico', gesti: ['zigzag', 'filo'], punti: 460 },
  { id: 'sangueFreddo', gesti: ['filo', 'perfetta'], punti: 620 },
  { id: 'regaloDiCompleanno', gesti: ['raro', 'fila'], punti: 360 },
  { id: 'dolceEAmaro', gesti: ['raro', 'schivata'], punti: 300 },
  { id: 'nervoso', gesti: ['zigzag', 'zigzag'], punti: 320 },
  { id: 'nienteDaDichiarare', gesti: ['pulito', 'schivata'], punti: 480 },
  { id: 'casaLontana', gesti: ['pulito', 'fila'], punti: 520 },
  { id: 'vistaMare', gesti: ['calamita', 'fila'], punti: 700 },
  { id: 'ordinariaAmministrazione', gesti: ['calamita', 'schivata'], punti: 760 },
  { id: 'cenaInRitardo', gesti: ['perfetta', 'fila', 'perfetta'], punti: 900 },
  { id: 'tuttiATavola', gesti: ['fila', 'raro', 'fila'], punti: 880 },
  { id: 'equilibrista', gesti: ['filo', 'zigzag', 'filo'], punti: 980 },
  { id: 'leggeDellaGiungla', gesti: ['bestia', 'perfetta', 'bestia'], punti: 1050 },
  { id: 'giornataNo', gesti: ['schivata', 'perfetta', 'filo', 'bestia'], punti: 1500 },
  { id: 'mutuoTrentennale', gesti: ['pulito', 'perfetta', 'pulito'], punti: 1800 },
  { id: 'amoreDiMamma', gesti: ['fila', 'filo', 'perfetta', 'fila'], punti: 2200 },
];

/** quanto è alta la parte che si riconosce da lontano, in metri: per le cose piatte è quello che ne sale (fumo, schegge, schizzi) */
const ALTE: Partial<Record<TipoId, number>> = {
  crepa: 2.6, voragine: 3, gorgo: 2.4, lastra: 2.2, fiamme: 3.2, buco: 4, vento: 4, frana: 2.6, colonna: 4.5, onda: 4.5, tromba: 8, geyser: 7, fontana: 7, lapilli: 5, nube: 7, valanga: 6, grandine: 5, bufera: 6, tornado: 10, fulmine: 10, grandinata: 5, meteora: 6, solare: 8, detriti: 3,
  bisonte: 2, cervo: 2.1, orso: 2.4, rinoceronte: 1.9, megattera: 4, squalo: 1.8, polpo: 2.6, albero: 6, alga: 5, deriva: 1.6, scoglio: 2.8, corallo: 2, pino: 6, stalattite: 5, iceberg: 3.6, albero_fuoco: 6, basalto: 4, sradicato: 4, foglie: 3, covone: 1.7, mucca: 2, orso_polare: 2.4, tricheco: 1.8, balena: 4, asteroide_albero: 4, cristallo: 3.4, anello: 2.6, luna: 2,
};
export const alteDi = (o: Ostacolo): number => ALTE[o.tipo] ?? 1.5;

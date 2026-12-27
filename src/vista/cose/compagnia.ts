/** Animali, persone, oggetti, alberi e rocce: chi sono, da dove arrivano e cosa fanno mentre gli si vola incontro. */
import * as THREE from 'three/webgpu';
import * as TSL from 'three/tsl';
import { ESITO } from '../../gioco/volo';
import { CORSIE, LARGA, TIPI, xDi, type Ostacolo, type TipoId } from '../../gioco/regole';
import { via } from '../via';
import { luci } from '../luci';
import type { Qualita } from '../scena';
import type { Attore, Istante } from './attori';
import { cosa } from './cosa';
import { PELLI } from './catalogo';
import { quadroU, Schiera, tempoU } from './schiera';
const { Fn, attribute, clamp, float, fract, length, mix, sin, smoothstep, varying, vec2, vec4 } = TSL as any;

const liscio = (a: number, b: number, x: number): number => { const u = Math.min(1, Math.max(0, (x - a) / (b - a))); return u * u * (3 - 2 * u); };
const corsieDi = (o: Ostacolo): number[] => { const r: number[] = []; for (let c = 0; c < CORSIE; c++) if (o.corsie & (1 << c)) r.push(c); return r; };
/** numeri a caso ma sempre gli stessi per la stessa cosa */
const caso = (seme: number, k: number): number => { const x = Math.sin(seme * 12.9898 + k * 78.233) * 43758.5453; return x - Math.floor(x); };
export interface Posa { yaw?: number; pitch?: number; roll?: number; s?: number; sx?: number; sy?: number; sz?: number; anim?: number; vento?: number; k?: number; vita?: number; ombra?: number; /** giro attorno al proprio asse, prima di tutto il resto */ torce?: number }
/** cosa succede attorno, per chi disegna polvere, schizzi e braci */
export type Effetto = 'polvere' | 'schizzo' | 'neve' | 'brace' | 'fuoco' | 'schegge' | 'foglie' | 'scintille';
export type Spara = (tipo: Effetto, m: number, x: number, y: number, forza: number) => void;

type Copione = (q: Istante, g: Compagnia) => void;
/** chi è disegnato di profilo si volta verso chi arriva mentre diventa vero; chi è disegnato di fronte ci guarda da subito */
const voltato = (q: Istante, id: string, fine = 0): number => { if ((PELLI[id]?.asse ?? 'lato') !== 'lato') return Math.PI + fine + (caso(q.o.seme, 3) - 0.5) * 0.25; const l = caso(q.o.seme, 5) < 0.5 ? -1 : 1; return l * (Math.PI / 2) * (1 + liscio(0.3, 0.8, q.vita) * (0.94 + 0.12 * caso(q.o.seme, 6))) + fine; };
const passaDiQui = (id: string, o: { y?: number; aria?: number; s?: number; gira?: number; fronte?: boolean; salta?: number } = {}): Copione => (q, g) => {
  const v = q.o.verso ?? 1, d = v * (q.o.ritmo ?? 14), u = (q.s - q.o.m) / Math.abs(d || 14), fluttua = (o.aria ?? 0) + (g.sospeso && !o.salta ? 0.55 : 0), sa = q.o.seme * 17;
  let y = (o.y ?? 0) + (fluttua ? fluttua + Math.sin(q.t * 1.5 + sa) * 0.22 : 0), pitch = 0;
  if (o.salta) { y += o.salta * (1 - u * u * 0.62); pitch = -u * 0.62; }
  const lento = g.sospeso || o.gira ? 1 : 0;
  g.metti(id, q, q.m + 0.6, q.x, y, { yaw: o.fronte ? Math.PI + Math.sin(q.t * 0.9 + sa) * 0.35 * (o.gira ?? 0.6) : (-v * Math.PI) / 2 + lento * Math.sin(q.t * 0.7 + sa) * 0.25, pitch: (o.fronte ? 0 : pitch) + lento * Math.sin(q.t * 0.8 + sa) * 0.16, roll: (o.fronte ? 0 : 0) + (o.gira ? Math.sin(q.t * 0.6 + sa) * 0.5 * o.gira : lento * Math.sin(q.t * 0.55 + sa) * 0.22), s: o.s });
};
const correIncontro = (id: string, o: { s?: number; y?: number } = {}): Copione => (q, g) => { g.metti(id, q, q.m + 1, q.x + Math.sin(q.t * 3 + q.o.seme * 9) * 0.08, o.y ?? 0, { yaw: voltato(q, id), s: o.s }); if (q.vita > 0.6 && Math.random() < q.dt * 9) g.spara('polvere', q.m, q.x, 0.1, 0.5); };
const staLi = (id: string, o: { s?: number; y?: number; gira?: number; aria?: number; fine?: number; sale?: number; cresce?: boolean } = {}): Copione => (q, g) => {
  const sa = q.o.seme * 11, n = corsieDi(q.o).length, su = o.sale ? -o.sale * (1 - liscio(0.12, 0.62, q.vita)) : 0, f = (o.aria ?? 0) + (g.sospeso ? 0.5 : 0), base = TIPI[q.o.tipo].corsie ? 2 : 1, k = o.cresce ? 0.25 + 0.75 * liscio(0.1, 0.65, q.vita) : 1;
  g.metti(id, q, q.m + 0.9, q.x, (o.y ?? 0) + su + (f ? f + Math.sin(q.t * 1.3 + sa) * 0.2 : 0), { yaw: o.gira ? q.t * o.gira + sa : voltato(q, id, o.fine ?? 0), roll: g.sospeso && f ? Math.sin(q.t * 0.6 + sa) * 0.3 : 0, s: (o.s ?? 1) * k, sx: Math.max(1, n) / base });
  if (o.sale && q.vita > 0.15 && q.vita < 0.6 && Math.random() < q.dt * 22) g.spara(g.schizza, q.m, q.x + (Math.random() - 0.5) * n * 2.2, 0.2, 0.8);
};
const branco = (id: string, per: number, o: { s?: number; y?: number; alto?: number; corre?: number; gira?: number } = {}): Copione => (q, g) => {
  let k = 0;
  for (const c of corsieDi(q.o)) for (let i = 0; i < per; i++, k++) {
    const a = caso(q.o.seme, k * 3 + 1), b = caso(q.o.seme, k * 3 + 2), d = caso(q.o.seme, k * 3 + 3), m = q.m + 0.7 + (per > 1 ? (i - (per - 1) / 2) * 1.1 : (a - 0.5) * 1.2) + Math.max(-1.2, q.manca) * (o.corre ?? 0);
    g.metti(id, q, m, xDi(c) + (b - 0.5) * (per > 1 ? 1.35 : 0.3), (o.y ?? 0) + (o.alto ? d * o.alto + Math.sin(q.t * 2.4 + k * 2) * 0.14 : 0), { yaw: o.gira ? q.t * o.gira * (d - 0.4) + k : voltato(q, id) + (a - 0.5) * 0.5, roll: o.gira ? q.t * o.gira * (b - 0.5) : 0, s: (o.s ?? 1) * (0.88 + 0.24 * d), k });
  }
  if (o.corre && !o.alto && q.vita > 0.5 && Math.random() < q.dt * 16) g.spara(g.schizza === 'polvere' ? 'polvere' : g.schizza, q.m, xDi(corsieDi(q.o)[0]) + (Math.random() - 0.5) * 2, 0.1, 0.7);
};
const rotola = (id: string, r: number, o: { base?: number; s?: number; brucia?: boolean; y?: number } = {}): Copione => (q, g) => {
  const n = corsieDi(q.o).length, tremola = Math.abs(Math.sin(q.m * 0.8)) * 0.12;
  g.metti(id, q, q.m + r, q.x, (o.y ?? r) + tremola, { pitch: -(q.m / r) * 0.9, yaw: 0, sx: n / (o.base ?? 1), s: o.s });
  if (q.vita > 0.5 && Math.random() < q.dt * 24) g.spara(o.brucia ? 'brace' : g.schizza, q.m + r, q.x + (Math.random() - 0.5) * n * 2, 0.2, 0.7);
  if (o.brucia) { g.fuoco(q, q.m + r, q.x, r * 0.9, r * 1.25, 0.9); }
};
/** cade di traverso, dal lato più vicino al bordo */
/** chiome rade: lo stesso albero due o tre volte, girato attorno al suo tronco */
const folto = (id: string, q: Istante): readonly (Posa & { torce: number })[] => {
  const v = liscio(0.62, 0.95, q.vita); // le copie sbocciano dal tronco quando il disegno si strappa
  return id === 'pino' && v > 0 ? [{ torce: 0 }, ...[2.1, 4.3].map((torce, k) => ({ torce, vita: 1, sx: v, sz: v, ombra: 0, k: k + 1 }))] : [{ torce: 0 }];
};
/** ai piedi di un tronco la terra è smossa: sassi mezzi sepolti attorno alle radici, mai un palo piantato nel foglio */
const piede = (q: Istante, g: Compagnia, x: number, m: number): void => {
  const v = liscio(0.5, 0.9, q.vita); if (v <= 0 || !g.schiere.has('sasso')) return;
  for (let i = 0; i < 9; i++) { const a = i * 0.698 + caso(q.o.seme, i) * 0.5, r = 0.26 + 0.42 * caso(q.o.seme, i + 20), d = 0.32 + 0.5 * caso(q.o.seme, i + 40); g.metti('sasso', q, m + Math.sin(a) * r, x + Math.cos(a) * r * 1.35, -0.08, { yaw: a * 3, s: d * v, sy: 0.7, k: i + 3, vita: 1, ombra: i % 3 ? 0 : 0.6 }); }
};
const cade = (id: string, o: { brucia?: boolean; alto: number } ): Copione => (q, g) => {
  const cc = corsieDi(q.o), n = cc.length;
  if (n === 1) { piede(q, g, q.x, q.m + 0.6); for (const f of folto(id, q)) g.metti(id, q, q.m + 0.6, q.x, 0, { s: 0.86, vento: 0.5, ...f }); if (o.brucia) for (let i = 0; i < 3; i++) g.fuoco(q, q.m + 0.6, q.x + (i - 1) * 0.5, 2.1 + i * 1.1, 1.3, 0.8); return; }
  const daSin = cc[0] <= CORSIE - 1 - cc[n - 1], x = daSin ? xDi(cc[0]) - LARGA * 0.75 : xDi(cc[n - 1]) + LARGA * 0.75, d = daSin ? 1 : -1, s = (n * LARGA + 1.9) / o.alto, u = Math.min(1, Math.max(0, (2.15 - q.manca) / 1.05)), rimbalzo = u >= 1 ? Math.abs(Math.sin(Math.min(1, (1.1 - q.manca) / 0.35) * Math.PI)) * 0.07 * Math.max(0, 1 - (1.1 - q.manca) / 0.35) : 0, a = (u * u * u - rimbalzo) * 1.5;
  piede(q, g, x, q.m + 0.6);
  for (const f of folto(id, q)) g.metti(id, q, q.m + 0.6, x, 0.25, { roll: -d * a, s, vento: u < 1 ? u * 2 : 0.3, ombra: 0.2, ...f });
  if (u > 0.96 && u < 1 && Math.random() < 0.8) for (let i = 0; i < 4; i++) g.spara(o.brucia ? 'brace' : g.schizza, q.m + 0.6, xDi(cc[i % n]) + Math.random() - 0.5, 0.3, 1);
  if (o.brucia) for (let i = 1; i <= 4; i++) { const l = ((i + 0.3) / 5) * o.alto * s; g.fuoco(q, q.m + 0.6, x + Math.sin(a) * d * l, 0.35 + Math.cos(a) * l, 1.15 + 0.25 * Math.sin(i * 3), 1); }
};
const dalCielo = (id: string, o: { da: number; s?: number; tardi?: boolean } ): Copione => (q, g) => {
  const [a, b] = o.tardi ? [0.72, 0.1] : [2, 1.2], u = Math.min(1, Math.max(0, (a - q.manca) / (a - b))), y = o.da * (1 - u * u), trema = o.tardi && u === 0 ? Math.sin(q.t * 40) * 0.03 * q.vita : 0, colpo = u >= 1 ? Math.max(0, 1 - (b - q.manca) / 0.25) : 0;
  g.metti(id, q, q.m + 0.8, q.x + trema, y, { yaw: caso(q.o.seme, 1) * 6, s: o.s, sy: 1 - colpo * 0.12, ombra: 1 - (y / o.da) * 0.8 });
  if (u > 0.94 && u < 1) for (let i = 0; i < 3; i++) g.spara(o.tardi ? 'schegge' : g.schizza, q.m + 0.8, q.x + Math.random() - 0.5, 0.2, 1);
};
/** più pezzi insieme */
const insieme = (...cc: Copione[]): Copione => (q, g) => { for (const c of cc) c(q, g); };

export const COSE_DI: Partial<Record<TipoId, { cose: readonly string[]; fai: Copione }>> = {
  bisonte: { cose: ['bisonte'], fai: branco('bisonte', 1, { corre: 5 }) }, cervo: { cose: ['cervo'], fai: passaDiQui('cervo') }, orso: { cose: ['orso'], fai: staLi('orso', { s: 1.2 }) }, cinghiale: { cose: ['cinghiale'], fai: correIncontro('cinghiale', { s: 1.2 }) }, muflone: { cose: ['muflone'], fai: passaDiQui('muflone', { s: 1.15 }) }, rinoceronte: { cose: ['rinoceronte'], fai: correIncontro('rinoceronte') },
  albero: { cose: ['albero', 'sasso'], fai: cade('albero', { alto: 7.2 }) }, tronco: { cose: ['tronco'], fai: rotola('tronco', 0.62, { base: 2, s: 1.15 }) }, radici: { cose: ['radici'], fai: staLi('radici', { sale: 2.4 }) }, masso: { cose: ['masso'], fai: dalCielo('masso', { da: 9 }) }, ceppo: { cose: ['ceppo'], fai: staLi('ceppo', { s: 1.1 }) },
  megattera: { cose: ['megattera'], fai: passaDiQui('megattera', { salta: 2.6, s: 0.78 }) }, squalo: { cose: ['squalo'], fai: (q, g) => { const su = liscio(0.75, 0.15, q.manca); g.metti('squalo', q, q.m + 1.4, q.x, -0.25 + su * 1.5, { yaw: voltato(q, 'squalo'), pitch: su * 0.42 }); if (q.vita > 0.5 && Math.random() < q.dt * 26) g.spara('schizzo', q.m, q.x, 0.2, 0.7 + su); } }, tonni: { cose: ['tonno'], fai: branco('tonno', 4, { y: 0.7, alto: 1.8, corre: 6 }) }, polpo: { cose: ['polpo'], fai: staLi('polpo', { y: 0.05, s: 1.3, sale: 1.6 }) }, tartaruga: { cose: ['tartaruga'], fai: staLi('tartaruga', { y: 1.1, s: 1.15 }) }, delfino: { cose: ['delfino'], fai: passaDiQui('delfino', { salta: 2 }) },
  scoglio: { cose: ['scoglio'], fai: staLi('scoglio', { sale: 2.2 }) }, alga: { cose: ['alga'], fai: staLi('alga', { s: 1, sale: 3 }) }, corallo: { cose: ['corallo'], fai: staLi('corallo', { sale: 2 }) }, deriva: { cose: ['deriva'], fai: (q, g) => { const n = corsieDi(q.o).length; g.metti('deriva', q, q.m + 0.8, q.x, 0.1 + Math.sin(q.t * 1.7) * 0.16, { roll: Math.sin(q.t * 1.2) * 0.06, sx: n / 3, sy: 1.1 }); if (q.vita > 0.4 && Math.random() < q.dt * 12) g.spara('schizzo', q.m, q.x + (Math.random() - 0.5) * n * 2.2, 0.2, 0.5); } },
  pipistrelli: { cose: ['pipistrello'], fai: branco('pipistrello', 3, { y: 1.0, alto: 1.7, corre: 5 }) }, lucertola: { cose: ['lucertola'], fai: passaDiQui('lucertola', { s: 1.12 }) }, corvi: { cose: ['corvo'], fai: branco('corvo', 3, { y: 1.1, alto: 1.5, corre: 0 }) }, iguana: { cose: ['komodo'], fai: staLi('komodo', { s: 1.45 }) },
  albero_fuoco: { cose: ['albero_secco', 'sasso'], fai: cade('albero_secco', { alto: 7, brucia: true }) }, basalto: { cose: ['basalto'], fai: staLi('basalto', { sale: 3.6 }) }, masso_fuoco: { cose: ['masso_fuoco'], fai: rotola('masso_fuoco', 1.05, { brucia: true, s: 0.92, y: 0 }) },
  orso_polare: { cose: ['orso_polare'], fai: staLi('orso_polare', { s: 1.1 }) }, tricheco: { cose: ['tricheco'], fai: staLi('tricheco', { s: 1.4 }) }, pinguini: { cose: ['pinguino'], fai: branco('pinguino', 3, { s: 1.9, corre: 7 }) }, lupo: { cose: ['lupo'], fai: correIncontro('lupo', { s: 1.25 }) },
  pino: { cose: ['pino'], fai: cade('pino', { alto: 7.4 }) }, stalattite: { cose: ['stalattite'], fai: dalCielo('stalattite', { da: 7.5, tardi: true }) }, iceberg: { cose: ['iceberg'], fai: staLi('iceberg', { sale: 3 }) },
  mucca: { cose: ['mucca'], fai: passaDiQui('mucca', { aria: 0.4, gira: 0.7 }) }, aquila: { cose: ['aquila'], fai: correIncontro('aquila', { y: 1.5, s: 1.25 }) }, oche: { cose: ['oca'], fai: branco('oca', 2, { y: 1.15, alto: 0.9, corre: 5, s: 1.5 }) }, civetta: { cose: ['gufo'], fai: passaDiQui('gufo', { y: 1.3, fronte: true, gira: 0.3 }) },
  sradicato: { cose: ['albero', 'radici'], fai: (q, g) => { const n = corsieDi(q.o).length, s = (n * LARGA + 1.2) / 7.2, r = Math.sin(q.t * 0.7) * 0.12, x0 = q.x - (n * LARGA) / 2 - 0.2; g.metti('albero', q, q.m + 0.8, x0, 1.5, { roll: -Math.PI / 2 + r, s, vento: 1.6 }); g.metti('radici', q, q.m + 0.8, x0, 1.5, { roll: -Math.PI / 2 + r, s: 0.36 * s, k: 1 }); if (Math.random() < q.dt * 14) g.spara('foglie', q.m, q.x + Math.random() * 3 - 1.5, 1.6, 0.6); } },
  ramo: { cose: ['ramo'], fai: passaDiQui('ramo', { y: 1.4, s: 1.5, fronte: true, gira: 3 }) }, covone: { cose: ['covone'], fai: rotola('covone', 1.05, { y: 0 }) }, foglie: { cose: ['foglie'], fai: branco('foglie', 1, { y: 1.5, alto: 0.4, corre: 6, gira: 2 }) },
  mucca_orbita: { cose: ['mucca'], fai: staLi('mucca', { gira: 0.55, y: 0.2 }) }, gatto: { cose: ['gatto'], fai: passaDiQui('gatto', { y: 1.1, gira: 0.9, s: 1.25 }) }, balena: { cose: ['balena'], fai: passaDiQui('balena', { y: 0.7, s: 0.68 }) }, manta: { cose: ['manta'], fai: branco('manta', 1, { y: 1.3, alto: 0.7, corre: 5, s: 1.1 }) },
  asteroide_albero: { cose: ['zolla', 'alberello'], fai: (q, g) => { const y = 1 + Math.sin(q.t * 1.1) * 0.15, w = q.t * 0.35 + q.o.seme * 9; g.metti('zolla', q, q.m + 0.9, q.x, y, { yaw: w }); g.metti('alberello', q, q.m + 0.9, q.x, y + 0.32, { yaw: w, s: 0.72, k: 1 }); } }, cristallo: { cose: ['cristallo'], fai: staLi('cristallo', { cresce: true, fine: 0.1 }) }, anello: { cose: ['anello'], fai: branco('anello', 1, { y: 1.6, gira: 0.8, corre: 3 }) }, luna: { cose: ['luna'], fai: rotola('luna', 1.2, { y: 1.7 }) },
  auto: { cose: ['auto'], fai: passaDiQui('auto', { s: 0.86, aria: 0.25, gira: 0.35 }) }, tavolo: { cose: ['tavolo'], fai: staLi('tavolo', { s: 1.25, aria: 0.2 }) }, divano: { cose: ['divano'], fai: passaDiQui('divano', { fronte: true, aria: 0.4, gira: 0.5 }) }, pianoforte: { cose: ['pianoforte'], fai: staLi('pianoforte') }, frigorifero: { cose: ['frigorifero'], fai: correIncontro('frigorifero', { y: 0.1 }) }, armadio: { cose: ['armadio'], fai: staLi('armadio') }, pendola: { cose: ['pendola'], fai: passaDiQui('pendola', { fronte: true, aria: 0.1, gira: 0.3 }) }, materasso: { cose: ['materasso'], fai: passaDiQui('materasso', { fronte: true, y: 1.1, gira: 0.8 }) }, cassa: { cose: ['cassa'], fai: correIncontro('cassa', { s: 1.1 }) }, valigia: { cose: ['valigia'], fai: passaDiQui('valigia', { fronte: true, y: 1.2, gira: 0.9 }) }, bancone: { cose: ['bancone'], fai: staLi('bancone') }, betoniera: { cose: ['betoniera'], fai: staLi('betoniera') }, tavolata: { cose: ['tavolata'], fai: passaDiQui('tavolata', { fronte: true, aria: 0.5, gira: 0.12 }) }, scala: { cose: ['scala'], fai: passaDiQui('scala', { fronte: true, y: 1.6, gira: 1.4 }) },
  impiegato: { cose: ['impiegato'], fai: passaDiQui('impiegato') }, cameriere: { cose: ['cameriere'], fai: passaDiQui('cameriere') }, invitata: { cose: ['invitata'], fai: staLi('invitata') }, nonna: { cose: ['nonna'], fai: passaDiQui('nonna') }, corridore: { cose: ['corridore'], fai: correIncontro('corridore') }, traslocatore: { cose: ['traslocatore'], fai: staLi('traslocatore') }, distratto: { cose: ['distratto'], fai: passaDiQui('distratto') }, fattore: { cose: ['fattore'], fai: staLi('fattore') }, zia: { cose: ['zia'], fai: passaDiQui('zia') },
};
void insieme;

// ------------------------------------------------------------------ l'ombra che le tiene per terra
const MAX_O = 96;
class Ombre {
  readonly mesh: THREE.Mesh;
  private d = new Float32Array(MAX_O * 16);
  private b = new THREE.InstancedInterleavedBuffer(this.d, 16, 1);
  private g = new THREE.InstancedBufferGeometry();
  private n = 0;
  constructor() {
    const { g, b } = this; b.setUsage(THREE.DynamicDrawUsage);
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-0.5, 0, -0.5, 0.5, 0, -0.5, -0.5, 0, 0.5, 0.5, 0, 0.5]), 3)); g.setIndex([0, 2, 1, 1, 2, 3]);
    ['ma', 'mb', 'mc', 'md'].forEach((k, i) => g.setAttribute(k, new THREE.InterleavedBufferAttribute(b, 4, i * 4)));
    const m = new THREE.MeshBasicNodeMaterial({ name: 'compagnia', forceSinglePass: true, transparent: true, depthWrite: false, fog: false, toneMapped: false, side: THREE.DoubleSide }), P = attribute('position', 'vec3') as any, D = attribute('md', 'vec4') as any, V = varying(vec4(0)) as any, U = varying(vec2(0)) as any;
    m.positionNode = Fn(() => { const h = vec4(P, 1), A = attribute('ma', 'vec4') as any, B = attribute('mb', 'vec4') as any, C = attribute('mc', 'vec4') as any; V.assign(D); U.assign(P.xz); return (TSL as any).vec3(A.dot(h), B.dot(h), C.dot(h)); })();
    m.colorNode = Fn(() => {
      const r = length(U).mul(2), morbida = smoothstep(1, 0.15, r).mul(0.62), righe = smoothstep(0.62, 0.72, fract(U.x.mul(V.z).add(U.y.mul(V.w)).mul(2.3).add(sin(U.y.mul(9)).mul(0.08)))).mul(smoothstep(1, 0.93, r.add(sin(U.x.mul(31)).mul(0.03)))).mul(0.8);
      return vec4(vec2(0.012).xyy, clamp(mix(righe, morbida, V.x), 0, 1).mul(V.y));
    })();
    this.mesh = new THREE.Mesh(g, m); this.mesh.frustumCulled = false; this.mesh.renderOrder = -11;
  }
  inizia(): void { this.n = 0; }
  metti(m: THREE.Matrix4, w: number, l: number, vero: number, forza: number): void { if (this.n >= MAX_O || forza < 0.02) return; const e = m.elements, d = this.d, k = this.n++ * 16; for (let r = 0; r < 3; r++) { d[k + r * 4] = e[r] * w; d[k + r * 4 + 1] = e[4 + r]; d[k + r * 4 + 2] = e[8 + r] * l; d[k + r * 4 + 3] = e[12 + r] + e[4 + r] * 0.035; } d[k + 12] = vero; d[k + 13] = forza; d[k + 14] = w; d[k + 15] = l; }
  fine(): void { this.g.instanceCount = this.n; this.mesh.visible = this.n > 0; this.b.clearUpdateRanges(); this.b.addUpdateRange(0, this.n * 16); this.b.needsUpdate = true; }
  libera(): void { this.g.dispose(); (this.mesh.material as THREE.Material).dispose(); }
}

// ------------------------------------------------------------------
export class Compagnia {
  readonly gruppo = new THREE.Group();
  readonly schiere = new Map<string, Schiera>();
  readonly ombre = new Ombre();
  /** niente terra sotto: tutto galleggia */
  sospeso = false;
  /** cosa si solleva quando qualcosa esce dal suolo */
  schizza: Effetto = 'polvere';
  spara: Spara = () => {};
  /** fiamma attaccata a qualcosa: ci pensa chi disegna il fuoco */
  fiamma: (m: number, x: number, y: number, alta: number, forza: number, seme: number) => void = () => {};
  private M = new THREE.Matrix4();
  private L = new THREE.Matrix4();
  private E = new THREE.Euler(0, 0, 0, 'YXZ');
  private Q = new THREE.Quaternion();
  private P = new THREE.Vector3();
  private S = new THREE.Vector3();
  constructor(readonly q: Qualita) { this.gruppo.add(this.ombre.mesh); }
  static cose(tipi: Iterable<TipoId>): Set<string> { const s = new Set<string>(); for (const t of tipi) for (const c of COSE_DI[t]?.cose ?? []) s.add(c); return s; }
  /** scarica e basta, prima ancora che ci sia dove disegnare */
  static async scorta(tipi: Iterable<TipoId>, piena: boolean): Promise<void> { await Promise.all([...Compagnia.cose(tipi)].map((id) => cosa(PELLI[id]?.da ?? id, piena))); }
  /** carica quello che serve e costruisce le schiere; chiama `passo` a ogni cosa pronta */
  async prepara(ids: ReadonlySet<string>, passo: (() => void) | undefined, compila: (o: THREE.Object3D, immagini?: readonly (THREE.Texture | null)[]) => Promise<void>, inVolo: boolean): Promise<void> {
    const piena = this.q.id !== 'bassa', una = async (id: string): Promise<void> => {
      const gia = this.schiere.get(id);
      if (gia) { if (!gia.calda) { gia.calda = true; await compila(gia.gruppo, gia.immagini).catch(() => undefined); if (inVolo) this.nuove.push(gia); } return passo?.(); }
      const pelle = PELLI[id] ?? { asse: 'lato' as const }, c = await cosa(pelle.da ?? id, piena);
      if (!this.schiere.has(id)) { const s = new Schiera(c, pelle, /^(sasso|grandine|lastrone|lapillo|pipistrello|pinguino|corvo|oca|tonno|guglia)$/.test(id) ? 110 : 30, { gusci: { bassa: 4, media: 8, alta: 12 }[this.q.id], ombre: this.q.id === 'alta', fini: piena }); s.calda = true; await compila(s.gruppo, s.immagini).catch(() => undefined); this.schiere.set(id, s); this.gruppo.add(s.gruppo); if (inVolo) this.nuove.push(s); }
      passo?.();
    };
    // all'inizio tutte insieme; in volo una alla volta
    if (inVolo) for (const id of ids) await una(id); else await Promise.all([...ids].map(una));
  }
  /** appena arrivate in volo: una alla volta si disegnano grandi zero, così anche la loro ombra ha il programma pronto */
  private nuove: Schiera[] = [];
  private conta = 0;
  inizia(t: number, quadro: number): void {
    quadroU.value = quadro; tempoU.value = t; for (const s of this.schiere.values()) s.inizia(); this.ombre.inizia();
    if (this.nuove.length && ++this.conta % 8 === 0) this.nuove.shift()!.metti(this.M.makeScale(0, 0, 0), 1, 0, 0.5, 0);
  }
  fine(): void { for (const s of this.schiere.values()) s.fine(); this.ombre.fine(); }
  fuoco(q: Istante, m: number, x: number, y: number, alta: number, forza: number): void { const f = forza * liscio(0.35, 0.8, q.vita) * (q.esito === ESITO.sciolto || q.esito === ESITO.spazzato ? Math.max(0, 1 - q.dopo * 3) : 1); if (f > 0.02) this.fiamma(m, x, y, alta, f, q.o.seme * 100 + x * 3 + y * 7); }

  metti(id: string, q: Istante, m: number, x: number, y: number, p: Posa): void {
    const sc = this.schiere.get(id);
    if (!sc || m - q.s > this.q.lontano * 0.8 || m - q.s < -14) return;
    const { M, L, E, Q, P, S } = this, k = p.k ?? 0;
    let { yaw = 0, pitch = 0, roll = 0 } = p, vita = p.vita ?? q.vita, s = p.s ?? 1, via2 = 0;
    // spazzato via da un potere, o sciolto di nuovo in inchiostro
    if (q.esito === ESITO.spazzato) { const d = x >= 0 ? 1 : -1, u = q.dopo; x += d * u * (9 + k * 2); y += u * 7 - u * u * 3; roll -= d * u * 5; yaw += u * 4; m += u * 14; }
    else if (q.esito === ESITO.sciolto) { vita = Math.min(vita, Math.max(0, 1 - q.dopo * 4)); s *= Math.max(0.01, 1 - Math.max(0, q.dopo - 0.2) * 2.4); if (q.dopo > 0.6) via2 = 1; }
    else if (q.esito === ESITO.colpito) { const u = Math.min(1, q.dopo * 4); s *= 1 + Math.sin(u * Math.PI) * 0.12; }
    if (via2) return;
    // da lontano nasce dal foglio
    s *= Math.min(1, Math.max(0.02, (this.q.lontano * 0.8 - (m - q.s)) / 14));
    via.matrice(m, x, y, M);
    if (!p.ombra || p.ombra > 0) this.ombraDi(sc, m, x, y, s, yaw, vita, p.ombra ?? 1);
    E.set(pitch, yaw, roll); Q.setFromEuler(E); P.set(0, 0, 0); S.set(s * (p.sx ?? 1), s * (p.sy ?? 1), s * (p.sz ?? 1)); L.compose(P, Q, S); M.multiply(L); if (p.torce) M.multiply(L.makeRotationY(p.torce));
    const seme = (q.o.seme * 7.3 + k * 0.37) % 1, t = vita < 0.35 ? Math.floor(q.t * 7) / 7 : q.t;
    sc.metti(M, vita, p.anim ?? t / sc.c.dura + seme * 3, seme, p.vento ?? 0);
  }
  private O = new THREE.Matrix4();
  private ombraDi(sc: Schiera, m: number, x: number, y: number, s: number, yaw: number, vita: number, forza: number): void {
    if (this.sospeso) return;
    const { sp } = sc.c, a = Math.abs(Math.sin(yaw)), b = Math.abs(Math.cos(yaw)), w = (sp[0] * b + sp[2] * a) * s * 1.1, l = (sp[2] * b + sp[0] * a) * s * (0.35 + 0.65 * vita) * 1.15, alto = Math.max(0, y);
    this.ombre.metti(via.matrice(m, x, 0, this.O), w * (1 + alto * 0.12), Math.max(0.5, l) * (1 + alto * 0.12), vita, forza * (1 / (1 + alto * 0.35)) * (luci.giorno.value.r * 0.5 + 0.5));
  }
  attore(t: TipoId): Attore | null {
    const c = COSE_DI[t];
    if (!c) return null;
    const gruppo = new THREE.Object3D(), g = this;
    return { gruppo, metti() {}, aggiorna(q) { c.fai(q, g); }, togli() {} };
  }
  /** butta quello che non serve più */
  sfoltisci(tieni: ReadonlySet<string>): void { for (const [k, s] of [...this.schiere]) if (!tieni.has(k)) { this.gruppo.remove(s.gruppo); s.libera(); this.schiere.delete(k); } }
  libera(): void { this.sfoltisci(new Set()); this.ombre.libera(); }
}
export { float };

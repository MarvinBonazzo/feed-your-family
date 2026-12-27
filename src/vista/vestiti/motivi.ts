/** Fantasie per i vestiti: tutte a pennarello, tutte fatte a mano. */
import type { Penna, P } from '../penna';
import { tinta, type CapoVestito, type Forme, type Parte, type ZonaId } from './atlante';

export interface Tela { p: Penna; w: number; h: number; z: ZonaId; dietro: boolean; busto: boolean; manica: boolean; gamba: boolean; gonna: boolean; bacino: boolean }
export type Motivo = (t: Tela) => void;
export const N = '#17151a';
const zone = (f: Forme, parte: Parte): ZonaId[] => [...(f.busto ? (['bustoD', 'bustoA'] as const) : []), ...(f.manica ? (['manicaS', 'manicaD'] as const) : []), ...(f.gamba ? (['gambaS', 'gambaD'] as const) : []), ...(f.gonna ? (['gonnaD', 'gonnaA'] as const) : []), ...(f.bacino ? (['bacinoD', 'bacinoA'] as const) : []), ...(f.scarpa ? (['scarpa', 'scarpaSu'] as const) : []), ...(parte === 'gadget' ? (['extra', 'mantello'] as const) : [])];
/** un capo: tinta di fondo e motivi sopra, su tutte le zone che la sua sagoma usa */
export function capo(id: string, parte: Parte, forme: Forme, fondo: string, ...mm: Motivo[]): CapoVestito {
  return { id, parte, forme, dipingi: (d) => { for (const z of zone(forme, parte)) d(z, (p, w, h) => { tinta(p, w, h, fondo, { angolo: z.startsWith('gamba') || z.startsWith('gonna') ? -1.45 : -1.1 }); const t: Tela = { p, w, h, z, dietro: z.endsWith('D') && !z.startsWith('manica') && !z.startsWith('gamba'), busto: z.startsWith('busto'), manica: z.startsWith('manica'), gamba: z.startsWith('gamba'), gonna: z.startsWith('gonna'), bacino: z.startsWith('bacino') }; for (const m of mm) m(t); }); } };
}
// ---- quando
export const solo = (q: (t: Tela) => boolean, ...mm: Motivo[]): Motivo => (t) => { if (q(t)) for (const m of mm) m(t); };
export const busto = (...mm: Motivo[]): Motivo => solo((t) => t.busto, ...mm);
export const schiena = (...mm: Motivo[]): Motivo => solo((t) => t.z === 'bustoD', ...mm);
export const petto = (...mm: Motivo[]): Motivo => solo((t) => t.z === 'bustoA', ...mm);
export const maniche = (...mm: Motivo[]): Motivo => solo((t) => t.manica, ...mm);
export const gambe = (...mm: Motivo[]): Motivo => solo((t) => t.gamba, ...mm);
export const gonne = (...mm: Motivo[]): Motivo => solo((t) => t.gonna, ...mm);
export const bacini = (...mm: Motivo[]): Motivo => solo((t) => t.bacino, ...mm);
export const suola = (...mm: Motivo[]): Motivo => solo((t) => t.z === 'scarpa', ...mm);
export const gambale = (...mm: Motivo[]): Motivo => solo((t) => t.z === 'scarpaSu', ...mm);
// ---- cosa
export const tinge = (c: string): Motivo => ({ p, w, h }) => tinta(p, w, h, c);
export const righe = (c: string, passo = 30, l = 11, da = 14): Motivo => ({ p, w, h }) => { for (let y = da; y < h + 4; y += passo) p.linea([[-4, y], [w / 2, y + 2], [w + 4, y]], { w: l, c }); };
export const strisce = (c: string, passo = 30, l = 9, da = 12): Motivo => ({ p, w, h }) => { for (let x = da; x < w; x += passo) p.linea([[x, -4], [x + 1, h + 4]], { w: l, c }); };
export const quadri = (a: string, b: string, passo = 44): Motivo => (t) => { t.p.t.save(); t.p.t.globalAlpha = 0.55; righe(a, passo, passo * 0.4)(t); strisce(b, passo, passo * 0.4)(t); t.p.t.restore(); };
/** stoffa scozzese: fasce larghe che si incrociano, e in mezzo i fili sottili */
export const tartan = (fascia: string, filo: string, filo2: string): Motivo => ({ p, w, h }) => {
  const n = 3, a = w / n, m = Math.max(2, Math.round(h / a)), b = h / m;
  for (const v of [true, false]) for (let i = 0; i < (v ? n : m); i++) {
    const s = v ? a : b, u = (i + 0.5) * s, L = (o: number, q: number, c: string, alfa: number): void => { p.linea(v ? [[u + o, 0], [u + o, h]] : [[0, u + o], [w, u + o]], { w: q, c, alfa, trema: 0.8 }); };
    L(0, s * 0.42, fascia, 0.6); L(s * 0.5, 4.5, filo, 0.95); L(0, 3.5, filo2, 0.9);
  }
};
/** semina un disegnino a righe sfalsate */
export const semina = (f: (p: Penna, x: number, y: number, i: number) => void, passo = 46, da = 24): Motivo => ({ p, w, h }) => { let i = 0; for (let y = da, r = 0; y < h + 8; y += passo * 0.84, r++) for (let x = (r % 2 ? passo * 0.55 : passo * 0.1) + 6; x < w + 6; x += passo) f(p, x + (p.caso.n() - 0.5) * 7, y + (p.caso.n() - 0.5) * 7, i++); };
export const cuore = (x: number, y: number, r: number): P[] => [[x, y + r], [x - r, y - r * 0.1], [x - r * 0.55, y - r * 0.8], [x, y - r * 0.3], [x + r * 0.55, y - r * 0.8], [x + r, y - r * 0.1]];
export const stella = (x: number, y: number, r: number, n = 5): P[] => Array.from({ length: n * 2 }, (_, i) => { const a = (i / n) * Math.PI - Math.PI / 2, k = i % 2 ? r * 0.45 : r; return [x + Math.cos(a) * k, y + Math.sin(a) * k] as P; });
export const pois = (c: string, r = 8, passo = 40): Motivo => semina((p, x, y) => p.pieno(p.giro(x, y, r), c), passo);
export const cuori = (c: string, r = 11, passo = 42): Motivo => semina((p, x, y) => p.pieno(cuore(x, y, r), c, { morbido: true }), passo);
export const fiori = (c: string, dentro = '#ffd84d', r = 7, passo = 54): Motivo => semina((p, x, y) => { for (let i = 0; i < 5; i++) { const a = (i / 5) * 6.283; p.pieno(p.giro(x + Math.cos(a) * r * 1.25, y + Math.sin(a) * r * 1.25, r), c); } p.pieno(p.giro(x, y, r * 0.75), dentro); }, passo);
export const macchie = (fuori: string, dentro: string, passo = 38): Motivo => semina((p, x, y, i) => { const a = i * 1.7, r = 9 + (i % 3) * 1.6; p.pieno(p.giro(x, y, r * 0.62, r * 0.5), dentro); /* la rosetta: due o tre tratti spezzati attorno al centro scuro */ for (let k = 0; k < 2 + (i % 2); k++) p.arco(x, y, r, r * 0.84, a + k * 2.15, a + k * 2.15 + 1.45, { w: 6.5, c: fuori, trema: 1.4 }); }, passo);
export const mimetica = (a: string, b: string): Motivo => semina((p, x, y, i) => p.pieno([[x - 26, y], [x - 8, y - 16], [x + 14, y - 10], [x + 28, y + 6], [x + 6, y + 16], [x - 14, y + 12]], i % 2 ? a : b, { morbido: true }), 50, 10);
export const scritta = (s: string, c: string, alta = 60, y = 0.6, o: { bordo?: string } = {}): Motivo => ({ p, w, h }) => { p.scritta(s, w / 2, h * y, alta, { c, centro: true, bordo: o.bordo }); };
export const disegna = (f: (p: Penna, w: number, h: number) => void): Motivo => ({ p, w, h }) => f(p, w, h);
export const orlo = (c: string, l = 16): Motivo => ({ p, w, h }) => { p.linea([[-4, h - l * 0.5], [w + 4, h - l * 0.5]], { w: l, c }); };
export const cinta = (c: string, l = 16): Motivo => ({ p, w }) => { p.linea([[-4, l * 0.6], [w + 4, l * 0.6]], { w: l, c }); };
/** davanti aperto: si vede quello che c'è sotto, con i risvolti */
export const aperta = (sotto: string, risvolto: string, largo = 0.13): Motivo => petto(({ p, w, h }) => { p.pieno([[w * (0.5 - largo * 1.4), 0], [w * (0.5 + largo * 1.4), 0], [w * (0.5 + largo * 0.5), h], [w * (0.5 - largo * 0.5), h]], sotto); for (const d of [-1, 1]) { p.pieno([[w * (0.5 + d * largo * 1.4), 0], [w * (0.5 + d * largo * 2.7), 0], [w * (0.5 + d * largo * 2.1), h * 0.34], [w * (0.5 + d * largo), h * 0.44]], risvolto); p.linea([[w * (0.5 + d * largo * 1.4), 0], [w * (0.5 + d * largo * 0.5), h]], { w: 6 }); p.linea([[w * (0.5 + d * largo * 2.7), 0], [w * (0.5 + d * largo * 2.1), h * 0.34], [w * (0.5 + d * largo), h * 0.44]], { w: 4 }); } });
export const bottoni = (c: string, n = 4, x = 0.5): Motivo => petto(({ p, w, h }) => { for (let i = 0; i < n; i++) { p.pieno(p.giro(w * x, h * (0.2 + (i * 0.68) / n), 7), c); p.tondo(w * x, h * (0.2 + (i * 0.68) / n), 7, 7, { w: 3 }); } });
export const cerniera = (c = '#c9c6d0'): Motivo => petto(({ p, w, h }) => { p.linea([[w / 2, 0], [w / 2, h]], { w: 9, c }); for (let y = 8; y < h; y += 13) p.linea([[w / 2 - 7, y], [w / 2 + 7, y]], { w: 3 }); });
export const cuciture = (c: string): Motivo => (t) => { const { p, w, h } = t, o = { w: 4, c }; if (t.z === 'bustoD') p.linea([[14, 58], [w - 14, 62]], o).linea([[w * 0.3, 60], [w * 0.33, h]], o).linea([[w * 0.7, 60], [w * 0.67, h]], o); else if (t.manica) p.linea([[0, h - 28], [w, h - 28]], o); else if (t.gamba) p.linea([[w * 0.5, 0], [w * 0.5, h]], o); else if (t.z === 'bacinoD') for (const d of [0, 98]) p.linea([[24 + d, 48], [70 + d, 48], [68 + d, 92], [47 + d, 104], [26 + d, 92]], { w: 4, c, chiuso: true }); else if (t.z === 'scarpa') p.linea([[10, h * 0.42], [w - 10, h * 0.42]], o); };
export const pieghe = (c: string, n = 6): Motivo => ({ p, w, h }) => { for (let i = 1; i < n; i++) p.linea([[w * (0.5 + (i / n - 0.5) * 0.62), 22], [w * (i / n), h]], { w: 4, c }); };
export const lacci = (c = '#ffffff', n = 3): Motivo => suola(({ p, w }) => { for (let i = 0; i < n; i++) p.linea([[22, 44 + i * 18], [w - 22, 40 + i * 18]], { w: 5, c }); });
/** una toppa tonda con dentro un disegno, in mezzo alla schiena */
export const toppa = (c: string, r: number, f: (p: Penna, x: number, y: number) => void, y = 0.52): Motivo => schiena(({ p, w, h }) => { p.pieno(p.giro(w / 2, h * y, r), c); p.tondo(w / 2, h * y, r, r, { w: 6 }); f(p, w / 2, h * y); });
export const pelo = (c: string, fitto = 520): Motivo => ({ p, w, h }) => { for (let i = 0; i < (fitto * w * h) / 65536; i++) { const x = p.caso.n() * w, y = p.caso.n() * h; p.linea([[x, y], [x + (p.caso.n() - 0.5) * 10, y + 14]], { w: 3, c, trema: 0.6 }); } };
export const strappi = (c = '#ffffff'): Motivo => gambe(({ p, w, h }) => { for (const y of [0.42, 0.62]) { p.pieno([[w * 0.26, h * y], [w * 0.74, h * y - 6], [w * 0.7, h * y + 20], [w * 0.3, h * y + 24]], c); for (let i = 0; i < 4; i++) p.linea([[w * 0.28, h * y + 4 + i * 5], [w * 0.72, h * y + i * 5]], { w: 2, c: '#8fa6d6' }); } });

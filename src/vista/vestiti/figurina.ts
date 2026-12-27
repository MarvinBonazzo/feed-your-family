/** Un vestito da solo, steso su un foglietto trasparente: è quello che vola via dopo un colpo e quello che si ritrova per strada. */
import * as THREE from 'three/webgpu';
import { Penna, type P } from '../penna';
import type { CapoVestito, Dipinge, ZonaId } from './atlante';

const N = 384, NERO = '#141217';
const GRANDI: Record<ZonaId, [number, number]> = { bustoD: [256, 256], bustoA: [256, 256], manicaS: [96, 256], manicaD: [96, 256], gambaS: [128, 256], gambaD: [128, 256], bacinoD: [192, 128], bacinoA: [192, 128], scarpa: [96, 128], scarpaSu: [96, 64], gonnaD: [256, 256], gonnaA: [256, 256], mantello: [256, 288], extra: [256, 256], bianco: [20, 20] };
/** quelli che hanno il bello sulla schiena, che poi è il lato che si vede correndo */
const DIETRO = new Set(['m_m_evaso', 'm_m_mamma', 'm_m_armatura', 'm_g_chiodo', 'm_g_jeans', 'm_g_accappatoio', 'f_m_dieci', 'f_g_pelle', 'f_g_salvataggio']);
export function figurina(c: CapoVestito, lato = N): HTMLCanvasElement {
  const out = document.createElement('canvas'), zone = new Map<ZonaId, HTMLCanvasElement>();
  out.width = out.height = lato;
  let n = 1;
  const dip: Dipinge = (z, come) => { const [w, h] = GRANDI[z], q = document.createElement('canvas'); q.width = w; q.height = h; come(new Penna(q.getContext('2d')!, (n++ * 7919 + z.length * 31) | 0, 6), w, h); zone.set(z, q); };
  c.dipingi?.(dip);
  const t = out.getContext('2d')!, pezzi: { pp: P[]; z: ZonaId; riq: [number, number, number, number]; gira?: number }[] = [], f = c.forme ?? {};
  // misure in metri, centrate; poi si adatta tutto al foglio
  const add = (pp: P[], z: ZonaId): void => { const xs = pp.map((p) => p[0]), ys = pp.map((p) => p[1]), x0 = Math.min(...xs), y0 = Math.min(...ys); pezzi.push({ pp, z, riq: [x0, y0, Math.max(...xs) - x0, Math.max(...ys) - y0] }); };
  if (c.parte === 'scarpe') {
    for (const [x, a] of [[-0.17, -0.12], [0.17, 0.12]]) {
      const alta = 0.13 + (f.scarpa?.alta ?? 0.04) * 1.2, q = (u: number, v: number): P => { const r = Math.cos(a), s = Math.sin(a); return [x + u * r - v * s, u * s + v * r]; };
      add([q(-0.12, -alta), q(0.02, -alta), q(0.05, -0.09), q(0.17, -0.05), q(0.19, 0.03), q(-0.12, 0.03)], 'scarpa');
    }
  } else {
    if (f.gonna) { const s = f.gonna, l = s.lunga + 0.08; add([[-0.14, 0], [0.14, 0], [0.14 + s.svasa / 2 + 0.05, l], [-0.14 - s.svasa / 2 - 0.05, l]], 'gonnaA'); }
    if (f.gamba) { const g = f.gamba, l = 0.8 * g.lunga, w = g.su * 1.05; add([[-0.02, 0.06], [-0.02 - w, 0.02], [-0.08 - g.giu, l], [-0.07, l]], 'gambaS'); add([[0.02, 0.06], [0.02 + w, 0.02], [0.08 + g.giu, l], [0.07, l]], 'gambaD'); }
    if (f.bacino && c.parte === 'pantaloni' && !f.gonna) add([[-0.18, -0.07], [0.18, -0.07], [0.2, 0.09], [0.0, 0.13], [-0.2, 0.09]], 'bacinoA');
    if (c.parte === 'mutande' && f.bacino) { const g = f.bacino.giu, w = f.bacino.largo / 2 + 0.05; add(g > 0.1 ? [[-w, -0.1], [w, -0.1], [w + 0.03, 0.13], [0.03, 0.14], [0, 0.07], [-0.03, 0.14], [-w - 0.03, 0.13]] : [[-w, -0.09], [w, -0.09], [w, -0.02], [0.05, 0.12], [-0.05, 0.12], [-w, -0.02]], 'bacinoA'); }
    if (f.manica) { const m = f.manica, l = 0.52 * m.lunga + 0.05, s = f.busto?.spalle ?? 0.38; for (const d of [-1, 1]) add([[d * s * 0.42, -0.25], [d * (s * 0.42 + l * 0.72), -0.25 + l * 0.7], [d * (s * 0.42 + l * 0.72 - m.giu * 0.7), -0.25 + l * 0.7 + m.giu * 0.62], [d * s * 0.36, -0.25 + m.su * 1.25]], d < 0 ? 'manicaS' : 'manicaD'); }
    if (f.busto) { const b = f.busto, l = 0.22 + Math.max(-0.02, b.lunga); add([[-b.spalle * 0.22, -0.28], [b.spalle * 0.22, -0.28], [b.spalle * 0.5, -0.23], [b.spalle * 0.47 - b.vita * 0.5, 0.02], [b.orlo * 0.52, l], [-b.orlo * 0.52, l], [-b.spalle * 0.47 + b.vita * 0.5, 0.02], [-b.spalle * 0.5, -0.23]], DIETRO.has(c.id) ? 'bustoD' : 'bustoA'); }
  }
  if (!pezzi.length) return out;
  const x0 = Math.min(...pezzi.map((p) => p.riq[0])), y0 = Math.min(...pezzi.map((p) => p.riq[1])), x1 = Math.max(...pezzi.map((p) => p.riq[0] + p.riq[2])), y1 = Math.max(...pezzi.map((p) => p.riq[1] + p.riq[3]));
  const k = (lato * 0.84) / Math.max(x1 - x0, y1 - y0), X = (x: number): number => lato / 2 + (x - (x0 + x1) / 2) * k, Y = (y: number): number => lato / 2 + (y - (y0 + y1) / 2) * k, w = lato * 0.024, penna = new Penna(t, 5, w, NERO, 1.2);
  for (const alone of [true, false]) for (const p of pezzi) {
    const q = p.pp.map(([x, y]) => [X(x), Y(y)] as P);
    if (alone) { penna.pieno(q, '#ffffff'); penna.linea(q, { w: w * 3.2, c: '#ffffff', chiuso: true, trema: 0 }); continue; }
    const z = zone.get(p.z) ?? zone.get('bustoA') ?? [...zone.values()][0];
    t.save();
    t.beginPath(); q.forEach((v, i) => (i ? t.lineTo(...v) : t.moveTo(...v))); t.closePath(); t.clip();
    if (z) t.drawImage(z, X(p.riq[0]), Y(p.riq[1]), p.riq[2] * k, p.riq[3] * k); else { t.fillStyle = '#fff'; t.fill(); }
    t.restore();
    penna.linea(q, { w, chiuso: true });
  }
  return out;
}
/** lo stesso foglietto, da mettere nel mondo */
export function volantino(c: CapoVestito, alto = 0.95): THREE.Mesh {
  const x = new THREE.CanvasTexture(figurina(c));
  x.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(alto, alto), new THREE.MeshBasicNodeMaterial({ map: x, transparent: true, alphaTest: 0.08, side: THREE.DoubleSide, fog: false }));
  m.renderOrder = 3;
  return m;
}

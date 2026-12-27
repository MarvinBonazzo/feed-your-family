/** Legge un file BVH e calcola dove sta ogni giunto, fotogramma per fotogramma. */
import { readFileSync } from 'node:fs';
const G = Math.PI / 180;
export function leggi(file) {
  const w = readFileSync(file, 'utf8').split(/\s+/); let i = 0;
  const ossa = []; const pila = []; let canali = 0;
  while (w[i] !== 'MOTION') {
    if (w[i] === 'ROOT' || w[i] === 'JOINT') { ossa.push({ nome: w[i + 1], padre: pila.at(-1) ?? -1, off: [0, 0, 0], can: [], c0: 0 }); i += 2; }
    else if (w[i] === 'End') { ossa.push({ nome: ossa[pila.at(-1)].nome + '_fine', padre: pila.at(-1), off: [0, 0, 0], can: [], c0: 0 }); i += 2; }
    else if (w[i] === '{') { pila.push(ossa.length - 1); i++; }
    else if (w[i] === '}') { pila.pop(); i++; }
    else if (w[i] === 'OFFSET') { ossa[pila.at(-1)].off = [+w[i + 1], +w[i + 2], +w[i + 3]]; i += 4; }
    else if (w[i] === 'CHANNELS') { const n = +w[i + 1], o = ossa[pila.at(-1)]; o.can = w.slice(i + 2, i + 2 + n); o.c0 = canali; canali += n; i += 2 + n; }
    else i++;
  }
  i = w.indexOf('Frames:', i) + 1; const n = +w[i]; i = w.indexOf('Time:', i) + 1; const dt = +w[i++];
  const dati = new Float32Array(n * canali); for (let k = 0; k < dati.length; k++) dati[k] = +w[i + k];
  return { ossa, canali, n, dt, dati, indice: Object.fromEntries(ossa.map((o, k) => [o.nome, k])) };
}
const per = (a, b) => { const r = new Array(9); for (let y = 0; y < 3; y++) for (let x = 0; x < 3; x++) r[y * 3 + x] = a[y * 3] * b[x] + a[y * 3 + 1] * b[3 + x] + a[y * 3 + 2] * b[6 + x]; return r; };
const ruota = (asse, g) => { const c = Math.cos(g * G), s = Math.sin(g * G); return asse === 'X' ? [1, 0, 0, 0, c, -s, 0, s, c] : asse === 'Y' ? [c, 0, s, 0, 1, 0, -s, 0, c] : [c, -s, 0, s, c, 0, 0, 0, 1]; };
export const applica = (m, v) => [m[0] * v[0] + m[1] * v[1] + m[2] * v[2], m[3] * v[0] + m[4] * v[1] + m[5] * v[2], m[6] * v[0] + m[7] * v[1] + m[8] * v[2]];
/** posizioni e rotazioni nel mondo al fotogramma f */
export function posa(b, f) {
  const P = [], R = [];
  for (const [k, o] of b.ossa.entries()) {
    let t = [...o.off], r = [1, 0, 0, 0, 1, 0, 0, 0, 1];
    o.can.forEach((c, j) => { const v = b.dati[f * b.canali + o.c0 + j]; if (c.endsWith('position')) t['XYZ'.indexOf(c[0])] = v + (o.padre < 0 ? 0 : 0); else r = per(r, ruota(c[0], v)); });
    if (o.padre < 0) { P[k] = t; R[k] = r; } else { const d = applica(R[o.padre], t), p = P[o.padre]; P[k] = [p[0] + d[0], p[1] + d[1], p[2] + d[2]]; R[k] = per(R[o.padre], r); }
  }
  return { P, R };
}

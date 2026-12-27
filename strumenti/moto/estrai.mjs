/** Dalle riprese CMU ai movimenti dell'omino: src/vista/moto/riprese.json. Per ogni osso si tiene solo la direzione, così va bene per qualunque proporzione. */
import { writeFileSync, mkdirSync } from 'node:fs'; import { leggi, posa, applica } from './bvh.mjs';
export const OSSA = [['Hips', 'LeftUpLeg'], ['Hips', 'RightUpLeg'], ['Hips', 'Spine'], ['Spine', 'Neck1'], ['Neck1', 'Head_fine'], ['Neck1', 'LeftArm'], ['Neck1', 'RightArm'], ['LeftArm', 'LeftForeArm'], ['RightArm', 'RightForeArm'],
  ['LeftForeArm', 'LeftHand'], ['RightForeArm', 'RightHand'], ['LeftHand', 'LeftFingerBase'], ['RightHand', 'RightFingerBase'], ['LeftUpLeg', 'LeftLeg'], ['RightUpLeg', 'RightLeg'], ['LeftLeg', 'LeftFoot'], ['RightLeg', 'RightFoot'], ['LeftFoot', 'LeftToeBase'], ['RightFoot', 'RightToeBase']];
const CLIP = [
  { nome: 'corsa', f: '127_07', da: 0.1, a: 0.95, ciclo: true }, { nome: 'corsa2', f: '09_06', da: 0.05, a: 1.1, ciclo: true },
  { nome: 'scartoSx', f: '127_13', da: 0.2, a: 0.8 }, { nome: 'scartoDx', f: '127_14', da: 0.1, a: 0.7 },
  { nome: 'salto', f: '127_25', da: 0.42, a: 1.2 }, { nome: 'salto2', f: '127_27', da: 0.42, a: 1.2 }, { nome: 'spaccata', f: '49_04', da: 1.22, a: 1.95 },
  { nome: 'capriola', f: '127_23', da: 0.3, a: 1.75 }, { nome: 'volante', f: '90_05', da: 1.75, a: 2.95 }, { nome: 'inciampo', f: '104_13', da: 0.7, a: 2.3 },
  { nome: 'cammina', f: '104_11', da: 0.7, a: 3.2, ciclo: true, minimo: 1 }, { nome: 'calcio', f: '135_04', da: 6.35, a: 7.3 }, { nome: 'fermo', f: '82_08', da: 0.1, a: 2.2 }, { nome: 'saluta', f: '111_37', da: 0.5, a: 3.4 },
];
const FPS = 30, meno = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], norma = (v) => { const l = Math.hypot(...v) || 1; return v.map((x) => x / l); };
const fuori = {};
for (const c of CLIP) {
  const b = leggi(`sorgenti_pesanti/mocap/${c.f}.bvh`), I = b.indice, dist = (x, y) => Math.hypot(...meno(posa(b, 0).P[I[x]], posa(b, 0).P[I[y]])), gamba = dist('LeftUpLeg', 'LeftLeg') + dist('LeftLeg', 'LeftFoot');
  // verso: media di dove guarda il petto nel pezzo scelto; per la corsa coincide con dove va
  let f0 = Math.round(c.da * 120), f1 = Math.min(b.n - 1, Math.round(c.a * 120));
  const guarda = (f) => { const { P } = posa(b, f), l = meno(P[I.LeftUpLeg], P[I.RightUpLeg]); return [-l[2], 0, l[0]]; };
  const quadro = (f, cos, sin) => {
    const { P, R } = posa(b, f), g = (v) => [v[0] * cos - v[2] * sin, v[1], v[0] * sin + v[2] * cos]; // avanti diventa -z
    return { d: OSSA.map(([x, y]) => g(norma(meno(P[I[y]], P[I[x]])))), testa: g(applica(R[I.Head], [0, 0, 1])), petto: g(applica(R[I.Spine1], [0, 0, 1])), h: P[0][1] / gamba, p: P[0].map((x) => x / gamba) };
  };
  if (c.ciclo) { // il punto in cui il passo si richiude
    let meglio = 1e9, fine = f1; const q0 = quadro(f0, 1, 0);
    for (let f = f0 + Math.round((c.minimo ?? 0.46) * 120); f <= f1; f++) { const q = quadro(f, 1, 0); let e = 0; q.d.forEach((d, i) => { for (let k = 0; k < 3; k++) e += (d[k] - q0.d[i][k]) ** 2; }); if (e < meglio) { meglio = e; fine = f; } }
    f1 = fine; c.errore = meglio;
  }
  let vx = 0, vz = 0; const a = posa(b, f0).P[0], z = posa(b, f1).P[0];
  if (Math.hypot(z[0] - a[0], z[2] - a[2]) > gamba * 0.8) { vx = z[0] - a[0]; vz = z[2] - a[2]; } else for (let f = f0; f <= f1; f += 4) { const g = guarda(f); vx += g[0]; vz += g[2]; }
  const l = Math.hypot(vx, vz), sx = vx / l, sz = vz / l, cos = -sz, sin = -sx; // porta (sx, sz) su (0, -1)
  const n = Math.max(2, Math.round((f1 - f0) / 120 * FPS) + (c.ciclo ? 0 : 1)), q = [];
  for (let k = 0; k < n; k++) q.push(quadro(Math.round(f0 + (f1 - f0) * k / (c.ciclo ? n : n - 1)), cos, sin));
  if (c.ciclo) { const u = quadro(f1, cos, sin), v = q[0]; q.forEach((x, k) => { const w = k / n; x.d.forEach((d, i) => { for (let j = 0; j < 3; j++) d[j] += (v.d[i][j] - u.d[i][j]) * w; }); }); }
  const N = OSSA.length + 2, dati = new Int8Array(n * N * 3), alto = [], lato = [];
  q.forEach((x, k) => { [...x.d, x.testa, x.petto].forEach((d, i) => norma(d).forEach((y, j) => { dati[(k * N + i) * 3 + j] = Math.round(y * 127); })); alto.push(+x.h.toFixed(3)); lato.push(+((x.p[0] - q[0].p[0]) * cos - (x.p[2] - q[0].p[2]) * sin).toFixed(3)); });
  const passo = Math.hypot(z[0] - a[0], z[2] - a[2]) / gamba;
  fuori[c.nome] = { n, ciclo: !!c.ciclo, durata: +((f1 - f0) / 120).toFixed(3), passo: +passo.toFixed(3), alto, lato, dati: Buffer.from(dati.buffer).toString('base64') };
  console.log(c.nome.padEnd(10), n, 'quadri', ((f1 - f0) / 120).toFixed(2) + 's', 'avanza', passo.toFixed(2), 'gambe', c.ciclo ? 'chiusura ' + c.errore.toFixed(2) : '');
}
mkdirSync('src/vista/moto', { recursive: true }); writeFileSync('src/vista/moto/riprese.json', JSON.stringify(fuori)); console.log((JSON.stringify(fuori).length / 1024).toFixed(0), 'KB');

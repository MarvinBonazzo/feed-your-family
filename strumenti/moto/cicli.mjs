/** Trova il pezzo di camminata che si chiude meglio su se stesso: node cicli.mjs clip[:min:max] ... → secondi di inizio e fine, scarto e velocità */
import { leggi, posa } from './bvh.mjs';
const G = ['LeftLeg', 'LeftFoot', 'LeftToeBase', 'RightLeg', 'RightFoot', 'RightToeBase', 'Spine1', 'Head', 'LeftForeArm', 'LeftHand', 'RightForeArm', 'RightHand'];
export function ciclo(nome, min = 0.9, max = 2.6) {
  const b = leggi(`sorgenti_pesanti/mocap/${nome}.bvh`), I = b.indice, P = 3, n = Math.floor((b.n - 1) / P), r = [], d = [];
  for (let i = 0; i < n; i++) { const { P: p } = posa(b, 1 + i * P); r.push(p[0]); d.push(p); }
  const v = r.map((_, i) => { const a = r[Math.max(0, i - 14)], c = r[Math.min(n - 1, i + 14)]; return Math.atan2(c[0] - a[0], c[2] - a[2]); });
  const f = d.map((p, i) => { const s = Math.sin(v[i]), c = Math.cos(v[i]); return G.flatMap((k) => { const q = p[I[k]], x = q[0] - r[i][0], z = q[2] - r[i][2]; return [x * c - z * s, q[1], x * s + z * c]; }); });
  let m = null;
  for (let i = 14; i < n - 20; i++) for (let j = i + Math.round(min * 40); j < Math.min(n - 15, i + Math.round(max * 40)); j++) {
    let dv = Math.abs(v[j] - v[i]); if (dv > Math.PI) dv = 2 * Math.PI - dv; if (dv > 0.12) continue;
    let e = dv * 30; for (let k = 0; k < f[i].length; k++) { e += (f[i][k] - f[j][k]) ** 2 * 0.02 + ((f[i + 1][k] - f[i - 1][k]) - (f[j + 1][k] - f[j - 1][k])) ** 2 * 0.05; }
    // la strada dev'essere dritta anche in mezzo
    const met = Math.floor((i + j) / 2); let dm = Math.abs(v[met] - v[i]); if (dm > Math.PI) dm = 2 * Math.PI - dm; if (dm > 0.16) continue; e += dm * 12;
    if (!m || e < m.e) m = { e, da: (1 + i * P) / 120, a: (1 + j * P) / 120, vel: (Math.hypot(r[j][0] - r[i][0], r[j][2] - r[i][2]) * 0.056444) / ((j - i) / 40) };
  }
  return m;
}
if (process.argv[1].endsWith('cicli.mjs')) for (const a of process.argv.slice(2)) { const [c, x, y] = a.split(':'), m = ciclo(c, x && +x, y && +y); console.log(m ? `${c}:${m.da.toFixed(3)}:${m.a.toFixed(3)}  scarto ${m.e.toFixed(1)}  ${m.vel.toFixed(2)} m/s` : `${c} niente`); }

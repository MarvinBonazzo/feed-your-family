/** Un foglio per guardare i movimenti: node foglio.mjs uscita.png clip[:da:a] ... (secondi) */
import sharp from 'sharp'; import { leggi, posa } from './bvh.mjs';
const [, , fuori, ...clip] = process.argv, N = 14, W = 130, H = 150; let y = 0, svg = '';
for (const c of clip) {
  const [nome, da, a] = c.split(':'), b = leggi(`sorgenti_pesanti/mocap/${nome}.bvh`), I = b.indice, f0 = da ? Math.round(da * 120) : 1, f1 = a ? Math.min(b.n - 1, Math.round(a * 120)) : b.n - 1;
  const p0 = posa(b, f0).P[0], p1 = posa(b, f1).P[0], dir = Math.atan2(p1[0] - p0[0], p1[2] - p0[2]);
  svg += `<text x="4" y="${y + 14}" font-size="12" fill="#c00">${c}  ${(b.n / 120).toFixed(2)}s  avanza ${(Math.hypot(p1[0] - p0[0], p1[2] - p0[2]) * .056444).toFixed(1)}m</text>`;
  for (let j = 0; j < N; j++) {
    const f = Math.round(f0 + (f1 - f0) * j / (N - 1)), { P } = posa(b, f), r = P[0], q = (k) => { const p = P[I[k]], u = (p[0] - r[0]) * Math.sin(dir) + (p[2] - r[2]) * Math.cos(dir), z = (p[0] - r[0]) * Math.cos(dir) - (p[2] - r[2]) * Math.sin(dir); return `${(W * (j + .5) + u * 3.3 + z * 1.1).toFixed(1)},${(y + H - 12 - p[1] * 3.3 - z * .5).toFixed(1)}`; };
    const l = (col, ...k) => { svg += `<polyline points="${k.map(q).join(' ')}" fill="none" stroke="${col}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>`; };
    l('#36c', 'Hips', 'RightUpLeg', 'RightLeg', 'RightFoot', 'RightToeBase'); l('#36c', 'Spine1', 'RightArm', 'RightForeArm', 'RightHand'); l('#111', 'Hips', 'Spine', 'Spine1', 'Neck1', 'Head'); l('#d62', 'Hips', 'LeftUpLeg', 'LeftLeg', 'LeftFoot', 'LeftToeBase'); l('#d62', 'Spine1', 'LeftArm', 'LeftForeArm', 'LeftHand');
    const [hx, hy] = q('Head').split(','); svg += `<circle cx="${hx}" cy="${hy}" r="8" fill="none" stroke="#111" stroke-width="3"/><text x="${W * (j + .5) - 12}" y="${y + H - 1}" font-size="9" fill="#888">${(f / 120).toFixed(2)}</text>`;
  }
  svg += `<line x1="0" x2="${W * N}" y1="${y + H - 12}" y2="${y + H - 12}" stroke="#ddd"/>`; y += H;
}
await sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${W * N}" height="${y}"><rect width="100%" height="100%" fill="#fff"/>${svg}</svg>`)).png().toFile(fuori);

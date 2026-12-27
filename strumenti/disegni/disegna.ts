/** Rifà a pennarello ogni cosa vera: contorno a memoria, colori a pennarellate, occhi a palla. Gira solo in lavorazione, il gioco usa le immagini già pronte. */
import { cosa } from '../../src/vista/cose/cosa';
import { PELLI } from '../../src/vista/cose/catalogo';
import { NERO, Penna, type P } from '../../src/vista/penna';
import { Caso } from '../../src/gioco/caso';

const B = 0.06;
interface Vista { W: number; H: number; dep: Float32Array; alb: Float32Array; nor: Float32Array; pieno: Uint8Array; vere: Uint8Array }
/** fotografia piatta del modello, senza luci: colore, profondità, orientamento */
async function guarda(id: string, lungo: number): Promise<Vista> {
  const c = await cosa(id, true, { disegno: false }), g = c.geo, pos = g.attributes.position.array, nn = g.attributes.normal.array, uv = g.attributes.uv.array, ix = g.index!.array, lato = (PELLI[id]?.asse ?? 'lato') === 'lato';
  const im = c.colore.image as HTMLImageElement, k = document.createElement('canvas'); k.width = im.width; k.height = im.height; const kt = k.getContext('2d', { willReadFrequently: true })!; kt.drawImage(im, 0, 0); const px = kt.getImageData(0, 0, k.width, k.height).data;
  const lw = (lato ? c.sp[2] : c.sp[0]) * (1 + 2 * B), lh = c.sp[1] * (1 + 2 * B), sc = lungo / Math.max(lw, lh), W = Math.round(lw * sc), H = Math.round(lh * sc), dep = new Float32Array(W * H).fill(1e9), alb = new Float32Array(W * H * 3), nor = new Float32Array(W * H * 3), pieno = new Uint8Array(W * H), tinta = PELLI[id]?.tinta ?? [1, 1, 1];
  const X = (i: number): number => ((lato ? (pos[i * 3 + 2] - c.lo[2]) / c.sp[2] : 1 - (pos[i * 3] - c.lo[0]) / c.sp[0]) + B) / (1 + 2 * B) * W, Y = (i: number): number => (1 - (pos[i * 3 + 1] - c.lo[1]) / c.sp[1] + B) / (1 + 2 * B) * H, Z = (i: number): number => pos[i * 3 + (lato ? 0 : 2)];
  for (let t = 0; t < ix.length; t += 3) {
    const a = ix[t], b = ix[t + 1], d = ix[t + 2], ax = X(a), ay = Y(a), bx = X(b), by = Y(b), dx = X(d), dy = Y(d), ar = (bx - ax) * (dy - ay) - (dx - ax) * (by - ay);
    if (Math.abs(ar) < 1e-6) continue;
    for (let y = Math.max(0, Math.floor(Math.min(ay, by, dy))); y <= Math.min(H - 1, Math.ceil(Math.max(ay, by, dy))); y++) for (let x = Math.max(0, Math.floor(Math.min(ax, bx, dx))); x <= Math.min(W - 1, Math.ceil(Math.max(ax, bx, dx))); x++) {
      const w1 = ((x + 0.5 - ax) * (dy - ay) - (dx - ax) * (y + 0.5 - ay)) / ar, w2 = ((bx - ax) * (y + 0.5 - ay) - (x + 0.5 - ax) * (by - ay)) / ar, w0 = 1 - w1 - w2;
      if (w0 < -1e-4 || w1 < -1e-4 || w2 < -1e-4) continue;
      const z = Z(a) * w0 + Z(b) * w1 + Z(d) * w2, i = y * W + x;
      if (z >= dep[i]) continue;
      const u = (uv[a * 2] * w0 + uv[b * 2] * w1 + uv[d * 2] * w2), v = (uv[a * 2 + 1] * w0 + uv[b * 2 + 1] * w1 + uv[d * 2 + 1] * w2), q = (Math.min(k.height - 1, Math.floor((v - Math.floor(v)) * k.height)) * k.width + Math.min(k.width - 1, Math.floor((u - Math.floor(u)) * k.width))) * 4;
      if (c.alfa && px[q + 3] < 110) continue;
      dep[i] = z; pieno[i] = 1;
      for (let j = 0; j < 3; j++) { alb[i * 3 + j] = Math.min(255, px[q + j] * tinta[j]); nor[i * 3 + j] = nn[a * 3 + j] * w0 + nn[b * 3 + j] * w1 + nn[d * 3 + j] * w2; }
    }
  }
  return { W, H, dep, alb, nor, pieno, vere: pieno.slice() };
}
const sfoca = (a: Float32Array, W: number, H: number, r: number, m?: Uint8Array): Float32Array => {
  let v = a, w: Float32Array | null = m ? Float32Array.from(m) : null;
  const passa = (s: Float32Array, oriz: boolean): Float32Array => { const o = new Float32Array(s.length), n = oriz ? H : W, l = oriz ? W : H; for (let i = 0; i < n; i++) { let t = 0; const at = (j: number): number => s[oriz ? i * W + Math.max(0, Math.min(l - 1, j)) : Math.max(0, Math.min(l - 1, j)) * W + i]; for (let j = -r; j <= r; j++) t += at(j); for (let j = 0; j < l; j++) { o[oriz ? i * W + j : j * W + i] = t / (2 * r + 1); t += at(j + r + 1) - at(j - r); } } return o; };
  if (m) v = v.map((x, i) => (m[i] ? x : 0));
  for (let k = 0; k < 2; k++) { v = passa(passa(v, true), false); if (w) w = passa(passa(w, true), false); }
  return w ? v.map((x, i) => (w![i] > 0.02 ? x / w![i] : 0)) : v;
};
/** contorni di una macchia, come spezzate chiuse */
function contorni(f: (x: number, y: number) => number, W: number, H: number, passo: number, soglia = 0.5): P[][] {
  const seg = new Map<string, P[]>(), key = (p: P): string => p[0].toFixed(2) + ',' + p[1].toFixed(2), agg = (a: P, b: P): void => { const k = key(a); (seg.get(k) ?? seg.set(k, []).get(k)!).push(b); };
  for (let y = -passo; y < H + passo; y += passo) for (let x = -passo; x < W + passo; x += passo) {
    const v = [f(x, y), f(x + passo, y), f(x + passo, y + passo), f(x, y + passo)], c = v.map((q, i) => (q > soglia ? 1 << i : 0)).reduce((a, b) => a + b, 0);
    if (!c || c === 15) continue;
    const L = (i: number, j: number): number => (soglia - v[i]) / (v[j] - v[i]), e: P[] = [[x + passo * L(0, 1), y], [x + passo, y + passo * L(1, 2)], [x + passo * L(3, 2), y + passo], [x, y + passo * L(0, 3)]];
    const tab: Record<number, number[]> = { 1: [3, 0], 2: [0, 1], 3: [3, 1], 4: [1, 2], 5: [3, 0, 1, 2], 6: [0, 2], 7: [3, 2], 8: [2, 3], 9: [2, 0], 10: [0, 1, 2, 3], 11: [2, 1], 12: [1, 3], 13: [1, 0], 14: [0, 3] };
    const t = tab[c]; for (let i = 0; i < t.length; i += 2) agg(e[t[i]], e[t[i + 1]]);
  }
  const out: P[][] = [];
  for (const [k0] of seg) { let k = k0; const pp: P[] = []; for (;;) { const r = seg.get(k); if (!r?.length) break; const b = r.pop()!; pp.push(b); k = key(b); if (k === k0) break; } if (pp.length > 6) out.push(pp); }
  return out;
}
const lunghezza = (p: P[]): number => p.reduce((t, a, i) => (i ? t + Math.hypot(a[0] - p[i - 1][0], a[1] - p[i - 1][1]) : 0), 0);
/** una mano pigra: tiene solo i punti che contano */
function pigra(p: P[], e: number): P[] {
  if (p.length < 3) return p;
  let k = 0, d = 0; const [a, b] = [p[0], p[p.length - 1]], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
  for (let i = 1; i < p.length - 1; i++) { const q = l < 2 ? Math.hypot(p[i][0] - a[0], p[i][1] - a[1]) : Math.abs((b[0] - a[0]) * (a[1] - p[i][1]) - (a[0] - p[i][0]) * (b[1] - a[1])) / l; if (q > d) { d = q; k = i; } }
  return d > e ? [...pigra(p.slice(0, k + 1), e).slice(0, -1), ...pigra(p.slice(k), e)] : [a, b];
}
/** sui tratti lunghi e dritti la mano non parte per la tangente */
const fitta = (p: P[], l: number): P[] => p.flatMap((a, i) => { const b = p[i + 1]; if (!b) return [a]; const n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / l)); return Array.from({ length: n }, (_, j) => [a[0] + ((b[0] - a[0]) * j) / n, a[1] + ((b[1] - a[1]) * j) / n] as P); });
/** scheletro di una macchia sottile, poi spezzate */
function linee(m: Uint8Array, W: number, H: number): P[][] {
  const s = m.slice(); let cambia = true;
  while (cambia) { cambia = false; for (const g of [0, 1]) { const via: number[] = []; for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) { const i = y * W + x; if (!s[i]) continue; const p = [s[i - W], s[i - W + 1], s[i + 1], s[i + W + 1], s[i + W], s[i + W - 1], s[i - 1], s[i - W - 1]]; let n = 0, t = 0; for (let j = 0; j < 8; j++) { n += p[j]; if (!p[j] && p[(j + 1) % 8]) t++; } if (n < 2 || n > 6 || t !== 1) continue; if (g ? p[0] * p[2] * p[6] || p[0] * p[4] * p[6] : p[0] * p[2] * p[4] || p[2] * p[4] * p[6]) continue; via.push(i); } for (const i of via) s[i] = 0; cambia ||= via.length > 0; } }
  const out: P[][] = [], vic = (i: number): number[] => [-W, W, -1, 1, -W - 1, -W + 1, W - 1, W + 1].map((d) => i + d).filter((j) => s[j]);
  for (const soloCapi of [true, false]) for (let i = 0; i < s.length; i++) { if (!s[i] || (soloCapi && vic(i).length !== 1)) continue; const pp: P[] = []; let j = i; for (;;) { pp.push([j % W, Math.floor(j / W)]); s[j] = 0; const v = vic(j); if (!v.length) break; j = v[0]; } if (pp.length > 4) out.push(pp); }
  return out;
}
const vivace = (r: number, g: number, b: number): string => {
  // i pennarelli non hanno le mezze tinte: più chiari, più accesi
  const m = Math.max(r, g, b, 1), n = Math.min(r, g, b), s = (m - n) / m, L = Math.min(1, 0.36 + (m / 255) * 0.78), S = Math.min(0.92, s < 0.12 ? s * 1.2 : 0.18 + s * 1.05); const f = (x: number): number => { const h = m === n ? 1 : (x - n) / (m - n); return Math.round(255 * L * (1 - S * (1 - h))); };
  return `rgb(${f(r)},${f(g)},${f(b)})`;
};
async function disegna(id: string, lungo = 900): Promise<{ disegno: string; foto: string }> {
  const o = PELLI[id] ?? { asse: 'lato' }, v = await guarda(id, lungo), { W, H, pieno } = v, U = lungo / 900, tela = document.createElement('canvas'); tela.width = W; tela.height = H;
  const t = tela.getContext('2d')!, cart = !!o.cartone, seme = [...id].reduce((a, c) => a * 31 + c.charCodeAt(0), 7) % 9973, p = new Penna(t, seme, 9 * U, NERO, 3 * U), caso = new Caso(seme + 5);
  if (!cart) { t.fillStyle = '#fdfcf8'; t.fillRect(0, 0, W, H); }
  const ms = sfoca(Float32Array.from(pieno), W, H, Math.round((cart ? 13 : 4) * U)), so2 = cart ? 0.2 : 0.5, sagoma = contorni((x, y) => (x < 0 || y < 0 || x >= W || y >= H ? 0 : ms[Math.round(y) * W + Math.round(x)]), W, H, 4, so2).filter((q) => lunghezza(q) > (cart ? 120 : 60) * U).map((q) => fitta(pigra([...q, q[0]], (cart ? 5 : 4) * U), 42 * U));
  // sul cartoncino la chioma è una nuvola sola, non mille foglie
  if (cart) { for (const g of sagoma) p.pieno(p.curva(g.slice(0, -1), true), '#fdfcf8'); for (let i = 0; i < W * H; i++) pieno[i] = ms[i] > so2 ? 1 : 0; }
  // campiture: pochi colori, a macchie grandi
  const ch = [0, 1, 2].map((j) => sfoca(Float32Array.from({ length: W * H }, (_, i) => v.alb[i * 3 + j]), W, H, Math.round((cart ? 22 : 9) * U), v.vere)), K = o.colori ?? 3, cen: number[][] = [], idx: number[] = [];
  for (let i = 0; i < W * H; i += 7) if (pieno[i]) idx.push(i);
  cen.push([0, 1, 2].map((j) => idx.reduce((a, i) => a + ch[j][i], 0) / idx.length));
  const dist = (i: number, c: number[]): number => (ch[0][i] - c[0]) ** 2 + (ch[1][i] - c[1]) ** 2 + (ch[2][i] - c[2]) ** 2;
  while (cen.length < K) { let b = idx[0], m = -1; for (const i of idx) { const d = Math.min(...cen.map((c) => dist(i, c))); if (d > m) { m = d; b = i; } } cen.push([ch[0][b], ch[1][b], ch[2][b]]); }
  const dove = (i: number): number => { let b = 0, m = 1e12; cen.forEach((c, k) => { const d = dist(i, c); if (d < m) { m = d; b = k; } }); return b; };
  for (let g = 0; g < 8; g++) { const s = cen.map(() => [0, 0, 0, 0]); for (const i of idx) { const k = dove(i); s[k][3]++; for (let j = 0; j < 3; j++) s[k][j] += ch[j][i]; } s.forEach((q, k) => { if (q[3]) cen[k] = [q[0] / q[3], q[1] / q[3], q[2] / q[3]]; }); }
  const lab = new Int8Array(W * H).fill(-1); for (let i = 0; i < W * H; i++) if (pieno[i]) lab[i] = dove(i);
  // pennarellate: avanti e indietro, si fermano più o meno dove cambia il colore
  cen.forEach((c, k) => {
    const an = -0.95 + k * 0.33 + caso.n() * 0.2, ca = Math.cos(an), sa = Math.sin(an), w = 15 * U, R = Math.hypot(W, H); t.strokeStyle = vivace(c[0], c[1], c[2]); t.lineWidth = w; t.lineCap = 'round'; t.globalAlpha = 0.9;
    for (let q = -R; q < R; q += w * 0.8) { let da: P | null = null, buco = 0, ult: P = [0, 0]; for (let u = -R; u < R; u += 3) { const x = W / 2 + u * ca - q * sa, y = H / 2 + u * sa + q * ca, xi = Math.round(x), yi = Math.round(y), si = xi >= 0 && yi >= 0 && xi < W && yi < H && lab[yi * W + xi] === k; if (si) { da ??= [x, y]; ult = [x, y]; buco = 0; } else if (da && (buco += 3) > 12 * U) { const s = (): number => (caso.n() - 0.4) * 9 * U; if (Math.hypot(ult[0] - da[0], ult[1] - da[1]) > 5 * U) { t.beginPath(); t.moveTo(da[0] - ca * s(), da[1] - sa * s()); t.lineTo(ult[0] + ca * s(), ult[1] + sa * s() + (caso.n() - 0.5) * 5 * U); t.stroke(); } da = null; } } }
    t.globalAlpha = 1;
  });
  // righe interne: solo dove una parte passa davanti a un'altra
  const L = Math.max(...((): number[] => { let a = 1e9, b = -1e9; for (let i = 0; i < W * H; i++) if (pieno[i]) { a = Math.min(a, v.dep[i]); b = Math.max(b, v.dep[i]); } return [b - a]; })()), orlo = new Uint8Array(W * H), D = Math.max(2, Math.round(3 * U)), so = o.pieghe ?? 0.075;
  for (let y = D; y < H - D; y++) for (let x = D; x < W - D; x++) { const i = y * W + x; if (!v.vere[i]) continue; for (const j of [i + D, i + D * W]) { if (!v.vere[j] || cart) continue; const salto = Math.abs(v.dep[i] - v.dep[j]) / L, piega = 1 - (v.nor[i * 3] * v.nor[j * 3] + v.nor[i * 3 + 1] * v.nor[j * 3 + 1] + v.nor[i * 3 + 2] * v.nor[j * 3 + 2]); if (salto > so || (salto > so * 0.3 && piega > 0.7)) orlo[i] = 1; } }
  for (const q of linee(orlo, W, H).filter((q) => lunghezza(q) > (o.corte ?? 46) * U).sort((a, b) => lunghezza(b) - lunghezza(a)).slice(0, o.righe ?? 26)) p.morbida(pigra(q, 5 * U), { w: 5.5 * U, trema: 2 * U });
  // il contorno, ripassato
  for (const g of sagoma) { p.morbida(g.slice(0, -1), { w: 9 * U, trema: 2.6 * U, chiuso: true }); }
  // occhi a palla che guardano ognuno per conto suo, e una bocca seria
  for (const [x, y, r, gx = 0.25, gy = 0.2] of o.occhi ?? []) { const cx = x * W, cy = y * H, R = r * Math.max(W, H); p.pieno(p.giro(cx, cy, R * 1.05, R), '#ffffff'); p.tondo(cx, cy, R, R * 0.95, { w: 6 * U, trema: 1.5 * U }); p.pieno(p.giro(cx + gx * R, cy + gy * R, R * 0.42), NERO); p.pieno(p.giro(cx + gx * R - R * 0.14, cy + gy * R - R * 0.15, R * 0.12), '#ffffff'); }
  for (const b of o.bocche ?? []) p.morbida(b.map(([x, y]) => [x * W, y * H] as P), { w: 7 * U, trema: 1.5 * U });
  const f = document.createElement('canvas'); f.width = W; f.height = H; const ft = f.getContext('2d')!, im = ft.createImageData(W, H); for (let i = 0; i < W * H; i++) { for (let j = 0; j < 3; j++) im.data[i * 4 + j] = v.vere[i] ? v.alb[i * 3 + j] * (0.6 + 0.4 * Math.abs(v.nor[i * 3 + ((o.asse ?? 'lato') === 'lato' ? 0 : 2)])) : 235; im.data[i * 4 + 3] = 255; } ft.putImageData(im, 0, 0);
  ft.strokeStyle = 'rgba(255,0,0,.45)'; ft.fillStyle = '#f00'; ft.font = `${15 * U}px sans-serif`; for (let k = 1; k < 10; k++) { ft.beginPath(); ft.moveTo((k / 10) * W, 0); ft.lineTo((k / 10) * W, H); ft.moveTo(0, (k / 10) * H); ft.lineTo(W, (k / 10) * H); ft.stroke(); ft.fillText('.' + k, (k / 10) * W + 2, 13 * U); ft.fillText('.' + k, 2, (k / 10) * H - 2); }
  return { disegno: tela.toDataURL('image/png'), foto: f.toDataURL('image/png') };
}
(window as unknown as { disegna: typeof disegna }).disegna = disegna;

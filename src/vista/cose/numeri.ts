/** Dal file di una cosa ai numeri pronti per la scheda video. Niente schermo e niente three: gira in sottofondo, così leggere un modello non ferma il volo. */
type V3 = readonly [number, number, number];
export const LARGA_TAB = 1024;
async function sgonfia(u: string): Promise<ArrayBuffer> {
  const r = await fetch(u);
  if (!r.ok) throw new Error(u + ' ' + r.status);
  const b = await r.arrayBuffer(), v = new Uint8Array(b);
  // qualche server sgonfia da solo quello che finisce con i byte di gzip
  if (v[0] !== 0x1f || v[1] !== 0x8b) return b;
  return new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
}
interface Testa { us?: number; n: number; t: number; nf: number; lo: V3; sp: V3; dura: number; alfa: boolean }
/** dalle differenze ai numeri */
function apri(b: ArrayBuffer): { h: Testa; idx: Uint16Array; uv: Float32Array; ao: Uint8Array; mat: Uint8Array; pos: Uint16Array[]; nor: Uint8Array[] } {
  const d = new DataView(b), l = d.getUint32(0, true), h = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, l))) as Testa, v = new Uint8Array(b), { n, nf } = h;
  let o = 4 + l;
  const due = (m: number): Uint16Array => { const a = new Uint16Array(m); let s = 0; for (let i = 0; i < m; i++) { s = (s + v[o + i] + (v[o + m + i] << 8)) & 65535; a[i] = s; } o += m * 2; return a; };
  const uno = (m: number): Uint8Array => { const a = new Uint8Array(m); let s = 0; for (let i = 0; i < m; i++) { s = (s + v[o + i]) & 255; a[i] = s; } o += m; return a; };
  const idx = due(h.t * 3), uu = due(n), vv = due(n), ao = uno(n), mat = uno(n), uv = new Float32Array(n * 2), us = (h.us ?? 1) / 65535, pos: Uint16Array[] = [], nor: Uint8Array[] = [];
  for (let i = 0; i < n; i++) { uv[i * 2] = uu[i] * us; uv[i * 2 + 1] = 1 - vv[i] * us; }
  for (let c = 0; c < 3; c++) for (let f = 0; f < nf; f++) { const a = due(n); if (f) for (let i = 0; i < n; i++) a[i] = (a[i] + pos[c * nf + f - 1][i]) & 65535; pos.push(a); }
  for (let c = 0; c < 2; c++) for (let f = 0; f < nf; f++) { const a = uno(n); if (f) for (let i = 0; i < n; i++) a[i] = (a[i] + nor[c * nf + f - 1][i]) & 255; nor.push(a); }
  return { h, idx, uv, ao, mat, pos, nor };
}
const daOtto = (x: number, y: number, out: number[]): void => {
  let a = x / 127.5 - 1, b = y / 127.5 - 1; const z = 1 - Math.abs(a) - Math.abs(b);
  if (z < 0) { const q = a; a = (1 - Math.abs(b)) * (q >= 0 ? 1 : -1); b = (1 - Math.abs(q)) * (b >= 0 ? 1 : -1); }
  const l = Math.hypot(a, b, z) || 1; out[0] = a / l; out[1] = b / l; out[2] = z / l;
};
/** numero in mezza precisione */
const F = new Float32Array(1), I = new Uint32Array(F.buffer);
function mezzo(x: number): number {
  F[0] = x; const b = I[0], s = (b >>> 16) & 0x8000, e = ((b >>> 23) & 255) - 112, m = b & 0x7fffff;
  if (e <= 0) return e < -10 ? s : s | ((((m | 0x800000) >> (1 - e)) + 0x1000) >> 13);
  return e >= 31 ? s | 0x7bff : (s | (e << 10)) + ((m + 0x1000) >> 13);
}
export interface Numeri { n: number; nf: number; lo: V3; sp: V3; dura: number; alfa: boolean; righe: number; P: Float32Array<ArrayBuffer>; N: Float32Array<ArrayBuffer>; A: Float32Array<ArrayBuffer>; uv: Float32Array<ArrayBuffer>; idx: Uint16Array<ArrayBuffer>; tp: Uint16Array<ArrayBuffer>; tn: Uint8Array<ArrayBuffer> }
export async function numeri(u: string): Promise<Numeri> {
  const { h, idx, uv, ao, mat, pos, nor } = apri(await sgonfia(u)), { n, nf, lo, sp } = h, righe = Math.ceil(n / LARGA_TAB), P = new Float32Array(n * 3), N = new Float32Array(n * 3), A = new Float32Array(n * 3), nn = [0, 0, 0];
  for (let i = 0; i < n; i++) { for (let c = 0; c < 3; c++) P[i * 3 + c] = lo[c] + (pos[c * nf][i] / 65535) * sp[c]; daOtto(nor[0][i], nor[nf][i], nn); N.set(nn, i * 3); A[i * 3] = i; A[i * 3 + 1] = ao[i] / 255; A[i * 3 + 2] = mat[i]; }
  // pose: posizione in mezza precisione; normali in un byte per numero
  const tot = LARGA_TAB * righe * nf, tp = new Uint16Array(tot * 4), tn = new Uint8Array(tot * 4);
  for (let f = 0; f < nf; f++) for (let i = 0; i < n; i++) {
    const k = (f * righe * LARGA_TAB + i) * 4;
    for (let c = 0; c < 3; c++) tp[k + c] = mezzo(lo[c] + (pos[c * nf + f][i] / 65535) * sp[c]);
    daOtto(nor[f][i], nor[nf + f][i], nn);
    for (let c = 0; c < 3; c++) tn[k + c] = Math.round((nn[c] * 0.5 + 0.5) * 255);
  }
  return { n, nf, lo, sp, dura: h.dura, alfa: h.alfa, righe, P, N, A, uv: uv as Float32Array<ArrayBuffer>, idx: idx as Uint16Array<ArrayBuffer>, tp, tn };
}

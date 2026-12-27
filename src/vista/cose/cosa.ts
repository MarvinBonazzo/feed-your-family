/** Una "cosa" del gioco com'è fatta dentro: una pelle sola, le pose già calcolate fotogramma per fotogramma, il suo scarabocchio. Si legge una volta e si usa quante volte serve. */
import * as THREE from 'three/webgpu';

export type V3 = readonly [number, number, number];
export interface Cosa {
  id: string; n: number; nf: number;
  /** secondi per un giro completo di animazione */
  dura: number;
  /** scatola che contiene tutte le pose */
  lo: V3; sp: V3;
  geo: THREE.BufferGeometry;
  pose: THREE.DataTexture; norme: THREE.DataTexture;
  /** righe di tabella per ogni fotogramma */
  righe: number;
  alfa: boolean;
  colore: THREE.Texture; rilievo: THREE.Texture; metallo: THREE.Texture | null; disegno: THREE.Texture | null;
}
export const LARGA_TAB = 1024;
const base = import.meta.env.BASE_URL + 'cose/', testi = new THREE.TextureLoader();
export async function immagine(u: string, colore: boolean, aniso = 4): Promise<THREE.Texture> { const t = await testi.loadAsync(u); t.flipY = false; t.colorSpace = colore ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.anisotropy = aniso; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; }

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
const pronte = new Map<string, Promise<Cosa>>();
/** `piena` = pelli grandi */
export function cosa(id: string, piena: boolean, o: { metallo?: boolean; disegno?: boolean } = {}): Promise<Cosa> {
  let p = pronte.get(id);
  if (!p) { p = leggi(id, piena, o); pronte.set(id, p); p.catch(() => pronte.delete(id)); }
  return p;
}
async function leggi(id: string, piena: boolean, op: { metallo?: boolean; disegno?: boolean }): Promise<Cosa> {
  const q = piena ? '' : 'p', [b, colore, rilievo, metallo, disegno] = await Promise.all([sgonfia(`${base}${id}.cosa`), immagine(`${base}${id}_c${q}.webp`, true, piena ? 8 : 2), immagine(`${base}${id}_x${q}.webp`, false, piena ? 4 : 1), op.metallo ? immagine(`${base}${id}_m.webp`, false) : null, op.disegno === false ? null : immagine(`${base}${id}_d.webp`, true, 2)]);
  const { h, idx, uv, ao, mat, pos, nor } = apri(b), { n, nf, lo, sp } = h, righe = Math.ceil(n / LARGA_TAB);
  const g = new THREE.BufferGeometry(), P = new Float32Array(n * 3), N = new Float32Array(n * 3), A = new Float32Array(n * 3), nn = [0, 0, 0];
  for (let i = 0; i < n; i++) { for (let c = 0; c < 3; c++) P[i * 3 + c] = lo[c] + (pos[c * nf][i] / 65535) * sp[c]; daOtto(nor[0][i], nor[nf][i], nn); N.set(nn, i * 3); A[i * 3] = i; A[i * 3 + 1] = ao[i] / 255; A[i * 3 + 2] = mat[i]; }
  g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setAttribute('vid', new THREE.BufferAttribute(A, 3)); g.setIndex(new THREE.BufferAttribute(idx, 1));
  // pose: posizione in mezza precisione; normali in un byte per numero
  const tot = LARGA_TAB * righe * nf, tp = new Uint16Array(tot * 4), tn = new Uint8Array(tot * 4), H = THREE.DataUtils.toHalfFloat;
  for (let f = 0; f < nf; f++) for (let i = 0; i < n; i++) {
    const k = (f * righe * LARGA_TAB + i) * 4;
    for (let c = 0; c < 3; c++) tp[k + c] = H(lo[c] + (pos[c * nf + f][i] / 65535) * sp[c]);
    daOtto(nor[f][i], nor[nf + f][i], nn);
    for (let c = 0; c < 3; c++) tn[k + c] = Math.round((nn[c] * 0.5 + 0.5) * 255);
  }
  const pose = new THREE.DataTexture(tp, LARGA_TAB, righe * nf, THREE.RGBAFormat, THREE.HalfFloatType), norme = new THREE.DataTexture(tn, LARGA_TAB, righe * nf, THREE.RGBAFormat, THREE.UnsignedByteType);
  for (const t of [pose, norme]) { t.minFilter = t.magFilter = THREE.NearestFilter; t.generateMipmaps = false; t.needsUpdate = true; }
  return { id, n, nf, dura: h.dura, lo, sp, geo: g, pose, norme, righe, alfa: h.alfa, colore, rilievo, metallo, disegno };
}
export function libera(id: string): void { const p = pronte.get(id); if (!p) return; pronte.delete(id); void p.then((c) => { c.geo.dispose(); for (const t of [c.pose, c.norme, c.colore, c.rilievo, c.metallo, c.disegno]) { (t?.image as ImageBitmap | undefined)?.close?.(); t?.dispose(); } }); }
/** N gusci di pelo attorno alla stessa geometria: guscio 0 è la pelle */
export function conPelo(g: THREE.BufferGeometry, gusci: number): THREE.BufferGeometry {
  const out = new THREE.BufferGeometry(), n = g.attributes.position.count, I = g.index!, T = gusci + 1;
  for (const k of ['position', 'normal', 'uv', 'vid'] as const) { const a = g.attributes[k] as THREE.BufferAttribute, C = a.array.constructor as Float32ArrayConstructor, v = new C(a.array.length * T); for (let q = 0; q < T; q++) v.set(a.array as Float32Array, q * a.array.length); out.setAttribute(k, new THREE.BufferAttribute(v, a.itemSize, a.normalized)); }
  const s = new Float32Array(n * T), ii = new Uint32Array(I.count * T);
  for (let q = 0; q < T; q++) { s.fill(q / gusci, q * n, (q + 1) * n); for (let i = 0; i < I.count; i++) ii[q * I.count + i] = I.getX(i) + q * n; }
  out.setAttribute('guscio', new THREE.BufferAttribute(s, 1)); out.setIndex(new THREE.BufferAttribute(ii, 1));
  return out;
}

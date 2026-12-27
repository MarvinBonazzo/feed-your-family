/** Rumore pronto in una piccola immagine che si ripete: molto più veloce che calcolarlo punto per punto dentro a fumo e fuoco. R e G: nuvole; B: creste; A: grana fine. */
import * as THREE from 'three/webgpu';
import * as TSL from 'three/tsl';
const { texture } = TSL as any;
const L = 256;
function strato(seme: number, base: number, ottave: number, creste = false): Float32Array {
  let k = seme >>> 0;
  const caso = (): number => { k = (k * 1664525 + 1013904223) >>> 0; return k / 4294967296; }, o = new Float32Array(L * L);
  let amp = 1, tot = 0;
  for (let q = 0; q < ottave; q++) {
    const n = base << q, g = Float32Array.from({ length: n * n }, caso);
    if (n > L) break;
    for (let y = 0; y < L; y++) for (let x = 0; x < L; x++) {
      const fx = (x / L) * n, fy = (y / L) * n, x0 = Math.floor(fx), y0 = Math.floor(fy), u = fx - x0, v = fy - y0, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v), x1 = (x0 + 1) % n, y1 = (y0 + 1) % n;
      const r = (g[y0 * n + x0] * (1 - a) + g[y0 * n + x1] * a) * (1 - b) + (g[y1 * n + x0] * (1 - a) + g[y1 * n + x1] * a) * b;
      o[y * L + x] += (creste ? 1 - Math.abs(r * 2 - 1) : r) * amp;
    }
    tot += amp; amp *= 0.52;
  }
  let lo = 9, hi = -9;
  for (let i = 0; i < o.length; i++) { o[i] /= tot; lo = Math.min(lo, o[i]); hi = Math.max(hi, o[i]); }
  for (let i = 0; i < o.length; i++) o[i] = (o[i] - lo) / (hi - lo);
  return o;
}
let t: THREE.DataTexture | null = null;
export function tramaTex(): THREE.DataTexture {
  if (t) return t;
  const c = [strato(11, 4, 5), strato(29, 5, 5), strato(47, 4, 5, true), strato(83, 32, 3)], d = new Uint8Array(L * L * 4);
  for (let i = 0; i < L * L; i++) for (let q = 0; q < 4; q++) d[i * 4 + q] = Math.round(c[q][i] * 255);
  t = new THREE.DataTexture(d, L, L, THREE.RGBAFormat);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.needsUpdate = true;
  return t;
}
/** campiona il rumore: `p` in giri */
export const trama = (p: any): any => texture(tramaTex(), p);
/** stesso campione, buono anche dove non si sa quanto è lontano (cicli, vertici) */
export const tramaA = (p: any, livello = 0): any => (texture(tramaTex(), p) as any).level(livello);

const note = new Map<string, Promise<THREE.Texture>>();
/** un'immagine dalla cartella degli effetti, una volta sola */
export function immagine(nome: string, o: { colore?: boolean; gira?: boolean } = {}): Promise<THREE.Texture> {
  let p = note.get(nome);
  if (!p) note.set(nome, (p = (async () => {
    const r = await fetch(`${import.meta.env.BASE_URL}fx/${nome}`);
    if (!r.ok) throw new Error(`manca ${nome}`);
    const b = await createImageBitmap(await r.blob(), { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }), x = new THREE.Texture(b);
    x.colorSpace = o.colore ? THREE.SRGBColorSpace : THREE.NoColorSpace; x.flipY = false; x.generateMipmaps = true; x.minFilter = THREE.LinearMipmapLinearFilter; x.magFilter = THREE.LinearFilter; x.anisotropy = 4;
    if (o.gira) x.wrapS = x.wrapT = THREE.RepeatWrapping;
    x.needsUpdate = true;
    return x;
  })()));
  return p;
}

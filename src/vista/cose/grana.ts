/**
 * Rumore già pronto in un cubetto che si ripete. Calcolarlo punto per punto dentro ai programmi della scheda video li rendeva lunghissimi da preparare: su Firefox
 * mezzo secondo l'uno, e prima di volare ne servivano decine.
 */
import * as THREE from 'three/webgpu';
import * as TSL from 'three/tsl';
const { texture3D } = TSL as any;
/** lato in punti, e quante celle ci stanno prima di ripetersi */
const L = 48, CELLE = 12, LW = 32, CELLEW = 8;
const dado = (seme: number) => { let k = seme >>> 0; return (): number => { k = (Math.imul(k, 1664525) + 1013904223) >>> 0; return k / 4294967296; }; };
const G = [[1, 1, 0], [-1, 1, 0], [1, -1, 0], [-1, -1, 0], [1, 0, 1], [-1, 0, 1], [1, 0, -1], [-1, 0, -1], [0, 1, 1], [0, -1, 1], [0, 1, -1], [0, -1, -1]];
/** nuvole morbide fra -1 e 1, tre diverse in un colpo solo */
function nuvole(): THREE.Data3DTexture {
  const d = new Uint16Array(L * L * L * 4), H = THREE.DataUtils.toHalfFloat, passo = CELLE / L, r = dado(71), uno = H(1);
  const f = Float32Array.from({ length: L }, (_, i) => (i * passo) % 1), c = Int32Array.from({ length: L }, (_, i) => Math.floor(i * passo)), s = f.map((t) => t * t * t * (t * (t * 6 - 15) + 10));
  for (let q = 0; q < 3; q++) {
    const g = Array.from({ length: CELLE ** 3 }, () => G[Math.floor(r() * 12)]), su = (x: number, y: number, z: number): number[] => g[((z % CELLE) * CELLE + (y % CELLE)) * CELLE + (x % CELLE)];
    for (let z = 0, k = q; z < L; z++) for (let y = 0; y < L; y++) for (let x = 0; x < L; x++, k += 4) {
      const X = c[x], Y = c[y], Z = c[z], u = f[x], v = f[y], w = f[z], a = s[x], b = s[y], e = s[z];
      const p = (i: number, j: number, l: number): number => { const n = su(X + i, Y + j, Z + l); return n[0] * (u - i) + n[1] * (v - j) + n[2] * (w - l); };
      const m = (l: number): number => { const h = p(0, 0, l), o = p(0, 1, l), t0 = h + (p(1, 0, l) - h) * a, t1 = o + (p(1, 1, l) - o) * a; return t0 + (t1 - t0) * b; }, m0 = m(0);
      d[k] = H((m0 + (m(1) - m0) * e) * 0.982);
    }
  }
  for (let i = 3; i < d.length; i += 4) d[i] = uno;
  return finisci(new THREE.Data3DTexture(d, L, L, L), THREE.RGBAFormat);
}
/** quanto è lontano il sassolino più vicino: crepe e braci */
function crepe(): THREE.Data3DTexture {
  const d = new Uint16Array(LW ** 3), H = THREE.DataUtils.toHalfFloat, r = dado(37), p = Float32Array.from({ length: CELLEW ** 3 * 3 }, r), q = CELLEW / LW;
  for (let z = 0, k = 0; z < LW; z++) for (let y = 0; y < LW; y++) for (let x = 0; x < LW; x++, k++) {
    const X = x * q, Y = y * q, Z = z * q, a = Math.floor(X), b = Math.floor(Y), c = Math.floor(Z); let m = 9;
    for (let l = -1; l < 2; l++) for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) { const n = ((((c + l + CELLEW) % CELLEW) * CELLEW + ((b + j + CELLEW) % CELLEW)) * CELLEW + ((a + i + CELLEW) % CELLEW)) * 3, dx = a + i + p[n] - X, dy = b + j + p[n + 1] - Y, dz = c + l + p[n + 2] - Z; m = Math.min(m, dx * dx + dy * dy + dz * dz); }
    d[k] = H(Math.sqrt(m));
  }
  return finisci(new THREE.Data3DTexture(d, LW, LW, LW), THREE.RedFormat);
}
function finisci(t: THREE.Data3DTexture, f: THREE.PixelFormat): THREE.Data3DTexture {
  t.format = f; t.type = THREE.HalfFloatType; t.wrapS = t.wrapT = t.wrapR = THREE.RepeatWrapping; t.minFilter = t.magFilter = THREE.LinearFilter; t.generateMipmaps = false; t.unpackAlignment = 1; t.needsUpdate = true;
  return t;
}
let N: THREE.Data3DTexture | null = null, W: THREE.Data3DTexture | null = null;
/** i due cubetti si fanno mentre c'è ancora il foglio davanti */
export const impasta = (): readonly THREE.Texture[] => [(N ??= nuvole()), (W ??= crepe())];
/** tre rumori diversi nello stesso punto; `p` in celle */
export const grane = (p: any): any => (texture3D((N ??= nuvole()), p.add(0.125).div(CELLE)) as any).level(0).xyz;
export const grana = (p: any): any => grane(p).x;
export const crepa = (p: any): any => (texture3D((W ??= crepe()), p.add(0.125).div(CELLEW)) as any).level(0).x;

/** Una "cosa" del gioco com'è fatta dentro: una pelle sola, le pose già calcolate fotogramma per fotogramma, il suo scarabocchio. Si legge una volta e si usa quante volte serve. */
import * as THREE from 'three/webgpu';
import { LARGA_TAB, numeri, type Numeri } from './numeri';
export { LARGA_TAB };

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
const base = import.meta.env.BASE_URL + 'cose/';
/** le immagini si aprono in sottofondo, già pronte da spedire alla scheda video */
export async function immagine(u: string, colore: boolean, aniso = 4): Promise<THREE.Texture> {
  const r = await fetch(u);
  if (!r.ok) throw new Error(u + ' ' + r.status);
  const t = new THREE.Texture(await createImageBitmap(await r.blob(), { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }));
  t.flipY = false; t.colorSpace = colore ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.anisotropy = aniso; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.needsUpdate = true;
  return t;
}

/** i modelli li legge un aiutante in sottofondo; se il browser non lo vuole, si legge qui */
let aiutante: Worker | null | undefined, contati = 0;
const attese = new Map<number, { ok: (r: Numeri) => void; no: (e: Error) => void; u: string }>();
function senza(): void { aiutante?.terminate(); aiutante = null; for (const [n, a] of [...attese]) { attese.delete(n); numeri(a.u).then(a.ok, a.no); } }
function chiedi(u: string): Promise<Numeri> {
  if (aiutante === undefined) try {
    aiutante = new Worker(new URL('./numeri.aiutante.ts', import.meta.url), { type: 'module' });
    aiutante.onmessage = (e: MessageEvent<{ n: number; r?: Numeri; no?: string }>) => { const a = attese.get(e.data.n); attese.delete(e.data.n); if (e.data.r) a?.ok(e.data.r); else a?.no(new Error(e.data.no)); };
    aiutante.onerror = (e) => { e.preventDefault(); senza(); };
  } catch { aiutante = null; }
  if (!aiutante) return numeri(u);
  return new Promise((ok, no) => { const n = ++contati; attese.set(n, { ok, no, u }); aiutante!.postMessage({ n, u }); });
}
const pronte = new Map<string, Promise<Cosa>>();
/** `piena` = pelli grandi */
export function cosa(id: string, piena: boolean, o: { metallo?: boolean; disegno?: boolean } = {}): Promise<Cosa> {
  let p = pronte.get(id);
  if (!p) { p = leggi(id, piena, o); pronte.set(id, p); p.catch(() => pronte.delete(id)); }
  return p;
}
async function leggi(id: string, piena: boolean, op: { metallo?: boolean; disegno?: boolean }): Promise<Cosa> {
  const q = piena ? '' : 'p', [b, colore, rilievo, metallo, disegno] = await Promise.all([chiedi(new URL(`${base}${id}.cosa`, document.baseURI).href), immagine(`${base}${id}_c${q}.webp`, true, piena ? 8 : 2), immagine(`${base}${id}_x${q}.webp`, false, piena ? 4 : 1), op.metallo ? immagine(`${base}${id}_m.webp`, false) : null, op.disegno === false ? null : immagine(`${base}${id}_d.webp`, true, 2)]);
  const { n, nf, lo, sp, righe, dura, alfa, P, N, A, uv, idx, tp, tn } = b, g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setAttribute('vid', new THREE.BufferAttribute(A, 3)); g.setIndex(new THREE.BufferAttribute(idx, 1));
  const pose = new THREE.DataTexture(tp, LARGA_TAB, righe * nf, THREE.RGBAFormat, THREE.HalfFloatType), norme = new THREE.DataTexture(tn, LARGA_TAB, righe * nf, THREE.RGBAFormat, THREE.UnsignedByteType);
  for (const t of [pose, norme]) { t.minFilter = t.magFilter = THREE.NearestFilter; t.generateMipmaps = false; t.needsUpdate = true; }
  return { id, n, nf, dura, lo, sp, geo: g, pose, norme, righe, alfa, colore, rilievo, metallo, disegno };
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

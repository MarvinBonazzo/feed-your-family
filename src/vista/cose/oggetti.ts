/** Gli oggetti veri: si caricano una volta sola, poi se ne usano quante copie servono. */
import * as THREE from 'three/webgpu';
import * as TSL from 'three/tsl';
const { abs, clamp, dot, float, pow, mix, normalMap, positionLocal, sin, smoothstep, step, texture, uniform, uv, vec3, vec4, normalLocal } = TSL as any;
import { gltf, immagine } from './gente';
import { vero } from './materia';

/** Il colore che dice "qui si salta": arancione pennarello, sempre e solo questo. */
/** blu: qui ci si passa sotto */
export const ACCENTO_GIU = '#1f5fe0';
export const ACCENTO = '#ff5a1f';
const accento = uniform(new THREE.Color(ACCENTO)), base = import.meta.env.BASE_URL + 'modelli/cose/';
export interface Oggetto { geo: [THREE.BufferGeometry, THREE.BufferGeometry]; mat: THREE.Material; tt: THREE.Texture[] }
/** le posizioni compresse tornano in metri: così il materiale sa a che altezza si trova */
function inMetri(g: THREE.BufferGeometry, m: THREE.Matrix4): THREE.BufferGeometry {
  const o = new THREE.BufferGeometry(), v = new THREE.Vector3(), nm = new THREE.Matrix3().getNormalMatrix(m), P = g.attributes.position, N = g.attributes.normal, p = new Float32Array(P.count * 3), n = new Float32Array(P.count * 3);
  for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).applyMatrix4(m).toArray(p, i * 3); v.fromBufferAttribute(N, i).applyMatrix3(nm).normalize().toArray(n, i * 3); }
  o.setAttribute('position', new THREE.BufferAttribute(p, 3)); o.setAttribute('normal', new THREE.BufferAttribute(n, 3)); o.setAttribute('uv', g.attributes.uv); o.setIndex(g.index);
  o.computeBoundingSphere();
  return o;
}
/** fin dove arriva il segno, dal davanti verso il fondo */
const FONDO: Record<string, number> = { divano_a: -1, divano_b: -1, divano_c: -1, divano_d: -1, auto: -0.75 };
const pronti = new Map<string, Promise<Oggetto>>();
/** `salto`: altezza del bordo da segnare col pennarello e fin dove, in profondità; 0 = nessun segno */
export function oggetto(nome: string, piena: boolean, salto = 0): Promise<Oggetto> {
  const k = `${nome}${piena}${salto}`;
  let p = pronti.get(k);
  if (!p) pronti.set(k, (p = carica(nome, piena, salto)));
  return p;
}
async function carica(nome: string, piena: boolean, salto: number): Promise<Oggetto> {
  const u = base + nome, s = piena ? '' : 'p', [g, c, n, o] = await Promise.all([gltf.loadAsync(u + '.glb'), immagine(`${u}_c${s}.webp`, true, piena ? 8 : 4), immagine(`${u}_n${s}.webp`, false), immagine(`${u}_o${s}.webp`, false)]);
  const m = new THREE.MeshStandardNodeMaterial(), t = texture(o, uv()) as any, vetro = /vassoio|calice/.test(nome);
  m.normalNode = normalMap(texture(n, uv()) as any) as any;
  let col = texture(c, uv()).rgb as any;
  let ruv = t.g as any, met = t.b as any, segno: { colore: any; k: any } | undefined;
  if (salto < 0) {
    // la pancia di quello che si passa sotto: blu, come le frecce per terra
    const p = positionLocal as any, tratto = sin(p.x.mul(37).add(p.y.mul(110)).add(sin(p.x.mul(6)).mul(2.4))).mul(0.5).add(0.5), bordo = sin(p.x.mul(8)).mul(0.012).add(sin(p.x.mul(21).add(1)).mul(0.007));
    const k = smoothstep(float(salto + 1.012), float(salto + 1), p.y.add(bordo)).mul(float(1).sub(smoothstep(0.88, 1, tratto).mul(0.5))).mul(0.94), b = new THREE.Color(ACCENTO_GIU);
    segno = { colore: vec3(b.r, b.g, b.b).mul(float(0.85).add(tratto.mul(0.25))), k }; ruv = mix(ruv, float(0.55), k); met = met.mul(float(1).sub(k));
  }
  if (salto > 0) {
    // una passata di pennarello sul bordo dove si mettono le mani, tremolante come tutto il resto
    const p = positionLocal as any, onda = sin(p.x.mul(9)).mul(0.012).add(sin(p.x.mul(23).add(1.3)).mul(0.006)), cola = pow(abs(sin(p.x.mul(13.7).add(p.z.mul(5)))), 26).mul(0.1).add(pow(abs(sin(p.x.mul(8.3).add(0.7))), 40).mul(0.16)), su = smoothstep(float(salto - 0.1), float(salto - 0.085), p.y.add(onda).add(cola)), davanti = step(FONDO[nome] ?? -0.34, p.z), alto = step(0.35, (normalLocal as any).y.add((normalLocal as any).z.max(0)));
    const k = su.mul(davanti).mul(alto).mul(nome === 'auto' ? step(p.y, float(salto + 0.07)) : float(1)).mul(0.92);
    // passate storte, una sull'altra: si vede che è pennarello e non una striscia di colore
    const tratto = sin(p.x.mul(41).add(p.z.mul(67)).add(p.y.mul(90)).add(sin(p.x.mul(7)).mul(2.2))).mul(0.5).add(0.5), secco = smoothstep(0.86, 1, tratto);
    segno = { colore: vec3(accento).mul(float(0.84).add(tratto.mul(0.2))), k: k.mul(float(1).sub(secco.mul(0.55))) }; ruv = mix(ruv, float(0.34), k); met = met.mul(float(1).sub(k));
  }
  if (nome === 'auto') {
    // telo color sabbia invece che nero: si vedono le pieghe, il parabrezza e le ruote che spuntano sotto
    const y = (positionLocal as any).y, stoffa = smoothstep(0.24, 0.34, y), l = dot(col, vec3(0.3, 0.59, 0.11)) as any;
    col = mix(col, vec3(0.8, 0.74, 0.62).mul(clamp(pow(l.mul(13.5), 1.35), 0.2, 1.05)), stoffa);
  }
  vero(m, segno);
  m.colorNode = vec4(col, 1);
  m.roughnessNode = ruv;
  m.metalnessNode = met;
  m.aoNode = t.r;
  if (vetro) m.envMapIntensity = 1.4;
  const geo: THREE.BufferGeometry[] = [];
  g.scene.updateMatrixWorld(true);
  g.scene.traverse((x) => { const q = x as THREE.Mesh; if (q.isMesh) { const i = /_1(?:_\d+)?$/.test(q.name) && !/_1$/.test(nome) ? 1 : 0; geo[i] = inMetri(q.geometry, q.matrixWorld); } });
  return { geo: [geo[0], geo[1] ?? geo[0]], mat: m, tt: [c, n, o] };
}
/** libera la memoria della scheda video da quello che non serve più; `tieni` = nomi dei modelli da non toccare */
export async function scordaOggetti(tieni: ReadonlySet<string>): Promise<void> {
  for (const [k, p] of [...pronti]) { if ([...tieni].some((n) => k.startsWith(`${n}true`) || k.startsWith(`${n}false`))) continue; pronti.delete(k); const o = await p; o.geo.forEach((g) => g.dispose()); o.mat.dispose(); o.tt.forEach((t) => { (t.image as ImageBitmap | undefined)?.close?.(); t.dispose(); }); }
}
/** Una copia di un oggetto: sceglie da sola quanto dettaglio mostrare. */
export class Copia {
  readonly gruppo = new THREE.Group();
  private m: THREE.Mesh;
  private l = -1;
  constructor(readonly o: Oggetto, ombre: boolean) { this.m = new THREE.Mesh(o.geo[0], o.mat); this.m.castShadow = ombre; this.m.receiveShadow = ombre; this.gruppo.add(this.m); this.dettaglio(0); }
  dettaglio(dist: number): void { const l = dist > 30 ? 1 : 0; if (l === this.l) return; this.l = l; this.m.geometry = this.o.geo[l]; }
}
/** Uno striscione di stoffa vera fra due pali, con la scritta stampata. */
export function striscione(scritta: string, tinta: string, larga: number, basso: number): THREE.Group {
  const g = new THREE.Group(), t = document.createElement('canvas');
  t.width = 1024; t.height = 256;
  const c = t.getContext('2d')!;
  c.fillStyle = '#efeade'; c.fillRect(0, 0, 1024, 256);
  c.fillStyle = tinta; c.fillRect(0, 0, 1024, 26);
  // l'orlo di sotto è blu, come le frecce per terra: è lì che si passa
  c.fillStyle = ACCENTO_GIU; c.beginPath(); c.moveTo(0, 256); for (let i = 0; i <= 32; i++) c.lineTo(i * 32, 206 + Math.sin(i * 1.9) * 6 + (i % 5 === 2 ? 5 : 0)); c.lineTo(1024, 256); c.fill();
  c.fillStyle = tinta;
  c.font = '900 128px "Arial Black", Arial, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
  const k = Math.min(1, 930 / c.measureText(scritta).width);
  c.save(); c.translate(512, 116); c.scale(k, 1); c.fillText(scritta, 0, 0); c.restore();
  // sporco e pieghe del tessuto
  for (let i = 0; i < 900; i++) { c.fillStyle = `rgba(70,55,40,${Math.random() * 0.045})`; const r = 4 + Math.random() * 46; c.beginPath(); c.arc(Math.random() * 1024, Math.random() * 256, r, 0, 7); c.fill(); }
  for (let i = 0; i < 128; i++) { c.fillStyle = `rgba(0,0,0,${0.02 + 0.02 * (i % 2)})`; c.fillRect(i * 8, 0, 1, 256); }
  const x = new THREE.CanvasTexture(t); x.colorSpace = THREE.SRGBColorSpace; x.anisotropy = 8;
  const geo = new THREE.PlaneGeometry(larga, 0.62, 48, 8), p = geo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) { const u = p.getX(i) / larga + 0.5, v = p.getY(i) / 0.62 + 0.5, molle = Math.sin(u * Math.PI); p.setZ(i, (Math.sin(u * 31 + v * 2) * 0.022 + Math.sin(u * 13 + 1) * 0.035) * (0.35 + 0.65 * (1 - v)) * molle); p.setY(i, p.getY(i) - molle * 0.055 * (0.6 + 0.4 * v)); }
  geo.computeVertexNormals();
  const stoffa = vero(new THREE.MeshStandardNodeMaterial({ map: x, roughness: 0.92, side: THREE.DoubleSide })), ferro = vero(new THREE.MeshStandardNodeMaterial({ color: '#8d9096', roughness: 0.38, metalness: 0.9 })), gomma = vero(new THREE.MeshStandardNodeMaterial({ color: '#1b1a1c', roughness: 0.85 }));
  const telo = new THREE.Mesh(geo, stoffa); telo.position.y = basso + 0.31 + 0.05;
  g.add(telo);
  for (const l of [-1, 1]) {
    const palo = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, basso + 0.85, 14), ferro), piede = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.24, 0.11, 24), gomma), testa = new THREE.Mesh(new THREE.SphereGeometry(0.045, 14, 10), ferro);
    palo.position.set((l * larga) / 2 + l * 0.03, (basso + 0.85) / 2, 0); piede.position.set(palo.position.x, 0.055, 0); testa.position.set(palo.position.x, basso + 0.87, 0);
    g.add(palo, piede, testa);
    for (const h of [basso + 0.1, basso + 0.62]) { const n = new THREE.Mesh(new THREE.TorusGeometry(0.036, 0.011, 8, 16), gomma); n.rotation.x = Math.PI / 2; n.position.set(palo.position.x, h, 0); g.add(n); }
  }
  g.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } });
  return g;
}

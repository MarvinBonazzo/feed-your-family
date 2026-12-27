/** Le persone vere: si caricano una volta e si clonano. Camminano senza far slittare i piedi, si accorgono di chi arriva, e se prendono un colpo cadono. */
import * as THREE from 'three/webgpu';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { clone } from 'three/addons/utils/SkeletonUtils.js';
import { materialeCapelli, materialePersona } from './materia';
import { Crollo } from './crollo';

export type PersonaId = 'cameriere' | 'cameriera' | 'invitata' | 'zia' | 'zio' | 'corridrice' | 'corridore' | 'traslocatore' | 'traslocatrice' | 'distratto' | 'distratta' | 'nonna' | 'capo' | 'fattore';
export type Faccia = 'spavento' | 'rabbia' | 'sorriso' | 'battito';
interface Modello { scena: THREE.Object3D; clip: Record<string, { c: THREE.AnimationClip; vel: number }>; alto: number; tt: THREE.Texture[]; mm: THREE.Material[] }
const base = import.meta.env.BASE_URL + 'modelli/persone/';
const testi = new THREE.TextureLoader();
export const gltf = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder as any);
export async function immagine(u: string, colore: boolean, aniso = 4): Promise<THREE.Texture> { const t = await testi.loadAsync(u); t.flipY = false; t.colorSpace = colore ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.anisotropy = aniso; return t; }

const pronti = new Map<string, Promise<Modello>>();
export function persona(id: PersonaId, piena: boolean, campioni: number): Promise<Modello> {
  const k = id + piena;
  let p = pronti.get(k);
  if (!p) pronti.set(k, (p = carica(id, piena, campioni)));
  return p;
}
async function carica(id: PersonaId, piena: boolean, campioni: number): Promise<Modello> {
  const u = base + id, [g, s, c, n, o, t] = await Promise.all([gltf.loadAsync(u + (piena ? '.glb' : '_t.glb')), fetch(u + '.json').then((r) => r.json()), immagine(`${u}_c${piena ? 2 : 1}.webp`, true), immagine(`${u}_n.webp`, false), immagine(`${u}_o.webp`, false), immagine(`${u}_t${piena ? 2 : 1}.webp`, true)]);
  const corpo = materialePersona({ colore: c, rilievo: n, orm: o }), capelli = materialeCapelli(t, campioni);
  g.scene.traverse((x) => { const m = x as THREE.SkinnedMesh; if (!m.isMesh) return; m.material = /taglio/.test(m.name) || /taglio/.test(m.parent?.name ?? '') ? capelli : corpo; m.frustumCulled = false; m.castShadow = /pieno/.test(m.name) || /pieno/.test(m.parent?.name ?? ''); m.receiveShadow = true; });
  return { tt: [c, n, o, t], mm: [corpo, capelli], scena: g.scene, alto: s.alto, clip: Object.fromEntries(g.animations.map((a) => [a.name, { c: a, vel: s.clip[a.name]?.vel ?? 1 }])) };
}
export async function scordaPersone(tieni: ReadonlySet<string>): Promise<void> {
  for (const [k, p] of [...pronti]) { if ([...tieni].some((n) => k === `${n}true` || k === `${n}false`)) continue; pronti.delete(k); const m = await p; m.scena.traverse((x) => { const q = x as THREE.SkinnedMesh; if (q.isMesh) q.geometry.dispose(); }); m.mm.forEach((x) => x.dispose()); m.tt.forEach((x) => x.dispose()); }
}
export class Persona {
  readonly gruppo = new THREE.Group();
  readonly ossa = new Map<string, THREE.Object3D>();
  readonly alto: number;
  crollo: Crollo | null = null;
  private corpo: THREE.Object3D;
  private mixer: THREE.AnimationMixer;
  private azioni: Record<string, THREE.AnimationAction> = {};
  private livelli: THREE.Object3D[][] = [[], [], []];
  private visi: THREE.Mesh[] = [];
  private faccia: Record<Faccia, number> = { spavento: 0, rabbia: 0, sorriso: 0, battito: 0 };
  private meta: Record<Faccia, number> = { spavento: 0, rabbia: 0, sorriso: 0, battito: 0 };
  private batte = 1 + Math.random() * 3;
  private lod = -1;
  private vel: Record<string, number> = {};
  private riposo = new Map<THREE.Object3D, { p: THREE.Vector3; q: THREE.Quaternion }>();
  constructor(readonly id: PersonaId, m: Modello) {
    this.corpo = clone(m.scena);
    this.alto = m.alto;
    this.gruppo.add(this.corpo);
    this.corpo.traverse((o) => {
      if ((o as THREE.Bone).isBone) { this.ossa.set(o.name, o); this.riposo.set(o, { p: o.position.clone(), q: o.quaternion.clone() }); }
      const me = o as THREE.Mesh;
      if (me.isMesh) { const n = /_([12])(?:_\d+)?$/.exec(/pieno|taglio/.test(me.name) ? me.name : (me.parent?.name ?? '')); this.livelli[n ? +n[1] : 0].push(me); if (me.morphTargetInfluences?.length) this.visi.push(me); }
    });
    this.mixer = new THREE.AnimationMixer(this.corpo);
    for (const [n, a] of Object.entries(m.clip)) { this.azioni[n] = this.mixer.clipAction(a.c); this.vel[n] = a.vel; }
    this.fai('passo', 0);
    this.mixer.setTime(Math.random());
  }
  private ora = '';
  fai(n: string, sfuma = 0.2, una = false): void {
    const a = this.azioni[n];
    if (!a || this.ora === n) return;
    this.ora = n;
    if (!sfuma) this.mixer.stopAllAction();
    for (const [k, b] of Object.entries(this.azioni)) if (k !== n && b.isRunning()) b.fadeOut(sfuma);
    a.reset().setLoop(una ? THREE.LoopOnce : THREE.LoopRepeat, Infinity).play();
    if (sfuma) a.fadeIn(sfuma);
    a.clampWhenFinished = una;
  }
  /** torna in piedi e pronta, come appena arrivata */
  riposa(): void {
    this.crollo = null;
    this.corpo.traverse((o) => { const r = this.riposo.get(o); if (r) { o.position.copy(r.p); o.quaternion.copy(r.q); } });
    this.gruppo.rotation.set(0, 0, 0);
    this.ora = '';
    this.fai('passo', 0);
    this.azioni.passo.time = Math.random();
    this.viso({});
    this.lod = -1;
  }
  trasla(d: number): void { this.gruppo.position.z += d; this.crollo?.trasla(d); }
  /** il passo va alla velocità con cui ci si sposta davvero: i piedi non slittano */
  passo(v: number): void { this.azioni.passo?.setEffectiveTimeScale(Math.max(0.25, Math.min(2.4, v / this.vel.passo))); }
  tempo(n: string, t: number): void { const a = this.azioni[n]; if (a) a.time = t; }
  viso(f: Partial<Record<Faccia, number>>): void { Object.assign(this.meta, { spavento: 0, rabbia: 0, sorriso: 0 }, f); }
  colpisci(mossa: THREE.Vector3, urto: THREE.Vector3, alto: number): void { this.crollo = new Crollo(this.corpo, this.ossa, mossa, urto, alto); this.viso({ spavento: 1 }); }
  aggiorna(dt: number, dist: number): void {
    if (this.crollo) this.crollo.passo(dt); else if (dist < 75 || Math.random() < 0.5) this.mixer.update(dt);
    const l = dist < 15 ? 0 : dist < 34 ? 1 : 2, q = this.livelli[l].length ? l : l === 0 ? 1 : 2;
    if (q !== this.lod) { this.lod = q; this.livelli.forEach((v, i) => v.forEach((o) => { o.visible = i === q; })); }
    if (q || !this.visi.length) return;
    if ((this.batte -= dt) < 0) { this.meta.battito = this.batte > -0.09 ? 1 : 0; if (this.batte < -0.2) this.batte = 1.5 + Math.random() * 3.5; }
    for (const k of Object.keys(this.faccia) as Faccia[]) this.faccia[k] += (this.meta[k] - this.faccia[k]) * Math.min(1, dt * (k === 'battito' ? 40 : 14));
    for (const m of this.visi) for (const [k, i] of Object.entries(m.morphTargetDictionary ?? {})) if (k in this.faccia) m.morphTargetInfluences![i] = this.faccia[k as Faccia] * (k === 'battito' ? 1 - this.faccia.spavento : 1);
  }
}

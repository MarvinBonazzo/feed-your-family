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
  const corpo = materialePersona({ colore: c, rilievo: n, orm: o }), capelli = materialeCapelli(t, campioni, c);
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
  /** testa e collo: verso dove guarda il viso, e quanto ci si è già girati */
  private occhi: { o: THREE.Object3D; q: THREE.Quaternion; k: number }[] = [];
  private meta3 = new THREE.Vector3();
  private attento = 0;
  private vuole = false;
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
    this.gruppo.updateMatrixWorld(true);
    for (const [n, k] of [['neck_01', 0.4], ['head', 0.85]] as const) { const o = this.ossa.get(n); if (o) this.occhi.push({ o, q: o.getWorldQuaternion(new THREE.Quaternion()).invert(), k }); }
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
    this.attento = 0; this.vuole = false;
    this.lod = -1;
  }
  trasla(d: number): void { this.gruppo.position.z += d; this.crollo?.trasla(d); }
  /** il passo va alla velocità con cui ci si sposta davvero: i piedi non slittano */
  passo(v: number): void { this.azioni.passo?.setEffectiveTimeScale(Math.max(0.25, Math.min(2.4, v / this.vel.passo))); }
  tempo(n: string, t: number): void { const a = this.azioni[n]; if (a) a.time = t; }
  /** un punto del mondo da guardare, finché `si` */
  guarda(x: number, y: number, z: number, si: boolean): void { this.meta3.set(x, y, z); this.vuole = si; }
  private volta(dt: number): void {
    this.attento += ((this.vuole ? 1 : 0) - this.attento) * Math.min(1, dt * 7);
    if (this.attento < 0.02) return;
    this.gruppo.updateMatrixWorld(true);
    const inv = qa.copy(this.gruppo.quaternion).invert();
    for (const { o, q, k } of this.occhi) {
      // dove guarda adesso, nelle coordinate della persona: a riposo il viso è rivolto in avanti
      o.getWorldQuaternion(qb).premultiply(inv); const ora = va.set(0, 0, 1).applyQuaternion(qc.copy(qb).multiply(q));
      const d = vb.copy(this.meta3).sub(o.getWorldPosition(vc)).applyQuaternion(inv), piano = Math.hypot(d.x, d.z) || 1, a = Math.max(-1.15, Math.min(1.15, Math.atan2(d.x, d.z))), b = Math.max(-0.4, Math.min(0.3, Math.atan2(d.y, piano)));
      d.set(Math.sin(a) * Math.cos(b), Math.sin(b), Math.cos(a) * Math.cos(b));
      qc.setFromUnitVectors(ora, d); qd.identity().slerp(qc, k * this.attento).multiply(qb);
      // si torna nelle coordinate dell'osso di sopra
      o.parent!.getWorldQuaternion(qb).premultiply(inv).invert(); o.quaternion.copy(qb.multiply(qd)); o.updateMatrixWorld(true);
    }
  }
  /** porta una mano in un punto del mondo piegando spalla e gomito; va chiamata dopo `aggiorna` */
  afferra(l: 'l' | 'r', x: number, y: number, z: number): void {
    const o1 = this.ossa.get(`upperarm_${l}`), o2 = this.ossa.get(`lowerarm_${l}`), o3 = this.ossa.get(`hand_${l}`);
    if (!o1 || !o2 || !o3) return;
    const A = o1.getWorldPosition(va), B = o2.getWorldPosition(vb), C = o3.getWorldPosition(vc), a = A.distanceTo(B), b = B.distanceTo(C);
    const verso = vd.set(x, y, z).sub(A), d = Math.min(a + b - 0.004, Math.max(Math.abs(a - b) + 0.02, verso.length())); verso.normalize();
    // il gomito cade in basso e un po' in fuori
    const polo = ve.set(l === 'r' ? -0.45 : 0.45, -1, -0.35).applyQuaternion(this.gruppo.quaternion); polo.addScaledVector(verso, -polo.dot(verso)).normalize();
    const avanti = (a * a + d * d - b * b) / (2 * d), lato = Math.sqrt(Math.max(0, a * a - avanti * avanti)), E = vf.copy(A).addScaledVector(verso, avanti).addScaledVector(polo, lato), T = vg.copy(A).addScaledVector(verso, d);
    const gira = (o: THREE.Object3D, da: THREE.Vector3, a2: THREE.Vector3): void => { o.getWorldQuaternion(qb).premultiply(qa.setFromUnitVectors(da.normalize(), a2.normalize())); o.parent!.getWorldQuaternion(qc).invert(); o.quaternion.copy(qc.multiply(qb)); o.updateMatrixWorld(true); };
    gira(o1, B.sub(A), vh.copy(E).sub(A));
    o2.getWorldPosition(vb); o3.getWorldPosition(vc);
    gira(o2, vc.sub(vb), vh.copy(T).sub(vb));
  }
  /** tutte le versioni insieme, da vicino e da lontano: serve solo a preparare la scheda video */
  tutta(): void { this.lod = -1; this.livelli.forEach((v) => v.forEach((o) => { o.visible = true; })); }
  viso(f: Partial<Record<Faccia, number>>): void { Object.assign(this.meta, { spavento: 0, rabbia: 0, sorriso: 0 }, f); }
  colpisci(mossa: THREE.Vector3, urto: THREE.Vector3, alto: number): void { this.crollo = new Crollo(this.corpo, this.ossa, mossa, urto, alto); this.viso({ spavento: 1 }); }
  aggiorna(dt: number, dist: number): void {
    if (this.crollo) this.crollo.passo(dt); else if (dist < 75 || Math.random() < 0.5) this.mixer.update(dt);
    if (!this.crollo && dist < 40) this.volta(dt);
    const l = dist < 15 ? 0 : dist < 34 ? 1 : 2, q = this.livelli[l].length ? l : l === 0 ? 1 : 2;
    if (q !== this.lod) { this.lod = q; this.livelli.forEach((v, i) => v.forEach((o) => { o.visible = i === q; })); }
    if (q || !this.visi.length) return;
    if ((this.batte -= dt) < 0) { this.meta.battito = this.batte > -0.09 ? 1 : 0; if (this.batte < -0.2) this.batte = 1.5 + Math.random() * 3.5; }
    for (const k of Object.keys(this.faccia) as Faccia[]) this.faccia[k] += (this.meta[k] - this.faccia[k]) * Math.min(1, dt * (k === 'battito' ? 40 : 14));
    for (const m of this.visi) for (const [k, i] of Object.entries(m.morphTargetDictionary ?? {})) if (k in this.faccia) m.morphTargetInfluences![i] = this.faccia[k as Faccia] * (k === 'battito' ? 1 - this.faccia.spavento : 1);
  }
}
const va = new THREE.Vector3(), vb = new THREE.Vector3(), vc = new THREE.Vector3(), vd = new THREE.Vector3(), ve = new THREE.Vector3(), vf = new THREE.Vector3(), vg = new THREE.Vector3(), vh = new THREE.Vector3(), qa = new THREE.Quaternion(), qb = new THREE.Quaternion(), qc = new THREE.Quaternion(), qd = new THREE.Quaternion();

/** Un corpo colpito: punti con un peso, tenuti insieme da ossa rigide, che cadono davvero. I muscoli resistono un attimo e poi mollano. */
import * as THREE from 'three/webgpu';

const PUNTI = ['pelvis', 'spine_03', 'neck_01', 'head', 'upperarm_l', 'lowerarm_l', 'hand_l', 'upperarm_r', 'lowerarm_r', 'hand_r', 'thigh_l', 'calf_l', 'foot_l', 'ball_l', 'thigh_r', 'calf_r', 'foot_r', 'ball_r', 'cima'] as const;
type Punto = (typeof PUNTI)[number];
const K = Object.fromEntries(PUNTI.map((p, i) => [p, i])) as Record<Punto, number>, N = PUNTI.length;
const RAGGIO: Partial<Record<Punto, number>> = { pelvis: 0.14, spine_03: 0.14, head: 0.1, cima: 0.08, foot_l: 0.07, foot_r: 0.07 };
/** [a, b, quanto è rigido] */
const LEGAMI: [Punto, Punto, number][] = [
  ['upperarm_l', 'lowerarm_l', 1], ['lowerarm_l', 'hand_l', 1], ['upperarm_r', 'lowerarm_r', 1], ['lowerarm_r', 'hand_r', 1], ['thigh_l', 'calf_l', 1], ['calf_l', 'foot_l', 1], ['foot_l', 'ball_l', 1], ['thigh_r', 'calf_r', 1], ['calf_r', 'foot_r', 1], ['foot_r', 'ball_r', 1],
  ['pelvis', 'thigh_l', 1], ['pelvis', 'thigh_r', 1], ['thigh_l', 'thigh_r', 1], ['spine_03', 'upperarm_l', 1], ['spine_03', 'upperarm_r', 1], ['upperarm_l', 'upperarm_r', 1], ['spine_03', 'neck_01', 1], ['neck_01', 'upperarm_l', 1], ['neck_01', 'upperarm_r', 1], ['neck_01', 'head', 1], ['head', 'cima', 1], ['spine_03', 'cima', 0.35], ['upperarm_l', 'cima', 0.12], ['upperarm_r', 'cima', 0.12],
  ['pelvis', 'spine_03', 1], ['thigh_l', 'upperarm_l', 0.3], ['thigh_r', 'upperarm_r', 0.3], ['thigh_l', 'upperarm_r', 0.3], ['thigh_r', 'upperarm_l', 0.3], ['calf_l', 'ball_l', 0.4], ['calf_r', 'ball_r', 0.4],
];
const V = (): THREE.Vector3 => new THREE.Vector3();
const a = V(), b = V(), c = V(), d = V(), m4 = new THREE.Matrix4(), q1 = new THREE.Quaternion(), q2 = new THREE.Quaternion();

export class Crollo {
  private p = new Float32Array(N * 3);
  private q = new Float32Array(N * 3);
  private p0 = new Float32Array(N * 3);
  private dist: number[] = [];
  private q0 = new Map<THREE.Object3D, THREE.Quaternion>();
  private o: Record<string, THREE.Object3D> = {};
  private t = 0;
  private resto = 0;
  private dPelvi = new THREE.Quaternion();
  private dPetto = new THREE.Quaternion();
  /** `urto`: velocità data al busto (m/s), nel mondo. `alto`: quanto in alto arriva il colpo, 0 = piedi, 1 = testa */
  constructor(private radice: THREE.Object3D, ossa: Map<string, THREE.Object3D>, mossa: THREE.Vector3, urto: THREE.Vector3, alto: number) {
    radice.updateWorldMatrix(true, true);
    for (const [n, o] of ossa) { this.o[n] = o; this.q0.set(o, o.getWorldQuaternion(new THREE.Quaternion())); }
    for (const n of PUNTI) {
      const i = K[n] * 3;
      if (n === 'cima') { this.o.head.getWorldPosition(a); a.y += 0.2; } else this.o[n].getWorldPosition(a);
      this.p[i] = a.x; this.p[i + 1] = a.y; this.p[i + 2] = a.z;
    }
    this.p0.set(this.p);
    const terra = Math.min(this.p[K.foot_l * 3 + 1], this.p[K.foot_r * 3 + 1]), h = Math.max(1, this.p[K.cima * 3 + 1] - terra);
    for (let i = 0; i < N; i++) {
      const u = (this.p[i * 3 + 1] - terra) / h, k = Math.max(0.12, 1 - Math.abs(u - alto) * 1.25);
      for (let j = 0; j < 3; j++) this.q[i * 3 + j] = this.p[i * 3 + j] - (mossa.getComponent(j) + urto.getComponent(j) * k * (0.9 + 0.2 * Math.random())) / 120;
    }
    for (const [x, y] of LEGAMI) this.dist.push(Math.hypot(...[0, 1, 2].map((j) => this.p[K[x] * 3 + j] - this.p[K[y] * 3 + j])));
  }
  /** le coordinate del mondo si sono spostate */
  trasla(d: number): void { for (let i = 0; i < N; i++) { this.p[i * 3 + 2] += d; this.q[i * 3 + 2] += d; this.p0[i * 3 + 2] += d; } }
  get fermo(): boolean { return this.t > 3; }
  passo(dt: number): void {
    this.t += dt;
    this.resto = Math.min(0.05, this.resto + dt);
    while (this.resto >= 1 / 120) { this.resto -= 1 / 120; this.fisica(1 / 120); }
    this.applica();
  }
  private fisica(h: number): void {
    const { p, q } = this;
    for (let i = 0; i < N; i++) {
      const r = RAGGIO[PUNTI[i]] ?? 0.05, k = i * 3, terra = p[k + 1] <= r + 0.004;
      for (let j = 0; j < 3; j++) { const v = (p[k + j] - q[k + j]) * (terra && j !== 1 ? 0.9 : 0.998); q[k + j] = p[k + j]; p[k + j] += v + (j === 1 ? -9.81 * h * h * 1.25 : 0); }
    }
    // tono muscolare: per un attimo il corpo prova a restare com'era
    const tono = Math.max(0, 1 - this.t / 0.55) * 0.02;
    if (tono > 0) {
      const cx = p[0] - this.p0[0], cy = p[1] - this.p0[1], cz = p[2] - this.p0[2];
      for (let i = 1; i < N; i++) { p[i * 3] += (this.p0[i * 3] + cx - p[i * 3]) * tono; p[i * 3 + 1] += (this.p0[i * 3 + 1] + cy - p[i * 3 + 1]) * tono; p[i * 3 + 2] += (this.p0[i * 3 + 2] + cz - p[i * 3 + 2]) * tono; }
    }
    for (let g = 0; g < 7; g++) {
      LEGAMI.forEach(([x, y, f], n) => {
        const i = K[x] * 3, j = K[y] * 3, dx = p[j] - p[i], dy = p[j + 1] - p[i + 1], dz = p[j + 2] - p[i + 2], l = Math.hypot(dx, dy, dz) || 1e-5, e = ((l - this.dist[n]) / l) * 0.5 * f;
        p[i] += dx * e; p[i + 1] += dy * e; p[i + 2] += dz * e; p[j] -= dx * e; p[j + 1] -= dy * e; p[j + 2] -= dz * e;
      });
      // ginocchia e gomiti non si richiudono del tutto, e le ginocchia non passano dall'altra parte
      for (const [x, z] of [['thigh_l', 'foot_l'], ['thigh_r', 'foot_r'], ['upperarm_l', 'hand_l'], ['upperarm_r', 'hand_r'], ['calf_l', 'calf_r'], ['foot_l', 'foot_r']] as [Punto, Punto][]) {
        const min = x.startsWith('calf') || x === 'foot_l' ? 0.12 : 0.3, i = K[x] * 3, j = K[z] * 3, dx = p[j] - p[i], dy = p[j + 1] - p[i + 1], dz = p[j + 2] - p[i + 2], l = Math.hypot(dx, dy, dz) || 1e-5;
        if (l < min) { const e = ((l - min) / l) * 0.5; p[i] += dx * e; p[i + 1] += dy * e; p[i + 2] += dz * e; p[j] -= dx * e; p[j + 1] -= dy * e; p[j + 2] -= dz * e; }
      }
      for (let i = 0; i < N; i++) { const r = RAGGIO[PUNTI[i]] ?? 0.05; if (p[i * 3 + 1] < r) p[i * 3 + 1] = r; }
    }
  }
  private v(o: THREE.Vector3, s: Float32Array, i: number): THREE.Vector3 { return o.set(s[i * 3], s[i * 3 + 1], s[i * 3 + 2]); }
  /** rotazione di una terna: asse fra due punti di lato, e verso l'alto */
  private terna(s: Float32Array, l: Punto, r: Punto, giu: Punto, su: Punto, out: THREE.Quaternion): THREE.Quaternion {
    this.v(a, s, K[l]).sub(this.v(b, s, K[r])).normalize();
    this.v(c, s, K[su]).sub(this.v(d, s, K[giu]));
    c.addScaledVector(a, -c.dot(a)).normalize();
    d.crossVectors(a, c);
    return out.setFromRotationMatrix(m4.makeBasis(a, c, d));
  }
  private applica(): void {
    const { p, p0, o } = this, D = (n: string): THREE.Quaternion => this.q0.get(o[n])!;
    this.terna(p, 'thigh_l', 'thigh_r', 'pelvis', 'spine_03', this.dPelvi).multiply(this.terna(p0, 'thigh_l', 'thigh_r', 'pelvis', 'spine_03', q1).invert());
    this.terna(p, 'upperarm_l', 'upperarm_r', 'pelvis', 'neck_01', this.dPetto).multiply(this.terna(p0, 'upperarm_l', 'upperarm_r', 'pelvis', 'neck_01', q1).invert());
    const mondo = new Map<THREE.Object3D, THREE.Quaternion>();
    const metti = (n: string, giro: THREE.Quaternion): void => {
      const x = o[n], w = giro.clone().multiply(D(n)), pa = x.parent!;
      mondo.set(x, w);
      const pq = mondo.get(pa) ?? pa.getWorldQuaternion(new THREE.Quaternion());
      x.quaternion.copy(pq.clone().invert().multiply(w));
    };
    // il bacino porta anche la posizione
    metti('pelvis', this.dPelvi);
    const pel = o.pelvis;
    pel.parent!.updateWorldMatrix(true, false);
    pel.position.copy(pel.parent!.worldToLocal(this.v(a, p, K.pelvis)));
    metti('spine_01', q2.copy(this.dPelvi).slerp(this.dPetto, 0.33).clone());
    metti('spine_02', q2.copy(this.dPelvi).slerp(this.dPetto, 0.67).clone());
    metti('spine_03', this.dPetto);
    const segmento = (n: string, da: Punto, al: Punto, padre: THREE.Quaternion): THREE.Quaternion => {
      this.v(a, p0, K[al]).sub(this.v(b, p0, K[da])).normalize().applyQuaternion(padre);
      this.v(c, p, K[al]).sub(this.v(d, p, K[da])).normalize();
      const g = new THREE.Quaternion().setFromUnitVectors(a, c).multiply(padre);
      metti(n, g);
      return g;
    };
    const col = segmento('neck_01', 'neck_01', 'head', this.dPetto);
    segmento('head', 'head', 'cima', col);
    for (const l of ['l', 'r'] as const) {
      metti(`clavicle_${l}`, this.dPetto);
      const u = segmento(`upperarm_${l}`, `upperarm_${l}`, `lowerarm_${l}`, this.dPetto), f = segmento(`lowerarm_${l}`, `lowerarm_${l}`, `hand_${l}`, u);
      metti(`hand_${l}`, f);
      const t = segmento(`thigh_${l}`, `thigh_${l}`, `calf_${l}`, this.dPelvi), s = segmento(`calf_${l}`, `calf_${l}`, `foot_${l}`, t);
      segmento(`foot_${l}`, `foot_${l}`, `ball_${l}`, s);
    }
    void this.radice;
  }
}

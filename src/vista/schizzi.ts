/** Cuori, stelline, sbuffi, note: gli effetti del gioco sono disegnini che nascono, volano e spariscono. */
import * as THREE from 'three/webgpu';
import * as TSL from 'three/tsl';
import { Penna, type P } from './penna';
const { Fn, attribute, texture, uv, vec2, vec4, varying, floor, mod } = TSL as any;

export const DISEGNI = ['cuore', 'stella', 'bolla', 'sbuffo', 'goccia', 'nota', 'botto', 'fiore', 'saetta', 'foglia', 'moneta', 'zampa', 'bacio', 'stellina', 'riga', 'fiamma'] as const;
export type Disegno = (typeof DISEGNI)[number];
const LATO = 128, MAX = 220;
/** disegna uno schizzo su un foglio da 128 punti */
export function schizzo(d: Disegno, p: Penna): void {
  const N = '#17151a', stella = (n: number, r: number, q: number): P[] => Array.from({ length: n * 2 }, (_, i) => { const a = (i / n) * Math.PI - Math.PI / 2, k = i % 2 ? q : r; return [64 + Math.cos(a) * k, 64 + Math.sin(a) * k]; });
  const cuore: P[] = [[64, 108], [22, 66], [26, 32], [50, 26], [64, 46], [78, 26], [102, 32], [106, 66]];
  const come: Record<Disegno, (p: Penna) => void> = {
    cuore: (p) => p.forma(cuore, '#f0415f', { morbido: true, piatto: true, w: 7 }),
    stella: (p) => p.forma(stella(5, 52, 23), '#ffd23f', { piatto: true, w: 7 }),
    bolla: (p) => { p.pieno(p.giro(64, 64, 42), '#d9f0fb', { alfa: 0.7 }); p.tondo(64, 64, 42, 42, { w: 6, c: '#4a90c2' }).arco(64, 64, 26, 26, 3.4, 4.6, { w: 7, c: '#ffffff' }); },
    sbuffo: (p) => p.forma([[20, 84], [16, 60], [38, 46], [54, 28], [80, 34], [104, 50], [112, 76], [92, 96], [50, 98]], '#ffffff', { morbido: true, piatto: true, w: 6 }),
    goccia: (p) => p.forma([[64, 16], [90, 66], [84, 100], [64, 110], [44, 100], [38, 66]], '#6cc3ee', { morbido: true, piatto: true, w: 6 }),
    nota: (p) => { p.linea([[52, 92], [52, 24], [98, 14], [98, 80]], { w: 9 }); p.pieno(p.giro(40, 94, 16, 12), N); p.pieno(p.giro(86, 84, 16, 12), N); },
    botto: (p) => p.forma(stella(9, 58, 30), '#ffffff', { piatto: true, w: 7 }),
    fiore: (p) => { for (let i = 0; i < 6; i++) { const a = (i / 6) * 6.28; p.forma(p.giro(64 + Math.cos(a) * 30, 64 + Math.sin(a) * 30, 19).slice(0, -1), '#ff9ac1', { piatto: true, w: 5 }); } p.forma(p.giro(64, 64, 16).slice(0, -1), '#ffd23f', { piatto: true, w: 5 }); },
    saetta: (p) => p.forma([[72, 10], [30, 70], [58, 70], [46, 118], [98, 50], [68, 50]], '#ffe14d', { piatto: true, w: 7 }),
    foglia: (p) => { p.forma([[24, 104], [30, 50], [72, 20], [106, 22], [104, 58], [74, 96]], '#7cc07a', { morbido: true, piatto: true, w: 6 }); p.linea([[24, 104], [92, 36]], { w: 5 }); },
    moneta: (p) => { p.forma(p.giro(64, 64, 44).slice(0, -1), '#ffcf3d', { piatto: true, w: 7 }); p.scritta('K', 64, 84, 54, { centro: true }); },
    zampa: (p) => { p.pieno([[64, 58], [94, 82], [84, 108], [64, 102], [44, 108], [34, 82]], N, { morbido: true }); for (const [x, y] of [[30, 54], [50, 30], [78, 30], [98, 54]]) p.pieno(p.giro(x, y, 12, 15), N); },
    bacio: (p) => { p.forma([[14, 62], [42, 34], [64, 46], [86, 34], [114, 62], [88, 90], [64, 96], [40, 90]], '#e2334a', { morbido: true, piatto: true, w: 6 }); p.morbida([[14, 62], [44, 66], [64, 60], [84, 66], [114, 62]], { w: 6 }); },
    stellina: (p) => { p.forma([[56, 8], [68, 42], [104, 52], [68, 64], [56, 100], [44, 64], [8, 52], [44, 42]], '#ffe14d', { piatto: true, w: 6 }); p.forma([[100, 76], [106, 92], [122, 98], [106, 104], [100, 120], [94, 104], [78, 98], [94, 92]], '#ffffff', { piatto: true, w: 5 }); },
    riga: (p) => p.linea([[64, 6], [66, 122]], { w: 12 }),
    fiamma: (p) => { p.forma([[64, 10], [92, 52], [100, 88], [64, 116], [28, 88], [38, 56], [54, 66]], '#ff7a2f', { morbido: true, piatto: true, w: 6 }); p.pieno([[64, 62], [80, 90], [64, 108], [48, 90]], '#ffd23f', { morbido: true }); },
  };
  come[d](p);
}
function atlante(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = LATO * 4; c.height = LATO * 4;
  const t = c.getContext('2d')!;
  DISEGNI.forEach((d, i) => { t.save(); t.translate((i % 4) * LATO, Math.floor(i / 4) * LATO); t.beginPath(); t.rect(1, 1, LATO - 2, LATO - 2); t.clip(); schizzo(d, new Penna(t, i + 3, 7, '#17151a', 1.6)); t.restore(); });
  const x = new THREE.CanvasTexture(c); x.colorSpace = THREE.SRGBColorSpace; x.flipY = false; return x;
}
interface Schizzo { d: number; p: THREE.Vector3; v: THREE.Vector3; r: number; w: number; s: number; cresce: number; t: number; vita: number; peso: number }
export interface Modo { v?: THREE.Vector3; sparso?: number; lato?: number; vita?: number; peso?: number; gira?: number; cresce?: number }
export class Schizzi {
  readonly mesh: THREE.InstancedMesh;
  private vv: Schizzo[] = [];
  private dati = new THREE.InstancedBufferAttribute(new Float32Array(MAX * 2), 2);
  private m = new THREE.Matrix4();
  private q = new THREE.Quaternion();
  private z = new THREE.Vector3(0, 0, 1);
  private s = new THREE.Vector3();
  constructor() {
    const g = new THREE.PlaneGeometry(1, 1), mat = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, fog: false, side: THREE.DoubleSide }), foglio = atlante();
    this.dati.setUsage(THREE.DynamicDrawUsage);
    g.setAttribute('dati', this.dati);
    const d = varying(attribute('dati', 'vec2')) as any;
    mat.fragmentNode = Fn(() => { const i = d.x.add(0.5), c = texture(foglio, vec2(mod(floor(i), 4).add(uv().x), floor(i.div(4)).add(uv().y.oneMinus())).div(4)); return vec4(c.rgb, c.a.mul(d.y)); })();
    this.mesh = new THREE.InstancedMesh(g, mat, MAX);
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 6;
    this.mesh.count = 0;
  }
  /** `n` disegnini da un punto */
  fai(d: Disegno, n: number, x: number, y: number, z: number, o: Modo = {}): void {
    const k = o.sparso ?? 1, i = DISEGNI.indexOf(d), c = (): number => (Math.random() - 0.5) * 2;
    for (let j = 0; j < n && this.vv.length < MAX; j++) this.vv.push({ d: i, p: new THREE.Vector3(x + c() * 0.1 * k, y + c() * 0.1 * k, z + c() * 0.1 * k), v: new THREE.Vector3((o.v?.x ?? 0) + c() * k, (o.v?.y ?? 0.6) + c() * k * 0.8, (o.v?.z ?? 0) + c() * k), r: c() * 0.5, w: c() * (o.gira ?? 2), s: (o.lato ?? 0.22) * (0.75 + Math.random() * 0.5), cresce: o.cresce ?? 0, t: 0, vita: (o.vita ?? 0.8) * (0.8 + Math.random() * 0.4), peso: o.peso ?? 0 });
  }
  trasla(d: number): void { for (const x of this.vv) x.p.z += d; }
  via(): void { this.vv.length = 0; }
  passo(dt: number, camera: THREE.Camera): void {
    this.vv = this.vv.filter((x) => (x.t += dt) < x.vita);
    this.vv.forEach((x, i) => {
      x.v.y -= x.peso * dt;
      x.p.addScaledVector(x.v, dt);
      x.v.multiplyScalar(Math.exp(-dt * 1.4));
      x.r += x.w * dt;
      const u = x.t / x.vita, k = Math.min(1, u * 9) * x.s * (1 + x.cresce * u), scatto = Math.floor(x.t * 10) * 0.12; // si muove a scatti, come la mano che lo ridisegna
      this.q.copy(camera.quaternion).multiply(new THREE.Quaternion().setFromAxisAngle(this.z, x.r + Math.sin(scatto * 17) * 0.08));
      this.mesh.setMatrixAt(i, this.m.compose(x.p, this.q, this.s.setScalar(k)));
      this.dati.setXY(i, x.d, Math.min(1, (1 - u) * 3.5));
    });
    this.mesh.count = this.vv.length;
    this.mesh.visible = this.vv.length > 0;
    this.mesh.instanceMatrix.needsUpdate = true;
    this.dati.needsUpdate = true;
  }
}

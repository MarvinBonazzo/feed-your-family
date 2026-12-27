/** Quello che sta per terra: l'ombra di contatto sotto a ogni cosa vera, la freccia arancione dove si salta, quella blu dove ci si abbassa, il bersaglio di chi lancia. Una passata per tipo. */
import * as THREE from 'three/webgpu';
import * as TSL from 'three/tsl';
// i tipi di TSL non seguono le espressioni lunghe: qui si lavora senza
const { Fn, attribute, cameraPosition, length, positionWorld, smoothstep, texture, uv, vec2, vec4, abs, max, varying } = TSL as any;
import { Penna } from '../penna';
import { ACCENTO, ACCENTO_GIU } from './oggetti';

const MAX = 64;
class Fila {
  readonly mesh: THREE.InstancedMesh;
  private n = 0;
  private dati = new THREE.InstancedBufferAttribute(new Float32Array(MAX * 4), 4);
  private m = new THREE.Matrix4();
  constructor(mat: THREE.MeshBasicNodeMaterial, y: number, ordine: number) {
    const g = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
    this.dati.setUsage(THREE.DynamicDrawUsage);
    g.setAttribute('dati', this.dati);
    this.mesh = new THREE.InstancedMesh(g, mat, MAX);
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.mesh.frustumCulled = false;
    this.mesh.position.y = y;
    this.mesh.renderOrder = ordine;
  }
  via(): void { this.n = 0; }
  metti(x: number, z: number, w: number, d: number, a = 0, b = 0, c = 0): void { if (this.n >= MAX) return; this.m.makeScale(w, 1, d).setPosition(x, 0, z); this.mesh.setMatrixAt(this.n, this.m); this.dati.setXYZW(this.n++, a, b, c, 0); }
  fine(): void { this.mesh.count = this.n; this.mesh.visible = this.n > 0; this.mesh.instanceMatrix.needsUpdate = true; this.dati.needsUpdate = true; }
}
function foglietto(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 2048; c.height = 512;
  const t = c.getContext('2d')!, p = new Penna(t, 3, 30, ACCENTO, 7);
  // due frecce verso l'alto: "salta qui"
  for (const y of [120, 290]) p.linea([[70, y + 130], [256, y], [442, y + 130]], { w: 58, c: '#ffffff', trema: 5 });
  for (const y of [120, 290]) p.linea([[70, y + 130], [256, y], [442, y + 130]], { w: 36, c: ACCENTO, trema: 7, doppio: true });
  // bersaglio: tondo e croce, rosso
  const q = new Penna(t, 9, 22, '#d8202f', 7);
  q.tondo(768, 256, 200, 200, { w: 40, c: '#ffffff' }).tondo(768, 256, 200, 200, { w: 24, c: '#d8202f', doppio: true });
  q.linea([[660, 150], [876, 362]], { w: 30, c: '#d8202f' }).linea([[880, 156], [656, 366]], { w: 30, c: '#d8202f' });
  // una sbarra e due frecce verso chi corre: "passaci sotto"
  const g2 = new Penna(t, 4, 30, ACCENTO_GIU, 7);
  for (const [c, w] of [['#ffffff', 56], [ACCENTO_GIU, 34]] as const) {
    g2.linea([[1610, 70], [1974, 64]], { w: w + 6, c, trema: 5 });
    for (const y of [170, 320]) g2.linea([[1622, y], [1792, y + 118], [1962, y]], { w, c, trema: 6, doppio: c !== '#ffffff' });
  }
  // l'ombra degli omini: uno scarabocchio, come tutto il resto di loro
  const o = new Penna(t, 5, 16, '#3a3644', 6), g: [number, number][] = [];
  for (let i = 0; i < 30; i++) { const u = i / 29, x = 1064 + u * 432, h = 205 * Math.sqrt(1 - (u * 2 - 1) ** 2); g.push([x, 256 + (i % 2 ? h : -h)]); }
  o.linea(g, { w: 15 });
  const x = new THREE.CanvasTexture(c); x.colorSpace = THREE.SRGBColorSpace; x.anisotropy = 8; return x;
}
export class Segni {
  readonly gruppo = new THREE.Group();
  readonly ombre: Fila;
  readonly segni: Fila;
  constructor(lontano: number) {
    const sf = (): any => smoothstep(lontano * 0.95, lontano * 0.5, length((positionWorld as any).xz.sub((cameraPosition as any).xz)) as any);
    const a = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, fog: false }), d = varying(attribute('dati', 'vec4') as any) as any;
    a.fragmentNode = Fn(() => {
      // dati.x = quanto è scura, dati.y = quanto è sfumata (0..1), dati.z = 1 se tonda
      const p = abs(uv().sub(0.5)).mul(2) as any, tondo = length(p), q = max(p.x, p.y).mul(0.55).add(tondo.mul(0.45)), r = tondo.mul(d.z).add(q.mul(d.z.oneMinus()));
      return vec4(0.035, 0.03, 0.05, smoothstep(1, d.y.oneMinus(), r).mul(d.x).mul(sf()));
    })();
    this.ombre = new Fila(a, 0.014, -7);
    const b = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, fog: false }), foglio = foglietto(), e = varying(attribute('dati', 'vec4') as any) as any;
    b.fragmentNode = Fn(() => { const c = texture(foglio, vec2(uv().x.add(e.x).div(4), uv().y)); return vec4(c.rgb, c.a.mul(e.y).mul(sf())); })();
    this.segni = new Fila(b, 0.02, -6.5);
    this.gruppo.add(this.ombre.mesh, this.segni.mesh);
  }
  via(): void { this.ombre.via(); this.segni.via(); }
  fine(): void { this.ombre.fine(); this.segni.fine(); }
  ombra(x: number, z: number, w: number, d: number, forza = 0.62, tonda = false): void { this.ombre.metti(x, z, w + 0.55, d + 0.55, forza, tonda ? 0.95 : 0.55, tonda ? 1 : 0); }
  freccia(x: number, z: number, forza: number): void { this.segni.metti(x, z, 1.15, 1.35, 0, forza); }
  frecciaGiu(x: number, z: number, forza: number): void { this.segni.metti(x, z, 1.15, 1.35, 3, forza); }
  /** sotto a un omino a `y` metri da terra */
  scarabocchio(x: number, z: number, y: number): void { const k = Math.max(0.35, 1 - y * 0.35); this.segni.metti(x, z, 0.82 * k, 0.4 * k, 2, 0.6 * k); }
  bersaglio(x: number, z: number, lato: number, forza: number): void { this.segni.metti(x, z, lato, lato, 1, forza); }
}

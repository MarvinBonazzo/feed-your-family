/** Quello che sta per terra: l'ombra di contatto sotto a ogni cosa vera, la freccia arancione dove si salta, quella blu dove ci si abbassa, il bersaglio di chi lancia. Una passata per tipo. */
import * as THREE from 'three/webgpu';
import * as TSL from 'three/tsl';
// i tipi di TSL non seguono le espressioni lunghe: qui si lavora senza
const { Fn, uniform, attribute, cameraPosition, length, positionWorld, smoothstep, texture, uv, vec2, vec4, abs, max, varying } = TSL as any;
import { Penna } from '../penna';
import { ACCENTO, ACCENTO_GIU } from './oggetti';

const MAX = 64, ROSSO = '#d8202f';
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
/** il foglietto: quattro riquadri per riga, due righe. Arancione = salta, blu = abbassati, rosso = di qui no, giallo = dagliele */
const COL = 4, RIGHE = 2;
function foglietto(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512 * COL; c.height = 512 * RIGHE;
  const t = c.getContext('2d')!, BI = '#ffffff';
  const su = (x: number, y: number, k: number, colore: string, seme: number, verso = 1): void => {
    const p = new Penna(t, seme, 30, colore, 6);
    for (const [w, c2] of [[98 * k, BI], [68 * k, colore]] as const) for (const d of [-95, 75]) p.linea([[x - 178 * k, y + (d + 62 * verso) * k], [x, y + (d - 62 * verso) * k], [x + 178 * k, y + (d + 62 * verso) * k]], { w, c: c2, trema: 5, doppio: c2 !== BI });
  };
  // 0,0: due frecce verso l'alto, "salta qui"
  su(256, 256, 1.12, ACCENTO, 3);
  // 1,0: una croce a pennellate, "di qui non si passa"
  const q = new Penna(t, 9, 22, ROSSO, 7);
  for (const [w, c2] of [[104, BI], [70, ROSSO]] as const) q.linea([[612, 108], [924, 404]], { w, c: c2, doppio: c2 !== BI }).linea([[920, 100], [616, 412]], { w, c: c2, doppio: c2 !== BI });
  // 3,0: due frecce verso chi corre, "passaci sotto"
  su(1792, 256, 1.12, ACCENTO_GIU, 4, -1);
  // 2,0: l'ombra degli omini, uno scarabocchio come tutto il resto di loro
  const o = new Penna(t, 5, 16, '#3a3644', 6), g: [number, number][] = [];
  for (let i = 0; i < 30; i++) { const u = i / 29, x = 1064 + u * 432, h = 205 * Math.sqrt(1 - (u * 2 - 1) ** 2); g.push([x, 256 + (i % 2 ? h : -h)]); }
  o.linea(g, { w: 15 });
  // 0,1 e 1,1: il bersaglio di chi lancia, con dentro cosa fare: saltare o abbassarsi
  for (const [x, col, verso] of [[256, ACCENTO, 1], [768, ACCENTO_GIU, -1]] as const) {
    const b = new Penna(t, 12, 22, col, 6);
    b.pieno(b.giro(x, 768, 206, 206), BI, { alfa: 0.92 }); b.tondo(x, 768, 182, 182, { w: 30, c: ROSSO, doppio: true });
    // un mirino: qui sta per cadere qualcosa. Dentro, come cavarsela
    for (const [w, c2] of [[52, BI], [30, ROSSO]] as const) for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) b.linea([[x + dx * 150, 768 + dy * 150], [x + dx * 236, 768 + dy * 236]], { w, c: c2 });
    su(x, 768, 0.56, col, 13, verso);
  }
  // 2,1: lo scoppio dei fumetti, "a questo una spinta"
  const y = new Penna(t, 21, 16, '#17151a', 5), v: [number, number][] = [];
  for (let i = 0; i < 22; i++) { const a = (i / 22) * Math.PI * 2, r = i % 2 ? 150 : 218 + (i % 4) * 9; v.push([1280 + Math.cos(a) * r, 768 + Math.sin(a) * r]); }
  y.pieno(v, '#ffd83a'); y.linea(v, { w: 20, chiuso: true });
  const x = new THREE.CanvasTexture(c); x.colorSpace = THREE.SRGBColorSpace; x.anisotropy = 8; return x;
}
/** la traiettoria di ciò che vola: una fila di puntini dalla mano al bersaglio */
class Traccia {
  readonly mesh: THREE.InstancedMesh;
  private n = 0;
  private m = new THREE.Matrix4();
  private c = [new THREE.Color(ACCENTO), new THREE.Color(ACCENTO_GIU)];
  constructor() {
    this.mesh = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshBasicNodeMaterial({ fog: false }), MAX);
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); this.mesh.frustumCulled = false; this.mesh.setColorAt(0, this.c[0]);
  }
  via(): void { this.n = 0; }
  punto(x: number, y: number, z: number, r: number, giu: boolean): void { if (this.n >= MAX) return; this.m.makeScale(r, r, r).setPosition(x, y, z); this.mesh.setMatrixAt(this.n, this.m); this.mesh.setColorAt(this.n++, this.c[giu ? 1 : 0]); }
  fine(): void { this.mesh.count = this.n; this.mesh.visible = this.n > 0; this.mesh.instanceMatrix.needsUpdate = true; this.mesh.instanceColor!.needsUpdate = true; }
}
/** il segno di chi sta davanti nella propria corsia, ripetuto in alto: a terra lo coprirebbe chi corre */
class Insegna {
  readonly mesh: THREE.Mesh;
  private dati = uniform(new THREE.Vector4(0, 0, 0, 0));
  constructor(foglio: THREE.Texture) {
    const m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, depthTest: false, fog: false }), d = this.dati as any;
    m.fragmentNode = Fn(() => { const c = texture(foglio, vec2(uv().x.add(d.x).div(COL), uv().y.add(d.z.oneMinus()).div(RIGHE))); return vec4(c.rgb, c.a.mul(d.y)); })();
    this.mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), m);
    this.mesh.frustumCulled = false; this.mesh.renderOrder = 4; this.mesh.visible = false;
  }
  via(): void { this.mesh.visible = false; }
  metti(x: number, y: number, z: number, lato: number, colonna: number, riga: number, forza: number, camera: THREE.Camera): void { this.mesh.visible = forza > 0.01; this.mesh.position.set(x, y, z); this.mesh.scale.setScalar(lato); this.mesh.quaternion.copy(camera.quaternion); this.dati.value.set(colonna, forza, riga, 0); }
}
export class Segni {
  readonly gruppo = new THREE.Group();
  readonly insegna: Insegna;
  readonly ombre: Fila;
  readonly segni: Fila;
  readonly traccia = new Traccia();
  constructor(lontano: number) {
    const sf = (): any => smoothstep(lontano * 0.95, lontano * 0.5, length((positionWorld as any).xz.sub((cameraPosition as any).xz)) as any);
    const a = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, fog: false }), d = varying(attribute('dati', 'vec4') as any) as any;
    a.fragmentNode = Fn(() => {
      // dati.x = quanto è scura, dati.y = quanto è sfumata (0..1), dati.z = 1 se tonda
      const p = abs(uv().sub(0.5)).mul(2) as any, tondo = length(p), q = max(p.x, p.y).mul(0.55).add(tondo.mul(0.45)), r = tondo.mul(d.z).add(q.mul(d.z.oneMinus()));
      const larga = smoothstep(1, d.y.oneMinus(), r), stretta = smoothstep(0.86, 0.66, r).mul(0.34); return vec4(0.035, 0.03, 0.05, larga.add(stretta).mul(d.x).min(0.86).mul(sf()));
    })();
    this.ombre = new Fila(a, 0.014, -7);
    const b = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, fog: false }), foglio = foglietto(), e = varying(attribute('dati', 'vec4') as any) as any;
    b.fragmentNode = Fn(() => { const c = texture(foglio, vec2(uv().x.add(e.x).div(COL), uv().y.add(e.z.oneMinus()).div(RIGHE))); const d = length((positionWorld as any).xz.sub((cameraPosition as any).xz)) as any; /* appena superati svaniscono: conta quello che arriva */ return vec4(c.rgb, c.a.mul(e.y).mul(sf()).mul(smoothstep(3.6, 5.3, d))); })();
    this.segni = new Fila(b, 0.02, -6.5);
    this.insegna = new Insegna(foglio);
    this.gruppo.add(this.ombre.mesh, this.segni.mesh, this.traccia.mesh, this.insegna.mesh);
  }
  via(): void { this.ombre.via(); this.segni.via(); this.traccia.via(); this.insegna.via(); }
  fine(): void { this.ombre.fine(); this.segni.fine(); this.traccia.fine(); }
  ombra(x: number, z: number, w: number, d: number, forza = 0.62, tonda = false): void { this.ombre.metti(x, z, w + 0.55, d + 0.55, forza, tonda ? 0.95 : 0.55, tonda ? 1 : 0); }
  // larghi quanto la corsia e allungati: visti di sbieco devono restare grossi
  freccia(x: number, z: number, forza: number): void { this.segni.metti(x, z, 1.3, 2, 0, forza); }
  frecciaGiu(x: number, z: number, forza: number): void { this.segni.metti(x, z, 1.3, 2, 3, forza); }
  croce(x: number, z: number, forza: number): void { this.segni.metti(x, z, 1.05, 1.5, 1, forza); }
  scoppio(x: number, z: number, forza: number): void { this.segni.metti(x, z, 1.15, 1.3, 2, forza, 1); }
  /** sotto a un omino a `y` metri da terra */
  scarabocchio(x: number, z: number, y: number): void { const k = Math.max(0.35, 1 - y * 0.35); this.segni.metti(x, z, 0.82 * k, 0.4 * k, 2, 0.6 * k); }
  bersaglio(x: number, z: number, lato: number, forza: number, giu: boolean): void { this.segni.metti(x, z, lato, lato * 1.25, giu ? 1 : 0, forza, 1); }
}

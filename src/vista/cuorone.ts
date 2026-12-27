/** Il gran finale: un cuore enorme che qualcuno disegna a pennarello dietro ai due, e che poi batte. */
import * as THREE from 'three/webgpu';
import * as TSL from 'three/tsl';
import { Penna, type P } from './penna';
const { Fn, atan, smoothstep, texture, uniform, uv, vec4 } = TSL as any;

const LATO = 1024;
function foglio(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = c.height = LATO;
  const t = c.getContext('2d')!, p = new Penna(t, 17, 26, '#e2334a', 6), forma = (k: number): P[] => Array.from({ length: 49 }, (_, i) => { const a = (i / 48) * Math.PI * 2; return [LATO / 2 + 16 * Math.sin(a) ** 3 * 27.5 * k, LATO / 2 - 10 - (13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)) * 27.5 * k]; });
  p.pieno(forma(1), '#ffd3da');
  // riempito di fretta: si vede la mano
  p.colora(forma(0.97), '#ff8fa3', { w: 34, fitto: 1.35, alfa: 0.75, angolo: -0.9, fuori: 6 });
  p.linea(forma(1.0), { w: 40, c: '#e2334a', chiuso: true });
  p.linea(forma(0.965), { w: 9, c: '#17151a', trema: 7 });
  p.linea(forma(1.035), { w: 9, c: '#17151a', trema: 7 });
  const x = new THREE.CanvasTexture(c); x.colorSpace = THREE.SRGBColorSpace; x.anisotropy = 4; return x;
}
let foglietto: THREE.CanvasTexture | null = null;
export class Cuorone {
  readonly mesh: THREE.Mesh;
  /** 0 = niente, 1 = tutto disegnato */
  private tratto = uniform(0);
  private alfa = uniform(1);
  constructor() {
    const m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, fog: false }), f = (foglietto ??= foglio());
    m.fragmentNode = Fn(() => {
      // la punta gira attorno al centro, partendo da sotto: due mani, una per lato
      const c = texture(f, uv()), d = uv().sub(0.5), a = atan(d.x.abs(), d.y.negate()).div(Math.PI);
      return vec4(c.rgb, c.a.mul(smoothstep(this.tratto as any, (this.tratto as any).sub(0.012), a)).mul(this.alfa));
    })();
    this.mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), m);
    this.mesh.renderOrder = -4;
    this.mesh.frustumCulled = false;
    this.mesh.visible = false;
  }
  /** `u` 0..1: quanto è disegnato; `t`: secondi, per il battito */
  aggiorna(x: number, y: number, z: number, lato: number, u: number, t: number, camera: THREE.Camera): void {
    this.mesh.visible = u > 0.001;
    if (!this.mesh.visible) return;
    this.tratto.value = u * 1.02;
    const b = Math.max(0, Math.sin(t * 5.6)) ** 6 + 0.6 * Math.max(0, Math.sin(t * 5.6 - 1.1)) ** 6;
    this.mesh.position.set(x, y, z);
    this.mesh.quaternion.copy(camera.quaternion);
    this.mesh.scale.setScalar(lato * (1 + 0.035 * b));
  }
  libera(): void { this.mesh.geometry.dispose(); (this.mesh.material as THREE.Material).dispose(); }
}

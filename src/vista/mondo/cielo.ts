/** Il giro d'orizzonte disegnato: gira, si inclina e si capovolge insieme al percorso, un attimo in ritardo. È quello che fa sentire le curve. */
import * as THREE from 'three/webgpu';
import * as TSL from 'three/tsl';
import { Penna, CARTA } from '../penna';
import { luci } from '../luci';
import { via } from '../via';
import type { Tema } from './tipi';
const { Fn, atan, attribute, clamp, float, floor, length, max, mix, normalize, positionLocal, sin, smoothstep, texture, uniform, vec2, vec3, vec4 } = TSL as any;

export class Cielo {
  readonly mesh: THREE.Mesh;
  readonly quadro = uniform(0);
  /** quanto è coperto: fumo, cenere, tempesta; e di che colore */
  readonly velo = uniform(0);
  readonly veloC = uniform(new THREE.Color('#3a3036'));
  private carta = uniform(new THREE.Color(CARTA));
  private tela = document.createElement('canvas');
  private tex: THREE.CanvasTexture;
  private q = new THREE.Quaternion();
  private pronto = false;
  constructor(largo: number) {
    this.tela.width = largo; this.tela.height = largo / 4;
    this.tela.getContext('2d');
    const t = (this.tex = new THREE.CanvasTexture(this.tela));
    t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; t.anisotropy = 4;
    const m = new THREE.MeshBasicNodeMaterial({ side: THREE.BackSide, depthWrite: false, depthTest: false, fog: false, toneMapped: false });
    m.colorNode = Fn(() => {
      const d = normalize(positionLocal).toVar(), Q = floor(this.quadro);
      // fascia di cinquanta gradi attorno all'orizzonte; sopra e sotto è carta
      // il disegno fa il giro due volte: così le montagne restano montagne lontane
      const u = atan(d.x, d.z.negate()).div(Math.PI).add(0.5), el = d.y.div(max(length(d.xz), float(0.001))), v = el.mul(0.8).add(0.35);
      const c = texture(this.tex, vec2(u.add(sin(Q.mul(2.1).add(v.mul(30))).mul(0.0004)), clamp(v, 0.004, 0.996))).level(0).rgb, k = smoothstep(0.995, 0.93, v).mul(smoothstep(0.0, 0.05, v));
      const base = mix(this.carta as any, c, k).toVar(), l = (luci.giorno as any).add(luci.lampo);
      base.mulAssign(l);
      return vec4(clamp(mix(base, this.veloC as any, (this.velo as any).mul(smoothstep(-0.5, 0.35, d.y).mul(0.5).add(0.5))), 0, 1), 1);
    })();
    this.mesh = new THREE.Mesh(new THREE.SphereGeometry(200, 48, 32), m);
    this.mesh.frustumCulled = false; this.mesh.renderOrder = -40;
  }
  tema(t: Tema): void {
    const c = this.tela.getContext('2d')!, k = this.tela.width / 4096;
    c.save(); c.setTransform(k, 0, 0, k, 0, 0);
    c.fillStyle = CARTA; c.fillRect(0, 0, 4096, 1024);
    t.cielo(new Penna(c, 23, 7, '#5a5563', 2), 4096, 1024);
    c.restore();
    this.tex.needsUpdate = true;
    this.carta.value.set(CARTA);
  }
  azzera(): void { this.pronto = false; }
  aggiorna(camera: THREE.Camera, quadro: number, dt: number): void {
    // resta un poco indietro: la curva si sente prima nella pancia che negli occhi
    if (!this.pronto) { this.q.copy(via.mondo); this.pronto = true; } else this.q.slerp(via.mondo, 1 - Math.exp(-dt * 7));
    this.mesh.quaternion.copy(this.q);
    this.mesh.position.copy(camera.position);
    this.quadro.value = quadro;
  }
  libera(): void { this.tex.dispose(); this.mesh.geometry.dispose(); (this.mesh.material as THREE.Material).dispose(); }
}
export { attribute, vec3, mix };

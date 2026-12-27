/** Il giro d'orizzonte disegnato: gira, si inclina e si capovolge insieme al percorso, un attimo in ritardo. È quello che fa sentire le curve. */
import * as THREE from 'three/webgpu';
import * as TSL from 'three/tsl';
import { Penna, CARTA } from '../penna';
import { luci } from '../luci';
import { via } from '../via';
import { tramaA } from '../disastri/trama';
import type { Tema } from './tipi';
const { Fn, atan, attribute, clamp, float, floor, length, max, mix, normalize, positionLocal, sin, smoothstep, step, texture, uniform, vec2, vec3, vec4 } = TSL as any;

const misto = (a: string, b: string, u: number): string => '#' + new THREE.Color(a).lerp(new THREE.Color(b), u).getHexString();

export class Cielo {
  readonly mesh: THREE.Mesh;
  readonly quadro = uniform(0);
  /** quanto è coperto: fumo, cenere, tempesta; e di che colore */
  readonly velo = uniform(0);
  readonly veloC = uniform(new THREE.Color('#3a3036'));
  private carta = uniform(new THREE.Color(CARTA));
  /** due giri d'orizzonte: quello di adesso e quello che verrà, ripassato sopra a colpi di pennarello */
  private fogli: { tela: HTMLCanvasElement; tex: THREE.CanvasTexture }[];
  private ora = 0;
  /** quanto si vede del secondo foglio, 0..1 */
  private secondo = uniform(0);
  private q = new THREE.Quaternion();
  private pronto = false;
  constructor(largo: number) {
    this.fogli = [0, 1].map(() => {
      const tela = document.createElement('canvas');
      tela.width = largo; tela.height = largo / 4; tela.getContext('2d');
      const tex = new THREE.CanvasTexture(tela);
      tex.colorSpace = THREE.SRGBColorSpace; tex.wrapS = THREE.RepeatWrapping; tex.anisotropy = 4;
      return { tela, tex };
    });
    const m = new THREE.MeshBasicNodeMaterial({ name: 'cielo', side: THREE.BackSide, depthWrite: false, depthTest: false, fog: false, toneMapped: false });
    m.colorNode = Fn(() => {
      const d = normalize(positionLocal).toVar(), Q = floor(this.quadro);
      // fascia di cinquanta gradi attorno all'orizzonte; sopra e sotto è carta
      // il disegno fa il giro due volte: così le montagne restano montagne lontane
      const u = atan(d.x, d.z.negate()).div(Math.PI).add(0.5), el = d.y.div(max(length(d.xz), float(0.001))), v = el.mul(0.8).add(0.35);
      const dove = vec2(u.add(sin(Q.mul(2.1).add(v.mul(30))).mul(0.0004)), clamp(v, 0.004, 0.996)), [A, B] = this.fogli, S = this.secondo as any;
      const mano = tramaA(vec2(u.mul(5).add(v.mul(1.3)), v.mul(1.1).sub(u.mul(2))), 0).r.mul(0.55).add(tramaA(vec2(u.mul(26).add(v.mul(9)), v.mul(1.4).sub(u.mul(1.5))), 1).r.mul(0.45));
      const g = smoothstep(0, 0.07, S.mul(1.14).sub(clamp(mano.sub(0.2).div(0.6), 0, 1))).mul(step(0.001, S)).max(step(0.999, S));
      const c = mix(texture(A.tex, dove).level(0).rgb, texture(B.tex, dove).level(0).rgb, g), k = smoothstep(0.995, 0.93, v).mul(smoothstep(0.0, 0.05, v));
      const base = mix(this.carta as any, c, k).toVar(), l = (luci.giorno as any).add(luci.lampo);
      base.mulAssign(l);
      return vec4(clamp(mix(base, this.veloC as any, (this.velo as any).mul(smoothstep(-0.5, 0.35, d.y).mul(0.5).add(0.5))), 0, 1), 1);
    })();
    this.mesh = new THREE.Mesh(new THREE.SphereGeometry(200, 48, 32), m);
    this.mesh.frustumCulled = false; this.mesh.renderOrder = -40;
  }
  private disegna(i: number, t: Tema): void {
    const F = this.fogli[i], c = F.tela.getContext('2d')!, k = F.tela.width / 4096;
    c.save(); c.setTransform(k, 0, 0, k, 0, 0);
    // il cielo è un velo d'acquerello che si scurisce verso l'orizzonte: così le sponde bianche si staccano, e dove coprono le montagne si capisce il perché
    const v = c.createLinearGradient(0, 60, 0, 1000); v.addColorStop(0, CARTA); v.addColorStop(0.36, misto(CARTA, t.aria, 0.55)); v.addColorStop(0.65, t.aria); v.addColorStop(1, CARTA);
    c.fillStyle = v; c.fillRect(0, 0, 4096, 1024);
    t.cielo(new Penna(c, 23, 7, '#5a5563', 2), 4096, 1024);
    // la pianura lontana sale fin sopra ai piedi delle montagne: niente riga dritta, niente figure appese
    if (t.suolo === 'terra' || t.suolo === 'acqua') {
      const su = t.suolo === 'acqua' ? 742 : 664, q = new Penna(c, 41, 6, '#5a5563', 2), onda = (x: number, k: number): number => su + k * 30 + Math.sin(x * 0.0123 + k * 2) * 9 + Math.sin(x * 0.0307 + k) * 6 + Math.sin(x * 0.00153 * 4) * 7;
      const g = c.createLinearGradient(0, su, 0, 1010); g.addColorStop(0, t.piana); g.addColorStop(1, CARTA); c.fillStyle = g;
      c.beginPath(); c.moveTo(0, 1024); for (let x = 0; x <= 4096; x += 16) c.lineTo(x, onda(x, 0)); c.lineTo(4096, 1024); c.closePath(); c.fill();
      for (let i = 0; i < 150; i++) { const x = q.caso.fra(20, 3990), k = q.caso.fra(0.25, 5), y = onda(x, k), l = q.caso.fra(30, 90) * (0.6 + k * 0.16); q.morbida([[x, y], [x + l * 0.5, y + q.caso.fra(-4, 4)], [x + l, y + q.caso.fra(-3, 3)]], { w: 3.5 + k * 0.7, c: misto(t.piana, '#3f4a48', 0.24), alfa: 0.7 }); }
    }
    c.restore();
    F.tex.needsUpdate = true;
  }
  /** cambia di colpo */
  tema(t: Tema): void { this.disegna(this.ora, t); this.secondo.value = this.ora; }
  /** prepara il cielo che verrà, senza mostrarlo */
  poi(t: Tema): void { this.disegna(1 - this.ora, t); }
  /** quanto si è passati nel cielo che verrà, 0..1 */
  passa(u: number): void { this.secondo.value = this.ora ? 1 - u : u; }
  passato(): void { this.ora = 1 - this.ora; this.secondo.value = this.ora; }
  azzera(): void { this.pronto = false; }
  aggiorna(camera: THREE.Camera, quadro: number, dt: number): void {
    // resta un poco indietro: la curva si sente prima nella pancia che negli occhi
    if (!this.pronto) { this.q.copy(via.mondo); this.pronto = true; } else this.q.slerp(via.mondo, 1 - Math.exp(-dt * 7));
    this.mesh.quaternion.copy(this.q);
    this.mesh.position.copy(camera.position);
    this.quadro.value = quadro;
  }
  libera(): void { for (const f of this.fogli) f.tex.dispose(); this.mesh.geometry.dispose(); (this.mesh.material as THREE.Material).dispose(); }
}
export { attribute, vec3, mix };

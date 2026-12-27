/** Chi tiene la telecamera corre anche lui: segue con peso, si inclina nelle curve, allarga il campo quando si accelera, prende i colpi. */
import type { PerspectiveCamera } from 'three/webgpu';
import * as THREE from 'three/webgpu';

const sat = (u: number): number => (u < 0 ? 0 : u > 1 ? 1 : u);
const verso = (a: number, b: number, k: number, dt: number): number => a + (b - a) * (1 - Math.exp(-k * dt));
export class Telecamera {
  /** 0 = niente scosse (impostazione), 1 = tutte */
  scosse = 1;
  x = 0;
  private y = 0;
  private inclina = 0;
  private campo = 0;
  private urto = 0;
  private spinta = 0;
  private tempo = 0;
  private xPrima = 0;
  /** per le scene: si stacca dalla corsa e va dove le si dice */
  readonly occhio = new THREE.Vector3();
  readonly mira = new THREE.Vector3();
  constructor(readonly camera: PerspectiveCamera) {}
  colpo(forza: number): void { this.urto = Math.max(this.urto, forza); }
  /** strattone in avanti: calci, rimbalzi */
  strattone(f: number): void { this.spinta = Math.max(this.spinta, f); }
  azzera(x = 0): void { this.x = this.xPrima = x; this.y = this.inclina = this.urto = this.spinta = this.campo = 0; }

  /** campo visivo verticale: in piedi si allarga, perché le corsie devono starci tutte */
  private base(): { fov: number; alta: number; dietro: number; giu: number; avanti: number } {
    const a = this.camera.aspect, u = sat((1.35 - a) / 0.9); // 0 = schermo largo, 1 = telefono dritto
    // alta abbastanza da vedere, sopra la testa di chi corre, che cosa arriva nella sua corsia
    return { fov: 57 + 13 * u, alta: 3.6 + 0.75 * u, dietro: 5.15 + 0.95 * u, giu: 0.95 + 0.25 * u, avanti: 8.2 + 1.5 * u };
  }
  segui(x: number, y: number, z: number, v: number, fase: number, terra: boolean, dt: number): void {
    this.tempo += dt;
    const b = this.base(), vx = dt > 0 ? (x - this.xPrima) / dt : 0, largo = 0.66, c = this.camera;
    this.xPrima = x;
    this.x = verso(this.x, x * largo, 9, dt);
    this.y = verso(this.y, y * 0.5, y > this.y ? 7 : 11, dt);
    this.inclina = verso(this.inclina, Math.max(-1, Math.min(1, vx / 12)) * 0.062 * this.scosse, 8, dt);
    this.campo = verso(this.campo, sat((v - 5.5) / 12) * 18, 2.5, dt);
    this.urto = Math.max(0, this.urto - dt * 2.8);
    this.spinta = Math.max(0, this.spinta - dt * 3.2);
    const t = this.tempo, u2 = this.urto * this.urto * this.scosse, passo = terra ? -Math.abs(Math.sin((fase + 0.4) * Math.PI * 2)) * 0.075 * this.scosse * sat(v / 9) : 0, onda = terra ? Math.sin((fase + 0.15) * Math.PI * 2) * this.scosse * sat(v / 9) : 0, trema = (n: number): number => Math.sin(t * (51 + n * 17) + n) * u2;
    const vento = Math.sin(t * 13.7) * 0.004 * sat((v - 13) / 8) * this.scosse;
    this.occhio.set(this.x + onda * 0.035 + trema(1) * 0.16, b.alta + this.y + passo + trema(2) * 0.13, z + b.dietro - this.spinta * 0.5);
    this.mira.set(this.x * 0.96 + x * 0.04 + vento, b.giu + this.y * 0.82, z - b.avanti);
    c.fov = b.fov + this.campo + this.spinta * 5 * this.scosse;
    this.guarda(-this.inclina + onda * 0.0045 + trema(3) * 0.03);
  }
  /** inquadratura decisa da chi racconta */
  ferma(ox: number, oy: number, oz: number, mx: number, my: number, mz: number, fov: number, gira = 0): void { this.occhio.set(ox, oy, oz); this.mira.set(mx, my, mz); this.camera.fov = fov; this.guarda(gira); }
  private guarda(gira: number): void {
    const c = this.camera;
    c.position.copy(this.occhio);
    c.up.set(Math.sin(gira), Math.cos(gira), 0);
    c.lookAt(this.mira);
    c.updateProjectionMatrix();
    c.updateMatrixWorld();
  }
}

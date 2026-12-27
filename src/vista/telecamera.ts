/** Chi tiene l'obiettivo vola anche lui: anticipa le curve, resta indietro negli avvitamenti, allarga il campo quando si accelera, prende i colpi. */
import * as THREE from 'three/webgpu';
import { occhio, type Occhio } from '../gioco/occhio';
import type { Tracciato } from '../gioco/tracciato';

const verso = (a: number, b: number, k: number, dt: number): number => a + (b - a) * (1 - Math.exp(-k * dt));
export class Telecamera {
  /** 0 = niente scosse (impostazione), 1 = tutte */
  scosse = 1;
  private o: Occhio = { x: 0, y: 0, z: 0, gx: 0, gy: 0, gz: 0, rollio: 0, campo: 60 };
  private x = 0;
  private inclina = 0;
  private urto = 0;
  private trema = 0;
  private spinta = 0;
  private tempo = 0;
  private corsa = 0;
  private rPrima = 0;
  private gira = 0;
  private riparo = 0;
  /** un muro di fianco a chi vola: dove comincia e da che parte sta */
  muro: { x: number; verso: number } | null = null;
  readonly occhio = new THREE.Vector3();
  readonly mira = new THREE.Vector3();
  constructor(readonly camera: THREE.PerspectiveCamera) {}
  colpo(f: number): void { this.urto = Math.max(this.urto, f); }
  /** strattone in avanti: schivate perfette, poteri */
  strattone(f: number): void { this.spinta = Math.max(this.spinta, f); }
  /** terremoto, boati: scossa che dura finché qualcuno la chiede */
  scuoti(f: number): void { this.trema = Math.max(this.trema, f); }
  azzera(x = 0): void { this.x = x; this.inclina = this.urto = this.trema = this.spinta = this.corsa = this.gira = this.riparo = 0; this.muro = null; this.rPrima = NaN; }
  segui(tr: Tracciato, s: number, x: number, vx: number, v: number, dt: number, calmo: boolean): void {
    this.tempo += dt;
    this.x = verso(this.x, x, 9, dt);
    this.corsa = verso(this.corsa, Math.min(1, Math.max(0, (v - 13) / 14)), 2.2, dt);
    this.urto = Math.max(0, this.urto - dt * 2.6);
    this.spinta = Math.max(0, this.spinta - dt * 2.8);
    const o = occhio(tr, s, this.x, this.camera.aspect, this.corsa, this.o, calmo), t = this.tempo, k = this.scosse, f = this.urto * this.urto * k, g = this.trema * k * 0.055, q = (n: number): number => Math.sin(t * (47 + n * 13) + n) * (f * 0.2 + g) + Math.sin(t * (21 + n * 7) + n * 2) * g;
    // mai dentro al muro: ci si stringe dalla parte di chi vola
    const M = this.muro, dentro = M ? (M.verso > 0 ? Math.min(0, M.x - 2.1 - o.x) : Math.max(0, M.x + 2.1 - o.x)) : 0;
    this.riparo = verso(this.riparo, dentro, M ? 5 : 2.5, dt); o.x += this.riparo; o.gx += this.riparo * 0.6;
    // il rollio della strada arriva all'obiettivo in ritardo: per un attimo il mondo è storto
    const r = tr.angoli(s)[2] + tr.angoli(s)[4], dr = Number.isNaN(this.rPrima) || dt <= 0 ? 0 : (r - this.rPrima) / dt;
    this.rPrima = r;
    this.gira = verso(this.gira, Math.max(-0.42, Math.min(0.42, -dr * 0.2)) * (calmo ? 0.3 : 1), 5, dt);
    this.inclina = verso(this.inclina, Math.max(-1, Math.min(1, vx / 14)) * 0.085 * (calmo ? 0.4 : 1), 8, dt);
    this.trema = Math.max(0, this.trema - dt * 3);
    this.occhio.set(o.x + q(1), o.y + q(2), o.z - this.spinta * 0.7);
    this.mira.set(o.gx, o.gy, o.gz);
    this.camera.fov = o.campo + this.spinta * 7 * k;
    this.guarda(-this.inclina + this.gira + q(3) * 0.12);
  }
  /** inquadratura decisa da chi racconta */
  ferma(ox: number, oy: number, oz: number, mx: number, my: number, mz: number, fov: number, gira = 0): void { this.occhio.set(ox, oy, oz); this.mira.set(mx, my, mz); this.camera.fov = fov; this.guarda(gira); }
  get velocita(): number { return this.corsa; }
  private guarda(g: number): void {
    const c = this.camera;
    c.position.copy(this.occhio); c.up.set(Math.sin(g), Math.cos(g), 0); c.lookAt(this.mira); c.updateProjectionMatrix(); c.updateMatrixWorld();
  }
}

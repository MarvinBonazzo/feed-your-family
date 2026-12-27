/** Cose che volano via: vassoi, telefoni, scatole, vestiti persi. Un tiro, un rimbalzo, e poi restano dove sono finite. */
import * as THREE from 'three/webgpu';

interface Volo { o: THREE.Object3D; v: THREE.Vector3; w: THREE.Vector3; r: number; t: number; dura: number; aria: number; fine?: () => void }
const q = new THREE.Quaternion(), a = new THREE.Vector3();
export class Volanti {
  readonly gruppo = new THREE.Group();
  private vv: Volo[] = [];
  /** `r`: raggio, per l'appoggio a terra; `aria`: 0 = sasso, 1 = foglio di carta */
  lancia(o: THREE.Object3D, v: THREE.Vector3, w: THREE.Vector3, r = 0.1, dura = 3, aria = 0, fine?: () => void): void { this.gruppo.add(o); this.vv.push({ o, v: v.clone(), w: w.clone(), r, t: 0, dura, aria, fine }); }
  trasla(d: number): void { for (const x of this.vv) x.o.position.z += d; }
  passo(dt: number, vento: number): void {
    this.vv = this.vv.filter((x) => {
      x.t += dt;
      if (x.t > x.dura) { this.gruppo.remove(x.o); x.fine?.(); return false; }
      x.v.y -= 9.81 * (1 - x.aria * 0.55) * dt;
      if (x.aria) { const k = 1 - Math.exp(-dt * 1.6 * x.aria); x.v.x += -x.v.x * k; x.v.z += (vento - x.v.z) * k; x.v.y += -x.v.y * k * 0.6; }
      x.o.position.addScaledVector(x.v, dt);
      const l = x.w.length();
      if (l > 0.01) x.o.quaternion.premultiply(q.setFromAxisAngle(a.copy(x.w).multiplyScalar(1 / l), l * dt));
      if (x.o.position.y < x.r && x.v.y < 0) { x.o.position.y = x.r; if (x.v.y < -1.2) { x.v.y *= -0.38; x.v.x *= 0.7; x.v.z *= 0.7; x.w.multiplyScalar(0.6); } else { x.v.set(0, 0, 0); x.w.set(0, 0, 0); } }
      return true;
    });
  }
  via(): void { for (const x of this.vv) { this.gruppo.remove(x.o); x.fine?.(); } this.vv.length = 0; }
}

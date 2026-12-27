/** Tutto quello che si incontra per strada. Finché un modello non è arrivato, al suo posto c'è una forma semplice della misura giusta. */
import * as THREE from 'three/webgpu';
import type { Partita } from '../../app/partita';
import { TIPI, avantiDi, corsieDi, latoDi, xDi, type Ostacolo, LARGA } from '../../gioco/regole';

const TINTE = { sopra: '#c8955c', sotto: '#7d8fb0', muro: '#5b4a42', persona: '#d08a7a', lancio: '#4a8f6a' } as const;
export class Cose {
  readonly gruppo = new THREE.Group();
  private vive = new Map<number, THREE.Mesh>();
  private oo: readonly Ostacolo[] = [];
  private vv: readonly { corsia: number; m: number }[] = [];
  private capi = new Map<number, THREE.Mesh>();
  nuova(oo: readonly Ostacolo[], vv: readonly { corsia: number; m: number }[]): void { this.oo = oo; this.vv = vv; for (const m of this.vive.values()) this.gruppo.remove(m); this.vive.clear(); }
  aggiorna(p: Partita, origine: number, dt: number, camera: THREE.Camera): void {
    const c = p.corsa, s = p.s; void camera; void dt;
    for (const [i, m] of this.vive) if (this.oo[i].m < s - 8) { this.gruppo.remove(m); this.vive.delete(i); }
    for (let i = c.daQui; i < this.oo.length && this.oo[i].m < s + 95; i++) {
      const o = this.oo[i], t = TIPI[o.tipo];
      let m = this.vive.get(i);
      if (!m) { m = new THREE.Mesh(new THREE.BoxGeometry(corsieDi(o) * LARGA - 0.35, t.classe === 'sotto' ? 0.14 : t.alto, t.lunga), new THREE.MeshStandardMaterial({ color: TINTE[t.classe], roughness: 0.7 })); m.castShadow = true; this.vive.set(i, m); this.gruppo.add(m); }
      const z = -(avantiDi(o, s) - origine) - t.lunga / 2, e = c.esito(i);
      m.position.set(latoDi(o, s), t.classe === 'sotto' || o.tipo === 'lancio_alto' ? t.alto + 0.07 : t.alto / 2, z);
      if (t.classe === 'persona' && e === 2) m.rotation.z += dt * 9;
    }
    for (let i = 0; i < this.vv.length; i++) {
      const v = this.vv[i], vivo = v.m > s - 3 && v.m < s + 80 && c.capi < 5 && !c.preso_(i);
      let m = this.capi.get(i);
      if (vivo && !m) { m = new THREE.Mesh(new THREE.SphereGeometry(0.35), new THREE.MeshStandardMaterial({ color: '#ff4fa0' })); this.capi.set(i, m); this.gruppo.add(m); }
      if (m) { m.visible = vivo; m.position.set(xDi(v.corsia), 0.8, -(v.m - origine)); }
    }
  }
}

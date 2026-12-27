/**
 * La luce del disastro: quello che brucia, lampeggia o acceca illumina anche la carta e il pennarello. Poche luci, sempre le stesse, che si spostano dove servono.
 */
import * as THREE from 'three/webgpu';
import * as TSL from 'three/tsl';
const { Fn, clamp, float, length, max, mix, uniform, vec3 } = TSL as any;

export const LUCI = 4;
class Luci {
  /** posizione e raggio */
  readonly p = Array.from({ length: LUCI }, () => uniform(new THREE.Vector4(0, -999, 0, 1)));
  readonly c = Array.from({ length: LUCI }, () => uniform(new THREE.Color(0, 0, 0)));
  /** luce di tutto il foglio: bianca di giorno, si spegne e si colora quando arriva il disastro */
  readonly giorno = uniform(new THREE.Color(1, 1, 1));
  /** lampo che prende tutto */
  readonly lampo = uniform(new THREE.Color(0, 0, 0));
  private usate = 0;
  inizia(): void { this.usate = 0; }
  accendi(x: number, y: number, z: number, raggio: number, colore: THREE.Color, forza: number): void {
    if (this.usate >= LUCI || forza <= 0.002) return;
    const i = this.usate++;
    this.p[i].value.set(x, y, z, raggio);
    this.c[i].value.copy(colore).multiplyScalar(forza);
  }
  fine(): void { for (let i = this.usate; i < LUCI; i++) { this.c[i].value.setRGB(0, 0, 0); this.p[i].value.set(0, -999, 0, 1); } }
}
export const luci = new Luci();
/** luce che arriva in un punto, sommata */
export const luceIn = Fn(([q]: any) => {
  const t = vec3(0).toVar();
  for (let i = 0; i < LUCI; i++) { const d = clamp(float(1).sub(length(q.sub(luci.p[i].xyz)).div(luci.p[i].w)), 0, 1); t.addAssign((luci.c[i] as any).mul(d.mul(d))); }
  return t;
});
/** il colore di una cosa disegnata, con addosso la luce che c'è */
export const illumina = Fn(([c, q]: any) => {
  const l = luceIn(q).toVar();
  const base = c.mul((luci.giorno as any).add(l.mul(0.85)).add(luci.lampo));
  // la luce forte sulla carta bianca non può superarla: la tinge
  return clamp(mix(base, base.div(max(max(base.r, base.g), max(base.b, float(1)))), 0.75), 0, 1);
});

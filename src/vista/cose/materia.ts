/** Luce e materiali delle cose vere. Il mondo attorno è carta bianca: la luce è quella di uno studio fotografico, morbida e con un lato scuro. */
import * as THREE from 'three/webgpu';
import * as TSL from 'three/tsl';
const { cameraPosition, color, float, fog, length, positionWorld, smoothstep, uniform } = TSL as any;

/** direzione del sole, uguale per tutti */
export const VERSO_SOLE = new THREE.Vector3(-0.72, 0.66, 0.34).normalize();
export const esposizione = uniform(1.12);

/** La stanza bianca che si riflette sulle cose: pannelli luminosi in alto, bandiere nere ai lati per dare forma. */
function studio(): THREE.Scene {
  const s = new THREE.Scene(), g = new THREE.BoxGeometry(1, 1, 1);
  const metti = (c: number, f: number, p: [number, number, number], d: [number, number, number]): void => { const m = new THREE.Mesh(g, new THREE.MeshBasicNodeMaterial({ name: 'materia', side: THREE.DoubleSide })); (m.material as THREE.MeshBasicNodeMaterial).colorNode = color(c).mul(f); m.position.set(...p); m.scale.set(...d); s.add(m); };
  metti(0xf3f0ea, 0.62, [0, 0, 0], [40, 24, 40]);
  metti(0xefe6da, 0.55, [0, -9, 0], [39, 0.2, 39]);
  metti(0xeaf2ff, 3.4, [0, 11.4, 0], [26, 0.2, 26]);
  metti(0xfff0d8, 13, [-14, 8, 9], [7, 5, 0.3]);
  metti(0xffffff, 5, [15, 5, -10], [0.3, 8, 9]);
  metti(0x15161a, 0.5, [18.5, -2, 6], [0.4, 9, 13]);
  metti(0x15161a, 0.5, [-18.5, -4, -8], [0.4, 6, 12]);
  metti(0x202126, 0.5, [0, -3, -19], [18, 5, 0.4]);
  return s;
}
export class Luce {
  readonly sole = new THREE.DirectionalLight(0xfff1de, 3.9);
  constructor(renderer: THREE.WebGPURenderer, scena: THREE.Scene, ombre: number, lontano: number) {
    const p = new THREE.PMREMGenerator(renderer), st = studio();
    scena.environment = p.fromScene(st, 0.02, 0.1, 100).texture;
    scena.environmentIntensity = 0.8;
    st.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) (m.material as THREE.Material).dispose(); });
    scena.fogNode = fog(color('#fdfcf8'), smoothstep(float(lontano * 0.55), float(lontano), length(positionWorld.xz.sub(cameraPosition.xz)))) as any;
    const { sole } = this;
    scena.add(sole, sole.target);
    if (ombre) {
      sole.castShadow = true;
      sole.shadow.mapSize.set(ombre, ombre);
      const c = sole.shadow.camera;
      c.left = -11; c.right = 11; c.top = 24; c.bottom = -17; c.near = 1; c.far = 70;
      sole.shadow.bias = -0.0006;
      sole.shadow.normalBias = 0.03;
      sole.shadow.radius = 3;
      sole.shadow.intensity = 0.92;
    }
  }
  segui(z: number): void { const t = this.sole.target; t.position.set(0, 0, z - 13); this.sole.position.copy(t.position).addScaledVector(VERSO_SOLE, 34); }
}

/** Luce e materiali delle cose vere. Il mondo attorno è carta bianca: la luce è quella di uno studio fotografico, morbida e con un lato scuro. */
import * as THREE from 'three/webgpu';
import * as TSL from 'three/tsl';
const { vec2, agxToneMapping, bumpMap, cameraPosition, color, float, fog, length, mix, normalView, normalWorld, positionViewDirection, positionWorld, smoothstep, texture, uniform, vec3, vec4, dot, clamp, pow, cameraViewMatrix, saturation, uv } = TSL as any;

/** direzione del sole, uguale per tutti */
export const VERSO_SOLE = new THREE.Vector3(-0.72, 0.66, 0.34).normalize();
export const esposizione = uniform(1.12);

/**
 * Alle cose vere, e solo a loro, si applicano i toni della pellicola: la carta deve restare bianca e l'omino nero.
 */
export function vero<T extends THREE.NodeMaterial>(m: T, segno?: { colore: any; k: any }): T {
  const base = (m as any).setupOutput;
  (m as any).setupOutput = function (this: unknown, b: unknown, o: any) {
    let c = saturation(pow(agxToneMapping(o.rgb, esposizione), vec3(1.12)), 1.12);
    // il pennarello non è una cosa vera: resta del suo colore, preso solo dalla luce che c'è
    if (segno) c = mix(c, segno.colore.mul(clamp(dot(o.rgb, vec3(0.9)), 0.62, 1.12)), segno.k);
    return base.call(this, b, vec4(c, o.a));
  };
  return m;
}
/** La stanza bianca che si riflette sulle cose: pannelli luminosi in alto, bandiere nere ai lati per dare forma. */
function studio(): THREE.Scene {
  const s = new THREE.Scene(), g = new THREE.BoxGeometry(1, 1, 1);
  const metti = (c: number, f: number, p: [number, number, number], d: [number, number, number]): void => { const m = new THREE.Mesh(g, new THREE.MeshBasicNodeMaterial({ side: THREE.DoubleSide })); (m.material as THREE.MeshBasicNodeMaterial).colorNode = color(c).mul(f); m.position.set(...p); m.scale.set(...d); s.add(m); };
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
/** Pelle, stoffa e scarpe in un materiale solo: la maschera della pelle sta nel canale blu. La luce che passa sotto la pelle scalda il bordo fra luce e ombra. */
export function materialePersona(t: { colore: THREE.Texture; rilievo?: THREE.Texture; orm: THREE.Texture }): THREE.MeshStandardNodeMaterial {
  const m = vero(new THREE.MeshStandardNodeMaterial()), o = texture(t.orm, uv()) as any, c = texture(t.colore, uv()) as any, pelle = o.b;
  if (t.rilievo) { m.normalMap = t.rilievo; m.normalScale.set(0.9, 0.9); }
  const sole = (cameraViewMatrix as any).mul(vec4(VERSO_SOLE.x, VERSO_SOLE.y, VERSO_SOLE.z, 0)).xyz, nl = dot(normalView as any, sole) as any, orlo = float(1).sub(clamp(dot(normalView as any, positionViewDirection as any), 0, 1)) as any;
  const terminatore = smoothstep(-0.42, 0.06, nl).mul(smoothstep(0.62, 0.08, nl)) as any;
  m.colorNode = vec4(mix(c.rgb, c.rgb.mul((mix as any)(vec3(1.04, 0.99, 0.97), vec3(1.16, 0.9, 0.84), terminatore)), pelle), 1);
  m.emissiveNode = c.rgb.mul(vec3(0.2, 0.06, 0.04)).mul(terminatore.mul(0.55).add(pow(orlo, 3).mul(0.2))).mul(pelle);
  m.roughnessNode = o.g.sub(pelle.mul(pow(orlo, 2)).mul(0.12)) as any;
  m.aoNode = o.r;
  m.metalnessNode = float(0);
  return m;
}
export function materialeCapelli(t: THREE.Texture, campioni: number, corpo: THREE.Texture): THREE.MeshStandardNodeMaterial {
  const m = vero(new THREE.MeshStandardNodeMaterial({ map: t, side: THREE.DoubleSide, alphaTest: 0.42 }));
  // ciocche, non plastica: il chiaroscuro del disegno si rafforza, il riflesso si spezza lungo i capelli e sotto resta buio
  const c = texture(t, uv()) as any, media = (texture(t, uv()) as any).level(4.5), lume = vec3(0.3, 0.59, 0.11), ciocca = clamp(dot(c.rgb, lume).add(0.012).div(dot(media.rgb, lume).add(0.012)), 0.3, 1.9) as any;
  const giu = smoothstep(-0.7, 0.75, (normalWorld as any).y) as any;
  // le sopracciglia stanno nel riquadro in alto a sinistra: del colore dei capelli, e verso il bordo sfumano nella pelle invece di finire a sega
  const u = uv() as any, sop = smoothstep(0.252, 0.246, u.y).mul(smoothstep(0.502, 0.498, u.x)) as any, chioma = (texture(t, vec2(0.35, 0.62)) as any).level(7), incarnato = (texture(corpo, vec2(0.25, 0.75)) as any).level(8).rgb;
  const pelo = mix(vec3(0.05, 0.034, 0.026), chioma.rgb.mul(0.5), smoothstep(0.25, 0.6, chioma.a)) as any, tenue = mix(incarnato.mul(0.72), mix(c.rgb, pelo, 0.7), smoothstep(0.42, 1, c.a).mul(0.78)) as any;
  m.colorNode = vec4(mix(c.rgb.mul(pow(ciocca, 0.9)).mul((mix as any)(0.5, 1, giu)), tenue, sop), c.a);
  m.roughnessNode = clamp(float(1.04).sub(ciocca.mul(0.26)), 0.6, 0.98) as any;
  m.normalNode = (bumpMap as any)(c.r, float(0.5));
  m.aoNode = (mix as any)(0.45, 1, giu.mul(clamp(ciocca, 0.4, 1)));
  m.alphaToCoverage = campioni > 0;
  return m;
}

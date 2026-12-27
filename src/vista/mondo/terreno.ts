/** Il foglio su cui si vola sopra: terreno disegnato che si piega col percorso, sponde che salgono, corsie a pennarello, e la luce del disastro che ci cade sopra. */
import * as THREE from 'three/webgpu';
import * as TSL from 'three/tsl';
import { CORSIE, LARGA } from '../../gioco/regole';
import { Penna, CARTA } from '../penna';
import { luceIn, luci } from '../luci';
import { LONTANO_V, DIETRO_V, gira, piega, stretta, via } from '../via';
import { tramaA } from '../disastri/trama';
import type { Tema } from './tipi';
const { Fn, abs, attribute, clamp, color, cross, dot, exp, float, floor, fract, fwidth, max, min, mix, mx_noise_float, normalize, positionWorld, sin, smoothstep, step, texture, time, uniform, varying, vec2, vec3, vec4 } = TSL as any;

/** ogni quanti metri si ripete il disegno */
const PIASTRA = 24;
export const suoloU = {
  sponde: uniform(0.3), rughe: uniform(1), onde: uniform(0), quota: uniform(0),
  /** scossa di terremoto, 0..1 */
  trema: uniform(0),
};
/** quanto è alto il terreno a `x` metri di lato e `s` metri di percorso, sopra al piano delle corsie */
export const alteSuolo = Fn(([x, s, st]: any) => {
  const l = max(abs(x).sub(CORSIE * LARGA * 0.5 + 1.6), 0).toVar(), k = suoloU;
  const n = mx_noise_float(vec3(x.mul(0.07), s.mul(0.052), 3.1)).add(mx_noise_float(vec3(x.mul(0.19), s.mul(0.15), 7.7)).mul(0.45));
  const riva = smoothstep(0, 9, l), sale = l.mul(k.sponde).add(l.mul(l).mul(0.006).mul(k.sponde.mul(3)));
  const gola = st.mul(smoothstep(0.5, 6, l)).mul(15);
  const onda = sin(s.mul(0.42).add(time.mul(1.7)).add(x.mul(0.21))).mul(0.32).add(sin(s.mul(0.93).sub(time.mul(2.3)).add(x.mul(0.6))).mul(0.13)).mul(k.onde).mul(l.mul(0.22).add(0.35));
  return sale.add(n.mul(riva).mul(k.rughe).mul(l.mul(0.1).add(1))).add(gola.mul(n.mul(0.25).add(1))).add(onda).sub(k.quota).add(sin(s.mul(9).add(time.mul(50))).mul(0.06).mul(k.trema));
});
/** la stessa altezza, più o meno, per piantarci sopra le figure */
export function quotaSuolo(x: number, st: number, sponde: number, quota: number): number {
  const l = Math.max(Math.abs(x) - (CORSIE * LARGA * 0.5 + 1.6), 0), g = Math.min(1, Math.max(0, (l - 0.5) / 5.5));
  return l * sponde + l * l * 0.018 * sponde + st * g * g * (3 - 2 * g) * 15 - quota;
}

export class Terreno {
  readonly gruppo = new THREE.Group();
  readonly quadro = uniform(0);
  /** corsie aperte prima e dopo il cambio, e dove cambiano (in metri davanti) */
  private prima = uniform(new THREE.Vector2(1, 3));
  private dopo = uniform(new THREE.Vector2(1, 3));
  private cambio = uniform(9999);
  private carta = uniform(new THREE.Color(CARTA));
  private inchiostro = uniform(new THREE.Color('#2b2833'));
  private pianta: THREE.CanvasTexture;
  private tela = document.createElement('canvas');
  private suolo: THREE.Mesh;
  private guide: THREE.Mesh;
  constructor(lato: number, anisotropia: number, fini: boolean) {
    this.tela.width = this.tela.height = lato;
    this.tela.getContext('2d');
    const x = (this.pianta = new THREE.CanvasTexture(this.tela));
    x.wrapS = THREE.RepeatWrapping; x.wrapT = THREE.MirroredRepeatWrapping; x.colorSpace = THREE.SRGBColorSpace; x.anisotropy = anisotropia;
    // griglia: fitta vicino alle corsie, larga lontano
    const xs: number[] = [], ds: number[] = [];
    for (const l of fini ? [2, 4, 6, 7.6, 9, 10.5, 12.5, 15, 18, 22, 27, 33, 41, 52, 68, 90] : [3, 6, 7.6, 9.5, 12.5, 17, 24, 36, 56, 90]) xs.push(l, -l);
    xs.push(0); xs.sort((a, b) => a - b);
    for (let d = -DIETRO_V + 2; d < LONTANO_V; d += d < 60 ? (fini ? 1.5 : 2.5) : d < 130 ? 3 : 6) ds.push(d);
    const pos = new Float32Array(xs.length * ds.length * 3), idx: number[] = [];
    ds.forEach((d, j) => xs.forEach((l, i) => { const k = (j * xs.length + i) * 3; pos[k] = l; pos[k + 1] = 0; pos[k + 2] = d; if (i && j) { const a = (j - 1) * xs.length + i - 1; idx.push(a, a + 1, a + xs.length, a + 1, a + xs.length + 1, a + xs.length); } }));
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setIndex(idx);
    this.suolo = new THREE.Mesh(g, this.materiale());
    this.suolo.frustumCulled = false; this.suolo.renderOrder = -20;
    // le corsie sospese: servono dove sotto non c'è niente
    const gg = new THREE.PlaneGeometry(CORSIE * LARGA + 1, LONTANO_V + 10, 6, 110);
    gg.rotateX(-Math.PI / 2); gg.translate(0, 0, -(LONTANO_V - 10) / 2);
    const p = gg.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) p.setXYZ(i, p.getX(i), 0, -p.getZ(i));
    this.guide = new THREE.Mesh(gg, this.materialeGuide());
    this.guide.frustumCulled = false; this.guide.renderOrder = -18;
    this.gruppo.add(this.suolo, this.guide);
  }
  /** quanto inchiostro di corsia c'è in un punto: bordi, tratteggio */
  private corsie = Fn(([x, s, d]: any) => {
    const q = this.quadro, onda = sin(s.mul(1.31).add(q.mul(2.1))).mul(0.03).add(sin(s.mul(3.3).add(q.mul(4.7))).mul(0.018)), l = x.add(onda).toVar();
    const u = smoothstep(this.cambio.sub(5), this.cambio, d), a = mix(this.prima.x, this.dopo.x, u).sub(CORSIE / 2).mul(LARGA).toVar(), b = mix(this.prima.y, this.dopo.y, u).add(1).sub(CORSIE / 2).mul(LARGA).toVar();
    const aa = fwidth(l).mul(0.8).add(0.003).toVar(), bordo = min(abs(l.sub(a)), abs(l.sub(b))), w = sin(s.mul(2.3).add(q.mul(1.7))).mul(0.02).add(0.085);
    const riga = smoothstep(w.add(aa), w.sub(aa).max(0), bordo);
    // tratteggio fra una corsia e l'altra, a metà fra due colpi di mano
    const c = l.div(LARGA).add(CORSIE / 2), fra = abs(fract(c.add(0.5)).sub(0.5)).mul(LARGA), dentro = step(a.add(0.6), l).mul(step(l, b.sub(0.6))), pezzo = fract(s.div(3).add(floor(c.add(0.5)).mul(0.37))), tr = smoothstep(0.02, 0.06, pezzo).mul(smoothstep(0.52, 0.47, pezzo));
    const righe = smoothstep(aa.add(0.05), float(0.05).sub(aa).max(0), fra).mul(dentro).mul(tr);
    return max(riga.mul(0.92), righe.mul(0.55)).mul(smoothstep(170, 90, d));
  });
  private materiale(): THREE.MeshBasicNodeMaterial {
    const m = new THREE.MeshBasicNodeMaterial({ fog: false, side: THREE.DoubleSide, toneMapped: false, transparent: true, depthWrite: true });
    const p = attribute('position', 'vec3') as any, loc = varying(vec3(0)) as any, nor = varying(vec3(0, 1, 0)) as any;
    m.positionNode = Fn(() => {
      const s = p.z.add(via.s).toVar(), st = stretta(p.z).toVar(), h = alteSuolo(p.x, s, st).toVar();
      const e = 0.7, hx = alteSuolo(p.x.add(e), s, st).sub(h), hs = alteSuolo(p.x, s.add(e), st).sub(h);
      nor.assign(gira(normalize(vec3(hx.negate(), e, hs.negate())), p.z));
      loc.assign(vec3(p.x, h, p.z));
      return piega(vec3(p.x, h, p.z));
    })();
    m.colorNode = Fn(() => {
      const s = loc.z.add(via.s).toVar(), x = loc.x, d = loc.z;
      const q = floor(this.quadro).mul(0.0013);
      // sulle pareti il disegno segue la salita, così non si stira
      const lungo = x.add(TSL.sign(x).mul(loc.y.add(suoloU.quota)).mul(0.92)).toVar(), uv = vec2(lungo.div(PIASTRA).add(s.mul(0.0137)).add(q), s.div(PIASTRA).add(q)); // di sbieco e a specchio: la ripetizione non si vede
      const dis = texture(this.pianta, uv).rgb.toVar();
      // ombreggiato a tratti dove la sponda è ripida: è il pennarello a dare il volume, non la luce
      const n = normalize(nor), ripido = clamp(float(1).sub(dot(n, normalize(vec3(-0.45, 0.8, 0.35)))), 0, 1).toVar();
      const g = lungo.mul(1.9).add(s.mul(0.75)).add(sin(s.mul(0.9).add(lungo.mul(0.4))).mul(0.35)).toVar(), riga = floor(g), macchia = tramaA(vec2(lungo.mul(0.021), s.mul(0.017)), 1).toVar();
      // ogni riga comincia e finisce per conto suo, a mazzi, come fa una mano svelta
      const pezzo = tramaA(vec2(s.mul(0.045).sub(lungo.mul(0.03)).add(riga.mul(0.137)), riga.mul(0.37)), 0).r, w = smoothstep(0.42, 0.72, ripido.mul(0.8).add(macchia.r.mul(0.42))).mul(0.17).mul(smoothstep(0.42, 0.62, pezzo)), aa = fwidth(g).mul(0.8).add(0.03), tr = abs(fract(g).sub(0.5));
      const ombra = smoothstep(w.add(aa), w.sub(aa).max(0), tr).mul(smoothstep(0, 0.05, w)).mul(smoothstep(0.6, 0.25, aa)).mul(smoothstep(80, 34, d));
      dis.mulAssign(ombra.mul(-0.2).add(1));
      const c = mix(dis, this.inchiostro as any, this.corsie(x, s, d)).toVar();
      // lontano sbiadisce nella carta
      const f = smoothstep(125, 225, d.add(abs(x).mul(0.8))).toVar();
      c.assign(mix(c, this.carta as any, f.mul(0.6)));
      const l = luceIn(positionWorld).toVar(), lum = (luci.giorno as any).add(l.mul(0.9)).add(luci.lampo), r = c.mul(lum).toVar();
      return vec4(clamp(mix(r, r.div(max(max(r.r, r.g), max(r.b, float(1)))), 0.7), 0, 1), f.oneMinus());
    })();
    return m;
  }
  private materialeGuide(): THREE.MeshBasicNodeMaterial {
    const m = new THREE.MeshBasicNodeMaterial({ fog: false, transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false });
    const p = attribute('position', 'vec3') as any, loc = varying(vec3(0)) as any;
    m.positionNode = Fn(() => { loc.assign(p); return piega(vec3(p.x, 0, p.z)); })();
    m.colorNode = Fn(() => { const k = this.corsie(loc.x, loc.z.add(via.s), loc.z); return vec4((this.inchiostro as any).mul((luci.giorno as any).mul(0.5).add(0.5)).add(luceIn(positionWorld).mul(0.4)), k.mul(0.8)); })();
    return m;
  }
  /** cambia ambiente: nuovo disegno a terra, nuove sponde */
  tema(t: Tema): void {
    const n = this.tela.width, c = this.tela.getContext('2d')!;
    c.save(); c.setTransform(n / 1024, 0, 0, n / 1024, 0, 0);
    c.fillStyle = CARTA; c.fillRect(0, 0, 1024, 1024);
    t.terreno(new Penna(c, 11, 6), 1024);
    c.restore();
    this.pianta.needsUpdate = true;
    suoloU.sponde.value = t.sponde; suoloU.rughe.value = t.rughe; suoloU.onde.value = t.suolo === 'acqua' ? 1 : 0; suoloU.quota.value = t.suolo === 'nuvole' ? 11 : 0;
    this.carta.value.set(t.carta); this.inchiostro.value.set(t.corsia);
    this.suolo.visible = t.suolo !== 'vuoto'; this.guide.visible = t.suolo === 'nuvole' || t.suolo === 'vuoto';
  }
  aggiorna(quadro: number, a: readonly [number, number], b: readonly [number, number], cambio: number): void {
    this.quadro.value = quadro; this.prima.value.set(a[0], a[1]); this.dopo.value.set(b[0], b[1]); this.cambio.value = cambio;
  }
  libera(): void { this.pianta.dispose(); for (const m of [this.suolo, this.guide]) { m.geometry.dispose(); (m.material as THREE.Material).dispose(); } }
}
export { color, cross, exp };

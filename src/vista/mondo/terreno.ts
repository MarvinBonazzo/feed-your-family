/** Il foglio su cui si vola sopra: terreno disegnato che si piega col percorso, sponde che salgono, corsie a pennarello, e la luce del disastro che ci cade sopra. */
import * as THREE from 'three/webgpu';
import * as TSL from 'three/tsl';
import { CORSIE, LARGA } from '../../gioco/regole';
import { Penna, CARTA } from '../penna';
import { luceIn, luci } from '../luci';
import { LONTANO_V, DIETRO_V, gira, piega, stretta, via } from '../via';
import { tramaA } from '../disastri/trama';
import { grana } from '../cose/grana';
import type { Tema } from './tipi';
const { Discard, Fn, If, abs, attribute, clamp, color, cross, dot, exp, float, floor, fract, fwidth, max, min, mix, normalize, positionWorld, sin, smoothstep, step, texture, time, uniform, varying, vec2, vec3, vec4 } = TSL as any;

/** ogni quanti metri si ripete il disegno */
const PIASTRA = 24;
/** Due ambienti alla volta: ogni coppia tiene il primo e il secondo foglio. Nel volo infinito uno finisce dove comincia l'altro, al metro `confine`. */
const due = (a: number): { value: THREE.Vector2 } & Record<string, unknown> => uniform(new THREE.Vector2(a, a)) as never;
export const suoloU = {
  sponde: due(0.3), rughe: due(1), onde: due(0), quota: due(0),
  /** a che metro si passa dal foglio di adesso all'altro, e quale dei due è quello di adesso (0 o 1) */
  confine: uniform(1e9), ora: uniform(0),
  /** scossa di terremoto, 0..1 */
  trema: uniform(0),
};
/** quanto conta il secondo foglio al metro `s`: 0..1, in tanti metri quanti `largo` per parte */
const secondo = (s: any, largo: any): any => abs((suoloU.ora as any).sub(smoothstep(-1, 1, s.sub(suoloU.confine).div(largo))));
const misto = (u: any, g: any): any => mix(u.x, u.y, g);
/** quanto è alto il terreno a `x` metri di lato e `s` metri di percorso, sopra al piano delle corsie */
export const alteSuolo = Fn(([x, s, st]: any) => {
  const l = max(abs(x).sub(CORSIE * LARGA * 0.5 + 1.6), 0).toVar(), k = suoloU;
  const n = grana(vec3(x.mul(0.07), s.mul(0.052), 3.1)).add(grana(vec3(x.mul(0.19), s.mul(0.15), 7.7)).mul(0.45));
  const riva = smoothstep(0, 9, l), g = secondo(s, 45).toVar(), sponde = misto(k.sponde, g).toVar(), sale = l.mul(sponde).add(l.mul(l).mul(0.006).mul(sponde.mul(3)));
  const gola = st.mul(smoothstep(0.5, 6, l)).mul(15);
  const onda = sin(s.mul(0.42).add(time.mul(1.7)).add(x.mul(0.21))).mul(0.32).add(sin(s.mul(0.93).sub(time.mul(2.3)).add(x.mul(0.6))).mul(0.13)).mul(misto(k.onde, g)).mul(l.mul(0.22).add(0.35));
  return sale.add(n.mul(riva).mul(misto(k.rughe, g)).mul(l.mul(0.1).add(1))).add(gola.mul(n.mul(0.25).add(1))).add(onda).sub(misto(k.quota, g)).add(sin(s.mul(9).add(time.mul(50))).mul(0.06).mul(k.trema).mul(smoothstep(0, 2, l)));
});
const duo = (v: { value: THREE.Vector2 }, m: number): number => { const u = Math.min(1, Math.max(0, (m - suoloU.confine.value) / 90 + 0.5)), t = u * u * (3 - 2 * u), g = suoloU.ora.value ? 1 - t : t; return v.value.x + (v.value.y - v.value.x) * g; };
/** la stessa altezza, più o meno, per piantarci sopra le figure: a `x` metri di lato e `m` metri di percorso */
export function quotaSuolo(x: number, m: number, st: number): number {
  const sponde = duo(suoloU.sponde, m), quota = duo(suoloU.quota, m);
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
  /** i due fogli: quello di adesso e quello che verrà. `pieno` = c'è terra sotto; `sospese` = servono le corsie per aria */
  private fogli: { tela: HTMLCanvasElement; tex: THREE.CanvasTexture; carta: { value: THREE.Color }; inchiostro: { value: THREE.Color } }[];
  /** le tinte dei campi, tre per foglio */
  private zone = [0, 1].map(() => [0, 1, 2].map(() => uniform(new THREE.Color('#ffffff')) as unknown as { value: THREE.Color }));
  private pieno = due(1);
  private sospese = due(0);
  private suolo: THREE.Mesh;
  private guide: THREE.Mesh;
  constructor(lato: number, anisotropia: number, fini: boolean) {
    this.fogli = [0, 1].map(() => {
      const tela = document.createElement('canvas');
      tela.width = tela.height = lato; tela.getContext('2d');
      const tex = new THREE.CanvasTexture(tela);
      tex.wrapS = THREE.RepeatWrapping; tex.wrapT = THREE.MirroredRepeatWrapping; tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = anisotropia;
      return { tela, tex, carta: uniform(new THREE.Color(CARTA)) as never, inchiostro: uniform(new THREE.Color('#2b2833')) as never };
    });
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
  /** dentro ai bordi delle corsie, 0..1 */
  private dentro = Fn(([x, d]: any) => {
    const u = smoothstep(this.cambio.sub(5), this.cambio, d), a = mix(this.prima.x, this.dopo.x, u).sub(CORSIE / 2).mul(LARGA), b = mix(this.prima.y, this.dopo.y, u).add(1).sub(CORSIE / 2).mul(LARGA);
    return step(a.sub(0.04), x).mul(step(x, b.add(0.04)));
  });
  private campi = Fn(([x, s, g2, orlo, lungo]: any) => {
    const [A, B] = this.zone as any[], di = (k: any): any => { const t = (z: any): any => TSL.select(k.lessThan(0.5), vec3(1), TSL.select(k.lessThan(1.5), z[0], TSL.select(k.lessThan(2.5), z[1], z[2]))); return mix(t(A), t(B), g2); };
    // il confine fra due campi corre di sbieco, diverso a destra e a sinistra
    const u = s.add(x.mul(0.55)).add(TSL.sign(x).mul(23)).add(orlo.mul(0.55)).div(104).toVar(), k = floor(u), quale = fract(k.mul(0.6180339).add(0.13)).mul(3.99).floor();
    const g = lungo.mul(0.62).add(s.mul(0.36)).add(sin(s.mul(0.5).add(lungo.mul(0.3))).mul(0.12)).toVar(), aa = fwidth(g).add(0.02), pieno = smoothstep(float(0.47).add(aa), float(0.47).sub(aa), abs(fract(g).sub(0.5))).mul(smoothstep(0.9, 0.35, aa)).add(smoothstep(0.35, 0.9, aa));
    const forza = mix(float(0.16), float(0.86), smoothstep(CORSIE * LARGA * 0.5 - 0.6, CORSIE * LARGA * 0.5 + 0.8, abs(x))).mul(pieno.mul(0.35).add(0.65));
    return mix(vec3(1), di(quale), forza.mul(smoothstep(0, 0.02, fract(u))).mul(smoothstep(1, 0.98, fract(u))));
  });
  private materiale(): THREE.MeshBasicNodeMaterial {
    const m = new THREE.MeshBasicNodeMaterial({ name: 'terreno', forceSinglePass: true, fog: false, side: THREE.DoubleSide, toneMapped: false, transparent: true, depthWrite: true });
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
      const lungo = x.add(TSL.sign(x).mul(loc.y.add(misto(suoloU.quota, secondo(s, 45)))).mul(0.92)).toVar(), uv = vec2(lungo.div(PIASTRA).add(s.mul(0.0137)).add(q), s.div(PIASTRA).add(q)); // di sbieco e a specchio: la ripetizione non si vede
      // dove due ambienti si incontrano il secondo è ripassato sopra al primo, a colpi di pennarello
      const [A, B] = this.fogli as any[], orlo = tramaA(vec2(x.mul(0.035), s.mul(0.012)), 0).r.sub(0.5).mul(30).add(sin(x.mul(1.7).add(s.mul(0.4))).mul(1.4)), g2 = secondo(s.add(orlo), float(1.6)).toVar();
      const alfa = misto(this.pieno, g2).toVar();
      If(alfa.lessThan(0.02), () => { Discard(); });
      const carta = mix(A.carta, B.carta, g2), dis = mix(texture(A.tex, uv).rgb, texture(B.tex, uv).rgb, g2).toVar();
      // campi di colore diverso, stesi a colpi di pennarello largo: ogni pochi secondi il paesaggio cambia. Sulle corsie restano appena accennati
      dis.mulAssign(this.campi(x, s, g2, orlo, lungo));
      // ombreggiato a tratti dove la sponda è ripida: è il pennarello a dare il volume, non la luce
      const n = normalize(nor), ripido = clamp(float(1).sub(dot(n, normalize(vec3(-0.45, 0.8, 0.35)))), 0, 1).toVar();
      const g = lungo.mul(1.9).add(s.mul(0.75)).add(sin(s.mul(0.9).add(lungo.mul(0.4))).mul(0.35)).toVar(), riga = floor(g), macchia = tramaA(vec2(lungo.mul(0.021), s.mul(0.017)), 1).toVar();
      // ogni riga comincia e finisce per conto suo, a mazzi, come fa una mano svelta
      const pezzo = tramaA(vec2(s.mul(0.045).sub(lungo.mul(0.03)).add(riga.mul(0.137)), riga.mul(0.37)), 0).r, w = smoothstep(0.42, 0.72, ripido.mul(0.8).add(macchia.r.mul(0.42))).mul(0.17).mul(smoothstep(0.42, 0.62, pezzo)), aa = fwidth(g).mul(0.8).add(0.03), tr = abs(fract(g).sub(0.5));
      const ombra = smoothstep(w.add(aa), w.sub(aa).max(0), tr).mul(smoothstep(0, 0.05, w)).mul(smoothstep(0.6, 0.25, aa)).mul(smoothstep(80, 34, d));
      dis.mulAssign(ombra.mul(-0.2).add(1));
      const c = mix(dis, mix(A.inchiostro, B.inchiostro, g2), this.corsie(x, s, d)).toVar();
      // lontano sbiadisce nella carta
      const f = smoothstep(125, 225, d.add(abs(x).mul(0.8))).toVar();
      c.assign(mix(c, carta, f.mul(0.6)));
      const l = luceIn(positionWorld).toVar(), lum = (luci.giorno as any).add(l.mul(0.9)).add(luci.lampo), r = c.mul(lum).toVar();
      return vec4(clamp(mix(r, r.div(max(max(r.r, r.g), max(r.b, float(1)))), 0.7), 0, 1), f.oneMinus().mul(alfa));
    })();
    return m;
  }
  private materialeGuide(): THREE.MeshBasicNodeMaterial {
    const m = new THREE.MeshBasicNodeMaterial({ name: 'terreno2', forceSinglePass: true, fog: false, transparent: true, depthWrite: true, side: THREE.DoubleSide, toneMapped: false });
    const p = attribute('position', 'vec3') as any, loc = varying(vec3(0)) as any;
    m.positionNode = Fn(() => { loc.assign(p); return piega(vec3(p.x, 0, p.z)); })();
    m.colorNode = Fn(() => { const [A, B] = this.fogli as any[], g2 = secondo(loc.z.add(via.s), float(8)).toVar(), c = misto(this.sospese, g2).toVar(), k = this.corsie(loc.x, loc.z.add(via.s), loc.z).mul(c).toVar();
      // sotto alle corsie c'è una striscia di carta: quello che sta dietro alla strada non si confonde con la strada
      const f = this.dentro(loc.x, loc.z).mul(smoothstep(175, 120, loc.z)).mul(c).mul(0.95), a = max(k.mul(0.85), f).toVar();
      If(a.lessThan(0.02), () => { Discard(); });
      const l = luceIn(positionWorld).toVar(), carta = mix(A.carta, B.carta, g2).mul((luci.giorno as any).add(l.mul(0.9)).add(luci.lampo)), nero = mix(A.inchiostro, B.inchiostro, g2).mul((luci.giorno as any).mul(0.5).add(0.5)).add(l.mul(0.4));
      return vec4(clamp(mix(carta, nero, k.mul(0.85)), 0, 1), a);
    })();
    return m;
  }
  private disegna(i: number, t: Tema): void {
    const F = this.fogli[i], n = F.tela.width, c = F.tela.getContext('2d')!, su = (v: { value: THREE.Vector2 }, x: number): void => { v.value.setComponent(i, x); };
    c.save(); c.setTransform(n / 1024, 0, 0, n / 1024, 0, 0);
    c.fillStyle = CARTA; c.fillRect(0, 0, 1024, 1024);
    t.terreno(new Penna(c, 11, 6), 1024);
    c.restore();
    F.tex.needsUpdate = true;
    su(suoloU.sponde, t.sponde); su(suoloU.rughe, t.rughe); su(suoloU.onde, t.suolo === 'acqua' ? 1 : 0); su(suoloU.quota, t.suolo === 'nuvole' ? 11 : 0);
    su(this.pieno, t.suolo === 'vuoto' ? 0 : 1); su(this.sospese, t.suolo === 'nuvole' || t.suolo === 'vuoto' ? 1 : 0);
    F.carta.value.set(t.carta); F.inchiostro.value.set(t.corsia); t.zone.forEach((z, k) => this.zone[i][k].value.set(z));
  }
  private mostra(): void {
    const c = suoloU.confine.value < 1e8, o = suoloU.ora.value, p = this.pieno.value, q = this.sospese.value;
    this.suolo.visible = c ? p.x + p.y > 0 : p.getComponent(o) > 0; this.guide.visible = c ? q.x + q.y > 0 : q.getComponent(o) > 0;
  }
  /** cambia ambiente di colpo: nuovo disegno a terra, nuove sponde */
  tema(t: Tema): void { suoloU.confine.value = 1e9; this.disegna(suoloU.ora.value, t); this.mostra(); }
  /** dal metro `m` in poi c'è un altro ambiente: lo si vede arrivare da lontano */
  poi(t: Tema, m: number): void { this.disegna(1 - suoloU.ora.value, t); suoloU.confine.value = m; this.mostra(); }
  /** il confine è rimasto indietro: l'altro foglio diventa quello di adesso */
  passato(): void { if (suoloU.confine.value > 1e8) return; suoloU.ora.value = 1 - suoloU.ora.value; suoloU.confine.value = 1e9; this.mostra(); }
  aggiorna(quadro: number, a: readonly [number, number], b: readonly [number, number], cambio: number): void {
    this.quadro.value = quadro; this.prima.value.set(a[0], a[1]); this.dopo.value.set(b[0], b[1]); this.cambio.value = cambio;
  }
  libera(): void { for (const f of this.fogli) f.tex.dispose(); for (const m of [this.suolo, this.guide]) { m.geometry.dispose(); (m.material as THREE.Material).dispose(); } }
}
export { color, cross, exp };

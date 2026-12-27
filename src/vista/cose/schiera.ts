/**
 * Da scarabocchio a vero, senza stacchi. Lontano è un cartoncino disegnato a mano; avvicinandosi trema, si gonfia, prende spessore; poi un fronte irregolare strappa
 * linee e colore e sotto c'è la materia vera. Tutte le copie della stessa cosa si disegnano in un colpo solo.
 */
import * as THREE from 'three/webgpu';
import * as TSL from 'three/tsl';
import { illumina, luci, LUCI } from '../luci';
import { esposizione, VERSO_SOLE } from './materia';
import { conPelo, LARGA_TAB, type Cosa } from './cosa';
const { Fn, abs, agxToneMapping, attribute, cameraPosition, cameraViewMatrix, clamp, cross, dFdx, dFdy, dot, exp, float, floor, fract, int, ivec2, length, max, min, mix, mx_noise_float, mx_worley_noise_float, normalView, normalize, positionWorld, pow, saturation, sin, smoothstep, sqrt, step, texture, textureLoad, uniform, varying, vec2, vec3, vec4 } = TSL as any;

export const quadroU = uniform(0), tempoU = uniform(0);
/** a un palmo dall'obiettivo una cosa coprirebbe tutto: si dirada prima */
const fitta = (da = 1.8, a = 4.6): any => { const p = TSL.screenCoordinate as any, n = fract(fract(dot(floor(p.xy), vec2(0.06711056, 0.00583715))).mul(52.9829189)); return smoothstep(da, a, length((positionWorld as any).sub(cameraPosition))).greaterThan(n.mul(0.98).add(0.01)); };
export interface Pelle {
  /** da che parte la si disegna: di fianco o davanti */
  asse: 'lato' | 'fronte';
  /** lunghezza del pelo in metri; 0 = niente */
  pelo?: number;
  /** quanto è fitto, peli per metro */
  fitto?: number;
  /** grana aggiunta alla pelle, per non sembrare plastica: quanto e quanto fine */
  grana?: number; granaFine?: number;
  /** lucida come bagnata */
  bagnata?: number;
  /** luce che passa sotto pelle, ali, foglie */
  passa?: number;
  /** brace nelle crepe: rocce incandescenti, alberi in fiamme */
  brace?: number;
  /** neve posata su quello che guarda in alto; ghiaccio che lascia passare la luce; bagliore proprio */
  neve?: number; ghiaccio?: number; bagliore?: number;
  /** ghiaccio limpido con le vene bianche, al posto del colore della pietra */
  vetro?: boolean;
  /** cose fatte di mille pezzi (chiome, foglie): il disegno sta su un cartoncino, e quando si strappa ne esce quella vera */
  cartone?: boolean;
  /** usa il modello di un'altra cosa */
  da?: string;
  /** ondeggia con il vento, alberi e alghe: metri in cima */
  vento?: number;
  /** come si strappa il disegno: carta, brace, acqua, gelo, scossa */
  orlo?: 'carta' | 'brace' | 'acqua' | 'gelo' | 'stelle';
  /** verso cui avanza il vero: dal basso, dalla testa, da un punto */
  fronte?: 'su' | 'giu' | 'testa' | 'centro';
  tinta?: V3; spessore?: number; doppia?: boolean;
  /** quali materiali non hanno il pelo */
  pelati?: readonly number[];
  /** per lo scarabocchio: quanti colori, occhi (dove, quanto grandi, dove guardano), bocche, quante righe dentro */
  colori?: number; occhi?: readonly (readonly number[])[]; bocche?: readonly (readonly (readonly [number, number])[])[]; righe?: number; pieghe?: number; corte?: number;
}
type V3 = readonly [number, number, number];
const ORLI: Record<string, { c: V3; luce: number; ombra: number }> = { carta: { c: [1, 0.99, 0.96], luce: 0, ombra: 0.55 }, brace: { c: [1, 0.36, 0.06], luce: 3.2, ombra: 0.9 }, acqua: { c: [0.62, 0.86, 0.95], luce: 0.15, ombra: 0.4 }, gelo: { c: [0.86, 0.96, 1], luce: 0.35, ombra: 0.25 }, stelle: { c: [0.55, 0.7, 1], luce: 2.2, ombra: 0.5 } };
const PASSO = 20;

export class Schiera {
  readonly gruppo = new THREE.Group();
  private dati: Float32Array;
  private buf: THREE.InstancedInterleavedBuffer;
  private geo: THREE.InstancedBufferGeometry[] = [];
  private mat: THREE.Material[] = [];
  n = 0;
  /** la scheda video ha già i suoi programmi */
  calda = false;
  constructor(readonly c: Cosa, readonly pelle: Pelle, readonly max: number, o: { gusci: number; ombre: boolean; fini: boolean }) {
    this.dati = new Float32Array(max * PASSO);
    this.buf = new THREE.InstancedInterleavedBuffer(this.dati, PASSO, 1); this.buf.setUsage(THREE.DynamicDrawUsage);
    const gusci = pelle.pelo ? o.gusci : 0;
    const corpo = new THREE.Mesh(this.copie(gusci ? conPelo(c.geo, gusci) : c.geo), this.vera(gusci, o.fini)), bordo = new THREE.Mesh(this.copie(pelle.cartone ? this.foglio() : c.geo), pelle.cartone ? this.cartoncino() : this.contorno());
    corpo.castShadow = o.ombre; corpo.receiveShadow = o.ombre;
    for (const m of [corpo, bordo]) { m.frustumCulled = false; this.gruppo.add(m); }
    corpo.renderOrder = 1; bordo.renderOrder = 0;
  }
  private copie(g: THREE.BufferGeometry): THREE.InstancedBufferGeometry {
    const i = new THREE.InstancedBufferGeometry();
    for (const [k, a] of Object.entries(g.attributes)) i.setAttribute(k, a as THREE.BufferAttribute);
    i.setIndex(g.index);
    ['ma', 'mb', 'mc', 'md', 'me'].forEach((k, j) => i.setAttribute(k, new THREE.InterleavedBufferAttribute(this.buf, 4, j * 4)));
    i.instanceCount = 0; this.geo.push(i);
    return i;
  }
  // ------------------------------------------------------------------ pezzi comuni
  private nodi(gusci: number): any {
    const { c, pelle: k } = this, P = attribute('position', 'vec3') as any, vid = attribute('vid', 'vec3') as any, A = attribute('ma', 'vec4') as any, B = attribute('mb', 'vec4') as any, C = attribute('mc', 'vec4') as any, D = attribute('md', 'vec4') as any, E = attribute('me', 'vec4') as any;
    const guscio = gusci ? (attribute('guscio', 'float') as any) : float(0), lo = vec3(...c.lo), sp = vec3(...c.sp), alta = c.sp[1], asse = k.asse === 'lato' ? 0 : 2;
    const vita = D.x, fase = D.y, seme = D.z;
    const pose = (t: THREE.Texture, f: any): any => { const i = vid.x, x = i.mod(LARGA_TAB), y = floor(i.div(LARGA_TAB)); return textureLoad(t, ivec2(int(x), int(y.add(f.mul(c.righe))))).xyz; };
    const F = fract(fase).mul(c.nf).toVar(), f0 = floor(F).mod(c.nf).toVar(), f1 = f0.add(1).mod(c.nf).toVar(), u = fract(F);
    const p = c.nf > 1 ? mix(pose(c.pose, f0), pose(c.pose, f1), u) : P, n = c.nf > 1 ? normalize(mix(pose(c.norme, f0), pose(c.norme, f1), u).mul(2).sub(1)) : (attribute('normal', 'vec3') as any);
    const gonfia = smoothstep(0.1, 0.62, vita), molla = sin(clamp(vita.sub(0.1).div(0.62), 0, 1).mul(Math.PI)).mul(0.1), schiaccia = mix(float(0.035), float(1), gonfia).add(molla);
    return { P, vid, A, B, C, D, E, guscio, lo, sp, alta, asse, vita, seme, p, n, gonfia, schiaccia };
  }
  /** mette un punto nel mondo: schiacciato e storto quando è un disegno, pieno quando è vero */
  private posto(N: any, p: any): any {
    const { P, A, B, C, asse, vita, seme, alta, schiaccia, E } = N, q = quadroU, k = this.pelle;
    const storto = vita.sub(0.15).div(0.6).clamp(0, 1).oneMinus(), trema = smoothstep(0.02, 0.2, vita).mul(smoothstep(0.85, 0.4, vita));
    const s = P.mul(2.1 / Math.max(0.6, alta)), w1 = mx_noise_float(s.add(vec3(seme.mul(37)))), w2 = mx_noise_float(s.mul(1.3).add(vec3(seme.mul(71).add(9)))), t1 = mx_noise_float(s.mul(2).add(vec3(q.mul(5.3).add(seme)))), t2 = mx_noise_float(s.mul(2).add(vec3(q.mul(7.1).add(seme.mul(3)).add(40))));
    // una mano che non sa le proporzioni, e che ogni volta ricalca un po' diverso
    const a = storto.mul(0.11 * Math.min(alta, 3)), b = trema.mul(0.06 * Math.min(alta, 3)).add(0.018 * Math.min(alta, 3)).mul(storto.mul(0.7).add(trema)), d1 = w1.mul(a).add(t1.mul(b)), d2 = w2.mul(a).add(t2.mul(b));
    const v = asse === 0 ? vec3(p.x.mul(schiaccia), p.y.add(d1.mul(smoothstep(0, 0.5, P.y))), p.z.add(d2)) : vec3(p.x.add(d2), p.y.add(d1.mul(smoothstep(0, 0.5, P.y))), p.z.mul(schiaccia));
    const m = (k.vento ? v.add(vec3(sin(tempoU.mul(1.7).add(seme.mul(20)).add(P.y.mul(0.5))), 0, sin(tempoU.mul(1.3).add(seme.mul(9))).mul(0.5)).mul(pow(clamp(P.y.div(alta), 0, 1), 1.6)).mul(k.vento).mul(E.y.add(1))) : v).toVar();
    // chi disegna esagera: lo scarabocchio è più grande del vero, e si vede da più lontano
    const h = vec4(m.mul(smoothstep(0.9, 0.35, vita).mul(0.2).add(1)), 1);
    return vec3(dot(A, h), dot(B, h), dot(C, h));
  }
  private gira(N: any, n: any): any { const { A, B, C } = N; return normalize(vec3(dot(A.xyz, n), dot(B.xyz, n), dot(C.xyz, n))); }
  /** a che altezza del fronte sta un punto della pelle: prima diventa vero dove è basso */
  private fronte(r: any, seme: any): any {
    const { c } = this, L = Math.max(...c.sp), u = r.sub(vec3(...c.lo)).div(vec3(...c.sp)), g = { su: u.y, giu: u.y.oneMinus(), testa: u.z, centro: length(u.sub(0.5)).mul(1.25) }[this.pelle.fronte ?? 'testa'];
    return mx_noise_float(r.mul(3.4 / L * 1.6).add(vec3(seme.mul(13)))).mul(0.34).add(mx_noise_float(r.mul(15 / L).add(vec3(seme.mul(5)))).mul(0.13)).add(g.mul(0.62)).add(0.19);
  }
  private soglia(vita: any): any { return mix(float(-0.06), float(1.12), clamp(vita.sub(0.36).div(0.6), 0, 1)).add(smoothstep(0.93, 1, vita).mul(0.24)).sub(smoothstep(0.38, 0.34, vita).mul(0.3)); }

  // ------------------------------------------------------------------ cartoncino
  private foglio(): THREE.BufferGeometry {
    const { lo, sp } = this.c, g = new THREE.BufferGeometry(), N = 14, p: number[] = [], u: number[] = [], ix: number[] = [], fr = this.pelle.asse === 'fronte', B = 0.06;
    for (let y = 0; y <= N; y++) for (let x = 0; x <= N; x++) { const a = x / N, b = y / N, q = (fr ? 1 - (a * (1 + 2 * B) - B) : a * (1 + 2 * B) - B), v = 1 - (b * (1 + 2 * B) - B); p.push(fr ? lo[0] + q * sp[0] : lo[0] + sp[0] / 2, lo[1] + v * sp[1], fr ? lo[2] + sp[2] / 2 : lo[2] + q * sp[2]); u.push(a, b); }
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const k = y * (N + 1) + x; ix.push(k, k + 1, k + N + 1, k + 1, k + N + 2, k + N + 1); }
    const n = p.length / 3; g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(p), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(n * 3).fill(1), 3)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(u), 2)); g.setAttribute('vid', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); g.setIndex(ix);
    return g;
  }
  private cartoncino(): THREE.Material {
    const m = new THREE.MeshBasicNodeMaterial({ side: THREE.DoubleSide, fog: false, toneMapped: false }), N = this.nodi(0), R = varying(vec3(0)) as any, V = varying(vec4(0)) as any, W = varying(vec3(0)) as any, U = attribute('uv', 'vec2') as any, orlo = ORLI[this.pelle.orlo ?? 'carta'];
    m.positionNode = Fn(() => { const { P, vita, seme, E } = N; R.assign(P); V.assign(vec4(vita, seme, E.x, 0)); const o = this.posto(N, P).toVar(); W.assign(o); return o; })();
    m.fragmentNode = Fn(() => {
      const f = this.fronte(R, V.y), s = this.soglia(V.x), dd = s.sub(f), t = texture(this.c.disegno!, U) as any;
      dd.greaterThan(0).discard(); t.a.lessThan(0.5).discard(); fitta().not().discard(); V.z.greaterThan(0.99).discard();
      const bordo = smoothstep(-0.05, -0.008, dd).mul(smoothstep(0.02, 0.2, V.x)) as any, brucia = orlo.luce ? smoothstep(-0.16, -0.05, dd).mul(0.55).mul((bordo as any).oneMinus()) : float(0);
      return vec4(mix(illumina(t.rgb, W), vec3(...orlo.c).mul(orlo.luce ? 1 : (luci.giorno as any)), bordo.mul(0.92)).mul((brucia as any).oneMinus()), 1);
    })();
    this.mat.push(m);
    return m;
  }

  // ------------------------------------------------------------------ contorno
  private contorno(): THREE.Material {
    const m = new THREE.MeshBasicNodeMaterial({ side: THREE.BackSide, fog: false, toneMapped: false }), N = this.nodi(0), R = varying(vec3(0)) as any, V = varying(vec4(0)) as any, W = varying(vec3(0)) as any;
    const sp = this.pelle.spessore ?? Math.min(0.075, 0.03 + this.c.sp[1] * 0.014);
    m.positionNode = Fn(() => {
      const { P, p, n, vita, seme, schiaccia, asse, E } = N;
      const w = mx_noise_float(P.mul(4.5).add(vec3(quadroU.mul(3.7).add(seme)))).mul(0.45).add(1).mul(sp).mul(smoothstep(1, 0.62, vita)), f = asse === 0 ? vec3(schiaccia, 1, 1) : vec3(1, 1, schiaccia);
      R.assign(P); V.assign(vec4(vita, seme, E.x, 0));
      const o = this.posto(N, p).toVar(), d = this.gira(N, normalize(n.mul(f).add(0.0001)));
      const g = o.add(d.mul(w)).toVar(); g.addAssign(normalize(g.sub(cameraPosition)).mul(0.05)); W.assign(g);
      return g;
    })();
    m.fragmentNode = Fn(() => {
      const f = this.fronte(R, V.y), s = this.soglia(V.x);
      s.greaterThan(f.sub(0.02)).discard(); fitta().not().discard(); V.z.greaterThan(0.99).discard();
      return vec4(illumina(vec3(0.0085, 0.0075, 0.0105), W), 1);
    })();
    this.mat.push(m);
    return m;
  }

  // ------------------------------------------------------------------ corpo
  private vera(gusci: number, fini: boolean): THREE.Material {
    const { c, pelle: k } = this, m = new THREE.MeshStandardNodeMaterial({ side: k.doppia || c.alfa ? THREE.DoubleSide : THREE.FrontSide, fog: false }), N = this.nodi(gusci), alta = c.sp[1];
    const R = varying(vec3(0)) as any, V = varying(vec4(0)) as any, Q = varying(vec4(0)) as any, nor = varying(vec3(0, 1, 0)) as any, U = attribute('uv', 'vec2') as any, orlo = ORLI[k.orlo ?? 'carta'];
    // il pelo è corto su zampe e muso, lungo sul resto
    const lungo = k.pelo ?? 0;
    m.positionNode = Fn(() => {
      const { P, p, n, vita, seme, guscio, E, D } = N;
      R.assign(P); V.assign(vec4(vita, seme, E.x, D.w)); Q.assign(vec4(guscio, N.vid.y, N.vid.z, E.z));
      nor.assign(this.gira(N, n));
      if (gusci) {
        const u = P.sub(N.lo).div(N.sp), corto = smoothstep(0.05, 0.5, u.y).mul(0.75).add(0.25).mul(smoothstep(0.0, 0.2, u.z).mul(0.7).add(0.3)), nudo = (k.pelati ?? []).reduce((a: any, i) => a.mul(step(0.5, abs(N.vid.z.sub(i)))), float(1)), l = guscio.mul(lungo).mul(nudo).mul(corto).mul(smoothstep(0.55, 1, vita));
        // pettinato indietro e in giù
        const v = normalize(n.add(vec3(0, -0.42, 0.5).mul(guscio).mul(0.95)));
        return this.posto(N, p.add(v.mul(l)));
      }
      return this.posto(N, p);
    })();
    const seme = V.y, vita = V.x, f = this.fronte(R, seme) as any, s = this.soglia(vita) as any, dd = s.sub(f), vero = smoothstep(-0.004, 0.012, dd) as any, guscio = Q.x;
    const cc = texture(c.colore, U) as any, xx = texture(c.rilievo, U) as any;
    // da lontano le foglie rimpiccolite diventano trasparenti e l'albero si spoglia: qui si riguadagna quello che si perde
    const lar = ((c.colore as any).image?.width ?? 1024) as number, gx = dFdx(U).mul(lar) as any, gy = dFdy(U).mul(lar) as any, liv = max(TSL.log2(max(dot(gx, gx), dot(gy, gy)).max(1e-6)).mul(0.5), 0) as any, folto = cc.a.mul((liv as any).mul(0.55).add(1)) as any;
    // --- normale: dal rilievo, con un riferimento ricavato dallo schermo
    const nn = normalize(nor) as any, dp1 = dFdx(positionWorld) as any, dp2 = dFdy(positionWorld) as any, du1 = dFdx(U) as any, du2 = dFdy(U) as any, p2 = cross(dp2, nn), p1 = cross(nn, dp1), T = p2.mul(du1.x).add(p1.mul(du2.x)), Bn = p2.mul(du1.y).add(p1.mul(du2.y)), inv = float(1).div(sqrt(max(dot(T, T), dot(Bn, Bn)).add(1e-20)));
    const rx = xx.x.mul(2).sub(1), ry = xx.y.mul(2).sub(1);
    let nw = normalize(T.mul(inv).mul(rx).sub(Bn.mul(inv).mul(ry)).add(nn.mul(sqrt(clamp(float(1).sub(rx.mul(rx)).sub(ry.mul(ry)), 0.05, 1))))) as any;
    const G = k.granaFine ?? 38, gr = fini && (k.grana ?? 0) > 0 ? (mx_noise_float(R.mul(G)) as any) : float(0);
    if (fini && k.grana) nw = normalize(nw.add(vec3(mx_noise_float(R.mul(G).add(3.7)), gr, mx_noise_float(R.mul(G).add(8.1))).mul(k.grana * 0.5)));
    // --- pelo: ogni ciuffo è una cella; più si sale coi gusci e meno ciuffi restano
    let col = cc.rgb.mul(vec3(...(k.tinta ?? [1, 1, 1]))) as any, ao = Q.y as any, ruv = xx.z as any;
    if (gusci) {
      const D2 = (k.fitto ?? 95), an = abs(nn), pr = an.y.greaterThan(max(an.x, an.z)).select(vec2(R.x, R.z.mul(0.45)), an.x.greaterThan(an.z).select(vec2(R.y, R.z.mul(0.45)), vec2(R.x, R.y.mul(0.45)))) as any, z = pr.mul(D2).add(mx_noise_float(R.mul(5)).mul(2.2)), id = floor(z), h1 = fract(sin(dot(id, vec2(127.1, 311.7))).mul(43758.5453)) as any, d = length(fract(z).sub(0.5)) as any;
      const spunta = guscio.lessThan(0.01).or(h1.mul(0.75).add(0.3).greaterThan(guscio).and(d.lessThan(mix(float(0.62), float(0.16), guscio)))) as any;
      const pelato = (k.pelati ?? []).reduce((a: any, i) => max(a, step(abs(Q.z.sub(i)), 0.4)), float(0)) as any;
      m.maskNode = spunta.and(guscio.lessThan(0.01).or(vero.greaterThan(0.6).and(pelato.lessThan(0.5))));
      const ciocche = mx_noise_float(R.mul(9).add(seme)).mul(0.16).add(1) as any;
      col = col.mul(mix(mix(float(0.42), float(1.16), pow(guscio, 0.8)), float(1), pelato)).mul(h1.mul(0.24).add(0.88)).mul(ciocche); ao = ao.mul(mix(float(0.6), float(1), guscio)); ruv = max(ruv, 0.72);
      nw = normalize(nw.add(vec3(h1.sub(0.5), 0, fract(h1.mul(17.3)).sub(0.5)).mul(0.55)));
    } else if (c.alfa) m.maskNode = mix(float(1), folto, vero).greaterThan(0.4);
    if (k.cartone) m.maskNode = c.alfa ? vero.greaterThan(0.5).and(folto.greaterThan(0.4)) : vero.greaterThan(0.5);
    const via = c.alfa ? fitta(3.4, 7.6) : fitta(); m.maskNode = m.maskNode ? (m.maskNode as any).and(via) : via;
    if (k.vetro) { const lum = dot(col, vec3(0.3, 0.59, 0.11)) as any, vv = mx_noise_float(R.mul(3.1).add(seme.mul(9))).mul(0.5).add(0.5) as any, cr = smoothstep(0.12, 0.02, abs(mx_noise_float(R.mul(2.3).add(seme.mul(5).add(4))))).mul(0.6).add(smoothstep(0.1, 0.02, abs(mx_noise_float(R.mul(5.7).add(seme.mul(3))))).mul(0.35)) as any; col = mix(mix(vec3(0.16, 0.46, 0.62), vec3(0.62, 0.86, 0.95), vv), vec3(0.95, 0.99, 1), clamp(cr, 0, 1)).mul(lum.mul(1.7).add(0.62)); ruv = mix(float(0.16), float(0.5), cr); }
    if (k.grana) { col = col.mul(gr.mul(k.grana * 0.35).add(1)); ruv = clamp(ruv.add(gr.mul(k.grana * 0.3)), 0.05, 1); }
    if (k.bagnata) { ruv = mix(ruv, ruv.mul(0.32), k.bagnata); col = col.mul(1 - k.bagnata * 0.18); }
    if (k.neve) { const su = (k.cartone ? smoothstep(0.0, 0.3, (mx_noise_float(R.mul(vec3(1.5, 2.6, 1.5)).add(seme.mul(7))) as any).add(nn.y.mul(0.12))) : smoothstep(0.42, 0.72, nw.y.mul(0.55).add(nn.y.mul(0.45)).add(mx_noise_float(R.mul(2.6)).mul(0.22)))).mul(k.neve) as any; col = mix(col, vec3(0.9, 0.94, 0.99), su); ruv = mix(ruv, float(0.62), su); ao = mix(ao, float(1), su.mul(0.4)); }
    if (k.ghiaccio) { const vista = normalize((cameraPosition as any).sub(positionWorld)) as any, fr = pow(clamp(dot(nw, vista), 0, 1).oneMinus(), 2.2) as any; col = mix(col, vec3(0.93, 0.98, 1), fr.mul(0.55 * k.ghiaccio)); ruv = ruv.mul(1 - 0.35 * k.ghiaccio); }
    m.normalNode = (cameraViewMatrix as any).mul(vec4(nw, 0)).xyz;
    m.colorNode = vec4(max(col, vec3(0.004)), 1);
    m.roughnessNode = clamp(ruv, 0.06, 1);
    m.metalnessNode = c.metallo ? (texture(c.metallo, U) as any).r : float(0);
    m.aoNode = ao;
    // --- luce del disastro sulle cose vere, e luce che passa attraverso
    let em = vec3(0) as any;
    for (let i = 0; i < LUCI; i++) { const l = (luci.p[i] as any).xyz.sub(positionWorld), dl = length(l), a = clamp(float(1).sub(dl.div((luci.p[i] as any).w)), 0, 1); em = em.add((luci.c[i] as any).mul(a.mul(a)).mul(clamp(dot(nw, l.div(dl)).mul(0.75).add(0.25), 0, 1))); }
    em = em.add(luci.lampo as any).mul(col).mul(ao.mul(0.7).add(0.3)).mul(1.5);
    // un riflesso di carta bianca da dietro l'obiettivo: chi ci viene incontro ha il muso in luce
    em = em.add(col.mul(clamp(dot(nw, normalize((cameraPosition as any).sub(positionWorld))), 0, 1)).mul(luci.giorno as any).mul(ao).mul(0.34));
    if (k.passa) { const sole = vec3(VERSO_SOLE.x, VERSO_SOLE.y, VERSO_SOLE.z); em = em.add(col.mul(clamp(dot(nw.negate(), sole), 0, 1)).mul(k.passa).mul(2.2)); }
    if (k.ghiaccio) { const vista = normalize((cameraPosition as any).sub(positionWorld)) as any, sole = vec3(VERSO_SOLE.x, VERSO_SOLE.y, VERSO_SOLE.z) as any; em = em.add(col.mul(vec3(0.5, 0.85, 1)).mul(pow(clamp(dot(vista.negate(), normalize(sole.add(nw.mul(0.5)))), 0, 1), 3).mul(0.6).add(0.34)).mul(k.ghiaccio)); }
    if (k.bagliore) em = em.add(col.mul(sin(tempoU.mul(1.6).add(seme.mul(30)).add(R.y.mul(1.4))).mul(0.3).add(0.8)).mul(k.bagliore));
    if (k.brace) {
      const cr = mx_worley_noise_float(R.mul(5.2 / Math.max(1, alta * 0.6))) as any, cr2 = mx_noise_float(R.mul(3).add(vec3(0, tempoU.mul(0.25), 0))) as any, vena = smoothstep(0.62, 0.95, cr.add(cr2.mul(0.16))).mul(smoothstep(0.15, 0.6, cr2.add(0.55))) as any, buio = smoothstep(0.35, 0.9, vena) as any;
      em = em.add(mix(vec3(0.9, 0.09, 0.01), vec3(1, 0.55, 0.14), buio).mul(vena).mul(k.brace * 5).mul(sin(tempoU.mul(3).add(R.y.mul(4))).mul(0.18).add(0.85)));
      m.colorNode = vec4(max(col, vec3(0.004)).mul(vena.mul(0.6).oneMinus()), 1);
    }
    m.emissiveNode = em;
    // --- il disegno: proiettato sul modello dalla parte da cui è stato fatto
    const uu = R.sub(vec3(...c.lo)).div(vec3(...c.sp)) as any, B = 0.06, sc = 1 / (1 + 2 * B), Y = uu.y.oneMinus().add(B).mul(sc), X = (k.asse === 'lato' ? uu.z : uu.x.oneMinus()).add(B).mul(sc), j = floor(quadroU).mul(0.0021);
    const dis = c.disegno ? (texture(c.disegno, vec2(X.add(sin(Y.mul(40).add(j.mul(900))).mul(0.0022)), Y.add(sin(X.mul(37).add(j.mul(700))).mul(0.0022)))) as any).rgb : vec3(1);
    // --- toni della pellicola solo su quello che è vero; il disegno resta carta
    const orig = (m as any).setupOutput;
    (m as any).setupOutput = function (this: unknown, b: unknown, o: any) {
      const v = saturation(pow(agxToneMapping(o.rgb, esposizione), vec3(1.12)), 1.12) as any, ombra = smoothstep(0.09, 0, dd).mul(orlo.ombra) as any;
      const reale = v.mul(ombra.oneMinus()).mul(Q.w.mul(0.75).oneMinus()) as any;
      const bordo = smoothstep(-0.05, -0.008, dd).mul(smoothstep(0.02, 0.2, vita)) as any, carta = mix(illumina(dis, positionWorld), vec3(...orlo.c).mul(orlo.luce ? 1 : (luci.giorno as any)), bordo.mul(0.92)) as any;
      const brucia = orlo.luce ? smoothstep(-0.16, -0.05, dd).mul(0.55) : float(0), carta2 = carta.mul((brucia as any).mul(bordo.oneMinus()).oneMinus()) as any;
      return orig.call(this, b, vec4(clamp(mix(carta2, reale, vero), 0, 1), 1));
    };
    if (orlo.luce) m.emissiveNode = em.add(vec3(...orlo.c).mul(smoothstep(0.07, 0.0, dd)).mul(orlo.luce * 0.8));
    this.mat.push(m);
    return m;
  }

  // ------------------------------------------------------------------ copie
  inizia(): void { this.n = 0; }
  /** `anim` = giri di animazione; `via` = 1 per toglierlo; `vento` = quanto è scosso; `bruciato` = quanto è annerito */
  metti(m: THREE.Matrix4, vita: number, anim: number, seme: number, vento = 0, bruciato = 0): void {
    if (this.n >= this.max) return;
    const d = this.dati, k = this.n++ * PASSO, e = m.elements;
    d[k] = e[0]; d[k + 1] = e[4]; d[k + 2] = e[8]; d[k + 3] = e[12]; d[k + 4] = e[1]; d[k + 5] = e[5]; d[k + 6] = e[9]; d[k + 7] = e[13]; d[k + 8] = e[2]; d[k + 9] = e[6]; d[k + 10] = e[10]; d[k + 11] = e[14];
    d[k + 12] = vita; d[k + 13] = anim; d[k + 14] = seme; d[k + 15] = 0; d[k + 16] = 0; d[k + 17] = vento; d[k + 18] = bruciato; d[k + 19] = 0;
  }
  fine(): void { for (const g of this.geo) g.instanceCount = this.n; this.gruppo.visible = this.n > 0; this.buf.clearUpdateRanges(); this.buf.addUpdateRange(0, this.n * PASSO); this.buf.needsUpdate = true; }
  libera(): void { for (const g of this.geo) g.dispose(); for (const m of this.mat) m.dispose(); }
}
export { exp, min, normalView };

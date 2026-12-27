/**
 * Da scarabocchio a vero, senza stacchi. Lontano è un cartoncino disegnato a mano; avvicinandosi trema, si gonfia, prende spessore; poi un fronte irregolare strappa
 * linee e colore e sotto c'è la materia vera. Tutte le copie della stessa cosa si disegnano in un colpo solo.
 */
import * as THREE from 'three/webgpu';
import * as TSL from 'three/tsl';
import { illumina, luci, LUCI } from '../luci';
import { esposizione, VERSO_SOLE } from './materia';
import { conPelo, LARGA_TAB, type Cosa } from './cosa';
import { crepa, grana, grane } from './grana';
const { Fn, abs, agxToneMapping, attribute, cameraPosition, cameraViewMatrix, clamp, cross, dFdx, dFdy, dot, exp, float, floor, fract, int, ivec2, length, max, min, mix, normalView, normalize, positionWorld, pow, saturation, sin, smoothstep, sqrt, step, texture, uniform, varying, vec2, vec3, vec4 } = TSL as any;

export const quadroU = uniform(0), tempoU = uniform(0);
/** a un palmo dall'obiettivo una cosa coprirebbe tutto: si dirada prima */
const fitta = (da: any = 1.8, a: any = 4.6): any => { const p = TSL.screenCoordinate as any, n = fract(fract(dot(floor(p.xy), vec2(0.06711056, 0.00583715))).mul(52.9829189)); return smoothstep(da, a, length((positionWorld as any).sub(cameraPosition))).greaterThan(n.mul(0.98).add(0.01)); };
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

// ------------------------------------------------------------------ parametri
/**
 * Quello che cambia da una cosa all'altra sta in questi numeri, non dentro ai programmi: così un bisonte e una lucertola usano lo stesso programma, e la scheda video
 * ne prepara una manciata invece di uno per ogni specie. I numeri si leggono dall'oggetto un attimo prima di disegnarlo.
 */
interface Parametri {
  lo: THREE.Vector3; sp: THREE.Vector3; grande: number; lato: number; nf: number; righe: number; versi: THREE.Vector4; vento: number; spessore: number;
  orlo: THREE.Vector3; orloLuce: number; orloSi: number; orloOmbra: number;
  tinta: THREE.Vector3; pelo: number; fitto: number; pelato: number; grana: number; granaFine: number; bagnata: number; passa: number; brace: number; braceFitta: number; neve: number; ghiaccio: number; bagliore: number; alfa: number; cartone: number; lar: number;
  colore: THREE.Texture; rilievo: THREE.Texture; disegno: THREE.Texture; pose: THREE.Texture; norme: THREE.Texture;
}
const mio = ({ object }: any): Parametri => object.userData.par as Parametri;
const num = (k: keyof Parametri): any => (uniform(0) as any).onObjectUpdate((f: any) => mio(f)[k]);
const tre = (k: keyof Parametri): any => (uniform(new THREE.Vector3()) as any).onObjectUpdate((f: any) => mio(f)[k]);
const K = {
  lo: tre('lo'), sp: tre('sp'), grande: num('grande'), lato: num('lato'), nf: num('nf'), righe: num('righe'), versi: (uniform(new THREE.Vector4()) as any).onObjectUpdate((f: any) => mio(f).versi), vento: num('vento'), spessore: num('spessore'),
  orlo: tre('orlo'), orloLuce: num('orloLuce'), orloSi: num('orloSi'), orloOmbra: num('orloOmbra'),
  tinta: tre('tinta'), pelo: num('pelo'), fitto: num('fitto'), pelato: num('pelato'), grana: num('grana'), granaFine: num('granaFine'), bagnata: num('bagnata'), passa: num('passa'), brace: num('brace'), braceFitta: num('braceFitta'), neve: num('neve'), ghiaccio: num('ghiaccio'), bagliore: num('bagliore'), alfa: num('alfa'), cartone: num('cartone'), lar: num('lar'),
};
const VERSI = { su: [1, 0, 0, 0], giu: [0, 1, 0, 0], testa: [0, 0, 1, 0], centro: [0, 0, 0, 1] } as const;
function parametri(c: Cosa, k: Pelle): Parametri {
  const o = ORLI[k.orlo ?? 'carta'], alta = c.sp[1];
  return {
    lo: new THREE.Vector3(...c.lo), sp: new THREE.Vector3(...c.sp), grande: Math.max(...c.sp), lato: k.asse === 'lato' ? 1 : 0, nf: c.nf, righe: c.righe, versi: new THREE.Vector4(...VERSI[k.fronte ?? 'testa']), vento: k.vento ?? 0, spessore: k.spessore ?? Math.min(0.075, 0.03 + alta * 0.014),
    orlo: new THREE.Vector3(...o.c), orloLuce: o.luce, orloSi: o.luce ? 1 : 0, orloOmbra: o.ombra,
    tinta: new THREE.Vector3(...(k.tinta ?? [1, 1, 1])), pelo: k.pelo ?? 0, fitto: k.fitto ?? 95, pelato: k.pelati?.[0] ?? -9, grana: k.grana ?? 0, granaFine: k.granaFine ?? 38, bagnata: k.bagnata ?? 0, passa: k.passa ?? 0, brace: k.brace ?? 0, braceFitta: 5.2 / Math.max(1, alta * 0.6), neve: k.neve ?? 0, ghiaccio: k.ghiaccio ?? 0, bagliore: k.bagliore ?? 0,
    alfa: c.alfa ? 1 : 0, cartone: k.cartone ? 1 : 0, lar: ((c.colore as any).image?.width ?? 1024) as number, colore: c.colore, rilievo: c.rilievo, disegno: c.disegno!, pose: c.pose, norme: c.norme,
  };
}
/** un'immagine diversa per ogni cosa; la prima serve solo a dire di che genere è */
const foto = (c: Cosa, k: 'colore' | 'rilievo' | 'disegno' | 'pose' | 'norme', uv: any): any => (texture(c[k]!, uv) as any).onObjectUpdate((f: any) => mio(f)[k]);

// ------------------------------------------------------------------ pezzi comuni
function nodi(c: Cosa, gusci: boolean): any {
  const P = attribute('position', 'vec3') as any, vid = attribute('vid', 'vec3') as any, A = attribute('ma', 'vec4') as any, B = attribute('mb', 'vec4') as any, C = attribute('mc', 'vec4') as any, D = attribute('md', 'vec4') as any, E = attribute('me', 'vec4') as any;
  const guscio = gusci ? (attribute('guscio', 'float') as any) : float(0), vita = D.x, fase = D.y, seme = D.z;
  const pose = (k: 'pose' | 'norme', f: any): any => { const i = vid.x, x = i.mod(LARGA_TAB), y = floor(i.div(LARGA_TAB)); return foto(c, k, ivec2(int(x), int(y.add(f.mul(K.righe))))).setSampler(false).xyz; };
  const F = fract(fase).mul(K.nf).toVar(), f0 = floor(F).mod(K.nf).toVar(), f1 = f0.add(1).mod(K.nf).toVar(), u = fract(F);
  const p = mix(pose('pose', f0), pose('pose', f1), u), n = normalize(mix(pose('norme', f0), pose('norme', f1), u).mul(2).sub(1));
  const gonfia = smoothstep(0.1, 0.62, vita), molla = sin(clamp(vita.sub(0.1).div(0.62), 0, 1).mul(Math.PI)).mul(0.1), schiaccia = mix(float(0.035), float(1), gonfia).add(molla);
  return { P, vid, A, B, C, D, E, guscio, vita, seme, p, n, schiaccia };
}
/** mette un punto nel mondo: schiacciato e storto quando è un disegno, pieno quando è vero */
function posto(N: any, p: any): any {
  const { P, A, B, C, vita, seme, schiaccia, E } = N, q = quadroU, alta = K.sp.y, basso = min(alta, 3);
  const storto = vita.sub(0.15).div(0.6).clamp(0, 1).oneMinus(), trema = smoothstep(0.02, 0.2, vita).mul(smoothstep(0.85, 0.4, vita));
  const s = P.mul(float(2.1).div(max(alta, 0.6))), w1 = grana(s.add(vec3(seme.mul(37)))), w2 = grana(s.mul(1.3).add(vec3(seme.mul(71).add(9)))), t1 = grana(s.mul(2).add(vec3(q.mul(5.3).add(seme)))), t2 = grana(s.mul(2).add(vec3(q.mul(7.1).add(seme.mul(3)).add(40))));
  // una mano che non sa le proporzioni, e che ogni volta ricalca un po' diverso
  const a = storto.mul(basso).mul(0.11), b = trema.mul(0.06).add(0.018).mul(basso).mul(storto.mul(0.7).add(trema)), d1 = w1.mul(a).add(t1.mul(b)), d2 = w2.mul(a).add(t2.mul(b));
  const v = vec3(mix(p.x.add(d2), p.x.mul(schiaccia), K.lato), p.y.add(d1.mul(smoothstep(0, 0.5, P.y))), mix(p.z.mul(schiaccia), p.z.add(d2), K.lato));
  const m = v.add(vec3(sin(tempoU.mul(1.7).add(seme.mul(20)).add(P.y.mul(0.5))), 0, sin(tempoU.mul(1.3).add(seme.mul(9))).mul(0.5)).mul(pow(clamp(P.y.div(alta), 0, 1), 1.6)).mul(K.vento).mul(E.y.add(1))).toVar();
  // chi disegna esagera: lo scarabocchio è più grande del vero, e si vede da più lontano
  const h = vec4(m.mul(smoothstep(0.9, 0.35, vita).mul(0.2).add(1)), 1);
  return vec3(dot(A, h), dot(B, h), dot(C, h));
}
const gira = (N: any, n: any): any => { const { A, B, C } = N; return normalize(vec3(dot(A.xyz, n), dot(B.xyz, n), dot(C.xyz, n))); };
/** a che altezza del fronte sta un punto della pelle: prima diventa vero dove è basso */
function fronte(r: any, seme: any): any {
  const u = r.sub(K.lo).div(K.sp), g = dot(K.versi, vec4(u.y, u.y.oneMinus(), u.z, length(u.sub(0.5)).mul(1.25)));
  return grana(r.mul(float(5.44).div(K.grande)).add(vec3(seme.mul(13)))).mul(0.34).add(grana(r.mul(float(15).div(K.grande)).add(vec3(seme.mul(5)))).mul(0.13)).add(g.mul(0.62)).add(0.19);
}
const soglia = (vita: any): any => mix(float(-0.06), float(1.12), clamp(vita.sub(0.36).div(0.6), 0, 1)).add(smoothstep(0.93, 1, vita).mul(0.24)).sub(smoothstep(0.38, 0.34, vita).mul(0.3));
/** colore dell'orlo strappato: la carta prende la luce del giorno, il resto brilla da solo */
const colOrlo = (): any => K.orlo.mul(mix(luci.giorno as any, vec3(1), K.orloSi));

// ------------------------------------------------------------------ cartoncino
function cartoncino(c: Cosa): THREE.Material {
  const m = new THREE.MeshBasicNodeMaterial({ name: 'schiera', side: THREE.DoubleSide, fog: false, toneMapped: false }), N = nodi(c, false), R = varying(vec3(0)) as any, V = varying(vec4(0)) as any, W = varying(vec3(0)) as any, U = attribute('uv', 'vec2') as any;
  m.positionNode = Fn(() => { const { P, vita, seme, E } = N; R.assign(P); V.assign(vec4(vita, seme, E.x, 0)); const o = posto(N, P).toVar(); W.assign(o); return o; })();
  m.fragmentNode = Fn(() => {
    const f = fronte(R, V.y), s = soglia(V.x), dd = s.sub(f), t = foto(c, 'disegno', U);
    dd.greaterThan(0).discard(); t.a.lessThan(0.5).discard(); fitta().not().discard(); V.z.greaterThan(0.99).discard();
    const bordo = smoothstep(-0.05, -0.008, dd).mul(smoothstep(0.02, 0.2, V.x)) as any, brucia = smoothstep(-0.16, -0.05, dd).mul(0.55).mul(bordo.oneMinus()).mul(K.orloSi) as any;
    return vec4(mix(illumina(t.rgb, W), colOrlo(), bordo.mul(0.92)).mul(brucia.oneMinus()), 1);
  })();
  return m;
}
// ------------------------------------------------------------------ contorno
function contorno(c: Cosa): THREE.Material {
  const m = new THREE.MeshBasicNodeMaterial({ name: 'schiera2', side: THREE.BackSide, fog: false, toneMapped: false }), N = nodi(c, false), R = varying(vec3(0)) as any, V = varying(vec4(0)) as any, W = varying(vec3(0)) as any;
  m.positionNode = Fn(() => {
    const { P, p, n, vita, seme, schiaccia, E } = N;
    const w = grana(P.mul(4.5).add(vec3(quadroU.mul(3.7).add(seme)))).mul(0.45).add(1).mul(K.spessore).mul(smoothstep(1, 0.62, vita)), f = mix(vec3(1, 1, schiaccia), vec3(schiaccia, 1, 1), K.lato);
    R.assign(P); V.assign(vec4(vita, seme, E.x, 0));
    const o = posto(N, p).toVar(), d = gira(N, normalize(n.mul(f).add(0.0001)));
    const g = o.add(d.mul(w)).toVar(); g.addAssign(normalize(g.sub(cameraPosition)).mul(0.05)); W.assign(g);
    return g;
  })();
  m.fragmentNode = Fn(() => {
    const f = fronte(R, V.y), s = soglia(V.x);
    s.greaterThan(f.sub(0.02)).discard(); fitta().not().discard(); V.z.greaterThan(0.99).discard();
    return vec4(illumina(vec3(0.0085, 0.0075, 0.0105), W), 1);
  })();
  return m;
}
// ------------------------------------------------------------------ corpo
/** i pochi generi di materia vera: il pelo, le foglie, e tutto il resto; più braci, neve e vetro per chi li ha */
interface Genere { gusci: boolean; foglie: boolean; brace: boolean; neve: boolean; vetro: boolean; fini: boolean; doppia: boolean }
function vera(c: Cosa, k: Genere): THREE.Material {
  const { gusci, foglie } = k, m = new THREE.MeshStandardNodeMaterial({ side: k.doppia ? THREE.DoubleSide : THREE.FrontSide, fog: false }), N = nodi(c, gusci);
  const R = varying(vec3(0)) as any, V = varying(vec4(0)) as any, Q = varying(vec4(0)) as any, nor = varying(vec3(0, 1, 0)) as any, U = attribute('uv', 'vec2') as any;
  m.positionNode = Fn(() => {
    const { P, p, n, vita, seme, guscio, E, D } = N;
    R.assign(P); V.assign(vec4(vita, seme, E.x, D.w)); Q.assign(vec4(guscio, N.vid.y, N.vid.z, E.z));
    nor.assign(gira(N, n));
    if (gusci) {
      // il pelo è corto su zampe e muso, lungo sul resto; pettinato indietro e in giù
      const u = P.sub(K.lo).div(K.sp), corto = smoothstep(0.05, 0.5, u.y).mul(0.75).add(0.25).mul(smoothstep(0.0, 0.2, u.z).mul(0.7).add(0.3)), nudo = step(0.5, abs(N.vid.z.sub(K.pelato))), l = guscio.mul(K.pelo).mul(nudo).mul(corto).mul(smoothstep(0.55, 1, vita));
      return posto(N, p.add(normalize(n.add(vec3(0, -0.42, 0.5).mul(guscio).mul(0.95))).mul(l)));
    }
    return posto(N, p);
  })();
  const seme = V.y, vita = V.x, dd = soglia(vita).sub(fronte(R, seme)) as any, vero = smoothstep(-0.004, 0.012, dd) as any, guscio = Q.x;
  const cc = foto(c, 'colore', U), xx = foto(c, 'rilievo', U);
  // --- normale: dal rilievo, con un riferimento ricavato dallo schermo
  const nn = normalize(nor) as any, dp1 = dFdx(positionWorld) as any, dp2 = dFdy(positionWorld) as any, du1 = dFdx(U) as any, du2 = dFdy(U) as any, p2 = cross(dp2, nn), p1 = cross(nn, dp1), T = p2.mul(du1.x).add(p1.mul(du2.x)), Bn = p2.mul(du1.y).add(p1.mul(du2.y)), inv = float(1).div(sqrt(max(dot(T, T), dot(Bn, Bn)).add(1e-20)));
  const rx = xx.x.mul(2).sub(1), ry = xx.y.mul(2).sub(1);
  let nw = normalize(T.mul(inv).mul(rx).sub(Bn.mul(inv).mul(ry)).add(nn.mul(sqrt(clamp(float(1).sub(rx.mul(rx)).sub(ry.mul(ry)), 0.05, 1))))) as any;
  // grana fine, per non sembrare plastica
  const conGrana = k.fini && !gusci && !foglie, gr = conGrana ? (grane(R.mul(K.granaFine)) as any) : null;
  if (gr) nw = normalize(nw.add(gr.mul(K.grana.mul(0.5))));
  let col = cc.rgb.mul(K.tinta) as any, ao = Q.y as any, ruv = xx.z as any, maschera: any;
  if (gusci) {
    // ogni ciuffo è una cella; più si sale coi gusci e meno ciuffi restano
    const an = abs(nn), pr = an.y.greaterThan(max(an.x, an.z)).select(vec2(R.x, R.z.mul(0.45)), an.x.greaterThan(an.z).select(vec2(R.y, R.z.mul(0.45)), vec2(R.x, R.y.mul(0.45)))) as any, z = pr.mul(K.fitto).add(grana(R.mul(5)).mul(2.2)), id = floor(z), h1 = fract(sin(dot(id, vec2(127.1, 311.7))).mul(43758.5453)) as any, d = length(fract(z).sub(0.5)) as any;
    const spunta = guscio.lessThan(0.01).or(h1.mul(0.75).add(0.3).greaterThan(guscio).and(d.lessThan(mix(float(0.62), float(0.16), guscio)))) as any, pelato = step(abs(Q.z.sub(K.pelato)), 0.4) as any;
    maschera = spunta.and(guscio.lessThan(0.01).or(vero.greaterThan(0.6).and(pelato.lessThan(0.5)))).and(fitta());
    const ciocche = grana(R.mul(9).add(seme)).mul(0.16).add(1) as any;
    col = col.mul(mix(mix(float(0.42), float(1.16), pow(guscio, 0.8)), float(1), pelato)).mul(h1.mul(0.24).add(0.88)).mul(ciocche); ao = ao.mul(mix(float(0.6), float(1), guscio)); ruv = max(ruv, 0.72);
    nw = normalize(nw.add(vec3(h1.sub(0.5), 0, fract(h1.mul(17.3)).sub(0.5)).mul(0.55)));
  } else if (foglie) {
    // da lontano le foglie rimpiccolite diventano trasparenti e l'albero si spoglia: qui si riguadagna quello che si perde
    const gx = dFdx(U).mul(K.lar) as any, gy = dFdy(U).mul(K.lar) as any, liv = max(TSL.log2(max(dot(gx, gx), dot(gy, gy)).max(1e-6)).mul(0.5), 0) as any, folto = cc.a.mul(liv.mul(0.55).add(1)) as any;
    maschera = mix(float(1), folto, mix(vero, float(1), K.cartone).mul(K.alfa)).greaterThan(0.4).and(vero.greaterThan(0.5).or(K.cartone.lessThan(0.5))).and(fitta(mix(float(1.8), float(3.4), K.alfa), mix(float(4.6), float(7.6), K.alfa)));
  } else maschera = fitta();
  m.maskNode = maschera;
  if (k.vetro) { const lum = dot(col, vec3(0.3, 0.59, 0.11)) as any, vv = grana(R.mul(3.1).add(seme.mul(9))).mul(0.5).add(0.5) as any, cr = smoothstep(0.12, 0.02, abs(grana(R.mul(2.3).add(seme.mul(5).add(4))))).mul(0.6).add(smoothstep(0.1, 0.02, abs(grana(R.mul(5.7).add(seme.mul(3))))).mul(0.35)) as any; col = mix(mix(vec3(0.16, 0.46, 0.62), vec3(0.62, 0.86, 0.95), vv), vec3(0.95, 0.99, 1), clamp(cr, 0, 1)).mul(lum.mul(1.7).add(0.62)); ruv = mix(float(0.16), float(0.5), cr); }
  if (gr) { col = col.mul(gr.y.mul(K.grana.mul(0.35)).add(1)); ruv = clamp(ruv.add(gr.y.mul(K.grana.mul(0.3))), 0.05, 1); }
  ruv = mix(ruv, ruv.mul(0.32), K.bagnata); col = col.mul(K.bagnata.mul(0.18).oneMinus());
  if (k.neve) { const su = (foglie ? smoothstep(0.0, 0.3, (grana(R.mul(vec3(1.5, 2.6, 1.5)).add(seme.mul(7))) as any).add(nn.y.mul(0.12))) : smoothstep(0.42, 0.72, nw.y.mul(0.55).add(nn.y.mul(0.45)).add(grana(R.mul(2.6)).mul(0.22)))).mul(K.neve) as any; col = mix(col, vec3(0.9, 0.94, 0.99), su); ruv = mix(ruv, float(0.62), su); ao = mix(ao, float(1), su.mul(0.4)); }
  const vista = normalize((cameraPosition as any).sub(positionWorld)) as any, sole = vec3(VERSO_SOLE.x, VERSO_SOLE.y, VERSO_SOLE.z) as any, frontale = clamp(dot(nw, vista), 0, 1) as any, gelo = !gusci && !foglie;
  if (gelo) { col = mix(col, vec3(0.93, 0.98, 1), pow(frontale.oneMinus(), 2.2).mul(K.ghiaccio.mul(0.55))); ruv = ruv.mul(K.ghiaccio.mul(0.35).oneMinus()); }
  m.normalNode = (cameraViewMatrix as any).mul(vec4(nw, 0)).xyz;
  m.colorNode = vec4(max(col, vec3(0.004)), 1);
  m.roughnessNode = clamp(ruv, 0.06, 1);
  m.metalnessNode = float(0);
  m.aoNode = ao;
  // --- luce del disastro sulle cose vere, e luce che passa attraverso
  let em = vec3(0) as any;
  for (let i = 0; i < LUCI; i++) { const l = (luci.p[i] as any).xyz.sub(positionWorld), dl = length(l), a = clamp(float(1).sub(dl.div((luci.p[i] as any).w)), 0, 1); em = em.add((luci.c[i] as any).mul(a.mul(a)).mul(clamp(dot(nw, l.div(dl)).mul(0.75).add(0.25), 0, 1))); }
  em = em.add(luci.lampo as any).mul(col).mul(ao.mul(0.7).add(0.3)).mul(1.5);
  // un riflesso di carta bianca da dietro l'obiettivo: chi ci viene incontro ha il muso in luce
  em = em.add(col.mul(frontale).mul(luci.giorno as any).mul(ao).mul(0.34));
  em = em.add(col.mul(clamp(dot(nw.negate(), sole), 0, 1)).mul(K.passa).mul(2.2));
  if (gelo) {
    em = em.add(col.mul(vec3(0.5, 0.85, 1)).mul(pow(clamp(dot(vista.negate(), normalize(sole.add(nw.mul(0.5)))), 0, 1), 3).mul(0.6).add(0.34)).mul(K.ghiaccio));
    em = em.add(col.mul(sin(tempoU.mul(1.6).add(seme.mul(30)).add(R.y.mul(1.4))).mul(0.3).add(0.8)).mul(K.bagliore));
  }
  if (k.brace) {
    const cr = crepa(R.mul(K.braceFitta)) as any, cr2 = grana(R.mul(3).add(vec3(0, tempoU.mul(0.25), 0))) as any, vena = smoothstep(0.62, 0.95, cr.add(cr2.mul(0.16))).mul(smoothstep(0.15, 0.6, cr2.add(0.55))) as any, buio = smoothstep(0.35, 0.9, vena) as any;
    em = em.add(mix(vec3(0.9, 0.09, 0.01), vec3(1, 0.55, 0.14), buio).mul(vena).mul(K.brace.mul(5)).mul(sin(tempoU.mul(3).add(R.y.mul(4))).mul(0.18).add(0.85)));
    m.colorNode = vec4(max(col, vec3(0.004)).mul(vena.mul(0.6).oneMinus()), 1);
  }
  m.emissiveNode = em.add(K.orlo.mul(smoothstep(0.07, 0.0, dd)).mul(K.orloLuce.mul(0.8)));
  // --- il disegno: proiettato sul modello dalla parte da cui è stato fatto
  const uu = R.sub(K.lo).div(K.sp) as any, B = 0.06, sc = 1 / (1 + 2 * B), Y = uu.y.oneMinus().add(B).mul(sc), X = mix(uu.x.oneMinus(), uu.z, K.lato).add(B).mul(sc), j = floor(quadroU).mul(0.0021);
  const dis = foto(c, 'disegno', vec2(X.add(sin(Y.mul(40).add(j.mul(900))).mul(0.0022)), Y.add(sin(X.mul(37).add(j.mul(700))).mul(0.0022)))).rgb;
  // --- toni della pellicola solo su quello che è vero; il disegno resta carta
  const orig = (m as any).setupOutput;
  (m as any).setupOutput = function (this: unknown, b: unknown, o: any) {
    const v = saturation(pow(agxToneMapping(o.rgb, esposizione), vec3(1.12)), 1.12) as any, ombra = smoothstep(0.09, 0, dd).mul(K.orloOmbra) as any;
    const reale = v.mul(ombra.oneMinus()).mul(Q.w.mul(0.75).oneMinus()) as any;
    const bordo = smoothstep(-0.05, -0.008, dd).mul(smoothstep(0.02, 0.2, vita)) as any, carta = mix(illumina(dis, positionWorld), colOrlo(), bordo.mul(0.92)) as any;
    const brucia = smoothstep(-0.16, -0.05, dd).mul(0.55).mul(K.orloSi) as any, carta2 = carta.mul(brucia.mul(bordo.oneMinus()).oneMinus()) as any;
    return orig.call(this, b, vec4(clamp(mix(carta2, reale, vero), 0, 1), 1));
  };
  return m;
}
/** i materiali già fatti, uno per genere: chi arriva dopo li trova pronti */
const fatti = new Map<string, THREE.Material>();
const uno = (nome: string, fai: () => THREE.Material): THREE.Material => { let m = fatti.get(nome); if (!m) { m = fai(); m.name = nome; fatti.set(nome, m); } return m; };

export class Schiera {
  readonly gruppo = new THREE.Group();
  private dati: Float32Array;
  private buf: THREE.InstancedInterleavedBuffer;
  private geo: THREE.InstancedBufferGeometry[] = [];
  n = 0;
  /** la scheda video ha già i suoi programmi */
  calda = false;
  constructor(readonly c: Cosa, readonly pelle: Pelle, readonly max: number, o: { gusci: number; ombre: boolean; fini: boolean }) {
    this.dati = new Float32Array(max * PASSO);
    this.buf = new THREE.InstancedInterleavedBuffer(this.dati, PASSO, 1); this.buf.setUsage(THREE.DynamicDrawUsage);
    const gusci = pelle.pelo ? o.gusci : 0, foglie = !gusci && !!(c.alfa || pelle.cartone), g: Genere = { gusci: gusci > 0, foglie, brace: !!pelle.brace, neve: !!pelle.neve, vetro: !!pelle.vetro, fini: o.fini, doppia: !gusci || !!pelle.doppia || !!c.alfa };
    const corpo = new THREE.Mesh(this.copie(gusci ? conPelo(c.geo, gusci) : c.geo), uno('vera' + JSON.stringify(g), () => vera(c, g))), bordo = new THREE.Mesh(this.copie(pelle.cartone ? this.foglio() : c.geo), pelle.cartone ? uno('cartoncino', () => cartoncino(c)) : uno('contorno', () => contorno(c)));
    corpo.castShadow = o.ombre; corpo.receiveShadow = o.ombre;
    const par = parametri(c, pelle);
    for (const m of [corpo, bordo]) { m.frustumCulled = false; m.userData.par = par; this.gruppo.add(m); }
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
  private foglio(): THREE.BufferGeometry {
    const { lo, sp } = this.c, g = new THREE.BufferGeometry(), N = 14, p: number[] = [], u: number[] = [], ix: number[] = [], fr = this.pelle.asse === 'fronte', B = 0.06;
    for (let y = 0; y <= N; y++) for (let x = 0; x <= N; x++) { const a = x / N, b = y / N, q = (fr ? 1 - (a * (1 + 2 * B) - B) : a * (1 + 2 * B) - B), v = 1 - (b * (1 + 2 * B) - B); p.push(fr ? lo[0] + q * sp[0] : lo[0] + sp[0] / 2, lo[1] + v * sp[1], fr ? lo[2] + sp[2] / 2 : lo[2] + q * sp[2]); u.push(a, b); }
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const k = y * (N + 1) + x; ix.push(k, k + 1, k + N + 1, k + 1, k + N + 2, k + N + 1); }
    const n = p.length / 3; g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(p), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(n * 3).fill(1), 3)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(u), 2)); g.setAttribute('vid', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); g.setIndex(ix);
    return g;
  }

  get immagini(): readonly THREE.Texture[] { const { colore, rilievo, disegno, pose, norme } = this.c; return [colore, rilievo, disegno!, pose, norme]; }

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
  libera(): void { for (const g of this.geo) g.dispose(); }
}
export { exp, min, normalView };

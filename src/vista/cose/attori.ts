/** Chi entra in scena: ogni cosa sul percorso riceve un corpo, preso da una riserva e restituito quando è passata. */
import * as THREE from 'three/webgpu';
import { ESITO, type Volo } from '../../gioco/volo';
import { TIPI, alteDi, avantiDi, centroDi, lungaDi, quante, spostoDi, vitaDi, LARGA, type Ostacolo, type TipoId } from '../../gioco/regole';
import { via } from '../via';

/** tutto quello che un corpo deve sapere per mettersi in posa in questo istante */
export interface Istante {
  o: Ostacolo; i: number;
  /** dove si trova: metri di percorso, metri di lato */
  m: number; x: number;
  s: number; v: number;
  /** secondi all'incontro; negativi quando è passato */
  manca: number;
  /** 0 = scarabocchio, 1 = vero */
  vita: number;
  /** com'è andata, e da quanti secondi */
  esito: number; dopo: number;
  t: number; dt: number; quadro: number;
}
export interface Attore {
  readonly gruppo: THREE.Object3D;
  /** riceve un ruolo nuovo */
  metti(o: Ostacolo): void;
  aggiorna(q: Istante): void;
  /** fuori scena */
  togli(): void;
  libera?(): void;
}
export type Fabbrica = (tipo: TipoId) => Attore | null;

const COLORI: Record<string, string> = { calamita: '#ff6a2a', animale: '#8a5a3a', natura: '#4f7d4a', persona: '#3f63c4', oggetto: '#9a8f86' };
const scatola = new THREE.BoxGeometry(1, 1, 1);
/** il corpo di chi non ha ancora un corpo: una scatola del colore della sua famiglia */
export class Grezzo implements Attore {
  readonly gruppo = new THREE.Group();
  private m: THREE.Mesh;
  constructor(tipo: TipoId) { this.m = new THREE.Mesh(scatola, new THREE.MeshBasicNodeMaterial({ name: 'attori', color: COLORI[TIPI[tipo].fam], transparent: true })); this.gruppo.add(this.m, new THREE.LineSegments(new THREE.EdgesGeometry(scatola), new THREE.LineBasicNodeMaterial({ color: '#17151a' }))); }
  metti(o: Ostacolo): void { this.gruppo.scale.set(quante(o.corsie) * LARGA * 0.86, alteDi(o), Math.min(12, lungaDi(o))); }
  aggiorna(q: Istante): void { via.matrice(q.m + Math.min(12, lungaDi(q.o)) / 2, q.x, alteDi(q.o) / 2, this.gruppo.matrix); this.gruppo.matrix.scale(new THREE.Vector3(quante(q.o.corsie) * LARGA * 0.86, alteDi(q.o), Math.min(12, lungaDi(q.o)) * (0.04 + q.vita * 0.96))); this.gruppo.matrixAutoUpdate = false; (this.m.material as THREE.Material).opacity = q.esito > ESITO.passato ? 0.15 : 0.35 + q.vita * 0.65; }
  togli(): void {}
}
interface InScena { i: number; o: Ostacolo; a: Attore; dopo: number; esito: number }
export class Attori {
  readonly gruppo = new THREE.Group();
  readonly inScena = new Map<number, InScena>();
  private riserva = new Map<TipoId, Attore[]>();
  private tutti: Attore[] = [];
  constructor(readonly fabbrica: Fabbrica) {}
  private prendi(o: Ostacolo): Attore {
    const r = this.riserva.get(o.tipo);
    const a = r?.pop() ?? this.nuovo(o.tipo);
    a.gruppo.visible = true;
    a.metti(o);
    return a;
  }
  private nuovo(t: TipoId): Attore { const a = this.fabbrica(t) ?? new Grezzo(t); this.tutti.push(a); this.gruppo.add(a.gruppo); return a; }
  /** ne prepara in anticipo, così in volo non si costruisce niente */
  scorta(t: TipoId, n: number): void { const r = this.riserva.get(t) ?? []; this.riserva.set(t, r); while (r.length < n) { const a = this.nuovo(t); a.gruppo.visible = false; r.push(a); } }
  private esce(x: InScena): void { x.a.togli(); x.a.gruppo.visible = false; const r = this.riserva.get(x.o.tipo) ?? []; r.push(x.a); this.riserva.set(x.o.tipo, r); this.inScena.delete(x.i); }
  azzera(): void { for (const x of [...this.inScena.values()]) this.esce(x); }
  /** mette tutti al loro posto; `ogni` viene chiamata per ognuno con quello che gli sta succedendo */
  aggiorna(c: Volo, s: number, t: number, dt: number, quadro: number, lontano: number, ogni?: (q: Istante) => void): void {
    const oo = c.p.ostacoli, v = Math.max(8, c.p.velocita(s));
    for (let i = Math.max(0, c.daQui - 3); i < oo.length && oo[i].m < s + lontano; i++) {
      if (this.inScena.has(i) || oo[i].m + lungaDi(oo[i]) < s - 8 || oo[i].m - s < 0) continue;
      this.inScena.set(i, { i, o: oo[i], a: this.prendi(oo[i]), dopo: 0, esito: 0 });
    }
    for (const x of this.inScena.values()) {
      const { o } = x, m = avantiDi(o, s);
      if (Math.max(m, o.m) + lungaDi(o) < s - 14) { this.esce(x); continue; }
      const e = x.i < c.daQui ? x.esito || ESITO.passato : c.esito(x.i);
      if (e !== x.esito) { x.esito = e; x.dopo = 0; }
      x.dopo += dt;
      const q: Istante = { o, i: x.i, m, x: centroDi(o.corsie) + spostoDi(o, s), s, v, manca: (o.m - s) / v, vita: vitaDi(o, s, v), esito: e, dopo: e ? x.dopo : 0, t, dt, quadro };
      x.a.aggiorna(q);
      ogni?.(q);
    }
  }
  libera(): void { for (const a of this.tutti) a.libera?.(); }
}

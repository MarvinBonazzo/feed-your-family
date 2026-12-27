/** I disegni dello sfondo: ai bordi, dietro, in aria, enormi in fondo. Stanno piantati sul percorso e si piegano con lui; quando arriva il disastro scappano, tremano, si bagnano. */
import * as THREE from 'three/webgpu';
import { Caso } from '../../gioco/caso';
import type { Percorso } from '../../gioco/volo';
import { xDi } from '../../gioco/regole';
import { Foglio } from './foglio';
import { Stuolo } from '../stuolo';
import { via } from '../via';
import { quotaSuolo } from './terreno';
import type { Dove, Lingua, Tema } from './tipi';

interface Posto { g: number; tema: number; m: number; x: number; y: number; verso: 1 | -1; fase: number; dove: Dove; scappa: number }
const FITTI: Record<Dove, readonly [passo: number, caso: number]> = { bordo: [7, 5], dietro: [13, 8], aria: [26, 16], gigante: [105, 60] };

/** le gag di un ambiente su un foglio solo, ognuna disegnata due volte perché tremi */
class Album {
  readonly tex: THREE.CanvasTexture;
  readonly stuolo: Stuolo;
  readonly celle: (readonly [number, number, number, number])[] = [];
  readonly salto: number;
  readonly scritti: boolean[] = [];
  private lavoro: (() => void)[] = [];
  constructor(readonly tema: Tema, lato: number, lingua: Lingua) {
    const n = tema.gag.length, col = Math.ceil(Math.sqrt(n * 2) / 2) * 2, righe = Math.ceil((n * 2) / col), tela = document.createElement('canvas'), par = (id: string): string => tema.parole[lingua][id] ?? id;
    tela.width = col * lato; tela.height = righe * lato; this.salto = 1 / col;
    const t = tela.getContext('2d')!, mm = lato * 0.05;
    tema.gag.forEach((g, i) => {
      const cx = ((i * 2) % col) * lato, cy = Math.floor((i * 2) / col) * lato, k = Math.min((lato - 2 * mm) / g.w, (lato - 2 * mm) / g.h), w = g.w * k, h = g.h * k, b = mm * 0.9;
      this.celle.push([(cx + (lato - w) / 2 - b) / tela.width, (cy + (lato - h) / 2 - b) / tela.height, (w + 2 * b) / tela.width, (h + 2 * b) / tela.height]);
      for (const q of [0, 1]) this.lavoro.push(() => {
        t.save(); t.beginPath(); t.rect(cx + q * lato, cy, lato, lato); t.clip(); t.translate(cx + q * lato + (lato - w) / 2, cy + (lato - h) / 2);
        // le figure lontane sono grandi: la linea deve restare quella di un pennarello
        const f = new Foglio(t, (100 * g.w) / g.h, h, Math.min(g.h, 4.6), i * 131 + q * 7 + 3, par);
        g.disegna(f); this.scritti[i] = f.scritto;
        t.restore();
      });
    });
    this.tex = new THREE.CanvasTexture(tela); this.tex.colorSpace = THREE.SRGBColorSpace; this.tex.flipY = false; this.tex.anisotropy = 4;
    this.stuolo = new Stuolo(90, this.tex, { ordine: -10, scrive: false });
  }
  prepara(ms: number): boolean { const t = performance.now(); while (this.lavoro.length) { this.lavoro.shift()!(); if (performance.now() - t > ms) return true; } this.tex.needsUpdate = true; return false; }
  libera(): void { this.stuolo.libera(); this.tex.dispose(); }
}
export class Quinte {
  readonly gruppo = new THREE.Group();
  private album = new Map<string, Album>();
  private temi: Tema[] = [];
  private posti: Posto[] = [];
  private fino: Record<Dove, number> = { bordo: 0, dietro: 0, aria: 0, gigante: 0 };
  private caso = new Caso(1);
  private mazzi = new Map<string, number[]>();
  private p = new THREE.Vector3();
  private su = new THREE.Vector3();
  private r = new THREE.Vector3();
  private u = new THREE.Vector3();
  /** quanto trema tutto, 0..1 */
  trema = 0;
  /** dove sta il disastro, in metri di percorso, e quanto spaventa: chi è vicino se la dà a gambe */
  paura: { m: number; forza: number } = { m: -999, forza: 0 };
  constructor(private lato: number, private lingua: Lingua, private rado = 1) {}
  /** i cartelli si riscrivono nell'altra lingua */
  parla(l: Lingua): void { this.lingua = l; for (const a of this.album.values()) { this.gruppo.remove(a.stuolo.mesh); a.stuolo.libera(); } this.album.clear(); this.temi.length = 0; }
  /** prepara i disegni di un ambiente; falso quando sono pronti */
  prepara(t: Tema, ms = 1e9, compila?: (o: THREE.Object3D) => void): boolean {
    let a = this.album.get(t.id);
    if (!a) { this.album.set(t.id, (a = new Album(t, this.lato, this.lingua))); this.gruppo.add(a.stuolo.mesh); if (!this.temi.includes(t)) this.temi.push(t); compila?.(a.stuolo.mesh); }
    return a.prepara(ms);
  }
  scarta(id: string): void { const a = this.album.get(id); if (!a) return; this.gruppo.remove(a.stuolo.mesh); a.libera(); this.album.delete(id); this.posti = this.posti.filter((q) => this.temi[q.tema].id !== id); }
  nuova(seme: number): void { this.caso = new Caso(seme ^ 0x5bd1e995); this.posti = []; this.fino = { bordo: 14, dietro: 20, aria: 40, gigante: 60 }; this.mazzi.clear(); this.trema = 0; this.paura.forza = 0; }
  private pesca(tema: Tema, dove: Dove): number {
    const k = `${tema.id}/${dove}`;
    let v = this.mazzi.get(k);
    if (!v?.length) { v = tema.gag.map((g, i) => [g, i] as const).filter(([g]) => g.dove === dove).map(([, i]) => i); for (let i = v.length - 1; i > 0; i--) { const j = this.caso.int(0, i); [v[i], v[j]] = [v[j], v[i]]; } this.mazzi.set(k, v); }
    return v.length ? v.pop()! : -1;
  }
  aggiorna(p: Percorso, s: number, camera: THREE.Camera, t: number, quadro: number, dt: number, lontano: number): void {
    const { caso } = this;
    for (const dove of Object.keys(FITTI) as Dove[]) while (this.fino[dove] < s + lontano) {
      const m = this.fino[dove], [passo, extra] = FITTI[dove];
      this.fino[dove] += (passo + caso.fra(0, extra)) * this.rado * (dove === 'bordo' || dove === 'dietro' ? 0.5 : 1);
      const a = p.ambiente(m); if (a === 'spazio' && dove !== 'gigante') this.fino[dove] += passo * (dove === 'aria' ? 0.6 : 0.75) * this.rado;
      const ti = this.temi.findIndex((q) => q.id === a && this.album.has(a));
      if (ti < 0) continue;
      const g = this.pesca(this.temi[ti], dove);
      if (g < 0) continue;
      const G = this.temi[ti].gag[g], [c0, c1] = p.aperte(m), l = caso.si(0.5) ? 1 : -1, orlo = Math.abs(xDi(l > 0 ? Math.max(c1, 3) : Math.min(c0, 1))) + 2.6;
      const x = dove === 'bordo' ? l * (orlo + G.w / 2 + caso.fra(0, 3.5)) : dove === 'dietro' ? l * (orlo + 9 + G.w / 2 + caso.fra(0, 12)) : dove === 'gigante' ? l * (46 + caso.fra(0, 22)) : l * caso.fra(8, 26);
      const vuoto = this.temi[ti].suolo === 'nuvole' || this.temi[ti].suolo === 'vuoto';
      const y = dove === 'aria' ? caso.fra(8, 17) : vuoto ? (dove === 'gigante' ? caso.fra(-14, 10) : caso.fra(-4, 5)) : -999;
      this.posti.push({ g, tema: ti, m, x, y, verso: caso.si(0.5) ? 1 : -1, fase: caso.n(), dove, scappa: 0 });
    }
    this.posti = this.posti.filter((q) => q.m > s - 10);
    for (const a of this.album.values()) a.stuolo.inizia();
    // dal più lontano al più vicino, così chi sta davanti copre
    this.posti.sort((a, b) => b.m - a.m);
    const e = camera.matrixWorld.elements;
    this.r.set(e[0], e[1], e[2]); this.u.set(e[4], e[5], e[6]);
    for (const q of this.posti) {
      const tm = this.temi[q.tema], al = this.album.get(tm.id);
      if (!al) continue;
      const G = tm.gag[q.g], d = q.m - s, f = q.fase * 6.283, w = t * 2.6 + f, [u, v, du, dv] = al.celle[q.g];
      const vicino = Math.max(0, 1 - Math.abs(q.m - this.paura.m) / 60) * this.paura.forza;
      if (q.dove !== 'gigante') q.scappa += vicino * dt * 5;
      const scatti = (z: number, n: number): number => Math.floor(z * n) / n;
      const rot = (G.moto === 'dondola' ? Math.sin(scatti(w, 3)) * 0.09 : G.moto === 'gira' ? scatti(t * 1.7 + f, 4) : 0) + Math.sin(quadro * 2.1 + f) * 0.05 * (this.trema + vicino), salto = (G.moto === 'salta' ? Math.abs(Math.sin(scatti(w, 4))) * 0.32 : 0) + Math.abs(Math.sin(t * 13 + f)) * 0.5 * Math.min(1, vicino * 1.5) + Math.abs(Math.sin(quadro * 1.7 + f)) * 0.25 * this.trema, k = G.moto === 'pulsa' ? 1 + Math.sin(scatti(w, 4)) * 0.05 : 1;
      const x = q.x + (G.moto === 'passeggia' ? Math.sin(t * 0.55 + f) * 1.3 : 0) + Math.sign(q.x) * q.scappa, y = q.y > -900 ? q.y : quotaSuolo(x, q.m, via.stretto(q.m)) - 0.2, h = G.h * k * 1.1, l = G.w * k * 1.1;
      via.punto(q.m, x, y + salto + h * 0.46, this.p);
      via.punto(q.m, x, y + salto + h * 0.46 + 1, this.su).sub(this.p);
      const inc = Math.atan2(-this.su.dot(this.r), this.su.dot(this.u));
      const lim = q.dove === 'gigante' ? lontano : lontano * 0.92, nasce = Math.min(1, Math.max(0, (lim - d) / 26)), via2 = Math.min(1, Math.max(0, (d + 7) / 5));
      al.stuolo.metti(this.p.x, this.p.y, this.p.z, al.scritti[q.g] ? l : q.verso * l, h, inc + rot, u + (quadro % 2) * al.salto, v, du, dv, 1, 1, 1, nasce * via2 * (q.dove === 'gigante' ? 0.8 : 0.96));
    }
    for (const a of this.album.values()) a.stuolo.fine();
  }
  libera(): void { for (const a of this.album.values()) a.libera(); this.album.clear(); }
}

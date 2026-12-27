/** I vestiti disegnati: ogni capo colora le sue zone su un foglio unico, che poi si appoggia sull'omino. */
import * as THREE from 'three/webgpu';
import { Penna, type P } from '../penna';
import type { Attrezzi } from '../omino';
import type { Disegno } from '../schizzi';

export type Sesso = 'm' | 'f';
export interface Zona { u0: number; v0: number; u1: number; v1: number }
const LATO = 1024, RETTI = {
  bustoD: [0, 0, 256, 256], bustoA: [256, 0, 256, 256], manicaS: [512, 0, 96, 256], manicaD: [608, 0, 96, 256], gambaS: [704, 0, 128, 256], gambaD: [832, 0, 128, 256],
  bacinoD: [0, 256, 192, 128], bacinoA: [192, 256, 192, 128], scarpa: [384, 256, 96, 128], scarpaSu: [480, 256, 96, 64], gonnaD: [0, 384, 256, 256], gonnaA: [256, 384, 256, 256], mantello: [512, 384, 256, 288], extra: [768, 384, 256, 256], bianco: [1000, 1000, 20, 20],
} as const;
export type ZonaId = keyof typeof RETTI;
export const ZONE = Object.fromEntries(Object.entries(RETTI).map(([k, [x, y, w, h]]) => [k, { u0: (x + 3) / LATO, v0: (y + 3) / LATO, u1: (x + w - 3) / LATO, v1: (y + h - 3) / LATO }])) as Record<ZonaId, Zona>;

/** La sagoma: misure in metri. Quello che manca non si disegna. */
export interface Forme {
  /** `lunga`: quanto scende sotto al bacino; negativa se finisce prima */
  busto?: { spalle: number; fianco: number; vita: number; orlo: number; lunga: number; collo?: string };
  /** `lunga`: 1 = fino al polso */
  manica?: { su: number; giu: number; lunga: number };
  gamba?: { su: number; giu: number; lunga: number };
  bacino?: { largo: number; su: number; giu: number };
  /** `balze`: tinte dei piani di tulle, dal più basso */
  gonna?: { lunga: number; svasa: number; balze?: readonly string[] };
  /** `modello`: la sagoma, quando non è una scarpa qualunque; `tinta`: laccetti, orecchie, ruote */
  scarpa?: { largo: number; alta: number; suola: number; colSuola: string; modello?: Modello; tinta?: string };
  /** orlo che fa capire la stoffa: ciuffi di pelo o salsicciotti di piuma */
  bordo?: 'pelo' | 'gonfio';
  /** colore dei ciuffi in fondo a orlo e maniche */
  tintaBordo?: string;
}
export type Modello = 'ciabatta' | 'ballerina' | 'zeppa' | 'rotelle' | 'cowboy' | 'clown' | 'coniglio' | 'unicorno' | 'stivale' | 'anfibio';
export type Parte = 'cappello' | 'giacca' | 'maglia' | 'pantaloni' | 'scarpe' | 'mutande' | 'gadget';
/** dove sta un gadget: se ne porta uno per posto */
export type Posto = 'viso' | 'schiena' | 'scia' | 'passi' | 'festa';
export type Festa = 'robot' | 'capriola';
export type Dipinge = (zona: ZonaId, come: (p: Penna, w: number, h: number) => void) => void;
export interface CapoVestito {
  id: string;
  parte: Parte;
  forme?: Forme;
  dipingi?: (z: Dipinge) => void;
  /** cappelli */
  testa?: (a: Attrezzi) => void;
  /** cappello che chiude tutta la testa: la faccia si vede dal vetro */
  visiera?: boolean;
  /** gadget */
  posto?: Posto;
  viso?: (a: Attrezzi) => void;
  schiena?: 'zaino' | 'mantello' | 'ali' | 'chitarra';
  disegno?: Disegno;
  festa?: Festa;
}
export interface Aspetto { sesso: Sesso; texture: THREE.Texture; forme: Forme; capelli?: (a: Attrezzi) => void; cappello?: (a: Attrezzi) => void; copre?: boolean; visiera?: boolean; viso?: (a: Attrezzi) => void; schiena?: CapoVestito['schiena']; scia?: Disegno; passi?: Disegno; festa?: Festa }

/** Tinta di pennarello: piatta, con qualche passata più scura e i segni della punta. */
export function tinta(p: Penna, w: number, h: number, c: string, o: { righe?: number; angolo?: number } = {}): void {
  p.pieno([[-4, -4], [w + 4, -4], [w + 4, h + 4], [-4, h + 4]], c);
  const t = p.t;
  t.save();
  t.globalCompositeOperation = 'multiply';
  p.colora([[-8, -8], [w + 8, -8], [w + 8, h + 8], [-8, h + 8]], '#8f8a9c', { w: 17, fitto: o.righe ?? 1.5, alfa: 0.16, angolo: o.angolo ?? -1.1, fuori: 0 });
  t.restore();
}
/** cappelli da cui i capelli spuntano comunque */
const APERTI = new Set(['m_c_corona', 'f_c_fiori', 'f_c_gatta', 'f_c_tiara']);
/** Mette insieme i capi, dal più interno al più esterno. */
export class Guardaroba {
  readonly tela: HTMLCanvasElement;
  readonly texture: THREE.CanvasTexture;
  constructor(lato = LATO) {
    this.tela = document.createElement('canvas');
    this.tela.width = this.tela.height = lato;
    this.texture = new THREE.CanvasTexture(this.tela);
    this.texture.flipY = false;
    this.texture.colorSpace = THREE.SRGBColorSpace;
    this.texture.anisotropy = 4;
    this.texture.generateMipmaps = true;
  }
  vesti(sesso: Sesso, capi: readonly CapoVestito[], capelli?: (a: Attrezzi) => void): Aspetto {
    const t = this.tela.getContext('2d')!, forme: Forme = {};
    const k = this.tela.width / LATO;
    t.setTransform(k, 0, 0, k, 0, 0);
    t.globalAlpha = 1;
    t.fillStyle = '#fff';
    t.fillRect(0, 0, LATO, LATO);
    let cappello: Aspetto['cappello'], copre = false, visiera = false, n = 1;
    const g: Partial<Aspetto> = {};
    for (const c of capi) {
      Object.assign(forme, c.forme);
      if (c.testa) { cappello = c.testa; copre = !APERTI.has(c.id); visiera = !!c.visiera; }
      if (c.viso) g.viso = c.viso;
      if (c.schiena) g.schiena = c.schiena;
      if (c.posto === 'scia') g.scia = c.disegno;
      if (c.posto === 'passi') g.passi = c.disegno;
      if (c.festa) g.festa = c.festa;
      c.dipingi?.((zona, come) => {
        const [x, y, w, h] = RETTI[zona];
        t.save();
        t.beginPath();
        t.rect(x, y, w, h);
        t.clip();
        t.translate(x, y);
        come(new Penna(t, (n++ * 7919 + zona.length * 31) | 0, 6), w, h);
        t.restore();
      });
    }
    this.texture.needsUpdate = true;
    return { sesso, texture: this.texture, forme, capelli, cappello, copre, visiera, ...g };
  }
  libera(): void { this.texture.dispose(); }
}
export type { P, Penna };

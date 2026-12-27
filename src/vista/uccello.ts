/**
 * L'uccello: una V, due colpi di pennarello. Tutto quello che prova lo dice con le ali: si piegano, spingono, tremano, si chiudono. Le acrobazie sono solo da
 * vedere: chi conta gli urti non ne sa niente.
 */
import * as THREE from 'three/webgpu';
import { Tratti, tinta, type V3 } from './tratti';

const { sin, cos, PI, exp, min, max, abs, sign } = Math;
const liscio = (u: number): number => (u <= 0 ? 0 : u >= 1 ? 1 : u * u * (3 - 2 * u));
export interface Aspetto {
  colore: string; spessore: number;
  /** come è fatta la linea */
  tratto: 'pieno' | 'doppio' | 'gesso' | 'neon' | 'punti' | 'arcobaleno';
  /** modo di battere le ali */
  battito: 'normale' | 'nervoso' | 'aquila' | 'colibri' | 'farfalla' | 'stanco';
  scia: string;
}
export const ASPETTO: Aspetto = { colore: '#141217', spessore: 0.135, tratto: 'pieno', battito: 'normale', scia: 'base' };

/** Le acrobazie: come girano il corpo (radianti attorno ad avanti, di lato, in alto), quanto si sposta di lato e in alto il disegno, quanto si chiudono le ali. */
export interface Posa { gira: number; becca: number; volta: number; dx: number; dy: number; dz: number; chiuse: number; batti: number }
type Acro = { dura: number; fa(u: number, lato: number, p: Posa): void };
const giro = (u: number): number => liscio(u) * PI * 2;
export const ACROBAZIE = {
  avvitamento: { dura: 0.55, fa: (u, l, p) => { p.gira = -l * giro(u); p.chiuse = sin(u * PI) * 0.75; } },
  doppioAvvitamento: { dura: 0.8, fa: (u, l, p) => { p.gira = -l * giro(u) * 2; p.chiuse = sin(u * PI) * 0.95; p.dz = -sin(u * PI) * 0.5; } },
  giroDellaMorte: { dura: 0.85, fa: (u, _l, p) => { const a = giro(u); p.becca = a; p.dy = (1 - cos(a)) * 0.62; p.dz = -sin(a) * 0.55; p.batti = 0.2; } },
  coltello: { dura: 0.6, fa: (u, l, p) => { p.gira = -l * sin(u * PI) * PI * 0.5; p.batti = 0.1; p.dx = l * sin(u * PI) * 0.12; } },
  picchiata: { dura: 0.7, fa: (u, l, p) => { const s = sin(u * PI); p.becca = -s * 1.05; p.dy = -s * 0.75; p.chiuse = s * 0.85; p.gira = -l * s * 0.4; } },
  giravolta: { dura: 0.7, fa: (u, l, p) => { p.volta = l * giro(u); p.gira = -l * sin(u * PI) * 0.7; p.dy = sin(u * PI) * 0.25; } },
  capriola: { dura: 0.62, fa: (u, _l, p) => { p.becca = -giro(u); p.chiuse = sin(u * PI) * 0.6; p.dy = sin(u * PI) * 0.35; } },
  cavatappi: { dura: 0.95, fa: (u, l, p) => { const a = giro(u); p.gira = -l * a * 2; p.dx = l * sin(a) * 0.42; p.dy = (1 - cos(a)) * 0.34; p.chiuse = sin(u * PI) * 0.5; } },
  fogliaMorta: { dura: 0.9, fa: (u, l, p) => { p.gira = -l * sin(u * PI * 3) * 1.1 * (1 - u); p.dy = -sin(u * PI) * 0.45; p.batti = 0.05; } },
  impennata: { dura: 0.72, fa: (u, l, p) => { const s = sin(u * PI); p.becca = s * 1.15; p.dy = s * 0.85; p.gira = -l * sin(u * PI * 2) * 0.5; p.batti = 1.8; } },
  schiena: { dura: 0.95, fa: (u, l, p) => { const s = liscio(min(1, u * 3)) - liscio(max(0, u * 3 - 2)); p.gira = -l * PI * s; p.batti = 0.5; p.dy = -s * 0.2; } },
  fionda: { dura: 0.5, fa: (u, l, p) => { p.dz = -sin(u * PI) * 0.95; p.chiuse = sin(u * PI) * 1; p.gira = -l * sin(u * PI) * 0.8; } },
} as const satisfies Record<string, Acro>;
export type Acrobazia = keyof typeof ACROBAZIE;
export const TUTTE_LE_ACROBAZIE = Object.keys(ACROBAZIE) as Acrobazia[];

/** cosa gli è appena successo: bruciacchiato, zuppo, gelato, elettrizzato */
export type Guaio = '' | 'botta' | 'fuoco' | 'acqua' | 'gelo' | 'scossa';

export interface Misure { /** dove finiscono le ali e dov'è il petto, nello spazio della scena */ punte: [V3, V3]; petto: V3; becco: V3; coda: V3; zampe: V3 }

export class Uccello {
  aspetto: Aspetto;
  /** fase del battito */
  fase = 0;
  private acro: Acrobazia | '' = '';
  private tAcro = 0;
  private latoAcro = 1;
  private ultime: Acrobazia[] = [];
  private inclina = 0;
  private vx = 0;
  private xPrima = 0;
  private slancio = 0;
  private becca = 0;
  guaio: Guaio = '';
  tGuaio = 0;
  /** 0..1: fatica e paura, dalla vita rimasta */
  fatica = 0;
  orgoglio = 0;
  /** 1 = guarda chi lo guarda; per il nido e i menu */
  girato = 0;
  /** nido: bocca aperta o chiusa */
  apre = 0;
  scala = 1.14;
  /** 1 = seduto: le ali stanno su, appena socchiuse */
  posato = 0;
  /** quanto sono grandi occhi e becco: i piccoli sono quasi solo quello */
  faccia = 1;
  /** nido: quanto si allunga il collo, e a che punto è il boccone che scende (sotto zero = nessun boccone) */
  collo = 0;
  boccone = -1;
  readonly m = new THREE.Matrix4();
  /** le due ali, cinque punti l'una: chi cuce i vestiti parte da qui */
  ali: [V3[], V3[]] = [[], []];
  readonly misure: Misure = { punte: [[0, 0, 0], [0, 0, 0]], petto: [0, 0, 0], becco: [0, 0, 0], coda: [0, 0, 0], zampe: [0, 0, 0] };
  private e = new THREE.Euler();
  private qv = new THREE.Vector3();
  private v0 = new THREE.Vector3();
  constructor(a: Partial<Aspetto> = {}) { this.aspetto = { ...ASPETTO, ...a }; }

  azzera(x = 0): void { this.xPrima = x; this.vx = this.inclina = this.slancio = this.becca = 0; this.acro = ''; this.guaio = ''; this.tGuaio = 0; this.orgoglio = 0; this.fatica = 0; this.girato = this.apre = this.posato = 0; this.scala = 1.14; this.faccia = 1; }
  get inAcrobazia(): Acrobazia | '' { return this.acro; }
  /** una spinta d'ali: a ogni cambio di corsia */
  spinta(f = 1): void { this.slancio = max(this.slancio, f); }
  /** sceglie l'acrobazia: più si schiva tardi più è spettacolare; mai la stessa due volte di fila */
  esegui(lato: number, quanto: number, quale?: Acrobazia | null): Acrobazia {
    const v: Acrobazia[] = quale ? [quale] : quanto > 1.55 ? ['cavatappi', 'giroDellaMorte', 'doppioAvvitamento', 'schiena'] : quanto > 1.2 ? ['avvitamento', 'capriola', 'giravolta', 'impennata', 'giroDellaMorte'] : ['coltello', 'picchiata', 'fogliaMorta', 'fionda', 'avvitamento', 'impennata'];
    const c = v.filter((a) => !this.ultime.includes(a)), a = (c.length ? c : v)[Math.floor(Math.random() * (c.length || v.length))];
    this.ultime.push(a); if (this.ultime.length > 3) this.ultime.shift();
    this.acro = a; this.tAcro = 0; this.latoAcro = lato || 1;
    return a;
  }
  colpito(g: Guaio): void { this.guaio = g; this.tGuaio = 1.6; this.acro = ''; this.slancio = 1; }

  /**
   * `x`, `y` = dove sta chi vola nel riferimento del percorso; `v` = velocità. Aggiorna il movimento.
   */
  muovi(x: number, v: number, dt: number, sale = 0): void {
    const k = (a: number, b: number, f: number): number => a + (b - a) * (1 - exp(-f * dt));
    if (dt > 0) this.vx = k(this.vx, (x - this.xPrima) / dt, 22);
    this.xPrima = x;
    this.inclina = k(this.inclina, max(-1.1, min(1.1, this.vx * 0.075)), 13);
    this.slancio = max(0, this.slancio - dt * 2.6);
    this.becca = k(this.becca, sale, 5);
    this.orgoglio = max(0, this.orgoglio - dt * 0.7);
    this.tGuaio = max(0, this.tGuaio - dt);
    if (this.tGuaio === 0) this.guaio = '';
    if (this.acro && (this.tAcro += dt / ACROBAZIE[this.acro].dura) >= 1) this.acro = '';
    const b = this.aspetto.battito, base = { normale: 2.3, nervoso: 4.4, aquila: 1.1, colibri: 9, farfalla: 1.7, stanco: 1.5 }[b];
    this.fase += dt * (base + this.slancio * 5 + this.fatica * 1.2 + (v - 15) * 0.05 + (this.guaio ? 4 : 0));
  }
  /**
   * Disegna. `base` = dove sta (matrice del punto del percorso), `t` = tempo per i tremori.
   */
  /** Accartocciato: la V si appallottola in uno scarabocchio e plana via dondolando. `u` = secondi da quando è successo. */
  palla(p: Tratti, base: THREE.Matrix4, u: number): void {
    const k = liscio(u / 0.42), v = max(0, u - 0.34), r = 0.86 - 0.36 * k, S = this.scala, dx = sin(v * 2.6) * 1.5 * min(1, v), dy = -v * 0.55 + abs(sin(v * 2.6)) * 0.34 * min(1, v), dz = -v * 3.4, g = v * 3.1, colore = this.aspetto.colore, pp: V3[] = [], n = 46;
    this.m.copy(base);
    const q = (x: number, y: number, z: number): V3 => { const a = x * cos(g) - y * sin(g), b = x * sin(g) + y * cos(g); this.v0.set((a + dx) * S, (b + dy) * S, (z + dz) * S).applyMatrix4(base); return [this.v0.x, this.v0.y, this.v0.z]; };
    // dalla V alla palla: ogni punto della linea va a finire in un punto del gomitolo
    for (let i = 0; i < n; i++) {
      const w = i / (n - 1), a = w * 2 - 1, vx = a * 1.05, vy = abs(a) < 0.6 ? abs(a) * 0.52 : 0.31 - (abs(a) - 0.6) * 0.5, h = i * 2.399, c = 1 - 2 * ((i * 0.618) % 1), o = Math.sqrt(1 - c * c), j = r * (0.82 + 0.3 * sin(i * 7.3));
      pp.push(q(vx + (cos(h) * o * j - vx) * k, vy + (sin(h) * o * j - vy) * k, c * j * k));
    }
    if (k > 0.35) {
      // un foglio accartocciato: facce chiare e scure attorno a qualche spigolo, il bordo a punte, le righe del quaderno spezzate
      const al = liscio((k - 0.35) / 0.4), R = r * 1.12, NB = 13, fuori = (i: number): V3 => { const a = (i / NB) * 6.283, j = R * (0.9 + 0.2 * abs(sin(i * 4.7 + 1)) - (i % 3 === 0 ? 0.14 : 0)); return [cos(a) * j, sin(a) * j, 0]; }, dentro = (i: number): V3 => { const a = (i / 6) * 6.283 + 0.5, j = R * (0.42 + 0.13 * sin(i * 3.1)); return [cos(a) * j, sin(a) * j, 0]; };
      const Q3 = (v: V3): V3 => q(v[0], v[1], 0.02), TONI = ['#ffffff', '#e6e2d8', '#f6f3ea', '#d3cec4', '#fbf9f2', '#dedad0', '#c9c4bb'];
      p.piena(Array.from({ length: NB }, (_, i) => Q3(fuori(i))), '#f1ede3', { alfa: al, avanti: 0.01 });
      for (let i = 0; i < NB; i++) { const a = fuori(i), b = fuori((i + 1) % NB), j = Math.round((i / NB) * 6) % 6; p.piena([Q3(a), Q3(b), Q3(dentro(j))], TONI[(i * 3) % 7], { alfa: al, avanti: 0.015 }); }
      for (let i = 0; i < 6; i++) p.piena([Q3(dentro(i)), Q3(dentro((i + 1) % 6)), Q3([R * 0.07, -R * 0.05, 0])], TONI[(i * 2 + 1) % 7], { alfa: al, avanti: 0.02 });
      for (let i = 0; i < 6; i++) { const d = dentro(i), f = fuori(Math.round((i / 6) * NB) % NB); p.linea([Q3(f), Q3(d), Q3(dentro((i + 1) % 6))], 0.022 * S, '#8f8a84', { alfa: al * 0.9, avanti: 0.035, morbida: false }); if (i % 2) p.linea([Q3(d), Q3([R * 0.07, -R * 0.05, 0])], 0.02 * S, '#8f8a84', { alfa: al * 0.8, avanti: 0.035, morbida: false }); }
      for (let i = 0; i < 4; i++) { const y = R * (-0.55 + i * 0.34); p.linea([Q3([-R * 0.62, y, 0]), Q3([-R * 0.15, y + R * 0.12, 0])], 0.018 * S, '#8fb7de', { alfa: al * 0.8, avanti: 0.03, morbida: false }); p.linea([Q3([R * 0.12, y - R * 0.05, 0]), Q3([R * 0.6, y + R * 0.09, 0])], 0.018 * S, '#8fb7de', { alfa: al * 0.8, avanti: 0.03, morbida: false }); }
      p.linea([...Array.from({ length: NB }, (_, i) => Q3(fuori(i))), Q3(fuori(0))], 0.055 * S, colore, { alfa: al, avanti: 0.045, morbida: false });
      // quello che resta del disegno: un pezzo di V che spunta dalle pieghe
      p.linea([Q3([-R * 0.5, R * 0.42, 0]), Q3([-R * 0.2, R * 0.02, 0]), Q3([R * 0.02, -R * 0.22, 0])], this.aspetto.spessore * S * 0.8, colore, { alfa: al, avanti: 0.05 }); p.linea([Q3([R * 0.14, -R * 0.1, 0]), Q3([R * 0.34, R * 0.2, 0]), Q3([R * 0.62, R * 0.24, 0])], this.aspetto.spessore * S * 0.7, colore, { alfa: al, avanti: 0.05 });
    }
    if (k < 0.8) p.linea(pp, (w) => this.aspetto.spessore * S * (1 - k * 0.62) * (0.75 + 0.25 * sin(w * 40)), colore, { alfa: 1 - liscio((k - 0.4) / 0.4), avanti: 0.06, morbida: k < 0.5, orlo: k < 0.4 ? 0.06 * S : undefined });
    // la riga del suo volo, tratteggiata
    if (v > 0.15) for (let i = 1; i < 9; i++) { const b = v - i * 0.13; if (b < 0) break; const f = (z: number): V3 => { this.v0.set(sin(z * 2.6) * 1.5 * min(1, z) * S, (-z * 0.55 + abs(sin(z * 2.6)) * 0.34 * min(1, z)) * S, -z * 3.4 * S).applyMatrix4(base); return [this.v0.x, this.v0.y, this.v0.z]; }; p.linea([f(b), f(b + 0.06)], 0.045 * S, '#8d8798', { alfa: 0.8 - i * 0.08, morbida: false }); }
    this.misure.petto = q(0, 0, 0);
  }
  disegna(p: Tratti, base: THREE.Matrix4, t: number, o: { alfa?: number; orlo?: number } = {}): void {
    const a = this.aspetto, q: Posa = { gira: 0, becca: 0, volta: 0, dx: 0, dy: 0, dz: 0, chiuse: 0, batti: 1 };
    if (this.acro) (ACROBAZIE[this.acro] as Acro).fa(this.tAcro, this.latoAcro, q);
    const f = this.fase * PI * 2, forte = q.batti * (0.62 + this.slancio * 0.5 + this.orgoglio * 0.35) * (a.battito === 'colibri' ? 0.7 : a.battito === 'aquila' ? 1.25 : 1) * (a.battito === 'farfalla' ? 1.35 : 1) * (1 - this.posato * 0.8);
    // giù veloce, su lento: è la spinta che lo tiene in aria
    const w = sin(f) * 0.72 + sin(f * 2 + 0.7) * 0.2, su = w * forte, punta = sin(f - 1.05) * 0.78 * forte + sin(f * 2 - 0.6) * 0.14 * forte;
    const brivido = this.guaio === 'gelo' || this.guaio === 'scossa' ? 0.07 : this.fatica * 0.015;
    const tr = (n: number): number => sin(t * 61 + n * 2.3) * brivido;
    this.e.set(this.becca + q.becca, q.volta + this.girato * PI, -this.inclina * 1.05 + q.gira, 'YXZ');
    this.m.makeRotationFromEuler(this.e);
    this.m.setPosition(q.dx, q.dy - su * 0.16 + sin(t * 1.7) * 0.05, q.dz);
    this.m.premultiply(base);
    const S = this.scala; const P = (x: number, y: number, z: number): V3 => { this.qv.set(x * S, y * S, z * S).applyMatrix4(this.m); return [this.qv.x, this.qv.y, this.qv.z]; };
    const c = 1 - q.chiuse * 0.72, gela = this.guaio === 'gelo' ? 0.5 : 1;
    // un'ala: spalla, gomito, polso, punta. Il braccio spinge, la punta arriva dopo
    const ala = (l: number): V3[] => {
      const w1 = this.posato, a1 = 0.42 + w1 * 0.42 + su * 0.75 * gela, a2 = -0.12 + w1 * 0.75 + punta * 0.95 * gela, a3 = -0.42 + w1 * 0.7 + punta * 1.25 * gela, r1 = 0.4, r2 = 0.42, r3 = 0.34;
      const x1 = cos(a1) * r1 * c, y1 = sin(a1) * r1, x2 = x1 + cos(a2) * r2 * c, y2 = y1 + sin(a2) * r2, x3 = x2 + cos(a3) * r3 * c, y3 = y2 + sin(a3) * r3, z = q.chiuse;
      const g = this.tGuaio > 0.95 ? min(1, (this.tGuaio - 0.95) / 0.3) * (this.tGuaio > 1.52 ? (1.6 - this.tGuaio) / 0.08 : 1) : 0, Z = (x: number, y: number, z: number, i: number): V3 => P(l * x * (1 - 0.42 * g), y * (1 - 0.7 * g) + (i % 2 ? 0.3 : -0.2) * g + 0.05 * g * sin(t * 40 + i * 2 + l), z);
      return [P(0, tr(1), 0), Z(x1 * 0.55, y1 * 0.72 + tr(2), -0.03, 1), Z(x1, y1 + tr(3), -0.06 + z * 0.15, 2), Z(x2, y2 + tr(4 + l), 0.05 + z * 0.4, 3), Z(x3, y3 + tr(6 + l), 0.24 + z * 0.62, 4)];
    };
    const sx = ala(-1), dx = ala(1); this.ali = [sx, dx]; const W = a.spessore * S, al = o.alfa ?? 1, orlo = (o.orlo ?? 0.055) * S;
    const colore: V3 = this.guaio === 'gelo' ? tinta('#5aa7d6') : this.guaio === 'scossa' && sin(t * 70) > 0 ? tinta('#f4d21f') : tinta(a.colore);
    const spesso = (u: number): number => W * (a.tratto === 'gesso' ? 0.9 + 0.3 * abs(sin(u * 40)) : 1) * (0.72 + 0.62 * sin(min(1, u * 1.15 + 0.12) * PI) ** 0.6 - u * 0.28);
    // dopo un colpo le ali si stropicciano a fisarmonica, poi si stirano di scatto
    const linea = (pp: V3[], n: number): void => {
      if (a.tratto === 'arcobaleno') { ['#e8483f', '#f2b632', '#3aa66a', '#3d7fd6'].forEach((cc, i) => p.linea(pp.map((v) => [v[0], v[1] + (i - 1.5) * W * 0.42, v[2]] as V3), W * 0.5, cc, { alfa: al, orlo: i === 0 || i === 3 ? orlo : 0, trema: 0.1, seme: n + i })); return; }
      if (a.tratto === 'punti') { const q2 = Tratti.morbida(pp, 4); for (let i = 0; i + 1 < q2.length; i += 2) p.linea([q2[i], q2[i + 1]], W * 1.15, colore, { alfa: al, orlo, seme: n + i, morbida: false }); return; }
      if (a.tratto === 'neon') p.linea(pp, (u) => spesso(u) * 2.6, colore, { alfa: 0.25 * al, avanti: -0.05 });
      p.linea(pp, spesso, a.tratto === 'neon' ? '#ffffff' : colore, { alfa: al, orlo: a.tratto === 'neon' ? 0 : orlo, trema: 0.13, seme: n });
      if (a.tratto === 'doppio') p.linea(pp.map((v) => [v[0] + 0.03, v[1] + W * 0.75, v[2]] as V3), (u) => spesso(u) * 0.35, colore, { alfa: al, avanti: 0.02, seme: n + 5 });
    };
    linea(sx, 1); linea(dx, 2);
    // il petto, dove le due linee si incontrano: un nodo di inchiostro, e un becco che si vede quando si gira
    const petto = P(0, tr(1), 0), becco = P(0, -0.02, -0.26), coda = P(0, -0.05, 0.22);
    if (this.collo > 0.02) {
      const cc = this.collo, giu = [0, 0.25, 0.5, 0.75, 1].map((u) => P(sin(t * 5 + u * 4) * 0.035 * u * (1 - u) * 4, -u * cc, 0.02 + u * 0.05)), b = this.boccone;
      p.linea(giu, (u) => W * (1.05 + u * 0.9 + (b >= 0 ? 1.7 * exp(-((u - b) ** 2) / 0.018) : 0)), colore, { alfa: al, orlo, avanti: -0.02, seme: 9 });
    }
    p.linea([P(0, 0.02, 0.05), P(0, -0.015, -0.1)], W * 1.45, colore, { alfa: al, orlo, seme: 3, morbida: false });
    if (abs(this.girato) > 0.2 || this.apre) {
      const ap = this.apre * 0.13, F = this.faccia, z1 = -0.1 - 0.2 * F, o3 = 0.07 * F;
      p.linea([P(0, 0.03, -0.1), P(0, 0.02 + ap * F, z1)], (u) => W * 0.8 * F * (1 - u * 0.75), '#f0912d', { alfa: al, orlo: orlo * 0.8, avanti: 0.03, seme: 4, morbida: false });
      p.linea([P(0, -0.01, -0.1), P(0, -0.015 - ap * F, z1 + 0.03)], (u) => W * 0.7 * F * (1 - u * 0.75), '#e07f1f', { alfa: al, orlo: orlo * 0.8, avanti: 0.02, seme: 5, morbida: false });
      if (ap > 0.05) p.linea([P(0, 0.01 + ap * F * 0.5, z1 * 0.72), P(0, -0.01 - ap * F * 0.5, z1 * 0.72)], W * 0.75 * F, '#8f3038', { alfa: al, avanti: 0.01, morbida: false });
      for (const l of [-1, 1]) { const o2 = P(l * o3, 0.06 + 0.05 * F, -0.09); p.linea([o2, [o2[0], o2[1] + 0.002, o2[2]]], 0.085 * S * F, '#ffffff', { alfa: al, avanti: 0.07, morbida: false, orlo: 0.014 * S, orloC: '#141217' }); p.linea([o2, [o2[0], o2[1] + 0.002, o2[2]]], 0.036 * S * F, '#141217', { alfa: al, avanti: 0.1, morbida: false }); }
    }
    if (this.guaio === 'acqua') for (let i = 0; i < 5; i++) { const u = (t * 1.6 + i * 0.37) % 1, b = (i % 2 ? dx : sx)[1 + (i % 4)]; p.linea([[b[0], b[1] - u * 0.7, b[2]], [b[0], b[1] - u * 0.7 - 0.1, b[2]]], 0.05, '#4aa8df', { alfa: 1 - u, morbida: false }); }
    if (this.guaio === 'fuoco') for (let i = 0; i < 6; i++) { const u = (t * 1.3 + i * 0.29) % 1, b = (i % 2 ? dx : sx)[1 + (i % 4)]; p.linea([[b[0], b[1] + u * 0.6, b[2] + u * 0.5], [b[0] + sin(t * 9 + i) * 0.1, b[1] + u * 0.6 + 0.16, b[2] + u * 0.6]], 0.09 * (1 - u) + 0.02, i % 3 ? '#8b8792' : '#ff7a1f', { alfa: (1 - u) * 0.9, morbida: false }); }
    if (this.guaio === 'gelo') for (const b of [sx[2], sx[4], dx[2], dx[4]]) p.linea([b, [b[0], b[1] - 0.22, b[2]]], (u) => 0.07 * (1 - u), '#bfe6fa', { morbida: false, avanti: 0.03 });
    if (this.guaio === 'scossa') for (let i = 0; i < 3; i++) { const b = (i % 2 ? dx : sx)[2 + i % 3], r = (): number => (Math.random() - 0.5) * 0.5; p.linea([b, [b[0] + r(), b[1] + r(), b[2]], [b[0] + r() * 1.6, b[1] + r() * 1.6, b[2]]], 0.035, '#ffe14d', { morbida: false, avanti: 0.05 }); }
    const mm = this.misure; mm.punte = [sx[4], dx[4]]; mm.petto = petto; mm.becco = becco; mm.coda = coda; mm.zampe = P(0, -0.2, 0.05);
  }
  get inclinazione(): number { return this.inclina; }
  get velLaterale(): number { return this.vx; }
}
export { sign };

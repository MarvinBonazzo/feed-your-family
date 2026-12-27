/** Le figure dello sfondo: tutte su un foglio solo, disegnate due volte perché tremino, e messe in piedi ai lati della strada in un'unica passata. */
import SBORDI from '../temi/sbordi.json';
import * as THREE from 'three/webgpu';
/** sfumato ma disegnato con le cose piene, per primo: così nessuno che sta davanti ne viene coperto */
const FONDALE = { transparent: false, blending: THREE.CustomBlending, depthWrite: false, depthTest: false, fog: false } as const;
import { Fn, attribute, cameraPosition, cos, float, floor, positionWorld, mix, sin, smoothstep, texture, uniform, varying, vec2, vec3, vec4, length, fract, abs, step } from 'three/tsl';
import { Foglio } from './foglio';
import { Caso } from '../../gioco/caso';
import type { Gag, Tema } from '../temi/tipi';

const MOTI = ['fermo', 'dondola', 'salta', 'passeggia', 'pulsa', 'gira'] as const;
const MAX = 170;
interface Posto { g: number; x: number; y: number; m: number; scala: number; verso: 1 | -1; fase: number }

export class Cartelli {
  readonly mesh: THREE.Mesh;
  readonly cielo: THREE.Group = new THREE.Group();
  readonly quadro = uniform(0);
  readonly tempo = uniform(0);
  private foglio: THREE.CanvasTexture;
  private orizzonte: THREE.CanvasTexture;
  /** 1 = tutto il mondo di carta saltella */
  readonly festa = uniform(0);
  private celle: { u: number; v: number; du: number; dv: number }[] = [];
  private pos = new Float32Array(MAX * 12);
  private ang = new Float32Array(MAX * 16);
  private uv = new Float32Array(MAX * 8);
  private geo = new THREE.BufferGeometry();
  private posti: Posto[] = [];
  private finoA = 0;
  private caso: Caso;
  private mazzi: Record<string, number[]> = {};
  private quadri: THREE.Mesh[] = [];
  private largoFoglio: number;
  /** disegna le figure un po' per volta: chiamare finché restituisce vero */
  private lavoro: (() => void)[] = [];

  constructor(readonly tema: Tema, lato: number, parole: (id: string) => string, seme: number, private lontano: number, private larghezza: (m: number) => readonly [number, number]) {
    this.caso = new Caso(seme ^ 0x5bd1e995);
    const n = tema.gag.length, col = Math.ceil(Math.sqrt(n * 2) / 2) * 2, righe = Math.ceil((n * 2) / col), tela = document.createElement('canvas');
    tela.width = col * lato;
    tela.height = righe * lato;
    this.largoFoglio = 1 / col;
    const t = tela.getContext('2d')!, m = lato * 0.03;
    tema.gag.forEach((g, i) => {
      const cx = ((i * 2) % col) * lato, cy = Math.floor((i * 2) / col) * lato, [bs, bt, bd, bg] = this.bordo(g), W = g.w + bs + bd, H = g.h + bt + bg, k = Math.min((lato - 2 * m) / W, (lato - 2 * m) / H), w = W * k, h = H * k;
      this.celle.push({ u: (cx + (lato - w) / 2 - m * 0.8) / tela.width, v: (cy + (lato - h) / 2 - m * 0.8) / tela.height, du: (w + m * 1.6) / tela.width, dv: (h + m * 1.6) / tela.height });
      for (const q of [0, 1]) this.lavoro.push(() => {
        t.save();
        t.beginPath();
        t.rect(cx + q * lato, cy, lato, lato);
        t.clip();
        t.translate(cx + q * lato + (lato - w) / 2 + bs * k, cy + (lato - h) / 2 + bt * k);
        g.disegna(new Foglio(t, (100 * g.w) / g.h, g.h * k, g.h, i * 131 + q * 7 + 3, parole));
        t.restore();
      });
    });
    this.foglio = new THREE.CanvasTexture(tela);
    this.foglio.colorSpace = THREE.SRGBColorSpace;
    this.foglio.flipY = false;
    this.foglio.anisotropy = 4;
    const or = document.createElement('canvas');
    or.width = 2048;
    or.height = 256;
    // il contesto si apre subito: un foglio che non ne ha uno la scheda grafica non riesce a leggerlo
    const o = or.getContext('2d')!;
    this.lavoro.push(() => { o.translate(0, 40); tema.orizzonte(new Foglio(o, 950, 216, 5.2, 77, parole)); this.orizzonte.needsUpdate = true; });
    this.orizzonte = new THREE.CanvasTexture(or);
    this.orizzonte.colorSpace = THREE.SRGBColorSpace;
    this.orizzonte.wrapS = THREE.RepeatWrapping;

    const { geo } = this, idx = new Uint16Array(MAX * 6);
    for (let i = 0; i < MAX; i++) idx.set([i * 4, i * 4 + 1, i * 4 + 2, i * 4 + 2, i * 4 + 1, i * 4 + 3], i * 6);
    for (const [nome, a, k] of [['position', this.pos, 3], ['angolo', this.ang, 4], ['uv', this.uv, 2]] as const) { const b = new THREE.BufferAttribute(a, k); b.setUsage(THREE.DynamicDrawUsage); geo.setAttribute(nome, b); }
    geo.setIndex(new THREE.BufferAttribute(idx, 1));
    geo.setDrawRange(0, 0);
    const mat = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false });
    const an = attribute('angolo', 'vec4') as any, T = this.tempo, tipo = an.z, fase = an.w, du = this.largoFoglio;
    const e = (k: number): any => step(abs(tipo.sub(k)), 0.5);
    mat.positionNode = Fn(() => {
      const p = attribute('position', 'vec3') as any, x = an.x, y = an.y, q = floor(T.mul(5).add(fase.mul(7))); // si muove a scatti, come un cartone povero
      const w = T.mul(2.6).add(fase.mul(6.28)), r = sin(floor(w.mul(3)).div(3)).mul(0.09).mul(e(1)).add(q.mul(0.35).mul(e(5)));
      const salto = abs(sin(floor(w.mul(4)).div(4))).mul(0.32).mul(e(2)), evviva = abs(sin(floor(T.mul(9).add(fase.mul(19))).mul(0.9))).mul(this.festa).mul(0.55), va = sin(T.mul(0.55).add(fase.mul(6.28))).mul(1.3).mul(e(3)), k = sin(floor(w.mul(4)).div(4)).mul(0.055).mul(e(4)).add(1);
      const cx = x.mul(k), cy = y.mul(k);
      return vec3(p.x.add(cx.mul(cos(r)).sub(cy.mul(sin(r)))).add(va), p.y.add(cx.mul(sin(r))).add(cy.mul(cos(r))).add(salto).add(evviva), p.z);
    })();
    const vuv = varying(attribute('uv', 'vec2') as any) as any, Q = this.quadro;
    mat.fragmentNode = Fn(() => {
      const c = texture(this.foglio, vec2(vuv.x.add(fract(Q.mul(0.5)).mul(2).mul(du)), vuv.y)), d = length(positionWorld.xz.sub(cameraPosition.xz));
      // lontano sbiadisce nella carta, vicinissimo si toglie di mezzo
      // il colore sbiadisce, ma la carta resta coprente: attraverso un cartello non si vede quello dietro
      return vec4(mix(vec3(0.985, 0.975, 0.945), c.rgb, smoothstep(float(lontano), float(lontano * 0.62), d).mul(0.94)), c.a.mul(smoothstep(float(lontano), float(lontano * 0.9), d)).mul(smoothstep(1.2, 3.2, d)));
    })();
    this.mesh = new THREE.Mesh(geo, mat);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = -6;
    this.fondale();
    tema.gag.forEach((g, i) => (this.mazzi[g.dove] ??= []).push(i));
  }
  /** un pezzo di lavoro per volta; falso quando il foglio è finito */
  prepara(ms = 1e9): boolean {
    const t = performance.now();
    while (this.lavoro.length) { this.lavoro.shift()!(); if (performance.now() - t > ms) return true; }
    this.foglio.needsUpdate = true;
    return false;
  }
  /** sole, nuvole e profilo lontano: seguono la telecamera */
  private fondale(): void {
    const D = 100, L = 190, H = L * (256 / 2048) * 0.98, m = new THREE.MeshBasicNodeMaterial({ ...FONDALE }), Q = this.quadro;
    m.colorNode = Fn(() => { const u = (attribute('uv', 'vec2') as any).toVar(); const c = texture(this.orizzonte, vec2(u.x.add(sin(Q.mul(2.1)).mul(0.0006)), u.y)); return vec4(mix(c.rgb, vec3(1), 0.12), c.a.mul(0.8)); })();
    const o = new THREE.Mesh(new THREE.PlaneGeometry(L, H), m);
    o.position.set(0, H / 2 - 1.2, -D);
    o.renderOrder = -15;
    this.cielo.add(o);
    const cc = this.tema.gag.map((g, i) => [g, i] as const).filter(([g]) => g.dove === 'cielo');
    cc.forEach(([g, i], j) => {
      const c = this.celle[i], [bs, bt, bd, bg] = this.bordo(g), geo = new THREE.PlaneGeometry(g.w + bs + bd, g.h + bt + bg).translate((bd - bs) / 2, (bt - bg) / 2, 0), uv = geo.attributes.uv as THREE.BufferAttribute;
      uv.setXY(0, c.u, c.v); uv.setXY(1, c.u + c.du, c.v); uv.setXY(2, c.u, c.v + c.dv); uv.setXY(3, c.u + c.du, c.v + c.dv);
      const mt = new THREE.MeshBasicNodeMaterial({ ...FONDALE });
      mt.colorNode = Fn(() => { const u = attribute('uv', 'vec2') as any, x = texture(this.foglio, vec2(u.x.add(fract(Q.mul(0.5)).mul(2).mul(this.largoFoglio)), u.y)); return vec4(x.rgb, x.a.mul(0.92)); })();
      const q = new THREE.Mesh(geo, mt), lato = j % 2 ? 1 : -1;
      // ai lati e più in basso della barra: in mezzo al cielo ci stanno i punti e le scritte
      q.position.set(lato * (26 + Math.floor(j / 2) * 15 + g.w * 0.3), 19.5 + ((j * 3) % 5), -96 + j);
      q.userData = { x: q.position.x, y: q.position.y, moto: g.moto ?? 'fermo', f: j * 1.7 };
      q.renderOrder = -14;
      this.quadri.push(q);
      this.cielo.add(q);
    });
  }

  /** di quanti metri il disegno esce dal suo riquadro: sinistra, sopra, destra, sotto. Le misure le fa `strumenti/immagini/sbordi.mjs` */
  private bordo(g: Gag): readonly number[] { const b = (SBORDI as Record<string, Record<string, number[]>>)[this.tema.id]?.[g.id], m = Math.max(g.w, g.h); return b ? b.map((x) => x * m) : [0, 0, 0, 0]; }
  /** a che metro è comparso l'ultima volta ogni disegno */
  private visto = new Map<number, number>();
  /** quello che non si vede da più tempo, con una preferenza per il suo posto naturale: la stessa battuta due volte nello stesso colpo d'occhio non fa ridere */
  private pesca(dove: string, qui: number): number {
    let g = -1, voto = -1e9;
    for (const [d, m] of Object.entries(this.mazzi)) if (d !== 'cielo') for (const k of m) {
      if (d !== dove && dove === 'vicino' && this.tema.gag[k].w > 5) continue;
      const passati = qui - (this.visto.get(k) ?? -90 - this.caso.n() * 30);
      // quelli grandi si riconoscono da lontano: tornano solo quando il precedente è alle spalle
      const v = Math.min(90, passati) + (d === dove ? 14 : 0) + this.caso.n() * 9 - (this.tema.gag[k].w > 4 && passati < 80 ? 50 : 0);
      if (v > voto) { voto = v; g = k; }
    }
    if (g >= 0) this.visto.set(g, qui);
    return g;
  }
  private metti(g: number, x: number, m: number, scala = 1): void {
    if (g < 0) return;
    this.posti.push({ g, x, y: this.tema.gag[g].su ?? 0, m, scala, verso: 1, fase: this.caso.n() });
  }
  /** popola la strada più avanti: ogni lato ha un disegno vicino e uno lontano che si danno il cambio */
  private semina(fino: number): void {
    while (this.finoA < fino) {
      const m = this.finoA, [a, b] = this.larghezza(m), sx = (a - 2.5) * 1.9, dx = (b + 1 - 2.5) * 1.9;
      for (const l of [-1, 1] as const) {
        const bordo = l < 0 ? sx : dx, v = this.pesca('vicino', m), g = this.tema.gag[v], f = this.pesca('lontano', m), h = this.tema.gag[f];
        if (g) this.metti(v, bordo + l * (g.w / 2 + this.caso.fra(0.5, 1.5)), m + this.caso.fra(0, 4) + (l > 0 ? 4 : 0));
        if (h) this.metti(f, bordo + l * (h.w / 2 + this.caso.fra(4.2, 8)), m + this.caso.fra(4, 9));
        if (this.caso.si(0.3)) { const k = this.pesca('lontano', m), q = this.tema.gag[k]; if (q) this.metti(k, bordo + l * (q.w / 2 + this.caso.fra(13, 22)), m + this.caso.fra(0, 10), 1.25); }
      }
      this.finoA += 11.5;
    }
  }
  azzera(): void { this.posti.length = 0; this.visto.clear(); this.finoA = 0; }
  /** `s` di chi corre, `origine` = metri tolti alle coordinate */
  aggiorna(s: number, origine: number, x: number, quadro: number, dt: number): void {
    this.tempo.value += dt;
    this.quadro.value = quadro;
    this.semina(s + this.lontano + 6);
    this.posti = this.posti.filter((p) => p.m > s - 6);
    // dal più lontano al più vicino, così le trasparenze si sovrappongono giuste
    this.posti.sort((p, q) => q.m - p.m);
    const n = Math.min(MAX, this.posti.length), salta = this.posti.length - n;
    for (let i = 0; i < n; i++) {
      const p = this.posti[i + salta], g = this.tema.gag[p.g], c = this.celle[p.g], [bs, bt, bd, bg] = this.bordo(g), e = p.scala * 1.05, w = (g.w * e) / 2, h = g.h * e, tipo = MOTI.indexOf(g.moto ?? 'fermo'), z = -(p.m - origine);
      for (let k = 0; k < 4; k++) {
        const d = k & 1, a = k < 2 ? 1 : 0, j = i * 4 + k;
        this.pos[j * 3] = p.x; this.pos[j * 3 + 1] = p.y - 0.03 * h; this.pos[j * 3 + 2] = z;
        this.ang[j * 4] = d ? w + bd * e : -w - bs * e; this.ang[j * 4 + 1] = a ? h + bt * e : -bg * e; this.ang[j * 4 + 2] = tipo; this.ang[j * 4 + 3] = p.fase;
        this.uv[j * 2] = c.u + (d ? c.du : 0); this.uv[j * 2 + 1] = c.v + (a ? 0 : c.dv);
      }
    }
    for (const k of ['position', 'angolo', 'uv'] as const) (this.geo.attributes[k] as THREE.BufferAttribute).needsUpdate = true;
    this.geo.setDrawRange(0, n * 6);
    this.cielo.position.set(x * 0.92, 0, -(s - origine));
    const T = this.tempo.value;
    for (const q of this.quadri) {
      const d = q.userData as { x: number; y: number; moto: string; f: number }, w = Math.floor(T * 5) / 5;
      q.rotation.z = d.moto === 'gira' ? w * 0.4 : d.moto === 'dondola' ? Math.sin(w * 2 + d.f) * 0.12 : 0;
      q.position.y = d.y + (d.moto === 'salta' ? Math.abs(Math.sin(w * 2.4 + d.f)) * 1.6 : 0);
      q.position.x = d.x + (d.moto === 'passeggia' ? Math.sin(T * 0.12 + d.f) * 9 : 0);
      q.scale.setScalar(d.moto === 'pulsa' ? 1 + Math.sin(w * 3 + d.f) * 0.05 : 1);
    }
  }
  libera(): void { this.foglio.dispose(); this.orizzonte.dispose(); this.geo.dispose(); (this.mesh.material as THREE.Material).dispose(); this.cielo.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) { m.geometry.dispose(); (m.material as THREE.Material).dispose(); } }); }
}
export type { Gag };

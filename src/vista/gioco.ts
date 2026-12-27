/** Quello che si vede di una partita: mette ogni cosa al suo posto a partire dalla simulazione, che non sa niente di grafica. */
import * as THREE from 'three/webgpu';
import { mix, smoothstep, uniform, positionWorld, cameraPosition, length, vec3 } from 'three/tsl';
import type { Palco } from './scena';
import { Telecamera } from './telecamera';
import { Terra, TRATTO } from './mondo/terra';
import { Cartelli } from './mondo/cartelli';
import type { Tema, Lingua } from './temi/tipi';
import { Animatore } from './moto/anima';
import { Omino } from './omino';
import { Cose } from './cose/cose';
import type { Partita } from '../app/partita';
import { xDi } from '../gioco/regole';
import { livello } from '../gioco/livelli';
import type { Aspetto } from './vestiti/atlante';
import type { Luce } from './cose/materia';
import { Bordi } from './mondo/bordi';
import { Regia, SALUTA, type Esito } from './regia';
import { Schizzi } from './schizzi';
import { Cuorone } from './cuorone';
import { Attore } from './moto/attore';
import type { Corsa } from '../gioco/corsa';
import type { Capo } from '../gioco/regole';

/** quanti metri dopo il traguardo aspetta la persona amata */
const ARRIVO = 4.6;
export class VistaCorsa {
  readonly radice = new THREE.Group();
  readonly occhio: Telecamera;
  readonly anima = new Animatore();
  readonly eroe: Omino;
  readonly amata: Omino;
  readonly animaAmata = new Animatore();
  readonly schizzi = new Schizzi();
  readonly cuorone = new Cuorone();
  /** la scena in corso, se si è arrivati da qualche parte */
  regia: Regia | null = null;
  /** la persona amata che corre davanti: solo nella corsa infinita */
  davanti: { corsa: Corsa; x: number; y: number; s: number } | null = null;
  private aspetta = new Attore();
  private agita = 0;
  suona: (n: string) => void = () => {};
  readonly terra: Terra;
  readonly cartelli: Cartelli;
  private bordi: Bordi;
  origine = 0;
  private quadro = 0;
  private tq = 0;
  /** il vestito che vola via: lo disegna chi conosce il guardaroba */
  figura: ((c: Capo) => THREE.Object3D) | null = null;
  readonly velo = uniform(1);
  constructor(readonly palco: Palco, readonly tema: Tema, lingua: Lingua, eroe: Aspetto, amata: Aspetto, readonly cose: Cose, private luce: Luce, seme: number) {
    const { q } = palco, L = livello(tema.id), carta = new THREE.Color('#fdfcf8'), lontano = q.lontano;
    this.occhio = new Telecamera(palco.camera);
    const nebbia = (c: any): any => mix(c, vec3(carta.r, carta.g, carta.b), smoothstep(lontano * 0.5, lontano, length(positionWorld.xz.sub(cameraPosition.xz))));
    this.terra = new Terra(tema, nebbia, q.anisotropia, q.ombre > 0);
    this.cartelli = new Cartelli(tema, q.gag, (k) => tema.parole[lingua][k] ?? k, seme, lontano, (m) => this.aperte(m, L.corsie));
    this.bordi = new Bordi(tema.id, lontano, (m) => this.aperte(m, L.corsie), q.id === 'bassa' ? 18 : 34);
    this.eroe = new Omino(eroe);
    this.amata = new Omino(amata);
    this.amata.visibile = false;
    this.radice.add(this.terra.mesh, this.terra.ombra, this.cartelli.cielo, this.cartelli.mesh, this.bordi.gruppo, this.cose.gruppo, this.eroe.mesh, this.amata.mesh, this.schizzi.mesh, this.cuorone.mesh);
    palco.scena.add(this.radice);
  }
  private aperte(m: number, cc: readonly (readonly [number, number, number])[]): readonly [number, number] { let r = cc[0]; for (const c of cc) if (m >= c[0] - 4) r = c; return [r[1], r[2]]; }

  nuova(p: Partita): void { this.cartelli.azzera(); this.cose.nuova(p.corsa.p.ostacoli, p.corsa.p.vestiti); this.origine = 0; this.occhio.azzera(p.x); this.regia = null; this.cuorone.mesh.visible = false; this.schizzi.via(); this.eroe.censura = 0; this.eroe.faccia = { occhi: 'aperti', bocca: 0, ciglia: 0 }; this.amata.visibile = this.amata.mesh.visible = false; this.aspetta.posa.copia(SALUTA); }
  /** fa partire il bacio o la sconfitta */
  recita(tipo: Esito, p: Partita): Regia {
    const s = p.s - this.origine;
    this.eroe.visibile = true; this.eroe.scia = 0;
    this.amata.visibile = this.amata.mesh.visible = tipo === 'bacio';
    return (this.regia = new Regia(tipo, p.id, this.eroe, this.amata, this.occhio, this.schizzi, { posa: this.anima.posa, x: p.x, y: p.y, z: -s, fase: this.anima.fase }, 0, -s - ARRIVO, this.suona));
  }

  aggiorna(p: Partita, dt: number, camera = true): void {
    const c = p.corsa, { palco } = this;
    this.tq += dt;
    if (this.tq > 1 / 7) { this.tq %= 1 / 7; this.quadro++; }
    // ogni tanto si torna vicino allo zero, perché i numeri restino precisi
    const o = Math.floor(p.s / TRATTO) * TRATTO;
    if (o !== this.origine) { const d = o - this.origine; this.origine = o; this.eroe.trasla(d); this.amata.trasla(d); this.schizzi.trasla(d); }
    const s = p.s - o, L = livello(p.id), v = c.v;
    if (!this.regia) this.anima.aggiorna(c, p.x, p.y, s, dt * p.lento * (p.ferma > 0 ? 0.04 : 1), (c.capi as number) === 0);
    if (camera && !this.regia) this.occhio.segui(p.x, p.y, -s, v, this.anima.fase, c.modo === 'terra', dt);
    if (!this.regia) for (const e of p.eventi) {
      if (e.t === 'colpo') { this.occhio.colpo(1); palco.botta.value = 1; this.cose.colpita(e.o, 'urto', p.x < 0 ? -1 : 1, v); this.vola(e.capo, p, s, v); }
      else if (e.t === 'sbatte') this.occhio.colpo(0.7);
      else if (e.t === 'mossa') { if (e.mossa === 'volante' || e.mossa === 'atterramento' || e.mossa === 'trampolino' || e.mossa === 'spinta' || e.mossa === 'laterale') this.cose.colpita(e.o, e.mossa, Math.sign(xDi(c.corsia) - c.x) || (e.o & 1 ? 1 : -1), v); if (e.mossa === 'volante' || e.mossa === 'laterale' || e.mossa === 'trampolino') this.occhio.strattone(1); if (e.mossa === 'spinta' || e.mossa === 'atterramento') this.occhio.colpo(0.45); }
      else if (e.t === 'atterra') this.occhio.colpo(c.cade ? 0.5 : 0.18);
    }
    palco.botta.value *= Math.exp(-dt * 3);
    palco.corsa.value += ((this.regia ? 0 : Math.min(1, Math.max(0, (v - 8.5) / 9))) - palco.corsa.value) * Math.min(1, dt * 3);
    // corsie aperte qui e alla prossima apertura
    let k = 0;
    while (k + 1 < L.corsie.length && p.s > L.corsie[k + 1][0] + 30) k++;
    const qui = L.corsie[k], poi = L.corsie[Math.min(k + 1, L.corsie.length - 1)];
    this.terra.aggiorna(palco.camera.position.x, -s, this.quadro % 5, [qui[1], qui[2]], [poi[1], poi[2]], k + 1 < L.corsie.length ? -(poi[0] - o) : -1e6);
    this.cartelli.aggiorna(p.s, o, palco.camera.position.x, this.quadro, dt);
    this.bordi.aggiorna(p.s, o, this.quadro, palco.corsa.value);
    const r = this.regia, amata = this.aspetta;
    this.cartelli.festa.value = r?.mondo ?? 0;
    this.cose.piedi = r ? [[r.E.x, r.E.z, r.E.y]] : [[p.x, -s, p.y]];
    if (r?.tipo === 'bacio') this.cose.piedi.push([r.A.x, r.A.z, r.A.y]);
    else if (!r && this.amata.visibile) this.cose.piedi.push(this.davanti && p.corsa.p.lungo + ARRIVO - p.s > 70 ? [this.davanti.x, o - this.davanti.s, this.davanti.y] : [amata.x, amata.z, 0]);
    this.cose.aggiorna(p, o, dt, palco.camera);
    this.luce.segui(-s);
    this.schizzi.passo(dt, palco.camera);
    if (r) {
      r.passo(dt);
      if (r.tipo === 'bacio') { if (r.finale > 0) this.cose.festeggia(r.E.x * 0.5 + r.A.x * 0.5, r.A.z); this.cuorone.aggiorna(r.E.x * 0.5 + r.A.x * 0.5, 1.95, r.A.z - 3, 5.4, Math.min(1, r.finale * 1.45), r.t, palco.camera); }
      return;
    }
    this.lontana(p, o, dt);
    this.eroe.visibile = c.salvo <= 0 || c.stato !== 'corre' || Math.floor(c.salvo * 14) % 2 === 0;
    this.eroe.scia = c.modo === 'terra' || c.modo === 'sopra' ? Math.min(1, Math.max(0, (v - 6.5) / 5)) : 0;
    this.eroe.disegna(this.anima.g, this.anima.guarda, this.anima.petto, palco.camera, dt);
  }
  /** la persona amata: ferma al traguardo a salutare, oppure in corsa più avanti */
  private lontana(p: Partita, o: number, dt: number): void {
    const f = this.davanti, a = this.aspetta, resta = p.corsa.p.lungo + ARRIVO - p.s;
    if (f && resta > 70) {
      this.amata.visibile = this.amata.mesh.visible = f.corsa.stato === 'corre';
      this.animaAmata.aggiorna(f.corsa, f.x, f.y, f.s - o, dt * p.lento);
      this.amata.disegna(this.animaAmata.g, this.animaAmata.guarda, this.animaAmata.petto, this.palco.camera, dt);
    } else if (resta < 110) {
      this.amata.visibile = this.amata.mesh.visible = true;
      a.x = 0; a.z = -(p.corsa.p.lungo + ARRIVO - o); a.imba = Math.PI;
      const w = Math.sin((this.agita += dt) * 8);
      a.passo(SALUTA.clona().metti('avamD', 0.15 + w * 0.5, 1, -0.1), dt, 14);
      this.amata.disegna(a.g, a.guarda, a.petto, this.palco.camera, dt);
    } else this.amata.visibile = this.amata.mesh.visible = false;
  }
  private vola(capo: Capo, p: Partita, s: number, v: number): void {
    const g = this.figura?.(capo);
    if (!g) return;
    const y = { giacca: 1.25, scarpe: 0.25, maglia: 1.2, pantaloni: 0.7, mutande: 0.85 }[capo], d = Math.random() < 0.5 ? -1 : 1;
    g.position.set(p.x, p.y + y, -s);
    this.cose.volanti.lancia(g, new THREE.Vector3(d * (1.6 + Math.random()), 5.6, -v * 0.62), new THREE.Vector3(1.5, 2 * d, 5 * d), 0.12, 2.6, 0.8);
  }
  libera(): void { this.palco.scena.remove(this.radice); this.terra.libera(); this.bordi.libera(); this.cartelli.libera(); this.eroe.libera(); this.amata.libera(); this.cuorone.libera(); this.radice.remove(this.cose.gruppo); }
}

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
import type { Capo } from '../gioco/regole';

export class VistaCorsa {
  readonly radice = new THREE.Group();
  readonly occhio: Telecamera;
  readonly anima = new Animatore();
  readonly eroe: Omino;
  readonly amata: Omino;
  readonly animaAmata = new Animatore();
  readonly terra: Terra;
  readonly cartelli: Cartelli;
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
    this.eroe = new Omino(eroe);
    this.amata = new Omino(amata);
    this.amata.visibile = false;
    this.radice.add(this.terra.mesh, this.terra.ombra, this.cartelli.cielo, this.cartelli.mesh, this.cose.gruppo, this.eroe.mesh, this.amata.mesh);
    palco.scena.add(this.radice);
  }
  private aperte(m: number, cc: readonly (readonly [number, number, number])[]): readonly [number, number] { let r = cc[0]; for (const c of cc) if (m >= c[0] - 4) r = c; return [r[1], r[2]]; }

  nuova(p: Partita): void { this.cartelli.azzera(); this.cose.nuova(p.corsa.p.ostacoli, p.corsa.p.vestiti); this.origine = 0; this.occhio.azzera(p.x); }

  aggiorna(p: Partita, dt: number, camera = true): void {
    const c = p.corsa, { palco } = this;
    this.tq += dt;
    if (this.tq > 1 / 7) { this.tq %= 1 / 7; this.quadro++; }
    // ogni tanto si torna vicino allo zero, perché i numeri restino precisi
    const o = Math.floor(p.s / TRATTO) * TRATTO;
    if (o !== this.origine) { const d = o - this.origine; this.origine = o; this.eroe.trasla(d); this.amata.trasla(d); }
    const s = p.s - o, L = livello(p.id), v = c.v;
    this.anima.aggiorna(c, p.x, p.y, s, dt * p.lento * (p.ferma > 0 ? 0.04 : 1), (c.capi as number) === 0);
    if (camera) this.occhio.segui(p.x, p.y, -s, v, this.anima.fase, c.modo === 'terra', dt);
    for (const e of p.eventi) {
      if (e.t === 'colpo') { this.occhio.colpo(1); palco.botta.value = 1; this.cose.colpita(e.o, 'urto', p.x < 0 ? -1 : 1, v); this.vola(e.capo, p, s, v); }
      else if (e.t === 'sbatte') this.occhio.colpo(0.7);
      else if (e.t === 'mossa') { if (e.mossa === 'volante' || e.mossa === 'atterramento' || e.mossa === 'trampolino' || e.mossa === 'spinta' || e.mossa === 'laterale') this.cose.colpita(e.o, e.mossa, Math.sign(xDi(c.corsia) - c.x) || (e.o & 1 ? 1 : -1), v); if (e.mossa === 'volante' || e.mossa === 'laterale' || e.mossa === 'trampolino') this.occhio.strattone(1); if (e.mossa === 'spinta' || e.mossa === 'atterramento') this.occhio.colpo(0.45); }
      else if (e.t === 'atterra') this.occhio.colpo(c.cade ? 0.5 : 0.18);
    }
    palco.botta.value *= Math.exp(-dt * 3);
    palco.corsa.value += (Math.min(1, Math.max(0, (v - 8.5) / 9)) - palco.corsa.value) * Math.min(1, dt * 3);
    // corsie aperte qui e alla prossima apertura
    let k = 0;
    while (k + 1 < L.corsie.length && p.s > L.corsie[k + 1][0] + 30) k++;
    const qui = L.corsie[k], poi = L.corsie[Math.min(k + 1, L.corsie.length - 1)];
    this.terra.aggiorna(palco.camera.position.x, -s, this.quadro % 5, [qui[1], qui[2]], [poi[1], poi[2]], k + 1 < L.corsie.length ? -(poi[0] - o) : -1e6);
    this.cartelli.aggiorna(p.s, o, palco.camera.position.x, this.quadro, dt);
    this.cose.aggiorna(p, o, dt, palco.camera);
    this.luce.segui(-s);
    this.eroe.visibile = c.salvo <= 0 || c.stato !== 'corre' || Math.floor(c.salvo * 14) % 2 === 0;
    this.eroe.disegna(this.anima.g, this.anima.guarda, this.anima.petto, palco.camera, dt);
  }
  private vola(capo: Capo, p: Partita, s: number, v: number): void {
    const g = this.figura?.(capo);
    if (!g) return;
    const y = { giacca: 1.25, scarpe: 0.25, maglia: 1.2, pantaloni: 0.7, mutande: 0.85 }[capo], d = Math.random() < 0.5 ? -1 : 1;
    g.position.set(p.x, p.y + y, -s);
    this.cose.volanti.lancia(g, new THREE.Vector3(d * (1.6 + Math.random()), 5.6, -v * 0.62), new THREE.Vector3(1.5, 2 * d, 5 * d), 0.12, 2.6, 0.8);
  }
  libera(): void { this.palco.scena.remove(this.radice); this.terra.libera(); this.cartelli.libera(); this.eroe.libera(); this.amata.libera(); this.radice.remove(this.cose.gruppo); }
}

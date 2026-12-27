/** Il palco dei menu: i due omini in posa davanti al loro mondo di carta, e il camerino dove si prova correndo sul posto. */
import * as THREE from 'three/webgpu';
import * as TSL from 'three/tsl';
import type { Palco } from './scena';
import type { Lingua, Tema } from './temi/tipi';
import type { Aspetto, Festa } from './vestiti/atlante';
import { Terra } from './mondo/terra';
import { Cartelli } from './mondo/cartelli';
import { Segni } from './cose/segni';
import { Schizzi } from './schizzi';
import { Omino } from './omino';
import { Attore } from './moto/attore';
import { Posa, RITTO, posa, ripresa } from './moto/pose';
import { SALUTA } from './regia';
import { livello } from '../gioco/livelli';
const { mix, smoothstep, positionWorld, cameraPosition, length, vec3 } = TSL as any;

const TELEFONO = posa({ omeroD: [0.2, -0.75, 0.55], avamD: [-0.2, 0.92, 0.35], omeroS: [-0.25, -0.95, 0.12], avamS: [0.05, -0.98, 0.15], collo: [0.1, 0.99, 0.08], vita: [0.05, 1, 0] });
const MANI_FIANCHI = posa({ omeroS: [-0.72, -0.66, -0.12], avamS: [0.7, -0.62, 0.3], omeroD: [0.72, -0.66, -0.12], avamD: [-0.7, -0.62, 0.3], cosciaS: [-0.16, -0.98, 0], cosciaD: [0.16, -0.98, 0] });
const ROBOT = [posa({ omeroS: [-1, 0.05, 0], avamS: [0, 1, 0.1], omeroD: [1, 0.05, 0], avamD: [0, -1, 0.1] }), posa({ omeroS: [-1, 0.05, 0], avamS: [0, -1, 0.1], omeroD: [1, 0.05, 0], avamD: [0, 1, 0.1], vita: [0.12, 1, 0] }), posa({ omeroS: [-0.3, -0.6, 0.75], avamS: [0, 0, 1], omeroD: [0.3, -0.6, 0.75], avamD: [0, 0.2, 1], collo: [0.25, 0.95, 0] }), posa({ omeroS: [-0.3, -0.6, 0.75], avamS: [0, 0.9, 0.4], omeroD: [0.9, 0.4, 0], avamD: [0.9, 0.3, 0], collo: [-0.25, 0.95, 0] })];
const RACCOLTO = posa({ vita: [0, 0.8, 0.6], torace: [0, 0.55, 0.84], collo: [0, 0.4, 0.9], omeroS: [-0.2, -0.5, 0.85], avamS: [0.1, -0.7, 0.7], omeroD: [0.2, -0.5, 0.85], avamD: [-0.1, -0.7, 0.7], cosciaS: [-0.1, 0.1, 1], stincoS: [0, -0.7, -0.7], cosciaD: [0.1, 0.1, 1], stincoD: [0, -0.7, -0.7], h: 0.55 });
/** la mossa di chi ha comprato un'esultanza, dal primo secondo in poi */
export function esulta(a: Attore, f: Festa, t: number, dt: number): void {
  if (f === 'robot') { a.terra = 1; a.passo(ROBOT[Math.floor(t * 2.6) % 4], dt, 22); return; }
  const u = (t % 1.7) / 0.85, y0 = a.y;
  if (u < 1) { a.y = Math.sin(u * Math.PI) * 1.15; a.terra = 0; a.becco = -u * Math.PI * 2; a.passo(u > 0.12 && u < 0.82 ? RACCOLTO : SALUTA, dt, 20); } else { a.y = 0; a.becco = 0; a.terra = 1; a.passo(SALUTA, dt, 12); }
  a.y = Math.max(0, a.y); void y0;
}
export type Quadro = 'menu' | 'scelta' | 'io' | 'amata';
const v = new THREE.Vector3(), tmp = new Posa();
export class Vetrina {
  readonly radice = new THREE.Group();
  private terra: Terra;
  private cartelli: Cartelli;
  private segni: Segni;
  private schizzi = new Schizzi();
  private omini: { o: Omino; a: Attore; festa?: Festa; scia?: Aspetto['scia']; passi?: Aspetto['passi'] }[];
  quadro: Quadro = 'menu';
  /** quanto spazio si prende il pannello, in frazioni di schermo: a destra (largo) o in basso (alto) */
  pannello = { x: 0, y: 0 };
  private t = 0;
  private tq = 0;
  private q = 0;
  private fase = 0;
  private gira = 0;
  /** giro dato col dito */
  mano = 0;
  /** il dito lo sta tenendo: smette di girare da solo */
  tenuto = false;
  private sp = { x: 0, y: 0 };
  private oc = new THREE.Vector3(0, 1.4, 5);
  private mi = new THREE.Vector3(0, 1, 0);
  private fov = 40;
  private cu = 0;
  constructor(readonly palco: Palco, readonly tema: Tema, readonly lingua: Lingua, io: Aspetto, amata: Aspetto) {
    const { q } = palco, carta = new THREE.Color('#fdfcf8'), l = q.lontano, L = livello(tema.id).corsie[0];
    const nebbia = (c: any): any => mix(c, vec3(carta.r, carta.g, carta.b), smoothstep(l * 0.5, l, length(positionWorld.xz.sub(cameraPosition.xz))));
    this.terra = new Terra(tema, nebbia, q.anisotropia, false);
    this.cartelli = new Cartelli(tema, q.gag, (k) => tema.parole[lingua][k] ?? k, 11, l, () => [L[1], L[2]]);
    this.segni = new Segni(l);
    this.omini = [io, amata].map((x) => ({ o: new Omino(x), a: new Attore(), festa: x.festa, scia: x.scia, passi: x.passi }));
    this.radice.add(this.terra.mesh, this.terra.ombra, this.cartelli.cielo, this.cartelli.mesh, this.segni.gruppo, this.schizzi.mesh, ...this.omini.map((x) => x.o.mesh));
    palco.scena.add(this.radice);
  }
  /** disegna il mondo un po' per volta; vero finché ne manca */
  prepara(): boolean { return this.cartelli.prepara(14); }
  vesti(chi: 'io' | 'amata', x: Aspetto): void { const w = this.omini[chi === 'io' ? 0 : 1]; w.o.cambia(x); Object.assign(w, { festa: x.festa, scia: x.scia, passi: x.passi }); }
  /** un attimo di gioia per il vestito nuovo */
  gioia(): void { const a = this.omini[this.quadro === 'amata' ? 1 : 0].a; this.schizzi.fai('stella', 9, a.x, 1.3, a.z, { sparso: 2, lato: 0.24, vita: 0.9, peso: 3 }); }
  aggiorna(dt: number): void {
    const { palco, t: t0 } = this, cam = palco.camera, alto = cam.aspect < 1, prova = this.quadro === 'io' || this.quadro === 'amata', chi = this.quadro === 'amata' ? 1 : 0, L = livello(this.tema.id).corsie[0];
    this.t += dt; this.tq += dt;
    if (this.tq > 1 / 7) { this.tq %= 1 / 7; this.q++; }
    const k = 1 - Math.exp(-dt * 5);
    // inquadratura
    if (prova) {
      // tutto intero, dal cappello alle scarpe, nello spazio che il pannello lascia libero
      const f = alto ? 38 : 34, d = 2.25 / (Math.max(0.3, 1 - this.pannello.y) * 2 * Math.tan((f * Math.PI) / 360));
      this.oc.lerp(v.set(this.omini[chi].a.x, 1 + d * 0.09, Math.max(4.3, d)), k); this.mi.lerp(v.set(this.omini[chi].a.x, 0.96, 0), k); this.fov += (f - this.fov) * k;
    }
    else { this.oc.lerp(v.set(0.4, 1.5, alto ? 5.6 : 4.9), k); this.mi.lerp(v.set(0, alto ? 1.0 : 1.12, 0), k); this.fov += ((alto ? 46 : 40) - this.fov) * k; }
    this.sp.x += (this.pannello.x - this.sp.x) * k; this.sp.y += (this.pannello.y - this.sp.y) * k;
    cam.position.copy(this.oc); cam.up.set(0, 1, 0); cam.lookAt(this.mi); cam.fov = this.fov;
    cam.setViewOffset(palco.largo, palco.alto, this.sp.x * palco.largo * 0.5, this.sp.y * palco.alto * 0.5, palco.largo, palco.alto);
    cam.updateMatrixWorld();
    palco.corsa.value = 0; palco.botta.value = 0;
    this.terra.aggiorna(cam.position.x, 0, this.q % 5, [L[1], L[2]], [L[1], L[2]], -1e6);
    this.cartelli.aggiorna(0, 0, cam.position.x, this.q, dt);
    this.segni.via();
    this.fase = (this.fase + dt * 1.55) % 1;
    if (!this.tenuto) this.gira += dt * 0.9;
    this.omini.forEach((w, i) => {
      const a = w.a, lato = i ? 1 : -1;
      a.x += ((prova ? (i === chi ? 0 : lato * 4.2) : lato * 0.62) - a.x) * k;
      w.o.mesh.visible = w.o.visibile = !prova || i === chi || Math.abs(a.x) < 3.6;
      if (prova && i === chi) {
        // corre sul posto e gira, così si vede tutto
        const festa = w.festa && this.t % 9 > 6.6;
        if (festa) { a.imba += (Math.PI - a.imba) * k * 2; esulta(a, w.festa!, this.t % 9 - 6.6, dt); }
        else {
          a.imba = this.gira + this.mano; a.y = 0; a.becco = 0; a.terra = 1; a.affanno = 0.6;
          a.passo(ripresa('corsa').a(this.fase, tmp), dt, 30);
          const dz = Math.cos(a.imba), dx = -Math.sin(a.imba);
          if (w.scia && Math.random() < dt * 14) this.schizzi.fai(w.scia, 1, a.x + dx * 0.35, 0.95, a.z + dz * 0.35, { v: new THREE.Vector3(dx * 1.6, 0.4, dz * 1.6), sparso: 0.3, lato: 0.24, vita: 0.9 });
          if (w.passi && Math.floor((t0 * 3.1)) !== Math.floor(this.t * 3.1)) this.schizzi.fai(w.passi, 2, a.x, 0.1, a.z, { sparso: 0.7, lato: 0.2, vita: 0.7 });
        }
        w.o.faccia = { occhi: 'aperti', bocca: 0.1, ciglia: 0.1 };
      } else {
        // si aspettano: lui guarda lei, lei fa finta di niente, poi si scambiano
        const u = (this.t + i * 3.4) % 11, sguardo = u < 6.5 ? -lato * 0.62 : 0;
        a.y = 0; a.becco = 0; a.terra = 1; a.affanno = 0.15;
        a.imba += (Math.PI + lato * (u < 6.5 ? 0.38 : 0.12) - a.imba) * k;
        tmp.copia(u < 2.2 ? SALUTA : u < 5.2 ? RITTO : u < 8.6 ? (i ? MANI_FIANCHI : TELEFONO) : RITTO);
        if (u < 2.2) tmp.metti('avamD', 0.15 + Math.sin(this.t * 9) * 0.45, 1, 0);
        tmp.metti('guarda', sguardo, 0, -0.85);
        a.passo(tmp, dt, 7);
        const b = this.t * 0.7 + i, chiude = b % 2.3 < 0.1;
        w.o.faccia = { occhi: chiude ? 'chiusi' : 'aperti', bocca: u < 1.4 ? 0.3 : 0, ciglia: 0.15 };
      }
      w.o.disegna(a.g, a.guarda, a.petto, cam, dt);
      this.segni.scarabocchio(a.x, a.z + 0.05, a.y);
    });
    this.segni.fine();
    if (this.quadro === 'menu' && (this.cu -= dt) < 0) { this.cu = 1.6; this.schizzi.fai('cuore', 1, 0, 1.75, -0.1, { sparso: 0.4, lato: 0.2, vita: 2.2, gira: 0.8 }); }
    this.schizzi.passo(dt, cam);
  }
  libera(): void { this.palco.camera.clearViewOffset(); this.palco.scena.remove(this.radice); this.terra.libera(); this.cartelli.libera(); this.omini.forEach((x) => x.o.libera()); }
}

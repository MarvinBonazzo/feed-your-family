/** Quello che si vede di un volo: mette ogni cosa al suo posto a partire dalla simulazione, che non sa niente di grafica. */
import * as THREE from 'three/webgpu';
import type { Palco } from './scena';
import type { Partita } from '../app/partita';
import type { Ambiente } from '../gioco/livelli';
import { COMPAGNI } from '../gioco/volo';
import { LARGA, lungaDi } from '../gioco/regole';
import { EFFETTI } from '../gioco/poteri';
import { QUOTA } from '../gioco/occhio';
import { luci } from './luci';
import { via } from './via';
import { Telecamera } from './telecamera';
import { Terreno } from './mondo/terreno';
import { Cielo } from './mondo/cielo';
import { Quinte } from './mondo/quinte';
import type { Lingua, Tema } from './mondo/tipi';
import { Tratti } from './tratti';
import { Uccello, type Aspetto } from './uccello';
import { Vermi } from './vermi';
import { Avvisi } from './avvisi';
import { Attori } from './cose/attori';
import { Compagnia } from './cose/compagnia';
import { COSE_CAL, Disastri } from './disastri/regia';
import { Luce } from './cose/materia';
import type { TipoId } from '../gioco/regole';

export class VistaVolo {
  readonly radice = new THREE.Group();
  readonly occhio: Telecamera;
  readonly terreno: Terreno;
  readonly cielo: Cielo;
  readonly quinte: Quinte;
  readonly tratti = new Tratti(9000, 5);
  readonly eroe: Uccello;
  readonly compagni = [0, 1, 2].map(() => new Uccello({ spessore: 0.1, colore: '#4a4560' }));
  readonly vermi = new Vermi();
  readonly avvisi = new Avvisi();
  readonly attori: Attori;
  readonly compagnia: Compagnia;
  readonly disastri: Disastri;
  private temaOra: Ambiente | '' = '';
  private quadro = 0;
  private tq = 0;
  t = 0;
  calmo = false;
  private M = new THREE.Matrix4();
  constructor(readonly palco: Palco, readonly temi: Partial<Record<Ambiente, Tema>>, lingua: Lingua, aspetto: Partial<Aspetto> = {}) {
    const { q } = palco, fini = q.id !== 'bassa';
    this.compagnia = new Compagnia(q);
    this.disastri = new Disastri(q, this.compagnia);
    this.attori = new Attori((t) => this.disastri.attore(t) ?? this.compagnia.attore(t));
    if (!palco.scena.environment) new Luce(palco.renderer, palco.scena, 0, 9999);
    this.occhio = new Telecamera(palco.camera);
    this.terreno = new Terreno(q.id === 'alta' ? 2048 : 1024, q.anisotropia, fini);
    this.cielo = new Cielo(fini ? 4096 : 2048);
    this.quinte = new Quinte(q.gag, lingua, q.id === 'bassa' ? 1.5 : 1);
    this.eroe = new Uccello(aspetto);
    this.radice.add(this.cielo.mesh, this.terreno.gruppo, this.quinte.gruppo, this.avvisi.mesh, this.attori.gruppo, this.compagnia.gruppo, this.disastri.gruppo, this.vermi.stuolo.mesh, this.tratti.mesh);
    palco.scena.add(this.radice);
  }
  private indossa(a: Ambiente): void {
    if (a === this.temaOra) return;
    const t = this.temi[a] ?? Object.values(this.temi)[0]!;
    this.temaOra = a;
    this.terreno.tema(t); this.cielo.tema(t); this.quinte.prepara(t);
  }
  /** carica tutto quello che si incontrerà */
  async prepara(tipi: Iterable<TipoId>, passo?: (fatti: number, tutti: number) => void): Promise<void> {
    const tt = new Set(tipi), ids = Compagnia.cose(tt); let n = 0;
    for (const t of tt) for (const c of COSE_CAL[t] ?? []) ids.add(c);
    await Promise.all([this.disastri.carica(), this.compagnia.prepara(ids, () => passo?.(++n, ids.size))]);
    this.disastri.prepara(tt);
  }
  nuova(p: Partita): void { this.indossa(p.volo.p.ambiente(0)); this.quinte.nuova(p.seme); this.occhio.azzera(p.x); this.eroe.azzera(p.x); this.vermi.azzera(); this.cielo.azzera(); this.attori.azzera(); this.disastri.azzera(); }

  aggiorna(p: Partita, dt: number): void {
    const c = p.volo, { palco, eroe } = this, s = p.s;
    this.t += dt; this.tq += dt;
    if (this.tq > 1 / 7) { this.tq %= 1 / 7; this.quadro++; palco.tremito = this.quadro; }
    this.indossa(c.p.ambiente(s));
    via.aggiorna(p.tracciato, s);
    luci.inizia();
    for (const e of p.eventi) {
      if (e.t === 'cambio') eroe.spinta();
      else if (e.t === 'verme') this.vermi.prendi(c, e.i, e.tipo, e.vale, e.chi);
      else if (e.t === 'gesto' && (e.gesto === 'perfetta' || e.gesto === 'schivata' || e.gesto === 'bestia' || e.gesto === 'filo')) { eroe.esegui(e.lato, e.gesto === 'perfetta' ? e.rischio + 0.2 : e.rischio * 0.8); if (e.gesto === 'perfetta') this.occhio.strattone(0.8); }
      else if (e.t === 'colpo') { eroe.colpito(e.botta); this.occhio.colpo(1); palco.botta.value = 1; }
    }
    palco.botta.value *= Math.exp(-dt * 3);
    const ora = dt * c.tempo * p.lento;
    eroe.fatica = Math.max(0, 1 - c.vita / 45);
    eroe.muovi(p.x, c.v, ora);
    this.occhio.segui(p.tracciato, s, p.x, eroe.velLaterale, c.v, dt, this.calmo);
    palco.corsa.value += (this.occhio.velocita - palco.corsa.value) * Math.min(1, dt * 3);
    this.cielo.aggiorna(palco.camera, this.quadro, dt);
    this.corsie(p, s);
    this.quinte.aggiorna(c.p, s, palco.camera, this.t, this.quadro, dt, palco.q.lontano);
    this.avvisi.inizia(this.quadro % 5);
    this.compagnia.inizia(this.t, this.quadro);
    this.disastri.inizia(s, this.t, ora, this.quadro, palco.camera);
    this.attori.aggiorna(c, s, this.t, ora, this.quadro, palco.q.lontano * 0.8, (q) => { if (q.esito < 2 && q.manca > -0.6 - lungaDi(q.o) / q.v) this.avvisi.segna(q.o, s, q.v); });
    this.avvisi.fine();
    this.disastri.fine();
    this.compagnia.fine();
    if (this.disastri.scossa) this.occhio.scuoti(this.disastri.scossa);
    // chi vola
    const { tratti } = this, becchi: [number, number, number][] = [];
    tratti.quadro = this.quadro % 6; tratti.inizia(palco.camera);
    if (c.salvo <= 0 || c.finito || Math.floor(c.salvo * 13) % 2 === 0) { via.matrice(s, p.x, QUOTA, this.M); eroe.disegna(tratti, this.M, this.t); }
    becchi.push([...eroe.misure.petto] as [number, number, number]);
    const n = EFFETTI.stormo(c.gradi);
    for (let i = 0; i < n; i++) { const k = this.compagni[i]; k.scala = 0.62; k.muovi(p.x + COMPAGNI[i] * LARGA, c.v, ora); via.matrice(s, p.x + COMPAGNI[i] * LARGA, QUOTA + 0.15, this.M); k.disegna(tratti, this.M, this.t + i, { alfa: 0.9 }); becchi.push([...k.misure.petto] as [number, number, number]); }
    tratti.fine();
    this.vermi.aggiorna(c, s, this.t, ora || dt, becchi);
    luci.fine();
  }
  private corsie(p: Partita, s: number): void {
    const f = p.volo.p, qui = f.aperte(s - 6);
    let poi = qui, d = 9999;
    for (let q = -6; q < 200; q += 3) { const a = f.aperte(s + q); if (a[0] !== qui[0] || a[1] !== qui[1]) { poi = a; d = q; break; } }
    this.terreno.aggiorna(this.quadro % 5, qui, poi, d);
  }
  libera(): void { this.palco.scena.remove(this.radice); this.terreno.libera(); this.cielo.libera(); this.quinte.libera(); this.vermi.libera(); this.tratti.libera(); this.avvisi.libera(); this.attori.libera(); this.compagnia.libera(); this.disastri.libera(); }
}

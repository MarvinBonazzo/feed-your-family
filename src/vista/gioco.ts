/** Quello che si vede di un volo: mette ogni cosa al suo posto a partire dalla simulazione, che non sa niente di grafica. */
import * as THREE from 'three/webgpu';
import type { Palco } from './scena';
import type { Partita } from '../app/partita';
import type { Ambiente } from '../gioco/livelli';
import { COMPAGNI } from '../gioco/volo';
import { LARGA, lungaDi } from '../gioco/regole';
import { EFFETTI, FUSIONI } from '../gioco/poteri';
import { QUOTA } from '../gioco/occhio';
import { luci } from './luci';
import { via } from './via';
import { Telecamera } from './telecamera';
import { suoloU, Terreno } from './mondo/terreno';
import type { Percorso } from '../gioco/volo';
import { Cielo } from './mondo/cielo';
import { Quinte } from './mondo/quinte';
import type { Lingua, Tema } from './mondo/tipi';
import { Tratti } from './tratti';
import { ASPETTO, Uccello } from './uccello';
import { Vermi, VERMI } from './vermi';
import { Avvisi } from './avvisi';
import { Attori } from './cose/attori';
import { Compagnia } from './cose/compagnia';
import { impasta } from './cose/grana';
import { COSE_CAL, Disastri } from './disastri/regia';
import { BUIO, Gigante } from './gigante';
import { Festa } from './festa';
import { Nido, POSTI, quandoForziere } from './nido';
import { Scia, SCIE } from './scia';
import { Ago } from './ago';
import { vesti, type Cucito, type Tenuta } from './vestiti';
import { poteriAddosso, TINTE } from './poteri_addosso';
import { tinta, type V3 } from './tratti';
import { Luce } from './cose/materia';
import type { TipoId } from '../gioco/regole';

/** di che colore sono gli schizzi di ogni colpo */
const BOTTE: Record<string, string> = { botta: '#e2334a', fuoco: '#ff6a1f', acqua: '#3fa7d6', gelo: '#8fd4ff', scossa: '#ffd23d' };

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
  readonly gigante: Gigante;
  readonly festa: Festa;
  readonly nido: Nido;
  /** secondi da quando si è arrivati a casa */
  tNido = 0;
  /** da dove si parte per l'ultimo tratto */
  private daCasa = new THREE.Matrix4();
  readonly scia = new Scia();
  private ago = new Ago();
  private cucito: Cucito = vesti({});
  /** 0..1: quanto c'è da stare attenti adesso; gli effetti si fanno da parte */
  pericolo = 0;
  /** 0..1: quanto è alta la combo */
  calore = 0;
  /** vermi portati, come si vedono: salgono uno alla volta */
  private mucchio = 0;
  private temaOra: Ambiente | '' = '';
  private quadro = 0;
  private tq = 0;
  t = 0;
  calmo = false;
  private M = new THREE.Matrix4();
  constructor(readonly palco: Palco, readonly temi: Partial<Record<Ambiente, Tema>>, lingua: Lingua, tenuta: Tenuta = {}) {
    const { q } = palco, fini = q.id !== 'bassa';
    this.compagnia = new Compagnia(q);
    this.disastri = new Disastri(q, this.compagnia);
    this.gigante = new Gigante(this.disastri);
    this.festa = new Festa(q.id === 'bassa' ? 220 : q.id === 'media' ? 360 : 520);
    this.nido = new Nido(lingua);
    this.attori = new Attori((t) => this.disastri.attore(t) ?? this.compagnia.attore(t));
    if (!palco.scena.environment) new Luce(palco.renderer, palco.scena, 0, 9999);
    this.occhio = new Telecamera(palco.camera);
    this.terreno = new Terreno(q.id === 'alta' ? 2048 : 1024, q.anisotropia, fini);
    this.cielo = new Cielo(fini ? 4096 : 2048);
    this.quinte = new Quinte(q.gag, lingua, q.id === 'bassa' ? 1.5 : 1);
    this.eroe = new Uccello();
    this.indossaVestiti(tenuta);
    this.vermi.arrivato = (tipo, x, y, z) => { this.festa.verme(tipo, x, y, z, Math.round(VERMI[tipo].punti * this.molt)); this.mucchio++; };
    this.radice.add(this.cielo.mesh, this.terreno.gruppo, this.quinte.gruppo, this.avvisi.mesh, this.attori.gruppo, this.compagnia.gruppo, this.disastri.gruppo, this.nido.gruppo, this.vermi.stuolo.mesh, this.tratti.mesh, this.festa.gruppo);
    palco.scena.add(this.radice);
  }
  private molt = 1;
  /** secondi da quando ci si è accartocciati */
  tPerso = 0;
  /** nel negozio: mostra il nido da arredare al posto della strada davanti */
  vetrina: 'niente' | 'nido' = 'niente';
  parla(l: Lingua): void { this.quinte.parla(l); this.nido.parla(l); const a = this.temaOra; this.temaOra = ''; if (a) { this.indossa(a); this.nido.prepara(a); } }
  indossaVestiti(t: Tenuta): void { this.cucito = vesti(t); this.eroe.aspetto = { ...ASPETTO, ...this.cucito.aspetto }; }
  /** il cambio d'ambiente del volo infinito: a pezzetti, un lavoro per fotogramma, mentre si vola ancora in quello di prima */
  private viene: { a: Ambiente; m: number; passo: number } | null = null;
  private cambia(p: Percorso, s: number): void {
    const v = this.viene;
    if (!v) {
      const a = p.ambiente(s + 330);
      if (a === this.temaOra) return;
      if (p.ambiente(s) === a) { this.indossa(a); return; }
      let m = s; while (p.ambiente(m) !== a) m += 1;
      this.viene = { a, m: Math.round(m), passo: 0 };
      return;
    }
    const t = this.temi[v.a] ?? Object.values(this.temi)[0]!;
    if (v.passo === 0) { if (!this.quinte.prepara(t, 2, (o) => void this.palco.compila(o).catch(() => undefined))) v.passo = 1; }
    else if (v.passo === 1) { this.cielo.poi(t); v.passo = 2; }
    else if (v.passo === 2) { this.nido.prepara(v.a); v.passo = 3; }
    else if (v.passo === 3) { this.terreno.poi(t, v.m); v.passo = 4; }
    else if (v.passo === 4) {
      this.cielo.passa(Math.min(1, Math.max(0, (s - v.m + 150) / 170)));
      if (s > v.m + 70) { this.terreno.passato(); this.cielo.passato(); const via2 = this.temaOra; this.temaOra = v.a; this.viene = null; if (via2) this.quinte.scarta(via2); }
    }
  }
  private indossa(a: Ambiente): void {
    if (a === this.temaOra) return;
    const t = this.temi[a] ?? Object.values(this.temi)[0]!;
    this.temaOra = a; this.viene = null;
    this.terreno.tema(t); this.cielo.tema(t); this.quinte.prepara(t);
  }
  private caldi = new WeakSet<THREE.Object3D>();
  /** gli effetti di un ambiente, senza le cose che pesano da scaricare: si fa prima del menu, così il menu non va a scatti */
  async effetti(tipi: Iterable<TipoId>): Promise<void> { await this.palco.sali(impasta()); await this.disastri.carica(); this.disastri.prepara(new Set(tipi));
    const una = async (o: THREE.Object3D): Promise<void> => { if (!this.caldi.has(o)) { this.caldi.add(o); await this.palco.compila(o).catch(() => undefined); } }, tutti = [...this.disastri.gruppo.children];
    if (this.palco.fretta) await Promise.all(tutti.map(una)); else for (const o of tutti) await una(o);
  }
  /** carica tutto quello che si incontrerà */
  async prepara(tipi: Iterable<TipoId>, passo?: (fatti: number, tutti: number) => void, inVolo = false): Promise<void> {
    const tt = new Set(tipi), ids = Compagnia.cose(tt); let n = 0;
    for (const t of tt) for (const c of COSE_CAL[t] ?? []) ids.add(c);
    const compila = (o: THREE.Object3D, immagini?: readonly (THREE.Texture | null)[]): Promise<void> => this.palco.compila(o, immagini);
    const disastri = (): Promise<void> => this.effetti(tt);
    const cose = (): Promise<void> => this.compagnia.prepara(ids, () => passo?.(++n, ids.size), compila, inVolo);
    // in volo una cosa alla volta, perché non se ne accorga nessuno; all'inizio tutte insieme, perché si aspetti meno
    if (inVolo) { await cose(); await disastri(); } else await Promise.all([cose(), disastri()]);
  }
  nuova(p: Partita): void { if (this.viene) this.temaOra = ''; this.indossa(p.volo.p.ambiente(0)); this.quinte.nuova(p.seme); this.occhio.azzera(p.x); this.eroe.azzera(p.x); this.vermi.azzera(); this.cielo.azzera(); this.attori.azzera(); this.disastri.azzera(); this.gigante.azzera(); this.festa.azzera(); this.scia.azzera(); this.mucchio = this.calore = this.pericolo = 0; this.molt = 1; this.cielo.velo.value = 0; this.tNido = this.tPerso = 0; this.nido.azzera(); this.nido.prepara(p.volo.p.ambiente(p.volo.p.lungo)); }

  aggiorna(p: Partita, dt: number): void {
    const c = p.volo, { palco, eroe } = this, s = p.s;
    this.t += dt; this.tq += dt;
    if (this.tq > 1 / 7) { this.tq %= 1 / 7; this.quadro++; palco.tremito = this.quadro; }
    this.cambia(c.p, s);
    via.aggiorna(p.tracciato, s);
    luci.inizia();
    for (const e of p.eventi) {
      if (e.t === 'cambio') eroe.spinta();
      else if (e.t === 'verme') this.vermi.prendi(c, e.i, e.tipo, e.vale, e.chi);
      else if (e.t === 'gesto' && (e.gesto === 'perfetta' || e.gesto === 'schivata' || e.gesto === 'bestia' || e.gesto === 'filo')) {
        const bella = e.gesto === 'perfetta', forte = bella ? e.rischio + 0.2 : e.rischio * 0.8;
        eroe.esegui(e.lato, forte, bella && Math.random() < 0.6 ? this.cucito.mossa : null); this.festa.schivata(e.lato, bella ? 1.4 : 1, eroe.misure.petto, e.punti, this.colori());
        if (bella) { this.occhio.strattone(0.8); eroe.orgoglio = 1; }
      }
      else if (e.t === 'colpo') { eroe.colpito(e.botta); this.occhio.colpo(1); palco.botta.value = 1; this.festa.colpo(tinta(BOTTE[e.botta] ?? '#e2334a'), eroe.misure.petto); this.festa.persi(e.persi, eroe.misure.petto); }
      else if (e.t === 'parato') { this.occhio.colpo(0.5); this.festa.onda(tinta(TINTE.scudo), eroe.misure.petto); }
      else if (e.t === 'scudo') this.festa.onda([0.7, 0.88, 1], eroe.misure.petto);
      else if (e.t === 'ventata') this.festa.onda(tinta(TINTE.vento), eroe.misure.petto);
      else if (e.t === 'attimo') this.festa.onda(tinta(TINTE.attimo), eroe.misure.petto);
      else if (e.t === 'botto') { this.festa.onda([1, 0.7, 0.2], eroe.misure.petto); this.festa.combo(1); }
      else if (e.t === 'combo') this.festa.combo(Math.min(1.6, 0.6 + e.punti / 1500));
      else if (e.t === 'cura') { if (e.quanto > 3) this.festa.cura(eroe.misure.petto); }
      else if (e.t === 'potere') { this.festa.potere(tinta(TINTE[e.id]), eroe.misure.petto, e.id in FUSIONI); this.occhio.strattone(1); }
      else if (e.t === 'fenice') { this.festa.potere(tinta(TINTE.fenice), eroe.misure.petto, true); this.occhio.strattone(1); }
      else if (e.t === 'consegna') { this.festa.pioggia('cuore', 26, [1, 0.4, 0.5]); this.festa.pioggia('verme', 20, [1, 0.56, 0.66]); }
    }
    palco.botta.value *= Math.exp(-dt * 3);
    const ora = dt * c.tempo * p.lento;
    eroe.fatica = Math.max(0, 1 - c.vita / 45);
    eroe.muovi(p.x, c.v, ora);
    this.occhio.muro = this.disastri.muro;
    this.occhio.segui(p.tracciato, s, p.x, eroe.velLaterale, c.v, dt, this.calmo);
    palco.corsa.value += ((c.stato === 'nido' ? 0 : this.occhio.velocita) - palco.corsa.value) * Math.min(1, dt * 3);
    this.cielo.aggiorna(palco.camera, this.quadro, dt);
    this.corsie(p, s);
    this.quinte.aggiorna(c.p, s, palco.camera, this.t, this.quadro, dt, c.stato === 'nido' ? Math.max(48, palco.q.lontano * (1 - this.tNido * 0.6)) : palco.q.lontano);
    this.avvisi.inizia(this.quadro % 5);
    this.compagnia.inizia(this.t, this.quadro);
    this.disastri.inizia(s, p.x, this.t, ora, this.quadro, palco.camera);
    let vicino = 0;
    this.attori.aggiorna(c, s, this.t, ora, this.quadro, palco.q.lontano * 0.8, (q) => { if (q.esito < 1 && q.manca < 1.5 && q.manca > -lungaDi(q.o) / q.v) vicino = 1; if (q.esito < 2 && q.manca > -0.6 - lungaDi(q.o) / q.v) this.avvisi.segna(q.o, s, q.v); });
    this.avvisi.fine();
    this.gigante.aggiorna(c.p.ambiente(s), s, c.v, c.p.finale, c.p.lungo, this.t);
    this.disastri.tingi(BUIO[c.p.ambiente(s)], this.gigante.forza * 1.6);
    this.cielo.velo.value = this.gigante.velo; this.cielo.veloC.value.set(this.gigante.veloC);
    palco.calore.value += (Math.min(1, this.disastri.caldo) * (this.calmo ? 0.25 : 1) - palco.calore.value) * Math.min(1, dt * 2.5);
    this.quinte.trema = Math.min(1, this.disastri.scossa * 0.55); suoloU.trema.value = Math.min(1, this.disastri.scossa * 0.6);
    this.pericolo += (vicino - this.pericolo) * Math.min(1, dt * 6);
    this.molt = c.molt; this.calore += (Math.min(1, (c.molt - 1) / 5.5) - this.calore) * Math.min(1, dt * 3);
    this.disastri.fine();
    this.compagnia.fine();
    if (this.disastri.scossa) this.occhio.scuoti(this.disastri.scossa);
    // chi vola
    const { tratti } = this, becchi: [number, number, number][] = [];
    tratti.quadro = this.quadro % 6; tratti.inizia(palco.camera);
    this.nido.inizia(); this.casa(p, s, dt, ora);
    if (c.stato === 'nido') { /* ci pensa la scena del nido */ }
    else if (c.stato === 'perso') { this.tPerso += dt; via.matrice(s, p.x, QUOTA, this.M); eroe.palla(tratti, this.M, this.tPerso); }
    else if (this.vetrina === 'nido') { /* si guarda la casa, non chi vola */ }
    // dopo un colpo lampeggia, ma il segno nero resta pieno: è il momento in cui serve ritrovarsi
    else eroe.disegna(tratti, via.matrice(s, p.x, QUOTA, this.M), this.t, c.salvo > 0 && !c.finito && Math.floor(c.salvo * 9) % 2 ? { orlo: 0.17 } : {});
    if (c.stato !== 'nido' && c.stato !== 'perso' && this.vetrina !== 'nido') this.vestito(p, s, dt);
    this.nido.fine();
    becchi.push([...eroe.misure.petto] as [number, number, number]);
    const n = EFFETTI.stormo(c.gradi);
    for (let i = 0; i < n; i++) { const k = this.compagni[i]; k.scala = 0.62; k.muovi(p.x + COMPAGNI[i] * LARGA, c.v, ora); via.matrice(s, p.x + COMPAGNI[i] * LARGA, QUOTA + 0.15, this.M); k.disegna(tratti, this.M, this.t + i, { alfa: 0.9 }); becchi.push([...k.misure.petto] as [number, number, number]); }
    tratti.fine();
    if (c.stato === 'perso') { /* i vermi sono volati via */ } else if (c.stato !== 'nido') this.porta(c.vermi, dt); else if (this.tNido < 0.9) this.porta(c.vermi * (1 - this.tNido), 0);
    this.vermi.aggiorna(c, s, this.t, ora || dt, becchi);
    this.festa.dove = eroe.misure.petto;
    this.festa.aggiorna(palco.camera, dt * (c.stato === 'scelta' ? 0.25 : 1), this.calore, this.pericolo);
    luci.fine();
  }
  private colori(): readonly V3[] { return SCIE[this.cucito.scia].slice(1).map(tinta); }
  /** scia, vestiti, poteri: tutto quello che sta addosso a chi vola */
  private vestito(p: Partita, s: number, dt: number): void {
    const { tratti, eroe, cucito, calore } = this, c = p.volo;
    this.scia.aggiorna(tratti, s, p.x, QUOTA, this.t, dt, calore, cucito.scia, this.pericolo);
    if (cucito.semina && Math.random() < dt * (3 + calore * 14)) this.festa.semina(cucito.semina, eroe.misure.coda, this.colori());
    const a = this.ago.prendi(tratti, eroe, this.t);
    for (const q of cucito.pezzi) q.cuci!(a);
    poteriAddosso(a, c.gradi, c.scudo, this.pericolo);
    this.velocita(s, p.x, c.v);
  }
  /** righe di velocità a pennarello, ai lati */
  private velocita(s: number, x: number, v: number): void {
    const k = Math.max(0, Math.min(1, (v - 15) / 10)) * (this.calmo ? 0.3 : 1) + this.gigante.forza * 0.3; if (k < 0.05) return;
    for (let i = 0; i < 12; i++) {
      const giro = Math.floor((s * 1.5) / 60 + i / 12), u = ((s * 1.5) / 60 + i / 12) % 1, r = (n: number): number => { const z = Math.sin(giro * 12.9 + i * 78.2 + n * 37.7) * 43758.5; return z - Math.floor(z); }, l = i % 2 ? 1 : -1, d = 44 - u * 50, X = x * 0.5 + l * (6.5 + r(1) * 7), Y = 1.5 + r(2) * 7, lunga = 3 + 5 * k * r(3), pp: V3[] = [0, 0.5, 1].map((w) => { via.punto(s + d + w * lunga, X, Y, this.q); return [this.q.x, this.q.y, this.q.z] as V3; });
      this.tratti.linea(pp, (w) => 0.05 * Math.sin(w * 3.14) + 0.012, '#8d8798', { alfa: 0.5 * k * Math.sin(u * 3.14), morbida: false, seme: i });
    }
  }
  /** il mucchio di vermi sotto alle zampe: cresce, ma non copre mai la strada */
  private porta(vermi: number, dt: number): void {
    if (this.mucchio > vermi) this.mucchio = vermi; else this.mucchio += (vermi - this.mucchio) * Math.min(1, dt * 1.5);
    const n = Math.min(26, Math.ceil(Math.sqrt(this.mucchio) * 1.7)), [x, y, z] = this.eroe.misure.zampe, k = Math.min(1, n / 26), t = this.t, G = 1 - 0.34 * this.pericolo;
    for (let i = 0; i < n; i++) { const a = i * 2.4, r = Math.sqrt(i) * 0.082 * G, dy = Math.sin(t * 6 + i) * 0.015; this.vermi.mostra(i % 9 === 8 ? 1 : 0, x + Math.cos(a) * r * 1.35 - this.eroe.inclinazione * 0.12, y - 0.1 + Math.sin(a) * r * 0.62 + dy - k * 0.06, z + 0.06 + i * 0.004, (0.36 + k * 0.1) * G, t, i, a * 0.4); }
  }
  /** Il nido in fondo al livello, e quelli accanto a cui si passa nel volo infinito. */
  private casa(p: Partita, s: number, dt: number, ora: number): void {
    const c = p.volo, f = c.p, L = 17, { nido, tratti, eroe, palco } = this;
    for (const m of f.nidi) { const d = m - s; if (d > -9 && d < 135) { const l = Math.floor(m / 900) % 2 ? 1 : -1, dato = d < 0.5; nido.scena(f.ambiente(m), m, l * 9.4, this.t, ora, this.quadro, tratti, { sazi: dato ? 3 : 0, mangia: -1, punto: 0, festa: dato ? 1 : 0, scala: 0.95 }); } }
    if (this.vetrina === 'nido') { const a = f.ambiente(s); nido.scena(a, s + 9, 0, this.t, dt, this.quadro, tratti, { sazi: 3, mangia: -1, punto: 0, festa: 0 }); return; }
    if (f.lungo + L - s > 150 || !Number.isFinite(f.finale)) return;
    const a = f.ambiente(f.lungo);
    if (c.stato !== 'nido') { via.matrice(s, p.x, QUOTA, this.daCasa); nido.scena(a, f.lungo + L, 0, this.t, ora, this.quadro, tratti, { sazi: 0, mangia: -1, punto: 0, festa: 0, alfa: Math.min(1, (150 - f.lungo - L + s) / 20) }); return; }
    this.tNido += dt; this.piccoliOra = c.piccoli;
    nido.pranzo(a, f.lungo + L, this.daCasa, { t: this.tNido, piccoli: c.piccoli, dt }, this.t, this.quadro, tratti, eroe, this.vermi, this.festa, () => { const g = this.ago.prendi(tratti, eroe, this.t); for (const q of this.cucito.pezzi) q.cuci!(g); });
    // l'obiettivo si avvicina e gira appena attorno
    const k = Math.min(1, this.tNido / 1.5), e = k * k * (3 - 2 * k), stretto = palco.camera.aspect < 0.9, g = Math.sin(this.t * 0.22) * 0.55, su = POSTI[a].su, [ox, oy, oz] = nido.punto(g * (stretto ? 0.3 : 0.6), su + 0.85, stretto ? 12.4 : 7.9), [mx, my, mz] = nido.punto(stretto ? -0.12 : 0.35, su + (stretto ? -0.75 : -0.3), 0), o = this.occhio.occhio, q = this.occhio.mira, w = (x: number, y: number): number => x + (y - x) * e;
    this.occhio.ferma(w(o.x, ox), w(o.y, oy), w(o.z, oz), w(q.x, mx), w(q.y, my), w(q.z, mz), w(palco.camera.fov, stretto ? 50 : 44));
  }
  /** il forziere si è aperto? */
  get aperto(): boolean { return this.tNido > quandoForziere(this.piccoliOra) + 0.6; }
  private piccoliOra = 1;
  private q = new THREE.Vector3();
  private corsie(p: Partita, s: number): void {
    const f = p.volo.p, qui = f.aperte(s - 6);
    let poi = qui, d = 9999;
    for (let q = -6; q < 200; q += 3) { const a = f.aperte(s + q); if (a[0] !== qui[0] || a[1] !== qui[1]) { poi = a; d = q; break; } }
    this.terreno.aggiorna(this.quadro % 5, qui, poi, d);
  }
  libera(): void { this.palco.scena.remove(this.radice); this.terreno.libera(); this.cielo.libera(); this.quinte.libera(); this.vermi.libera(); this.tratti.libera(); this.avvisi.libera(); this.attori.libera(); this.compagnia.libera(); this.disastri.libera(); this.festa.libera(); this.nido.libera(); }
}

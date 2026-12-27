/** Il direttore: carica, mette in scena, fa correre, ascolta quello che succede e decide cosa si vede e cosa si sente. */
import * as THREE from 'three/webgpu';
import { Palco, qualitaIniziale, type Livello } from '../vista/scena';
import { VistaCorsa } from '../vista/gioco';
import { Vetrina } from '../vista/vetrina';
import { Cose } from '../vista/cose/cose';
import { Luce } from '../vista/cose/materia';
import { scordaOggetti } from '../vista/cose/oggetti';
import { scordaPersone } from '../vista/cose/gente';
import { TEMI } from '../vista/temi';
import type { Tema } from '../vista/temi/tipi';
import { G } from '../vista/moto/pose';
import { Vestiario } from '../vista/vestiti/vestiario';
import { volantino } from '../vista/vestiti/figurina';
import { Schermi, type Palcoscenico, type Risultato } from '../ui/schermi';
import { Hud, type Lezione } from '../ui/hud';
import { logo } from '../ui/logo';
import { el } from '../ui/base';
import { suono, type Brano, type Effetto } from '../audio/suono';
import { con, lingua, linguaDelBrowser, parla, t } from '../testi';
import { CAPI, TIPI, corsieDi, type Capo, type Mossa } from '../gioco/regole';
import { CORSE, LIVELLI, type CorsaId } from '../gioco/livelli';
import type { Evento } from '../gioco/corsa';
import { esitoDi } from '../arbitro/arbitro';
import { gettone, semeDi } from '../arbitro/seme';
import { codifica } from '../arbitro/traccia';
import * as archivio from '../classifica/archivio';
import { Partita } from './partita';
import { Comandi } from './comandi';
import { aperto, dati, salva, segnaCorsa, type Chi, type Tenuta } from './memoria';
import { Voce } from './voce';

type Stato = 'carico' | 'menu' | 'corsa' | 'pausa' | 'scena' | 'fine';
const ORDINE = LIVELLI.map((l) => l.id), dorme = (ms: number): Promise<void> => new Promise((ok) => setTimeout(ok, ms)), fotogramma = (): Promise<void> => new Promise((ok) => requestAnimationFrame(() => ok()));
/** quanto si resta al menu del tema del prossimo livello; l'infinita prende in prestito il mondo dei livelli già visti */
const temaDi = (id: CorsaId, seme: number): Tema => { if (id !== 'infinita') return TEMI[id] ?? TEMI.matrimonio; const v = ORDINE.filter((l) => dati.baciati.includes(l) && TEMI[l]); return TEMI[v[seme % Math.max(1, v.length)] ?? 'matrimonio'] ?? TEMI.matrimonio; };

export class App implements Palcoscenico {
  stato: Stato = 'carico';
  palco!: Palco;
  private luce!: Luce;
  private hud!: Hud;
  private schermi = new Schermi(this);
  private comandi = new Comandi(document.getElementById('tela')!);
  private velo = document.getElementById('velo')!;
  private vetrina: Vetrina | null = null;
  vista: VistaCorsa | null = null;
  partita: Partita | null = null;
  private corsa: CorsaId = 'matrimonio';
  private gettone = '';
  private chi = '';
  private cose: { chiave: string; c: Cose; pronta: Promise<void> } | null = null;
  private vestiari = new Map<string, Vestiario>();
  private fogliAmbo: { io: Vestiario; amata: Vestiario } | null = null;
  private volantini = new Map<string, THREE.Mesh>();
  private voce = new Voce((s, amata) => this.hud?.parla(dati.sottotitoli ? s : null, amata));
  private prima = 0;
  private fase = 0;
  private conta = 0;
  private nuoveCombo: string[] = [];
  private tFine = 0;
  private seme = 0;
  private guida: Worker | null = null;
  private amata: Partita | null = null;
  private amataProgramma: (readonly [number, 'sx' | 'dx' | 'su' | 'giu'])[] = [];
  private amataFino = 0;
  private lezione = false;
  private occupato = false;
  private readonly q = new URLSearchParams(location.search);
  private tempi: number[] = [];
  private readonly prove = archivio.PROVE;

  // ---------------------------------------------------------------- partenza
  async parti(): Promise<void> {
    parla(dati.lingua ?? linguaDelBrowser());
    document.documentElement.classList.toggle('ridotto', dati.ridotto);
    await Promise.all(['20px Pennarello', '20px Mano'].map((f) => document.fonts.load(f)));
    this.dici(t().carico, 0);
    await fotogramma();
    try {
      const v = this.q.get('q') as Livello | null, scelta = v ?? (dati.qualita === 'auto' ? (dati.autoQ ?? qualitaIniziale()) : dati.qualita);
      this.palco = await Palco.crea(document.getElementById('tela') as HTMLCanvasElement, scelta);
    } catch { this.dici(t().errore); return; }
    this.chi = await archivio.chi();
    const { q } = this.palco;
    this.luce = new Luce(this.palco.renderer, this.palco.scena, q.ombre, q.lontano);
    this.hud = new Hud(() => this.pausa());
    this.hud.mostra(false);
    this.comandi.pausa = () => { if (this.stato === 'corsa') this.pausa(); };
    addEventListener('resize', () => this.palco.misura());
    document.addEventListener('visibilitychange', () => { if (document.hidden && this.stato === 'corsa') this.pausa(); });
    addEventListener('pointerdown', () => suono.sveglia(), { capture: true });
    addEventListener('keydown', () => suono.sveglia(), { capture: true });
    addEventListener('popstate', () => { this.guardia = false; if (this.stato === 'corsa') this.pausa(); else if (this.schermi.dove !== 'menu') { if (!this.schermi.indietro()) this.alMenu(); } if (this.schermi.dove !== 'menu') this.proteggi(); });
    // nel camerino si gira col dito
    let mx = 0;
    window.addEventListener('pointerdown', (e) => { const v = this.vetrina; if (!v || this.schermi.dove !== 'armadio' || (e.target as HTMLElement).closest('.armadio, button')) return; v.tenuto = true; mx = e.clientX; });
    window.addEventListener('pointermove', (e) => { const v = this.vetrina; if (!v?.tenuto) return; v.mano += (e.clientX - mx) * 0.012; mx = e.clientX; });
    for (const n of ['pointerup', 'pointercancel'] as const) addEventListener(n, () => { if (this.vetrina) this.vetrina.tenuto = false; });
    if (this.q.has('fps')) this.hud.misura('…');
    await this.palcoMenu(Schermi.tocca());
    // il primo livello si scarica mentre si sceglie
    void this.carica(Schermi.tocca());
    void archivio.spedisci();
    if (dati.scelto) this.schermi.menu(); else { this.vetrina!.quadro = 'scelta'; this.schermi.scelta(() => { this.gioca('matrimonio'); }); }
    this.stato = 'menu';
    suono.suona('menu');
    requestAnimationFrame((x) => { this.prima = x; this.giro(x); });
    await fotogramma();
    await fotogramma();
    this.scopri();
  }
  private guardia = false;
  /** il tasto "indietro" del telefono torna al menu o mette in pausa, invece di uscire */
  private proteggi(): void { if (this.guardia) return; this.guardia = true; history.pushState({ wk: 1 }, ''); }
  private dici(s: string, u?: number): void {
    const v = this.velo.firstElementChild!;
    if (!v.querySelector('canvas')) { const c = el('canvas'); logo(c, 840); v.replaceChildren(c, el('div'), el('div', { style: 'width:min(60vw,300px);height:8px;border:2px solid #17151a;border-radius:9px;overflow:hidden' }, el('i', { style: 'display:block;height:100%;background:#e2334a;transform-origin:left;transform:scaleX(0);transition:transform .2s' }))); }
    v.children[1].textContent = s;
    const b = v.children[2] as HTMLElement;
    b.style.visibility = u === undefined ? 'hidden' : '';
    if (u !== undefined) (b.firstElementChild as HTMLElement).style.transform = `scaleX(${u})`;
  }
  private scopri(): void { this.velo.classList.add('via'); }
  private async copri(): Promise<void> { this.velo.classList.remove('via'); suono.fai('foglio', 0.8); await dorme(330); }

  // ---------------------------------------------------------------- vestiti
  private vestiario(chi: Chi, tenuta?: Tenuta, tutti = true): Vestiario {
    const sesso = chi === 'io' ? dati.io : dati.amata, gemelli = chi === 'amata' && dati.io === dati.amata, tt = tenuta ?? dati.addosso[chi][sesso], k = `${chi}${sesso}${gemelli}${tutti}${lingua()}${JSON.stringify(Object.entries(tt).sort())}`;
    let v = this.vestiari.get(k);
    if (!v) this.vestiari.set(k, (v = new Vestiario(sesso, tt, this.palco.q.id === 'bassa' ? 768 : 1024, tutti, gemelli)));
    else { this.vestiari.delete(k); this.vestiari.set(k, v); }
    // se ne tengono pochi: quelli usati per ultimi
    while (this.vestiari.size > 6) { const [k0, v0] = this.vestiari.entries().next().value!; if (v0 === this.fogliAmbo?.io || v0 === this.fogliAmbo?.amata) { this.vestiari.delete(k0); this.vestiari.set(k0, v0); continue; } this.vestiari.delete(k0); v0.libera(); }
    return v;
  }
  private foglietto(c: Capo): THREE.Mesh {
    const capo = this.fogliAmbo!.io.capi[c];
    let m = this.volantini.get(capo.id);
    if (!m) this.volantini.set(capo.id, (m = volantino(capo)));
    return m.clone();
  }

  // ---------------------------------------------------------------- caricamenti
  private carica(id: CorsaId, fatto?: (u: number) => void): Promise<void> {
    const chiave = `${id}/${lingua()}`;
    if (this.cose?.chiave === chiave) return this.cose.pronta;
    const { q } = this.palco, c = new Cose(q.id === 'alta', q.ombre > 0, q.campioni, q.lontano), tema = temaDi(id, this.seme);
    c.suona = (n, lato) => suono.fai(n, n === 'lancio' ? 0.75 : 0.55, { lato });
    c.figura = (x) => this.foglietto(x);
    const vecchia = this.cose, prova = async (): Promise<void> => { for (let i = 0; ; i++) try { await c.prepara(id, tema.striscione[lingua()], tema.tinta, (u) => fatto?.(u)); return; } catch (e) { if (i > 3) throw e; await dorme(700 * (i + 1)); } };
    this.cose = { chiave, c, pronta: prova().then(async () => { if (vecchia && this.cose?.c === c) { await Promise.all([scordaOggetti(c.usa), scordaPersone(c.usa)]); } }) };
    return this.cose.pronta;
  }
  private async palcoMenu(id: CorsaId): Promise<void> {
    this.togliCorsa();
    const tema = temaDi(id, this.seme);
    if (this.vetrina && this.vetrina.tema === tema && this.vetrina.lingua === lingua()) { this.vesti('io'); this.vesti('amata'); return; }
    this.vetrina?.libera();
    this.vetrina = new Vetrina(this.palco, tema, lingua(), this.vestiario('io').aspetti[5], this.vestiario('amata').aspetti[5]);
    while (this.vetrina.prepara()) await fotogramma();
  }
  private togliCorsa(): void { this.vista?.libera(); this.vista = null; this.partita = null; this.guida?.terminate(); this.guida = null; this.amata = null; }

  // ---------------------------------------------------------------- le richieste dei menu
  gioca(id: CorsaId): void { void this.comincia(id); }
  riprova(): void { if (this.occupato || !this.vista) return; this.schermi.via(); this.nuova(); }
  riprendi(): void { if (this.stato !== 'pausa') return; this.schermi.via(); this.stato = 'corsa'; this.comandi.blocca(true); this.collega(true); suono.piano(1); this.voce.riprendi(); }
  alMenu(poi?: 'armadio'): void { void this.torna(poi); }
  quadro(q: 'menu' | 'scelta' | 'io' | 'amata', x: number, y: number): void { const v = this.vetrina; if (!v || this.vista) return; v.quadro = q; v.pannello = { x, y }; if (this.schermi.dove !== 'menu') this.proteggi(); }
  vesti(chi: Chi, prova?: Tenuta): void { this.vetrina?.vesti(chi, this.vestiario(chi, prova, !prova).aspetti[5]); }
  gioia(): void { this.vetrina?.gioia(); }
  lingua(l: 'it' | 'en'): void { parla(l); if (this.vetrina && !this.vista) void this.palcoMenu(this.vetrina.tema.id); void this.voce.prepara(this.corsa); }
  qualita(): void { try { sessionStorage.setItem('wk-opzioni', '1'); } catch { /* pazienza */ } dati.autoQ = undefined; salva(); location.reload(); }
  ridotto(): void { document.documentElement.classList.toggle('ridotto', dati.ridotto); if (this.vista) this.vista.occhio.scosse = dati.ridotto ? 0 : 1; }
  classifica(id: CorsaId, strada: (v: readonly import('../classifica/regole').Voce[], mie: ReadonlySet<string>) => void): Promise<archivio.Classifica> { return archivio.scarica(id, (c) => strada(c.voci, c.mie)); }
  async cancella(): Promise<boolean> { dati.record = {}; salva(); return archivio.cancella(); }

  // ---------------------------------------------------------------- corsa
  private async comincia(id: CorsaId): Promise<void> {
    if (this.occupato) return;
    this.occupato = true;
    try {
      suono.sveglia();
      this.dici(t().corsa[id]);
      await this.copri();
      this.schermi.via();
      this.hud.mostra(false);
      suono.zitto(0.4);
      this.stato = 'carico';
      this.vetrina?.libera(); this.vetrina = null;
      this.togliCorsa();
      this.corsa = id;
      this.seme = Math.floor(Math.random() * 1e6);
      let ultimo = 0;
      await Promise.all([this.carica(id, (u) => { if (u - ultimo > 0.04) { ultimo = u; this.dici(t().carico, u); } }), this.voce.prepara(id)]);
      if (id !== 'infinita') suono.precarica(id);
      this.fogliAmbo = { io: this.vestiario('io'), amata: this.vestiario('amata') };
      const c = this.cose!.c, tema = temaDi(id, this.seme), v = (this.vista = new VistaCorsa(this.palco, tema, lingua(), this.fogliAmbo.io.aspetti[5], this.fogliAmbo.amata.aspetti[5], c, this.luce, this.seme));
      v.figura = (x) => this.foglietto(x);
      v.suona = (n) => this.rumoreScena(n);
      v.occhio.scosse = dati.ridotto ? 0 : 1;
      while (v.cartelli.prepara(14)) await fotogramma();
      this.nuova();
      this.stato = 'carico';
      this.voce.zitta();
      // si disegna tutto una volta di nascosto: la scheda video prepara i programmi adesso, non al primo ostacolo
      const mostra = c.mostra(), carte = new THREE.Group();
      CAPI.forEach((x, i) => { const f = this.foglietto(x); f.position.set(i - 2, 1, -6); carte.add(f); });
      this.palco.scena.add(mostra, carte);
      v.schizzi.fai('stella', 1, 0, 1, -5);
      v.amata.visibile = v.amata.mesh.visible = true;
      for (let i = 0; i < 3; i++) { v.aggiorna(this.partita!, 1 / 60); this.palco.disegna(); await fotogramma(); }
      this.palco.scena.remove(mostra, carte);
      await this.palco.finito();
      this.nuova();
      this.scopri();
    } catch (e) { console.warn(e); this.dici(t().nonCaricato); await dorme(1800); await this.torna(); } finally { this.occupato = false; }
  }
  /** un'altra partita nello stesso posto: subito */
  private nuova(): void {
    const v = this.vista!;
    this.lezione = this.corsa === 'matrimonio' && !dati.lezione;
    const prova = this.prove ? this.q.get('gettone') : null;
    this.gettone = prova ?? gettone(this.lezione);
    const p = (this.partita = new Partita(this.corsa, semeDi(this.chi, this.gettone)));
    this.fogliAmbo = { io: this.vestiario('io'), amata: this.vestiario('amata') };
    v.eroe.cambia(this.fogliAmbo.io.aspetti[5]); v.amata.cambia(this.fogliAmbo.amata.aspetti[5]);
    v.davanti = null;
    v.nuova(p);
    this.palco.camera.clearViewOffset();
    this.hud.prepara(this.fogliAmbo.io.capi, dati.io, this.corsa === 'infinita');
    this.hud.mostra(true);
    this.nuoveCombo = [];
    this.fase = 0; this.conta = 0; this.tFine = 0;
    this.stato = 'corsa';
    this.palco.botta.value = 0;
    this.collega(true);
    this.comandi.blocca(true);
    this.proteggi();
    suono.piano(1);
    suono.suona(this.corsa as Brano);
    suono.intensita(0);
    this.voce.comincia(this.corsa, this.lezione);
    if (this.corsa === 'infinita') this.cercaAmata(p.seme);
  }
  private collega(si: boolean): void { this.comandi.su = si ? (a) => { if (this.stato === 'corsa') this.partita?.premi(a); } : null; }
  pausa(): void {
    if (this.stato !== 'corsa') return;
    this.stato = 'pausa';
    this.collega(false);
    this.comandi.blocca(false);
    suono.piano(0.35); suono.vento(0);
    this.voce.zitta();
    this.schermi.pausa();
  }
  private async torna(poi?: 'armadio'): Promise<void> {
    if (this.occupato && this.stato !== 'carico') return;
    this.occupato = true;
    this.collega(false); this.comandi.blocca(false);
    this.voce.zitta();
    this.dici('');
    await this.copri();
    this.hud.mostra(false); this.schermi.via(); suono.vento(0); suono.piano(1);
    this.stato = 'menu';
    await this.palcoMenu(Schermi.tocca());
    suono.suona('menu');
    if (poi === 'armadio') this.schermi.armadio('io'); else this.schermi.menu();
    await fotogramma();
    this.scopri();
    this.occupato = false;
    void this.carica(Schermi.tocca());
  }

  // ---------------------------------------------------------------- la persona amata che corre davanti
  private cercaAmata(seme: number): void {
    this.guida?.terminate();
    this.amata = null; this.amataProgramma = []; this.amataFino = 0;
    const w = (this.guida = new Worker(new URL('./guida.worker.ts', import.meta.url), { type: 'module' }));
    w.onmessage = (e: MessageEvent<{ comandi: [number, 'sx' | 'dx' | 'su' | 'giu'][]; fino: number }>) => {
      if (this.guida !== w) return;
      this.amataProgramma.push(...e.data.comandi); this.amataFino = e.data.fino;
      if (!this.amata) { this.amata = new Partita('infinita', seme); this.amata.programma = this.amataProgramma; }
    };
    w.postMessage({ seme });
  }
  private chiede = false;
  private guidaAmata(p: Partita, dt: number): void {
    const a = this.amata, v = this.vista!;
    if (!a) return;
    // resta sempre un po' più avanti: aspetta se ci si attarda, allunga se ci si avvicina
    const gap = a.s - p.s, meta = 24 + Math.min(12, p.s / 200);
    if (a.corsa.s < this.amataFino - 4) { let resto = Math.min(gap < 0 ? 0.6 : 0.1, dt * p.lento * Math.max(0.35, Math.min(gap < meta - 8 ? 3 : 1.6, 1 + (meta - gap) * 0.07))); while (resto > 0) { a.avanza(Math.min(resto, 1 / 30)); resto -= 1 / 30; } }
    if (this.amataFino - a.corsa.s < 260 && !this.chiede && this.guida) { this.chiede = true; this.guida.postMessage({ ancora: true }); const f = this.amataFino, w = this.guida, t0 = setInterval(() => { if (this.amataFino !== f || this.guida !== w) { this.chiede = false; clearInterval(t0); } }, 200); }
    v.davanti = gap > 6 ? { corsa: a.corsa, x: a.x, y: a.y, s: a.s } : null;
  }

  // ---------------------------------------------------------------- ogni fotogramma
  private giro(ora: number): void {
    requestAnimationFrame((x) => this.giro(x));
    const ms = ora - this.prima, dt = Math.min(0.1, Math.max(0, ms / 1000));
    this.prima = ora;
    if (this.q.has('fps')) this.misura(ms);
    if (this.stato === 'carico') return;
    if (this.vista && this.partita) this.scena(this.vista, this.partita, dt, ms); else if (this.vetrina) this.vetrina.aggiorna(dt); else return;
    this.palco.disegna();
  }
  private misura(ms: number): void { this.tempi.push(ms); if (this.tempi.length >= 60) { const v = this.tempi.sort((a, b) => a - b), m = v.reduce((a, b) => a + b, 0) / v.length; this.hud.misura(`${Math.round(1000 / m)} fps · max ${Math.round(v[v.length - 1])} ms · ${this.palco.q.id} ×${this.palco.scala.toFixed(2)} · ${this.palco.webgpu ? 'WebGPU' : 'WebGL2'}`); this.tempi = []; } }
  private scena(v: VistaCorsa, p: Partita, dt: number, ms: number): void {
    if (this.stato === 'pausa') return;
    const c = p.corsa;
    if (this.stato === 'corsa') {
      this.palco.ritmo(ms);
      this.impara();
      this.insegna(p);
      if (this.corsa === 'infinita') this.guidaAmata(p, dt);
      p.avanza(dt * this.passoProve);
      v.aggiorna(p, dt * this.passoProve);
      this.ascolta(p.eventi, p);
      this.passi(v, p);
      this.hud.punti(c.punti);
      this.hud.avanti(p.s / c.p.lungo, this.corsa === 'infinita' ? Math.floor(p.s) : null);
      this.hud.passo(dt, c.resta);
      suono.vento(Math.min(0.5, Math.max(0, (c.v - 9) / 14)) * (c.modo === 'aria' ? 1.5 : 1));
      suono.intensita(c.molt >= 6 ? 3 : c.molt >= 3 ? 2 : c.comboLunga >= 1 || p.s > 90 ? 1 : 0, 0.5);
      this.voce.passo(dt, p);
      if (c.stato !== 'corre') this.arrivo(p);
    } else {
      v.aggiorna(p, dt);
      const r = v.regia;
      if (r) r.festa = this.fogliAmbo?.io.aspetti[5].festa;
      if (this.stato === 'scena' && r?.pronta && (this.tFine += dt) > 0.15) this.mostraFine();
      if (this.stato === 'fine' && r) this.spostaCamera(dt);
    }
  }
  /** solo per le prove: il tempo può correre più in fretta */
  passoProve = 1;
  private spostaCamera(dt: number): void {
    // la coppia si sposta nello spazio che il pannello lascia libero
    const q = document.querySelector('.fine')?.getBoundingClientRect(), { largo, alto } = this.palco, o = largo > alto, k = 1 - Math.exp(-dt * 4);
    this.off.x += ((o && q ? (largo - q.left) / 2 : 0) - this.off.x) * k; this.off.y += ((!o && q ? (alto - q.top) / 2 : 0) - this.off.y) * k;
    this.palco.camera.setViewOffset(largo, alto, this.off.x, this.off.y, largo, alto);
  }
  private off = { x: 0, y: 0 };
  /** se anche al minimo si va piano, la prossima volta si parte con una grafica più leggera */
  private impara(): void { if (dati.qualita !== 'auto' || this.prove || this.palco.scala > 0.6 || this.palco.q.id === 'bassa') return; const n: Livello = this.palco.q.id === 'alta' ? 'media' : 'bassa'; if (dati.autoQ !== n) { dati.autoQ = n; salva(); } }

  private passi(v: VistaCorsa, p: Partita): void {
    const c = p.corsa, f = v.anima.fase, prima = this.fase;
    this.fase = f;
    if (c.modo !== 'terra' && c.modo !== 'sopra') return;
    const batte = (x: number): boolean => (prima <= f ? prima < x && f >= x : prima < x || f >= x);
    if (!batte(0.1) && !batte(0.6)) return;
    this.conta++;
    const o = c.preso >= 0 ? c.p.ostacoli[c.preso] : null;
    if (c.modo === 'sopra' && o) suono.fai(o.tipo === 'auto' ? 'lamiera' : 'passo_legno', 0.6); else suono.fai(`passo_${v.tema.passo}` as Effetto, 0.5, { lato: this.conta % 2 ? 0.12 : -0.12 });
    const d = this.fogliAmbo!.io.aspetti[5];
    // un pizzico di polvere a ogni passo: più si va forte, più resta indietro
    if (!d.passi && c.modo === 'terra') v.schizzi.fai('sbuffo', 1, p.x + (this.conta % 2 ? 0.12 : -0.12), 0.07, v.origine - p.s + 0.3, { v: new THREE.Vector3(0, 0.5, c.v * 0.12), sparso: 0.4, lato: 0.1 + c.v * 0.005, vita: 0.3, cresce: 1.7 });
    if (d.passi) v.schizzi.fai(d.passi, 1, p.x, p.y + 0.08, v.origine - p.s + 0.25, { sparso: 0.5, lato: 0.24, vita: 0.6 });
    if (d.scia) v.schizzi.fai(d.scia, 1, p.x, p.y + 0.95, v.origine - p.s + 0.4, { v: new THREE.Vector3(0, 0.35, 0.8), sparso: 0.4, lato: 0.26, vita: 0.7 });
  }
  private ascolta(ee: readonly Evento[], p: Partita): void {
    const c = p.corsa, v = this.vista!, z = v.origine - p.s, h = this.hud;
    for (const e of ee) switch (e.t) {
      case 'salto': suono.fai('salto', 0.55); break;
      case 'scivola': suono.fai('scivola', 0.7); v.schizzi.fai('sbuffo', 3, p.x, 0.12, z + 0.3, { v: new THREE.Vector3(0, 0.6, 1.5), sparso: 0.8, lato: 0.28, vita: 0.5 }); break;
      case 'picchiata': suono.fai('picchiata', 0.7); break;
      case 'cambio': suono.fai('cambio', 0.32); break;
      case 'atterra': suono.fai('atterra', 0.55); v.schizzi.fai('sbuffo', 2, p.x, 0.08, z + 0.1, { v: new THREE.Vector3(0, 0.4, 0.8), sparso: 1, lato: 0.24, vita: 0.4 }); break;
      case 'sbatte': suono.fai('legno', 0.7); break;
      case 'mossa': {
        h.mossa(e.mossa, e.punti, e.molt, e.rischio);
        suono.fai(`su${Math.min(9, Math.max(0, c.comboLunga - 1))}` as Effetto, 0.5);
        this.colpoDi(e.mossa, e.o, p);
        this.voce.evento('mossa', e.mossa, c.molt);
        break;
      }
      case 'combo': dati.combo[e.id] = (dati.combo[e.id] ?? 0) + 1; if (dati.combo[e.id] === 1) this.nuoveCombo.push(e.id); h.combo(t().nomi[e.id], e.punti); suono.fai('nome', 0.8); v.schizzi.fai('stella', 6, p.x, p.y + 1.5, z, { sparso: 2.4, lato: 0.26, vita: 0.9, peso: 3 }); break;
      case 'finecombo': h.finecombo(); break;
      case 'colpo': {
        const { io } = this.fogliAmbo!;
        v.eroe.cambia(io.aspetti[c.capi]);
        h.perso(e.capo);
        if (c.stato === 'corre') h.avviso(t().perso, e.capo, dati.io);
        suono.fai('colpo', 1); suono.fai('fiato', 0.8); suono.ovatta(2.2);
        v.schizzi.fai('stella', 5, p.x, p.y + 1.3, z - 0.3, { sparso: 3, lato: 0.28, vita: 0.7, peso: 5 });
        p.ferma = 0.085;
        navigator.vibrate?.(dati.ridotto ? 0 : 60);
        this.voce.evento('colpo', e.capo);
        if (this.lezione) this.voce.zitta();
        break;
      }
      case 'ripreso': v.eroe.cambia(this.fogliAmbo!.io.aspetti[c.capi]); h.ripreso(e.capo); h.avviso(t().ripreso, e.capo, dati.io); suono.fai('ripreso', 0.9); v.schizzi.fai('stellina', 6, p.x, p.y + 1.1, z, { sparso: 2, lato: 0.22, vita: 0.7 }); this.voce.evento('ripreso', e.capo); break;
      default: break;
    }
  }
  /** il rumore e il fermo immagine di ogni mossa */
  private colpoDi(m: Mossa, i: number, p: Partita): void {
    const o = p.corsa.p.ostacoli[i], v = this.vista!, d = v.cose.dove(i), z = v.origine - p.s;
    if (m === 'parkour') suono.fai(o && /transenna|barriera/.test(o.tipo) ? 'metallo' : 'legno', 0.7);
    else if (m === 'rimbalzo') suono.fai('molla', 0.8);
    else if (m === 'tetto') suono.fai(o?.tipo === 'auto' ? 'lamiera' : 'legno', 0.8);
    else if (m === 'schivata') { suono.fai('schivata', 0.6); if (d) v.schizzi.fai('riga', 3, p.x + Math.sign(d.x - p.x) * 0.5, 1.1, z, { v: new THREE.Vector3(0, 0, 3), sparso: 0.6, lato: 0.3, vita: 0.35 }); }
    else if (m === 'volante' || m === 'laterale') { suono.fai('calcio', 1); suono.fai('cade', 0.7, { tono: 0.9 }); p.ferma = 0.075; this.scoppia(v, m === 'volante' ? [G.puntaD, G.cavigliaD] : [G.puntaD, G.puntaS], d, 1.05, 0.34); }
    else if (m === 'spinta') { suono.fai('spinta', 0.9); p.ferma = 0.04; this.scoppia(v, [G.manoS, G.manoD], d, 0.7, 0.28); }
    else if (m === 'atterramento') { suono.fai('spinta', 0.9); suono.fai('cade', 0.8); p.ferma = 0.055; if (d) v.schizzi.fai('botto', 1, d.x, 0.35, d.z + 0.3, { sparso: 0, lato: 0.7, vita: 0.28 }); }
    else if (m === 'trampolino') { suono.fai('balzo', 0.9); suono.fai('calcio', 0.6); p.ferma = 0.05; if (d) v.schizzi.fai('botto', 1, d.x, 1.7, d.z, { sparso: 0, lato: 0.7, vita: 0.28 }); }
  }
  /** lo scoppio sta dove si tocca davvero, dietro a chi colpisce e davanti a chi le prende; ai lati volano due stelline */
  private scoppia(v: VistaCorsa, punti: readonly number[], d: THREE.Vector3 | null, lato: number, vita: number): void {
    if (!d) return;
    const { g } = v.anima, dx = d.x, dz = d.z, i = punti.reduce((a, b) => (Math.hypot(g[a * 3] - dx, g[a * 3 + 2] - dz) <= Math.hypot(g[b * 3] - dx, g[b * 3 + 2] - dz) ? a : b)), x = g[i * 3] * 0.55 + dx * 0.45, y = Math.max(0.6, g[i * 3 + 1]), z = Math.max(g[i * 3 + 2] - 0.12, dz + 0.32);
    v.schizzi.fai('botto', 1, x, y, z, { sparso: 0, lato, vita });
    v.schizzi.fai('stella', 3, x, y + 0.1, z, { sparso: 2.6, lato: 0.2, vita: 0.6, peso: 5 });
  }
  private rumoreScena(n: string): void { const m: Record<string, Effetto> = { bacio: 'bacio', bacetto: 'bacetto', balzo: 'balzo', vergogna: 'vergogna', applauso: 'applauso' }; if (m[n]) suono.fai(m[n], 0.9); }

  // ---------------------------------------------------------------- la lezione
  private insegna(p: Partita): void {
    const c = p.corsa;
    if (!this.lezione) { p.lento = 1; return; }
    if (c.s > 160) { this.lezione = false; dati.lezione = true; salva(); this.hud.insegna(null, false); p.lento = 1; return; }
    let l: Lezione | null = null, manca = 9;
    for (let i = c.daQui; i < c.p.ostacoli.length; i++) {
      const o = c.p.ostacoli[i], T = TIPI[o.tipo];
      if (o.m - c.s > 32) break;
      if (o.m < c.s || c.corsia < o.corsia || c.corsia >= o.corsia + corsieDi(o)) continue;
      manca = (o.m - c.s) / c.v;
      l = T.classe === 'muro' ? 'lato' : T.classe === 'sopra' ? 'su' : T.classe === 'sotto' ? 'giu' : 'calcio';
      break;
    }
    // il tempo rallenta solo se serve: chi ha già capito non se ne accorge
    const serve = l && c.modo === 'terra' && !(l === 'calcio' && manca > 0.6), entro = l === 'lato' ? 0.75 : l === 'su' ? 0.42 : l === 'giu' ? 0.4 : 0.33;
    this.hud.insegna(serve ? l : null, this.comandi.modo === 'dito');
    p.lento += ((serve && manca < entro ? 0.09 : 1) - p.lento) * 0.35;
  }

  // ---------------------------------------------------------------- in fondo
  private arrivo(p: Partita): void {
    const c = p.corsa, tipo = c.stato === 'bacio' ? 'bacio' : 'nudo', v = this.vista!;
    this.stato = 'scena';
    this.collega(false); this.comandi.blocca(false);
    this.hud.mostra(false);
    this.hud.insegna(null, false);
    suono.vento(0);
    suono.unaVolta(tipo === 'bacio' ? 'bacio' : 'sconfitta');
    this.off = { x: 0, y: 0 };
    v.recita(tipo, p);
    this.voce.finale(tipo, this.corsa);
    this.tFine = 0;
  }
  private mostraFine(): void {
    if (this.stato !== 'scena') return;
    this.stato = 'fine';
    const p = this.partita!, c = p.corsa, tipo = c.stato === 'bacio' ? 'bacio' : 'nudo', esito = esitoDi(c), id = this.corsa, chiusi = CORSE.filter((x) => !aperto(x, ORDINE));
    const { nuovo } = segnaCorsa(id, { punti: esito.punti, combo: esito.combo, capi: esito.vestiti, metri: esito.metri }, tipo === 'bacio'), i = ORDINE.indexOf(id as (typeof ORDINE)[number]);
    const g = this.gettone, traccia = codifica(p.comandi), r: Risultato = {
      corsa: id, tipo, esito, nuovo, combo: this.nuoveCombo, sblocca: chiusi.find((x) => aperto(x, ORDINE)) ?? null, prossimo: i >= 0 && i + 1 < ORDINE.length ? ORDINE[i + 1] : id === 'infinita' ? null : 'infinita',
      carica: esito.punti < 1 ? null : async (nome) => {
        const m = await archivio.pubblica(id, g, nome, esito, traccia);
        if (!m.presa) return m.motivo === 'rete' ? { ok: true, testo: t().inAttesa } : { ok: false, testo: t().provaNo };
        const l = await archivio.scarica(id, undefined, true), n = l.voci.findIndex((x) => x.id === m.id);
        return { ok: true, testo: n >= 0 ? con(t().caricato, { n: n + 1 }) : t().caricatoFuori };
      },
    };
    if (r.sblocca) suono.fai('sblocca');
    this.schermi.fine(r);
    // il livello dopo si scarica mentre si guardano i punti
    if (tipo === 'bacio' && r.prossimo) void this.precarica(r.prossimo);
  }
  private async precarica(id: CorsaId): Promise<void> { try { const { q } = this.palco, tema = temaDi(id, 0); await new Cose(q.id === 'alta', false, q.campioni, q.lontano).scarica(id, tema); } catch { /* si riprova quando serve */ } }
}

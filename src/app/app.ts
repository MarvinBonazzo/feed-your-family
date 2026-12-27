/** Il direttore: carica, mette in scena, fa volare, ascolta quello che succede e decide cosa si vede e cosa si sente. */
import { Palco, qualitaIniziale, type Livello } from '../vista/scena';
import { VistaVolo } from '../vista/gioco';
import { Compagnia } from '../vista/cose/compagnia';
import { scorta } from '../vista/disastri/regia';
import { TEMI } from '../vista/temi';
import { TIPI, VOLO, type Azione, type TipoId } from '../gioco/regole';
import { AMBIENTI, LIVELLI, ROBA, TAPPA, ambienteDi, type Ambiente, type CorsaId } from '../gioco/livelli';
import { QUOTA } from '../gioco/occhio';
import { FUSIONI } from '../gioco/poteri';
import { Pilota } from '../gioco/pilota';
import type { Evento, Volo } from '../gioco/volo';
import { esitoDi } from '../arbitro/arbitro';
import { gettone, semeDi } from '../arbitro/seme';
import { codifica } from '../arbitro/traccia';
import * as archivio from '../classifica/archivio';
import { posto } from '../classifica/regole';
import { suono, type Brano } from '../audio/suono';
import { Hud, type Lezione } from '../ui/hud';
import { Schermi, type Palcoscenico, type Quadro, type Risultato } from '../ui/schermi';
import { logo } from '../ui/logo';
import { el } from '../ui/base';
import { con, lingua, linguaDelBrowser, parla, t, type Lingua } from '../testi';
import type { Tenuta } from '../vista/vestiti';
import { Comandi } from './comandi';
import { Partita, giretto } from './partita';
import { Pensieri } from './pensieri';
import { CALAMITA, Rumori } from './rumori';
import { aperto, dati, salva, segnaVolo } from './memoria';

type Stato = 'carico' | 'menu' | 'volo' | 'pausa' | 'fine';
const ORDINE = LIVELLI.map((l) => l.id), dorme = (ms: number): Promise<void> => new Promise((ok) => setTimeout(ok, ms)), fotogramma = (): Promise<void> => new Promise((ok) => requestAnimationFrame(() => ok()));
/** tutto quello che si può incontrare in un ambiente */
const tipiDi = (a: Ambiente): TipoId[] => { const r = ROBA[a]; return [...r.calamita, ...[r.animali, r.natura, r.oggetti, r.persone].flatMap((v) => v.map(([q]) => q))]; };
export class App implements Palcoscenico {
  stato: Stato = 'carico';
  palco!: Palco;
  vista!: VistaVolo;
  partita!: Partita;
  private hud!: Hud;
  private schermi = new Schermi(this);
  private comandi = new Comandi(document.getElementById('tela')!);
  private velo = document.getElementById('velo')!;
  private pensieri = new Pensieri((s) => this.hud?.pensa(s));
  private rumori = new Rumori();
  private corsa: CorsaId = 'terra';
  private gettone = '';
  private chi = '';
  private prima = 0;
  private giri = 0;
  private quadroOra: Quadro = 'menu';
  private libero: readonly [number, number, number, number] = [0, 0, 1, 1];
  private spostaX = 0;
  private spostaY = 0;
  private caricati = new Map<Ambiente, Promise<void>>();
  private occupato = false;
  private lezione: Lezione = '';
  private tLez = 0;
  private mosse = 0;
  private nuovi: string[] = [];
  private mostrata = false;
  private visti = 0;
  private tempi: number[] = [];
  private readonly q = new URLSearchParams(location.search);
  private readonly prove = archivio.PROVE;
  /** solo per le prove: il tempo può correre più in fretta */
  passoProve = 1;

  // ---------------------------------------------------------------- partenza
  async parti(): Promise<void> {
    parla(dati.lingua ?? linguaDelBrowser());
    const primo = Schermi.tocca(), casa: Ambiente = primo === 'infinita' ? AMBIENTI[0] : primo;
    await Promise.all(['20px Pennarello', '20px Mano'].map((f) => document.fonts.load(f)));
    this.dici(t().carico, 0);
    await fotogramma();
    try {
      const q = this.q.get('q'), v = (['bassa', 'media', 'alta'] as const).find((x) => x === q);
      const livello = v ?? (dati.qualita === 'auto' ? (dati.autoQ ?? qualitaIniziale()) : dati.qualita);
      // si comincia a scaricare subito, mentre la scheda video si sveglia: prima gli effetti, poi le cose del primo livello
      void scorta(livello).then(() => Compagnia.scorta(tipiDi(casa), livello !== 'bassa')).catch(() => undefined);
      this.palco = await Palco.crea(document.getElementById('tela') as HTMLCanvasElement, livello);
    } catch (e) { console.warn(e); this.dici(t().errore); return; }
    this.chi = await archivio.chi();
    this.vista = new VistaVolo(this.palco, TEMI, lingua(), dati.addosso);
    this.vista.nido.arreda(dati.nido);
    this.vista.disastri.rumore = (cosa, forza, x) => { if (this.stato === 'volo') suono.fai(CALAMITA[cosa], Math.min(1, 0.5 * forza + 0.2), { lato: Math.max(-0.8, Math.min(0.8, x / 8)), tra: cosa === 'vento' ? 1.1 : 0.12 }); };
    this.hud = new Hud(() => this.pausa(), (a) => this.premi(a));
    this.hud.mostra(false);
    this.opzioni();
    this.ascolti();
    await this.vista.effetti(tipiDi(casa));
    // quello che è già arrivato si prepara adesso, col foglio davanti, così il menu va liscio; se la rete è lenta non si aspetta: il resto arriva a poco a poco
    await Promise.race([this.carica(primo, (u) => this.dici(t().carico, u)).catch(() => undefined), dorme(1800)]);
    this.dimostra();
    this.schermi.menu();
    if (this.richiama('ff-opzioni')) this.schermi.opzioni(() => this.schermi.menu());
    this.stato = 'menu';
    suono.suona('menu');
    requestAnimationFrame((x) => { this.prima = x; this.giro(x); });
    for (let i = 0; i < 3; i++) await fotogramma();
    this.scopri();
    void archivio.spedisci();
  }
  private ascolti(): void {
    this.comandi.pausa = () => { if (this.stato === 'volo') this.pausa(); };
    addEventListener('resize', () => this.palco.misura());
    document.addEventListener('visibilitychange', () => { if (document.hidden && this.stato === 'volo') this.pausa(); });
    addEventListener('pointerdown', () => suono.sveglia(), { capture: true });
    addEventListener('keydown', () => suono.sveglia(), { capture: true });
    // il tasto "indietro" del telefono torna al menu o mette in pausa, invece di uscire
    addEventListener('popstate', () => { if (this.stato === 'volo') return; if (this.schermi.dove === 'menu') return; if (!this.schermi.indietro()) this.alMenu(); });
    // un tocco sulla strada, mentre si sceglie, prende il potere che si sta guardando
    let x0 = 0, y0 = 0;
    const tela = document.getElementById('tela')!;
    tela.addEventListener('touchstart', (e) => { x0 = e.changedTouches[0].clientX; y0 = e.changedTouches[0].clientY; }, { passive: true });
    tela.addEventListener('touchend', (e) => { const q = e.changedTouches[0]; if (this.stato === 'volo' && this.partita.volo.stato === 'scelta' && Math.hypot(q.clientX - x0, q.clientY - y0) < 12 && this.partita.volo.tScelta < VOLO.scelta - 0.35) this.premi('ok'); }, { passive: true });
  }
  private richiama(k: string): boolean { try { const v = sessionStorage.getItem(k); sessionStorage.removeItem(k); return !!v; } catch { return false; } }
  private dici(s: string, u?: number): void {
    const v = this.velo.firstElementChild!;
    if (!v.querySelector('canvas')) { const c = el('canvas'); logo(c, 840); v.replaceChildren(c, el('div'), el('div', { c: 'passo' }, el('i'))); }
    v.children[1].textContent = s;
    const b = v.children[2] as HTMLElement;
    b.style.visibility = u === undefined ? 'hidden' : '';
    if (u !== undefined) (b.firstElementChild as HTMLElement).style.transform = `scaleX(${u})`;
  }
  private scopri(): void { this.velo.classList.add('via'); this.palco.fretta = false; }
  private async copri(): Promise<void> { this.velo.classList.remove('via'); suono.fai('foglio', 0.8); await dorme(300); this.palco.fretta = true; }

  // ---------------------------------------------------------------- caricamenti
  private carica(id: CorsaId, fatto?: (u: number) => void, inVolo = false): Promise<void> {
    const a = id === 'infinita' ? AMBIENTI[0] : id;
    // in volo si ripassa comunque: ciò che è già arrivato dalla rete magari non è ancora stato preparato per la scheda video
    let p = inVolo ? undefined : this.caricati.get(a);
    if (!p) {
      const prova = async (): Promise<void> => { for (let i = 0; ; i++) try { await this.vista.prepara(tipiDi(a), (n, tutti) => fatto?.(n / tutti), inVolo); return; } catch (e) { if (i > 3) throw e; await dorme(700 * (i + 1)); } };
      this.caricati.set(a, (p = prova()));
      p.catch(() => this.caricati.delete(a));
    }
    return p;
  }
  /** nel volo infinito il prossimo ambiente si prepara mentre si vola in quello di adesso */
  private avanti(c: Volo): void {
    const n = Math.floor((c.s + TAPPA * 0.65) / TAPPA);
    if (n <= this.visti) return;
    this.visti = n;
    const a = ambienteDi('infinita', n * TAPPA + 1);
    void this.carica(a, undefined, true).catch(() => undefined);
    this.scaldati.add(a);
    suono.precarica(a);
  }

  // ---------------------------------------------------------------- dietro ai menu
  private dimostra(): void {
    const id = Schermi.tocca(), a: Ambiente = id === 'infinita' ? AMBIENTI[dati.voli % AMBIENTI.length] : id;
    this.partita = new Partita('infinita', 1, true, giretto(Math.floor(Math.random() * 1e6), a));
    this.partita.pilota = new Pilota('goloso');
    this.vista.vetrina = 'niente';
    this.vista.nuova(this.partita);
    this.vista.nido.prepara(a);
  }
  private dietro(dt: number): void {
    const p = this.partita, c = p.volo, v = this.vista, fermo = v.vetrina === 'nido';
    if (c.s > 6500) this.dimostra();
    if (!fermo) p.avanza(dt); else p.eventi = [];
    c.barra = 0;
    if (this.quadroOra === 'negozio') p.eventi = p.eventi.filter((e) => e.t !== 'verme');
    c.vermi = Math.min(c.vermi, this.quadroOra === 'negozio' ? 0 : 14);
    p.eventi = p.eventi.filter((e) => e.t === 'cambio' || e.t === 'verme');
    v.aggiorna(p, dt);
    if (this.quadroOra === 'negozio') v.vermi.stuolo.mesh.visible = false;
    // l'obiettivo si avvicina a chi vola, e gli lascia il pezzo di schermo libero dai menu
    const { largo, alto } = this.palco, [fx, fy, fw, fh] = this.libero, stretto = (fw * largo) / (fh * alto) < 0.75, q = this.quadroOra, g = Math.sin(v.t * 0.3), k = 1 - Math.exp(-dt * 4);
    if (fermo) { const campo = stretto ? 56 : 44, lontano = Math.max(8.4, 7.6 / (2 * Math.tan((campo * Math.PI) / 360) * ((fw * largo) / alto))), [ox, oy, oz] = v.nido.punto(g * 0.5, 2.1 + (lontano - 8.4) * 0.12, lontano), [mx, my, mz] = v.nido.punto(0, 1.5, 0); v.occhio.ferma(ox, oy, oz, mx, my, mz, campo); }
    else { const z = (q === 'negozio' ? 4.3 : 5.2) * (stretto ? 1.25 : 1); v.occhio.ferma(p.x * 0.9 + g * 0.5, QUOTA + (q === 'negozio' ? 0.75 : 1.5), z, p.x, QUOTA + (q === 'negozio' ? 0.12 : 0.35), -4, q === 'negozio' ? 44 : 52, g * 0.02); }
    this.spostaX += ((0.5 - fx - fw / 2) * largo - this.spostaX) * k; this.spostaY += ((0.5 - fy - fh / 2) * alto - this.spostaY) * k;
    this.palco.camera.setViewOffset(largo, alto, this.spostaX, this.spostaY, largo, alto);
  }

  // ---------------------------------------------------------------- le richieste dei menu
  gioca(id: CorsaId): void { void this.comincia(id); }
  riprova(): void { if (this.occupato) return; this.schermi.via(); this.nuova(); }
  riprendi(): void { if (this.stato !== 'pausa') return; this.schermi.via(); this.opzioni(); this.stato = 'volo'; this.comandi.blocca(true); this.collega(true); suono.piano(1); }
  alMenu(poi?: 'negozio' | 'classifica'): void { void this.torna(poi); }
  quadro(q: Quadro, libero: readonly [number, number, number, number]): void { this.quadroOra = q; this.libero = libero; if (this.schermi.dove !== 'menu' && !(history.state as { menu?: number } | null)?.menu) history.pushState({ menu: 1 }, ''); }
  vesti(prova: Tenuta | null, nido?: readonly string[], mossa?: string): void {
    const v = this.vista;
    v.indossaVestiti(prova ?? dati.addosso);
    v.nido.arreda(nido ?? dati.nido);
    v.vetrina = nido || (this.schermi.dove === 'negozio' && this.schermi.nelNido) ? 'nido' : 'niente';
    if (mossa) { v.eroe.esegui(1, 1.2, mossa as never); suono.fai('schivata', 0.6); }
  }
  gioia(): void { this.vista.festa.potere([1, 0.78, 0.2], this.vista.vetrina === 'nido' ? this.vista.nido.punto(0, 1.4, 1) : this.vista.eroe.misure.petto, false); if (this.vista.vetrina !== 'nido') this.vista.eroe.esegui(Math.random() < 0.5 ? -1 : 1, 1); }
  lingua(l: Lingua): void { parla(l); salva(); this.vista.parla(l); if (this.stato === 'pausa') this.hud.haPoteri(this.partita.volo.gradi); }
  qualita(): void { try { sessionStorage.setItem('ff-opzioni', '1'); } catch { /* pazienza */ } dati.autoQ = undefined; salva(); location.reload(); }
  opzioni(): void {
    document.documentElement.classList.toggle('ridotto', dati.ridotto);
    const v = this.vista;
    v.calmo = dati.ridotto; v.occhio.scosse = dati.menoLampi || dati.ridotto ? 0.2 : 1; v.disastri.menoLampi = v.festa.calmo = dati.menoLampi;
    if (!dati.pensieri) this.pensieri.zitto();
  }
  classifica(id: CorsaId, strada: (l: archivio.Classifica) => void): Promise<archivio.Classifica> { return archivio.scarica(id, strada); }
  async cancella(): Promise<boolean> { return archivio.cancella(); }

  // ---------------------------------------------------------------- volo
  private async comincia(id: CorsaId): Promise<void> {
    if (this.occupato || !aperto(id, ORDINE)) return;
    this.occupato = true;
    try {
      suono.sveglia();
      this.dici(t().corse[id][0]);
      await this.copri();
      this.schermi.via(); this.hud.mostra(false);
      this.stato = 'carico';
      this.corsa = id;
      let ultimo = 0;
      suono.precarica(ambienteDi(id, 0) as Brano);
      await this.carica(id, (u) => { if (u - ultimo > 0.03) { ultimo = u; this.dici(t().corse[id][0], u); } });
      this.nuova();
      this.stato = 'carico';
      // si disegna tutto una volta di nascosto: la scheda video prepara i programmi adesso, non al primo ostacolo
      await this.scalda();
      this.nuova();
      this.scopri();
    } catch (e) { console.warn(e); this.dici(t().nonCaricato); await dorme(1800); this.occupato = false; await this.torna(); } finally { this.occupato = false; }
  }
  private scaldati = new Set<Ambiente>();
  private async scalda(): Promise<void> {
    const a = ambienteDi(this.corsa, 0);
    if (this.scaldati.has(a)) { this.vista.aggiorna(this.partita, 1 / 60); this.palco.disegna(); await this.palco.finito(); return; }
    this.scaldati.add(a);
    // una passerella finta: tutti quelli che si incontreranno, uno dietro l'altro, da scarabocchi a veri
    const tipi = tipiDi(a), v = this.vista, g = giretto(1, a), fila = new Partita('infinita', 1, true, { ...g, ostacoli: tipi.map((tipo, i) => ({ tipo, corsie: 1 << (1 + (i % 3)), m: 16 + i * 6, seme: i * 977 })), finale: 60, lungo: 230 });
    v.nuova(fila);
    for (let s = 0; s < tipi.length * 6 + 30; s += 22) { fila.s = s; v.aggiorna(fila, 1 / 60); this.palco.disegna(); await fotogramma(); }
    await this.palco.finito();
  }
  /** un altro volo nello stesso posto: subito */
  private nuova(): void {
    const v = this.vista;
    const impara = this.corsa === 'terra' && !dati.lezione;
    this.gettone = (this.prove ? this.q.get('gettone') : null) ?? gettone(impara);
    this.partita = new Partita(this.corsa, semeDi(this.chi, this.gettone), dati.ridotto);
    if (this.pilotaProve) this.partita.pilota = new Pilota('goloso', (c) => c.scelte % 3);
    v.vetrina = 'niente'; v.vermi.stuolo.mesh.visible = true;
    v.indossaVestiti(dati.addosso);
    this.palco.camera.clearViewOffset(); this.spostaX = this.spostaY = 0;
    v.nuova(this.partita);
    this.hud.nuova(); this.hud.mostra(true);
    this.rumori.comincia();
    this.nuovi = []; this.mostrata = false; this.visti = 0; this.giri = 0;
    this.lezione = impara ? 'muovi' : ''; this.tLez = 0; this.mosse = 0;
    this.hud.lezione(this.lezione, this.comandi.modo);
    if (impara) this.pensieri.zitto(); else this.pensieri.comincia();
    this.stato = 'volo';
    this.palco.botta.value = 0;
    this.collega(true); this.comandi.blocca(true); this.comandi.lascia();
    suono.piano(1); suono.suona(ambienteDi(this.corsa, 0) as Brano);
  }
  /** solo per le prove: vola da solo */
  pilotaProve = false;
  private premi(a: Azione): void { if (this.stato === 'volo') this.partita.premi(a); }
  private collega(si: boolean): void { this.comandi.su = si ? (a) => this.premi(a) : null; }
  pausa(): void {
    if (this.stato !== 'volo' || this.partita.volo.finito) return;
    this.stato = 'pausa';
    this.collega(false); this.comandi.blocca(false);
    suono.piano(0.3); this.sotto(0);
    const g = this.partita.volo.gradi, usati = new Set<string>(Object.keys(FUSIONI).filter((f) => g[f as never]).flatMap((f) => [...FUSIONI[f as keyof typeof FUSIONI]]));
    this.schermi.pausa(Object.entries(g).filter(([id]) => !usati.has(id)).map(([id, n]) => [id, id in FUSIONI ? 0 : n!] as const));
  }
  private async torna(poi?: 'negozio' | 'classifica'): Promise<void> {
    if (this.occupato) return;
    this.occupato = true;
    this.collega(false); this.comandi.blocca(false); this.pensieri.zitto();
    this.dici('');
    await this.copri();
    this.hud.mostra(false); this.schermi.via(); this.sotto(0); suono.piano(1);
    this.dimostra();
    this.stato = 'menu';
    suono.suona('menu');
    if (poi === 'negozio') this.schermi.negozio(); else if (poi === 'classifica') void this.schermi.classifica(this.corsa); else this.schermi.menu();
    await fotogramma(); await fotogramma();
    this.scopri();
    this.occupato = false;
    void this.carica(Schermi.tocca()).catch(() => undefined);
  }

  // ---------------------------------------------------------------- ogni fotogramma
  private giro(ora: number): void {
    requestAnimationFrame((x) => this.giro(x));
    const ms = ora - this.prima, dt = Math.min(0.1, Math.max(0, ms / 1000));
    this.prima = ora;
    if (this.q.has('fps')) this.misura(ms);
    if (this.stato === 'carico' || this.stato === 'pausa') return;
    if (this.stato === 'menu') { if (this.quadroOra === 'pieno') return; this.dietro(dt); } else this.vola(dt * this.passoProve, ms);
    this.palco.disegna();
  }
  private fps = el('div', { c: 'fps' });
  private misura(ms: number): void { this.tempi.push(ms); if (this.tempi.length >= 60) { if (!this.fps.isConnected) document.body.append(this.fps); const v = this.tempi.sort((a, b) => a - b), m = v.reduce((a, b) => a + b, 0) / v.length; this.fps.textContent = `${Math.round(1000 / m)} fps · max ${Math.round(v[v.length - 1])} ms · ${this.palco.q.id} ×${this.palco.scala.toFixed(2)} · ${this.palco.webgpu ? 'WebGPU' : 'WebGL2'}`; this.tempi = []; } }
  private vola(dt: number, ms: number): void {
    const p = this.partita, c = p.volo, v = this.vista;
    if (this.stato === 'volo') {
      this.palco.ritmo(ms); this.impara();
      this.comandi.ripeti();
      if (this.lento > 0) { this.lento -= dt; p.lento = 0.4; } else p.lento = Math.min(1, p.lento + dt * 5);
    }
    p.avanza(dt);
    v.aggiorna(p, dt);
    this.hud.aggiorna(c, dt, v.palco.tremito);
    if (this.stato === 'volo') {
      this.ascolta(p.eventi, p);
      this.rumori.passo(c);
      if (this.lezione) this.insegna(dt, p.eventi); else this.pensieri.passo(dt, c);
      if (this.corsa === 'infinita') { this.avanti(c); suono.suona(c.p.ambiente(c.s) as Brano); }
    }
    suono.senti({ combo: Math.min(1, (c.molt - 1) / 5.5), vita: c.vita / VOLO.vita, sospeso: c.stato === 'scelta' || c.tempo < 0.8, nido: c.stato === 'nido', finale: c.s > c.p.finale ? 1 : 0 });
    this.sotto(c.finito ? 0 : 1);
    if (c.finito) this.chiudi(p);
  }
  private lento = 0;
  /** i rumori che non smettono mai: vento, fuoco, acqua, boati */
  private sotto(k: number): void {
    const c = this.partita.volo, a = c.p.ambiente(c.s), d = this.vista.disastri;
    suono.sotto('vento', k * Math.min(0.4, 0.06 + Math.max(0, (c.v - 13) / 30) + (a === 'cielo' || a === 'ghiaccio' ? 0.1 : 0)));
    suono.sotto('fuoco', k * (a === 'vulcano' ? 0.22 : 0)); suono.sotto('acqua', k * (a === 'mare' ? 0.26 : 0)); suono.sotto('rombo', k * Math.min(0.7, d.scossa * 0.5));
  }
  /** se anche al minimo si va piano, la prossima volta si parte con una grafica più leggera */
  private impara(): void { if (dati.qualita !== 'auto' || this.prove || this.palco.scala > 0.6 || this.palco.q.id === 'bassa') return; const n: Livello = this.palco.q.id === 'alta' ? 'media' : 'bassa'; if (dati.autoQ !== n) { dati.autoQ = n; salva(); } }

  private ascolta(ee: readonly Evento[], p: Partita): void {
    const c = p.volo, h = this.hud, q = this.pensieri;
    this.rumori.ascolta(ee, c);
    for (const e of ee) switch (e.t) {
      case 'verme': h.preso(); if (c.vermi > 60 && (c.vermi - e.vale) % 80 > c.vermi % 80) q.evento('mucchio'); break;
      case 'gesto':
        if (e.gesto === 'perfetta') { if (e.rischio > 0.85 && !dati.menoLampi) this.lento = 0.1; q.evento('perfetta'); }
        else if (e.gesto === 'bestia') q.evento('bestia');
        else if (e.gesto === 'schivata' && TIPI[c.p.ostacoli[e.o]?.tipo ?? 'albero'].fam === 'persona') q.evento('persona');
        break;
      case 'combo': { const n = (dati.combo[e.id] ?? 0) + 1; dati.combo[e.id] = n; if (n === 1) this.nuovi.push(e.id); h.nomeCombo(e.id, e.punti, n === 1); break; }
      case 'colpo': p.ferma = 0.09; this.lento = 0; h.colpo(); if (!dati.menoLampi) navigator.vibrate?.(60); q.evento(c.vita < 36 ? 'poca' : 'colpo'); break;
      case 'cura': if (e.quanto > 3) h.cura(); break;
      case 'fenice': h.cura(); this.lento = 0.5; break;
      case 'potere': h.haPoteri(c.gradi); q.evento('potere'); if (e.id in FUSIONI) this.lento = 0.5; break;
      case 'consegna': if (c.stato !== 'nido') { q.evento('lungo'); h.nomeCombo('consegna', e.punti, false); } break;
      case 'scelta': this.pensieri.zitto(); break;
      default: break;
    }
    if (this.giri === 0 && c.p.finale - c.s < c.v * 9) { this.giri = 1; q.evento('casa'); }
  }

  // ---------------------------------------------------------------- lezione
  /** Si impara volando: una cosa per volta, e in quindici secondi è finita. */
  private insegna(dt: number, ee: readonly Evento[]): void {
    this.tLez += dt;
    const poi = (l: Lezione): void => { this.lezione = l; this.tLez = 0; this.hud.lezione(l, this.comandi.modo); };
    this.totLez += dt;
    for (const e of ee) if (e.t === 'cambio') this.mosse++;
    const l = this.lezione, c = this.partita.volo;
    if (l === 'muovi') { if (this.mosse >= 2 && this.tLez > 1.2) { poi('vermi'); this.preseQui = c.vermi; } }
    else if (l === 'vermi') { if ((c.vermi - this.preseQui >= 4 && this.tLez > 1.4) || this.tLez > 4) poi('schiva'); }
    else if (l === 'schiva') { if (ee.some((e) => e.t === 'gesto' && (e.gesto === 'schivata' || e.gesto === 'perfetta' || e.gesto === 'bestia')) || this.tLez > 5) poi('casa'); }
    else if (l === 'casa' && this.tLez > 2) poi('');
    if (this.totLez > 15 || !this.lezione) { this.totLez = 0; poi(''); dati.lezione = true; salva(); this.pensieri.comincia(); }
  }
  private totLez = 0;
  private preseQui = 0;

  // ---------------------------------------------------------------- fine
  private chiudi(p: Partita): void {
    const c = p.volo, casa = c.stato === 'nido', v = this.vista;
    if (this.stato === 'volo') {
      this.stato = 'fine'; this.lento = 0; p.lento = 1;
      this.collega(false); this.comandi.blocca(false);
      if (this.lezione) { this.lezione = ''; this.hud.lezione(''); }
      this.hud.finito(); this.pensieri.zitto();
      if (casa && dati.pensieri) this.pensieri.subito(c.piccoli < 3 ? 'digiuno' : Math.random() < 0.75 ? `nido_${c.p.ambiente(c.p.lungo)}` : 'nido');
    }
    // a casa si aspetta il forziere; da accartocciati quasi niente, così si riparte subito
    if (this.mostrata || (casa ? !v.aperto : v.tPerso < 0.75)) { this.spostati(casa); return; }
    this.mostrata = true;
    const e = esitoDi(c), piccoli = casa ? c.piccoli : 0, i = ORDINE.indexOf(this.corsa as never), primaChiusa = i >= 0 && ORDINE[i + 1] && !aperto(ORDINE[i + 1], ORDINE);
    const { nuovo } = segnaVolo(this.corsa, { punti: e.punti, vermi: e.vermi, combo: e.combo, metri: e.metri }, piccoli), prossimo = i >= 0 && ORDINE[i + 1] && aperto(ORDINE[i + 1], ORDINE) ? ORDINE[i + 1] : i === ORDINE.length - 1 ? 'infinita' : null;
    this.pensieri.zitto();
    if (casa) suono.fai('forziere', 0.9);
    const corsa = this.corsa, g = this.gettone, traccia = codifica(p.comandi), r: Risultato = {
      corsa, tipo: casa ? 'nido' : 'perso', esito: e, piccoli, vita: c.vita, colpi: c.colpi, nuovo: nuovo && e.punti > 0, sblocca: primaChiusa && prossimo ? prossimo : null, prossimo, frase: casa ? '' : t().fine.persoSotto[dati.voli % t().fine.persoSotto.length],
      carica: e.punti > 0 && !this.pilotaMano ? (nick) => this.manda(corsa, g, nick, e, traccia) : null,
    };
    this.schermi.fine(r);
    // il livello dopo si prepara mentre si contano i vermi
    if (prossimo) setTimeout(() => void this.carica(prossimo).catch(() => undefined), 1500);
  }
  /** il volo automatico delle prove non va in classifica, a meno che la prova non voglia proprio quello */
  private get pilotaMano(): boolean { return this.pilotaProve && !this.q.has('archivio'); }
  private async manda(corsa: CorsaId, g: string, nick: string, e: ReturnType<typeof esitoDi>, traccia: string): Promise<{ ok: boolean; testo: string }> {
    const I = t().invio, m = await archivio.pubblica(corsa, g, nick, e, traccia);
    if (!m.presa) return m.motivo === 'rete' ? { ok: true, testo: I.dopo } : { ok: false, testo: I.errore };
    suono.fai('sblocca', 0.8);
    const l = await archivio.scarica(corsa, undefined, true).catch(() => null), n = l ? l.voci.findIndex((x) => x.id === m.id) : -1;
    return { ok: true, testo: n >= 0 ? con(I.posto, { n: posto(l!, n) }) : I.fatto };
  }
  /** la scena si fa da parte per lasciare posto ai risultati */
  private spostati(casa: boolean): void {
    if (!casa || this.schermi.dove !== 'fine') return;
    const { largo, alto } = this.palco, [fx, fy, fw, fh] = this.libero, k = 0.08;
    this.spostaX += ((0.5 - fx - fw / 2) * largo - this.spostaX) * k; this.spostaY += ((0.5 - fy - fh / 2) * alto * 0.4 - this.spostaY) * k;
    this.palco.camera.setViewOffset(largo, alto, this.spostaX, this.spostaY, largo, alto);
  }
}

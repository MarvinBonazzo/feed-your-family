/** Tutte le schermate fuori dal volo. Non sanno niente di grafica 3D: chiedono le cose a chi tiene il palco. */
import { CORSE, LIVELLI, type CorsaId } from '../gioco/livelli';
import { COMBO, type Gesto } from '../gioco/regole';
import type { Esito } from '../arbitro/arbitro';
import { aperto, compra, dati, dimentica, possiede, salva } from '../app/memoria';
import { CAPI, PARTI, type Capo, type Parte, type Tenuta } from '../vista/vestiti';
import { TEMI } from '../vista/temi';
import { Foglio } from '../vista/mondo/foglio';
import { suono } from '../audio/suono';
import { con, lingua, numero, t, type Lingua } from '../testi';
import { controllaNome, posto, pulisciNome, NOME_MAX, type Voce } from '../classifica/regole';
import { bottone, el, iconcina } from './base';
import { gettoneFatto, piccolo, potere, vermino, vola } from './icone';
import { logo } from './logo';
import { provino } from './provini';

export interface Risultato {
  corsa: CorsaId; tipo: 'nido' | 'perso'; esito: Esito; piccoli: number; vita: number; colpi: number; nuovo: boolean; sblocca: CorsaId | null; prossimo: CorsaId | null; frase: string;
  /** manca se il volo non può andare in classifica */
  carica: ((nick: string) => Promise<{ ok: boolean; testo: string }>) | null;
}
export type Quadro = 'menu' | 'negozio' | 'nido' | 'pieno' | '';
export interface Lista { voci: readonly Voce[]; mie: ReadonlySet<string>; risposte: number; soloQui: boolean; sopra: number }
export interface Palcoscenico {
  gioca(id: CorsaId): void;
  riprova(): void;
  riprendi(): void;
  alMenu(poi?: 'negozio' | 'classifica'): void;
  /** cosa si vede dietro alla schermata; `libero` = la parte di schermo che resta scoperta, in frazioni (x, y, larga, alta) */
  quadro(q: Quadro, libero: readonly [number, number, number, number]): void;
  /** veste chi vola; `mossa` = fa vedere subito l'acrobazia */
  vesti(prova: Tenuta | null, nido?: readonly string[], mossa?: string): void;
  gioia(): void;
  lingua(l: Lingua): void;
  qualita(): void;
  opzioni(): void;
  classifica(id: CorsaId, strada: (l: Lista) => void): Promise<Lista>;
  cancella(): Promise<boolean>;
}
const RADICE = document.getElementById('schermi')!, ORDINE = LIVELLI.map((l) => l.id), COLORI = ['#e2334a', '#3f63c4', '#2f9a5f'];
const largo = (): boolean => innerWidth > innerHeight;
type Dove = 'menu' | 'livelli' | 'negozio' | 'classifica' | 'combo' | 'opzioni' | 'crediti' | 'pausa' | 'fine' | '';
export class Schermi {
  dove: Dove = '';
  private torna: (() => void) | null = null;
  private ultimo: Risultato | null = null;
  constructor(private p: Palcoscenico) {
    window.addEventListener('keydown', (e) => this.tasto(e));
    addEventListener('resize', () => this.spazio());
  }
  via(): void { this.dove = ''; this.torna = null; RADICE.replaceChildren(); }
  private metti(d: Dove, torna: (() => void) | null, ...ff: Node[]): void {
    this.dove = d;
    this.torna = torna;
    RADICE.replaceChildren(...ff);
    this.spazio();
    // con la tastiera si parte già da un pulsante; sul telefono niente bordi strani
    if (matchMedia('(pointer: fine)').matches) RADICE.querySelector<HTMLElement>('[data-primo]')?.focus({ preventScroll: true });
  }
  /** vero se c'era qualcosa da chiudere */
  indietro(): boolean { if (!this.torna) return false; suono.fai('foglio', 0.6); this.torna(); return true; }
  /** dice al palco quale pezzo di schermo resta libero */
  private spazio(): void {
    const o = largo(), q = RADICE.querySelector('.armadio, .fine')?.getBoundingClientRect();
    if (this.dove === 'menu') this.p.quadro('menu', o ? [0.4, 0, 0.6, 1] : [0, 0.3, 1, 0.42]);
    else if (this.dove === 'negozio' && q) this.p.quadro('negozio', o ? [0, 0, q.left / innerWidth, 1] : [0, 0, 1, q.top / innerHeight]);
    else if (this.dove === 'fine' && q) this.p.quadro('nido', o ? [0, 0, q.left / innerWidth, 1] : [0, 0, 1, q.top / innerHeight]);
    else if (this.dove && this.dove !== 'pausa') this.p.quadro('pieno', [0, 0, 1, 1]);
  }
  private tasto(e: KeyboardEvent): void {
    if (!this.dove || (e.target as HTMLElement).closest?.('input[type=text]')) return;
    if (e.code === 'KeyP' && this.dove === 'pausa') { e.preventDefault(); this.p.riprendi(); return; }
    if (e.key === 'Escape') { if (this.indietro()) e.preventDefault(); return; }
    const d = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key];
    if (!d || (e.target as HTMLElement).closest?.('input')) return;
    const v = [...RADICE.querySelectorAll<HTMLElement>('button:not(:disabled), input, a[href]')].filter((x) => x.offsetParent), qui = v.indexOf(document.activeElement as HTMLElement);
    if (!v.length) return;
    e.preventDefault();
    v[(qui + d + v.length) % v.length].focus();
  }
  private freccia(torna: () => void): HTMLElement { return el('button', { c: 'b icona', type: 'button', 'aria-label': t().menu.indietro, onclick: () => { suono.sveglia(); suono.fai('foglio', 0.6); torna(); } }, iconcina('indietro')); }
  private testata(titolo: string, torna: () => void, ...extra: Node[]): HTMLElement { return el('div', { c: 'testata' }, this.freccia(torna), el('h2', {}, titolo), ...extra); }
  private soldi(): HTMLElement { return el('span', { c: 'soldi' }, gettoneFatto(), numero(dati.saldo)); }

  // ---------------------------------------------------------------- menu
  /** il primo livello con la famiglia ancora a digiuno, o il volo infinito */
  static tocca(): CorsaId { return ORDINE.find((l) => !dati.sfamati[l]) ?? 'infinita'; }
  menu(): void {
    const T = t(), c = el('canvas', { c: 'logo', role: 'img', 'aria-label': T.titolo }), id = Schermi.tocca();
    logo(c, 1100);
    const via = bottone(T.menu.vola, () => this.p.gioca(id), 'via'); via.dataset.primo = '';
    this.metti('menu', null, el('div', { c: 'menu' }, c,
      el('div', { c: 'su' }, this.soldi(), el('button', { c: 'b icona', type: 'button', 'aria-label': T.opzioni.titolo, onclick: () => { suono.sveglia(); suono.fai('tocco', 0.7); this.opzioni(() => this.menu()); } }, iconcina('ingranaggio'))),
      el('div', { c: 'azioni' }, el('div', { c: 'dove' }, el('span', { c: 'evidenzia' }, T.corse[id][0]), ' ', el('span', { c: 'sotto' }, dati.voli ? T.corse[id][1] : T.sotto)), via,
        el('div', { c: 'voci' }, bottone(T.menu.livelli, () => this.livelli()), bottone(T.menu.negozio, () => this.negozio()), bottone(T.menu.classifica, () => void this.classifica(id)), bottone(T.menu.combo, () => this.combo()))),
      dati.rimborso ? this.rimborso() : ''  as unknown as Node));
  }
  /** chi giocava prima ritrova i suoi punti: lo si dice una volta sola */
  private rimborso(): HTMLElement {
    const T = t().negozio, n = dati.rimborso, b = el('div', { c: 'foglio rimborso' }, gettoneFatto(96), el('p', {}, con(T.rimborso, { n: numero(n) })), bottone(T.bene, () => { dati.rimborso = 0; salva(); b.remove(); suono.fai('compra'); }, 'si'));
    return b;
  }
  // ---------------------------------------------------------------- livelli
  livelli(): void {
    const T = t();
    const carta = (id: CorsaId, i: number): HTMLElement => {
      const si = aperto(id, ORDINE), r = dati.record[id], c = el('canvas', { width: 264, height: 190, 'aria-hidden': 'true' }), x = c.getContext('2d')!, n = dati.sfamati[id] ?? 0;
      if (id === 'infinita') { const f = new Foglio(x, 139, 190, 3, 8, () => ''); f.m([18, 50, 32, 24, 54, 38, 70, 52, 88, 74, 112, 62, 120, 44, 106, 26, 86, 34, 70, 52, 52, 72, 32, 76, 18, 50], { w: 2.4 }); vola(f, 70, 48, 0.42); }
      else setTimeout(() => { const tema = TEMI[id], g = tema.gag[tema.copertina ?? 0], k = Math.min(252 / g.w, 180 / g.h), h = g.h * k; x.translate((264 - g.w * k) / 2, (190 - h) / 2); g.disegna(new Foglio(x, (100 * g.w) / g.h, h, Math.min(g.h, 3.4), i * 31 + 3, (q) => tema.parole[lingua()][q] ?? q)); }, i * 24);
      return el('button', { c: `livello ${si ? '' : 'chiuso'}`, type: 'button', disabled: !si, onclick: () => { suono.sveglia(); suono.fai('tocco', 0.7); this.p.gioca(id); } }, c,
        el('span', { c: 'scritte' }, el('b', {}, `${id === 'infinita' ? '∞' : i + 1}. ${T.corse[id][0]}`), el('span', { c: 'piccolo' }, si ? T.corse[id][1] : id === 'infinita' ? T.menu.infinitaChiusa : T.menu.chiuso),
          si ? el('span', { c: 'piccolo' }, r ? `${T.menu.record}: ${numero(r.punti)}` : T.menu.mai) : null,
          si && id !== 'infinita' ? el('span', { c: 'becchi', role: 'img', 'aria-label': T.fine.sfamati[n] }, ...[0, 1, 2].map((q) => piccolo(q < n, COLORI[q]))) : null));
    };
    this.metti('livelli', () => this.menu(), el('div', { c: 'pieno' }, this.testata(T.menu.livelli, () => this.menu(), this.soldi()), el('div', { c: 'scorre' }, el('div', { c: 'livelli' }, ...CORSE.map(carta)))));
  }
  // ---------------------------------------------------------------- negozio
  private parte: Parte = 'testa';
  /** si stanno guardando gli arredi del nido */
  get nelNido(): boolean { return this.parte === 'nido'; }
  private provato: Capo | null = null;
  private parteVista = '';
  negozio(torna: () => void = () => this.menu()): void {
    const T = t().negozio, su = dati.addosso, esci = (): void => { this.provato = null; this.p.vesti(null); torna(); }, rifai = (): void => this.negozio(torna);
    const messo = (c: Capo): boolean => (c.parte === 'nido' ? dati.nido.includes(c.id) : su[c.parte] === c.id);
    const metti = (c: Capo): void => { if (c.parte === 'nido') { if (!dati.nido.includes(c.id)) dati.nido.push(c.id); } else su[c.parte] = c.id; salva(); this.provato = c; this.p.vesti(null, undefined, c.mossa); };
    const togli = (c: Capo): void => { if (c.parte === 'nido') dati.nido = dati.nido.filter((x) => x !== c.id); else delete su[c.parte]; salva(); this.provato = null; this.p.vesti(null); };
    const prova = (c: Capo): void => { this.provato = c; if (c.parte === 'nido') this.p.vesti(null, [...dati.nido, c.id]); else this.p.vesti({ ...su, [c.parte]: c.id }, undefined, c.mossa); };
    const q = this.provato, box = el('div', { c: 'provino' });
    if (q) {
      const mio = possiede(q.id), manca = q.prezzo - dati.saldo;
      box.append(el('div', { c: 'nome' }, el('span', { c: 'evidenzia' }, q[lingua()])));
      if (!mio) {
        const b = bottone(el('span', { c: 'soldi' }, `${T.compra} `, gettoneFatto(), numero(q.prezzo)), () => { if (compra(q.id, q.prezzo)) { suono.fai('compra'); metti(q); this.p.gioia(); rifai(); } }, 'si');
        b.disabled = manca > 0;
        box.append(b);
        if (manca > 0) box.append(el('div', { c: 'piccolo' }, con(T.manca, { n: numero(manca) })));
      } else box.append(bottone(messo(q) ? T.togli : T.metti, () => { if (messo(q)) togli(q); else metti(q); suono.fai('foglio', 0.7); rifai(); }));
    }
    const schede = el('div', { c: 'schede', role: 'tablist' }, ...PARTI.map((x) => el('button', { type: 'button', role: 'tab', 'aria-selected': String(x === this.parte), onclick: () => { suono.fai('riga', 0.6); this.parte = x; this.provato = null; this.p.vesti(null); rifai(); } }, T.parti[x])));
    const lista = el('div', { c: 'scorre' }, el('div', { c: 'capi' }, ...CAPI.filter((c) => c.parte === this.parte).map((c) => {
      const mio = possiede(c.id), porta = mio && messo(c);
      return el('button', { c: `capo ${mio ? 'ho' : c.prezzo > dati.saldo ? 'caro' : ''} ${porta ? 'su' : ''} ${q === c ? 'prova' : ''}`, type: 'button', 'aria-pressed': String(porta), onclick: () => {
        if (porta) { suono.fai('foglio', 0.7); togli(c); } else if (mio) { suono.fai('foglio', 0.8); metti(c); } else { suono.fai('riga', 0.7); prova(c); }
        rifai();
      } }, provino(c), el('span', {}, c[lingua()]), el('span', { c: 'pr' }, porta ? T.addosso : mio ? T.metti : numero(c.prezzo)));
    })));
    const prima = RADICE.querySelector('.armadio .scorre')?.scrollTop ?? 0, primaS = RADICE.querySelector('.armadio .schede')?.scrollLeft ?? 0, stessa = this.dove === 'negozio';
    this.metti('negozio', esci, box, el('div', { c: 'armadio' }, el('div', { c: 'riga capo-riga' }, this.freccia(esci), el('h2', {}, T.titolo), this.soldi()), schede, lista));
    if (stessa) { schede.scrollLeft = primaS; if (this.parteVista === this.parte) lista.scrollTop = prima; }
    if (!stessa || (this.parteVista !== this.parte && !this.provato)) this.p.vesti(null);
    this.parteVista = this.parte;
  }
  // ---------------------------------------------------------------- classifica
  private giro = 0;
  async classifica(id: CorsaId, torna: () => void = () => this.menu()): Promise<void> {
    const T = t(), C = T.classifica, corpo = el('div', { c: 'scorre' }), giro = ++this.giro;
    const schede = el('div', { c: 'schede', role: 'tablist' }, ...CORSE.map((c) => el('button', { type: 'button', role: 'tab', 'aria-selected': String(c === id), onclick: () => { suono.fai('riga', 0.6); void this.classifica(c, torna); } }, T.corse[c][0])));
    const nota = el('p', { c: 'piccolo stretto', role: 'status' }, C.cerco);
    corpo.append(nota);
    this.metti('classifica', torna, el('div', { c: 'pieno' }, this.testata(C.titolo, torna), schede, corpo));
    schede.querySelector('[aria-selected=true]')?.scrollIntoView({ inline: 'center', block: 'nearest' });
    const riga = (v: Voce, i: number, l: Lista): HTMLElement => el('tr', { c: l.mie.has(v.id) ? 'io' : '' }, el('td', {}, posto(l, i)), el('td', {}, v.nome), el('td', {}, numero(v.punti)), el('td', {}, numero(v.vermi)), el('td', {}, v.combo));
    const disegna = (l: Lista): void => {
      if (giro !== this.giro || !corpo.isConnected || !l.voci.length) return;
      const n = l.voci.findIndex((v) => l.mie.has(v.id));
      corpo.replaceChildren(el('div', { c: 'stretto' }, l.soloQui ? el('p', { c: 'piccolo' }, C.soloQui) : null, n >= 0 ? el('p', { c: 'posto' }, `${C.tuo}: `, el('span', { c: 'evidenzia grosso' }, `${posto(l, n)}°`)) : null,
        el('table', { c: 'tabella' }, el('thead', {}, el('tr', {}, el('th', {}, ''), el('th', {}, C.nick), el('th', {}, C.punti), el('th', {}, C.vermi), el('th', {}, C.combo))), el('tbody', {}, ...l.voci.slice(0, 100).map((v, i) => riga(v, i, l)), n >= 100 ? riga(l.voci[n], n, l) : null)),
        n >= 0 ? this.cancellazione() : null));
    };
    const l = await this.p.classifica(id, disegna);
    if (giro !== this.giro || !corpo.isConnected) return;
    if (l.voci.length) disegna(l); else { nota.textContent = l.risposte || l.soloQui ? C.vuota : C.spenta; if (!nota.isConnected) corpo.replaceChildren(nota); }
  }
  /** due tocchi, il secondo dopo aver letto cosa succede */
  private cancellazione(): HTMLElement {
    const C = t().classifica, box = el('div', { c: 'cancella' }), dire = (s: string): void => { box.replaceChildren(el('p', { c: 'piccolo', role: 'status' }, s)); };
    const chiedi = (): void => { box.replaceChildren(el('p', {}, C.sicuro), el('div', { c: 'riga' }, bottone(C.siCancella, () => { dire(C.cerco); void this.p.cancella().then((ok) => { dire(ok ? C.cancellati : C.nonCancellati); if (ok) box.closest('.stretto')?.querySelectorAll('.posto, tr.io').forEach((r) => r.remove()); }); }, 'rosso'), bottone(C.no, () => box.replaceChildren(primo)))); };
    const primo = bottone(C.cancella, chiedi, 'tenue');
    box.append(primo);
    return box;
  }
  // ---------------------------------------------------------------- combo
  combo(torna: () => void = () => this.menu()): void {
    const T = t(), fatte = COMBO.filter((c) => dati.combo[c.id]).length;
    this.metti('combo', torna, el('div', { c: 'pieno' }, this.testata(T.comboTitolo, torna, el('span', { c: 'soldi' }, con(T.comboScoperte, { n: fatte, t: COMBO.length }))), el('div', { c: 'scorre' }, el('div', { c: 'elenco' }, ...COMBO.map((c) => {
      const n = dati.combo[c.id] ?? 0;
      return el('div', { c: `combo ${n ? 'fatta' : ''}` }, el('b', {}, n ? T.combo[c.id] : '? ? ?'), el('div', { c: 'gesti' }, ...c.gesti.flatMap((m: Gesto, i) => [i ? ' → ' : '', el('span', {}, T.gesti[m])])), el('div', { c: 'mm' }, n ? `+${numero(c.punti)} · ×${n}` : T.comboChiusa));
    })))));
  }
  // ---------------------------------------------------------------- impostazioni
  opzioni(torna: () => void, inVolo = false): void {
    const T = t(), O = T.opzioni, rifai = (): void => { const y = RADICE.querySelector('.scorre')?.scrollTop ?? 0; this.opzioni(torna, inVolo); const s = RADICE.querySelector('.scorre'); if (s) s.scrollTop = y; };
    const gruppo = <K extends string>(nome: string, vv: readonly (readonly [K, string])[], qual: K, fa: (v: K) => void, sotto = ''): HTMLElement => el('div', {}, el('span', {}, nome, sotto ? el('small', {}, sotto) : null), el('div', { c: 'riga', role: 'group', 'aria-label': nome }, ...vv.map(([k, n]) => { const b = bottone(n, () => { fa(k); salva(); this.p.opzioni(); rifai(); }, k === qual ? 'si' : ''); b.setAttribute('aria-pressed', String(k === qual)); return b; })));
    const volume = (nome: string, k: 'musica' | 'effetti'): HTMLElement => el('label', {}, el('span', {}, nome), el('input', { type: 'range', min: '0', max: '100', step: '1', value: String(Math.round(dati.volumi[k] * 100)), 'aria-label': nome, oninput: (e: Event) => { suono.sveglia(); dati.volumi[k] = +(e.target as HTMLInputElement).value / 100; suono.volumi(); }, onchange: () => { salva(); suono.nota(4, 0.5, { su: true }); } }));
    const siNo = (nome: string, k: 'ridotto' | 'menoLampi' | 'pensieri', sotto = ''): HTMLElement => gruppo(nome, [['si', T.si], ['no', T.no]] as const, dati[k] ? 'si' : 'no', (v) => { dati[k] = v === 'si'; }, sotto);
    const scorda = el('div', { c: 'cancella' }), primo = bottone(O.cancella, () => scorda.replaceChildren(el('p', {}, O.cancellaSotto), el('div', { c: 'riga' }, bottone(O.si, () => { dimentica(); this.p.vesti(null); suono.fai('accartoccia'); torna(); }, 'rosso'), bottone(O.no, () => scorda.replaceChildren(primo)))), 'tenue');
    scorda.append(primo);
    this.metti('opzioni', torna, el('div', { c: 'pieno' }, this.testata(O.titolo, torna), el('div', { c: 'scorre' }, el('div', { c: 'stretto opz' },
      volume(O.musica, 'musica'), volume(O.effetti, 'effetti'),
      gruppo(O.lingua, [['it', 'Italiano'], ['en', 'English']] as const, lingua(), (v) => { dati.lingua = v; this.p.lingua(v); }),
      inVolo ? null : gruppo(O.qualita, [['auto', O.auto], ['bassa', O.bassa], ['media', O.media], ['alta', O.alta]] as const, dati.qualita, (v) => { if (v !== dati.qualita) { dati.qualita = v; this.p.qualita(); } }),
      siNo(O.ridotto, 'ridotto', O.ridottoSotto), siNo(O.lampi, 'menoLampi', O.lampiSotto), siNo(O.dialoghi, 'pensieri'),
      inVolo ? null : el('div', { c: 'riga ultime' }, bottone(T.crediti.titolo, () => this.crediti(() => this.opzioni(torna)), 'tenue'), scorda)))));
  }
  private crediti(torna: () => void): void {
    const T = t().crediti;
    this.metti('crediti', torna, el('div', { c: 'pieno' }, this.testata(T.titolo, torna), el('div', { c: 'scorre' }, el('div', { c: 'stretto crediti' }, el('p', {}, T.testo), el('p', {}, el('a', { href: `${import.meta.env.BASE_URL}crediti.html`, target: '_blank', rel: 'noopener' }, T.link))))));
  }
  // ---------------------------------------------------------------- pausa
  pausa(poteri: readonly (readonly [string, number])[] = []): void {
    const T = t().pausa, via = bottone(T.riprendi, () => this.p.riprendi(), 'si'); via.dataset.primo = '';
    this.metti('pausa', () => this.p.riprendi(), el('div', { c: 'pausa' }, el('div', { c: 'foglio' }, el('h2', {}, T.titolo),
      poteri.length ? el('div', { c: 'miei' }, ...poteri.map(([id, g]) => el('div', {}, potere(id as never, 96), el('span', {}, t().poteri[id as never][0], ' ', el('i', {}, g > 0 ? '●'.repeat(g) : ''))))) : null,
      via, bottone(T.ancora, () => this.p.riprova()), bottone(t().opzioni.titolo, () => this.opzioni(() => this.pausa(poteri), true)), bottone(T.esci, () => this.p.alMenu(), 'tenue'))));
  }
  // ---------------------------------------------------------------- fine
  /** il conteggio: ogni riga corre, un tocco le finisce tutte */
  fine(r: Risultato, gia = false): void {
    this.ultimo = r;
    const T = t(), F = T.fine, e = r.esito, inf = r.corsa === 'infinita', casa = r.tipo === 'nido';
    const righe: [string, number, HTMLElement][] = [[F.vermi, e.vermi, vermino()], [F.combo, e.combo, el('span', {})]];
    const punti = el('div', { c: 'punti' }, gia ? numero(e.punti) : '0'), dl = el('dl', {}, ...righe.flatMap(([n, v]) => [el('dt', {}, n), el('dd', {}, gia ? numero(v) : '0')]));
    if (casa) dl.append(el('dt', {}, F.vita), el('dd', {}, `${Math.round(r.vita)}%`)); else if (inf) dl.append(el('dt', {}, F.metri), el('dd', {}, `${numero(e.metri)} m`));
    const ancora = bottone(F.ancora, () => this.p.riprova(), casa && r.prossimo ? '' : 'si'), avanti = casa && r.prossimo ? bottone(F.avanti, () => this.p.gioca(r.prossimo!), 'si') : null;
    (avanti ?? ancora).dataset.primo = '';
    this.metti('fine', null, el('div', { c: `fine foglio ${casa ? 'casa' : 'perso'}` },
      el('h2', {}, casa ? F.casa : F.perso), casa && !inf ? el('div', { c: 'becchi grandi', role: 'img', 'aria-label': F.sfamati[r.piccoli] }, ...[0, 1, 2].map((q) => piccolo(q < r.piccoli, COLORI[q]))) : null,
      el('p', { c: 'frase' }, casa && !inf ? F.sfamati[r.piccoli] : r.frase),
      el('div', { c: 'riga totale' }, punti, r.nuovo ? el('span', { c: 'evidenzia nuovo' }, F.record) : null), dl,
      r.carica ? this.modulo(r) : null,
      el('div', { c: 'bott' }, avanti, ancora, bottone(T.menu.negozio, () => this.p.alMenu('negozio')), bottone(F.menu, () => this.p.alMenu(), 'tenue'))));
    if (gia) return;
    const da = performance.now(), dd = [...dl.querySelectorAll('dd')].slice(0, 2), box = RADICE.querySelector<HTMLElement>('.fine')!;
    let salta = false;
    box.addEventListener('pointerdown', () => { salta = true; }, { once: true });
    const giro = (ora: number): void => {
      if (!punti.isConnected) return;
      const u = salta ? 1 : Math.min(1, (ora - da) / (casa ? 1900 : 700)), q = 1 - (1 - u) ** 3;
      punti.textContent = numero(e.punti * q); dd.forEach((d, i) => { d.textContent = numero(righe[i][1] * Math.min(1, u * (1.6 - i * 0.3))); });
      if (u < 1) { suono.fai('gettone', 0.16 + 0.2 * u, { tono: 0.8 + u * 0.7, fermo: true, tra: 0.055 }); requestAnimationFrame(giro); } else if (r.nuovo) { suono.fai('sblocca', 0.7); punti.classList.add('scatta'); }
    };
    requestAnimationFrame(giro);
  }
  private modulo(r: Risultato): HTMLElement {
    const I = t().invio, campo = el('input', { type: 'text', maxLength: NOME_MAX, value: dati.nick, placeholder: I.segnaposto, 'aria-label': I.segnaposto, autocomplete: 'off', autocapitalize: 'words', spellcheck: false, enterKeyHint: 'send' }), esito = el('p', { c: 'piccolo esito', role: 'status' }), via = el('button', { c: 'b', type: 'submit' }, I.carica);
    const f = el('form', { onsubmit: (e: Event) => {
      e.preventDefault(); suono.sveglia();
      const n = pulisciNome(campo.value), q = controllaNome(n);
      if (q !== 'ok') { esito.textContent = I[q]; suono.fai('no'); campo.focus(); return; }
      dati.nick = n; salva(); via.disabled = campo.disabled = true; esito.textContent = `${I.carico}…`; campo.blur();
      void r.carica!(n).then((x) => { if (x.ok) r.carica = null; if (!f.isConnected) return; if (x.ok) f.replaceChildren(el('p', { c: 'fatto' }, el('span', { c: 'evidenzia' }, x.testo), ' ', bottone(t().menu.classifica, () => void this.classifica(r.corsa, () => this.fine(r, true)), 'tenue'))); else { esito.textContent = x.testo; via.disabled = campo.disabled = false; } });
    } }, campo, via, esito);
    // mentre si scrive il nome i tasti non fanno altro
    campo.addEventListener('keydown', (e) => e.stopPropagation());
    return f;
  }
  /** dopo essere passati dalla classifica si torna ai risultati */
  get finito(): Risultato | null { return this.ultimo; }
}

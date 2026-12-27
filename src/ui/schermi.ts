/** Tutte le schermate fuori dalla corsa. Non sanno niente di grafica 3D: chiedono le cose a chi tiene il palco. */
import type { CorsaId } from '../gioco/livelli';
import { CORSE, LIVELLI } from '../gioco/livelli';
import { CAPI, COMBO, type Mossa } from '../gioco/regole';
import type { Esito } from '../arbitro/arbitro';
import { aperto, compra, dati, possiede, salva, type Chi, type Tenuta } from '../app/memoria';
import type { Parte, Posto, Sesso } from '../vista/vestiti/atlante';
import { GADGET, PARTI, armadioDi, articolo, type Articolo } from '../vista/vestiti/catalogo';
import { miniatura } from '../vista/vestiti/miniature';
import { TEMI } from '../vista/temi';
import { Foglio } from '../vista/mondo/foglio';
import { suono } from '../audio/suono';
import { con, lingua, numero, t, type Lingua } from '../testi';
import { controllaNome, pulisciNome, NOME_MAX, type Voce } from '../classifica/regole';
import { bottone, cuoricino, el, iconcina, monetina } from './base';
import { logo } from './logo';

export interface Risultato {
  corsa: CorsaId; tipo: 'bacio' | 'nudo'; esito: Esito; nuovo: boolean; combo: string[]; sblocca: CorsaId | null; prossimo: CorsaId | null;
  /** manca se la partita non può andare in classifica */
  carica: ((nick: string) => Promise<{ ok: boolean; testo: string }>) | null;
}
export interface Palcoscenico {
  gioca(id: CorsaId): void;
  riprova(): void;
  riprendi(): void;
  alMenu(poi?: 'armadio'): void;
  /** inquadratura dietro al menu: chi si vede, e quanto spazio prende il pannello */
  quadro(q: 'menu' | 'scelta' | 'io' | 'amata', x: number, y: number): void;
  /** rifà i vestiti di qualcuno; `prova` = quello che si sta provando adesso */
  vesti(chi: Chi, prova?: Tenuta): void;
  gioia(): void;
  lingua(l: Lingua): void;
  qualita(): void;
  ridotto(): void;
  classifica(id: CorsaId, strada: (v: readonly Voce[], mie: ReadonlySet<string>) => void): Promise<{ voci: readonly Voce[]; mie: ReadonlySet<string>; risposte: number }>;
  cancella(): Promise<boolean>;
}
const RADICE = document.getElementById('schermi')!;
const largo = (): boolean => innerWidth > innerHeight;
type Dove = 'menu' | 'livelli' | 'armadio' | 'classifica' | 'combo' | 'opzioni' | 'crediti' | 'scelta' | 'pausa' | 'fine' | '';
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
    // con la tastiera si parte già da un pulsante, senza far comparire la tastiera del telefono
    if (matchMedia('(pointer: fine)').matches) (RADICE.querySelector<HTMLElement>('[data-primo]'))?.focus({ preventScroll: true });
  }
  /** vero se c'era qualcosa da chiudere */
  indietro(): boolean { if (!this.torna) return false; suono.fai('foglio', 0.6); this.torna(); return true; }
  private spazio(): void {
    const o = largo();
    if (this.dove === 'menu') this.p.quadro('menu', o ? -0.36 : 0, o ? 0.02 : -0.02);
    else if (this.dove === 'scelta') { const q = RADICE.querySelector('.scelta')?.getBoundingClientRect(); this.p.quadro('scelta', o && q ? -(q.right / innerWidth) : 0, o || !q ? 0 : (innerHeight - q.top) / innerHeight * 0.86); }
    else if (this.dove === 'armadio') { const q = RADICE.querySelector('.armadio')?.getBoundingClientRect(); this.p.quadro(this.chi, o && q ? (innerWidth - q.left) / innerWidth : 0, o || !q ? 0 : (innerHeight - q.top) / innerHeight); }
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
  private testata(titolo: string, torna: () => void, ...extra: Node[]): HTMLElement { return el('div', { c: 'testata' }, el('button', { c: 'b icona', type: 'button', 'aria-label': t().indietro, onclick: () => { suono.sveglia(); suono.fai('foglio', 0.6); torna(); } }, iconcina('indietro')), el('h2', {}, titolo), ...extra); }
  private soldi(): HTMLElement { return el('span', { c: 'soldi' }, monetina(), numero(dati.saldo)); }

  // ---------------------------------------------------------------- prima volta
  scelta(fatto: () => void, indietro: (() => void) | null = null): void {
    const T = t(), gruppo = (nome: string, vv: [string, string][], qual: string, fa: (v: string) => void): HTMLElement => el('div', {}, el('div', { c: 'et' }, nome), el('div', { c: 'coppia', role: 'group', 'aria-label': nome }, ...vv.map(([k, n]) => { const b = bottone(n, () => fa(k), k === qual ? 'si' : ''); b.setAttribute('aria-pressed', String(k === qual)); return b; })));
    const rifai = (): void => { salva(); this.scelta(fatto, indietro); };
    const via = bottone(indietro ? T.chiudi : T.andiamo, () => { dati.scelto = true; salva(); fatto(); }, 'via'); via.dataset.primo = '';
    const c = el('canvas', { c: 'logo' }); logo(c, 900);
    this.metti('scelta', indietro, el('div', { c: 'scelta foglio' }, indietro ? null : c,
      gruppo(T.lingua, [['it', 'Italiano'], ['en', 'English']], lingua(), (v) => { dati.lingua = v as Lingua; this.p.lingua(v as Lingua); rifai(); }),
      gruppo(T.chiSei, [['m', T.lui], ['f', T.lei]], dati.io, (v) => { dati.io = v as Sesso; this.p.vesti('io'); this.p.vesti('amata'); rifai(); }),
      gruppo(T.chiAmi, [['m', T.lui], ['f', T.lei]], dati.amata, (v) => { dati.amata = v as Sesso; this.p.vesti('amata'); rifai(); }), via));
  }
  // ---------------------------------------------------------------- menu
  /** il primo livello ancora senza bacio, o l'ultimo */
  static tocca(): CorsaId { return LIVELLI.find((l) => !dati.baciati.includes(l.id))?.id ?? 'infinita'; }
  menu(): void {
    const T = t(), c = el('canvas', { c: 'logo', role: 'img', 'aria-label': 'Wanna Kiss' }), id = Schermi.tocca();
    logo(c, 1100);
    const via = bottone(dati.partite ? T.continua : T.gioca, () => this.p.gioca(id), 'via'); via.dataset.primo = '';
    this.metti('menu', null, el('div', { c: 'menu' }, c,
      el('div', { c: 'su' }, this.soldi(), el('button', { c: 'b icona', type: 'button', 'aria-label': T.opzioni, onclick: () => { suono.sveglia(); suono.fai('tocco', 0.7); this.opzioni(() => this.menu()); } }, iconcina('ingranaggio'))),
      el('div', { c: 'azioni' }, el('div', { c: 'dove' }, el('span', { c: 'evidenzia' }, T.corsa[id])), via,
        el('div', { c: 'voci' }, bottone(T.livelli, () => this.livelli()), bottone(T.negozio, () => this.armadio()), bottone(T.classifica, () => void this.classifica(id)), bottone(T.combo, () => this.combo())))));
  }
  // ---------------------------------------------------------------- livelli
  livelli(): void {
    const T = t(), ordine = LIVELLI.map((l) => l.id);
    const carta = (id: CorsaId, i: number): HTMLElement => {
      const si = aperto(id, ordine), r = dati.record[id], tema = TEMI[id === 'infinita' ? 'matrimonio' : id] ?? TEMI.matrimonio, g = tema.gag.find((x) => x.id === tema.copertina) ?? tema.gag[0], c = el('canvas', { width: 232, height: 176, 'aria-hidden': 'true' }), x = c.getContext('2d')!;
      if (id === 'infinita') { const f = new Foglio(x, 130, 176, 3, 8, () => ''); f.m([20, 50, 34, 26, 52, 40, 66, 52, 82, 74, 104, 62, 112, 46, 100, 28, 80, 34, 66, 52, 50, 70, 32, 74, 20, 50], { w: 2.2 }).cuore(66, 51, 12); } else { const k = Math.min(222 / g.w, 166 / g.h), h = g.h * k; x.translate((232 - g.w * k) / 2, (176 - h) / 2); g.disegna(new Foglio(x, (100 * g.w) / g.h, h, g.h, i * 31 + 3, (q) => tema.parole[lingua()][q] ?? q)); }
      return el('button', { c: `livello ${si ? '' : 'chiuso'}`, type: 'button', disabled: !si, onclick: () => { suono.sveglia(); suono.fai('tocco', 0.7); this.p.gioca(id); } }, c, el('span', {}, el('b', {}, `${id === 'infinita' ? '∞' : i + 1}. ${T.corsa[id]}`), el('span', { c: 'piccolo' }, si ? T.sotto[id] : id === 'infinita' ? T.chiusoInfinita : T.chiuso), el('br'), si ? el('span', { c: 'piccolo' }, r ? `${T.record}: ${numero(r.punti)}${id === 'infinita' ? ` · ${numero(r.metri)} ${T.metri}` : ''}` : T.maiFatto) : null), dati.baciati.includes(id) ? Object.assign(cuoricino(), { className: 'cuore' }) : null);
    };
    this.metti('livelli', () => this.menu(), el('div', { c: 'pieno' }, this.testata(T.livelli, () => this.menu(), this.soldi()), el('div', { c: 'scorre' }, el('div', { c: 'livelli' }, ...CORSE.map(carta)))));
  }
  // ---------------------------------------------------------------- armadio
  private chi: Chi = 'io';
  private parte: Parte | 'completi' = 'giacca';
  private provato: Articolo | null = null;
  armadio(chi: Chi = this.chi): void {
    if (chi !== this.chi) this.provato = null;
    this.chi = chi;
    const T = t(), sesso = chi === 'io' ? dati.io : dati.amata, gemelli = chi === 'amata' && dati.io === dati.amata, su = dati.addosso[chi][sesso], esci = (): void => { this.provato = null; this.p.vesti(chi); this.menu(); };
    const posto = (a: Articolo): keyof Tenuta => (a.capo.parte === 'gadget' ? a.capo.posto! : a.capo.parte) as keyof Tenuta;
    const ha = (a: Articolo): boolean => su[posto(a)] === a.capo.id || (a.prezzo === 0 && !su[posto(a)] && a.capo.posto === undefined);
    const togliibile = (a: Articolo): boolean => a.capo.parte === 'cappello' || a.capo.parte === 'gadget';
    const prova = (a: Articolo): void => { this.provato = a; this.p.vesti(chi, { ...su, [posto(a)]: a.capo.id }); this.armadio(chi); };
    const indossa = (a: Articolo): void => { if (a.prezzo === 0) delete su[posto(a)]; else su[posto(a)] = a.capo.id; salva(); this.provato = null; this.p.vesti(chi); this.armadio(chi); };
    // quello che si sta provando
    const q = this.provato, box = el('div', { c: 'provino' });
    if (q) {
      const mio = possiede(q.capo.id, q.prezzo), manca = q.prezzo - dati.saldo;
      box.append(el('div', { c: 'nome' }, el('span', { c: 'evidenzia' }, q[lingua()])));
      if (!mio) {
        const b = bottone(el('span', { c: 'soldi' }, `${T.compra} `, monetina(), numero(q.prezzo)), () => { if (compra(q.capo.id, q.prezzo)) { suono.fai('compra'); indossa(q); this.p.gioia(); } }, 'si');
        b.disabled = manca > 0;
        box.append(b);
        if (manca > 0) box.append(el('div', { c: 'piccolo' }, con(T.mancano, { n: numero(manca) })));
      }
    }
    const lista = el('div', { c: 'scorre' }), schede = el('div', { c: 'schede', role: 'tablist' });
    for (const x of [...PARTI, 'completi'] as (Parte | 'completi')[]) { const b = el('button', { type: 'button', role: 'tab', 'aria-selected': String(x === this.parte), onclick: () => { suono.fai('riga', 0.6); this.parte = x; this.armadio(chi); } }, x === 'completi' ? T.completi : (sesso === 'f' ? T.partiF : T.parti)[x]); schede.append(b); }
    if (this.parte === 'completi') this.completi(lista, sesso, chi);
    else {
      const vv = this.parte === 'gadget' ? GADGET : armadioDi(sesso, gemelli).filter((a) => a.capo.parte === this.parte);
      lista.append(el('div', { c: 'capi' }, ...vv.map((a) => {
        const mio = possiede(a.capo.id, a.prezzo), porta = ha(a);
        return el('button', { c: `capo ${mio ? 'ho' : a.prezzo > dati.saldo ? 'caro' : ''} ${porta ? 'su' : ''} ${q === a ? 'prova' : ''}`, type: 'button', 'aria-pressed': String(porta), onclick: () => {
          if (porta && togliibile(a)) { suono.fai('foglio', 0.7); delete su[posto(a)]; salva(); this.provato = null; this.p.vesti(chi); this.armadio(chi); }
          else if (mio) { suono.fai('foglio', 0.8); indossa(a); } else { suono.fai('riga', 0.7); prova(a); }
        } }, figura(a, sesso), el('span', {}, a[lingua()]), el('span', { c: 'pr' }, porta ? (togliibile(a) ? T.togli : T.addosso) : mio ? T.indossa : numero(a.prezzo)));
      })));
    }
    const chiSi = el('div', { c: 'coppia riga' }, ...(['io', 'amata'] as const).map((k) => { const b = bottone(T[k], () => { if (k !== chi) { this.p.vesti(chi); this.armadio(k); } }, k === chi ? 'si' : ''); b.setAttribute('aria-pressed', String(k === chi)); return b; }), el('span', { style: 'flex:1' }), this.soldi());
    const prima = RADICE.querySelector('.armadio .scorre')?.scrollTop ?? 0, primaS = RADICE.querySelector('.armadio .schede')?.scrollLeft ?? 0, stessa = this.dove === 'armadio';
    this.metti('armadio', esci, el('button', { c: 'b icona indietro', type: 'button', 'aria-label': T.indietro, onclick: () => { suono.fai('foglio', 0.6); esci(); } }, iconcina('indietro')), box, el('div', { c: 'armadio' }, chiSi, schede, lista));
    if (stessa) { schede.scrollLeft = primaS; if (this.parteVista === this.parte) lista.scrollTop = prima; }
    else this.p.vesti(chi);
    this.parteVista = this.parte;
  }
  private parteVista = '';
  private completi(lista: HTMLElement, sesso: Sesso, chi: Chi): void {
    const T = t(), su = dati.addosso[chi][sesso], miei = dati.completi.map((c, i) => [c, i] as const).filter(([c]) => c.sesso === sesso);
    const salvaQ = bottone(T.salvaCompleto, () => { dati.completi.push({ sesso, t: { ...su } }); salva(); suono.fai('moneta'); this.armadio(chi); }, 'si');
    salvaQ.disabled = dati.completi.length >= 12;
    lista.append(salvaQ, el('div', { c: 'elenco', style: 'margin-top:12px' }, ...miei.map(([c, i], n) => {
      const cc = Object.values(c.t).map((id) => articolo(id)).filter((a): a is Articolo => !!a), v = el('div', { c: 'riga' }, ...cc.slice(0, 8).map((a) => { const m = figura(a, sesso, 84); m.style.width = m.style.height = '40px'; return m; }));
      return el('div', { c: 'combo fatta' }, el('b', {}, con(T.completo, { n: n + 1 })), cc.length ? v : el('span', { c: 'piccolo' }, T.base), el('div', { c: 'riga', style: 'margin-top:6px' }, bottone(T.indossa, () => { dati.addosso[chi][sesso] = { ...c.t }; salva(); this.p.vesti(chi); this.armadio(chi); }), bottone(T.butta, () => { dati.completi.splice(i, 1); salva(); this.armadio(chi); }, 'tenue')));
    })));
  }
  // ---------------------------------------------------------------- classifica
  async classifica(id: CorsaId, torna: () => void = () => this.menu(), mia = ''): Promise<void> {
    const T = t(), corpo = el('div', { c: 'scorre' }), ordine = LIVELLI.map((l) => l.id), giro = ++this.giro;
    const schede = el('div', { c: 'schede', role: 'tablist' }, ...CORSE.map((c) => el('button', { type: 'button', role: 'tab', 'aria-selected': String(c === id), onclick: () => { suono.fai('riga', 0.6); void this.classifica(c, torna, mia); } }, T.corsa[c])));
    void ordine;
    const nota = el('p', { c: 'piccolo', role: 'status' }, T.attendi);
    corpo.append(nota);
    this.metti('classifica', torna, el('div', { c: 'pieno' }, this.testata(T.mondiale, torna), schede, corpo));
    schede.querySelector('[aria-selected=true]')?.scrollIntoView({ inline: 'center', block: 'nearest' });
    const riga = (v: Voce, i: number, mie: ReadonlySet<string>): HTMLElement => el('tr', { c: mie.has(v.id) ? 'io' : '' }, el('td', {}, i + 1), el('td', {}, v.nome), el('td', {}, numero(v.punti)), el('td', {}, v.combo), el('td', {}, id === 'infinita' ? `${numero(v.metri)}` : v.vestiti));
    const disegna = (voci: readonly Voce[], mie: ReadonlySet<string>): void => {
      if (giro !== this.giro || !corpo.isConnected || !voci.length) return;
      const n = voci.findIndex((v) => mie.has(v.id));
      corpo.replaceChildren(el('div', { c: 'stretto' }, n >= 0 ? el('p', {}, `${T.tuoPosto}: `, el('span', { c: 'evidenzia grosso' }, `${n + 1}°`)) : null,
        el('table', { c: 'tabella' }, el('thead', {}, el('tr', {}, el('th', {}, ''), el('th', {}, 'Nickname'), el('th', {}, T.punti), el('th', {}, T.comboC), el('th', {}, id === 'infinita' ? T.metri : T.vestitiC))), el('tbody', {}, ...voci.slice(0, 100).map((v, i) => riga(v, i, mie)), n >= 100 ? riga(voci[n], n, mie) : null))));
    };
    const c = await this.p.classifica(id, disegna);
    if (giro !== this.giro || !corpo.isConnected) return;
    if (c.voci.length) disegna(c.voci, c.mie); else { nota.textContent = c.risposte ? T.vuota : T.nonRaggiungo; if (!nota.isConnected) corpo.replaceChildren(nota); }
  }
  private giro = 0;
  // ---------------------------------------------------------------- combo
  combo(torna: () => void = () => this.menu()): void {
    const T = t(), fatte = COMBO.filter((c) => dati.combo[c.id]).length;
    this.metti('combo', torna, el('div', { c: 'pieno' }, this.testata(T.combo, torna, el('span', { c: 'soldi' }, con(T.scoperte, { a: fatte, b: COMBO.length }))), el('div', { c: 'scorre' }, el('div', { c: 'elenco' }, ...COMBO.map((c) => {
      const n = dati.combo[c.id] ?? 0;
      return el('div', { c: `combo ${n ? 'fatta' : ''}` }, el('b', {}, n ? T.nomi[c.id] : '? ? ?'), el('div', { c: 'mm' }, c.mosse.map((m: Mossa) => T.mosse[m]).join(' → ')), el('div', { c: 'mm' }, n ? `+${numero(c.punti)} · ${n === 1 ? T.unaVolta : con(T.volte, { n })}` : T.segreta));
    })))));
  }
  // ---------------------------------------------------------------- impostazioni
  opzioni(torna: () => void, inCorsa = false): void {
    const T = t(), rifai = (): void => this.opzioni(torna, inCorsa);
    const vol = (k: 'musica' | 'voci' | 'effetti'): HTMLElement => el('div', {}, el('label', { for: `v${k}` }, T[k]), el('input', { id: `v${k}`, type: 'range', min: 0, max: 100, value: Math.round(dati.volumi[k] * 100), oninput: (e: Event) => { dati.volumi[k] = +(e.target as HTMLInputElement).value / 100; suono.volumi(); }, onchange: () => { salva(); if (k !== 'musica') suono.fai('nome'); } }));
    const scelta = <V extends string>(nome: string, vv: [V, string][], ora: V, fa: (v: V) => void): HTMLElement => el('div', {}, el('span', {}, nome), el('div', { c: 'riga', role: 'group', 'aria-label': nome }, ...vv.map(([k, n]) => { const b = bottone(n, () => { if (k !== ora) fa(k); }, k === ora ? 'si' : ''); b.setAttribute('aria-pressed', String(k === ora)); return b; })));
    const sn: [string, string][] = [['1', T.acceso], ['', T.spento]], dito = matchMedia('(pointer: coarse)').matches;
    const cancella = el('div', { c: 'riga' }), chiedi = (): void => { cancella.replaceChildren(el('span', {}, T.cancellaSicuro), bottone(T.si, () => { cancella.replaceChildren(el('span', {}, T.carico2)); void this.p.cancella().then((ok) => cancella.replaceChildren(el('span', { role: 'status' }, ok ? T.cancellati : T.cancellaDopo))); }, 'si'), bottone(T.no, () => pronto())); }, pronto = (): void => cancella.replaceChildren(bottone(T.cancella, chiedi));
    pronto();
    this.metti('opzioni', torna, el('div', { c: 'pieno' }, this.testata(T.opzioni, torna), el('div', { c: 'scorre' }, el('div', { c: 'opz stretto' },
      vol('musica'), vol('voci'), vol('effetti'),
      scelta(T.lingua, [['it', 'Italiano'], ['en', 'English']], lingua(), (v) => { dati.lingua = v as Lingua; salva(); this.p.lingua(v as Lingua); rifai(); }),
      inCorsa ? null : scelta(T.qualita, [['auto', T.auto], ['bassa', T.bassa], ['media', T.media], ['alta', T.alta]], dati.qualita, (v) => { dati.qualita = v; salva(); this.p.qualita(); }),
      scelta(T.sottotitoli, sn, dati.sottotitoli ? '1' : '', (v) => { dati.sottotitoli = !!v; salva(); rifai(); }),
      scelta(T.ridotto, sn, dati.ridotto ? '1' : '', (v) => { dati.ridotto = !!v; salva(); this.p.ridotto(); rifai(); }),
      inCorsa ? null : el('div', {}, el('span', {}, T.personaggi), el('div', { c: 'riga' }, bottone(T.cambia, () => this.scelta(rifai, rifai)))),
      inCorsa ? null : el('div', {}, el('span', {}, T.classifica), cancella)),
      el('div', { c: 'stretto', style: 'margin-top:22px' }, el('h3', { style: 'margin-bottom:10px;font-size:24px' }, T.aiuto), el('div', { c: 'come' }, ...(dito ? T.comandiDito : T.comandi).map(([a, b]) => el('div', {}, el('b', {}, a), el('span', {}, b)))), inCorsa ? null : el('div', { c: 'riga', style: 'margin-top:14px' }, bottone(T.rifaiLezione, () => { dati.lezione = false; salva(); this.p.gioca('matrimonio'); }), bottone(T.crediti, () => this.crediti(rifai)))))));
  }
  crediti(torna: () => void): void {
    const T = t();
    this.metti('crediti', torna, el('div', { c: 'pieno' }, this.testata(T.crediti, torna), el('div', { c: 'scorre' }, el('div', { c: 'stretto', style: 'display:grid;gap:12px' }, el('p', {}, T.creditiTesto), ...T.creditiRighe.map(([a, b]) => el('p', {}, el('b', { c: 'grosso' }, a), ' ', b)), el('p', {}, el('a', { href: 'https://github.com/MarvinBonazzo/wanna-kiss/blob/main/CREDITI.md', target: '_blank', rel: 'noopener' }, T.codice))))));
  }
  // ---------------------------------------------------------------- pausa
  pausa(): void {
    const T = t(), b = bottone(T.riprendi, () => this.p.riprendi(), 'via'); b.dataset.primo = '';
    this.metti('pausa', () => this.p.riprendi(), el('div', { c: 'pausa' }, el('div', { c: 'foglio' }, el('h2', {}, T.pausa), b, bottone(T.ricomincia, () => this.p.riprova()), bottone(T.opzioni, () => this.opzioni(() => this.pausa(), true)), bottone(T.esci, () => this.p.alMenu()))));
  }
  // ---------------------------------------------------------------- fine
  fine(r: Risultato = this.ultimo!): void {
    const T = t(), nuova = r !== this.ultimo, e = r.esito, punti = el('div', { c: 'punti' }, numero(nuova ? 0 : e.punti));
    this.ultimo = r;
    const vince = r.tipo === 'bacio', avanti = vince && r.prossimo;
    const riprova = bottone(T.riprova, () => this.p.riprova(), avanti ? '' : 'si'), dopo = avanti ? bottone(T.prossimo, () => this.p.gioca(r.prossimo!), 'si') : null;
    (dopo ?? riprova).dataset.primo = '';
    const f = el('form', { noValidate: true }), campo = el('input', { type: 'text', maxLength: NOME_MAX, placeholder: T.nick, 'aria-label': T.nick, autocomplete: 'off', spellcheck: false, value: dati.nick, enterKeyHint: 'send', name: 'nickname' }), manda = el('button', { c: 'b si', type: 'submit' }, T.carica), detto = el('div', { c: 'esito', role: 'status' });
    f.append(campo, manda, detto);
    campo.setAttribute('autocapitalize', 'words');
    campo.addEventListener('input', () => { detto.textContent = ''; });
    f.addEventListener('submit', (ev) => {
      ev.preventDefault();
      if (manda.disabled) return;
      suono.sveglia();
      const nome = pulisciNome(campo.value), va = controllaNome(nome);
      if (va !== 'ok') { suono.fai('no', 0.7); detto.textContent = va === 'corto' ? T.nickCorto : T.nickNo; return; }
      dati.nick = nome; salva();
      manda.disabled = campo.readOnly = true;
      manda.textContent = T.carico2;
      campo.blur();
      void r.carica!(nome).catch(() => ({ ok: false, testo: T.nonCaricato })).then((q) => {
        if (q.ok) { r.carica = null; r.detto = q.testo; if (f.isConnected) { suono.fai('moneta'); f.replaceWith(this.caricato(r)); } } else { manda.disabled = campo.readOnly = false; manda.textContent = T.carica; detto.textContent = q.testo; }
      });
    });
    const condividi = async (): Promise<void> => {
      const testo = con(T.invito, { p: numero(e.punti), l: T.corsa[r.corsa] }), url = location.origin + location.pathname;
      try { if (navigator.share) await navigator.share({ title: 'Wanna Kiss', text: testo, url }); else { await navigator.clipboard.writeText(`${testo} ${url}`); cond.textContent = T.copiato; } } catch { /* ci ha ripensato */ }
    }, cond = bottone(T.condividi, () => void condividi(), 'tenue');
    this.metti('fine', null, el('div', { c: `fine foglio ${nuova ? '' : 'ferma'}` }, el('h2', {}, vince ? T.bacio : T.nudo), punti, r.nuovo ? el('div', {}, el('span', { c: 'evidenzia grosso' }, T.nuovoRecord)) : null,
      el('dl', {}, el('dt', {}, T.comboMax), el('dd', {}, e.combo), ...(vince ? [el('dt', {}, T.vestiti), el('dd', {}, `${e.vestiti}/${CAPI.length}`)] : [el('dt', {}, T.distanza), el('dd', {}, `${numero(e.metri)} ${T.metri}`)]), el('dt', {}, T.alPortafoglio), el('dd', { c: 'soldi', style: 'justify-content:end' }, monetina(), numero(dati.saldo))),
      r.sblocca ? el('div', {}, el('span', { c: 'evidenzia' }, con(T.sbloccato, { x: T.corsa[r.sblocca] }))) : null,
      r.combo.length ? el('div', { c: 'piccolo nuove' }, `${T.comboNuove}: ${r.combo.map((c) => T.nomi[c]).join(', ')}`) : null,
      r.carica ? f : r.detto ? this.caricato(r) : null,
      el('div', { c: 'bott' }, dopo, riprova, bottone(T.menuC, () => this.p.alMenu())), el('div', { c: 'riga' }, bottone(T.classifica, () => void this.classifica(r.corsa, () => this.fine()), 'tenue'), bottone(T.negozio, () => this.p.alMenu('armadio'), 'tenue'), cond)));
    if (nuova) { const da = performance.now(), T0 = 900, conta = (): void => { if (!punti.isConnected) return; const u = Math.min(1, (performance.now() - da) / T0); punti.textContent = numero(e.punti * (1 - (1 - u) ** 3)); if (u < 1) requestAnimationFrame(conta); }; conta(); }
  }
  private caricato(r: Risultato): HTMLElement { return el('div', { c: 'riga' }, el('span', { c: 'evidenzia grosso', role: 'status' }, r.detto ?? '')); }
}
/** figurine già disegnate: rifarle a ogni tocco costerebbe */
const fatte = new Map<string, HTMLCanvasElement>();
function figura(a: Articolo, s: Sesso, lato = 144): HTMLCanvasElement {
  const k = `${a.capo.id}${s}${lato}${lingua()}`;
  let c = fatte.get(k);
  if (!c) fatte.set(k, (c = miniatura(a.capo, s, lato)));
  if (!c.isConnected) return c;
  const d = document.createElement('canvas'); d.width = d.height = lato; d.getContext('2d')!.drawImage(c, 0, 0);
  return d;
}
export type { Posto };
export interface Risultato { detto?: string }

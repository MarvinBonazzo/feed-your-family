/** Tutto quello che si incontra per strada, messo in scena: chi cammina, chi porta, chi lancia, chi cade. Le posizioni le decide la simulazione. */
import * as THREE from 'three/webgpu';
import type { Partita } from '../../app/partita';
import { CAPI, LARGA, TIPI, avantiDi, corsieDi, latoDi, xDi, type Capo, type Ostacolo, type TipoId } from '../../gioco/regole';
import { livello, type CorsaId } from '../../gioco/livelli';
import { type Faccia, Persona, persona, type PersonaId } from './gente';
import { Copia, oggetto, striscione, type Oggetto } from './oggetti';
import { Segni } from './segni';
import { Volanti } from './volanti';

/** i modelli di ogni tipo; `p` = altezza a cui sta il centro, per chi si porta a mano */
const MODELLI: Partial<Record<TipoId, readonly string[]>> = {
  tavolo: ['tavolo_a', 'tavolo_b', 'tavolo_c'], bancone: ['bancone_a', 'bancone_b', 'bancone_c'], transenna: ['transenna'], barriera: ['barriera_a', 'barriera_b'], cassa: ['cassa_a', 'cassa_b'], divano: ['divano_a', 'divano_b', 'divano_c', 'divano_d'], materasso: ['materasso'], auto: ['auto'], tavolata: ['tavolata'],
  scala: ['scala'], tubo: ['tubo'], tappeto: ['tappeto'], pianoforte: ['pianoforte'], armadio: ['armadio_b', 'armadio_c'], betoniera: ['betoniera'], pendola: ['pendola'], frigorifero: ['frigorifero'],
};
const GENTE: Partial<Record<TipoId, readonly PersonaId[]>> = { cameriere: ['cameriere', 'cameriera'], invitata: ['invitata', 'zia', 'zio'], corridore: ['corridrice', 'corridore'], traslocatore: ['traslocatore', 'traslocatrice'], distratto: ['distratto', 'distratta'] };
const LANCIATORI: readonly PersonaId[] = ['nonna', 'capo', 'fattore'];
/** con che faccia vanno in giro finché non arriva qualcuno di corsa */
const UMORE: Partial<Record<PersonaId, Partial<Record<Faccia, number>>>> = { cameriere: { sorriso: 0.8 }, cameriera: { sorriso: 0.95 }, invitata: { sorriso: 0.9 }, zia: { rabbia: 0.3 }, zio: { sorriso: 0.95 }, corridrice: { sorriso: 0.5 }, corridore: { spavento: 0.18 }, traslocatore: { sorriso: 0.45 }, traslocatrice: { sorriso: 0.4 }, distratto: { sorriso: 0.35 }, distratta: { sorriso: 0.5 } };
const PORTA: Partial<Record<PersonaId, string>> = { cameriere: 'vassoio', cameriera: 'vassoio', distratto: 'telefono', distratta: 'telefono', invitata: 'calice', zio: 'calice', traslocatore: 'scatola', traslocatrice: 'scatola' };
/** cosa si lancia, livello per livello */
const PROIETTILI: Record<CorsaId, readonly string[]> = {
  matrimonio: ['l_torta', 'l_stivale'], ufficio: ['l_faldone', 'l_pianta', 'l_sveglia'], supermercato: ['l_melagrana', 'l_vaso', 'l_torta'], condominio: ['l_vaso', 'l_sturalavandini', 'l_stivale', 'l_pianta'], fattoria: ['l_stivale', 'l_melagrana'], aeroporto: ['l_valigia', 'l_faldone', 'l_sveglia'],
  infinita: ['l_torta', 'l_stivale', 'l_vaso', 'l_valigia', 'l_sturalavandini'],
};
/** altezza del bordo da segnare: più basso della sagoma, per divani e materassi. Sotto zero = la pancia di ciò che si passa sotto, fino a (valore + 1) metri dal centro */
const SEGNO: Partial<Record<TipoId, number>> = { tavolo: 0.78, bancone: 1.05, transenna: 1.04, barriera: 0.85, cassa: 0.9, divano: 0.84, materasso: 0.47, auto: 0.72, tavolata: 0.79, scala: -0.96, tubo: -1, tappeto: -1.03 };
/** divani di altezze diverse: il segno segue lo schienale */
const SCHIENALE: Record<string, number> = { divano_a: 0.84, divano_b: 0.79, divano_c: 0.9, divano_d: 0.8 };
const RILASCIO = 2.2, VOLO = 0.85;

interface Viva { o: Ostacolo; i: number; gruppo: THREE.Object3D[]; copie: Copia[]; gente: Persona[]; mano: THREE.Object3D | null; attrezzo: string; caduta: boolean; x: number; z: number; modello: string; lanciata?: boolean }
const v1 = new THREE.Vector3(), v2 = new THREE.Vector3(), v3 = new THREE.Vector3(), q1 = new THREE.Quaternion(), SU = new THREE.Vector3(0, 1, 0);

export class Cose {
  readonly gruppo = new THREE.Group();
  readonly volanti = new Volanti();
  /** disegna il vestito che si può riprendere: lo fornisce chi conosce il guardaroba */
  figura: ((c: Capo) => THREE.Object3D) | null = null;
  /** rumori delle cose: chi li sente decide il volume in base a dove si trova */
  suona: (n: 'lancio' | 'tonfo' | 'cade' | 'vetro', lato: number) => void = () => {};
  /** nomi dei modelli in uso, per sapere cosa si può buttare via */
  readonly usa = new Set<string>();
  private segni: Segni;
  private vive = new Map<number, Viva>();
  private oo: readonly Ostacolo[] = [];
  private vv: readonly { corsia: number; m: number }[] = [];
  private capi = new Map<number, { o: THREE.Object3D; c: Capo }>();
  private oggetti = new Map<string, Oggetto>();
  private modelli = new Map<PersonaId, Awaited<ReturnType<typeof persona>>>();
  private ferme = new Map<PersonaId, Persona[]>();
  private libere = new Map<string, Copia[]>();
  private teli: THREE.Group[] = [];
  private teliLiberi: THREE.Group[] = [];
  private origine = 0;
  private tempo = 0;
  private id: CorsaId = 'matrimonio';
  /** dove stanno gli omini, per la loro ombra: x, z, altezza */
  piedi: [number, number, number][] = [];
  constructor(private piena: boolean, private ombre: boolean, private campioni: number, lontano: number) { this.segni = new Segni(lontano); this.gruppo.add(this.segni.gruppo, this.volanti.gruppo); }

  /** solo i file, per averli pronti dopo: niente viene messo in scena */
  async scarica(id: CorsaId, tema: { striscione: Record<string, string>; tinta: string }): Promise<void> { await this.prepara(id, Object.values(tema.striscione)[0], tema.tinta); }
  /** scarica quello che serve a un livello; `fatto` racconta a che punto è */
  async prepara(id: CorsaId, scritta: string, tinta: string, fatto?: (u: number) => void): Promise<void> {
    this.id = id;
    const roba = Object.keys(livello(id).roba) as TipoId[], cose = new Map<string, number>(), chi = new Set<PersonaId>();
    for (const t of roba) {
      for (const m of MODELLI[t] ?? []) cose.set(m, SCHIENALE[m] ?? SEGNO[t] ?? 0);
      for (const p of GENTE[t] ?? []) { chi.add(p); if (PORTA[p]) cose.set(PORTA[p]!, 0); }
      if (t === 'scala' || t === 'tubo' || t === 'tappeto') { chi.add('traslocatore'); chi.add('traslocatrice'); }
      if (TIPI[t].classe === 'lancio') { LANCIATORI.forEach((p) => chi.add(p)); PROIETTILI[id].forEach((p) => cose.set(p, 0)); }
    }
    for (const k of [...cose.keys(), ...chi]) this.usa.add(k);
    let n = 0;
    const tot = cose.size + chi.size, uno = (): void => { fatto?.(++n / tot); };
    await Promise.all([...[...cose].map(async ([k, s]) => { this.oggetti.set(k, await oggetto(k, this.piena, s)); uno(); }), ...[...chi].map(async (p) => { this.modelli.set(p, await persona(p, this.piena, this.campioni)); uno(); })]);
    for (const p of chi) { const v = this.ferme.get(p) ?? []; while (v.length < 5) v.push(new Persona(p, this.modelli.get(p)!)); this.ferme.set(p, v); }
    this.teliLiberi = roba.includes('striscione') ? [0, 1, 2].map(() => striscione(scritta, tinta, LARGA * 2 - 0.25, TIPI.striscione.alto)) : [];
    this.teli = [...this.teliLiberi];
  }
  /** chi è venuto a vedere il bacio: le persone vere incontrate per strada */
  private platea: { q: Persona; x: number; z: number; da: number; modo: 'batte' | 'saluta' | 'litiga' | 'evviva'; t: number }[] = [];
  /** arrivano di corsa da dietro e dai lati, si mettono in semicerchio e applaudono; due non sono d'accordo */
  festeggia(x: number, z: number): void {
    if (this.platea.length) return;
    this.scenaX = x; this.scenaZ = z;
    const posti = [[-1.5, -1.5], [1.62, -1.35], [-2.3, -1.1], [2.45, -1.75], [-3.15, -2], [3.25, -1.05]], tutti = [...this.ferme.keys()], no = tutti.filter((p) => LANCIATORI.includes(p)), va2 = tutti.filter((p) => !LANCIATORI.includes(p)), giro = Math.floor(Math.random() * va2.length), si = [...va2.slice(giro), ...va2.slice(0, giro)], chi = [...si, ...no];
    // al terzo e al quarto posto chi protesta, se nel livello c'è
    if (no.length && si.length > 2) { chi.splice(chi.indexOf(no[0]), 1); chi.splice(2, 0, no[0]); }
    posti.forEach(([dx, dz], i) => { const p = chi[i % chi.length]; if (!p) return; const q = this.chiama(p), l = Math.sign(dx); this.gruppo.add(q.gruppo); this.platea.push({ q, x: x + dx, z: z + dz, da: x + dx * 1.2 + l * (2.6 + (i >> 1) * 0.5), modo: LANCIATORI.includes(p) ? 'litiga' : (['batte', 'evviva', 'evviva', 'batte', 'saluta', 'batte'] as const)[i], t: -(i % 2) * 0.12 - (i >> 1) * 0.16 }); q.gruppo.position.set(x + dx * 1.2 + l * 9, 0, z + dz); });
  }
  private pubblico(dt: number, camera: THREE.Camera): void {
    for (const w of this.platea) {
      const { q } = w, g = q.gruppo, u = Math.min(1, Math.max(0, (w.t += dt) / 0.95)), k = 1 - (1 - u) ** 2, x = w.da + (w.x - w.da) * k, l = Math.sign(w.x - w.da);
      g.position.set(x, 0, w.z);
      const meta = u < 1 ? (l * Math.PI) / 2 : l * 0.55, gira = 1 - Math.exp(-dt * 8);
      if (w.t < 0) g.rotation.y = meta; else g.rotation.y += (meta - g.rotation.y) * gira;
      if (u < 1) q.passo((2 * (1 - u) * Math.abs(w.x - w.da)) / 0.95); else q.fai(w.modo === 'litiga' ? 'litiga' : 'saluta', 0.3);
      q.viso(w.modo === 'litiga' ? { rabbia: 0.9 } : { sorriso: 1 });
      q.guarda(this.scenaX, 1.4, this.scenaZ, true);
      q.aggiorna(dt, Math.min(12, Math.abs(g.position.z - camera.position.z)));
      this.segni.ombra(x, w.z, 0.35, 0.3, 0.6, true);
      if (w.modo === 'evviva' && u >= 1) {
        // braccia al cielo, coi piedi che non stanno fermi
        const h = Math.abs(Math.sin(w.t * 6.2 + w.x)), e = Math.min(1, (w.t - 0.95) * 3); g.position.y = h * 0.09 * e;
        g.updateMatrixWorld(true);
        const cx = Math.cos(g.rotation.y), sz = -Math.sin(g.rotation.y);
        for (const k of ['l', 'r'] as const) { const b = q.ossa.get(`upperarm_${k}`)!.getWorldPosition(v1), m = k === 'l' ? 1 : -1, ap = 0.16 + 0.07 * Math.sin(w.t * 9 + w.x); q.afferra(k, b.x + cx * m * ap, b.y + (0.46 + 0.05 * h) * (2 * e - 1), b.z + sz * m * ap + 0.12); }
      }
      if (w.modo === 'batte' && u >= 1) {
        // le mani si aprono e si richiudono davanti al petto
        g.updateMatrixWorld(true);
        const t = q.ossa.get('upperarm_l')!.getWorldPosition(v1), r = q.ossa.get('upperarm_r')!.getWorldPosition(v2), mx = (t.x + r.x) / 2, my = (t.y + r.y) / 2 - 0.2, mz = (t.z + r.z) / 2, a = g.rotation.y, ap = 0.02 + 0.17 * Math.abs(Math.sin(w.t * 13.5 + w.x * 3)) ** 0.8, fx = Math.sin(a) * 0.43, fz = Math.cos(a) * 0.43, sx = Math.cos(a) * ap, sz = -Math.sin(a) * ap, e = Math.min(1, (w.t - 0.95) * 3);
        if (e > 0) { q.afferra('l', mx + fx + sx, my + (1 - e) * -0.4, mz + fz + sz); q.afferra('r', mx + fx - sx, my + (1 - e) * -0.4, mz + fz - sz); }
      }
    }
  }
  private scenaX = 0;
  private scenaZ = 0;
  /** durante la prova nascosta: anche i segni a terra e la traiettoria dei lanci */
  private provino = false;
  /** una copia di tutto davanti all'obiettivo: così la scheda video prepara i programmi prima che si cominci */
  mostra(): THREE.Group {
    const g = new THREE.Group();
    let x = -6;
    for (const o of this.oggetti.values()) { const c = new Copia(o, this.ombre); c.gruppo.position.set((x += 0.9), 0, -12); g.add(c.gruppo); }
    x = -6;
    for (const v of this.ferme.values()) for (const [i, q] of v.entries()) { q.gruppo.position.set(i ? x : (x += 0.9), 0, -9 - i); q.aggiorna(0, 3); q.tutta(); g.add(q.gruppo); }
    for (const o of this.oggetti.values()) if (o.geo[1] !== o.geo[0]) { const c = new Copia(o, this.ombre); c.dettaglio(40); c.gruppo.position.set((x += 0.3), 0, -13); g.add(c.gruppo); }
    this.provino = true;
    if (this.teli[0]) g.add(this.teli[0]);
    return g;
  }

  nuova(oo: readonly Ostacolo[], vv: readonly { corsia: number; m: number }[]): void {
    this.oo = oo; this.vv = vv; this.provino = false;
    for (const i of [...this.vive.keys()]) this.toglie(i);
    for (const w of this.platea) { this.gruppo.remove(w.q.gruppo); this.ferme.get(w.q.id)!.push(w.q); }
    this.platea = [];
    for (const c of this.capi.values()) this.gruppo.remove(c.o);
    this.capi.clear();
    this.volanti.via();
    this.origine = 0;
  }
  // ---------------------------------------------------------------- comparse
  private copia(n: string): Copia { const c = this.libere.get(n)?.pop() ?? new Copia(this.oggetti.get(n)!, this.ombre); c.gruppo.rotation.set(0, 0, 0); c.gruppo.scale.setScalar(1); c.gruppo.position.set(0, 0, 0); c.gruppo.visible = true; return c; }
  private rende(n: string, c: Copia): void { let v = this.libere.get(n); if (!v) this.libere.set(n, (v = [])); v.push(c); }
  private chiama(p: PersonaId): Persona { const x = this.ferme.get(p)?.pop() ?? new Persona(p, this.modelli.get(p)!); x.riposa(); return x; }
  private nasce(i: number): Viva {
    const o = this.oo[i], t = TIPI[o.tipo], k = o.seme, w: Viva = { o, i, gruppo: [], copie: [], gente: [], mano: null, attrezzo: '', caduta: false, x: 0, z: 0, modello: '' };
    const scegli = <T>(v: readonly T[], n = 0): T => v[((k >>> n) & 0xffff) % v.length];
    if (o.tipo === 'striscione') { const g = this.teliLiberi.pop() ?? striscione('!', '#c43d5b', LARGA * 2 - 0.25, t.alto); w.gruppo.push(g); }
    else if (t.classe === 'persona') {
      const p = scegli(GENTE[o.tipo]!), q = this.chiama(p);
      w.gente.push(q);
      q.viso(UMORE[p] ?? {});
      w.attrezzo = PORTA[p] ?? '';
    } else if (t.classe === 'lancio') {
      w.gente.push(this.chiama(scegli(LANCIATORI)));
      w.attrezzo = scegli(PROIETTILI[this.id], 5);
    } else {
      w.modello = scegli(MODELLI[o.tipo]!);
      const c = this.copia(w.modello);
      w.copie.push(c);
      w.gruppo.push(c.gruppo);
      if (t.classe === 'sotto') { const a = k & 1; w.gente.push(this.chiama(a ? 'traslocatore' : 'traslocatrice'), this.chiama(a ? 'traslocatrice' : 'traslocatore')); }
      else if (t.classe === 'muro' || w.modello.startsWith('tavolo')) c.gruppo.rotation.y = 0;
    }
    if (w.attrezzo) { const c = this.copia(w.attrezzo); w.copie.push(c); w.mano = c.gruppo; w.gruppo.push(c.gruppo); if (w.attrezzo === 'scatola') c.gruppo.scale.setScalar(1); }
    for (const g of w.gruppo) this.gruppo.add(g);
    for (const p of w.gente) this.gruppo.add(p.gruppo);
    this.vive.set(i, w);
    return w;
  }
  private toglie(i: number): void {
    const w = this.vive.get(i)!;
    this.vive.delete(i);
    for (const g of w.gruppo) this.gruppo.remove(g);
    for (const p of w.gente) { this.gruppo.remove(p.gruppo); p.crollo = null; this.ferme.get(p.id)!.push(p); }
    if (w.o.tipo === 'striscione') this.teliLiberi.push(w.gruppo[0] as THREE.Group);
    if (w.modello) this.rende(w.modello, w.copie[0]);
    if (w.attrezzo && w.mano) this.rende(w.attrezzo, w.copie[w.copie.length - 1]);
  }

  // ---------------------------------------------------------------- ogni fotogramma
  aggiorna(p: Partita, origine: number, dt: number, camera: THREE.Camera): void {
    const c = p.corsa, s = p.s, zc = camera.position.z;
    this.tempo += dt;
    if (origine !== this.origine) { const d = origine - this.origine; this.volanti.trasla(d); for (const w of this.vive.values()) if (w.caduta) for (const q of w.gente) q.trasla(d); this.origine = origine; }
    for (const [i, w] of this.vive) if (w.o.m + TIPI[w.o.tipo].lunga < s - 9) this.toglie(i);
    this.segni.via();
    for (let i = c.daQui; i < this.oo.length && this.oo[i].m < s + 96; i++) if (!this.vive.has(i)) this.nasce(i);
    for (const w of this.vive.values()) this.anima(w, p, s, dt, zc);
    for (const [x, zz, y] of this.piedi) this.segni.scarabocchio(x, zz, y);
    this.pubblico(dt, camera);
    if (c.stato === 'corre') this.davanti(p, s, camera);
    if (this.provino) { this.segni.insegna.metti(0, 1, -8, 0.5, 1, 0, 1, camera); this.segni.croce(0, -8, 0.5); this.segni.ombra(1, -8, 1, 1); this.segni.traccia.punto(0, 0.5, -8, 0.1, true); }
    this.segni.fine();
    this.volanti.passo(dt, c.v * 0.25);
    this.vestiti(p, s, dt, camera);
  }
  /** il primo ostacolo nella corsia di chi corre: il suo segno sta anche in alto, dove la testa non lo copre */
  private davanti(p: Partita, s: number, camera: THREE.Camera): void {
    const c = p.corsa;
    for (let i = c.daQui; i < this.oo.length; i++) {
      const o = this.oo[i], t = TIPI[o.tipo], quando = (o.m - s) / Math.max(1, c.v), x = latoDi(o, s);
      if (quando > 1.9 || o.m - s > 45) return;
      if (quando < 0.16 || t.classe === 'lancio' || c.esito(i) !== 0 || Math.abs(x - xDi(c.corsia)) > (corsieDi(o) * LARGA) / 2 - 0.3) continue;
      const w = this.vive.get(i); if (!w || w.caduta) continue;
      const [col, riga, k] = ({ sopra: [0, 0, 1], sotto: [3, 0, 1], muro: [1, 0, 0.86], persona: [2, 1, 0.86] } as Record<string, [number, number, number]>)[t.classe], d = avantiDi(o, s) - s, nasce = Math.min(1, (1.9 - quando) * 4) * Math.min(1, (quando - 0.16) * 9), molla = Math.abs(Math.sin(this.tempo * 7)) * 0.13;
      this.segni.insegna.metti(corsieDi(o) > 1 ? xDi(c.corsia) : x, (t.classe === 'persona' ? 2.2 : t.classe === 'muro' ? Math.max(1.9, t.alto + 0.35) : t.classe === 'sotto' ? t.alto + 0.9 : t.alto + 0.5) + molla * (col === 3 ? -1 : 1) + d * 0.012, -(avantiDi(o, s) - this.origine), (0.62 + d * 0.017) * k, col, riga, nasce, camera);
      return;
    }
  }
  private anima(w: Viva, p: Partita, s: number, dt: number, zc: number): void {
    const { o } = w, t = TIPI[o.tipo], v = p.corsa.v, z = -(avantiDi(o, s) - this.origine), x = latoDi(o, s), dist = Math.abs(z - zc), quando = (o.m - s) / Math.max(1, v);
    for (const c of w.copie) c.dettaglio(dist);
    if (t.classe === 'lancio') { this.lancio(w, s, v, quando, dt, dist); return; }
    if (t.classe === 'persona') {
      const q = w.gente[0];
      if (!w.caduta) {
        const vx = (x - w.x) / Math.max(1e-3, dt), vz = (t.passo ?? 0) * v, primo = w.z === 0;
        q.gruppo.position.set(x, 0, z);
        if (!primo && dt > 0) { q.passo(Math.hypot(vx, vz)); const a = Math.atan2(vx, Math.max(0.2, vz)); q.gruppo.rotation.y += (a - q.gruppo.rotation.y) * Math.min(1, dt * 10); }
        w.x = x; w.z = z;
        // si voltano a guardare chi arriva; chi ha il telefono in mano se ne accorge tardi
        q.guarda(p.x, 1.45 + p.y, -(s - this.origine), quando > 0.02 && quando < (w.attrezzo === 'telefono' ? 0.62 : 2.1));
        if (quando < 0.75 && quando > 0) q.viso({ spavento: Math.min(1, (0.75 - quando) * 2.2) });
        this.segni.ombra(x, z, 0.35, 0.3, 0.6, true);
        if (quando > 0) this.segni.scoppio(x, z + 1.15, 0.92);
      }
      q.aggiorna(dt, dist);
      if (w.mano) this.inMano(w, q);
      return;
    }
    const g = w.gruppo[0], corre = corsieDi(o);
    if (t.classe === 'sotto') {
      const passo = Math.sin(this.tempo * 9 + o.seme) * 0.012;
      g.position.set(x, o.tipo === 'striscione' ? 0 : t.alto + (o.tipo === 'scala' ? 0.36 : o.tipo === 'tappeto' ? 0.24 : 0.13) + passo, z - 0.1);
      g.rotation.z = o.tipo === 'striscione' ? 0 : Math.sin(this.tempo * 4.5 + o.seme) * 0.008;
      const l = o.tipo === 'scala' ? 1.72 : o.tipo === 'tubo' ? 2.62 : 1.5;
      w.gente.forEach((q, i) => {
        const lato = i ? 1 : -1;
        q.gruppo.position.set(x + lato * l, 0, z - 0.52);
        q.gruppo.rotation.y = 0;
        q.passo((t.passo ?? 0) * v);
        q.aggiorna(dt, dist);
        this.regge(q, o.tipo, g, dist);
        this.segni.ombra(x + lato * l, z - 0.52, 0.35, 0.3, 0.6, true);
      });
      this.segni.ombra(x, z - 0.1, corre * LARGA - 0.8, 0.2, 0.3);
      for (let i = 0; i < corre; i++) this.segni.frecciaGiu(x + (i - (corre - 1) / 2) * LARGA, z + 1.7, 0.95);
      return;
    }
    g.position.set(x, 0, z);
    const m = p.corsa.esito(w.i), fresco = dt > 0 && quando < 0 && quando > -0.3 && m === 1 && t.modo === 'rimbalza';
    // molle: divano e materasso cedono sotto ai piedi
    g.scale.y += ((fresco ? 0.8 : 1) - g.scale.y) * Math.min(1, dt * (fresco ? 40 : 9));
    const largo = Math.min(LARGA - 0.2, 1.55), prof = Math.min(t.lunga, 5.2);
    this.segni.ombra(x, z - prof / 2, largo, prof, 0.66);
    if (t.classe === 'sopra') this.segni.freccia(x, z + 1.55, 0.95); else this.segni.croce(x, z + 1.2, 0.9);
  }
  /** le mani di chi porta stanno davvero sotto a quello che porta */
  private regge(q: Persona, tipo: TipoId, g: THREE.Object3D, dist: number): void {
    if (dist > 45 || q.crollo) return;
    const sotto = tipo === 'tappeto' ? 0.23 : tipo === 'tubo' ? 0.13 : 0.23, su = tipo === 'scala' ? 0.03 : -0.07, p = q.gruppo.position, x = p.x;
    q.gruppo.updateMatrixWorld(true);
    // una mano avanti e una indietro, coi palmi in su
    q.afferra('r', x - 0.2, g.position.y - sotto, g.position.z + su); q.afferra('l', x + 0.2, g.position.y - sotto, g.position.z + su);
  }
  /** quello che hanno in mano segue la mano, ma il vassoio resta dritto e il telefono guarda la faccia */
  private inMano(w: Viva, q: Persona): void {
    const g = w.mano!;
    if (w.caduta) return;
    q.gruppo.updateMatrixWorld(true);
    const D = q.ossa.get('hand_r')!.getWorldPosition(v1), S = q.ossa.get('hand_l')!.getWorldPosition(v2), giro = q.gruppo.rotation.y;
    if (w.attrezzo === 'vassoio') { const f = q.ossa.get('middle_01_r')?.getWorldPosition(v3) ?? D; g.position.set(f.x, Math.max(f.y, D.y) + 0.035, f.z); g.rotation.set(Math.sin(this.tempo * 6 + w.o.seme) * 0.03, giro, Math.cos(this.tempo * 5 + w.o.seme) * 0.03); }
    else if (w.attrezzo === 'scatola') { g.position.set((D.x + S.x) / 2, (D.y + S.y) / 2 - 0.16, (D.z + S.z) / 2 + 0.06); g.rotation.set(0, giro, 0); }
    else if (w.attrezzo === 'telefono') { const f = q.ossa.get('middle_01_r')?.getWorldPosition(v3) ?? D, h = q.ossa.get('head')!.getWorldPosition(v2); g.position.copy(f); g.lookAt(h.x, h.y, h.z); g.rotateY(0); g.translateY(-0.03); }
    else { const f = q.ossa.get('middle_01_l')?.getWorldPosition(v3) ?? S; g.position.set(f.x, f.y - 0.07, f.z); g.rotation.set(0.05, 0, Math.sin(this.tempo * 5) * 0.05); }
  }
  private lancio(w: Viva, s: number, v: number, quando: number, dt: number, dist: number): void {
    const { o } = w, q = w.gente[0], g = w.mano!, lato = o.lato ?? 1, L = livello(this.id).corsie, aperta = L.reduce((r, c) => (o.m >= c[0] ? c : r), L[0]), bordo = lato < 0 ? xDi(aperta[1]) - LARGA / 2 : xDi(aperta[2]) + LARGA / 2;
    const px = bordo + lato * 1.15, zb = -(o.m - this.origine), pz = zb - 1.6, x = xDi(o.corsia), y = o.tipo === 'lancio_alto' ? TIPI.lancio_alto.alto + 0.28 : 0.2;
    q.gruppo.position.set(px, 0, pz);
    q.gruppo.rotation.y = Math.atan2(x - px, 1.6);
    const tc = RILASCIO + VOLO - quando;
    q.fai('lancia', 0);
    q.tempo('lancia', Math.max(0.01, Math.min(2.95, tc)));
    q.viso({ rabbia: tc > 0.6 ? 1 : 0.3 });
    q.aggiorna(0.0001, dist);
    this.segni.ombra(px, pz, 0.35, 0.3, 0.6, true);
    if (tc >= RILASCIO && !w.lanciata && quando > 0) { w.lanciata = true; this.suona('lancio', px / 6); }
    if (tc < RILASCIO) {
      q.gruppo.updateMatrixWorld(true);
      const f = (q.ossa.get('middle_01_r') ?? q.ossa.get('hand_r'))!.getWorldPosition(v1);
      g.position.copy(f); g.position.y -= 0.05;
      g.rotation.set(0.2, q.gruppo.rotation.y, 0.1);
      w.x = f.x; w.z = f.z; (w as { y?: number }).y = f.y;
    } else if (!w.caduta) {
      // dal pugno al bersaglio: arriva proprio quando arriva chi corre
      const u = (tc - RILASCIO) / VOLO, y0 = (w as { y?: number }).y ?? 1.6, T = VOLO, vy = (y - y0 + 4.9 * T * T) / T;
      const tt = u * T;
      g.position.set(w.x + (x - w.x) * u, Math.max(o.tipo === 'lancio_basso' ? 0.12 : 0.1, y0 + vy * tt - 4.9 * tt * tt), w.z + (zb - w.z) * u);
      g.rotation.set(tt * 9, tt * 4, tt * 7 * lato);
      if (u > 1.04) { w.caduta = true; this.suona('tonfo', x / 6); w.gruppo = w.gruppo.filter((k) => k !== g); this.volanti.lancia(g, v1.set((x - w.x) / T, vy - 9.8 * tt, (zb - w.z) / T), v2.set(8, 3, 6 * lato), 0.12, 2.4); w.mano = null; const c = w.copie.pop()!, n = w.attrezzo; w.attrezzo = ''; void c; void n; }
    }
    void s; void dt; void v;
    if (quando < 3.1 && quando > -0.05) {
      const giu = o.tipo === 'lancio_alto', nasce = Math.min(1, (3.1 - quando) * 3);
      this.segni.bersaglio(x, zb, 1.35 + Math.max(0, quando - 0.5) * 0.12 + Math.sin(this.tempo * 14) * 0.05, nasce, giu);
      // la strada che farà, a puntini che corrono dalla mano al bersaglio
      const x0 = w.x, z0 = w.z, y0 = (w as { y?: number }).y ?? 1.6, vy = (y - y0 + 4.9 * VOLO * VOLO) / VOLO, fatto = Math.max(0, (tc - RILASCIO) / VOLO), passo = (this.tempo * 1.5) % 1;
      for (let i = 0; i < 13; i++) { const u = (i + passo) / 13; if (u < fatto + 0.03) continue; const tt = u * VOLO; this.segni.traccia.punto(x0 + (x - x0) * u, Math.max(0.1, y0 + vy * tt - 4.9 * tt * tt), z0 + (zb - z0) * u, 0.055 * nasce * Math.min(1, u * 8, (1 - u) * 8 + 0.3), giu); }
    }
  }

  // ---------------------------------------------------------------- quando ci si tocca
  /** qualcuno le ha prese: `come` decide da che parte e quanto */
  colpita(i: number, come: 'volante' | 'atterramento' | 'spinta' | 'laterale' | 'trampolino' | 'urto', verso: number, v: number): void {
    const w = this.vive.get(i);
    if (!w || w.caduta || TIPI[w.o.tipo].classe !== 'persona') return;
    w.caduta = true;
    const q = w.gente[0], mossa = v3.set(0, 0, (TIPI[w.o.tipo].passo ?? 0) * v), f = Math.min(1.35, v / 12);
    const [ux, uy, uz, alto] = { volante: [verso * 1.4, 4.3, -9.5 * f, 0.72], atterramento: [verso * 1.2, 0.6, -5.2 * f, 0.02], spinta: [verso * 6.4, 2.1, -2.4 * f, 0.78], laterale: [verso * 8.4, 3.4, -2.2 * f, 0.55], trampolino: [0, -2.4, -2.5 * f, 0.95], urto: [verso * 1.8, 1, -4.4 * f, 0.6] }[come] as [number, number, number, number];
    q.colpisci(mossa.clone(), new THREE.Vector3(ux, uy, uz), alto);
    if (w.mano) {
      if (w.attrezzo === 'vassoio' || w.attrezzo === 'calice') this.suona('vetro', w.x / 6);
      const g = w.mano, n = w.attrezzo, c = w.copie.pop()!;
      w.gruppo = w.gruppo.filter((k) => k !== g);
      w.mano = null; w.attrezzo = '';
      this.volanti.lancia(g, v1.set(ux * 0.5 + (Math.random() - 0.5) * 2, 3.4 + Math.random() * 1.6, uz * 0.75), v2.set(Math.random() * 9 - 4, Math.random() * 6 - 3, Math.random() * 9 - 4), n === 'scatola' ? 0.18 : 0.06, 3, 0, () => this.rende(n, c));
    }
  }
  /** dov'è, per metterci scintille e suoni */
  dove(i: number): THREE.Vector3 | null { const w = this.vive.get(i); if (!w) return null; const g = w.gente[0]?.gruppo ?? w.gruppo[0]; return g ? v1.copy(g.position) : null; }

  private vestiti(p: Partita, s: number, dt: number, camera: THREE.Camera): void {
    const c = p.corsa, manca = CAPI[CAPI.length - c.capi - 1];
    void dt;
    for (let i = 0; i < this.vv.length; i++) {
      const v = this.vv[i];
      if (v.m > s + 82) break;
      const vivo = v.m > s - 3 && !!manca && c.stato === 'corre' && !c.preso_(i);
      let m = this.capi.get(i);
      if (m && (!vivo || m.c !== manca)) { this.gruppo.remove(m.o); this.capi.delete(i); m = undefined; }
      if (!vivo || !this.figura) continue;
      if (!m) { m = { o: this.figura(manca), c: manca }; this.capi.set(i, m); this.gruppo.add(m.o); }
      const T = this.tempo * 2.4 + i, z = -(v.m - this.origine);
      m.o.position.set(xDi(v.corsia), 1.02 + Math.sin(T) * 0.09, z);
      m.o.quaternion.copy(camera.quaternion).multiply(q1.setFromAxisAngle(v2.set(0, 0, 1), Math.sin(T * 0.8) * 0.14));
      this.segni.ombra(xDi(v.corsia), z, 0.4, 0.3, 0.35, true);
    }
    void SU;
  }
}

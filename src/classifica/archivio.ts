/**
 * La classifica di tutti: chi finisce un volo lo firma col soprannome che vuole e lo affida a più archivi: il nostro server, se c'è (`server/`), e quelli
 * pubblici della rete Nostr (https://github.com/nostr-protocol/nips, messaggi di tipo 30078). Chi guarda la classifica li interroga tutti e mette insieme
 * le risposte. Gli archivi sono scritti in `indirizzo.ts`.
 * La chiave nasce sul dispositivo la prima volta e resta lì: non dice niente di chi gioca. Ogni partita mandata è una scheda a sé.
 */
import { schnorr, hashes } from '@noble/secp256k1';
import { sha256 } from '@noble/hashes/sha2.js';
import { bytesToHex, hexToBytes, utf8ToBytes } from '@noble/hashes/utils.js';
import type { CorsaId } from '../gioco/livelli';
import { MOTORE } from '../arbitro/motore';
import type { Esito } from '../arbitro/arbitro';
import { giudica, segna, torna, verdetto } from './giudice';
import { ARCHIVI, ESCLUSI, SERVER } from './indirizzo';
import { NOSTRO, casella, etichetta, leggiVoce, ordina, scheda, scriviVoce, type Voce } from './regole';

hashes.sha256 = sha256;

const TIPO = 30078;
/** Nelle prove si parla solo con un archivio finto, mai con quelli veri. */
export const PROVE = /^(localhost|127\.0\.0\.1)$/.test(location.hostname) && new URLSearchParams(location.search).has('prova');
/** Chi gioca dal proprio computer (GIOCA.bat, o il telefono in casa) parla solo con la classifica locale: quella vera non si sporca con le prove. */
const INCASA = /^(localhost|127\.|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(location.hostname);
const archivi = (): readonly string[] => (PROVE ? new URLSearchParams(location.search).getAll('archivio').filter((u) => /^(ws|http):\/\/127\.0\.0\.1:\d+(\/api)?$/.test(u)) : INCASA ? [`${location.origin}/api`] : SERVER ? [SERVER, ...ARCHIVI] : ARCHIVI);

interface Messaggio { id: string; pubkey: string; created_at: number; kind: number; tags: string[][]; content: string; sig: string }
/** questo dispositivo: la chiave e le schede firmate, casella per casella (per rimandarle dove mancano) */
interface Io { chiave: string; dal: number; firmate: Record<string, Messaggio>; /** caselle che nessun archivio ha ancora preso */ attesa: string[] }

// ------------------------------------------------------------------ memoria: in due posti, così se ne sparisce uno resta l'altro

const POSTO = 'feed-your-family.io';
const buono = (v: unknown): v is Io => !!v && typeof v === 'object' && /^[0-9a-f]{64}$/.test((v as Io).chiave) && typeof (v as Io).firmate === 'object';
function cassetto(): Promise<IDBDatabase> {
  return new Promise((ok, ko) => {
    const r = indexedDB.open('feed-your-family', 1);
    r.onupgradeneeded = () => r.result.createObjectStore('io');
    r.onsuccess = () => ok(r.result);
    r.onerror = () => ko(r.error);
    r.onblocked = () => ko(new Error('occupato'));
  });
}
async function daCassetto(): Promise<Io | null> {
  try {
    // certi telefoni ogni tanto non rispondono proprio: non ci si resta appesi
    const db = await Promise.race([cassetto(), new Promise<never>((_, ko) => setTimeout(() => ko(new Error('muto')), 2500))]);
    return await new Promise((ok) => { const q = db.transaction('io').objectStore('io').get('io'); q.onsuccess = () => ok(buono(q.result) ? q.result : null); q.onerror = () => ok(null); });
  } catch { return null; }
}
async function nelCassetto(v: Io): Promise<void> { try { (await cassetto()).transaction('io', 'readwrite').objectStore('io').put(v, 'io'); } catch { /* memoria non disponibile */ } }
let io: Io | null = null;
async function chiSono(): Promise<Io | null> {
  if (io) return io;
  try { const v = JSON.parse(localStorage.getItem(POSTO) ?? 'null') as unknown; if (buono(v)) io = v; } catch { /* memoria non disponibile */ }
  const altro = await daCassetto();
  if (altro && (!io || altro.dal < io.dal)) io = altro; // vale sempre la chiave nata per prima
  if (io) { io.attesa ??= []; ricorda(); }
  return io;
}
function ricorda(): void {
  if (!io) return;
  try { localStorage.setItem(POSTO, JSON.stringify(io)); } catch { /* memoria non disponibile */ }
  void nelCassetto(io);
}
async function questo(): Promise<Io> {
  const gia = await chiSono();
  if (gia) return gia;
  io = { chiave: bytesToHex(crypto.getRandomValues(new Uint8Array(32))), dal: Math.floor(Date.now() / 1000), firmate: {}, attesa: [] };
  ricorda();
  return io;
}
const pubblicaDi = (i: Io): string => bytesToHex(schnorr.getPublicKey(hexToBytes(i.chiave)));
/** la chiave pubblica di chi gioca qui: entra nel seme di ogni partita */
export const chi = async (): Promise<string> => pubblicaDi(await questo());

// ------------------------------------------------------------------ firme

const impronta = (m: Omit<Messaggio, 'id' | 'sig'>): Uint8Array => sha256(utf8ToBytes(JSON.stringify([0, m.pubkey, m.created_at, m.kind, m.tags, m.content])));
function firma(i: Io, kind: number, tags: string[][], content: string, dopo = 0): Messaggio {
  const m = { pubkey: pubblicaDi(i), created_at: Math.max(Math.floor(Date.now() / 1000), dopo + 1), kind, tags, content }, id = impronta(m);
  return { ...m, id: bytesToHex(id), sig: bytesToHex(schnorr.sign(id, hexToBytes(i.chiave))) };
}
const casellaDi = (m: Messaggio): string => String(m.tags.find((t) => t[0] === 'd')?.[1] ?? '');
const delGioco = (m: Messaggio): boolean => casellaDi(m).startsWith(NOSTRO);
const dellaCorsa = (m: Messaggio, c: CorsaId): boolean => casellaDi(m).startsWith(`${scheda(c)}/`);
/** la firma torna? (un archivio potrebbe raccontare bugie) */
export function autentico(m: Messaggio): boolean {
  try { const id = impronta(m); return bytesToHex(id) === m.id && schnorr.verify(hexToBytes(m.sig), id, hexToBytes(m.pubkey)); } catch { return false; }
}
const formaGiusta = (m: Messaggio, c: CorsaId): boolean =>
  !!m && m.kind === TIPO && /^[0-9a-f]{64}$/.test(m.pubkey) && /^[0-9a-f]{64}$/.test(m.id) && /^[0-9a-f]{128}$/.test(m.sig) && Number.isInteger(m.created_at) &&
  m.created_at < Date.now() / 1000 + 900 && typeof m.content === 'string' && Array.isArray(m.tags) && dellaCorsa(m, c) && !ESCLUSI.has(m.pubkey);

// ------------------------------------------------------------------ rete

/** Il nostro server parla HTTP e tiene gli stessi messaggi firmati: `GET /voli?corsa=…` o `?chi=…`, `POST /voli`. */
const nostro = (url: string): boolean => /^https?:/.test(url);
async function http(url: string, o: RequestInit, attesa: number): Promise<unknown> {
  const r = await fetch(url, { ...o, signal: AbortSignal.timeout(attesa), credentials: 'omit', referrerPolicy: 'no-referrer', cache: 'no-store' });
  if (!r.ok) throw new Error(String(r.status));
  return r.json();
}

/** Una domanda a un archivio: apre, chiede, raccoglie fino alla fine della lista e chiude. */
function chiedi(url: string, filtro: object, attesa = 6000): Promise<Messaggio[]> {
  return new Promise((ok, ko) => {
    const out: Messaggio[] = [];
    let ws: WebSocket;
    try { ws = new WebSocket(url); } catch (e) { ko(e as Error); return; }
    const fine = (bene: boolean): void => {
      clearTimeout(t);
      ws.onmessage = ws.onerror = ws.onclose = null;
      try { ws.close(); } catch { /* già chiuso */ }
      if (bene || out.length) ok(out); else ko(new Error(url));
    };
    const t = setTimeout(() => fine(false), attesa);
    ws.onopen = () => ws.send(JSON.stringify(['REQ', 'k', filtro]));
    ws.onerror = ws.onclose = () => fine(false);
    ws.onmessage = (e) => {
      try {
        const d = JSON.parse(String(e.data)) as unknown[];
        if (d[0] === 'EVENT' && out.length < 1200) out.push(d[2] as Messaggio);
        else if (d[0] === 'EOSE') fine(true);
        else if (d[0] === 'CLOSED') fine(false);
      } catch { /* risposta senza senso: si ignora */ }
    };
  });
}
/** Consegna più schede firmate con una connessione sola; risponde con quelle che l'archivio dice di avere. */
function consegna(url: string, mm: readonly Messaggio[], attesa = 7000): Promise<Set<string>> {
  if (nostro(url)) return http(`${url}/voli`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(mm) }, attesa).then((d) => new Set((d as { prese?: string[] }).prese ?? []), () => new Set<string>());
  return new Promise((ok) => {
    const prese = new Set<string>(), risposte = new Set<string>();
    let ws: WebSocket;
    try { ws = new WebSocket(url); } catch { ok(prese); return; }
    const fine = (): void => { clearTimeout(t); ws.onmessage = ws.onerror = ws.onclose = null; try { ws.close(); } catch { /* già chiuso */ } ok(prese); };
    const t = setTimeout(fine, attesa);
    ws.onopen = () => { for (const m of mm) ws.send(JSON.stringify(['EVENT', m])); };
    ws.onerror = ws.onclose = fine;
    ws.onmessage = (e) => {
      try {
        const d = JSON.parse(String(e.data)) as unknown[];
        if (d[0] !== 'OK') return;
        // "duplicate" e "ha già una più nuova" vanno bene lo stesso
        if (d[2] === true || /duplicate|newer/i.test(String(d[3]))) prese.add(String(d[1]));
        risposte.add(String(d[1]));
        if (mm.every((m) => risposte.has(m.id))) fine();
      } catch { /* risposta senza senso: si ignora */ }
    };
  });
}
/** Tutte le schede di una corsa: gli archivi ne danno poche centinaia per volta, si va indietro finché ne arrivano di nuove. */
async function tutte(url: string, filtro: { '#t'?: string[]; authors?: string[] }): Promise<Messaggio[]> {
  if (nostro(url)) return ((await http(`${url}/voli?${filtro.authors ? `chi=${filtro.authors[0]}` : `t=${filtro['#t']![0]}`}`, {}, 6000)) as { voli?: Messaggio[] }).voli ?? [];
  const per = new Map<string, Messaggio>();
  let fino: number | undefined;
  for (let giro = 0; giro < 6; giro++) {
    let mm: Messaggio[];
    try { mm = await chiedi(url, { kinds: [TIPO], ...filtro, limit: 500, ...(fino ? { until: fino } : {}) }); } catch (e) { if (giro) break; throw e; }
    const prima = per.size;
    for (const m of mm) if (typeof m?.id === 'string') per.set(m.id, m);
    if (mm.length < 100 || per.size === prima) break;
    fino = Math.min(...mm.map((m) => Number(m?.created_at) || Infinity));
    if (!Number.isFinite(fino)) break;
  }
  return [...per.values()];
}

export interface Classifica { voci: Voce[]; /** quanti archivi hanno risposto */ risposte: number; /** i voli fatti da questo dispositivo */ mie: ReadonlySet<string>; /** nessuno ha risposto: si vede solo quello che c'è qui */ soloQui: boolean }
const controllate = new Map<string, boolean>();
/** quante righe si controllano una per una, dalla prima in giù: sono quelle che si vedono */
const CIMA = 100, FRESCA = 45_000;
const viste = new Map<CorsaId, { c: Classifica; quando: number }>();
/** Interroga gli archivi tutti insieme; `strada` riceve la classifica ogni volta che ne arriva un pezzo. Per poco tempo si riusa quella appena letta. */
export async function scarica(corsa: CorsaId, strada?: (c: Classifica) => void, nuova = false): Promise<Classifica> {
  const gia = viste.get(corsa);
  if (gia && !nuova && Date.now() - gia.quando < FRESCA) return gia.c;
  const me = await chiSono(), mia = me ? pubblicaDi(me) : '', mess = new Map<string, Messaggio>(), manca = new Map<string, Messaggio[]>();
  let risposte = 0, dubbie: Voce[] = [], giro: Promise<void> | null = null, basta = Infinity;
  const mieFirmate = Object.values(me?.firmate ?? {}).filter((m) => dellaCorsa(m, corsa)), posto = (m: Messaggio): string => `${m.pubkey}/${casellaDi(m)}`;
  const fai = (): Classifica => {
    const lette: Voce[] = [], dette = new Map<string, Messaggio>();
    for (const m of mess.values()) { const v = leggiVoce(m.pubkey, m.created_at, m.content, corsa, m.id); if (v) { lette.push(v); dette.set(v.id, m); } }
    // firme e prove si controllano solo a chi si vede in cima: sul telefono ognuna costa
    const buone: Voce[] = [], partite = new Set<string>();
    dubbie = [];
    for (const v of ordina(lette)) {
      const giusta = verdetto(v), quale = `${v.chi}/${v.prova.g}`;
      if (giusta === false || partite.has(quale)) continue; // una partita, una riga
      if (buone.length + dubbie.length < CIMA) {
        const m = dette.get(v.id)!;
        if (!controllate.has(m.id)) controllate.set(m.id, autentico(m));
        if (!controllate.get(m.id)) continue;
        if (giusta === null) { dubbie.push(v); continue; } // compare appena l'arbitro dice di sì
      }
      partite.add(quale);
      buone.push(v);
    }
    return { voci: buone, risposte, soloQui: !risposte, mie: new Set(buone.filter((v) => v.chi === mia).map((v) => v.id)) };
  };
  /** una alla volta, dalla più alta in classifica: ognuna si rigioca dall'inizio */
  const vaglia = (): Promise<void> => (giro ??= (async () => { for (fai(); dubbie.length && Date.now() < basta;) { await giudica(dubbie[0], corsa); strada?.(fai()); } giro = null; })());
  await Promise.all(archivi().map(async (url) => {
    try {
      const mm = await tutte(url, { '#t': [etichetta(corsa)] });
      risposte++;
      for (const m of mm) { if (!formaGiusta(m, corsa)) continue; const c = mess.get(posto(m)); if (!c || m.created_at > c.created_at) mess.set(posto(m), m); }
      manca.set(url, mieFirmate.filter((x) => !mm.some((m) => m.id === x.id)));
      strada?.(fai());
      void vaglia();
    } catch { /* questo archivio oggi non risponde: ci sono gli altri */ }
  }));
  for (const m of mieFirmate) { const c = mess.get(posto(m)); if (!c || c.created_at < m.created_at) mess.set(posto(m), m); }
  // le schede di questo dispositivo si rimettono dove mancano: gli archivi pubblici ogni tanto fanno pulizia
  for (const [url, mm] of manca) if (mm.length) void consegna(url, mm.slice(0, 30));
  basta = Date.now() + 12_000;
  await giro;
  await vaglia();
  const c = fai();
  if (risposte) viste.set(corsa, { c, quando: Date.now() });
  return c;
}

/** quante schede proprie si tengono da parte, per rimetterle negli archivi che le hanno perse */
const MIE = 60;
export type Mandata = { presa: true; id: string } | { presa: false; motivo: 'rete' | 'prova' };
/** Firma la partita col nome scelto e la consegna a tutti gli archivi. Senza rete resta qui e parte da sola appena torna. */
export async function pubblica(corsa: CorsaId, gettone: string, nome: string, v: Esito, traccia: string): Promise<Mandata> {
  const i = await questo();
  if (!(await torna({ ...v, chi: pubblicaDi(i), corsa, gettone }, traccia))) return { presa: false, motivo: 'prova' };
  // si chiede al browser di non buttare via questi dati quando fa pulizia (Firefox farebbe comparire una domanda: lì si lascia stare)
  if (!/Firefox/.test(navigator.userAgent)) navigator.storage?.persist?.().catch(() => undefined);
  const d = casella(corsa, gettone), gia = i.firmate[d], testo = scriviVoce(nome, v, { m: MOTORE, g: gettone, p: traccia });
  // la stessa partita con lo stesso nome non si rifirma: si riprova a consegnarla
  const m = gia && gia.content === testo ? gia : firma(i, TIPO, [['d', d], ['t', etichetta(corsa)], ['alt', 'Punteggio di Feed your Family, un gioco da browser']], testo, gia?.created_at);
  segna(m.id, true);
  i.firmate[d] = m;
  i.firmate = Object.fromEntries(Object.entries(i.firmate).sort((a, b) => b[1].created_at - a[1].created_at).slice(0, MIE));
  if (!i.attesa.includes(d)) i.attesa.push(d);
  ricorda();
  viste.delete(corsa);
  return (await spedisci()).has(m.id) ? { presa: true, id: m.id } : { presa: false, motivo: 'rete' };
}
let spedizione: Promise<Set<string>> | null = null;
/** Manda tutto quello che aspetta; risponde con le schede prese da almeno un archivio. */
export async function spedisci(): Promise<Set<string>> {
  while (spedizione) await spedizione;
  const i = await chiSono(), mm = i ? i.attesa.map((d) => i.firmate[d]).filter(Boolean) : [];
  if (!i || !mm.length) return new Set();
  spedizione = Promise.all(archivi().map((u) => consegna(u, mm))).then((v) => new Set(v.flatMap((s) => [...s])));
  const prese = await spedizione;
  spedizione = null;
  i.attesa = i.attesa.filter((d) => i.firmate[d] && !prese.has(i.firmate[d].id));
  ricorda();
  return prese;
}
export const inAttesa = async (): Promise<number> => (await chiSono())?.attesa.length ?? 0;
/** Toglie da ogni archivio tutto quello che questo dispositivo ha mandato. Vero se almeno un archivio ha risposto. */
export async function cancella(): Promise<boolean> {
  const i = await chiSono();
  if (!i) return true;
  const me = pubblicaDi(i), tutto = new Map<string, Messaggio>(Object.entries(i.firmate));
  const dette = await Promise.all(archivi().map((u) => tutte(u, { authors: [me] }).catch(() => null)));
  for (const mm of dette) for (const m of mm ?? []) if (m.pubkey === me && delGioco(m) && (tutto.get(casellaDi(m))?.created_at ?? 0) < m.created_at) tutto.set(casellaDi(m), m);
  if (!tutto.size) return dette.some(Boolean);
  // ogni scheda viene sostituita da una vuota, che il gioco non legge; poi si chiede agli archivi di buttare via anche le vecchie
  const vuote = [...tutto].map(([d, m]) => (m.content ? firma(i, TIPO, [['d', d]], '', m.created_at) : m)), via = firma(i, 5, [...[...tutto.values()].filter((m) => m.content).map((m) => ['e', m.id]), ['k', String(TIPO)]], '');
  i.firmate = Object.fromEntries(vuote.map((m) => [casellaDi(m), m]));
  i.attesa = Object.keys(i.firmate);
  ricorda();
  viste.clear();
  const prese = await spedisci();
  await Promise.all(archivi().map((u) => consegna(u, [via], 4000)));
  return prese.size > 0;
}
if (typeof window !== 'undefined') window.addEventListener('online', () => void spedisci());

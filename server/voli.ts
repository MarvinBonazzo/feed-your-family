/**
 * Il server della classifica, senza sapere dove gira: su Cloudflare (`index.ts`) o sul PC di chi prova il gioco (`strumenti/servi.mjs`).
 *   GET  …/voli?t=<etichetta della corsa>[&io=<chiave>]  i primi, più i voli di chi chiede e quanti gli stanno sopra
 *   GET  …/voli?chi=<chiave>                             tutto quello che ha mandato un dispositivo (serve per cancellarlo)
 *   POST …/voli  [messaggi firmati]                      risponde con quelli presi
 * Non salva niente di chi gioca: solo soprannome, risultato, comandi del volo e una chiave a caso nata nel browser. Nessun indirizzo IP, nessun cookie.
 */
import { CORSE, type CorsaId } from '../src/gioco/livelli';
import { TIPO, VIA, autentico, benFatto, casellaDi, dellaCorsa, type Messaggio } from '../src/classifica/messaggio';
import { casella, etichetta, leggiVoce } from '../src/classifica/regole';

/** il pezzetto di D1 che serve qui */
export interface Domanda { bind(...v: unknown[]): Domanda; all<T>(): Promise<{ results: T[] }>; run(): Promise<unknown> }
export interface Base { prepare(sql: string): Domanda; batch(q: Domanda[]): Promise<unknown> }

export const PRIMI = 150, MIEI = 60, PER_VOLTA = 12, ALL_ORA = 40, ALL_ORA_TUTTI = 3000, PESO_MAX = 700_000;
const TABELLA = [
  `CREATE TABLE IF NOT EXISTS voli (chi TEXT NOT NULL, casella TEXT NOT NULL, corsa TEXT NOT NULL, id TEXT NOT NULL, punti INTEGER NOT NULL, vermi INTEGER NOT NULL, quando INTEGER NOT NULL, arrivato INTEGER NOT NULL, messaggio TEXT NOT NULL, vivo INTEGER NOT NULL, PRIMARY KEY (chi, casella))`,
  `CREATE INDEX IF NOT EXISTS voli_in_ordine ON voli (corsa, vivo, punti DESC, vermi DESC, quando)`,
  `CREATE INDEX IF NOT EXISTS voli_arrivati ON voli (arrivato)`,
];
const pronte = new WeakMap<object, Promise<unknown>>();
/** le tabelle si creano da sole la prima volta; quelle che ci sono non si toccano */
function pronta(db: Base): Promise<unknown> {
  let p = pronte.get(db);
  if (!p) { p = db.batch(TABELLA.map((s) => db.prepare(s))); p.catch(() => pronte.delete(db)); pronte.set(db, p); }
  return p;
}
const APERTO = { 'access-control-allow-origin': '*', 'access-control-allow-methods': 'GET, POST, OPTIONS', 'access-control-allow-headers': 'content-type', 'access-control-max-age': '86400' };
const dico = (v: unknown, stato = 200): Response => new Response(JSON.stringify(v), { status: stato, headers: { ...APERTO, 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' } });
const CHIAVE = /^[0-9a-f]{64}$/;
type Riga = { messaggio: string };
const apri = (rr: Riga[]): unknown[] => rr.map((r) => JSON.parse(r.messaggio) as unknown);

async function leggi(u: URL, db: Base): Promise<Response> {
  const t = u.searchParams.get('t'), chi = u.searchParams.get('chi'), io = u.searchParams.get('io');
  if (chi !== null) {
    if (!CHIAVE.test(chi)) return dico({ errore: 'chiave' }, 400);
    return dico({ voli: apri((await db.prepare('SELECT messaggio FROM voli WHERE chi = ? AND vivo = 1 LIMIT 2000').bind(chi).all<Riga>()).results) });
  }
  if (!t || !CORSE.some((c) => etichetta(c) === t) || (io !== null && !CHIAVE.test(io))) return dico({ errore: 'corsa' }, 400);
  const primi = (await db.prepare(`SELECT id, messaggio FROM voli WHERE corsa = ? AND vivo = 1 ORDER BY punti DESC, vermi DESC, quando LIMIT ${PRIMI}`).bind(t).all<Riga & { id: string }>()).results;
  if (!io) return dico({ voli: apri(primi), sopra: 0 });
  const miei = (await db.prepare(`SELECT id, messaggio, punti FROM voli WHERE chi = ? AND corsa = ? AND vivo = 1 ORDER BY punti DESC LIMIT ${MIEI}`).bind(io, t).all<Riga & { id: string; punti: number }>()).results;
  const sopra = miei.length ? (await db.prepare('SELECT count(*) AS n FROM (SELECT 1 FROM voli WHERE corsa = ? AND vivo = 1 AND punti > ? LIMIT 20000)').bind(t, miei[0].punti).all<{ n: number }>()).results[0].n : 0;
  const gia = new Set(primi.map((r) => r.id));
  return dico({ voli: apri([...primi, ...miei.filter((r) => !gia.has(r.id))]), sopra });
}

async function scrivi(q: Request, db: Base): Promise<Response> {
  const testo = await q.text();
  if (testo.length > PESO_MAX) return dico({ errore: 'troppo grande' }, 413);
  let mm: Messaggio[];
  try { const v = JSON.parse(testo) as unknown; if (!Array.isArray(v)) throw 0; mm = (v as Messaggio[]).filter(benFatto).slice(0, PER_VOLTA); } catch { return dico({ errore: 'illeggibile' }, 400); }
  const ora = Math.floor(Date.now() / 1000), prese: string[] = [], scritti = new Map<string, number>();
  if (mm.some((m) => m.content)) {
    const tutti = (await db.prepare('SELECT count(*) AS n FROM (SELECT 1 FROM voli WHERE arrivato > ? LIMIT 5000)').bind(ora - 3600).all<{ n: number }>()).results[0].n;
    if (tutti >= ALL_ORA_TUTTI) return dico({ errore: 'troppi voli, riprova più tardi', prese }, 429);
  }
  for (const m of mm) {
    if (m.kind === VIA) {
      // "togli questi": si svuotano i voli di chi ha firmato, di nessun altro
      const vv = m.tags.filter((t) => t[0] === 'e' && CHIAVE.test(t[1] ?? '')).map((t) => t[1]).slice(0, 90);
      if (!autentico(m)) continue;
      if (vv.length) await db.prepare(`UPDATE voli SET vivo = 0, messaggio = '', punti = 0, vermi = 0, quando = max(quando, ?) WHERE chi = ? AND id IN (${vv.map(() => '?').join(',')})`).bind(m.created_at, m.pubkey, ...vv).run();
      prese.push(m.id);
      continue;
    }
    const corsa = CORSE.find((c) => dellaCorsa(m, c));
    if (m.kind !== TIPO || !corsa) continue;
    const v = m.content ? leggiVoce(m.pubkey, m.created_at, m.content, corsa, m.id) : null, d = casellaDi(m);
    if (m.content ? !v || d !== casella(corsa as CorsaId, v.prova.g) : d.length > 80) continue; // vuoto = "questo volo non c'è più"
    if (!autentico(m)) continue;
    const [gia] = (await db.prepare('SELECT id, quando FROM voli WHERE chi = ? AND casella = ?').bind(m.pubkey, d).all<{ id: string; quando: number }>()).results;
    if (gia && (gia.id === m.id || gia.quando >= m.created_at)) { prese.push(m.id); continue; }
    if (v) {
      const n = scritti.get(m.pubkey) ?? (await db.prepare('SELECT count(*) AS n FROM (SELECT 1 FROM voli WHERE chi = ? AND arrivato > ? LIMIT 100)').bind(m.pubkey, ora - 3600).all<{ n: number }>()).results[0].n;
      if (n >= ALL_ORA) continue; // resta in attesa sul dispositivo e riparte più tardi
      scritti.set(m.pubkey, n + 1);
    }
    await db.prepare(`INSERT INTO voli (chi, casella, corsa, id, punti, vermi, quando, arrivato, messaggio, vivo) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT (chi, casella) DO UPDATE SET id = excluded.id, punti = excluded.punti, vermi = excluded.vermi, quando = excluded.quando, arrivato = excluded.arrivato, messaggio = excluded.messaggio, vivo = excluded.vivo WHERE excluded.quando > voli.quando`)
      .bind(m.pubkey, d, etichetta(corsa), m.id, v?.punti ?? 0, v?.vermi ?? 0, m.created_at, ora, v ? JSON.stringify({ id: m.id, pubkey: m.pubkey, created_at: m.created_at, kind: m.kind, tags: m.tags, content: m.content, sig: m.sig }) : '', v ? 1 : 0).run();
    prese.push(m.id);
  }
  return dico({ prese });
}

export async function rispondi(q: Request, db: Base): Promise<Response> {
  const u = new URL(q.url);
  if (q.method === 'OPTIONS') return new Response(null, { status: 204, headers: APERTO });
  if (!u.pathname.endsWith('/voli')) return dico({ gioco: 'Feed your Family' }, u.pathname === '/' ? 200 : 404);
  try {
    await pronta(db);
    return q.method === 'GET' ? await leggi(u, db) : q.method === 'POST' ? await scrivi(q, db) : dico({ errore: 'metodo' }, 405);
  } catch (e) { console.error(e); return dico({ errore: 'guasto' }, 500); }
}

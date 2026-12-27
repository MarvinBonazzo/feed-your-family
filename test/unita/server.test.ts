/** Il server della classifica: chi prende, chi rifiuta, cosa cancella. Gira con un database vero (SQLite in memoria), lo stesso di GIOCA.bat. */
import { beforeEach, describe, expect, test } from 'vitest';
import { bytesToHex } from '@noble/hashes/utils.js';
import { rispondi, ALL_ORA, PER_VOLTA, PRIMI, type Base } from '../../server/voli';
import { TIPO, VIA, firma, pubblicaDi, type Messaggio } from '../../src/classifica/messaggio';
import { casella, etichetta, scriviVoce } from '../../src/classifica/regole';
import { gettone } from '../../src/arbitro/seme';
import type { CorsaId } from '../../src/gioco/livelli';
// @ts-expect-error è uno strumento in JavaScript
import { baseLocale } from '../../strumenti/servi.mjs';

const chiave = (): string => bytesToHex(crypto.getRandomValues(new Uint8Array(32)));
const volo = (o: { io?: string; nome?: string; punti?: number; corsa?: CorsaId; g?: string; dopo?: number; vermi?: number; tempo?: number; metri?: number } = {}): Messaggio => {
  const corsa = o.corsa ?? 'terra', g = o.g ?? gettone(), v = { punti: o.punti ?? 5000, vermi: o.vermi ?? 0, combo: 3, metri: o.metri ?? 400, tempo: o.tempo ?? 40 };
  return firma(o.io ?? chiave(), TIPO, [['d', casella(corsa, g)], ['t', etichetta(corsa)]], scriviVoce(o.nome ?? 'Vanda', v, { m: 1, g, p: 'AAA' }), o.dopo);
};
let db: Base;
const manda = async (...mm: unknown[]): Promise<string[]> => ((await (await rispondi(new Request('http://x/api/voli', { method: 'POST', body: JSON.stringify(mm) }), db)).json()) as { prese: string[] }).prese ?? [];
const chiedi = async (q: string): Promise<{ voli: Messaggio[]; sopra: number }> => (await (await rispondi(new Request(`http://x/voli?${q}`), db)).json()) as never;
const classifica = (io = ''): ReturnType<typeof chiedi> => chiedi(`t=${etichetta('terra')}${io ? `&io=${io}` : ''}`);
beforeEach(async () => { db = (await baseLocale()) as Base; });

describe('server della classifica', () => {
  test('prende i voli firmati e li mette in ordine di punti', async () => {
    const mm = [volo({ punti: 900 }), volo({ punti: 30_000 }), volo({ punti: 12_000 })];
    expect(await manda(...mm)).toEqual(mm.map((m) => m.id));
    expect((await classifica()).voli.map((m) => m.id)).toEqual([mm[1].id, mm[2].id, mm[0].id]);
    expect((await chiedi(`t=${etichetta('mare')}`)).voli).toEqual([]);
  });
  test('rifiuta firme sbagliate, punteggi impossibili, nomi brutti e robaccia', async () => {
    const m = volo(), falso = { ...m, content: m.content.replace('5000', '9000') }, d = volo();
    const cattivi = [falso, volo({ punti: 2_900_000 }), volo({ tempo: 2 }), volo({ vermi: 9000 }), volo({ vermi: 5 }), volo({ nome: 'cazzone' }), volo({ nome: 'a@b.it' }), { ...d, tags: [['d', casella('mare', 'abcdefgh1')]] }, null, 7, {}, { ...m, pubkey: 'x' }];
    expect(await manda(...cattivi)).toEqual([]);
    expect((await classifica()).voli).toEqual([]);
    expect((await rispondi(new Request('http://x/voli', { method: 'POST', body: 'ciao' }), db)).status).toBe(400);
    expect((await rispondi(new Request("http://x/voli?t=1' OR 1=1"), db)).status).toBe(400);
  });
  test('la casella deve essere quella del volo: non si gonfia la classifica con copie', async () => {
    const io = chiave(), g = gettone(), a = volo({ io, g }), b = firma(io, TIPO, [['d', casella('terra', 'altracasella')]], a.content);
    expect(await manda(a, b)).toEqual([a.id]);
    // lo stesso volo col nome cambiato resta una riga sola
    const c = volo({ io, g, nome: 'Zia', dopo: a.created_at });
    expect(await manda(c)).toEqual([c.id]);
    expect((await classifica()).voli.map((m) => m.id)).toEqual([c.id]);
    // la versione vecchia non torna indietro
    await manda(a);
    expect((await classifica()).voli.map((m) => m.id)).toEqual([c.id]);
  });
  test('cancella tutto quello che un dispositivo ha mandato, e solo quello', async () => {
    const io = chiave(), g = gettone(), a = volo({ io, g }), altro = volo(), b = volo({ io, corsa: 'mare' });
    await manda(a, altro, b);
    const chi = pubblicaDi(io);
    expect((await chiedi(`chi=${chi}`)).voli).toHaveLength(2);
    // un estraneo non può
    await manda(firma(chiave(), VIA, [['e', a.id]], ''));
    expect((await classifica()).voli).toHaveLength(2);
    const vuota = firma(io, TIPO, [['d', casella('terra', g)]], '', a.created_at), via = firma(io, VIA, [['e', a.id], ['e', b.id]], '');
    expect(await manda(vuota, via)).toEqual([vuota.id, via.id]);
    expect((await classifica()).voli.map((m) => m.id)).toEqual([altro.id]);
    expect((await chiedi(`chi=${chi}`)).voli).toEqual([]);
    // chi ne ha tenuta una copia non può rimetterla
    await manda(a);
    expect((await classifica()).voli.map((m) => m.id)).toEqual([altro.id]);
  });
  test('un dispositivo non può mandare voli a raffica', async () => {
    const io = chiave(); let n = 0;
    for (let i = 0; i < 6; i++) n += (await manda(...Array.from({ length: PER_VOLTA }, (_, k) => volo({ io, punti: 1000 + i * 50 + k })))).length;
    expect(n).toBe(ALL_ORA);
    expect(await manda(volo())).toHaveLength(1);
  });
  test('chi è fuori dai primi sa a che posto è', async () => {
    const io = chiave(), mio = volo({ io, punti: 700 }), tanti = PRIMI + 30;
    for (let i = 0; i < tanti; i += PER_VOLTA) await manda(...Array.from({ length: Math.min(PER_VOLTA, tanti - i) }, (_, k) => volo({ punti: 2000 + i + k })));
    await manda(mio);
    const senza = await classifica(), con = await classifica(pubblicaDi(io));
    expect(senza.voli).toHaveLength(PRIMI);
    expect(con.voli.at(-1)!.id).toBe(mio.id);
    expect(con.sopra).toBe(tanti);
  });
  test('risponde a qualunque sito e non salva niente di chi chiede', async () => {
    const r = await rispondi(new Request('http://x/voli', { method: 'OPTIONS', headers: { 'cf-connecting-ip': '203.0.113.9' } }), db);
    expect(r.status).toBe(204);
    expect(r.headers.get('access-control-allow-origin')).toBe('*');
    await rispondi(new Request('http://x/voli', { method: 'POST', headers: { 'cf-connecting-ip': '203.0.113.9' }, body: JSON.stringify([volo()]) }), db);
    expect(JSON.stringify((await db.prepare('SELECT * FROM voli').all()).results)).not.toContain('203.0.113.9');
  });
});

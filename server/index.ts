/** Il server della classifica su Cloudflare Workers, con il database D1. Lo pubblica PUBBLICA.bat. */
import { rispondi, type Base } from './voli';

interface Ambiente { DB: Base; /** freno di Cloudflare: conta in memoria per un minuto, non scrive niente da nessuna parte */ FRENO?: { limit(o: { key: string }): Promise<{ success: boolean }> } }
export default {
  async fetch(q: Request, a: Ambiente): Promise<Response> {
    if (q.method === 'POST' && a.FRENO && !(await a.FRENO.limit({ key: q.headers.get('cf-connecting-ip') ?? '?' })).success) return new Response('{"errore":"piano"}', { status: 429, headers: { 'access-control-allow-origin': '*', 'content-type': 'application/json' } });
    return rispondi(q, a.DB);
  },
};

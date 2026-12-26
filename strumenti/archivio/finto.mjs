/**
 * Archivio finto per le prove: parla quel poco del protocollo Nostr (NIP-01, 09, 33) che serve alla classifica, in memoria.
 *   node strumenti/archivio/finto.mjs [porta]
 */
import { WebSocketServer } from 'ws';
import { schnorr, hashes } from '@noble/secp256k1';
import { sha256 } from '@noble/hashes/sha2.js';
import { bytesToHex, hexToBytes, utf8ToBytes } from '@noble/hashes/utils.js';
hashes.sha256 = sha256;
const posto = (m) => `${m.kind}/${m.pubkey}/${m.tags.find((t) => t[0] === 'd')?.[1] ?? ''}`;
const vero = (m) => { try { const id = sha256(utf8ToBytes(JSON.stringify([0, m.pubkey, m.created_at, m.kind, m.tags, m.content]))); return bytesToHex(id) === m.id && schnorr.verify(hexToBytes(m.sig), id, hexToBytes(m.pubkey)); } catch { return false; } };
export function apri(porta = 0) {
  const schede = new Map(), wss = new WebSocketServer({ port: porta, host: '127.0.0.1' });
  const passa = (m, f) => (!f.ids || f.ids.includes(m.id)) && (!f.kinds || f.kinds.includes(m.kind)) && (!f.authors || f.authors.includes(m.pubkey)) && (!f.until || m.created_at <= f.until) && (!f.since || m.created_at >= f.since) &&
    Object.entries(f).every(([k, v]) => k[0] !== '#' || m.tags.some((t) => t[0] === k.slice(1) && v.includes(t[1])));
  wss.on('connection', (ws) => ws.on('message', (b) => {
    let d; try { d = JSON.parse(String(b)); } catch { return; }
    const di = (...x) => ws.send(JSON.stringify(x));
    if (d[0] === 'EVENT') {
      const m = d[1];
      if (!vero(m)) return di('OK', m?.id ?? '', false, 'invalid: firma');
      if (m.kind === 5) { for (const t of m.tags) if (t[0] === 'e') for (const [k, s] of schede) if (s.id === t[1] && s.pubkey === m.pubkey) schede.delete(k); return di('OK', m.id, true, ''); }
      const c = schede.get(posto(m));
      if (c && c.created_at > m.created_at) return di('OK', m.id, false, 'replaced: have newer');
      schede.set(posto(m), m); di('OK', m.id, true, '');
    } else if (d[0] === 'REQ') {
      const f = d.slice(2); let n = 0;
      for (const m of [...schede.values()].sort((a, b) => b.created_at - a.created_at)) if (n < (f[0].limit ?? 500) && f.some((x) => passa(m, x))) { di('EVENT', d[1], m); n++; }
      di('EOSE', d[1]);
    }
  }));
  return new Promise((ok) => wss.on('listening', () => ok({ url: `ws://127.0.0.1:${wss.address().port}`, schede, chiudi: () => new Promise((r) => { for (const c of wss.clients) c.terminate(); wss.close(r); }) })));
}
if (process.argv[1]?.replaceAll('\\', '/').endsWith('archivio/finto.mjs')) { const a = await apri(Number(process.argv[2] ?? 7777)); console.log(`Archivio finto su ${a.url}`); }

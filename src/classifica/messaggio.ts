/**
 * Il messaggio firmato che porta un punteggio: lo scrive il gioco, lo controllano il gioco e il server. È un messaggio della rete Nostr
 * (https://github.com/nostr-protocol/nips, tipo 30078: una casella per volta, vale l'ultimo). Niente rete e niente schermo.
 */
import { schnorr, hashes } from '@noble/secp256k1';
import { sha256 } from '@noble/hashes/sha2.js';
import { bytesToHex, hexToBytes, utf8ToBytes } from '@noble/hashes/utils.js';
import type { CorsaId } from '../gioco/livelli';
import { ESCLUSI } from './indirizzo';
import { NOSTRO, scheda } from './regole';

hashes.sha256 = sha256;

export const TIPO = 30078, VIA = 5;
export interface Messaggio { id: string; pubkey: string; created_at: number; kind: number; tags: string[][]; content: string; sig: string }
export const pubblicaDi = (chiave: string): string => bytesToHex(schnorr.getPublicKey(hexToBytes(chiave)));
const impronta = (m: Omit<Messaggio, 'id' | 'sig'>): Uint8Array => sha256(utf8ToBytes(JSON.stringify([0, m.pubkey, m.created_at, m.kind, m.tags, m.content])));
export function firma(chiave: string, kind: number, tags: string[][], content: string, dopo = 0): Messaggio {
  const m = { pubkey: pubblicaDi(chiave), created_at: Math.max(Math.floor(Date.now() / 1000), dopo + 1), kind, tags, content }, id = impronta(m);
  return { ...m, id: bytesToHex(id), sig: bytesToHex(schnorr.sign(id, hexToBytes(chiave))) };
}
export const casellaDi = (m: Messaggio): string => String(m.tags.find((t) => t[0] === 'd')?.[1] ?? '');
export const delGioco = (m: Messaggio): boolean => casellaDi(m).startsWith(NOSTRO);
export const dellaCorsa = (m: Messaggio, c: CorsaId): boolean => casellaDi(m).startsWith(`${scheda(c)}/`);
/** la firma torna? (un archivio potrebbe raccontare bugie, e chiunque può scrivere al server) */
export function autentico(m: Messaggio): boolean {
  try { const id = impronta(m); return bytesToHex(id) === m.id && schnorr.verify(hexToBytes(m.sig), id, hexToBytes(m.pubkey)); } catch { return false; }
}
/** ha la forma di un messaggio? (la firma si controlla a parte: costa) */
export const benFatto = (m: Messaggio): boolean =>
  !!m && typeof m === 'object' && /^[0-9a-f]{64}$/.test(m.pubkey) && /^[0-9a-f]{64}$/.test(m.id) && /^[0-9a-f]{128}$/.test(m.sig) && Number.isInteger(m.created_at) &&
  m.created_at < Date.now() / 1000 + 900 && typeof m.content === 'string' && Array.isArray(m.tags) && m.tags.every((t) => Array.isArray(t) && t.every((x) => typeof x === 'string')) && !ESCLUSI.has(m.pubkey);
export const formaGiusta = (m: Messaggio, c: CorsaId): boolean => benFatto(m) && m.kind === TIPO && dellaCorsa(m, c);

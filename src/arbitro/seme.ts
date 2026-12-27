/** Da chi gioca e da un gettone a caso nasce il seme della partita: la strada di uno non può passare per quella di un altro. */
import { sha256 } from '@noble/hashes/sha2.js';
import { utf8ToBytes } from '@noble/hashes/utils.js';
import { LEZIONE } from '../gioco/genera';

export const gettoneBuono = (g: unknown): g is string => typeof g === 'string' && /^[a-z0-9]{8,16}$/.test(g);
/** i gettoni che cominciano per z sono quelli del primo volo: danno una strada che insegna */
export const LEZ = 'z';
export function gettone(lezione = false): string {
  const b = crypto.getRandomValues(new Uint8Array(12));
  let s = '';
  for (const x of b) s += (x % 36).toString(36);
  return (lezione ? LEZ : s[0] === LEZ ? 'a' : s[0]) + s.slice(1);
}
export function semeDi(chi: string, g: string): number {
  const b = sha256(utf8ToBytes(`feed-your-family ${chi} ${g}`)), n = ((b[0] << 24) | (b[1] << 16) | (b[2] << 8) | b[3]) >>> 1;
  return g[0] === LEZ ? (n % (LEZIONE - 1)) + 1 : LEZIONE + (n % 2_000_000_000);
}

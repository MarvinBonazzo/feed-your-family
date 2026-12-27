/** I comandi di una partita scritti in poco posto: per ognuno, quanti passi dopo il precedente e quale. */
export type Traccia = [passo: number, azione: number][];
/** al massimo un'ora e mezzo di corsa */
export const PASSI_MAX = 120 * 5400;

export function codifica(cc: readonly (readonly [number, number])[]): string {
  let s = '', prima = 0;
  for (const [k, a] of cc) {
    let n = (k - prima) * 8 + a;
    prima = k;
    while (n > 127) { s += String.fromCharCode((n & 127) | 128); n = Math.floor(n / 128); }
    s += String.fromCharCode(n);
  }
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
/** null se non è una traccia */
export function decodifica(testo: string): Traccia | null {
  if (!/^[A-Za-z0-9_-]*$/.test(testo)) return null;
  let s: string;
  try { s = atob(testo.replace(/-/g, '+').replace(/_/g, '/')); } catch { return null; }
  const out: Traccia = [];
  for (let i = 0, k = 0; i < s.length;) {
    let n = 0, m = 1;
    for (;;) {
      if (i >= s.length || m > 2 ** 28) return null;
      const b = s.charCodeAt(i++);
      n += (b & 127) * m;
      if (b < 128) break;
      m *= 128;
    }
    k += Math.floor(n / 8);
    if (k < 1 || k > PASSI_MAX) return null;
    if (n % 8 > 5) return null;
    out.push([k, n % 8]);
  }
  return out;
}

import type { Lingua } from '../vista/mondo/tipi';
import { it, type Testi } from './it';
import { en } from './en';
export type { Testi, Lingua };
export const TESTI: Record<Lingua, Testi> = { it, en };
let L: Lingua = 'it';
/** il testo nella lingua scelta */
export const t = (): Testi => TESTI[L];
export const lingua = (): Lingua => L;
export function parla(l: Lingua): void { L = l; document.documentElement.lang = l; }
export const linguaDelBrowser = (): Lingua => ((navigator.languages?.[0] ?? navigator.language ?? 'en').toLowerCase().startsWith('it') ? 'it' : 'en');
/** mette i valori al posto di {x} */
export const con = (s: string, v: Record<string, string | number>): string => s.replace(/\{(\w+)\}/g, (_, k: string) => String(v[k] ?? ''));
export const numero = (n: number): string => Math.round(n).toLocaleString(L === 'it' ? 'it-IT' : 'en-GB', { useGrouping: 'always' });

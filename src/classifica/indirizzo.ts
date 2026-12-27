/**
 * Dove sta la classifica di tutti. È l'unico posto da toccare.
 * SERVER = l'indirizzo del server su Cloudflare (cartella `server/`), lo scrive PUBBLICA.bat. Se è vuoto o non risponde ci sono gli archivi pubblici della rete
 * Nostr, che non chiedono server né registrazioni; se non risponde nessuno, la classifica resta sul dispositivo e i punteggi partono dopo.
 */
export const SERVER: string = '';
export const ARCHIVI: readonly string[] = ['wss://relay.primal.net', 'wss://nos.lol', 'wss://relay.nostr.net', 'wss://relay.snort.social', 'wss://nostr.mom'];
/** chiavi da non mostrare: chi imbroglia o scrive cose brutte */
export const ESCLUSI: ReadonlySet<string> = new Set<string>([]);

/** Nella corsa infinita la persona amata corre davvero, più avanti: qui si cerca la sua strada, un pezzo per volta, senza far aspettare il gioco. */
import { Corsa } from '../gioco/corsa';
import { cerca, type Comandi } from '../gioco/cerca';
import { genera } from '../gioco/genera';
import { livello } from '../gioco/livelli';
import type { Azione } from '../gioco/regole';

const io = self as unknown as { onmessage: (e: { data: { seme: number } | { ancora: true } }) => void; postMessage: (r: { comandi: Comandi; fino: number }) => void };
let c: Corsa | null = null;
const PEZZO = 420;
function avanti(): void {
  if (!c) return;
  const meta = Math.min(c.p.lungo - 1, c.s + PEZZO), v = cerca(c, meta, 400_000) ?? [];
  // si rifà la strada trovata, per ripartire da dove finisce
  let i = 0;
  while (c.s < meta && c.stato === 'corre') { const az: Azione[] = []; while (i < v.length && v[i][0] === c.k) az.push(v[i++][1]); c.passa(az); c.eventi.length = 0; }
  io.postMessage({ comandi: v, fino: c.s });
}
io.onmessage = ({ data }) => { if ('seme' in data) c = new Corsa(genera(livello('infinita'), data.seme)); avanti(); };

/** L'arbitro visto dal gioco: riceve una partita alla volta e risponde. Sta in un aiutante, così il gioco non si ferma e le sue regole non si toccano. */
import { controlla, type Partita } from './arbitro';

export interface Domanda { n: number; p: Partita; prova: string }
export interface Risposta { n: number; motivo: string }
const io = self as unknown as { onmessage: (e: { data: Domanda }) => void; postMessage: (r: Risposta) => void };
io.onmessage = ({ data: d }) => {
  let motivo: string;
  try { motivo = controlla(d.p, d.prova); } catch { motivo = 'illeggibile'; }
  io.postMessage({ n: d.n, motivo });
};

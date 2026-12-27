/** L'aiutante in sottofondo: gli si dà un indirizzo, restituisce i numeri. */
import { numeri } from './numeri';
const io = self as unknown as { onmessage: (e: MessageEvent<{ n: number; u: string }>) => void; postMessage(m: unknown, t?: Transferable[]): void };
io.onmessage = async ({ data: { n, u } }) => {
  try { const r = await numeri(u); io.postMessage({ n, r }, [r.P, r.N, r.A, r.uv, r.idx, r.tp, r.tn].map((x) => x.buffer)); } catch (e) { io.postMessage({ n, no: String(e) }); }
};

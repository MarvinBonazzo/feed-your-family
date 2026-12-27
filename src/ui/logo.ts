/** Il logo: due parole scritte grosse, un cuore al posto del puntino, e i due omini che si corrono incontro sulle lettere. */
import { Penna, type P } from '../vista/penna';

const N = '#17151a';
function omino(p: Penna, x: number, y: number, h: number, v: 1 | -1, lei: boolean): void {
  const k = h / 100, X = (n: number): number => x + n * k * v, Y = (n: number): number => y - n * k, w = h * 0.085, m = (...q: number[]): P[] => { const o: P[] = []; for (let i = 0; i < q.length; i += 2) o.push([X(q[i]), Y(q[i + 1])]); return o; };
  const tratti: [P[], number][] = [[m(0, 38, 5, 52, 9, 66), w], [m(0, 38, 17, 26, 12, 4, 20, 3), w], [m(0, 38, -12, 24, -30, 22, -33, 28), w], [m(9, 62, 24, 58, 38, 66), w], [m(9, 62, -5, 55, -13, 44), w]];
  for (const [q] of tratti) p.linea(q, { w: w * 2.3, c: '#ffffff', trema: 0 });
  p.pieno(p.giro(X(13), Y(82), 20 * k), '#ffffff');
  if (lei) p.pieno(m(1, 40, 8, 40, 22, 27, 8, 20, -12, 22), '#e2334a'); else p.linea(m(0, 38, 9, 64), { w: w * 2.6, c: '#3f63c4' });
  for (const [q, l] of tratti) p.linea(q, { w: l });
  p.pieno(p.giro(X(13), Y(82), 17 * k), '#ffffff'); p.tondo(X(13), Y(82), 16.5 * k, 16.5 * k, { w: w * 0.8 });
  p.pieno(p.giro(X(20), Y(84), 2.6 * k), N);
  if (lei) { p.pieno(m(20, 98, 6, 100, -4, 88, 2, 80, 8, 92), N, { morbido: true }); p.morbida(m(-1, 92, -14, 98, -26, 90, -36, 96), { w: w * 1.25 }); } else for (const [a, b] of [[4, 104], [12, 108], [20, 105]]) p.linea(m(12, 97, a, b), { w: w * 0.7 });
}
/** disegna il logo largo `W`; l'altezza è 0,56 volte tanto */
export function logo(c: HTMLCanvasElement, W: number, giri = 0): void {
  c.width = W; c.height = Math.round(W * 0.56);
  const t = c.getContext('2d')!, k = W / 1000; t.scale(k, k);
  const p = new Penna(t, 5 + giri, 10, N, 2.4);
  const parola = (s: string, x: number, y: number, dim: number, gira: number, col: string): void => {
    t.save(); t.translate(x, y); t.rotate(gira); t.font = `${dim}px Pennarello`; t.textAlign = 'left'; t.textBaseline = 'alphabetic'; t.lineJoin = 'round';
    t.strokeStyle = '#ffffff'; t.lineWidth = dim * 0.17; t.strokeText(s, 0, 0); t.strokeStyle = N; t.lineWidth = dim * 0.075; t.strokeText(s, dim * 0.012, dim * 0.014);
    t.fillStyle = col; t.fillText(s, 0, 0);
    // la passata di pennarello non arriva mai fino in fondo
    t.globalCompositeOperation = 'source-atop'; t.strokeStyle = 'rgb(23 21 26 / .10)'; t.lineWidth = dim * 0.03; for (let i = 0; i < 26; i++) { t.beginPath(); t.moveTo(i * dim * 0.16 - dim * 0.3, dim * 0.1); t.lineTo(i * dim * 0.16 + dim * 0.12, -dim * 0.95); t.stroke(); }
    t.restore();
  };
  parola('Wanna', 52, 300, 236, -0.045, '#ffffff');
  parola('Kiss', 330, 520, 262, -0.045, '#e2334a');
  // il puntino della i
  const cx = 616, cy = 285, r = 33, q: P[] = [[cx, cy + r], [cx - r, cy], [cx - r * 0.9, cy - r * 0.62], [cx - r * 0.38, cy - r * 0.8], [cx, cy - r * 0.35], [cx + r * 0.38, cy - r * 0.8], [cx + r * 0.9, cy - r * 0.62], [cx + r, cy]];
  p.pieno(q, '#ffffff', { morbido: true }); p.linea(q, { w: 26, c: '#ffffff', chiuso: true }); p.forma(q, '#e2334a', { morbido: true, piatto: true, w: 9 });
  omino(p, 160, 456, 172, 1, false); omino(p, 906, 306, 172, -1, true);
  for (const [x, y, l] of [[62, 372, 46], [40, 404, 58], [58, 436, 40]]) p.linea([[x, y], [x + l, y - 2]], { w: 7 });
}

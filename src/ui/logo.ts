/** Il titolo: tre parole scritte grosse a pennarello, una V che ci vola sopra col verme nel becco, tre piccoli a bocca aperta sull'ultima. */
import { Penna, type P } from '../vista/penna';

const N = '#17151a';
/** disegna il titolo largo `W`; l'altezza è 0,62 volte tanto */
export function logo(c: HTMLCanvasElement, W: number, giri = 0): void {
  c.width = W; c.height = Math.round(W * 0.62);
  const t = c.getContext('2d')!, k = W / 1000; t.scale(k, k);
  const p = new Penna(t, 11 + giri, 10, N, 2.4);
  const parola = (s: string, x: number, y: number, dim: number, gira: number, col: string): void => {
    t.save(); t.translate(x, y); t.rotate(gira); t.font = `${dim}px Pennarello`; t.textAlign = 'left'; t.textBaseline = 'alphabetic'; t.lineJoin = 'round';
    t.strokeStyle = '#ffffff'; t.lineWidth = dim * 0.19; t.strokeText(s, 0, 0); t.strokeStyle = N; t.lineWidth = dim * 0.08; t.strokeText(s, dim * 0.012, dim * 0.016);
    t.fillStyle = col; t.fillText(s, 0, 0);
    // la passata di pennarello non arriva mai fino in fondo
    t.globalCompositeOperation = 'source-atop'; t.strokeStyle = 'rgb(23 21 26 / .09)'; t.lineWidth = dim * 0.03; for (let i = 0; i < 30; i++) { t.beginPath(); t.moveTo(i * dim * 0.16 - dim * 0.3, dim * 0.1); t.lineTo(i * dim * 0.16 + dim * 0.12, -dim * 0.95); t.stroke(); }
    t.restore();
  };
  parola('Feed', 40, 268, 220, -0.05, '#ffffff');
  parola('your', 486, 236, 132, -0.03, '#ffd84d');
  parola('Family', 118, 512, 268, -0.05, '#e2334a');
  const V = (x: number, y: number, q: number, w: number, col: string): void => {
    const v: P[] = ([[-92, -8], [-62, -44], [-26, -30], [0, 14], [26, -30], [62, -44], [92, -8]] as P[]).map(([a, b]) => [x + a * q, y + b * q]);
    p.morbida(v, { w: w * 2.2, c: '#ffffff', trema: 0 }); p.morbida(v, { w, c: col });
  };
  V(842, 118, 1.2, 25, N);
  // il verme che pende
  const vv: P[] = [[842, 142], [826, 166], [856, 184], [832, 208], [850, 226]];
  p.morbida(vv, { w: 24, c: '#ffffff', trema: 0 }); p.morbida(vv, { w: 17, c: N, trema: 0 }); p.morbida(vv, { w: 10, c: '#ff8fa8', trema: 0 }); p.pieno(p.giro(852, 222, 2.6), N);
  // tre becchi che aspettano
  [[752, 578, '#e2334a'], [848, 562, '#3f63c4'], [936, 548, '#2f9a5f']].forEach(([x, y, col], i) => {
    const X = x as number, Y = y as number; V(X, Y, 0.4, 13, col as string);
    p.forma([[X - 12, Y - 20], [X + 12, Y - 20], [X, Y + 5 + i * 2]], '#ffc42e', { piatto: true, w: 5 });
  });
  for (const [x, y, l] of [[640, 84, 60], [664, 108, 42], [650, 62, 34]]) p.linea([[x, y], [x + l, y - 2]], { w: 7 });
}

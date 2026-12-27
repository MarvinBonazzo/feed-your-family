import { Foglio } from '../../../src/vista/mondo/foglio';
import { TEMI } from '../../../src/vista/temi';
await document.fonts.load('20px Pennarello');
/** di quanto ogni disegno esce dal suo riquadro, in parti del lato più lungo: [sinistra, sopra, destra, sotto] */
(window as any).fuori = (id: string, lingua: 'it' | 'en') => {
  const tema = TEMI[id as keyof typeof TEMI]!, out: string[] = [], L = 200, c = document.createElement('canvas'); c.width = c.height = L * 2; const t = c.getContext('2d', { willReadFrequently: true })!;
  tema.gag.forEach((g, i) => { t.clearRect(0, 0, L * 2, L * 2); const k = L * .94 / Math.max(g.w, g.h), w = g.w * k, h = g.h * k, x0 = L - w / 2, y0 = L - h / 2; t.save(); t.translate(x0, y0); g.disegna(new Foglio(t, 100 * g.w / g.h, h, g.h, i * 131 + 3, (s) => tema.parole[lingua][s] ?? '?' + s)); t.restore();
    const d = t.getImageData(0, 0, L * 2, L * 2).data; let a = 999, b = 999, e = 0, f = 0; for (let y = 0; y < L * 2; y++) for (let x = 0; x < L * 2; x++) if (d[(y * L * 2 + x) * 4 + 3] > 40) { a = Math.min(a, x); b = Math.min(b, y); e = Math.max(e, x); f = Math.max(f, y); }
    const v = [x0 - a, y0 - b, e - x0 - w, f - y0 - h].map((q) => Math.round(q / L * 1000) / 10); if (v.some((q) => q > 2.6)) out.push(`${g.id} ${g.w}x${g.h} [${v.map((q) => q > 2.6 ? q : '-').join(' ')}]`); });
  return out;
};
(window as any).pronto = true;

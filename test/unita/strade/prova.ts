/** Mille strade per ogni livello (SEMI=1000 in `npm run verifica`, meno a mano): si superano con sinistra e destra, si vedono in tempo, non si ripetono, lasciano sempre un varco. */
import { describe, expect, test } from 'vitest';
import { genera, LEZIONE } from '../../../src/gioco/genera';
import { cerca } from '../../../src/gioco/cerca';
import { livello, type CorsaId } from '../../../src/gioco/livelli';
import { CORSIE, TIPI, dopoDi, inRotta, primaDi, quante, vitaDi, xDi, type Ostacolo } from '../../../src/gioco/regole';
import { preavviso } from '../../../src/gioco/visibile';
import { QUOTA, occhio, type Occhio } from '../../../src/gioco/occhio';
import type { Percorso } from '../../../src/gioco/volo';
import { Tracciato, type Mossa } from '../../../src/gioco/tracciato';

const SEMI = +(process.env.SEMI ?? 24), PREAVVISO = 2;
/** corsie in cui, a quel metro, non c'è niente */
function libere(p: Percorso, oo: readonly Ostacolo[], s: number): number { const [a, b] = p.aperte(s); let n = 0; for (let c = a; c <= b; c++) if (!oo.some((o) => s >= primaDi(o) && s <= dopoDi(o) && inRotta(o, s, xDi(c)))) n++; return n; }
const secondi = (p: Percorso, a: number, b: number): number => { let t = 0; for (let s = a; s < b; s += 2) t += Math.min(2, b - s) / p.velocita(s); return t; };
function strada(p: Percorso, fino: number): void {
  const chi = `seme ${p.seme}`, via = cerca(p, 0, fino);
  expect(via, `${chi}: non si passa`).not.toBeNull();
  expect(via!.every(([, a]) => a === 'sx' || a === 'dx'), chi).toBe(true);
  const oo = p.ostacoli;
  for (let i = 0; i < oo.length; i++) {
    const o = oo[i], v = p.velocita(o.m);
    if (o.m > fino) break;
    // vero del tutto prima di poter toccare, anche dopo che i due si sono venuti incontro
    if (vitaDi(o, primaDi(o), v) < 1 || vitaDi(o, o.m - v * 0.9, v) < 1) expect.fail(`${chi}: ${o.tipo} a ${o.m.toFixed(0)} m colpisce prima di essere vero`);
    if (vitaDi(o, o.m - v * 3, v) > 0) expect.fail(`${chi}: ${o.tipo} non comincia da scarabocchio`);
    if (quante(o.corsie) >= CORSIE) expect.fail(`${chi}: ${o.tipo} chiude tutto`);
    const [a, b] = p.aperte(o.m), qui = oo.filter((q) => Math.abs(q.m - o.m) < 40 || (q.via && q.m < o.m && dopoDi(q) > o.m));
    for (let s = primaDi(o); s <= dopoDi(o); s += 1.5) if (!libere(p, qui, s)) expect.fail(`${chi}: nessuna corsia libera a ${s.toFixed(0)} m (${a}-${b}), ${qui.map((q) => q.tipo).join(' ')}`);
    if (i > 1 && o.tipo === oo[i - 1].tipo && o.tipo === oo[i - 2].tipo) expect.fail(`${chi}: tre ${o.tipo} di fila`);
  }
}
function vista(p: Percorso, tr: Tracciato, fino: number): void {
  // chi vola resta nella parte bassa dello schermo ma mai sotto ai pensieri o al dito, in qualunque salita o picchiata
  const E: Occhio = { x: 0, y: 0, z: 0, gx: 0, gy: 0, gz: 0, rollio: 0, campo: 60 };
  for (const [aspetto, giu] of [[1.78, 0.62], [0.46, 0.46]] as const) for (const corsa of [0, 1]) for (let s = 0; s < fino; s += 12) {
    occhio(tr, s, 0, aspetto, corsa, E); const y = Math.tan(Math.atan2(E.y - QUOTA, E.z) - Math.atan2(E.y - E.gy, Math.hypot(E.gx - E.x, E.z - E.gz))) / Math.tan((E.campo * Math.PI) / 360);
    if (y > giu || y < 0.1) expect.fail(`seme ${p.seme}: a ${s} m chi vola sta a ${y.toFixed(2)} (${tr.pezzoIn(s).mossa})`);
  }
  for (const [come, aspetto] of [['schermo largo', 1.78], ['telefono in piedi', 0.46]] as const) for (const o of p.ostacoli) {
    if (o.m > fino) break;
    const t = preavviso(tr, p, o, aspetto);
    if (t < PREAVVISO - 0.011) expect.fail(`seme ${p.seme}, ${come}: ${o.tipo} a ${o.m.toFixed(0)} m si vede solo ${t.toFixed(2)} s prima (${tr.pezzoIn(o.m).mossa})`);
  }
}
/** curve nei due versi, discese, salite, inclinazioni; e mai sei secondi uguali */
function forma(p: Percorso, tr: Tracciato, fino: number, viste: Set<Mossa>): void {
  let sx = 0, dx = 0, giu = 0, su = 0, storto = 0;
  const a = [0, 0, 0, 0, 0], b = [0, 0, 0, 0, 0];
  for (let s = 0; s < fino - 10; s += 10) {
    tr.angoli(s, a); tr.angoli(s + 10, b);
    if (b[0] - a[0] > 0.02) sx++; if (a[0] - b[0] > 0.02) dx++;
    if (a[1] < -0.12) giu++; if (a[1] > 0.12) su++;
    if (Math.abs(a[2] + a[4]) > 0.12) storto++;
  }
  expect(Math.min(sx, dx, giu, su, storto), `seme ${p.seme}: curve a sinistra ${sx}, a destra ${dx}, discese ${giu}, salite ${su}, inclinazioni ${storto}`).toBeGreaterThan(0);
  for (const q of tr.pezzi) {
    if (q.a > fino) break;
    viste.add(q.mossa);
    const t = secondi(p, q.da, q.a);
    // l'ultimo tratto porta al nido: lì si va dritti
    if (t > 6 && q.a < fino - p.velocita(fino) * 9) expect.fail(`seme ${p.seme}: ${q.mossa} dura ${t.toFixed(1)} s`);
  }
  for (let i = 1; i < tr.pezzi.length && tr.pezzi[i].a < fino * 0.9; i++) if (tr.pezzi[i].mossa === tr.pezzi[i - 1].mossa) expect.fail(`seme ${p.seme}: ${tr.pezzi[i].mossa} due volte di fila`);
}
export function prova(id: CorsaId): void {
  const l = livello(id), inf = id === 'infinita';
  describe(`strade: ${id}`, () => {
    test(`${SEMI} strade, tutte superabili, viste in tempo e mai uguali`, () => {
      const viste = new Set<Mossa>();
      for (let i = 0; i < SEMI; i++) {
        // un volo infinito ogni venticinque si guarda molto più lontano, dove è più difficile
        const fino = !inf ? l.lungo : i % 25 === 0 ? 14_000 : 3_000, p = genera(l, LEZIONE + 11 + i * 7919, inf ? fino + 600 : undefined), tr = new Tracciato(p);
        tr.finoA(fino);
        strada(p, fino); vista(p, tr, fino); forma(p, tr, fino, viste);
      }
      console.log(`${id}: ${SEMI} strade, tutte superabili, preavviso di almeno ${PREAVVISO} secondi; mosse del percorso: ${[...viste].join(', ')}`);
      expect(viste.size).toBeGreaterThanOrEqual(6);
    });
    if (!inf) test('dura il giusto, con il gran finale in fondo', () => {
      for (let i = 0; i < 12; i++) {
        const p = genera(l, LEZIONE + i * 31), t = secondi(p, 0, p.lungo), f = secondi(p, p.finale, p.lungo), g = p.calamita[p.calamita.length - 1];
        expect(t).toBeGreaterThanOrEqual(75); expect(t).toBeLessThanOrEqual(100);
        expect(f).toBeGreaterThanOrEqual(15); expect(f).toBeLessThanOrEqual(21);
        expect(g.finale).toBe(true);
        expect(p.calamita.length).toBeGreaterThanOrEqual(3);
        expect(new Set(p.ostacoli.map((o) => TIPI[o.tipo].fam)).size).toBe(5);
      }
    });
  });
}

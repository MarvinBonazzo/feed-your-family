/**
 * Costruisce il percorso attorno a una via sicura: a ogni fila si sa in quale corsia si passa, e la fila dopo arriva solo quando c'è stato il tempo di capirla e di
 * spostarsi. Si alternano tratti di natura e animali, respiri pieni di vermi, calamità; in fondo il gran finale. Che si passi davvero lo controllano le prove.
 */
import { Caso } from './caso';
import { AMBIENTI, ROBA, TAPPA, ambienteDi, aperteDi, durezzaDi, velocitaDi, type Ambiente, type Livello } from './livelli';
import { CORSIE, LARGA, TIPI, TUTTE, bit, lungaDi, quante, xDi, type Ostacolo, type TipoId, type Verme, type VermeTipo } from './regole';
import type { Percorso, Tratto } from './volo';

const misto = (a: number, b: number, u: number): number => a + (b - a) * u;
/** semi sotto a questo numero: il primo volo comincia con la lezione, una cosa per volta */
export const LEZIONE = 1000;
/** secondi del gran finale, e di calma prima del nido */
export const FINALE = 17, CALMA = 3.4;
const FAMIGLIE = ['oggetti', 'persone', 'animali', 'natura'] as const;
type Famiglia = (typeof FAMIGLIE)[number];

/** `fino`: per le prove basta un pezzo; quello che c'è prima è identico al percorso intero. */
export function genera(l: Livello, seme: number, fino = l.lungo): Percorso {
  const caso = new Caso(seme), velocita = velocitaDi(l), durezza = durezzaDi(l), aperte = aperteDi(l), inf = l.id === 'infinita', ambiente = (s: number) => ambienteDi(l.id, s);
  const ostacoli: Ostacolo[] = [], vermi: Verme[] = [], calamita: Tratto[] = [], nidi: number[] = [], sicura: [number, number][] = [[0, 2]];
  const finale = inf ? Infinity : l.lungo - l.v1 * (FINALE + CALMA);
  let m = 0, p = 2, u1 = '', u2 = '', cal = -1, ultimoRaro = 0, ultimaCura = 0;

  // ---------------------------------------------------------------- mattoni

  const ripetuto = (t: TipoId): boolean => t === u1 && t === u2;
  const metti = (tipo: TipoId, corsie: number, y: number, extra: Partial<Ostacolo> = {}): number => {
    const o: Ostacolo = { tipo, corsie, m: y, seme: caso.int(0, 0x7fffffff), ...extra };
    if (cal >= 0) o.cal = cal;
    ostacoli.push(o);
    u1 = u2; u2 = tipo;
    return y + lungaDi(o);
  };
  const maschera = (a: number, b: number): number => { let n = 0; for (let c = a; c <= b; c++) n |= bit(c); return n; };
  /** corsie da cui può passare la via sicura: aperte lì, e già aperte da quando bisogna mettersi in posizione */
  const passabili = (y: number): readonly [number, number] => { const [a, b] = aperte(y), [a0, b0] = aperte(Math.max(0, y - velocita(y) * 0.8)); return [Math.max(a, a0), Math.min(b, b0)]; };
  const verme = (y: number, x: number, tipo: VermeTipo = 'verme'): void => { vermi.push({ m: y, x, tipo }); };
  /** una scia che suggerisce la strada: da una corsia all'altra, morbida */
  const scia = (y0: number, c0: number, y1: number, c1: number, passo = 1.9): void => {
    const n = Math.floor((y1 - y0) / passo);
    for (let i = 0; i <= n; i++) { const u = n ? i / n : 1, w = Math.min(1, Math.max(0, (u - 0.2) / 0.55)); verme(y0 + u * (y1 - y0), misto(xDi(c0), xDi(c1), w * w * (3 - 2 * w))); }
  };
  const vado = (y: number, c: number): void => { sicura.push([y, c]); p = c; };
  /** chi si è già visto in questo ambiente: a due terzi della strada chi manca passa davanti, così ogni volo ha di tutto */
  const visti = new Set<Famiglia>();
  let visto: Ambiente | '' = '';
  const manca = (y: number): Famiglia | undefined => { const a = ambiente(y); if (a !== visto) { visto = a; visti.clear(); } return (inf ? y % TAPPA > TAPPA * 0.6 : y > finale * 0.5) ? FAMIGLIE.find((f) => !visti.has(f)) : undefined; };

  /** una fila: `q` resta libera, attorno si mette quello che ci sta. Restituisce dove finisce. */
  const fila = (y: number, q: number, d: number, piena: number, solo?: 'natura' | 'vivi'): number => {
    const [a, b] = aperte(y), r = ROBA[ambiente(y)], n = b - a + 1;
    let libere = maschera(a, b) & ~bit(q), fine = y, giri = 0;
    // si comincia sempre da dove si sta volando: se no non c'è niente da schivare
    let quanteNe = Math.max(1, Math.round(misto(0.8, n - 1, piena)));
    while (libere && quanteNe > 0 && giri++ < 6) {
      const fam: Famiglia = solo === 'natura' ? 'natura' : solo === 'vivi' ? 'animali' : manca(y) ?? caso.pesato<[Famiglia, number]>([['natura', 40], ['animali', 44], ['oggetti', giri > 1 ? 9 : 12], ['persone', giri > 1 ? 8 : 11]], (x) => x[1])[0];
      const scelte = r[fam].filter(([t]) => !ripetuto(t) && t !== u2);
      if (!scelte.length) continue;
      const tipo = caso.pesato(scelte, (x) => x[1])[0], t = TIPI[tipo];
      if (t.modo === 'gruppo') {
        if (giri > 1) continue;
        fine = Math.max(fine, metti(tipo, libere, y));
        visti.add(fam);
        break;
      }
      const cc = [0, 1, 2, 3, 4].filter((c) => libere & bit(c)), c0 = libere & bit(p) && giri === 1 ? p : caso.uno(cc);
      let mask = bit(c0), larga = 1;
      const vuole = t.modo === 'attraversa' ? (t.corsie ?? 1) : Math.min(t.corsie ?? 1, quanteNe);
      for (const e of caso.si(0.5) ? [1, -1, 2, -2] : [-1, 1, -2, 2]) if (larga < vuole && c0 + e >= 0 && c0 + e < CORSIE && libere & bit(c0 + e) && mask & (bit(c0 + e + 1) | (c0 + e > 0 ? bit(c0 + e - 1) : 0))) { mask |= bit(c0 + e); larga++; }
      if ((t.corsie ?? 1) > 1 && t.modo === 'attraversa' && larga < t.corsie!) continue;
      const extra: Partial<Ostacolo> = t.modo === 'attraversa' ? { verso: caso.si(0.5) ? 1 : -1, ritmo: misto(15, 10, d) * caso.fra(0.9, 1.2) } : {};
      fine = Math.max(fine, metti(tipo, mask, y + (giri > 1 ? caso.fra(0, 1.1) : 0), extra));
      visti.add(fam);
      libere &= ~mask;
      quanteNe -= larga;
    }
    return fine;
  };
  const passaA = (y: number, d: number, muovi = 0.72): number => {
    const [a, b] = passabili(y), cc = [0, 1, 2, 3, 4].filter((c) => c >= a && c <= b && Math.abs(c - p) <= (d > 0.35 ? 2 : 1));
    if (!cc.length) return Math.min(b, Math.max(a, p));
    return caso.pesato(cc, (c) => (c === p ? 1 - muovi : muovi / Math.abs(c - p) / 1.4));
  };
  const attesa = (d: number): number => misto(1.3, 0.66, d);
  /** qualche verme raro, in posti che fanno gola */
  const raro = (y: number, q: number): void => {
    const v = velocita(y), [a, b] = passabili(y);
    if (y - ultimaCura > v * 26) { ultimaCura = y; verme(y, xDi(q), 'curativo'); return; }
    if (y - ultimoRaro < v * 11) return;
    ultimoRaro = y;
    const c = q + (q > a && (q >= b || caso.si(0.5)) ? -1 : 1);
    verme(y, xDi(Math.min(b, Math.max(a, c))), caso.si(0.68) ? 'dorato' : 'gigante');
  };

  // ---------------------------------------------------------------- tratti

  const natura = (secondi: number, fondo: number): void => {
    const fino2 = Math.min(fondo, m + velocita(m) * secondi);
    while (m < fino2) {
      const d = durezza(m), v = velocita(m), q = passaA(m, d), piena = Math.min(1, misto(0.2, 0.95, d) + caso.fra(-0.2, 0.25)), da = p;
      const fine = fila(m, q, d, piena);
      vado(m, q);
      if (caso.si(0.8)) scia(m - 0.4, q, m + v * 0.16, q);
      const poi = fine + v * attesa(d) * caso.fra(0.94, 1.1);
      if (caso.si(0.55)) { const q2 = passaA(poi, d, 0.3); scia(fine + v * 0.2, q, poi - v * 0.3, Math.abs(q2 - q) > 1 ? q : q2); }
      if (da !== q && caso.si(0.4)) raro(fine + v * 0.25, q);
      m = poi;
    }
  };
  const respiro = (secondi: number): void => {
    const v = velocita(m), y0 = m + v * 0.25, y1 = m + v * secondi, [a, b] = passabili(y0), giu = Math.max(a, Math.min(b, p));
    const figura = caso.int(0, 5), L = y1 - y0;
    if (figura === 0) { const c = giu >= b ? giu - 1 : giu + 1; for (let i = 0; i < 3; i++) scia(y0 + (L * i) / 3, i % 2 ? c : giu, y0 + (L * (i + 0.86)) / 3, i % 2 ? giu : c); p = giu < c ? c : c; p = c; } // serpentina
    else if (figura === 1) { for (let y = y0; y < y1; y += 2.6) for (const c of [giu, giu >= b ? giu - 1 : giu + 1]) verme(y, xDi(c)); } // due file
    else if (figura === 2) { // una V, che è come farsi un ritratto
      const c = Math.max(a + 1, Math.min(b - 1, giu)); for (let r = 0; r < 2; r++) for (let i = 0; i < 6; i++) for (const e of i ? [-1, 1] : [0]) verme(y0 + r * L * 0.5 + (5 - i) * 1.7 + 1, xDi(c) + e * i * LARGA * 0.2); p = c;
    } else if (figura === 3) { // un cuore
      const c = Math.max(a + 1, Math.min(b - 1, giu)), pts = [[0, 0], [1.1, 1.6], [1.9, 3.4], [2.1, 5.2], [1.4, 6.6], [0.5, 5.9]];
      for (let r = 0; r < 2; r++) for (const [x, y] of pts) for (const e of x ? [-1, 1] : [0]) verme(y0 + r * L * 0.5 + y * 1.5 + 1, xDi(c) + e * x);
      p = c;
    } else if (figura === 4) { for (let i = 0; i < 3; i++) { const c = a + ((giu - a + i) % (b - a + 1)); for (let j = 0; j < 5; j++) verme(y0 + (L * i) / 3 + j * 1.6, xDi(c)); if (i === 2) p = c; } if (Math.abs(p - giu) > 1 && L < v * 2) p = giu; } // mucchietti
    else scia(y0, giu, y1, giu, 1.7);
    vado(y1, p);
    m = y1 + v * misto(0.62, 0.42, durezza(m));
  };
  /** una striscia lunga che blocca un lato, poi l'altro */
  const fissa = (tipo: TipoId, giri: number, d: number): void => {
    for (let i = 0; i < giri; i++) {
      const v = velocita(m), [a, b] = passabili(m), n = b - a + 1;
      if (ripetuto(tipo)) { const q = passaA(m, d, 0.5); const f = fila(m, q, d, misto(0.2, 0.7, d), 'natura'); vado(m, q); m = f + v * misto(0.95, 0.62, d); continue; }
      const q = p === a ? caso.int(a + 1, Math.min(b, a + 2)) : p === b ? caso.int(Math.max(a, b - 2), b - 1) : p + (caso.si(0.5) ? 1 : -1);
      // si lascia aperto da q verso il lato più lontano da dove si era
      const verso = q > p ? 1 : -1, apre = Math.max(1, Math.round(misto(n - 2, 1, d)));
      let libere = 0;
      for (let e = 0, c = q; e < apre && c >= a && c <= b; e++, c += verso) libere |= bit(c);
      const [aa, bb] = aperte(m), mask = maschera(aa, bb) & ~libere, lunga = v * misto(0.6, 0.95, d) * caso.fra(0.85, 1.15);
      const f = metti(tipo, mask, m, { lunga });
      vado(m, q);
      scia(m, q, f, q, 2.1);
      m = f + v * misto(0.85, 0.5, d);
    }
  };
  /** colpi a tempo: ognuno prende alcune corsie, sempre lo stesso ritmo */
  const tempo = (tipo: TipoId, colpi: number, d: number, altro?: TipoId): void => {
    const battuta = misto(1, 0.62, d);
    for (let i = 0; i < colpi; i++) {
      const v = velocita(m), [aa, bb] = aperte(m), q = passaA(m, d, 0.92), n = bb - aa + 1;
      let mask = bit(p) & ~bit(q);
      const altre = [0, 1, 2, 3, 4].filter((c) => c >= aa && c <= bb && c !== q && !(mask & bit(c)));
      while (altre.length && quante(mask) < Math.max(1, Math.round(misto(1, n - 1, misto(0.25, 1, d))))) mask |= bit(altre.splice(caso.int(0, altre.length - 1), 1)[0]);
      const t = ripetuto(tipo) ? altro : tipo;
      if (t && !ripetuto(t)) metti(t, mask, m); else fila(m, q, d, misto(0.2, 0.8, d), 'natura');
      vado(m, q);
      verme(m + 0.8, xDi(q));
      m += v * battuta + (t ? TIPI[t].lunga : 1.6) * 0.5;
    }
  };
  /** cose che tagliano la strada una dopo l'altra, avanti e indietro */
  const taglia = (tipo: TipoId, giri: number, d: number): void => {
    let verso: 1 | -1 = caso.si(0.5) ? 1 : -1;
    for (let i = 0; i < giri; i++) {
      const v = velocita(m), q = passaA(m, d, 0.85);
      if (ripetuto(tipo)) { const f = fila(m, q, d, misto(0.2, 0.7, d)); vado(m, q); m = f + v * misto(0.95, 0.6, d); continue; }
      const [aa, bb] = aperte(m), cc = [0, 1, 2, 3, 4].filter((c) => c >= aa && c <= bb && c !== q), c = p !== q ? p : caso.uno(cc);
      // passa dall'altra parte rispetto alla corsia buona, così non ci si ripassa sopra
      verso = c < q ? -1 : c > q ? 1 : verso;
      const f = metti(tipo, bit(c), m, { verso, ritmo: misto(12, 8.5, d) });
      vado(m, q);
      scia(m + 1, q, m + v * 0.3, q);
      m = f + v * misto(0.95, 0.62, d);
    }
  };
  /** un muro che accompagna il volo, si allarga e si ritira: spinge contro il bordo, e i vermi richiamano indietro */
  const muro = (tipo: TipoId, spinte: number, d: number): void => {
    const v = velocita(m), [a, b] = passabili(m), [aa, bb] = aperte(m), n = b - a + 1, destra = p > (a + b) / 2 || (p === (a + b) / 2 && caso.si(0.5));
    if (ripetuto(tipo)) { natura(2, m + v * 2); }
    // il muro sta dal lato opposto: restano due corsie, e a ogni spinta una sola
    const bordo = destra ? b : a, dentro = destra ? b - 1 : a + 1, mask = destra ? maschera(aa, Math.max(aa, b - 2)) : maschera(Math.min(bb, a + 2), bb), s = destra ? 1 : -1;
    const tappa = v * misto(1.25, 0.85, d), via: number[] = [0];
    for (let i = 0; i < spinte; i++) via.push(s, 0);
    const y = m, lunga = tappa * (via.length - 1) + 2;
    if (n < 3) return;
    metti(tipo, mask, y, { via, ritmo: tappa, lunga });
    vado(y - v * 0.1, dentro);
    for (let i = 0; i < spinte; i++) { const y1 = y + tappa * (i * 2 + 0.3), y2 = y + tappa * (i * 2 + 1.75); vado(y1, bordo); scia(y1 + 1, bordo, y2 - tappa * 0.35, bordo, 2.2); vado(y2 + tappa * 0.1, dentro); scia(y2 + tappa * 0.12, dentro, y2 + tappa * 0.45, dentro, 2); }
    m = y + lunga + v * misto(0.8, 0.5, d);
  };
  const LARGHI: readonly TipoId[] = ['onda', 'nube', 'valanga', 'solare'];
  const disastro = (tipo: TipoId, forza = 1, altro?: TipoId): void => {
    const d = Math.min(1, durezza(m) * forza), t = TIPI[tipo];
    if (LARGHI.includes(tipo)) muro(tipo, d > 0.45 ? 3 : 2, d);
    else if (t.modo === 'sposta') taglia(tipo, Math.round(misto(4, 6, d)), d);
    else if (t.modo === 'tempo') tempo(tipo, Math.round(misto(5, 8, d)), d, altro);
    else fissa(tipo, tipo === 'voragine' || tipo === 'buco' ? 2 : Math.round(misto(2, 4, d)), d);
  };
  const catastrofe = (tipo: TipoId, forza = 1, altro?: TipoId): void => {
    const da = m;
    cal = calamita.length;
    calamita.push({ tipo, da, a: da });
    disastro(tipo, forza, altro);
    calamita[cal].a = Math.max(da + 1, m - velocita(m) * 0.4);
    cal = -1;
  };

  // ---------------------------------------------------------------- il volo

  m = velocita(0) * 2.3;
  if (l.id === 'terra' && seme < LEZIONE) {
    // la prima volta: i vermi portano a destra, poi a sinistra, poi arriva una cosa da schivare
    const v = velocita(0) * 0.8;
    scia(v * 1.2, 2, v * 2.4, 2); scia(v * 2.9, 2, v * 4.6, 3); vado(v * 4.6, 3); scia(v * 5.4, 3, v * 7.4, 2); scia(v * 7.8, 2, v * 9.2, 1); vado(v * 9.2, 1);
    metti('albero', bit(1), v * 11.2); vado(v * 11.2, 2); scia(v * 11, 2, v * 12, 2);
    metti('orso', bit(2), v * 13.6); vado(v * 13.6, 3); scia(v * 13.4, 3, v * 14.2, 3);
    m = v * 15.4;
  } else scia(m * 0.45, 2, m - 3, 2);

  const fondo = Math.min(fino, inf ? l.lungo - 200 : finale), giro: TipoId[] = [];
  let quale = '';
  /** le calamità dell'ambiente a turno, senza ripetersi, sempre in ordine diverso */
  const prossima = (): TipoId => {
    const amb = ambiente(m);
    if (amb !== quale || !giro.length) { quale = amb; giro.length = 0; const v = ROBA[amb].calamita.slice(); while (v.length) giro.push(v.splice(caso.int(0, v.length - 1), 1)[0]); }
    return giro.shift()!;
  };
  let tappa = 1;
  while (m < fondo) {
    natura(caso.fra(10, 13), fondo);
    if (m >= fondo) break;
    if (inf && m > tappa * TAPPA - velocita(m) * 9) {
      // si cambia ambiente: un disastro grosso, poi un nido volante, poi si è altrove
      catastrofe(prossima(), 1.15);
      respiro(2.4);
      const y = Math.max(m, tappa * TAPPA + 6);
      scia(m, p, y, p); nidi.push(y); vado(y, p);
      m = y + velocita(y) * 1.5;
      tappa++;
      while (tappa * TAPPA < m) tappa++;
      continue;
    }
    // prima del disastro appena il tempo di prendere fiato; il respiro lungo viene dopo
    respiro(caso.fra(1.5, 2));
    if (m > fondo - velocita(m) * 7) continue;
    catastrofe(prossima());
    if (m < fondo) respiro(caso.fra(2.8, 3.4));
  }
  if (!inf && fino >= l.lungo) {
    m = Math.max(m, finale);
    const r = ROBA[ambiente(m)].calamita, fissi = r.filter((t) => TIPI[t].modo === 'fisso'), larghi = r.filter((t) => LARGHI.includes(t)), mossi = r.filter((t) => TIPI[t].modo === 'sposta' && !LARGHI.includes(t)), atempo = r.filter((t) => TIPI[t].modo === 'tempo');
    cal = calamita.length;
    calamita.push({ tipo: r[0], da: m, a: l.lungo - l.v1 * CALMA, finale: true });
    const stop = l.lungo - l.v1 * CALMA, f = 1.12;
    for (let i = 0; m < stop - l.v1 * 1.2 && i < 12; i++) {
      const d = Math.min(1, durezza(m) * f), resta = (stop - m) / l.v1;
      if (i % 3 === 0) tempo(caso.uno(atempo), Math.min(4, Math.floor(resta / 0.9)), d, atempo[1]);
      else if (i % 3 === 1) { if (larghi.length && resta > 5.5) muro(larghi[0], 2, d); else if (mossi.length) taglia(mossi[0], Math.min(3, Math.floor(resta)), d); else fissa(fissi[0], 1, d); } else if (resta > 2.4) fissa(caso.uno(fissi), 2, d);
    }
    cal = -1;
    // niente può restare a dare fastidio davanti al nido
    while (ostacoli.length && ostacoli[ostacoli.length - 1].m > stop) ostacoli.pop();
    vado(stop, p);
    const [a, b] = aperte(stop), c = Math.max(a, Math.min(b, 2));
    scia(stop + 4, p, l.lungo - 5, c, 1.5);
    vado(l.lungo - 5, c);
  }
  ostacoli.sort((x, y) => x.m - y.m);
  // mai la stessa cosa tre volte di fila: la terza se ne va (togliere un ostacolo è sempre sicuro)
  for (let i = 2; i < ostacoli.length; i++) if (ostacoli[i].tipo === ostacoli[i - 1].tipo && ostacoli[i].tipo === ostacoli[i - 2].tipo) ostacoli.splice(i--, 1);
  vermi.sort((x, y) => x.m - y.m);
  return { seme, ostacoli, vermi: pulisci(vermi, ostacoli), calamita, nidi, lungo: l.lungo, finale, velocita, aperte, ambiente, sicura };
}
/** un verme dentro a un ostacolo non si può prendere: si toglie. Vicino va bene: è lì che fa gola. */
function pulisci(vermi: Verme[], ostacoli: readonly Ostacolo[]): Verme[] {
  let j = 0;
  const lunghi = ostacoli.filter((o) => lungaDi(o) > 12);
  const dentro = (o: Ostacolo, w: Verme): boolean => {
    if (w.m < o.m - 1 || w.m > o.m + lungaDi(o) + 1) return false;
    const d = o.via ? o.via[Math.min(o.via.length - 1, Math.max(0, Math.round((w.m - o.m) / (o.ritmo ?? 14))))] * LARGA : 0;
    for (let c = 0; c < CORSIE; c++) if (o.corsie & bit(c) && Math.abs(xDi(c) + d - w.x) < 1.35) return true;
    return false;
  };
  let ultimo = -9;
  return vermi.filter((w) => {
    while (j < ostacoli.length && ostacoli[j].m < w.m - 14) j++;
    for (let i = j; i < ostacoli.length && ostacoli[i].m < w.m + 2; i++) if (dentro(ostacoli[i], w)) return false;
    for (const o of lunghi) if (o.m > w.m + 2) break; else if (dentro(o, w)) return false;
    if (w.tipo === 'verme' && w.m - ultimo < 0.4 && w.m - ultimo > 0) return false;
    if (w.tipo === 'verme') ultimo = w.m;
    return true;
  });
}
export { AMBIENTI, TUTTE };

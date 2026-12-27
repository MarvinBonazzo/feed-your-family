/**
 * Costruisce la strada, una fila per volta, attorno a una via sicura: a ogni fila si sa in quale corsia si passa e con quale mossa, e la fila dopo arriva solo
 * quando c'è stato il tempo di finire quella e di spostarsi. Tutto il resto si mette attorno. Che si passi davvero lo controllano le prove, cercando la via.
 */
import { Caso } from './caso';
import type { Percorso } from './corsa';
import { TIPI, corsieDi, type Classe, type Ostacolo, type TipoId } from './regole';
import type { Livello } from './livelli';

const misto = (a: number, b: number, u: number): number => a + (b - a) * u;
/** tempo per tornare liberi di muoversi dopo la mossa, oltre alla lunghezza dell'ostacolo */
const RIPRESA: Record<string, number> = { scavalca: 0.28, corri: 0.48, rimbalza: 0.92, sotto: 0.3, persona: 0.3, lancio: 0.36, muro: 0, libero: 0 };
export const velocitaDi = (l: Livello) => (s: number): number =>
  l.id === 'infinita' ? l.v0 + (l.v1 - l.v0) * (s / (s + 1900)) : l.v0 + (l.v1 - l.v0) * Math.min(1, Math.max(0, s / l.lungo));
export const durezzaDi = (l: Livello) => (s: number): number => (l.id === 'infinita' ? l.d0 + (l.d1 - l.d0) * (s / (s + 1500)) : misto(l.d0, l.d1, Math.min(1, s / l.lungo)));
export const aperteDi = (l: Livello) => (s: number): readonly [number, number] => {
  let r = l.corsie[0];
  for (const c of l.corsie) if (s >= c[0]) r = c;
  return [r[1], r[2]];
};

/** semi sotto a questo numero: il primo livello comincia con la lezione, una cosa per volta e senza sorprese attorno */
export const LEZIONE = 1000;
/** `fino`: per le prove basta un pezzo di strada; quello che c'è prima è identico alla corsa intera. */
export function genera(l: Livello, seme: number, fino = l.lungo): Percorso {
  const caso = new Caso(seme), velocita = velocitaDi(l), durezza = durezzaDi(l), aperte = aperteDi(l);
  const ostacoli: Ostacolo[] = [], vestiti: { corsia: number; m: number }[] = [];
  /** corsie da cui può passare la via sicura: aperte lì, e già aperte da quando bisogna mettersi in posizione */
  const passabili = (y: number): readonly [number, number] => { const [a, b] = aperte(y), [a0, b0] = aperte(y - velocita(y) * 0.75); return [Math.max(a, a0), Math.min(b, b0)]; };
  const roba = Object.entries(l.roba) as [TipoId, number][];
  const diClasse = (...c: Classe[]): [TipoId, number][] => roba.filter(([t]) => c.includes(TIPI[t].classe));
  const SOPRA = diClasse('sopra'), SOTTO = diClasse('sotto'), MURI = diClasse('muro'), GENTE = diClasse('persona'), LANCI = diClasse('lancio');
  const scegli = (v: [TipoId, number][]): TipoId => caso.pesato(v, (x) => x[1])[0];
  const metti = (tipo: TipoId, corsia: number, m: number, extra: Partial<Ostacolo> = {}): number => {
    ostacoli.push({ tipo, corsia, m, seme: caso.int(0, 0x7fffffff), ...extra });
    return m + TIPI[tipo].lunga;
  };
  let m = velocita(0) * (l.id === 'matrimonio' ? 3.6 : 3), p = 2, ultimoVestito = 0, daRespiro = 0, ultima = '';
  const fondo = Math.min(fino, l.lungo - velocita(l.lungo) * 3);

  /** una persona, che a volte arriva dalla corsia accanto */
  const persona = (c: number, y: number, d: number, a: number, b: number): number => {
    const tipo = scegli(GENTE), da = c + (caso.si(0.5) ? 1 : -1);
    return metti(tipo, c, y, caso.si(misto(0.1, 0.5, d)) && da >= a && da <= b ? { da, fine: velocita(y) * misto(0.95, 0.7, d) } : {});
  };
  const cosa = (classe: Classe, c: number, y: number, d: number, a: number, b: number): number =>
    classe === 'persona' ? persona(c, y, d, a, b) : classe === 'lancio' ? metti(scegli(LANCI), c, y, { lato: c < 2 ? -1 : c > 2 ? 1 : caso.si(0.5) ? 1 : -1 }) : metti(scegli(classe === 'muro' ? MURI : SOPRA), c, y);

  /** riempie le corsie libere di una fila; restituisce dove finisce la cosa più lunga */
  const attorno = (libere: Set<number>, y: number, d: number, a: number, b: number, denso: number): number => {
    let fine = y;
    for (let c = a; c <= b; c++) {
      if (!libere.has(c) || !caso.si(denso)) continue;
      const classe = caso.pesato<[Classe, number]>([['muro', misto(3, 5, d)], ['persona', 4], ['sopra', 3], ['lancio', LANCI.length ? misto(0.2, 1.2, d) : 0]], (x) => x[1])[0];
      fine = Math.max(fine, cosa(classe, c, y + caso.fra(0, 1.2), d, a, b));
    }
    return fine;
  };

  if (l.id === 'matrimonio' && seme < LEZIONE) {
    metti('pianoforte', 2, 36);
    metti('tavolo', 1, 68); metti('transenna', 2, 68); metti('tavolo', 3, 68);
    metti('tubo', 1, 100);
    metti('cameriere', 1, 134); metti('invitata', 2, 134); metti('distratto', 3, 134);
    m = 168;
  }
  while (m < fondo) {
    const v = velocita(m), d = durezza(m), [a, b] = aperte(m), tutte = new Set<number>();
    for (let c = a; c <= b; c++) tutte.add(c);
    const passo = misto(0.98, 0.58, d);
    // di quante corsie ci si può spostare in questo tempo, con un attimo per capirlo
    const lontano = Math.max(1, Math.min(2, Math.floor((passo - 0.24) / 0.2)));
    const [pa, pb] = passabili(m), scelte = [...tutte].filter((c) => c >= pa && c <= pb && Math.abs(c - p) <= lontano), q = caso.pesato(scelte, (c) => (c === p ? misto(1.6, 0.9, d) : 1.5));
    let fine = m, ripresa = 0, arrivo = q;
    const modulo = d > 0.12 && caso.si(0.16) ? caso.uno(['trampolino', 'autostrada', 'corridoio', 'doppio'] as const) : '';
    if (modulo === 'trampolino' && SOPRA.some(([t]) => TIPI[t].modo === 'rimbalza')) {
      // si rimbalza, e chi arriva dopo passa sotto ai piedi: oppure ci si salta sopra
      const f1 = metti(scegli(SOPRA.filter(([t]) => TIPI[t].modo === 'rimbalza')), q, m);
      tutte.delete(q);
      attorno(tutte, m, d, a, b, 0.5);
      fine = Math.max(f1, metti(scegli(GENTE), q, m + v * 0.55));
      ripresa = 0.5;
    } else if (modulo === 'autostrada' && SOPRA.some(([t]) => TIPI[t].modo === 'corri')) {
      const lunghe = SOPRA.filter(([t]) => TIPI[t].modo === 'corri');
      fine = metti(scegli(lunghe), q, m);
      tutte.delete(q);
      const r = q + (q > a && (q === b || caso.si(0.5)) ? -1 : 1);
      fine = Math.max(fine, metti(scegli(lunghe), r, m + 0.6));
      tutte.delete(r);
      attorno(tutte, m, d, a, b, misto(0.6, 0.95, d));
      ripresa = RIPRESA.corri;
    } else if (modulo === 'corridoio' && MURI.length) {
      // tre file strette fra due muri, con una sola cosa da fare per fila
      for (let i = 0; i < 3; i++) {
        const y = m + i * v * misto(1.15, 0.86, d), t = i === 1 && SOTTO.length ? scegli(SOTTO) : scegli(SOPRA.filter(([x]) => TIPI[x].modo === 'scavalca'));
        // le corsie possono aprirsi o chiudersi a metà del corridoio: contano quelle aperte alla fila, non all'inizio
        const [a1, b1] = aperte(y), [a2, b2] = passabili(y), via = Math.max(a2, Math.min(b2, arrivo)), n = corsieDi({ tipo: t } as Ostacolo), da = Math.max(a1, Math.min(b1 - n + 1, via));
        fine = metti(t, da, y);
        for (let c = a1; c <= b1; c++) if ((c < da || c >= da + n) && caso.si(0.85)) metti(scegli(MURI), c, y + 0.1);
        arrivo = via;
      }
      ripresa = 0.34;
    } else if (modulo === 'doppio' && SOTTO.length) {
      // giù e subito su, nella stessa corsia
      const t = scegli(SOTTO), n = corsieDi({ tipo: t } as Ostacolo), da = Math.max(a, Math.min(b - n + 1, q - caso.int(0, n - 1)));
      metti(t, da, m);
      for (let c = da; c < da + n; c++) tutte.delete(c);
      attorno(tutte, m, d, a, b, 0.6);
      fine = metti(scegli(SOPRA.filter(([x]) => TIPI[x].modo === 'scavalca')), q, m + v * misto(0.95, 0.7, d));
      ripresa = RIPRESA.scavalca;
    } else {
      // una fila normale: nella corsia buona non c'è niente, o c'è una mossa da fare
      let classe: Classe | 'libero' = caso.si(misto(0.42, 0.72, d)) ? caso.pesato<[Classe, number]>([['sopra', 4], ['sotto', SOTTO.length ? 3 : 0], ['persona', 3], ['lancio', LANCI.length ? misto(0.2, 1.4, d) : 0]], (x) => x[1])[0] : 'libero';
      if (classe === ultima && caso.si(0.6)) classe = 'libero'; // due mosse uguali di fila annoiano
      ultima = classe;
      tutte.delete(q);
      if (classe === 'sotto') {
        const t = scegli(SOTTO), n = Math.min(corsieDi({ tipo: t } as Ostacolo), b - a + 1), da = Math.max(a, Math.min(b - n + 1, q - caso.int(0, n - 1)));
        fine = metti(t, da, m);
        for (let c = da; c < da + n; c++) tutte.delete(c);
        ripresa = RIPRESA.sotto;
      } else if (classe !== 'libero') {
        fine = cosa(classe, q, m, d, a, b);
        const t = TIPI[ostacoli[ostacoli.length - 1].tipo];
        ripresa = RIPRESA[t.modo ?? t.classe];
      }
      fine = Math.max(fine, attorno(tutte, m, d, a, b, misto(0.62, 0.92, d)));
    }
    // ogni tanto un vestito, quasi sempre accanto a qualcosa di scomodo
    if (m - ultimoVestito > v * misto(9, 13, d) && caso.si(0.5)) {
      const c = caso.uno([q - 1, q + 1].filter((x) => x >= a && x <= b));
      vestiti.push({ corsia: c, m: m - v * 0.42 });
      ultimoVestito = m;
    }
    p = arrivo;
    daRespiro++;
    const respiro = daRespiro > 7 && caso.si(0.3);
    if (respiro) daRespiro = 0;
    m = fine + v * (Math.max(passo * caso.fra(0.92, 1.2), 0.5) + ripresa + (respiro ? misto(0.7, 0.45, d) : 0));
  }
  ostacoli.sort((x, y) => x.m - y.m);
  return { ostacoli, vestiti, lungo: l.lungo, velocita, aperte };
}

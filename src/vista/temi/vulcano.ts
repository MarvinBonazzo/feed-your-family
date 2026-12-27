import type { Tema } from '../mondo/tipi';
import { INK } from '../mondo/foglio';
import type { P, Penna } from '../penna';

/** un cono di montagna visto da un bambino: due lati storti e la cima mozza */
export const cono = (x: number, y: number, l: number, h: number, cima = 0.22): P[] => [[x - l, y], [x - l * 0.62, y - h * 0.38], [x - l * cima - l * 0.05, y - h], [x + l * cima, y - h * 0.98], [x + l * 0.55, y - h * 0.42], [x + l, y]];
export const nuvolona = (p: Penna, x: number, y: number, l: number, c = '#e6e3ea', o: { w?: number; c?: string } = {}): void => { const a = l / 2; p.forma([[x - a, y], [x - a * 0.85, y - a * 0.34], [x - a * 0.4, y - a * 0.38], [x - a * 0.1, y - a * 0.66], [x + a * 0.4, y - a * 0.42], [x + a * 0.88, y - a * 0.36], [x + a, y], [x + a * 0.4, y + a * 0.14], [x - a * 0.4, y + a * 0.12]], c, { morbido: true, w: o.w ?? 7, c: o.c, fuori: 14, riga: 20 }); };

export const vulcano: Tema = {
  id: 'vulcano', suolo: 'terra', sponde: 0.42, rughe: 1.5, carta: '#fbf6ee', corsia: '#2b2430', aria: '#fbe0c8', piana: '#e3d6d3', zone: ['#f7c79f', '#d8c4cc', '#f2dc9c'],
  terreno(p, n) {
    // roccia: scaglie nere a pennarello, e rivoli di lava colorati male
    const c = p.caso;
    for (let i = 0; i < 26; i++) {
      const x = c.fra(30, n - 60), y = c.fra(30, n - 60), r = c.fra(16, 46), k = 5 + c.int(0, 2), pp: P[] = Array.from({ length: k }, (_, j) => { const a = (j / k) * 6.283 + c.n() * 0.4; return [x + Math.cos(a) * r * c.fra(0.7, 1.15), y + Math.sin(a) * r * c.fra(0.55, 0.9)]; });
      p.forma(pp, c.si(0.6) ? '#d9d3da' : c.si(0.5) ? '#c9bfc6' : null, { w: 5, c: '#6b6070', fuori: 9, riga: 13 });
      p.linea([[x - r * 0.3, y - r * 0.2], [x + r * 0.1, y + r * 0.25]], { w: 3.4, c: '#8a7f8c' });
    }
    for (const [x0, y0] of [[210, -20], [760, 300]] as const) {
      const pp: P[] = Array.from({ length: 7 }, (_, i) => [x0 + Math.sin(i * 1.4 + x0) * 58, y0 + i * 124]);
      for (const dy of [-n, 0, n]) { const q = pp.map(([x, y]) => [x, y + dy] as P); p.morbida(q, { c: '#ffb52e', w: 40, trema: 4 }).morbida(q, { c: '#ff6a2a', w: 23, trema: 5 }); p.morbida(q.map(([x, y]) => [x - 23, y] as P), { c: '#5e4650', w: 5, trema: 3 }).morbida(q.map(([x, y]) => [x + 23, y] as P), { c: '#5e4650', w: 5, trema: 3 }); }
    }
    for (let i = 0; i < 40; i++) { const x = c.fra(10, n), y = c.fra(10, n); p.linea([[x, y], [x + c.fra(5, 16), y - c.fra(3, 12)]], { w: 3.4, c: '#8a7f8c' }); }
  },
  cielo(p, w, h) {
    const y = h * 0.655, c = p.caso;
    // cielo colorato a metà: il pennarello arancione è finito
    for (let i = 0; i < 9; i++) p.colora([[i * 470 - 40, 330 + c.fra(-40, 40)], [i * 470 + c.fra(260, 420), 300 + c.fra(-30, 50)], [i * 470 + c.fra(280, 440), 480], [i * 470, 520]], i % 3 ? '#ffd9a8' : '#ffc3a0', { w: 26, alfa: 0.75, fuori: 40, fitto: 0.95 });
    for (let i = 0; i < 13; i++) {
      const x = (i + 0.5) * (w / 13) + c.fra(-60, 60), l = c.fra(110, 260), a = c.fra(120, 330), k = cono(x, y + 24, l, a);
      p.forma(k, i % 2 ? '#cfc4cf' : '#ddd2d4', { w: 9, c: '#5a5060', fuori: 18, riga: 22 });
      p.pieno([[x - l * 0.27, y + 24 - a], [x + l * 0.22, y + 24 - a * 0.98], [x + l * 0.3, y + 24 - a * 0.78], [x + l * 0.1, y + 24 - a * 0.86], [x - l * 0.02, y + 24 - a * 0.66], [x - l * 0.16, y + 24 - a * 0.84], [x - l * 0.33, y + 24 - a * 0.74]], '#ff7a3a');
      p.linea([[x - l * 0.33, y + 24 - a * 0.74], [x - l * 0.16, y + 24 - a * 0.84], [x - l * 0.02, y + 24 - a * 0.66], [x + l * 0.1, y + 24 - a * 0.86], [x + l * 0.3, y + 24 - a * 0.78]], { w: 6, c: '#5a5060' });
      if (i % 3 === 0) { p.arco(x - l * 0.2, y - a * 0.28, 17, 11, 0.1, 3, { w: 7 }).arco(x + l * 0.16, y - a * 0.27, 17, 11, 0.1, 3, { w: 7 }).tondo(x, y - a * 0.12, 12, 15, { w: 6 }); }
      if (i % 3 !== 1) nuvolona(p, x + c.fra(-30, 60), y - a - 30, c.fra(110, 210), '#d6d0d8', { w: 7, c: '#6b6272' });
    }
    // un sole che ha caldo anche lui
    const sx = 1500, sy = 190; p.forma(p.giro(sx, sy, 82).slice(0, -1), '#ffd84d', { w: 9, fuori: 14, riga: 20 });
    for (let i = 0; i < 11; i++) { const a = (i / 11) * 6.283; p.linea([[sx + Math.cos(a) * 104, sy + Math.sin(a) * 104], [sx + Math.cos(a) * c.fra(132, 160), sy + Math.sin(a) * c.fra(132, 160)]], { w: 9, c: '#e8a51d' }); }
    p.linea([[sx - 52, sy - 20], [sx + 52, sy - 16]], { w: 8 }).pieno(p.giro(sx - 28, sy - 6, 21, 17), '#2b2833').pieno(p.giro(sx + 28, sy - 4, 21, 17), '#2b2833').morbida([[sx - 24, sy + 40], [sx, sy + 30], [sx + 26, sy + 42]], { w: 7 });
    p.forma([[sx + 74, sy - 50], [sx + 86, sy - 20], [sx + 74, sy - 8], [sx + 62, sy - 22]], '#7cc7ee', { morbido: true, piatto: true, w: 5 });
    p.linea([[0, y + 24], [w, y + 24]], { w: 8, c: '#5a5060', trema: 6 });
    for (let i = 0; i < 26; i++) { const x = c.fra(0, w), yy = c.fra(60, 420); p.linea([[x, yy], [x + 7, yy + 9], [x + 15, yy]], { w: 5, c: '#8a8092' }); }
  },
  parole: {
    it: { fumo: 'VIETATO|FUMARE', gelati: 'GELATI|(TIEPIDI)', nuovo: 'SONO NUOVO', detto: 'IO L’AVEVO|DETTO', casa: 'VENDESI|RISCALDATA', tutto: 'TUTTO SOTTO|CONTROLLO', mare: 'MARE?', bagni: 'TERME', ferie: 'IN FERIE' },
    en: { fumo: 'NO|SMOKING', gelati: 'ICE CREAM|(LUKEWARM)', nuovo: 'I’M NEW HERE', detto: 'I DID SAY', casa: 'FOR SALE|COSY & WARM', tutto: 'ALL UNDER|CONTROL', mare: 'BEACH?', bagni: 'SPA', ferie: 'ON HOLIDAY' },
  },
  gag: [
    { w: 34, h: 26, dove: 'gigante', moto: 'pulsa', disegna: (f) => { f.f([4, 98, 38, 30, 84, 28, 126, 98], '#d9cdd6').fm([36, 34, 46, 16, 64, 12, 82, 20, 88, 33, 74, 40, 62, 34, 50, 41], '#7f9bd6').fm([82, 20, 100, 24, 106, 40, 98, 44], '#7f9bd6').o(101, 47, 5, 5, '#ffffff', { piatto: true }); f.arco(52, 58, 7, 4, 0.05, 0.95).arco(76, 58, 7, 4, 0.05, 0.95).o(64, 74, 5, 7, '#8f3038', { piatto: true }).segno('Z', 104, 18, 15).segno('z', 116, 9, 11); } },
    { w: 30, h: 24, dove: 'gigante', disegna: (f) => { f.f([4, 98, 40, 34, 82, 34, 120, 98], '#e3c9c0').fm([42, 36, 48, 22, 70, 18, 82, 28, 80, 38], '#8fc7ee'); f.occhi(52, 58, 6, 20).l([58, 76, 98, 68], { w: 1.6 }).l([58, 78, 60, 73]).o(99, 67, 3.4, 3.4, '#e2334a', { piatto: true }).m([44, 74, 54, 77, 62, 73]); } },
    { w: 2.6, h: 3.4, dove: 'bordo', moto: 'dondola', disegna: (f) => { f.l([38, 98, 39, 48], { w: 1.8 }).r(6, 6, 64, 44, '#ffffff').o(38, 26, 17, 17, null, { c: '#d8372f', w: 1.6 }).l([26, 14, 50, 38], { c: '#d8372f', w: 1.6 }).r(28, 24, 18, 4, '#ffffff', { piatto: true }).m([46, 23, 50, 18, 47, 14], { w: 0.7 }).t('fumo', 38, 62, 9, INK, 60); } },
    { w: 2, h: 4, dove: 'bordo', moto: 'dondola', disegna: (f) => { f.l([25, 98, 25, 56], { w: 1.5, c: '#9c6b3f' }).fm([9, 14, 25, 9, 41, 14, 42, 52, 25, 57, 8, 52], '#ffe9ee').occhi(18, 28, 4.4, 13).bocca(25, 42, 6, -1).m([10, 18, 5, 26], { c: '#c98a5a' }).m([42, 50, 47, 56], { c: '#c98a5a' }); } },
    { w: 5, h: 3.4, dove: 'bordo', moto: 'fermo', disegna: (f) => { f.l([100, 96, 96, 14], { w: 1.4 }).fm([58, 34, 76, 14, 98, 8, 122, 16, 138, 36, 118, 29, 98, 32, 78, 28], '#ff8f6b').m([98, 8, 97, 32]).fm([12, 84, 34, 74, 66, 74, 84, 66, 98, 66, 96, 76, 80, 80, 60, 88, 30, 90], '#8fce7a').m([14, 84, 2, 92, 10, 96]).x(92, 69, 1.8).l([36, 90, 32, 98]).l([64, 88, 70, 98]).r(44, 76, 18, 9, '#e2334a').t('mare', 48, 58, 12); } },
    { w: 3.6, h: 3.6, dove: 'bordo', disegna: (f) => { f.r(16, 48, 64, 42, '#a8dcea').l([16, 48, 4, 26, 92, 26, 80, 48]).f([4, 26, 92, 26, 84, 36, 12, 36], '#ff9ac1').o(28, 92, 6, 6, '#ffffff').o(68, 92, 6, 6, '#ffffff').fm([42, 20, 38, 8, 50, 2, 60, 9, 57, 20], '#ffe9a8').m([44, 20, 42, 30, 45, 34], { c: '#e8b53c', w: 1.6 }).m([55, 20, 57, 28], { c: '#e8b53c', w: 1.6 }).t('gelati', 48, 64, 11, INK, 58); } },
    { w: 3, h: 3.4, dove: 'bordo', moto: 'salta', disegna: (f) => { f.tizio(30, 97, 62, { c: '#ffb24a', braccia: 'largo', su: -1 }).fm([54, 62, 64, 62, 65, 92, 53, 92], '#e2334a').l([59, 62, 59, 56, 68, 58]).m([68, 58, 76, 62, 84, 58], { c: '#8fc7ee', w: 1.5 }).f([12, 4, 80, 6, 78, 24, 44, 23, 36, 32, 34, 23, 12, 22], '#ffffff', { piatto: true }).t('nuovo', 46, 18, 9.5, INK, 60); } },
    { w: 4.6, h: 4.4, dove: 'bordo', moto: 'passeggia', disegna: (f) => { f.fm([16, 92, 20, 60, 34, 46, 52, 44, 58, 20, 74, 12, 88, 18, 86, 32, 70, 36, 68, 62, 58, 80, 56, 94, 48, 94, 44, 82, 32, 84, 28, 94], '#a7d08c').m([20, 62, 6, 74, 2, 88]).x(74, 21, 2).bocca(82, 28, 5, -1).l([66, 52, 76, 58]).r(74, 58, 20, 16, '#b07a45').l([80, 58, 81, 53, 87, 53, 88, 58]).t('detto', 28, 12, 10); } },
    { w: 5, h: 4, dove: 'dietro', disegna: (f) => { f.r(20, 46, 62, 46, '#ffe2b0').f([12, 48, 50, 18, 92, 48], '#d8604a').r(44, 66, 15, 26, '#8a5a3a').r(26, 58, 12, 12, '#a8dcea').r(66, 58, 12, 12, '#a8dcea').f([70, 30, 70, 14, 78, 14, 78, 36], '#d8604a').m([74, 12, 70, 4, 78, 0]).l([104, 96, 104, 50], { w: 1.4 }).r(88, 36, 34, 24, '#ffffff').t('casa', 105, 46, 7.4, INK, 30).l([18, 96, 90, 92], { c: '#ff7a3a', w: 2.4 }); } },
    { w: 6, h: 3.4, dove: 'aria', moto: 'dondola', disegna: (f) => { f.nuvola(80, 74, 130, '#cfc8d2').occhi(60, 48, 7, 24).o(76, 68, 6, 8, INK, { piatto: true }).l([90, 70, 104, 74]).l([92, 64, 108, 62]).l([90, 76, 100, 84]); } },
    { w: 3.4, h: 3.4, dove: 'bordo', disegna: (f) => { f.l([22, 96, 26, 62, 58, 62, 62, 96]).l([26, 62, 22, 34]).tizio(42, 78, 46, { c: '#fff3c4', su: 0.2 }).segno('z', 60, 28, 12).segno('Z', 70, 18, 15).r(4, 4, 46, 22, '#ffffff').t('tutto', 27, 13, 7.6, INK, 42).l([10, 26, 8, 34]); } },
    { w: 2.4, h: 3.2, dove: 'bordo', moto: 'pulsa', disegna: (f) => { f.fm([28, 96, 26, 44, 30, 20, 42, 16, 52, 24, 52, 96], '#8fce7a').fm([26, 66, 12, 64, 10, 42, 18, 40, 20, 54, 27, 56], '#8fce7a').fm([53, 58, 64, 56, 64, 36, 72, 36, 72, 64, 53, 70], '#8fce7a').r(27, 30, 11, 8, INK, { piatto: true }).r(42, 30, 11, 8, INK, { piatto: true }).l([26, 32, 54, 31]).bocca(40, 48, 6, 1).l([34, 60, 32, 64]).l([46, 72, 48, 76]).l([34, 84, 32, 88]); } },
    { w: 2.6, h: 3, dove: 'bordo', moto: 'salta', disegna: (f) => { f.o(42, 56, 30, 30, '#c9ebf7').m([14, 46, 28, 42, 42, 47, 56, 42, 70, 46], { c: '#5aa7d6' }).fm([30, 60, 42, 52, 54, 58, 64, 50, 62, 68, 52, 64, 40, 68], '#ff8a3a').x(38, 58, 1.8).m([32, 24, 28, 14, 34, 6]).m([48, 22, 54, 12, 48, 4]).r(24, 86, 36, 10, '#8a5a3a').l([20, 98, 28, 92, 34, 98, 42, 92, 50, 98, 58, 92, 66, 98], { c: '#ff7a3a', w: 1.6 }); } },
    { w: 3.6, h: 2.8, dove: 'bordo', disegna: (f) => { f.l([26, 98, 40, 62]).l([98, 98, 86, 62]).fm([18, 56, 108, 56, 98, 72, 28, 72], '#6d6876').l([24, 52, 104, 52], { w: 1.3 }).fm([34, 46, 40, 36, 74, 34, 90, 42, 84, 50, 40, 51], '#c9603a').x(50, 42, 1.7).x(60, 42, 1.7).bocca(55, 47, 5, 1).l([76, 38, 72, 47]).l([84, 40, 81, 48]).m([46, 28, 42, 18, 48, 10]).m([70, 26, 76, 16, 70, 6]); } },
    { w: 3.4, h: 3.6, dove: 'bordo', moto: 'passeggia', disegna: (f) => { f.tizio(34, 97, 64, { c: '#6fc3c0', braccia: 'su' }).l([48, 42, 78, 18], { w: 1.4 }).r(74, 6, 13, 20, INK, { piatto: true }).fm([20, 34, 34, 26, 48, 33, 36, 37], '#ffe38a').f([64, 94, 76, 66, 88, 94], '#d9cdd6').l([72, 74, 76, 80, 80, 74], { c: '#ff7a3a', w: 1.6 }); } },
    { w: 2, h: 2.8, dove: 'bordo', moto: 'pulsa', disegna: (f) => { f.fm([22, 92, 22, 42, 26, 28, 44, 28, 48, 42, 48, 92], '#e2574a').r(16, 90, 40, 7, '#c9443a').r(10, 48, 12, 10, '#e2574a').r(48, 48, 12, 10, '#e2574a').o(35, 22, 7, 6, '#e2574a').occhi(29, 44, 4.6, 12).bocca(35, 60, 6, -1).fm([58, 22, 62, 32, 57, 36, 53, 31], '#8fc7ee').fm([10, 26, 14, 36, 9, 40, 5, 35], '#8fc7ee'); } },
    { w: 5.4, h: 2.8, dove: 'dietro', disegna: (f) => { f.fm([10, 80, 30, 66, 96, 62, 160, 66, 184, 80, 150, 92, 50, 93], '#ffb24a').m([26, 78, 60, 74, 96, 78, 134, 73, 168, 79], { c: '#ff6a2a', w: 1.6 }).tizio(70, 80, 40, { braccia: 'largo' }).tizio(122, 79, 38, { braccia: 'largo' }).f([112, 38, 116, 24, 132, 25, 133, 38], '#ffffff').r(140, 20, 40, 18, '#ffffff').t('bagni', 160, 33, 11, INK, 34).l([160, 38, 160, 64]).m([84, 34, 80, 24, 86, 16]).m([98, 32, 104, 22, 98, 14]); } },
    { w: 3.2, h: 3, dove: 'bordo', disegna: (f) => { f.l([20, 98, 34, 60, 80, 60, 92, 98]).fm([26, 60, 28, 34, 52, 26, 82, 32, 88, 60], '#ffd84d').o(56, 44, 12, 9, '#ffffff', { piatto: true }).x(56, 44, 3).l([30, 34, 14, 22]).l([84, 33, 98, 20]).t('ferie', 58, 20, 12); } },
    { w: 4, h: 5, dove: 'dietro', moto: 'dondola', disegna: (f) => { f.l([42, 98, 40, 60, 34, 40], { w: 2.4 }).l([40, 60, 58, 38, 62, 22], { w: 1.8 }).l([36, 48, 18, 34, 16, 20], { w: 1.6 }).l([58, 38, 70, 34], { w: 1.2 }).occhi(35, 64, 4, 11).bocca(41, 76, 5, -1).fm([10, 20, 16, 8, 22, 20], '#ff8a3a', { piatto: true }).fm([58, 22, 63, 10, 69, 22], '#ff8a3a', { piatto: true }).fm([30, 40, 35, 26, 41, 40], '#ff8a3a', { piatto: true }); } },
  ],
};

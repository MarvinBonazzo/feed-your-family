import type { Tema } from '../mondo/tipi';
import { INK } from '../mondo/foglio';
import type { P } from '../penna';

const V = '#cdb4ea', G = '#ffd84d', R = '#e2574a', A = '#8fc7ee';
const stella = (x: number, y: number, r: number, k = 0.44): P[] => Array.from({ length: 10 }, (_, i) => { const a = -1.571 + (i * Math.PI) / 5, q = i % 2 ? r * k : r; return [x + Math.cos(a) * q, y + Math.sin(a) * q]; });
export const spazio: Tema = {
  // lo spazio visto da un bambino: il foglio è rimasto bianco perché il pennarello nero è finito
  id: 'spazio', suolo: 'vuoto', sponde: 0.12, rughe: 0.6, carta: '#f4f1fa', corsia: '#2f2a4a', aria: '#e2dbf5', piana: '#e2dbf5', zone: ['#dccdf6', '#cddcfa', '#f8d2e6'], copertina: 1,
  terreno(p, n) {
    const c = p.caso;
    for (let i = 0; i < 8; i++) { const x = c.fra(40, n - 260), y = c.fra(40, n - 150), l = c.fra(130, 240), h = c.fra(50, 110); p.colora([[x, y + h * 0.5], [x + l * 0.3, y], [x + l, y + h * 0.3], [x + l * 0.7, y + h]], c.uno(['#ddd0f3', '#cfdcf7', '#f3d3e6']), { w: 21, fuori: 16, fitto: 0.94, alfa: 0.85, morbido: true }); }
    for (let i = 0; i < 26; i++) { const x = c.fra(30, n - 30), y = c.fra(30, n - 30), r = c.fra(9, 24); p.forma(stella(x, y, r), c.si(0.6) ? '#ffe58a' : '#ffffff', { w: 4.2, c: '#7a6fa6', fuori: 3, riga: 7 }); }
    for (let i = 0; i < 70; i++) { const x = c.fra(10, n - 10), y = c.fra(10, n - 10); p.pieno(p.giro(x, y, c.fra(2.4, 5)), '#8d82b8'); }
    for (let i = 0; i < 6; i++) { const x = c.fra(70, n - 70), y = c.fra(70, n - 70), r = c.fra(22, 40); p.arco(x, y, r, r * 0.7, 0, 4.9, { w: 4.4, c: '#8d82b8' }).arco(x, y, r * 0.55, r * 0.4, 1, 6, { w: 4.4, c: '#8d82b8' }); }
  },
  cielo(p, w, h) {
    const c = p.caso;
    // il nero dello spazio: iniziato dall'angolo e lasciato lì
    for (let i = 0; i < 7; i++) p.colora([[i * 600 - 20, 60 + c.fra(-30, 60)], [i * 600 + 330, 20 + c.fra(0, 70)], [i * 600 + 420, 330 + c.fra(-60, 60)], [i * 600 + 90, 420 + c.fra(-60, 60)]], c.uno(['#8b80c4', '#7f8fd0', '#a583c0']), { w: 24, alfa: 0.62, fuori: 40, fitto: 1.15 });
    for (let i = 0; i < 90; i++) { const x = c.fra(0, w), yy = c.fra(20, h * 0.86); if (c.si(0.45)) p.forma(stella(x, yy, c.fra(12, 30)), '#ffe58a', { w: 5, c: '#6a5f96', fuori: 3, riga: 8 }); else p.linea([[x - 9, yy], [x + 9, yy]], { w: 4.6, c: '#6a5f96' }).linea([[x, yy - 9], [x, yy + 9]], { w: 4.6, c: '#6a5f96' }); }
    // pianeti, ognuno coi fatti suoi
    const pianeta = (x: number, yy: number, r: number, col: string, k: number): void => {
      p.forma(p.giro(x, yy, r).slice(0, -1), col, { w: 9, c: '#5a5078', fuori: 14, riga: 20 });
      if (k === 0) { p.arco(x, yy + r * 0.1, r * 1.75, r * 0.42, -0.42, 3.56, { w: 13, c: '#e8a51d' }).arco(x, yy + r * 0.1, r * 1.5, r * 0.32, -0.35, 3.5, { w: 7, c: '#5a5078' }); }
      if (k === 1) for (let i = 0; i < 5; i++) { const a = i * 1.9; p.tondo(x + Math.cos(a) * r * 0.55, yy + Math.sin(a) * r * 0.5, r * 0.15, r * 0.12, { w: 6, c: '#5a5078' }); }
      if (k === 2) for (let i = -1; i < 2; i++) p.morbida([[x - r * 0.9, yy + i * r * 0.45], [x - r * 0.3, yy + i * r * 0.45 - 12], [x + r * 0.3, yy + i * r * 0.45 + 10], [x + r * 0.9, yy + i * r * 0.45 - 4]], { w: 9, c: '#b9698f' });
      if (k !== 1) p.pieno(p.giro(x - r * 0.3, yy - r * 0.16, r * 0.07), INK).pieno(p.giro(x + r * 0.3, yy - r * 0.12, r * 0.07), INK).arco(x, yy + r * 0.32, r * 0.2, r * 0.14, k ? 3.3 : 0.2, k ? 6.1 : 2.9, { w: 7 });
    };
    pianeta(520, 330, 120, '#f6d08a', 0); pianeta(1330, 210, 74, '#e6e1ea', 1); pianeta(2060, 390, 158, '#f0b3cf', 2); pianeta(2900, 220, 92, '#a9dcc4', 0); pianeta(3560, 420, 128, '#b9cdf6', 1);
    // la Terra, piccola, con uno che saluta
    p.forma(p.giro(2480, 560, 66).slice(0, -1), A, { w: 8, c: '#4f6f96', fuori: 8 }).forma([[2440, 530], [2474, 516], [2490, 546], [2462, 570]], '#8fce7a', { w: 5, c: '#4f7a56', morbido: true }).forma([[2494, 570], [2526, 562], [2520, 596], [2498, 600]], '#8fce7a', { w: 5, c: '#4f7a56', morbido: true }).linea([[2480, 496], [2481, 456]], { w: 6 }).tondo(2481, 444, 11, 12, { w: 6 }).linea([[2481, 474], [2502, 450]], { w: 6 }).linea([[2481, 474], [2464, 486]], { w: 6 });
    // razzo di cartone con lo scotch
    p.forma([[950, 520], [962, 420], [990, 370], [1018, 420], [1030, 520]], '#ffffff', { w: 8, c: '#5a5078' }).forma([[950, 500], [918, 552], [952, 532]], R, { w: 7, c: '#5a5078' }).forma([[1030, 500], [1062, 552], [1028, 532]], R, { w: 7, c: '#5a5078' }).tondo(990, 436, 16, 16, { w: 6, c: '#5a5078' }).morbida([[968, 540], [976, 590], [990, 560], [1002, 600], [1014, 540]], { w: 9, c: '#ff8a3a' });
  },
  parole: {
    it: { affitto: 'AFFITTASI|SENZA ARIA', torno: 'TORNO|TRA 400 ANNI', benzina: 'ULTIMO|DISTRIBUTORE', alt: 'DOGANA', su: 'DI QUI È SU', lascia: 'NON SIAMO|SOLI. PURTROPPO', buco: 'NIENTE|DA VEDERE', wifi: 'NIENTE WIFI', auguri: 'BUON|COMPLEANNO|SOLE' },
    en: { affitto: 'TO LET|NO AIR', torno: 'BACK IN|400 YEARS', benzina: 'LAST|PETROL', alt: 'CUSTOMS', su: 'THIS WAY UP', lascia: 'WE ARE NOT|ALONE. SADLY', buco: 'NOTHING|TO SEE', wifi: 'NO WIFI', auguri: 'HAPPY|BIRTHDAY|SUN' },
  },
  gag: [
    // il pianeta che russa
    { w: 34, h: 32, dove: 'gigante', moto: 'pulsa', disegna: (f) => { f.o(52, 58, 36, 36, V).fm([18, 44, 26, 20, 54, 12, 82, 24, 88, 42, 54, 34], '#7f9bd6').fm([84, 28, 104, 34, 106, 52, 98, 52], '#7f9bd6').o(102, 56, 5, 5, '#ffffff', { piatto: true }).arco(40, 54, 7, 4, 0.05, 0.95).arco(66, 54, 7, 4, 0.05, 0.95).o(54, 74, 7, 9, '#8f3038', { piatto: true }).segno('Z', 94, 20, 15).segno('z', 106, 9, 11).m([18, 84, 8, 90]); } },
    // astronauta che porta a spasso il pianetino
    { w: 26, h: 22, dove: 'gigante', moto: 'dondola', disegna: (f) => { f.o(36, 26, 15, 14, '#ffffff').fm([26, 20, 46, 20, 47, 32, 25, 32], '#5a6480', { piatto: true }).l([29, 24, 36, 23], { c: '#ffffff' }).fm([24, 42, 50, 42, 54, 70, 22, 70], '#ffffff').r(30, 48, 14, 9, R).l([28, 70, 24, 92, 14, 92], { w: 2.4 }).l([46, 70, 50, 92, 60, 92], { w: 2.4 }).l([24, 46, 10, 58], { w: 2.4 }).l([52, 46, 66, 54], { w: 2.4 }).m([66, 54, 82, 70, 94, 64]).o(104, 66, 13, 13, '#8fce9a').fm([92, 58, 96, 46, 102, 54], '#8fce9a').x(108, 62, 1.8).x(100, 62, 1.8).bocca(105, 70, 4, 1).m([92, 74, 84, 82]); } },
    // disco volante in riserva
    { w: 5.6, h: 3.8, dove: 'bordo', moto: 'dondola', disegna: (f) => { f.fm([36, 40, 42, 18, 68, 10, 92, 20, 98, 40], '#cfe9f5').fm([6, 46, 34, 36, 100, 36, 130, 46, 100, 60, 34, 60], '#c3cbdc').x(30, 48, 2.6, G).x(52, 51, 2.6, R).x(74, 51, 2.6, G).x(98, 48, 2.6, R).fm([56, 38, 56, 24, 68, 18, 80, 24, 80, 38], '#8fce7a').occhi(63, 27, 3.6, 10).m([62, 18, 58, 8]).m([74, 18, 78, 8]).l([44, 60, 34, 94]).l([92, 60, 102, 94]).r(112, 66, 18, 28, R).m([112, 74, 100, 68, 94, 58]).t('benzina', 128, 14, 7.4, INK, 40); } },
    // mucca attaccata a un palloncino
    { w: 4, h: 4, dove: 'aria', moto: 'dondola', disegna: (f) => { f.fm([18, 60, 24, 44, 66, 42, 76, 54, 70, 70, 26, 72], '#ffffff').fm([34, 46, 48, 46, 46, 58, 34, 58], INK, { piatto: true }).fm([58, 58, 68, 56, 68, 66, 58, 68], INK, { piatto: true }).fm([76, 40, 94, 42, 94, 58, 80, 60], '#ffffff').fm([86, 52, 98, 52, 97, 61, 86, 61], '#ff9ac1').x(84, 47, 1.8).x(91, 47, 1.8).m([78, 40, 74, 34]).m([92, 41, 96, 35]).l([28, 72, 22, 84]).l([40, 72, 42, 86]).l([60, 71, 58, 85]).l([70, 68, 78, 80]).m([18, 58, 8, 50, 10, 40]).l([48, 44, 42, 20]).o(40, 10, 9, 11, R); } },
    // buca delle lettere nel vuoto
    { w: 2.6, h: 3.4, dove: 'bordo', disegna: (f) => { f.l([36, 97, 36, 60], { w: 2.4 }).fm([12, 60, 12, 32, 30, 20, 56, 24, 62, 36, 62, 60], A).r(24, 38, 26, 4, INK, { piatto: true }).occhi(30, 50, 3.4, 12).m([64, 40, 74, 34]).f([70, 22, 88, 18, 90, 32, 72, 35], '#ffffff').l([70, 22, 81, 28, 88, 18]).fm([22, 97, 36, 90, 54, 97], '#c3cbdc').t('torno', 38, 6, 6.6, INK, 60); } },
    // la doganiera aliena
    { w: 5, h: 3.8, dove: 'bordo', disegna: (f) => { f.r(12, 40, 40, 54, '#ffe2b0').r(20, 50, 24, 18, A).fm([26, 68, 25, 56, 32, 50, 40, 56, 39, 68], '#8fce7a').o(29, 59, 2.6, 3.4, '#ffffff', { piatto: true }).x(29, 60, 1).o(36, 59, 2.6, 3.4, '#ffffff', { piatto: true }).x(36, 60, 1).f([24, 50, 26, 44, 39, 44, 41, 50], '#3f63c4').f([6, 40, 32, 22, 58, 40], R).l([52, 74, 126, 66], { w: 3, c: R }).l([64, 72, 72, 72], { w: 3, c: '#ffffff' }).l([84, 70, 92, 70], { w: 3, c: '#ffffff' }).l([104, 68, 112, 68], { w: 3, c: '#ffffff' }).t('alt', 32, 12, 11); } },
    // festa di compleanno del sole
    { w: 11, h: 8, dove: 'dietro', moto: 'pulsa', disegna: (f) => { f.o(56, 60, 26, 26, G); for (let i = 0; i < 12; i++) { const a = i * 0.5236; f.l([56 + Math.cos(a) * 30, 60 + Math.sin(a) * 30, 56 + Math.cos(a) * 39, 60 + Math.sin(a) * 39], { c: '#e8a51d', w: 1.8 }); } f.occhi(47, 54, 5, 16).bocca(56, 70, 8, 1).f([44, 36, 58, 6, 70, 36], '#d889c9').o(58, 5, 3.4, 3.4, R).m([66, 70, 80, 72, 88, 68, 84, 62], { c: R, w: 1.8 }).t('auguri', 106, 16, 8, INK, 54); } },
    { w: 3, h: 3.4, dove: 'bordo', moto: 'gira', disegna: (f) => { f.l([44, 98, 43, 52], { w: 1.8 }).f([8, 18, 66, 14, 84, 32, 68, 50, 8, 52], '#ffffff').t('su', 42, 32, 9, INK, 56).l([20, 72, 20, 92, 14, 84]).l([20, 92, 26, 84]); } },
    // buco nero timido
    { w: 7.2, h: 5.4, dove: 'dietro', moto: 'pulsa', disegna: (f) => { f.o(56, 48, 30, 29, '#4a4468', { fitto: 1.6 }).arco(56, 48, 42, 14, 0.9, 2.1, { w: 2, c: '#ff9a3c' }).arco(56, 48, 48, 18, 0.95, 2.05, { w: 1.6, c: G }).o(46, 42, 6, 7, '#ffffff', { piatto: true }).x(48, 45, 2).o(66, 42, 6, 7, '#ffffff', { piatto: true }).x(64, 45, 2).o(38, 54, 4, 2.4, '#ff9ac1', { piatto: true }).o(74, 54, 4, 2.4, '#ff9ac1', { piatto: true }).m([51, 58, 56, 56, 61, 59], { c: '#ffffff' }).r(88, 70, 42, 22, '#ffffff').l([108, 92, 108, 99]).t('buco', 109, 79, 8, INK, 38); } },
    // marziani che fotografano
    { w: 5, h: 3.2, dove: 'bordo', moto: 'salta', disegna: (f) => { for (const [x, c, s] of [[24, '#8fce7a', 1], [58, '#a9dcc4', 0.82], [90, '#c9e07a', 1.06]] as const) { const y = 96 - 56 * s; f.fm([x - 13 * s, y + 6, x - 9 * s, y - 14 * s, x + 9 * s, y - 14 * s, x + 13 * s, y + 6, x, y + 16 * s], c).l([x, y + 16 * s, x, 84]).l([x, 84, x - 7, 97]).l([x, 84, x + 7, 97]).o(x - 5 * s, y - 2, 3.6 * s, 5 * s, INK, { piatto: true }).o(x + 5 * s, y - 2, 3.6 * s, 5 * s, INK, { piatto: true }).m([x - 5, y - 14 * s, x - 9, y - 24 * s]).m([x + 5, y - 14 * s, x + 9, y - 24 * s]).l([x, y + 26 * s, x + 14, y + 20]); } f.r(100, 54, 18, 12, '#6d6876').o(109, 60, 4, 4, A).l([106, 52, 100, 44]).l([112, 52, 118, 42]).l([120, 58, 130, 55]); } },
    // pizza in orbita
    { w: 3.6, h: 3.4, dove: 'aria', moto: 'gira', disegna: (f) => { f.f([14, 24, 88, 18, 58, 92], '#ffe08a').fm([10, 24, 14, 12, 50, 8, 86, 8, 92, 20, 52, 24], '#d9a066').o(42, 38, 7, 7, R).o(64, 36, 6, 6, R).o(56, 60, 7, 7, R).x(46, 50, 1.8, '#6aa86f').x(66, 50, 1.8, '#6aa86f').m([34, 54, 32, 66, 37, 72], { c: '#e8c04a', w: 2 }).occhi(48, 28, 3, 10); } },
    // casa su un asteroide con lo steccato
    { w: 6, h: 5, dove: 'dietro', moto: 'dondola', disegna: (f) => { f.fm([12, 66, 30, 56, 88, 56, 106, 68, 90, 88, 60, 94, 26, 86], '#b9b3c0').o(38, 74, 6, 4).o(74, 78, 8, 5).r(40, 32, 30, 26, '#ffe2b0').f([34, 34, 55, 12, 76, 34], R).r(50, 42, 9, 16, '#8a5a3a').l([80, 56, 80, 44, 98, 46, 98, 58]).l([86, 57, 86, 45]).l([92, 57, 92, 46]).l([22, 58, 22, 30]).r(4, 14, 34, 18, '#ffffff').t('affitto', 21, 21, 6.4, INK, 30); } },
    // costellazione che è solo un pollo
    { w: 24, h: 20, dove: 'gigante', disegna: (f) => { const pp = [30, 60, 44, 40, 62, 48, 82, 34, 92, 16, 104, 22, 100, 44, 92, 66, 70, 80, 46, 78, 30, 60]; f.l(pp, { c: '#8d82b8' }).l([104, 22, 114, 26, 103, 30], { c: '#8d82b8' }).l([64, 80, 60, 96], { c: '#8d82b8' }).l([80, 74, 82, 94], { c: '#8d82b8' }); for (let i = 0; i < pp.length - 2; i += 2) f.o(pp[i], pp[i + 1], 3, 3, G); f.x(98, 24, 1.6).segno('?', 116, 60, 18); } },
    // robot che annaffia la bandiera
    { w: 4.4, h: 3.6, dove: 'bordo', disegna: (f) => { f.r(20, 42, 32, 34, '#c3cbdc').r(24, 18, 24, 20, '#dfe7f2').o(31, 27, 3.4, 3.4, '#ffffff').o(41, 27, 3.4, 3.4, '#ffffff').x(31, 27, 1.2).x(41, 28, 1.2).l([36, 18, 36, 8]).o(36, 6, 2.6, 2.6, R).l([29, 34, 43, 34]).l([28, 76, 26, 95, 18, 95], { w: 1.8 }).l([44, 76, 46, 95, 54, 95], { w: 1.8 }).l([52, 50, 68, 54], { w: 1.8 }).f([66, 48, 80, 48, 78, 62, 68, 62], '#8fce7a').l([80, 52, 90, 46]).x(94, 52, 1.2, A).x(97, 60, 1.2, A).x(93, 66, 1.2, A).l([104, 95, 103, 44], { w: 1.8 }).f([103, 44, 122, 48, 103, 60], '#ff9ac1').m([104, 80, 112, 74], { c: '#6aa86f' }).m([104, 86, 96, 79], { c: '#6aa86f' }); } },
    { w: 3, h: 3.8, dove: 'bordo', moto: 'dondola', disegna: (f) => { f.l([40, 97, 42, 46], { w: 1.8 }).fm([14, 38, 16, 14, 60, 10, 70, 36, 44, 48], '#dfe7f2').l([42, 32, 56, 6]).o(57, 5, 3, 3, R).occhi(32, 28, 4, 14).bocca(42, 40, 5, -1).l([26, 97, 41, 78, 56, 97]).r(10, 56, 62, 15, '#ffffff').t('wifi', 41, 66, 9, INK, 56); } },
    // stella cadente con le stampelle
    { w: 3, h: 3.2, dove: 'bordo', moto: 'passeggia', disegna: (f) => { const s: number[] = []; for (let i = 0; i < 10; i++) { const a = -1.571 + (i * Math.PI) / 5, r = i % 2 ? 13 : 29; s.push(46 + Math.cos(a) * r, 42 + Math.sin(a) * r); } f.f(s, G).occhi(41, 38, 3.6, 11).bocca(47, 49, 4, -1).l([18, 46, 14, 96], { w: 1.8, c: '#8a6a48' }).l([74, 46, 80, 96], { w: 1.8, c: '#8a6a48' }).l([14, 46, 24, 46], { w: 1.8 }).l([68, 46, 80, 46], { w: 1.8 }).r(30, 62, 9, 5, '#ffffff').l([60, 66, 64, 82]).l([30, 66, 28, 80]).r(24, 76, 9, 14, '#ffffff'); } },
    { w: 4.6, h: 3.2, dove: 'bordo', moto: 'fermo', disegna: (f) => { f.l([30, 98, 30, 58], { w: 1.8 }).l([110, 98, 110, 56], { w: 1.8 }).f([8, 12, 132, 8, 134, 54, 8, 58], '#ffffff').t('lascia', 71, 28, 13, INK, 112).fm([128, 84, 126, 70, 138, 64, 146, 74, 142, 90], '#8fce7a').x(134, 74, 2).x(141, 75, 2); } },
  ],
};

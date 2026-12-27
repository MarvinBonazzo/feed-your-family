import type { Tema } from '../mondo/tipi';
import { INK } from '../mondo/foglio';
import type { P } from '../penna';
import { nuvolona } from './vulcano';

const V = '#8fce7a', V2 = '#6aa86f';
export const terra: Tema = {
  id: 'terra', suolo: 'terra', sponde: 0.26, rughe: 1.1, carta: '#f7f9ee', corsia: '#2b2833', aria: '#dcedf8', piana: '#dcebc4', zone: ['#f8e39a', '#c4e3a4', '#f4cdd9'], copertina: 7,
  terreno(p, n) {
    const c = p.caso;
    // chiazze di prato colorate di corsa, zolle, ciuffi, crepe piccole
    for (let i = 0; i < 9; i++) { const x = c.fra(60, n - 230), y = c.fra(50, n - 160), l = c.fra(110, 230), h = c.fra(50, 110); p.colora([[x, y + h * 0.4], [x + l * 0.4, y], [x + l, y + h * 0.3], [x + l * 0.8, y + h], [x + l * 0.2, y + h * 0.9]], i % 3 ? '#cfe8b4' : '#e6dcae', { w: 20, fuori: 14, fitto: 0.92, alfa: 0.85, morbido: true }); }
    for (let i = 0; i < 74; i++) { const x = c.fra(10, n - 30), y = c.fra(20, n - 10), v = c.si(0.7) ? V2 : '#a08a52'; for (let j = 0; j < 3; j++) p.linea([[x + j * 9, y], [x + j * 9 + c.fra(-5, 7), y - c.fra(10, 24)]], { w: 4.2, c: v }); }
    for (let i = 0; i < 12; i++) { const x = c.fra(40, n - 60), y = c.fra(60, n - 20), k = c.uno(['#e8536a', '#ffd84d', '#6f8fe0', '#ffffff']); p.linea([[x, y], [x + 3, y - 26]], { w: 4, c: V2 }); for (let j = 0; j < 5; j++) { const a = j * 1.257; p.pieno(p.giro(x + 3 + Math.cos(a) * 8, y - 32 + Math.sin(a) * 8, 6), k); } p.pieno(p.giro(x + 3, y - 32, 5), '#e8a51d'); }
    for (let i = 0; i < 9; i++) { let x = c.fra(60, n - 160), y = c.fra(60, n - 120); const pp: P[] = [[x, y]]; for (let j = 0; j < 4; j++) pp.push([(x += c.fra(12, 38)), (y += c.fra(-22, 30))]); p.linea(pp, { w: 4.6, c: '#8a7a58' }); }
    for (let i = 0; i < 15; i++) { const x = c.fra(30, n - 50), y = c.fra(30, n - 40), r = c.fra(9, 22); p.forma([[x - r, y], [x - r * 0.4, y - r * 0.8], [x + r * 0.6, y - r * 0.7], [x + r, y + r * 0.2], [x, y + r * 0.5]], '#dcd8d2', { w: 4.4, c: '#7a746c', fuori: 5, riga: 9 }); }
  },
  cielo(p, w, h) {
    const y = h * 0.655, c = p.caso;
    for (let i = 0; i < 8; i++) p.colora([[i * 530 - 30, 300 + c.fra(-50, 30)], [i * 530 + 370, 270 + c.fra(-30, 40)], [i * 530 + 400, 430], [i * 530 + 10, 470]], i % 2 ? '#d5ecf7' : '#e2f2e6', { w: 28, alfa: 0.8, fuori: 40, fitto: 0.95 });
    // colline una dietro all'altra, con i filari storti
    for (let i = 0; i < 15; i++) {
      const x = (i + 0.5) * (w / 15) + c.fra(-70, 70), l = c.fra(200, 340), a = c.fra(80, 210);
      p.forma([[x - l, y + 26], [x - l * 0.6, y - a * 0.55], [x - l * 0.1, y - a], [x + l * 0.45, y - a * 0.7], [x + l, y + 26]], i % 3 === 0 ? '#c9e2a8' : i % 3 === 1 ? '#b3d99a' : '#dfe3a6', { w: 8, c: '#5e6b54', morbido: true, fuori: 18, riga: 22 });
      if (i % 2) for (let j = 0; j < 4; j++) { const xx = x - l * 0.4 + j * l * 0.24, yy = y - a * 0.42 - (j % 2) * 12; p.linea([[xx, yy + 34], [xx + 2, yy]], { w: 6, c: '#8a6a48' }).forma(p.giro(xx, yy - 14, 21, 26).slice(0, -1), '#7dbb74', { w: 6, c: '#4f6b4a', fuori: 7, riga: 12 }); }
      else if (i % 4 === 0) { const xx = x - 20, yy = y - a * 0.86; p.forma([[xx, yy], [xx + 6, yy - 50], [xx + 64, yy - 58], [xx + 60, yy + 6]], '#fff1d0', { w: 6, c: '#5e5248', fuori: 6 }).forma([[xx - 12, yy - 46], [xx + 30, yy - 98], [xx + 78, yy - 56]], '#e2735a', { w: 6, c: '#5e5248', fuori: 6 }).linea([[xx + 24, yy], [xx + 25, yy - 25], [xx + 40, yy - 26], [xx + 40, yy + 2]], { w: 5, c: '#5e5248' }); }
    }
    // un campanile che pende, e uno che pende dall'altra parte
    for (const [x, k] of [[1180, 0.2], [3050, -0.24]] as const) p.forma([[x, y + 10], [x + 160 * k, y - 190], [x + 46 + 160 * k, y - 190], [x + 50, y + 10]], '#f3e3c2', { w: 8, c: '#5e5248', fuori: 8 }).forma([[x - 8 + 160 * k, y - 186], [x + 24 + 210 * k, y - 258], [x + 56 + 160 * k, y - 190]], '#c9604a', { w: 8, c: '#5e5248' }).tondo(x + 24 + 125 * k, y - 150, 14, 14, { w: 6, c: '#5e5248' });
    for (let i = 0; i < 10; i++) nuvolona(p, i * 410 + c.fra(60, 240), c.fra(130, 300), c.fra(150, 270), '#ffffff', { w: 7, c: '#8a95a8' });
    const sx = 2350, sy = 170; p.forma(p.giro(sx, sy, 76).slice(0, -1), '#ffd84d', { w: 9, fuori: 14, riga: 20 }); for (let i = 0; i < 11; i++) { const a = (i / 11) * 6.283; p.linea([[sx + Math.cos(a) * 98, sy + Math.sin(a) * 98], [sx + Math.cos(a) * 140, sy + Math.sin(a) * 140]], { w: 9, c: '#e8a51d' }); }
    p.tondo(sx - 26, sy - 10, 15, 18, { w: 6 }).tondo(sx + 26, sy - 8, 15, 18, { w: 6 }).pieno(p.giro(sx - 22, sy - 2, 5), INK).pieno(p.giro(sx + 22, sy, 5), INK).tondo(sx, sy + 34, 9, 12, { w: 7 });
    p.linea([[0, y + 24], [w, y + 24]], { w: 8, c: '#5e6b54', trema: 6 });
    for (let i = 0; i < 24; i++) { const x = c.fra(0, w), yy = c.fra(70, 420); p.linea([[x, yy], [x + 7, yy + 9], [x + 15, yy]], { w: 5, c: '#8a95a8' }); }
  },
  parole: {
    it: { sisma: 'TERREMOTO|TRA POCO', fermi: 'STATE FERMI|ANCHE TU', posta: 'NIENTE|PUBBLICITÀ', regge: 'LA REGGO IO', bosco: 'BOSCO|(QUASI)', pausa: 'TORNO SUBITO', funghi: 'NON SONO|BUONO', trema: 'NON È|COLPA MIA', uova: 'UOVA|STRAPAZZATE' },
    en: { sisma: 'EARTHQUAKE|SOON', fermi: 'STAY STILL|YOU TOO', posta: 'NO|JUNK MAIL', regge: 'I’VE GOT IT', bosco: 'FOREST|(ALMOST)', pausa: 'BACK SOON', funghi: 'I TASTE|AWFUL', trema: 'NOT MY|FAULT', uova: 'SCRAMBLED|EGGS' },
  },
  gag: [
    // una collina che si tappa le orecchie
    { w: 34, h: 22, dove: 'gigante', moto: 'pulsa', disegna: (f) => { f.fm([4, 98, 24, 50, 56, 22, 100, 20, 130, 48, 151, 98], '#c3e0a2').occhi(66, 48, 7, 24).bocca(79, 70, 11, -1).m([14, 78, 4, 52, 22, 40, 44, 42]).m([140, 76, 152, 52, 134, 40, 112, 42]).o(46, 43, 5, 6, '#c3e0a2', { piatto: true }).o(110, 43, 5, 6, '#c3e0a2', { piatto: true }).erba(60, 20, 40); } },
    // chiocciola condominio
    { w: 30, h: 24, dove: 'gigante', disegna: (f) => { f.fm([6, 94, 30, 84, 90, 84, 108, 60, 122, 58, 122, 74, 110, 96, 40, 98], '#e6c9a0').o(58, 52, 36, 38, '#e2a07a').arco(58, 54, 22, 24, 0.2, 1.9).arco(60, 56, 10, 11, 0, 1.7).l([112, 60, 108, 40]).l([120, 58, 124, 38]).x(108, 38, 2.5).x(124, 36, 2.5).bocca(116, 68, 5, -1).r(38, 26, 11, 12, '#fff1b8').r(66, 22, 11, 12, '#a8dcea').r(76, 54, 10, 12, '#fff1b8').r(28, 54, 10, 12, '#a8dcea').f([54, 16, 54, 4, 64, 4, 64, 17], '#c9604a').m([59, 0, 62, -6, 56, -10], { c: '#9a95a5' }); } },
    { w: 3, h: 3.4, dove: 'bordo', moto: 'dondola', disegna: (f) => { f.l([44, 98, 42, 46], { w: 1.8 }).f([4, 10, 82, 6, 86, 44, 6, 48], '#ffe38a').t('sisma', 44, 26, 12, INK, 70).m([2, 60, 8, 56, 14, 60, 20, 56]).m([66, 62, 72, 58, 78, 62, 84, 58]); } },
    // talpa col martello pneumatico
    { w: 3.2, h: 3.2, dove: 'bordo', moto: 'salta', disegna: (f) => { f.fm([10, 96, 18, 82, 46, 78, 74, 84, 86, 96], '#b08a5a').fm([28, 84, 26, 48, 40, 34, 56, 38, 62, 56, 60, 84], '#8d7f86').f([26, 40, 30, 26, 50, 22, 62, 32, 62, 42], '#ffd84d').o(46, 28, 4, 4, '#fffbe0').x(38, 50, 1.8).x(50, 50, 1.8).fm([40, 56, 45, 52, 50, 57, 45, 61], '#ff9ac1').l([64, 48, 86, 46]).l([75, 47, 76, 84], { w: 2.4 }).l([58, 62, 68, 48]).l([76, 84, 72, 92]).m([88, 60, 94, 56]).m([88, 70, 96, 70]); } },
    // la tv regge il vecchietto
    { w: 4, h: 3.2, dove: 'bordo', disegna: (f) => { f.f([10, 60, 8, 94, 46, 96, 48, 66], '#c98a5a').f([10, 64, 14, 34, 24, 34, 24, 66], '#c98a5a').tizio(32, 84, 58, { c: '#6f8fe0', su: 1, braccia: 'largo' }).r(74, 40, 42, 32, '#a8dcea').l([84, 72, 80, 96]).l([106, 72, 110, 96]).l([90, 40, 82, 22]).l([98, 40, 108, 20]).m([80, 56, 88, 48, 96, 60, 104, 50, 112, 57], { c: '#e2334a' }).segno('4,2', 95, 69, 9); } },
    // casa che se la dà a gambe
    { w: 5, h: 4.4, dove: 'bordo', moto: 'passeggia', disegna: (f) => { f.r(24, 34, 60, 42, '#ffe2b0').f([16, 36, 52, 6, 94, 36], '#d8604a').occhi(42, 52, 6, 24).bocca(54, 68, 8, -1).f([76, 24, 76, 6, 85, 6, 85, 31], '#d8604a').l([38, 76, 24, 86, 28, 97, 16, 97], { w: 1.8 }).l([70, 76, 80, 88, 92, 84, 95, 91], { w: 1.8 }).m([84, 50, 98, 42, 102, 30]).m([24, 52, 12, 60, 6, 52]).m([80, 2, 88, -4, 84, -10], { c: '#9a95a5' }); } },
    { w: 4.4, h: 4.2, dove: 'aria', moto: 'dondola', disegna: (f) => { f.nuvola(56, 40, 82, '#dfe6ef').occhi(46, 28, 5, 18).bocca(56, 38, 5, -1).fm([20, 64, 34, 50, 56, 46, 78, 51, 92, 65, 74, 60, 56, 64, 38, 60], '#e2574a').l([56, 46, 56, 92], { w: 1.5 }).m([56, 92, 52, 98, 47, 93]); for (let i = 0; i < 4; i++) f.l([28 + i * 18, 72, 26 + i * 18, 82], { c: '#5aa7d6' }); } },
    // coniglio inseguito da una carota
    { w: 5.6, h: 3, dove: 'bordo', moto: 'salta', disegna: (f) => { f.fm([112, 82, 118, 58, 142, 52, 160, 60, 164, 80, 140, 90], '#f4efe9').o(160, 48, 13, 12, '#f4efe9').fm([152, 40, 142, 10, 150, 6, 158, 36], '#f4efe9').fm([160, 38, 164, 6, 173, 9, 168, 40], '#f4efe9').x(163, 46, 2).x(172, 47, 2).bocca(168, 54, 4, -1).l([124, 86, 112, 97]).l([150, 88, 164, 96]).o(112, 68, 5, 5, '#ffffff').fm([84, 52, 60, 40, 22, 66, 14, 78, 34, 78, 74, 70], '#ff9a3c').m([84, 50, 96, 38, 92, 32], { c: V2, w: 1.8 }).m([84, 54, 100, 54], { c: V2, w: 1.8 }).x(66, 52, 2).x(74, 56, 2).fm([60, 62, 70, 60, 72, 68, 62, 69], '#8f3038', { piatto: true }).l([50, 76, 42, 92, 50, 95]).l([62, 73, 70, 90, 78, 90]); } },
    { w: 3.8, h: 3, dove: 'bordo', disegna: (f) => { f.fm([28, 96, 30, 58, 62, 58, 66, 96], '#fff1d8').fm([4, 60, 12, 28, 46, 12, 82, 28, 90, 60, 46, 66], '#e2574a').o(30, 38, 6, 6, '#ffffff', { piatto: true }).o(58, 28, 7, 6, '#ffffff', { piatto: true }).o(72, 48, 6, 5, '#ffffff', { piatto: true }).occhi(40, 74, 4, 13).bocca(47, 86, 5, -1).l([66, 78, 86, 74]).r(84, 60, 40, 26, '#ffffff').t('funghi', 104, 71, 8, INK, 35); } },
    // il cane porta a spasso il padrone
    { w: 5, h: 3.4, dove: 'bordo', moto: 'passeggia', disegna: (f) => { f.fm([84, 74, 90, 52, 118, 48, 128, 34, 140, 32, 146, 44, 134, 52, 130, 76], '#d9a066').l([92, 74, 90, 96]).l([100, 74, 102, 96]).l([120, 74, 118, 96]).l([128, 72, 130, 96]).x(136, 40, 2).o(146, 44, 3, 3, INK, { piatto: true }).m([84, 58, 74, 46, 78, 38]).fm([128, 34, 122, 44, 126, 50, 132, 44], '#b57a42').m([120, 50, 80, 30, 48, 50], { c: '#e2334a', w: 1.4 }).tizio(38, 96, 60, { c: V, su: 1, braccia: 'giu' }).m([30, 46, 38, 52, 46, 46], { c: '#e2334a', w: 1.8 }); } },
    { w: 3.8, h: 4.4, dove: 'dietro', moto: 'dondola', disegna: (f) => { f.f([34, 96, 50, 10, 70, 14, 62, 97], '#f3e3c2').f([48, 12, 64, -2, 72, 15], '#c9604a').r(48, 34, 9, 11, '#6d6876').r(46, 58, 9, 11, '#6d6876').tizio(20, 97, 34, { c: '#ffb24a', braccia: 'su', su: 1 }).t('regge', 20, 50, 7, INK, 36).m([24, 76, 38, 72]); } },
    // scoiattolo e vigile per uno scoiattolo solo
    { w: 4.4, h: 3.6, dove: 'bordo', disegna: (f) => { f.tizio(34, 97, 72, { c: '#ffffff', braccia: 'largo', su: -1 }).f([22, 30, 24, 18, 45, 18, 47, 30], '#3f63c4').l([18, 30, 52, 31], { w: 2 }).l([56, 58, 70, 52]).o(72, 50, 7, 7, '#e2334a').fm([84, 96, 84, 80, 96, 74, 102, 82, 100, 96], '#c9793a').o(102, 74, 7, 6, '#c9793a').fm([84, 94, 70, 88, 72, 68, 84, 66, 80, 78, 88, 86], '#e0954f').x(104, 73, 1.4).o(108, 84, 3.4, 4, '#8a5a3a'); } },
    { w: 2.6, h: 4, dove: 'aria', moto: 'dondola', disegna: (f) => { f.fm([16, 24, 32, 2, 50, 22, 40, 42, 26, 42], '#e2574a').l([33, 43, 34, 66]).fm([14, 78, 24, 66, 46, 66, 54, 80, 34, 88], '#a88a6a').m([16, 72, 10, 64]).m([22, 67, 18, 58]).m([30, 65, 29, 55]).m([38, 65, 41, 55]).m([46, 68, 52, 60]).x(47, 77, 1.6).o(54, 80, 2, 2, INK, { piatto: true }).bocca(49, 84, 3, -1); } },
    // spolvera l'albero
    { w: 5, h: 4.6, dove: 'dietro', disegna: (f) => { f.f([64, 97, 68, 54, 80, 54, 84, 97], '#a87a4a').fm([42, 40, 48, 14, 74, 4, 100, 14, 106, 42, 88, 58, 58, 57], V).occhi(68, 32, 5, 15).bocca(76, 46, 5, 1).tizio(26, 97, 54, { c: '#ff9ac1', vestito: true, braccia: 'su' }).l([40, 52, 52, 38]).fm([48, 40, 50, 28, 60, 26, 60, 38], '#fff1b8').m([60, 20, 54, 12]).m([44, 26, 38, 20]); } },
    { w: 5, h: 2.6, dove: 'bordo', moto: 'passeggia', disegna: (f) => { f.fm([30, 40, 60, 24, 130, 24, 160, 40, 150, 48, 40, 48], '#e8b56a').m([34, 52, 60, 58, 90, 52, 124, 59, 156, 52], { c: V2, w: 2.4 }).fm([32, 60, 158, 60, 150, 74, 42, 74], '#e8b56a'); for (let i = 0; i < 5; i++) { const x = 44 + i * 26; f.o(x, 84, 5, 4, INK, { piatto: true }).o(x + 8, 84, 4, 3.4, INK, { piatto: true }).l([x - 3, 88, x - 6, 96]).l([x + 2, 88, x + 3, 96]).l([x + 8, 87, x + 12, 96]).l([x + 11, 82, x + 15, 77]); } } },
    { w: 4.3, h: 3, dove: 'bordo', moto: 'pulsa', disegna: (f) => { for (const [x, c, s] of [[22, '#ffffff', -1], [54, '#ffffff', 1], [86, '#ffffff', -1]] as const) { f.fm([x - 9, 94, x - 13, 66, x - 6, 42, x - 8, 26, x, 14, x + 8, 26, x + 6, 42, x + 13, 66, x + 9, 94], c).l([x - 7, 36, x + 7, 36], { c: '#e2334a', w: 1.6 }).l([x - 6, 42, x + 6, 42], { c: '#e2334a', w: 1.6 }).occhi(x - 4, 24, 2.6, 8).bocca(x, 60, 5, s); } f.t('trema', 121, 16, 8, INK, 40); } },
    { w: 3.4, h: 3.2, dove: 'bordo', disegna: (f) => { f.fm([14, 84, 30, 72, 78, 72, 92, 84, 80, 95, 26, 95], '#d9b26a').fm([36, 72, 34, 44, 50, 32, 66, 44, 68, 72], '#fff8ea').o(50, 32, 11, 10, '#fff8ea').f([48, 34, 40, 38, 49, 40], '#ff9a3c').x(47, 29, 1.6).x(55, 29, 1.6).m([46, 22, 44, 14, 51, 19, 54, 12, 58, 22], { c: '#e2334a', w: 1.8 }).o(26, 86, 6, 7, '#ffffff').o(80, 86, 6, 7, '#ffffff').r(72, 28, 30, 22, '#ffffff').l([88, 50, 90, 72]).t('uova', 87, 38, 7, INK, 26); } },
    { w: 2.6, h: 3, dove: 'bordo', moto: 'salta', disegna: (f) => { f.l([36, 97, 37, 54], { w: 2.4, c: '#8a6a48' }).fm([10, 54, 12, 28, 34, 20, 62, 22, 70, 32, 70, 54], '#e2574a').o(24, 38, 5, 6, '#ffffff', { piatto: true }).x(25, 40, 1.8).o(42, 36, 5, 6, '#ffffff', { piatto: true }).x(41, 38, 1.8).r(16, 47, 40, 4, INK, { piatto: true }).l([70, 30, 80, 18]).f([80, 18, 80, 8, 70, 13], '#ffd84d').t('posta', 40, 4, 7.4, INK, 66); } },
  ],
};

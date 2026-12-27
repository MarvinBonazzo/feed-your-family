import type { Tema } from '../mondo/tipi';
import { INK } from '../mondo/foglio';
import type { P } from '../penna';
import { cono, nuvolona } from './vulcano';

const A2 = '#5aa7d6', R = '#e2574a';
export const ghiaccio: Tema = {
  id: 'ghiaccio', suolo: 'terra', sponde: 0.36, rughe: 1.3, carta: '#f3f8fc', corsia: '#2a3550', copertina: 5,
  terreno(p, n) {
    const c = p.caso;
    // neve: quasi foglio bianco, ombre azzurre fatte di fretta, impronte che non portano da nessuna parte
    for (let i = 0; i < 10; i++) { const x = c.fra(30, n - 300), y = c.fra(40, n - 120), l = c.fra(130, 290), h = c.fra(30, 74); p.colora([[x, y + h * 0.5], [x + l * 0.35, y], [x + l, y + h * 0.35], [x + l * 0.7, y + h]], i % 3 ? '#dcedf8' : '#c8e2f3', { w: 20, fuori: 15, fitto: 0.95, alfa: 0.85, morbido: true }); }
    for (let i = 0; i < 11; i++) { const x = c.fra(60, n - 90), y = c.fra(60, n - 70), r = c.fra(18, 44), pp: P[] = Array.from({ length: 5 }, (_, j) => { const a = j * 1.257 + c.n() * 0.5; return [x + Math.cos(a) * r, y + Math.sin(a) * r * 0.7]; }); p.forma(pp, '#d3ebf7', { w: 4.6, c: '#6f9fc4', fuori: 7, riga: 11 }).linea([[x - r * 0.4, y - r * 0.1], [x + r * 0.2, y - r * 0.35]], { w: 4, c: '#ffffff' }); }
    for (let i = 0; i < 24; i++) { const x = c.fra(30, n - 30), y = c.fra(30, n - 30), r = c.fra(9, 17); for (let j = 0; j < 3; j++) { const a = j * 1.047 + 0.2; p.linea([[x - Math.cos(a) * r, y - Math.sin(a) * r], [x + Math.cos(a) * r, y + Math.sin(a) * r]], { w: 3.8, c: '#8fb9da' }); } }
    for (const [x0, y0] of [[170, 60], [690, 420]] as const) for (let i = 0; i < 9; i++) { const x = x0 + Math.sin(i * 0.7) * 60 + (i % 2) * 24, y = y0 + i * 52; p.forma(p.giro(x, y, 8, 13).slice(0, -1), '#b9d4e8', { w: 4, c: '#7fa3c2', piatto: true }); }
    for (let i = 0; i < 7; i++) { let x = c.fra(80, n - 200), y = c.fra(40, n - 140); const pp: P[] = [[x, y]]; for (let j = 0; j < 4; j++) pp.push([(x += c.fra(14, 42)), (y += c.fra(-20, 32))]); p.linea(pp, { w: 4.4, c: '#7fb0d6' }); }
  },
  cielo(p, w, h) {
    const y = h * 0.655, c = p.caso;
    // l'aurora boreale: tre pennarelli passati di traverso
    for (const [k, col] of [[0, '#c6efd6'], [1, '#cfe0fa'], [2, '#ead3f3']] as const) for (let i = 0; i < 6; i++) { const x = i * 700 + k * 210, yy = 150 + k * 54; p.colora([[x, yy + 40], [x + 220, yy - 50 + c.fra(-20, 20)], [x + 460, yy + 30], [x + 470, yy + 130], [x + 230, yy + 60], [x + 10, yy + 150]], col, { w: 24, alfa: 0.8, fuori: 34, fitto: 0.95, morbido: true }); }
    for (let i = 0; i < 14; i++) {
      const x = (i + 0.5) * (w / 14) + c.fra(-70, 70), l = c.fra(130, 270), a = c.fra(140, 340), k = cono(x, y + 24, l, a, 0.05);
      p.forma(k, i % 2 ? '#d6e4f2' : '#c3d6ea', { w: 9, c: '#56657f', fuori: 18, riga: 22 });
      p.pieno([[x - l * 0.1, y + 24 - a], [x + l * 0.05, y + 24 - a * 0.98], [x + l * 0.32, y + 24 - a * 0.64], [x + l * 0.16, y + 24 - a * 0.7], [x + l * 0.03, y + 24 - a * 0.52], [x - l * 0.12, y + 24 - a * 0.7], [x - l * 0.36, y + 24 - a * 0.62]], '#ffffff');
      p.linea([[x - l * 0.36, y + 24 - a * 0.62], [x - l * 0.12, y + 24 - a * 0.7], [x + l * 0.03, y + 24 - a * 0.52], [x + l * 0.16, y + 24 - a * 0.7], [x + l * 0.32, y + 24 - a * 0.64]], { w: 6, c: '#56657f' });
      if (i % 4 === 1) { p.linea([[x - l * 0.2, y - a * 0.24], [x - l * 0.04, y - a * 0.2]], { w: 7 }).linea([[x + l * 0.08, y - a * 0.2], [x + l * 0.24, y - a * 0.24]], { w: 7 }); const zz: P[] = []; for (let j = 0; j < 7; j++) zz.push([x - 34 + j * 12, y - a * 0.06 + (j % 2 ? -7 : 7)]); p.linea(zz, { w: 6 }); }
      if (i % 4 === 3) p.forma([[x - l * 0.16, y + 20 - a], [x + 2, y - 44 - a], [x + l * 0.14, y + 22 - a]], R, { w: 7, c: '#5a5060', fuori: 6 }).pieno(p.giro(x + 2, y - 50 - a, 14), '#ffffff').tondo(x + 2, y - 50 - a, 14, 14, { w: 6, c: '#5a5060' });
    }
    for (let i = 0; i < 9; i++) nuvolona(p, i * 460 + c.fra(40, 260), c.fra(60, 180), c.fra(150, 260), '#ffffff', { w: 7, c: '#8a9cb8' });
    // il sole ha la sciarpa e il termometro in bocca
    const sx = 2650, sy = 210; p.forma(p.giro(sx, sy, 74).slice(0, -1), '#ffe58a', { w: 9, fuori: 14, riga: 20 }); for (let i = 0; i < 9; i++) { const a = Math.PI + (i / 8) * Math.PI; p.linea([[sx + Math.cos(a) * 96, sy + Math.sin(a) * 96], [sx + Math.cos(a) * 128, sy + Math.sin(a) * 128]], { w: 9, c: '#e8b53c' }); }
    p.pieno(p.giro(sx - 24, sy - 16, 6), INK).pieno(p.giro(sx + 24, sy - 14, 6), INK).linea([[sx + 4, sy + 18], [sx + 74, sy - 2]], { w: 11, c: '#ffffff' }).linea([[sx + 4, sy + 18], [sx + 74, sy - 2]], { w: 5, c: '#d8372f' }).forma([[sx - 72, sy + 40], [sx, sy + 62], [sx + 72, sy + 38], [sx + 66, sy + 78], [sx, sy + 96], [sx - 64, sy + 80]], R, { w: 7, morbido: true });
    p.linea([[0, y + 24], [w, y + 24]], { w: 8, c: '#56657f', trema: 6 });
    for (let i = 0; i < 70; i++) { const x = c.fra(0, w), yy = c.fra(30, 560), r = c.fra(5, 11); p.linea([[x - r, yy], [x + r, yy]], { w: 4, c: '#9cb6d2' }).linea([[x, yy - r], [x, yy + r]], { w: 4, c: '#9cb6d2' }); }
  },
  parole: {
    it: { estate: 'ESTATE|IN ARRIVO', gelati: 'GELATI|CALDI', chiuso: 'CHIUSO|PER FREDDO', freddo: 'UN PO’|FRESCHINO', yeti: 'NON ESISTO', nord: 'NORD|(CREDO)', phon: 'NON|TOCCARE', pesca: 'ZERO PESCI', sci: 'FRENI?' },
    en: { estate: 'SUMMER|COMING SOON', gelati: 'HOT|ICE CREAM', chiuso: 'CLOSED|TOO COLD', freddo: 'A BIT|CHILLY', yeti: 'I’M NOT REAL', nord: 'NORTH|(I THINK)', phon: 'DO NOT|TOUCH', pesca: 'ZERO FISH', sci: 'BRAKES?' },
  },
  gag: [
    // iceberg: sotto l'acqua è un ippopotamo
    { w: 30, h: 26, dove: 'gigante', moto: 'dondola', disegna: (f) => { f.f([34, 46, 46, 16, 58, 24, 70, 6, 88, 46], '#e6f3fb').l([58, 24, 62, 40]).l([70, 6, 74, 30]).m([2, 48, 20, 43, 38, 49, 58, 44, 78, 49, 98, 44, 114, 48], { c: A2, w: 1.8 }).fm([18, 52, 98, 52, 110, 70, 96, 88, 22, 88, 8, 70], '#b9b3cf').occhi(28, 62, 5, 15).fm([8, 72, 10, 62, 0, 66, -2, 80, 12, 84], '#c9c3dc').x(4, 72, 1.6).l([36, 88, 36, 98]).l([48, 89, 48, 98]).l([78, 89, 78, 98]).l([90, 88, 90, 98]); } },
    // montagna che si soffia il naso
    { w: 34, h: 26, dove: 'gigante', moto: 'pulsa', disegna: (f) => { f.f([4, 98, 44, 26, 62, 12, 82, 28, 126, 98], '#c3d6ea').f([44, 26, 62, 12, 82, 28, 74, 38, 64, 30, 54, 40], '#ffffff', { piatto: true }).l([50, 52, 58, 56], { w: 1.4 }).l([72, 56, 80, 52], { w: 1.4 }).o(65, 66, 7, 6, R).fm([44, 74, 56, 68, 74, 68, 88, 75, 80, 90, 66, 82, 50, 90], '#ffffff').m([92, 66, 102, 60]).m([94, 74, 106, 74]).m([40, 66, 30, 60]).m([38, 74, 26, 74]); } },
    // orso polare con ventilatore
    { w: 5, h: 3.8, dove: 'bordo', disegna: (f) => { f.fm([18, 94, 14, 58, 28, 38, 56, 38, 68, 60, 66, 94], '#ffffff').o(44, 28, 17, 15, '#ffffff').o(30, 15, 5, 5, '#ffffff').o(56, 14, 5, 5, '#ffffff').r(34, 22, 9, 6, INK, { piatto: true }).r(47, 22, 9, 6, INK, { piatto: true }).l([32, 24, 58, 24]).o(45, 33, 3, 2.4, INK, { piatto: true }).bocca(46, 38, 4, 1).l([102, 96, 102, 62], { w: 2 }).l([92, 96, 112, 96], { w: 2 }).o(102, 48, 15, 15, '#e6f3fb').l([102, 48, 96, 36]).l([102, 48, 114, 46]).l([102, 48, 98, 60]).m([84, 40, 76, 36, 70, 41]).m([84, 50, 76, 48, 70, 53]).m([52, 60, 64, 68, 72, 60]).f([70, 58, 80, 58, 78, 74, 72, 74], '#ffb24a').l([76, 58, 80, 48], { c: R }); } },
    // pupazzo di neve terrorizzato dal phon
    { w: 4.2, h: 3.8, dove: 'bordo', moto: 'pulsa', disegna: (f) => { f.o(36, 78, 20, 19, '#ffffff').o(36, 48, 15, 14, '#ffffff').o(36, 25, 11, 11, '#ffffff').x(32, 22, 1.8).x(41, 22, 1.8).f([36, 26, 26, 30, 37, 30], '#ff9a3c').o(38, 33, 3, 2.4, INK, { piatto: true }).l([22, 44, 6, 26], { c: '#8a6a48' }).l([50, 44, 62, 22], { c: '#8a6a48' }).x(36, 46, 1.4).x(36, 54, 1.4).f([84, 52, 104, 48, 106, 66, 86, 66], '#ff9ac1').f([96, 66, 106, 66, 104, 84, 97, 84], '#ff9ac1').m([80, 54, 70, 52, 62, 56], { c: R }).m([80, 62, 70, 62, 62, 66], { c: R }).t('phon', 92, 30, 7.4, INK, 40); } },
    // yeti che fa le bolle
    { w: 4.6, h: 5, dove: 'dietro', disegna: (f) => { f.fm([20, 96, 14, 52, 24, 22, 46, 10, 68, 24, 76, 54, 70, 96], '#eaf1f8').occhi(38, 34, 5, 15).fm([32, 48, 46, 44, 60, 49, 54, 58, 38, 58], '#b9cfe4').l([40, 52, 40, 56]).l([50, 52, 50, 56]).m([16, 60, 6, 74, 14, 84]).m([74, 58, 88, 50, 86, 36]).l([82, 40, 84, 22]).o(86, 14, 7, 7).o(96, 30, 4, 4).o(74, 6, 3.4, 3.4).l([26, 70, 30, 78]).l([60, 72, 56, 80]).l([42, 76, 44, 84]).r(2, 78, 26, 14, '#ffffff').t('yeti', 15, 85, 5.6, INK, 22); } },
    // pinguini in fila per il gelato caldo
    { w: 6, h: 3.2, dove: 'bordo', moto: 'salta', disegna: (f) => { for (const [x, s] of [[20, 1], [46, 0.86], [70, 1.08]] as const) f.fm([x - 10 * s, 94, x - 11 * s, 94 - 34 * s, x, 94 - 56 * s, x + 11 * s, 94 - 34 * s, x + 10 * s, 94], '#3c3946').fm([x - 6 * s, 92, x - 6 * s, 94 - 26 * s, x, 94 - 36 * s, x + 6 * s, 94 - 26 * s, x + 6 * s, 92], '#ffffff', { piatto: true }).o(x - 3.6, 94 - 44 * s, 2.6, 2.6, '#ffffff', { piatto: true }).x(x - 3, 94 - 44 * s, 1.1).o(x + 3.6, 94 - 44 * s, 2.6, 2.6, '#ffffff', { piatto: true }).x(x + 4, 94 - 43 * s, 1.1).f([x - 3, 94 - 39 * s, x + 3, 94 - 39 * s, x, 94 - 34 * s], '#ff9a3c'); f.r(100, 48, 60, 46, '#ffd0c4').f([94, 48, 104, 22, 156, 22, 166, 48], R).t('gelati', 130, 70, 11, INK, 54).m([112, 18, 108, 10, 114, 2]).m([130, 18, 126, 10, 132, 2]).m([148, 18, 144, 10, 150, 2]); } },
    // pesca sul ghiaccio al contrario: il pesce pesca il pescatore
    { w: 5, h: 3.6, dove: 'bordo', disegna: (f) => { f.fm([64, 92, 74, 84, 110, 84, 120, 93, 92, 98], '#7fb0d6').fm([80, 86, 78, 60, 92, 46, 106, 60, 104, 86], '#8fce9a').o(86, 60, 4, 4, '#ffffff', { piatto: true }).x(85, 61, 1.5).o(97, 60, 4, 4, '#ffffff', { piatto: true }).x(96, 61, 1.5).bocca(91, 70, 5, 1).f([80, 50, 84, 38, 100, 38, 104, 50], '#c9a56a').m([78, 72, 62, 58, 34, 14], { w: 1.8, c: '#8a6a48' }).l([34, 14, 30, 34]).tizio(30, 80, 46, { c: '#6f8fe0', braccia: 'largo', su: -1 }).l([18, 86, 14, 92]).l([42, 86, 46, 92]).t('pesca', 120, 24, 7.4, INK, 44); } },
    { w: 3, h: 3.4, dove: 'bordo', moto: 'dondola', disegna: (f) => { f.l([44, 98, 43, 48], { w: 1.8 }).f([6, 12, 82, 8, 84, 46, 6, 50], '#fff1a8').t('estate', 44, 28, 12, INK, 70).l([12, 50, 13, 58]).l([28, 50, 28, 62]).l([48, 49, 48, 57]).l([66, 48, 67, 60]); } },
    // tricheco dal dentista
    { w: 5.6, h: 3.8, dove: 'dietro', disegna: (f) => { f.fm([10, 94, 20, 62, 46, 44, 74, 52, 92, 76, 116, 92], '#b98f7a').o(50, 42, 18, 16, '#b98f7a').x(44, 36, 2).x(58, 36, 2).fm([36, 46, 50, 42, 64, 46, 58, 56, 42, 56], '#e6cbb8').l([44, 56, 43, 74, 47, 56], { w: 1.8 }).l([54, 56, 55, 74, 58, 56], { w: 1.8 }).tizio(100, 94, 62, { c: '#ffffff', vestito: true, braccia: 'largo', su: 1 }).l([84, 58, 66, 64]).o(63, 65, 4, 4, '#a8dcea').o(100, 31, 4, 4, '#ffffff').segno('?', 24, 26, 14); } },
    { w: 3, h: 3.2, dove: 'bordo', moto: 'pulsa', disegna: (f) => { f.f([18, 94, 14, 34, 30, 14, 62, 16, 72, 40, 68, 95], '#d3ebf7').f([30, 14, 34, 36, 14, 34], null).l([34, 36, 62, 16]).l([34, 36, 36, 94]).tizio(46, 88, 40, { c: '#ffb24a', su: -1, braccia: 'giu' }).t('freddo', 44, 4, 7, INK, 60); } },
    // sci che scendono da soli, lo sciatore dietro
    { w: 6, h: 3.4, dove: 'bordo', moto: 'passeggia', disegna: (f) => { f.l([4, 60, 170, 92], { w: 1.6, c: '#7fa3c2' }).m([112, 76, 150, 83, 164, 82], { w: 2, c: R }).m([108, 82, 146, 89, 160, 88], { w: 2, c: R }).l([128, 72, 126, 62]).l([140, 74, 139, 64]).tizio(44, 68, 50, { c: '#8fce7a', braccia: 'su', su: -1 }).m([70, 50, 80, 52]).m([70, 58, 82, 61]).t('sci', 94, 34, 11).f([32, 24, 44, 6, 55, 24], '#ffd84d'); } },
    // igloo col camino e l'antenna
    { w: 6, h: 4, dove: 'dietro', disegna: (f) => { f.fm([10, 92, 18, 54, 50, 34, 86, 54, 96, 92], '#ffffff').l([16, 72, 90, 72]).l([26, 54, 78, 54]).l([44, 54, 44, 72]).l([64, 54, 64, 72]).l([30, 72, 30, 90]).fm([44, 92, 46, 72, 60, 72, 62, 92], '#5a6480').f([68, 40, 68, 18, 80, 18, 80, 48], R).m([74, 14, 68, 4, 78, -2], { c: '#9a95a5' }).l([30, 46, 26, 16]).l([16, 18, 36, 14]).l([18, 26, 36, 22]).r(100, 56, 38, 22, '#ffffff').l([118, 78, 119, 94]).t('chiuso', 119, 66, 7, INK, 34); } },
    { w: 2.4, h: 3, dove: 'bordo', moto: 'salta', disegna: (f) => { f.fm([22, 80, 18, 52, 38, 36, 60, 52, 56, 80], '#fff1d8').f([18, 48, 24, 22, 54, 22, 60, 48], R).o(39, 16, 7, 7, '#ffffff').l([18, 48, 60, 48], { w: 2.4 }).occhi(32, 58, 4.4, 13).l([30, 70, 34, 73, 38, 69, 42, 73, 46, 70]).l([30, 80, 24, 96, 16, 96]).l([48, 80, 52, 96, 60, 96]).l([12, 56, 6, 62]).l([10, 66, 3, 70]).l([66, 56, 72, 62]).l([68, 66, 75, 70]); } },
    // la foca palleggia col mondo
    { w: 4, h: 3.8, dove: 'bordo', moto: 'dondola', disegna: (f) => { f.fm([8, 92, 30, 74, 48, 56, 58, 40, 72, 42, 72, 56, 66, 84, 80, 94, 40, 96], '#8a93a8').fm([8, 92, 0, 80, 14, 82], '#8a93a8').x(64, 46, 2).o(74, 46, 3, 2.6, INK, { piatto: true }).m([70, 51, 80, 54]).m([70, 53, 78, 58]).o(74, 24, 17, 17, '#8fc7ee').fm([64, 16, 74, 12, 80, 20, 70, 26], '#8fce7a').fm([74, 30, 84, 28, 84, 36, 76, 38], '#8fce7a').m([52, 82, 44, 92, 56, 94]); } },
    { w: 3.6, h: 3.2, dove: 'bordo', disegna: (f) => { f.f([20, 60, 84, 60, 80, 74, 24, 74], '#c98a5a').m([12, 82, 24, 86, 80, 86, 96, 80, 98, 70], { w: 2.2, c: '#8a6a48' }).l([34, 74, 32, 86]).l([72, 74, 73, 86]).fm([42, 60, 40, 38, 52, 26, 66, 36, 68, 60], '#d9a066').fm([42, 34, 34, 28, 34, 44, 42, 44], '#8a5a3a').fm([64, 34, 73, 30, 74, 46, 66, 46], '#8a5a3a').x(49, 40, 1.8).x(59, 40, 1.8).o(54, 47, 3.4, 2.6, INK, { piatto: true }).tizio(108, 96, 40, { c: '#6f8fe0', su: -1 }).l([98, 78, 84, 70]).t('nord', 34, 14, 8.4, INK, 50); } },
    { w: 2.2, h: 3, dove: 'aria', moto: 'gira', disegna: (f) => { for (let i = 0; i < 6; i++) { const a = i * 1.047, x = Math.cos(a), y = Math.sin(a); f.l([36 + x * 12, 50 + y * 12, 36 + x * 33, 50 + y * 33], { c: A2, w: 1.8 }).l([36 + x * 25 - y * 7, 50 + y * 25 + x * 7, 36 + x * 21, 50 + y * 21, 36 + x * 25 + y * 7, 50 + y * 25 - x * 7], { c: A2 }); } f.o(36, 50, 13, 13, '#ffffff').occhi(31, 48, 3.4, 10).bocca(36, 56, 3.4, -1); } },
    // mammut nel cubetto, col cartello
    { w: 5, h: 4.4, dove: 'dietro', disegna: (f) => { f.f([10, 94, 12, 24, 30, 10, 100, 12, 102, 82, 84, 96], '#d3ebf7').f([12, 24, 82, 26, 84, 96], null).l([82, 26, 100, 12]).fm([24, 84, 24, 52, 40, 38, 62, 42, 74, 58, 72, 84, 62, 84, 60, 72, 38, 72, 36, 84], '#a8805e').occhi(56, 52, 3, 9).m([70, 58, 78, 66, 74, 78, 68, 78], { w: 2.4, c: '#a8805e' }).m([66, 64, 74, 72, 80, 68]).l([34, 30, 26, 40]).l([92, 30, 92, 50]); } },
  ],
};

import type { Tema } from '../mondo/tipi';
import { INK } from '../mondo/foglio';
import { nuvolona } from './vulcano';

const N = '#e8eef6', G = '#ffd84d', R = '#e2574a', A = '#8fc7ee';
export const cielo: Tema = {
  id: 'cielo', suolo: 'nuvole', sponde: 0.16, rughe: 1.9, carta: '#eff5fb', corsia: '#2c3350', aria: '#dae6fa', piana: '#eef3fb', zone: ['#f8cfe0', '#cbdcfb', '#fde6b4'], copertina: 0,
  terreno(p, n) {
    const c = p.caso;
    // un mare di nuvole: riccioli dappertutto, e qualche buco da cui si vede il blu
    for (let i = 0; i < 8; i++) { const x = c.fra(40, n - 240), y = c.fra(40, n - 140), l = c.fra(110, 220), h = c.fra(46, 96); p.colora([[x, y + h * 0.5], [x + l * 0.3, y], [x + l, y + h * 0.3], [x + l * 0.75, y + h], [x + l * 0.2, y + h * 0.9]], i % 3 ? '#d3e6f6' : '#fbe0ea', { w: 20, fuori: 15, fitto: 0.95, alfa: 0.85, morbido: true }); }
    for (let i = 0; i < 40; i++) {
      const x = c.fra(20, n - 150), y = c.fra(40, n - 20), l = c.fra(60, 140), k = c.int(2, 4);
      for (let j = 0; j < k; j++) p.arco(x + (j + 0.5) * (l / k), y, (l / k) * 0.54, (l / k) * c.fra(0.42, 0.66), Math.PI * 1.02, Math.PI * 1.98, { w: 4.8, c: '#93a6c4' });
      if (c.si(0.35)) p.arco(x + l * 0.5, y + 8, l * 0.12, l * 0.1, 0, 4.6, { w: 4, c: '#a9b8d0' });
    }
    for (let i = 0; i < 10; i++) { const x = c.fra(30, n - 50), y = c.fra(30, n - 30); p.linea([[x, y], [x + 8, y + 9], [x + 17, y]], { w: 4.4, c: '#7f8dab' }); }
  },
  cielo(p, w, h) {
    const y = h * 0.655, c = p.caso;
    for (let i = 0; i < 8; i++) p.colora([[i * 530, 200 + c.fra(-60, 60)], [i * 530 + 390, 170 + c.fra(-50, 50)], [i * 530 + 420, 430], [i * 530 + 20, 470]], i % 2 ? '#cfe4f8' : '#e6dcf6', { w: 30, alfa: 0.75, fuori: 44, fitto: 0.95 });
    // un arcobaleno a cui mancava un colore
    for (const [k, col] of [[0, '#f2a59c'], [1, '#ffcf92'], [2, '#fff0a0'], [4, '#a9d3f0'], [5, '#cdb4ea']] as const) p.arco(900, y + 40, 420 - k * 26, 440 - k * 26, 3.2, 6.2, { w: 22, c: col, alfa: 0.9 });
    // castelli di nuvole a piani
    for (let r = 0; r < 3; r++) for (let i = 0; i < 9; i++) { const x = (i + 0.5) * (w / 9) + (r % 2) * 200 + c.fra(-60, 60); nuvolona(p, x, y + 26 - r * 62 - (r === 2 ? c.fra(0, 130) : 0), c.fra(300, 520) * (1 - r * 0.2), r === 0 ? '#ffffff' : r === 1 ? N : '#dfe7f2', { w: 8, c: '#7f8dab' }); }
    p.forma([[2440, y - 120], [2436, y - 250], [2468, y - 250], [2470, y - 224], [2496, y - 224], [2498, y - 252], [2528, y - 252], [2530, y - 118]], '#f1e2f6', { w: 8, c: '#7a6a90' }).forma([[2452, y - 250], [2482, y - 316], [2512, y - 252]], '#d889c9', { w: 7, c: '#7a6a90' }).linea([[2482, y - 316], [2482, y - 356], [2514, y - 344], [2483, y - 334]], { w: 6, c: '#7a6a90' });
    // il temporale in castigo nell'angolo
    nuvolona(p, 3450, 250, 330, '#a9b0c4', { w: 9, c: '#5a6078' }); p.linea([[3390, 210], [3420, 220]], { w: 8 }).linea([[3466, 220], [3496, 208]], { w: 8 }).arco(3444, 246, 18, 11, 3.3, 6.1, { w: 7 }); p.forma([[3440, 286], [3410, 340], [3436, 338], [3416, 392], [3474, 322], [3448, 322], [3470, 284]], G, { w: 7, c: '#8a6a1d' });
    const sx = 1850, sy = 150; p.forma(p.giro(sx, sy, 88).slice(0, -1), G, { w: 9, fuori: 14, riga: 20 }); for (let i = 0; i < 13; i++) { const a = (i / 13) * 6.283; p.linea([[sx + Math.cos(a) * 110, sy + Math.sin(a) * 110], [sx + Math.cos(a) * 150, sy + Math.sin(a) * 150]], { w: 9, c: '#e8a51d' }); }
    p.arco(sx - 28, sy - 8, 14, 10, 3.2, 6.2, { w: 7 }).arco(sx + 28, sy - 8, 14, 10, 3.2, 6.2, { w: 7 }).morbida([[sx - 36, sy + 24], [sx, sy + 46], [sx + 38, sy + 22]], { w: 7 });
    for (let i = 0; i < 34; i++) { const x = c.fra(0, w), yy = c.fra(60, 480); p.linea([[x, yy], [x + 7, yy + 9], [x + 15, yy]], { w: 5, c: '#8a95b0' }); }
  },
  parole: {
    it: { piano: 'PIANO|812', vietato: 'NON|CALPESTARE|LE NUVOLE', ritardo: 'RITARDO:|3 ANNI', turno: 'FUORI|SERVIZIO', giu: 'TERRA|(LAGGIÙ)', angelo: 'ARPA USATA|COME NUOVA', pioggia: 'PIOGGIA|A PAGAMENTO', bucato: 'ERA PULITO', su: 'PIÙ SU?' },
    en: { piano: 'FLOOR|812', vietato: 'KEEP OFF|THE CLOUDS', ritardo: 'DELAYED|3 YEARS', turno: 'OUT OF|ORDER', giu: 'GROUND|(WAY DOWN)', angelo: 'USED HARP|LIKE NEW', pioggia: 'PAY PER|RAIN', bucato: 'IT WAS CLEAN', su: 'UP MORE?' },
  },
  gag: [
    // nuvola culturista
    { w: 32, h: 22, dove: 'gigante', moto: 'pulsa', disegna: (f) => { f.nuvola(72, 66, 96, '#ffffff').occhi(62, 46, 6, 20).bocca(73, 60, 8, 1).fm([26, 62, 10, 58, 8, 34, 20, 30, 24, 40, 34, 46], '#ffffff').fm([118, 62, 136, 58, 138, 32, 126, 28, 121, 40, 110, 46], '#ffffff').m([10, 48, 18, 42, 22, 50]).m([124, 50, 128, 41, 136, 47]).l([4, 28, 26, 24], { w: 2.4 }).l([120, 24, 142, 28], { w: 2.4 }).o(4, 28, 5, 8, '#6d6876').o(26, 24, 5, 8, '#6d6876').l([56, 72, 58, 90]).l([84, 72, 84, 90]).o(56, 92, 8, 4, R).o(88, 92, 8, 4, R); } },
    // ascensore per le nuvole
    { w: 22, h: 30, dove: 'gigante', disegna: (f) => { f.l([28, -4, 28, 60], { w: 1.4 }).l([44, -4, 44, 60], { w: 1.4 }).r(16, 36, 42, 50, '#e6e1ea').l([37, 38, 37, 86]).occhi(26, 52, 4, 20).bocca(37, 72, 6, -1).r(16, 24, 42, 12, INK, { piatto: true }).r(4, 88, 64, 8, '#cfd6e2').t('piano', 60, 8, 7, INK, 26); } },
    // aereo di carta col pilota
    { w: 5, h: 3, dove: 'aria', moto: 'dondola', disegna: (f) => { f.f([4, 40, 150, 28, 60, 62], '#ffffff').f([60, 62, 150, 28, 72, 82], '#dfe7f2').l([4, 40, 60, 62, 72, 82]).tizio(66, 48, 36, { su: 1, braccia: 'su' }).f([54, 20, 58, 12, 74, 12, 78, 20], '#c98a5a').m([20, 24, 8, 20]).m([18, 32, 2, 30]); } },
    // la cicogna ha sbagliato consegna
    { w: 5, h: 4, dove: 'aria', moto: 'salta', disegna: (f) => { f.fm([26, 44, 44, 32, 72, 34, 82, 44, 66, 54, 38, 54], '#ffffff').m([78, 40, 92, 28, 90, 18], { w: 2 }).o(90, 14, 7, 6, '#ffffff').f([96, 12, 118, 18, 96, 17], '#ff8a3a').x(92, 13, 1.5).m([44, 36, 34, 14, 14, 6]).m([56, 34, 54, 12, 40, 0]).l([28, 48, 10, 54]).l([28, 52, 12, 60]).f([106, 20, 98, 54, 122, 54, 112, 20], '#ff9ac1').r(94, 52, 32, 28, '#a8dcea').occhi(103, 64, 3.6, 12).l([100, 80, 96, 90]).l([118, 80, 122, 90]).m([94, 62, 84, 58]); } },
    // nuvola che stende sé stessa
    { w: 6, h: 3.6, dove: 'bordo', moto: 'dondola', disegna: (f) => { f.l([8, 98, 8, 16], { w: 1.8 }).l([158, 98, 158, 16], { w: 1.8 }).m([8, 20, 82, 34, 158, 20]).nuvola(48, 64, 50, '#ffffff').l([34, 26, 34, 42], { c: R, w: 2 }).l([60, 28, 60, 42], { c: R, w: 2 }).occhi(40, 50, 3.4, 11).bocca(46, 59, 4, -1).f([92, 32, 122, 30, 120, 62, 94, 64], '#ffe38a').x(102, 44, 2).x(112, 50, 2.6).x(100, 56, 1.8).t('bucato', 107, 76, 7, INK, 48); } },
    { w: 3.2, h: 3.6, dove: 'bordo', moto: 'dondola', disegna: (f) => { f.l([42, 98, 42, 56], { w: 1.8 }).f([6, 8, 80, 4, 82, 54, 6, 58], '#d8f0c8').t('vietato', 44, 20, 11, INK, 68).nuvola(42, 98, 50, '#ffffff'); } },
    // semaforo per uccelli
    { w: 4.4, h: 4.2, dove: 'bordo', disegna: (f) => { f.l([24, 98, 24, 60], { w: 2 }).r(12, 12, 24, 50, '#5a5a66').o(24, 21, 6, 6, R).o(24, 37, 6, 6, '#6d6876').o(24, 53, 6, 6, '#6d6876').m([44, 34, 86, 30, 104, 36]); for (const [x, y] of [[56, 24], [74, 22], [92, 26]] as const) f.o(x, y, 7, 7, '#ffffff').f([x - 7, y - 1, x - 13, y + 1, x - 7, y + 3], '#ff9a3c').x(x - 2, y - 2, 1.4).l([x, y + 7, x, y + 11]); f.segno('...', 74, 6, 12); } },
    // angelo di vedetta con l'arpa in vendita
    { w: 4.6, h: 4, dove: 'bordo', disegna: (f) => { f.nuvola(56, 92, 96, '#ffffff').tizio(40, 80, 60, { c: '#ffffff', vestito: true, su: -1 }).o(40, 14, 10, 3, null, { c: '#e8b53c', w: 1.6 }).fm([32, 44, 14, 30, 10, 46, 20, 58, 32, 56], '#ffffff').fm([70, 80, 72, 34, 86, 28, 94, 44, 92, 80], null, { w: 2, c: '#e8a51d' }).l([76, 40, 76, 78]).l([82, 38, 82, 78]).l([88, 42, 88, 78]).t('angelo', 84, 10, 7, INK, 50); } },
    // mongolfiera a forma di salsiccia bucata
    { w: 7, h: 6, dove: 'dietro', moto: 'dondola', disegna: (f) => { f.fm([8, 34, 14, 14, 50, 6, 92, 10, 106, 26, 98, 44, 56, 50, 18, 48], '#e59a7a').m([22, 24, 50, 18, 86, 22]).l([30, 49, 44, 72]).l([82, 48, 70, 72]).r(42, 72, 30, 18, '#c98a5a').tizio(56, 82, 30, { su: -1, braccia: 'su' }).r(70, 18, 12, 9, '#fff1d8').l([72, 18, 74, 27]).m([108, 22, 116, 16, 112, 8]).m([110, 30, 118, 30]); } },
    { w: 4, h: 4, dove: 'bordo', moto: 'pulsa', disegna: (f) => { f.nuvola(50, 40, 78, '#c3cbdc').occhi(40, 26, 4.6, 16).bocca(48, 36, 5, -1).r(72, 44, 14, 18, '#ffffff').l([76, 48, 82, 48]).x(79, 56, 2.4, R).t('pioggia', 48, 88, 8, INK, 80); for (const [x, y] of [[26, 52], [42, 58], [56, 52]] as const) f.m([x, y, x - 4, y + 9, x + 3, y + 9, x, y], { c: '#5aa7d6' }); } },
    // fulmine in pausa
    { w: 3.9, h: 4, dove: 'bordo', disegna: (f) => { f.f([40, 14, 18, 54, 34, 52, 24, 84, 62, 40, 44, 42, 56, 12], G).occhi(36, 32, 3.8, 11).bocca(38, 46, 4, -1).l([24, 84, 20, 96]).l([34, 72, 38, 96]).l([56, 46, 66, 54]).f([64, 48, 74, 48, 72, 62, 66, 62], '#ffffff').m([68, 44, 66, 38, 71, 33]).t('turno', 78, 16, 7.4, INK, 34); } },
    // vicino di casa affacciato dalla nuvola
    { w: 5, h: 4, dove: 'dietro', disegna: (f) => { f.nuvola(62, 80, 112, '#ffffff').r(44, 36, 34, 34, '#a8dcea').f([38, 36, 61, 14, 84, 36], R).tizio(60, 82, 38, { c: '#ffb24a', su: -1, braccia: 'largo' }).r(38, 62, 46, 10, '#d8604a').m([44, 60, 42, 50]).m([50, 60, 52, 51]).o(42, 48, 3, 3, '#ff9ac1').o(53, 49, 3, 3, G).segno('!?', 100, 26, 15); } },
    // paracadutista col tostapane
    { w: 3.6, h: 4.6, dove: 'aria', moto: 'dondola', disegna: (f) => { f.fm([6, 36, 14, 12, 40, 2, 66, 12, 74, 36, 58, 30, 40, 36, 22, 30], '#8fce7a').l([8, 36, 34, 66]).l([72, 36, 48, 66]).l([40, 36, 41, 64]).r(28, 66, 28, 20, '#c3cbdc').r(33, 56, 8, 10, '#e0a95f').r(44, 54, 8, 12, '#e0a95f').x(36, 76, 1.8).x(48, 76, 1.8).bocca(42, 81, 4, -1).l([56, 80, 66, 88, 62, 96]); } },
    // elefante appeso ai palloncini
    { w: 7, h: 6.4, dove: 'dietro', moto: 'dondola', disegna: (f) => { for (const [x, y, c] of [[30, 14, R], [46, 6, G], [62, 14, A], [76, 24, '#d889c9']] as const) f.o(x, y, 9, 11, c).l([x, y + 11, 52, 50]); f.fm([24, 80, 26, 58, 48, 50, 74, 54, 84, 70, 82, 84], '#b3b0bd').l([34, 80, 34, 94, 42, 94, 42, 81]).l([68, 82, 68, 95, 76, 95, 77, 82]).fm([22, 58, 10, 62, 8, 76, 20, 82, 28, 72], '#b3b0bd').m([12, 74, 4, 86, 10, 94], { w: 2.4, c: '#8a8794' }).x(16, 68, 1.8).fm([28, 58, 38, 60, 38, 76, 28, 78, 24, 68], '#cfccd6').m([84, 72, 92, 78]); } },
    { w: 3.4, h: 3.2, dove: 'bordo', moto: 'fermo', disegna: (f) => { f.l([50, 98, 50, 50], { w: 1.8 }).f([8, 16, 82, 14, 96, 30, 82, 48, 8, 48], '#ffffff').t('giu', 46, 28, 9, INK, 62).l([50, 66, 50, 90, 44, 82]).l([50, 90, 56, 82]).nuvola(50, 100, 50, '#ffffff'); } },
    // passeggeri che aspettano l'aereo
    { w: 6, h: 3.6, dove: 'bordo', disegna: (f) => { f.nuvola(86, 96, 150, '#ffffff').l([40, 74, 124, 74], { w: 2 }).l([44, 74, 42, 90]).l([120, 74, 122, 90]).tizio(56, 88, 52, { c: '#6f8fe0', su: -1 }).tizio(82, 88, 48, { c: '#8fce7a', su: 0.2 }).tizio(106, 88, 52, { c: '#ff9ac1', su: -1 }).m([48, 46, 44, 62, 50, 74], { c: '#cfccd6', w: 1.6 }).m([64, 46, 68, 62, 62, 74], { c: '#cfccd6', w: 1.6 }).r(120, 14, 44, 26, INK, { piatto: true }).t('ritardo', 142, 24, 8, '#ffb52e', 38); } },
    { w: 4, h: 5, dove: 'dietro', disegna: (f) => { f.l([20, 98, 24, 4], { w: 2, c: '#8a6a48' }).l([44, 98, 42, 4], { w: 2, c: '#8a6a48' }); for (let i = 0; i < 8; i++) f.l([21, 14 + i * 11, 43, 13 + i * 11], { w: 1.6, c: '#8a6a48' }); f.tizio(32, 62, 32, { c: R, braccia: 'su', su: -1 }).t('su', 64, 40, 8, INK, 30); } },
  ],
};

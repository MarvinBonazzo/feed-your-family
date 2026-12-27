/** C'è tutto quello che ci deve essere, nelle due lingue, e niente di quello che non ci deve essere più. */
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { describe, expect, test } from 'vitest';
import { it as ita } from '../../src/testi/it';
import { en } from '../../src/testi/en';
import { COMBO, GESTI, TIPI, type Famiglia } from '../../src/gioco/regole';
import { FUSI, GRADI, POTERI } from '../../src/gioco/poteri';
import { CORSE, LIVELLI, ROBA, type Ambiente } from '../../src/gioco/livelli';
import { CAPI, PARTI } from '../../src/vista/vestiti';
import { TUTTE_LE_ACROBAZIE } from '../../src/vista/uccello';
import { TEMI } from '../../src/vista/temi';
import { lettura } from '../../src/app/pensieri';
import { STRATI, mistura, type Umore } from '../../src/audio/suono';
import tempi from '../../src/audio/tempi.json';

const righe = (o: unknown, dove = ''): [string, string][] => (typeof o === 'string' ? [[dove, o]] : Object.entries(o as object).flatMap(([k, v]) => righe(v, dove ? `${dove}.${k}` : k)));
describe('quantità', () => {
  const di = (f: Famiglia): number => Object.values(TIPI).filter((t) => t.fam === f).length;
  test('minime', () => {
    const conta = { calamità: [di('calamita'), 18], animali: [di('animale'), 15], naturali: [di('natura'), 15], oggetti: [di('oggetto'), 12], persone: [di('persona'), 8], acrobazie: [TUTTE_LE_ACROBAZIE.length, 10], poteri: [POTERI.length, 16], gradi: [GRADI, 3], combinazioni: [FUSI.length, 5], combo: [COMBO.length, 20], battute: [righe(ita.battute).length, 60], accessori: [CAPI.length, 60], livelli: [LIVELLI.length, 6] };
    console.log('quantità: ' + Object.entries(conta).map(([k, [n]]) => `${n} ${k}`).join(', '));
    for (const [k, [n, min]] of Object.entries(conta)) expect(n, k).toBeGreaterThanOrEqual(min);
    for (const l of LIVELLI) expect(TEMI[l.id as Ambiente].gag.length, `gag di ${l.id}`).toBeGreaterThanOrEqual(15);
  });
  test('ogni cosa del catalogo si incontra in almeno un ambiente', () => {
    const viste = new Set(Object.values(ROBA).flatMap((r) => [...r.calamita, ...[r.animali, r.natura, r.oggetti, r.persone].flatMap((v) => v.map(([t]) => t))]));
    expect(Object.keys(TIPI).filter((t) => !viste.has(t as never))).toEqual([]);
  });
  test('negozio: ogni accessorio ha nome nelle due lingue, prezzo e posto', () => {
    expect(new Set(CAPI.map((c) => c.id)).size).toBe(CAPI.length);
    for (const c of CAPI) { expect(c.it && c.en, c.id).toBeTruthy(); expect(c.prezzo, c.id).toBeGreaterThan(0); expect(PARTI).toContain(c.parte); }
    for (const p of PARTI) expect(CAPI.some((c) => c.parte === p), p).toBe(true);
  });
});
describe('testi', () => {
  const a = new Map(righe(ita)), b = new Map(righe(en));
  test('le due lingue hanno le stesse voci, nessuna vuota, con gli stessi valori da riempire', () => {
    expect([...b.keys()].sort()).toEqual([...a.keys()].sort());
    const segni = (s: string): string => (s.match(/\{\w+\}/g) ?? []).sort().join();
    for (const [k, s] of a) { expect(s.trim(), k).not.toBe(''); expect(b.get(k)!.trim(), k).not.toBe(''); expect(segni(b.get(k)!), k).toBe(segni(s)); }
    // tradotti davvero: uguali restano solo nomi, sigle e parole che non cambiano
    expect([...a].filter(([k, s]) => s === b.get(k) && s.length > 12).map(([k]) => k)).toEqual(['titolo']);
  });
  test('tutto quello che il gioco nomina ha un testo', () => {
    for (const t of [ita, en]) {
      for (const c of COMBO) expect(t.combo[c.id], c.id).toBeTruthy(); expect(Object.keys(t.combo)).toHaveLength(COMBO.length);
      for (const p of [...POTERI, ...FUSI]) expect(t.poteri[p]?.length, p).toBe(2);
      for (const g of Object.keys(GESTI)) expect(t.gesti[g as keyof typeof GESTI], g).toBeTruthy();
      for (const c of CORSE) expect(t.corse[c]?.length, c).toBe(2);
      for (const p of PARTI) expect(t.negozio.parti[p], p).toBeTruthy();
    }
  });
  test('almeno sessanta battute, tutte diverse, brevi quanto basta per due righe', () => {
    for (const t of [ita, en]) {
      const v = righe({ ...t.battute, ...t.momenti }).map(([, s]) => s);
      expect(righe(t.battute).length).toBeGreaterThanOrEqual(60); expect(new Set(v).size).toBe(v.length);
      for (const s of v) { expect(s.length, s).toBeLessThanOrEqual(96); expect(lettura(s)).toBeLessThan(7); expect(s, s).not.toMatch(/!|\.\.\.|…/); }
    }
  });
  test('i disegni dello sfondo parlano le due lingue', () => { for (const l of LIVELLI) { const p = TEMI[l.id as Ambiente].parole; expect(Object.keys(p.en).sort()).toEqual(Object.keys(p.it).sort()); for (const s of [...Object.values(p.it), ...Object.values(p.en)]) expect(s.trim()).not.toBe(''); } });
});
describe('musica', () => {
  const u = (o: Partial<Umore> = {}): Umore => ({ combo: 0, vita: 1, sospeso: false, nido: false, finale: 0, ...o }), i = (n: (typeof STRATI)[number]): number => STRATI.indexOf(n);
  test('più combo, più strati; poca vita svuota e fa entrare il cuore; il nido ha la sua', () => {
    const quanti = (v: number[]): number => v.filter((x) => x > 0.05).length, scala = [0, 0.15, 0.4, 0.7, 1].map((c) => quanti(mistura(u({ combo: c }), false)));
    for (let k = 1; k < scala.length; k++) expect(scala[k]).toBeGreaterThanOrEqual(scala[k - 1]); expect(scala.at(-1)! - scala[0]).toBeGreaterThanOrEqual(3);
    const calmo = mistura(u({ combo: 0.6 }), false), paura = mistura(u({ combo: 0.6, vita: 0.15 }), false); expect(calmo[i('tensione')]).toBe(0); expect(paura[i('tensione')]).toBe(1); expect(paura[i('ritmo')]).toBeLessThan(calmo[i('ritmo')]);
    expect(quanti(mistura(u({ combo: 1 }), true))).toBeLessThanOrEqual(2); expect(mistura(u({ nido: true }), false)[i('nido')]).toBe(1); expect(mistura(u({ finale: 1 }), false)[i('tema')]).toBeGreaterThan(0.5); expect(mistura(u({ sospeso: true, combo: 1 }), false)[i('ritmo')]).toBe(0);
  });
  test('ogni ambiente ha il suo brano: otto strati lunghi uguali, un numero intero di battute', () => {
    const T = tempi as Record<string, { giro: number; bpm: number; battute: number; strati: number }>;
    for (const l of LIVELLI) { const x = T[l.id]; expect(x.strati).toBe(STRATI.length); expect((x.giro * x.bpm) / 240).toBeCloseTo(x.battute, 3); const peso = Array.from({ length: x.strati }, (_, k) => existsSync(`public/audio/musica/${l.id}${k}.mp3`)); expect(peso.every(Boolean), l.id).toBe(true); }
    expect(new Set(LIVELLI.map((l) => `${T[l.id].bpm}/${T[l.id].giro}`)).size).toBeGreaterThanOrEqual(4);
  });
});
describe('niente di vecchio, niente senza firma', () => {
  const file = execFileSync('git', ['ls-files', '-co', '--exclude-standard'], { encoding: 'utf8' }).split('\n').filter((f) => f && existsSync(f));
  test('nessun titolo, testo o comando della versione 1', () => {
    // qui il vecchio nome serve: per ritrovare i dati di chi giocava prima, per rinominare il repository, per raccontare cosa è cambiato
    const lecito = /^(src\/app\/memoria\.ts|strumenti\/pubblica\.mjs|PUBBLICA\.bat|CONSEGNA\.md|DECISIONI\.md|PROGRESSI\.md|PIANO-V2\.md|REVISIONE\.md|BLOCCHI\.md|test\/.*)$/;
    const sporchi = file.filter((f) => /\.(ts|mjs|js|css|html|json|webmanifest|md|bat|ps1|yml|py|txt)$/.test(f) && !lecito.test(f) && !/package-lock/.test(f) && /wanna.?kiss|stickman|omino stilizzato/i.test(readFileSync(f, 'utf8')));
    expect(sporchi).toEqual([]);
    for (const [k, s] of [...righe(ita), ...righe(en)]) expect(s, k).not.toMatch(/wanna|\bbaci|\bkiss|stickman|\bsalta\b|\bscivola\b|\bjump\b|\bslide\b/i);
  });
  test('nessun file vocale', () => {
    const audio = file.filter((f) => /\.(mp3|ogg|wav|m4a|flac|aac|opus)$/.test(f));
    expect(audio.filter((f) => !/^public\/audio\/(effetti|acqua|fuoco|rombo|vento|musica\/(menu|terra|mare|vulcano|ghiaccio|cielo|spazio)\d)\.mp3$/.test(f))).toEqual([]);
    expect(file.filter((f) => /\bvoc[ei]\b|speech|\btts\b/i.test(f.split('/').at(-1)!.replace(/\.\w+$/, '')))).toEqual([]);
    expect(file.filter((f) => f.startsWith('src/') && /speechSynthesis|SpeechSynthesis/.test(readFileSync(f, 'utf8')))).toEqual([]);
  });
  test('ogni modello, suono e carattere venuto da fuori è nei crediti, con link e licenza', () => {
    const testo = readFileSync('CREDITI.md', 'utf8'), P = JSON.parse(readFileSync('strumenti/provenienza.json', 'utf8')) as Record<string, string[]>;
    const cose = [...new Set(readdirSync('public/cose').filter((f) => f.endsWith('.cosa')).map((f) => f.slice(0, -5)))]; expect(cose.length).toBeGreaterThan(60);
    for (const c of cose) { expect(P[c]?.length, `${c} non ha un'origine`).toBeGreaterThan(0); for (const o of P[c]) if (o !== 'originale') expect(testo, `${c}: ${o}`).toContain(o); }
    for (const f of readdirSync('public/font')) expect(testo, f).toContain(f.split('.')[0].replace(/[-_].*/, ''));
    expect(testo).toMatch(/CC0/); expect(testo).toMatch(/https:\/\//);
  });
});

import { describe, expect, it } from 'vitest';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { it as IT } from '../../src/testi/it';
import { en as EN } from '../../src/testi/en';
import { BATTUTE, NUDO, PERSI, QUASI, SCENE, SEMPRE, STILE, TORNATI, testo, type BattutaId } from '../../src/testi/battute';
import { COMBO, CAPI, MOSSE } from '../../src/gioco/regole';
import { CORSE } from '../../src/gioco/livelli';
import { TEMI } from '../../src/vista/temi';
import { CATALOGO, GADGET, armadioDi } from '../../src/vista/vestiti/catalogo';

type Albero = { [k: string]: unknown };
/** le stesse chiavi, e niente di vuoto */
function confronta(a: unknown, b: unknown, dove = ''): string[] {
  if (typeof a === 'string') return typeof b === 'string' && b.trim() && a.trim() ? ((a.match(/\{\w+\}/g) ?? []).sort().join() === (b.match(/\{\w+\}/g) ?? []).sort().join() ? [] : [`${dove}: segnaposti diversi`]) : [`${dove}: manca`];
  if (Array.isArray(a)) return Array.isArray(b) && a.length === b.length ? a.flatMap((x, i) => confronta(x, b[i], `${dove}[${i}]`)) : [`${dove}: elenco diverso`];
  if (typeof a === 'object' && a) { const x = a as Albero, y = (b ?? {}) as Albero; return [...new Set([...Object.keys(x), ...Object.keys(y)])].flatMap((k) => (k in x && k in y ? confronta(x[k], y[k], `${dove}.${k}`) : [`${dove}.${k}: manca`])); }
  return [];
}
describe('testi', () => {
  it('italiano e inglese dicono le stesse cose, tutte', () => expect(confronta(IT, EN)).toEqual([]));
  it('ogni mossa, vestito, combo e livello ha un nome', () => { for (const T of [IT, EN]) { for (const m of Object.keys(MOSSE)) expect(T.mosse).toHaveProperty(m); for (const c of COMBO) expect(T.nomi).toHaveProperty(c.id); for (const c of CAPI) { expect(T.capi).toHaveProperty(c); expect(T.capiF).toHaveProperty(c); } for (const c of CORSE) { expect(T.corsa).toHaveProperty(c); expect(T.sotto).toHaveProperty(c); } } });
  it('ogni mondo ha almeno 15 gag e i cartelli in due lingue', () => { for (const [id, t] of Object.entries(TEMI)) { expect(t.gag.length, id).toBeGreaterThanOrEqual(15); expect(new Set(t.gag.map((g) => g.id)).size).toBe(t.gag.length); expect(confronta(t.parole.it, t.parole.en, id)).toEqual([]); expect(t.gag.some((g) => g.id === t.copertina)).toBe(true); for (const g of t.gag) for (const [, k] of g.disegna.toString().matchAll(/\.t\(["'`](\w+)["'`]/g)) expect(t.parole.it, `${id}/${g.id}`).toHaveProperty(k); } });
});
describe('battute', () => {
  const ids = Object.keys(BATTUTE) as BattutaId[];
  it('almeno 60, tutte diverse, nessuna mai detta', () => {
    expect(ids.length).toBeGreaterThanOrEqual(60);
    expect(new Set(ids.map((i) => BATTUTE[i].it)).size).toBe(ids.length); expect(new Set(ids.map((i) => BATTUTE[i].en)).size).toBe(ids.length);
    const dette = new Set<string>([...Object.values(SCENE).flatMap((s) => [...s.inizio.flat(), ...s.corsa.flat(), ...s.bacio]), ...Object.values(PERSI).flat(), ...SEMPRE, ...TORNATI, ...STILE, ...QUASI, ...NUDO]);
    expect(ids.filter((i) => !dette.has(i))).toEqual([]);
  });
  it('il sesso di chi parla è giusto, quello di chi ascolta non si dice', () => { for (const i of ids) for (const s of ['m', 'f'] as const) for (const l of ['it', 'en'] as const) expect(testo(i, l, s)).not.toMatch(/[{}|]/); expect(testo('via_scarpe1', 'it', 'f')).toContain('scalza'); expect(testo('via_scarpe1', 'it', 'm')).toContain('scalzo'); });
  it('ognuna ha la sua voce, maschile e femminile, in due lingue', () => { const no: string[] = []; for (const l of ['it', 'en']) for (const s of ['m', 'f']) for (const i of ids) { const f = `public/audio/voci/${l}/${s}/${i}.mp3`; if (!existsSync(f) || statSync(f).size < 2500) no.push(f); } expect(no).toEqual([]); });
  it('e trascritta torna il testo scritto', () => {
    const q = JSON.parse(readFileSync('strumenti/voci/controllo.json', 'utf8')) as Record<string, { t: string; sbagliate: number; parole: number }>, no: string[] = [];
    for (const l of ['it', 'en'] as const) for (const s of ['m', 'f'] as const) for (const i of ids) { const k = `${l}/${s}/${i}`, r = q[k]; if (!r || r.t !== testo(i, l, s) || r.sbagliate > 0) no.push(`${k} ${r?.sbagliate ?? 'manca'}`); }
    expect(no).toEqual([]);
  });
});
describe('armadio', () => {
  it('almeno 40 vestiti a testa, 15 gadget, cataloghi separati, tutti con nome e prezzo', () => {
    for (const s of ['m', 'f'] as const) { const v = CATALOGO[s]; expect(v.length).toBeGreaterThanOrEqual(40); for (const p of ['cappello', 'giacca', 'maglia', 'pantaloni', 'scarpe', 'mutande']) expect(v.filter((a) => a.capo.parte === p).length, `${s} ${p}`).toBeGreaterThanOrEqual(4); expect(armadioDi(s, true).length).toBeGreaterThanOrEqual(40); }
    expect(GADGET.length).toBeGreaterThanOrEqual(15);
    const tutti = [...CATALOGO.m, ...CATALOGO.f, ...GADGET], id = tutti.map((a) => a.capo.id); expect(new Set(id).size).toBe(id.length);
    expect(CATALOGO.m.some((a) => CATALOGO.f.includes(a))).toBe(false);
    for (const a of tutti) { expect(a.it && a.en).toBeTruthy(); expect(a.prezzo).toBeGreaterThanOrEqual(0); }
  });
});
describe('file', () => {
  const tutti = (d: string): string[] => readdirSync(d, { withFileTypes: true }).flatMap((x) => (x.isDirectory() ? tutti(`${d}/${x.name}`) : [`${d}/${x.name}`]));
  it('ogni cosa presa da fuori è nei crediti, con indirizzo e licenza', () => {
    const c = readFileSync('CREDITI.md', 'utf8'), da = JSON.parse(readFileSync('strumenti/provenienza.json', 'utf8')) as Record<string, string[]>;
    const modelli = new Set(tutti('public/modelli').map((f) => f.split('/').pop()!.replace(/_[cnot][12p]?\.webp$|\.glb$|\.json$/, ''))), no = [...modelli].filter((m) => !da[m]);
    expect(no, 'modelli senza provenienza').toEqual([]);
    for (const fonti of Object.values(da)) for (const f of fonti) if (f !== 'modelli originali') expect(c, f).toContain(f);
    for (const f of tutti('public/font')) expect(c).toContain(f.split('/').pop());
  });
});

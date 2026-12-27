/** Dagli oggetti di Blender ai file del gioco: node strumenti/impacca_cose.mjs [nome ...]. Geometria compressa, fogli da 1024 per PC e 512 per telefono. */
import fs from 'node:fs'; import sharp from 'sharp';
import { NodeIO } from '@gltf-transform/core'; import { ALL_EXTENSIONS, EXTMeshoptCompression } from '@gltf-transform/extensions'; import { prune, quantize, reorder, weld } from '@gltf-transform/functions'; import { MeshoptEncoder, MeshoptDecoder } from 'meshoptimizer';
await MeshoptEncoder.ready; await MeshoptDecoder.ready;
const DA = 'sorgenti_pesanti/cose', A = 'public/modelli/cose', io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder, 'meshopt.decoder': MeshoptDecoder });
const nomi = (process.argv.slice(2).length ? process.argv.slice(2) : fs.readdirSync(DA)).filter((n) => fs.existsSync(`${DA}/${n}/scheda.json`)); fs.mkdirSync(A, { recursive: true });
const schede = {};
let tot = 0;
for (let i = 0; i < nomi.length; i += 6) await Promise.all(nomi.slice(i, i + 6).map(async (n) => {
  const d = `${DA}/${n}`, doc = await io.read(`${d}/cosa.glb`), peso = [];
  for (const m of doc.getRoot().listMeshes()) for (const p of m.listPrimitives()) for (const s of p.listSemantics()) if (/TANGENT|COLOR|TEXCOORD_1/.test(s)) p.setAttribute(s, null);
  await doc.transform(prune({ keepAttributes: true, keepLeaves: true }), weld(), reorder({ encoder: MeshoptEncoder }), quantize({ quantizePosition: 14, quantizeNormal: 9, quantizeTexcoord: 13 }));
  doc.createExtension(EXTMeshoptCompression).setRequired(true).setEncoderOptions({ method: EXTMeshoptCompression.EncoderMethod.FILTER });
  await io.write(`${A}/${n}.glb`, doc); peso.push(fs.statSync(`${A}/${n}.glb`).size);
  const lato = (await sharp(`${d}/colore.png`).metadata()).width;
  for (const [da, a, k, q] of [['colore', 'c', 1, 82], ['rilievo', 'n', 1, 84], ['orm', 'o', 0.5, 82], ['colore', 'cp', 0.5, 82], ['rilievo', 'np', 0.5, 84], ['orm', 'op', 0.25, 82]]) { const f = `${A}/${n}_${a}.webp`; await sharp(`${d}/${da}.png`).resize(Math.round(lato * k)).webp({ quality: q, effort: 5 }).toFile(f); peso.push(fs.statSync(f).size); }
  tot += peso.reduce((a, b) => a + b, 0); console.log(n.padEnd(18), peso.map((x) => Math.round(x / 1024)).join(' + '), 'KB');
}));
// tutte le misure in un file solo
for (const f of fs.readdirSync(DA)) if (fs.existsSync(`${DA}/${f}/scheda.json`) && fs.existsSync(`${A}/${f}.glb`)) { const s = JSON.parse(fs.readFileSync(`${DA}/${f}/scheda.json`)); const r = (x) => +x.toFixed(3); schede[f] = { min: s.min.map(r), max: s.max.map(r) }; }
fs.writeFileSync(`${A}/misure.json`, JSON.stringify(schede)); console.log('totale', Math.round(tot / 1024), 'KB,', Object.keys(schede).length, 'oggetti');

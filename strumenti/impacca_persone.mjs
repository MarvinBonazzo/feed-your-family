/** Dalle persone di Blender ai file del gioco: node strumenti/impacca_persone.mjs [nome ...]. Versione piena per PC e versione leggera per telefono. */
import fs from 'node:fs'; import path from 'node:path'; import sharp from 'sharp';
import { NodeIO } from '@gltf-transform/core'; import { ALL_EXTENSIONS } from '@gltf-transform/extensions'; import { dedup, prune, quantize, resample, reorder, weld } from '@gltf-transform/functions';
import { MeshoptEncoder, MeshoptDecoder } from 'meshoptimizer'; import { EXTMeshoptCompression } from '@gltf-transform/extensions';
await MeshoptEncoder.ready; await MeshoptDecoder.ready;
const DA = 'sorgenti_pesanti/persone', A = 'public/modelli/persone', io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder, 'meshopt.decoder': MeshoptDecoder });
const nomi = process.argv.slice(2).length ? process.argv.slice(2) : fs.readdirSync(DA).filter((n) => fs.existsSync(`${DA}/${n}/persona.glb`));
fs.mkdirSync(A, { recursive: true });
await Promise.all(nomi.map(async (n) => {
  const d = `${DA}/${n}`, peso = [];
  for (const [suf, tieni] of [['', () => true], ['_t', (x) => /_[12]$/.test(x)]]) {
    const doc = await io.read(`${d}/persona.glb`), r = doc.getRoot();
    for (const nodo of r.listNodes()) if (nodo.getMesh() && !tieni(nodo.getName())) nodo.dispose();
    // le tangenti e i colori non servono
    for (const m of r.listMeshes()) for (const p of m.listPrimitives()) for (const s of p.listSemantics()) if (/TANGENT|COLOR|TEXCOORD_1/.test(s)) p.setAttribute(s, null);
    await doc.transform(prune({ keepAttributes: true }), dedup(), resample({ tolerance: 0.0006 }), weld(), reorder({ encoder: MeshoptEncoder }), quantize({ quantizePosition: 14, quantizeNormal: 9, quantizeTexcoord: 13, quantizeWeight: 8 }));
    doc.createExtension(EXTMeshoptCompression).setRequired(true).setEncoderOptions({ method: EXTMeshoptCompression.EncoderMethod.FILTER });
    const f = `${A}/${n}${suf}.glb`; await io.write(f, doc); peso.push(fs.statSync(f).size);
  }
  const w = async (da, a, lato, q, o = {}) => { const f = `${A}/${n}_${a}.webp`; await sharp(`${d}/${da}.png`).resize(lato, lato).webp({ quality: q, effort: 5, ...o }).toFile(f); peso.push(fs.statSync(f).size); };
  await w('colore', 'c2', 2048, 80); await w('colore', 'c1', 1024, 80); await w('rilievo', 'n', 1024, 82); await w('orm', 'o', 512, 82); if (fs.existsSync(`${d}/taglio.png`)) { await w('taglio', 't2', 1024, 82, { alphaQuality: 90 }); await w('taglio', 't1', 512, 82, { alphaQuality: 90 }); }
  fs.copyFileSync(`${d}/scheda.json`, `${A}/${n}.json`);
  console.log(n, peso.map((x) => Math.round(x / 1024)).join(' + '), 'KB');
}));

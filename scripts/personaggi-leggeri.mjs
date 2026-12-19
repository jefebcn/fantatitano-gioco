/* Alleggerisce i personaggi 3D di Tre Torri prima di caricarli nel bucket «personaggi» (traffico di Supabase, 12/12).
   Toglie quello che il gioco non usa (tangenti, l'animazione dentro il file: le animazioni sono condivise),
   comprime la forma con Meshopt e l'immagine in WebP. Il gioco legge Meshopt e WebP (grafica/personaggi.js).
   Lavora solo su file sul computer: non scarica e non carica niente.
   Serve anche per i modelli dell'arena (torri e cresta, nel repo), con le immagini a 1024 perché si vedono grandi.
   Uso: node scripts/personaggi-leggeri.mjs <cartella con i .glb> <cartella di uscita> [lato dell'immagine, 512] */
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import { MeshoptEncoder } from 'meshoptimizer';
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS, EXTMeshoptCompression } from '@gltf-transform/extensions';
import { dedup, prune, quantize, reorder, textureCompress } from '@gltf-transform/functions';

const [da, a, lato] = process.argv.slice(2);
if (!da || !a) { console.log('Uso: node scripts/personaggi-leggeri.mjs <cartella con i .glb> <cartella di uscita> [lato dell\'immagine, 512]'); process.exit(1); }
fs.mkdirSync(a, { recursive: true });
await MeshoptEncoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder });

// il lato più lungo dell'immagine del giocatore, in pixel: in partita una figura è alta poche decine di punti
const LATO = Number(lato) || 512;
// la qualità del WebP (0-100)
const QUALITA = 82;

let prima = 0, dopo = 0;
for (const nome of fs.readdirSync(da).filter((f) => f.endsWith('.glb')).sort()) {
  const doc = await io.read(path.join(da, nome));
  const radice = doc.getRoot();
  // le tangenti servono solo con una mappa dei rilievi, che i personaggi non hanno
  for (const m of radice.listMeshes()) for (const p of m.listPrimitives()) {
    const t = p.getAttribute('TANGENT');
    if (t) { p.setAttribute('TANGENT', null); t.dispose(); }
  }
  // le animazioni del file: il gioco usa quelle condivise (animazioni/<nome>.glb)
  for (const an of radice.listAnimations()) an.dispose();
  await doc.transform(
    dedup(),
    prune(),
    reorder({ encoder: MeshoptEncoder }),
    quantize(),
    textureCompress({ encoder: sharp, targetFormat: 'webp', quality: QUALITA, resize: [LATO, LATO] }),
  );
  /* FILTER stringe anche normali e posizioni con i filtri di Meshopt: sull'arena 651 KB invece di 780 (13/12). I
     personaggi _v2 del bucket sono stati fatti con QUANTIZE, la volta prima. */
  doc.createExtension(EXTMeshoptCompression).setRequired(true).setEncoderOptions({ method: EXTMeshoptCompression.EncoderMethod.FILTER });
  const fuori = path.join(a, nome);
  await io.write(fuori, doc);
  const p = fs.statSync(path.join(da, nome)).size, d = fs.statSync(fuori).size;
  prima += p; dopo += d;
  console.log(`${nome}: ${Math.round(p / 1024)} KB → ${Math.round(d / 1024)} KB`);
}
console.log(`in tutto: ${Math.round(prima / 1024)} KB → ${Math.round(dopo / 1024)} KB`);

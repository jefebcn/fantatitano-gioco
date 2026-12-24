/* Fa il file del video dell'intro: ogni fotogramma è reso da Chromium con la stessa pagina di /intro/, poi ffmpeg li cuce.
   npm run intro                                  tutto, a grandezza piena (i fotogrammi già fatti si tengono)
   npm run intro -- --da 0 --a 135 --istanti 1    solo un pezzo, veloce
   npm run intro -- --piccolo --istanti 1         tutto a metà grandezza, per guardare i movimenti
   npm run intro -- --musica brano.mp3            con un'altra musica (il montaggio batte a 92) */
import http from 'node:http';
import { createRequire } from 'node:module';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import esbuild from 'esbuild';

const RADICE = path.resolve(import.meta.dirname, '../..'), arg = (n, d) => { const i = process.argv.indexOf('--' + n); return i < 0 ? d : process.argv[i + 1]?.startsWith('--') || process.argv[i + 1] === undefined ? true : process.argv[i + 1]; };
const piccolo = !!arg('piccolo', false), largo = piccolo ? 960 : 1920, alto = piccolo ? 444 : 888, istanti = +arg('istanti', 5), uscita = path.resolve(arg('uscita', path.join(RADICE, 'video-intro'))), foto = path.join(uscita, piccolo ? 'foto-piccole' : 'foto');
fs.mkdirSync(foto, { recursive: true }); await esbuild.build({ entryPoints: [path.join(RADICE, 'intro/avvio.js')], bundle: true, minify: true, format: 'iife', outfile: path.join(RADICE, 'public/intro/app.js'), logLevel: 'error' }); fs.copyFileSync(path.join(RADICE, 'intro/pagina.html'), path.join(RADICE, 'public/intro/index.html'));
const TIPI = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png', '.woff2': 'font/woff2' }, base = path.join(RADICE, 'public');
const sito = http.createServer((q, r) => { let f = path.join(base, decodeURIComponent(q.url.split('?')[0])); if (f.endsWith('/')) f += 'index.html'; if (!f.startsWith(base)) { r.writeHead(403); return r.end(); } fs.readFile(f, (e, b) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': TIPI[path.extname(f)] || 'application/octet-stream' }); r.end(b); }); }).listen(0);
if (!arg('monta', false)) {
  let chromium; try { ({ chromium } = createRequire(import.meta.url)('playwright')); } catch { ({ chromium } = await import('playwright')); }
  const b = await chromium.launch({ args: ['--use-angle=' + arg('angle', 'swiftshader'), '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage({ viewport: { width: 1280, height: 720 } }); p.setDefaultTimeout(900000); p.on('pageerror', (e) => { console.error('ERRORE', e.message); process.exitCode = 1; });
  await p.goto(`http://localhost:${sito.address().port}/intro/?rendi`); await p.waitForFunction('window.pronto'); await p.evaluate(([l, a]) => window.intro.apri(l, a), [largo, alto]);
  const tot = await p.evaluate(() => window.intro.TOTALE), da = +arg('da', 0), a = Math.min(tot - 1, +arg('a', tot - 1)), passo = +arg('passo', 1); let t0 = Date.now(), fatti = 0;
  for (let f = da; f <= a; f += passo) { const nome = path.join(foto, String(f).padStart(5, '0') + '.jpg'); if (fs.existsSync(nome) && !arg('rifai', false)) continue; const d = await p.evaluate(([f, n]) => window.intro.foto(f, n), [f, istanti]); fs.writeFileSync(nome + '.tmp', Buffer.from(d.split(',')[1], 'base64')); fs.renameSync(nome + '.tmp', nome); if (++fatti % 10 === 0) console.log(`fotogramma ${f} di ${a}, ${((Date.now() - t0) / fatti / 1000).toFixed(1)} s l'uno`); }
  await b.close();
}
sito.close();
if (arg('solofoto', false)) process.exit();
const musica = path.resolve(arg('musica', path.join(RADICE, 'public/intro/musica.m4a'))), fine = path.join(uscita, piccolo ? 'intro-prova.mp4' : 'titan-deck-intro.mp4');
const r = spawnSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', '24', '-i', path.join(foto, '%05d.jpg'), ...(fs.existsSync(musica) ? ['-i', musica, '-c:a', 'aac', '-b:a', '192k', '-shortest'] : []), '-c:v', 'libx264', '-preset', 'slow', '-crf', String(arg('crf', 17)), '-pix_fmt', 'yuv420p', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-colorspace', 'bt709', '-movflags', '+faststart', fine], { stdio: 'inherit' }); if (r.status) process.exit(r.status); console.log(fine);

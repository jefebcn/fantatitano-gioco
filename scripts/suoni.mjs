// I suoni base della beta (fase 5), in public/suoni/*.mp3. Due provenienze:
// - composti qui con note e rumore a numeri fissi: vittoria, sconfitta, busta, tocco, schiera (il generatore di
//   effetti non fa bene i suoni musicali);
// - generati con Higgsfield (Mirelo, effetti nuovi e nostri) e ripuliti qui: colpo, freccia, torre, crollo, cura.
//   I file grezzi non stanno nel repository: le descrizioni usate sono in docs/RICETTE.md.
// Ogni suono si taglia, si sfuma alla fine, si porta allo stesso volume massimo e diventa un mp3 mono leggero.
// Uso: node scripts/suoni.mjs <cartella dei grezzi>   (senza cartella rifà solo quelli composti)
import { writeFileSync, mkdirSync, existsSync, rmSync, statSync } from 'node:fs';
import { execFileSync, spawnSync } from 'node:child_process';
import { join } from 'node:path';
import { tmpdir } from 'node:os';

const R = 44100, USCITA = 'public/suoni', TMP = join(tmpdir(), 'suoni-tre-torri');
mkdirSync(USCITA, { recursive: true }); mkdirSync(TMP, { recursive: true });

// un generatore a seme fisso per il rumore: rifacendo lo script esce lo stesso file
let seme = 12345;
const caso = () => { seme = (seme * 1103515245 + 12345) & 0x7fffffff; return seme / 0x7fffffff * 2 - 1; };
const nota = (n) => 440 * 2 ** ((n - 69) / 12);
const vuoto = (sec) => new Float32Array(Math.round(sec * R));

// una nota con armoniche (ottoni se morbido è basso, campanella se alto), attacco breve e coda che si spegne
function suona(buf, da, dura, f, { vol = 0.5, armoniche = [1, 0.6, 0.4, 0.25, 0.15], attacco = 0.01, coda = 0.25, vibrato = 0 } = {}) {
  const i0 = Math.round(da * R), n = Math.round((dura + coda) * R);
  let fase = 0;
  for (let i = 0; i < n && i0 + i < buf.length; i++) {
    const t = i / R;
    const inv = t < attacco ? t / attacco : t < dura ? 1 : Math.max(0, 1 - (t - dura) / coda);
    fase += 2 * Math.PI * f * (1 + vibrato * Math.sin(2 * Math.PI * 5.5 * t)) / R;
    let v = 0;
    armoniche.forEach((a, k) => { v += a * Math.sin((k + 1) * fase); });
    buf[i0 + i] += vol * inv * inv * v / armoniche.length;
  }
}
// una campanella: parziali non intere che si spengono in fretta
function campanella(buf, da, f, vol = 0.35, dura = 0.6) {
  const i0 = Math.round(da * R);
  for (let i = 0; i < dura * R && i0 + i < buf.length; i++) {
    const t = i / R;
    const v = Math.sin(2 * Math.PI * f * t) + 0.5 * Math.sin(2 * Math.PI * f * 2.76 * t) * Math.exp(-t * 6) + 0.25 * Math.sin(2 * Math.PI * f * 5.4 * t) * Math.exp(-t * 12);
    buf[i0 + i] += vol * Math.exp(-t * 5) * v / 1.75;
  }
}
// rumore filtrato: da «chiuso» a «aperto» e ritorno (un soffio), con un inviluppo dato
function soffio(buf, da, dura, inviluppo, apertura, vol = 0.5) {
  const i0 = Math.round(da * R), n = Math.round(dura * R);
  let y = 0;
  for (let i = 0; i < n && i0 + i < buf.length; i++) {
    const k = i / n, a = apertura(k);
    y += a * (caso() - y);
    buf[i0 + i] += vol * inviluppo(k) * y;
  }
}
// un colpo sordo: una sinusoide che scende di tono
function tonfo(buf, da, f0, f1, dura, vol = 0.8) {
  const i0 = Math.round(da * R);
  let fase = 0;
  for (let i = 0; i < dura * R && i0 + i < buf.length; i++) {
    const k = i / (dura * R), f = f0 + (f1 - f0) * k;
    fase += 2 * Math.PI * f / R;
    buf[i0 + i] += vol * (1 - k) ** 2 * Math.sin(fase);
  }
}

const COMPOSTI = {
  // do-mi-sol e il do in alto tenuto, con due campanelle sopra
  vittoria() {
    const b = vuoto(1.9), ottoni = { vol: 0.55, armoniche: [1, 0.7, 0.5, 0.35, 0.2, 0.1], attacco: 0.02, coda: 0.12 };
    suona(b, 0.00, 0.11, nota(72), ottoni); suona(b, 0.13, 0.11, nota(76), ottoni); suona(b, 0.26, 0.11, nota(79), ottoni);
    suona(b, 0.40, 0.85, nota(84), { ...ottoni, coda: 0.5, vibrato: 0.004 });
    suona(b, 0.40, 0.85, nota(76), { ...ottoni, vol: 0.3, coda: 0.5 });
    campanella(b, 0.42, nota(96), 0.25); campanella(b, 0.62, nota(100), 0.2);
    return b;
  },
  // tre note che scendono e l'ultima lunga che ondeggia, morbida
  sconfitta() {
    const b = vuoto(1.9), morbido = { vol: 0.5, armoniche: [1, 0.45, 0.2, 0.1], attacco: 0.03, coda: 0.1 };
    suona(b, 0.00, 0.22, nota(67), morbido); suona(b, 0.28, 0.22, nota(66), morbido); suona(b, 0.56, 0.22, nota(65), morbido);
    suona(b, 0.84, 0.6, nota(64), { ...morbido, coda: 0.4, vibrato: 0.012 });
    return b;
  },
  // la carta che si strappa (rumore a scatti) e tre campanelle che salgono
  busta() {
    const b = vuoto(1.1);
    soffio(b, 0, 0.26, (k) => (0.4 + 0.6 * Math.abs(Math.sin(k * 38))) * (1 - k), () => 0.55, 0.55);
    campanella(b, 0.24, nota(88), 0.3); campanella(b, 0.33, nota(92), 0.3); campanella(b, 0.42, nota(95), 0.32, 0.65);
    return b;
  },
  // un «pop» breve per i tasti
  tocco() {
    const b = vuoto(0.08);
    tonfo(b, 0, 950, 380, 0.06, 0.6);
    soffio(b, 0, 0.008, (k) => 1 - k, () => 0.9, 0.25);
    return b;
  },
  // un soffio che sale e scende e il tonfo di chi tocca terra
  schiera() {
    const b = vuoto(0.5);
    soffio(b, 0, 0.26, (k) => Math.sin(Math.PI * k), (k) => 0.04 + 0.3 * Math.sin(Math.PI * k), 0.5);
    tonfo(b, 0.2, 150, 55, 0.16, 0.6);
    return b;
  },
};

// i generati: da dove si taglia, quanto si tiene, quanto dura la sfumatura finale (secondi)
const GENERATI = {
  colpo: { da: 0.17, dura: 0.2, sfuma: 0.08 },
  freccia: { da: 0, dura: 0.38, sfuma: 0.15 },
  torre: { da: 0, dura: 0.55, sfuma: 0.2 },
  crollo: { da: 0, dura: 1.8, sfuma: 0.6 },
  cura: { da: 0, dura: 0.4, sfuma: 0.12 },
  fischio: { da: 0.03, dura: 0.85, sfuma: 0.15 },
  'fischio-fine': { da: 0.22, dura: 1.3, sfuma: 0.5 },
};

function wav(nome, buf) {
  const f = join(TMP, `${nome}.wav`), dati = Buffer.alloc(44 + buf.length * 2);
  dati.write('RIFF', 0); dati.writeUInt32LE(36 + buf.length * 2, 4); dati.write('WAVEfmt ', 8);
  dati.writeUInt32LE(16, 16); dati.writeUInt16LE(1, 20); dati.writeUInt16LE(1, 22); dati.writeUInt32LE(R, 24);
  dati.writeUInt32LE(R * 2, 28); dati.writeUInt16LE(2, 32); dati.writeUInt16LE(16, 34); dati.write('data', 36);
  dati.writeUInt32LE(buf.length * 2, 40);
  buf.forEach((v, i) => dati.writeInt16LE(Math.round(Math.max(-1, Math.min(1, v)) * 32767), 44 + i * 2));
  writeFileSync(f, dati);
  return f;
}

// porta il picco a -3 dB e scrive l'mp3 mono a 64 kbps (ffmpeg scrive la misura del volume sull'uscita degli errori)
function mp3(nome, ingresso, filtri = '') {
  const misura = spawnSync('ffmpeg', ['-hide_banner', '-i', ingresso, '-af', `${filtri ? filtri + ',' : ''}volumedetect`, '-f', 'null', '-'], { encoding: 'utf8' }).stderr;
  const picco = Number((/max_volume: (-?[\d.]+) dB/.exec(misura) || [])[1] ?? 0);
  const uscita = join(USCITA, `${nome}.mp3`);
  if (existsSync(uscita)) rmSync(uscita);
  const af = `${filtri ? filtri + ',' : ''}volume=${(-3 - picco).toFixed(2)}dB`;
  execFileSync('ffmpeg', ['-v', 'error', '-i', ingresso, '-af', af, '-ac', '1', '-ar', String(R), '-b:a', '64k', uscita]);
  console.log(`${nome}.mp3  ${(statSync(uscita).size / 1024).toFixed(1)} KB, picco di partenza ${picco} dB`);
}

for (const [nome, fai] of Object.entries(COMPOSTI)) mp3(nome, wav(nome, fai()));
const grezzi = process.argv[2];
if (grezzi) {
  for (const [nome, t] of Object.entries(GENERATI)) {
    const f = join(grezzi, `${nome}.mp3`);
    if (!existsSync(f)) { console.log(`${nome}: manca ${f}, resta quello di prima`); continue; }
    mp3(nome, f, `atrim=${t.da}:${t.da + t.dura},asetpts=N/SR/TB,afade=t=out:st=${(t.dura - t.sfuma).toFixed(3)}:d=${t.sfuma}`);
  }
}

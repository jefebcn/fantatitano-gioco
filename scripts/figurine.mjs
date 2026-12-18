/* Le figurine animate di Tre Torri: da un disegno di Alex (6 colonne × 5 righe di fotogrammi su fondo bianco; un
   secondo foglio può avere la sua griglia, FIGURINE.extra) a una tavola pulita e trasparente da 256 pixel per
   fotogramma in WebP (1536 × 1280 per 6 × 5), più le misure in un file JSON. Le regole stanno in FIGURINE
   (tre-torri/sim/config.js).
   - Taglio a griglia fissa, mai per pezzi staccati: palloni e frecce lontani dal corpo restano nel loro fotogramma.
   - Lo sfondo si toglie solo dove è bianco e collegato al bordo della cella (il bianco dentro al disegno resta:
     palloni, occhi, scarpe, panna); sul bordo del disegno si toglie l'alone bianco del JPEG.
   - Il corpo è il pezzo più grande del fotogramma: il suo baricentro va al centro della cella in orizzontale, i suoi
     piedi a FIGURINE.piedi (chi vola: il suo centro a FIGURINE.centro). Così il personaggio non salta quando compare
     il pallone di lato.
   - Una scala sola per tutti i fotogrammi dello stesso personaggio.
   I disegni sono di giocatori veri: ingresso e uscita stanno fuori dal repo (pubblico). Nel repo va solo il JSON.
   Uso: node scripts/figurine.mjs <cartella dei disegni, <id carta>.jpg|png|webp o <id carta>_extra.jpg, <id carta>_diag.jpg> <cartella di uscita> */
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import { FIGURINE } from '../tre-torri/sim/config.js';
import { statistiche } from '../tre-torri/sim/partita.js';

const [entrata, uscita] = process.argv.slice(2);
if (!entrata || !uscita) {
  console.log('Uso: node scripts/figurine.mjs <cartella dei disegni> <cartella di uscita>');
  process.exit(1);
}
fs.mkdirSync(uscita, { recursive: true });
const { lato: L, piedi: PIEDI, centro: CENTRO } = FIGURINE;
const S = FIGURINE.sorgente;

// Toglie lo sfondo di una cella (RGBA, larga w e alta h) e restituisce i pezzi del disegno rimasti.
/* Attorno a un buco (i primi «quanti» indici di «pix») c'è l'energia? Nella fascia larga S.energia.fascia pixel
   fuori dal buco si contano i pixel azzurri (blu sopra il rosso di almeno S.energia.azzurro): se sono più della parte
   S.energia.quanti è il bagliore della sfera o del raggio, se no è il corpo (maglia, pelle, contorni). Si legge dai
   pixel originali, che pulisci tiene in «pxAttuali». */
let pxAttuali = null;
function attornoLuce(pix, quanti, w, h, fondo) {
  const E = S.energia, dentro = new Uint8Array(w * h);
  for (let k = 0; k < quanti; k++) dentro[pix[k]] = 1;
  const visti = new Set();
  let azzurri = 0, tanti = 0;
  for (let k = 0; k < quanti; k++) {
    const i = pix[k], x = i % w, y = (i / w) | 0;
    for (let dy = -E.fascia; dy <= E.fascia; dy++) for (let dx = -E.fascia; dx <= E.fascia; dx++) {
      const xx = x + dx, yy = y + dy;
      if (xx < 0 || yy < 0 || xx >= w || yy >= h) continue;
      const j = yy * w + xx;
      if (dentro[j] || fondo[j] || visti.has(j)) continue;
      visti.add(j); tanti++;
      if (pxAttuali[j * 4 + 2] - pxAttuali[j * 4] >= E.azzurro) azzurri++;
    }
  }
  return tanti > 0 && azzurri > tanti * E.quanti;
}

function pulisci(px, w, h, ultima, aste, maglia, sbava = false, nuvola = false) {
  pxAttuali = px;
  const n = w * h, fondo = new Uint8Array(n), coda = new Int32Array(n);
  const chiaro = (i) => px[i * 4 + 3] < 16 || Math.min(px[i * 4], px[i * 4 + 1], px[i * 4 + 2]) >= S.soglia;
  // Tra corde e cavi sottili il bianco del JPEG si sporca di grigio: lì un buco si riconosce con una soglia più bassa.
  const sogliaBuco = aste ? S.sogliaAste : S.soglia;
  /* Nei disegni con la nuvola (S.nuvola, Nanni) il bianco della nuvola tira all'azzurro: un buco è solo il bianco
     puro, quello dello sfondo (tra rosso, verde e blu al massimo S.neutro di differenza). */
  const neutro = (i) => Math.max(px[i * 4], px[i * 4 + 1], px[i * 4 + 2]) - Math.min(px[i * 4], px[i * 4 + 1], px[i * 4 + 2]) <= S.neutro;
  const chiaroBuco = (i) => px[i * 4 + 3] < 16 || (Math.min(px[i * 4], px[i * 4 + 1], px[i * 4 + 2]) >= sogliaBuco && (!nuvola || neutro(i)));
  let testa = 0, fine = 0;
  // Lo sfondo parte dal bordo della cella e si allarga ai vicini chiari (4 direzioni).
  for (let x = 0; x < w; x++) for (const y of [0, h - 1]) { const i = y * w + x; if (!fondo[i] && chiaro(i)) { fondo[i] = 1; coda[fine++] = i; } }
  for (let y = 0; y < h; y++) for (const x of [0, w - 1]) { const i = y * w + x; if (!fondo[i] && chiaro(i)) { fondo[i] = 1; coda[fine++] = i; } }
  while (testa < fine) {
    const i = coda[testa++], x = i % w, y = (i / w) | 0;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const xx = x + dx, yy = y + dy;
      if (xx < 0 || yy < 0 || xx >= w || yy >= h) continue;
      const j = yy * w + xx;
      if (!fondo[j] && chiaro(j)) { fondo[j] = 1; coda[fine++] = j; }
    }
  }
  /* Il bianco chiuso dentro al disegno resta (palloni, occhi), tranne i buchi grandi: dentro l'arco teso o tra le aste
     del deltaplano si vedeva un velo bianco. Anche quelli sono fondo, ma non nelle carte con la maglia bianca
     (S.maglia): lì il bianco chiuso è la maglia. */
  let buchi = 0;
  const piccoli = [];
  const visto = new Uint8Array(n);
  for (let i0 = 0; i0 < n; i0++) {
    if (fondo[i0] || visto[i0] || !chiaroBuco(i0)) continue;
    testa = 0; fine = 0; coda[fine++] = i0; visto[i0] = 1;
    while (testa < fine) {
      const i = coda[testa++], x = i % w, y = (i / w) | 0;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const xx = x + dx, yy = y + dy;
        if (xx < 0 || yy < 0 || xx >= w || yy >= h) continue;
        const j = yy * w + xx;
        if (!visto[j] && !fondo[j] && chiaroBuco(j)) { visto[j] = 1; coda[fine++] = j; }
      }
    }
    // con la nuvola anche i buchi piccoli di bianco puro sono fondo, come sotto le ascelle (Alex 18/12): occhi e denti sono più piccoli
    // con la nuvola il cuore bianco della sfera e del raggio d'energia resta: lì attorno c'è solo luce, non il corpo
    if (nuvola && fine >= S.bucoNuvola && attornoLuce(coda, fine, w, h, fondo)) continue;
    if (fine >= (nuvola ? S.bucoNuvola : S.buco) && !maglia) { buchi++; for (let k = 0; k < fine; k++) fondo[coda[k]] = 1; }
    else if (aste && fine >= S.briciola) piccoli.push(coda.slice(0, fine));
  }
  /* Nei disegni con cavi e corde (S.aste) anche i buchi piccoli sono fondo, tranne gli spicchi bianchi del pallone: lì
     attorno, in un riquadro poco più grande del buco, c'è molto nero (i pentagoni) e poco colore. */
  for (const pix of piccoli) {
    let x0 = w, y0 = h, x1 = 0, y1 = 0;
    for (const i of pix) { const x = i % w, y = (i / w) | 0; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    // Le briciole (sotto S.bucoPiccolo) vanno solo se toccano quasi il fondo: occhi e denti stanno dentro la faccia.
    if (pix.length < S.bucoPiccolo) {
      let tocca = false;
      for (const i of pix) {
        const x = i % w, y = (i / w) | 0;
        for (let dy = -S.vicino; dy <= S.vicino && !tocca; dy++) for (let dx = -S.vicino; dx <= S.vicino; dx++) {
          const xx = x + dx, yy = y + dy;
          if (xx >= 0 && yy >= 0 && xx < w && yy < h && fondo[yy * w + xx]) { tocca = true; break; }
        }
        if (tocca) break;
      }
      if (!tocca) continue;
    }
    const e = (Math.max(x1 - x0, y1 - y0) >> 1) + 3;
    let tutti = 0, neri = 0, colorati = 0;
    for (let y = Math.max(0, y0 - e); y <= Math.min(h - 1, y1 + e); y++) for (let x = Math.max(0, x0 - e); x <= Math.min(w - 1, x1 + e); x++) {
      const i = y * w + x;
      if (fondo[i]) continue;
      const k = i * 4, alto = Math.max(px[k], px[k + 1], px[k + 2]), basso = Math.min(px[k], px[k + 1], px[k + 2]);
      tutti++;
      if (alto < 80) neri++;
      if (alto - basso > 35 && basso < 200) colorati++;
    }
    if (neri >= tutti * S.palla.nero && colorati <= tutti * S.palla.colore) continue;
    buchi++;
    for (const i of pix) fondo[i] = 1;
  }
  // Distanza dal fondo, fino a S.alone pixel: lì il colore è mescolato col bianco e si separa.
  const dist = new Uint8Array(n).fill(255);
  testa = 0; fine = 0;
  for (let i = 0; i < n; i++) if (fondo[i]) { dist[i] = 0; coda[fine++] = i; }
  while (testa < fine) {
    const i = coda[testa++], x = i % w, y = (i / w) | 0;
    if (dist[i] >= S.alone) continue;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const xx = x + dx, yy = y + dy;
      if (xx < 0 || yy < 0 || xx >= w || yy >= h) continue;
      const j = yy * w + xx;
      if (dist[j] === 255) { dist[j] = dist[i] + 1; coda[fine++] = j; }
    }
  }
  for (let i = 0; i < n; i++) {
    const k = i * 4;
    if (fondo[i]) { px[k] = px[k + 1] = px[k + 2] = px[k + 3] = 0; continue; }
    if (dist[i] > S.alone) continue;
    // Un pixel del bordo è colore × a + bianco × (1 − a): da quanto è scuro si ricava a, poi il colore vero.
    const scuro = Math.min(px[k], px[k + 1], px[k + 2]);
    const a = Math.min(1, (255 - scuro) / (255 - S.scuro));
    if (a <= 0.02) { px[k + 3] = 0; continue; }
    for (let c = 0; c < 3; c++) px[k + c] = Math.max(0, Math.min(255, Math.round(255 - (255 - px[k + c]) / a)));
    px[k + 3] = Math.round(px[k + 3] * a);
  }
  // I pezzi del disegno (8 direzioni) con area, riquadro e baricentro.
  const pezzo = new Int32Array(n).fill(-1), pezzi = [];
  for (let i0 = 0; i0 < n; i0++) {
    if (pezzo[i0] >= 0 || px[i0 * 4 + 3] < 40) continue;
    const p = { area: 0, x0: w, y0: h, x1: 0, y1: 0, sx: 0, sy: 0, pixel: [] };
    pezzo[i0] = pezzi.length; testa = 0; fine = 0; coda[fine++] = i0;
    while (testa < fine) {
      const i = coda[testa++], x = i % w, y = (i / w) | 0;
      p.area++; p.sx += x; p.sy += y; p.pixel.push(i);
      if (x < p.x0) p.x0 = x; if (x > p.x1) p.x1 = x; if (y < p.y0) p.y0 = y; if (y > p.y1) p.y1 = y;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        const xx = x + dx, yy = y + dy;
        if (xx < 0 || yy < 0 || xx >= w || yy >= h) continue;
        const j = yy * w + xx;
        if (pezzo[j] < 0 && px[j * 4 + 3] >= 40) { pezzo[j] = pezzi.length; coda[fine++] = j; }
      }
    }
    pezzi.push(p);
  }
  // Via le macchie piccole e, nell'ultima cella, la firma nell'angolo in basso a destra.
  const tolti = [];
  const tenuti = pezzi.filter((p) => {
    const firma = ultima && p.x0 > w * (1 - S.angolo) && p.y0 > h * (1 - S.angolo) && p.area < w * h * 0.02;
    // nei fogli dove i fotogrammi si toccano (S.sbavature), i pezzetti sul bordo della cella sono del vicino
    const vicino = sbava && p.area < w * h * S.sbavatura && (p.x0 === 0 || p.y0 === 0 || p.x1 === w - 1 || p.y1 === h - 1);
    if (p.area >= S.minimo && !firma && !vicino) return true;
    tolti.push(p);
    return false;
  });
  // Dei pezzi buttati si spengono anche i pixel quasi trasparenti attorno (l'alone della macchia).
  for (const p of tolti) for (const i of p.pixel) px[i * 4 + 3] = 0;
  for (const p of tolti) for (let y = Math.max(0, p.y0 - 2); y <= Math.min(h - 1, p.y1 + 2); y++) for (let x = Math.max(0, p.x0 - 2); x <= Math.min(w - 1, p.x1 + 2); x++) {
    const i = y * w + x;
    if (pezzo[i] < 0 || tolti.includes(pezzi[pezzo[i]])) if (px[i * 4 + 3] < 40) px[i * 4 + 3] = 0;
  }
  return { tenuti, buchi, tolti: tolti.length, firma: ultima && tolti.some((p) => p.x0 > w * (1 - S.angolo) && p.y0 > h * (1 - S.angolo)) };
}

const manifesto = { lato: L, colonne: FIGURINE.colonne, righe: FIGURINE.righe, piedi: PIEDI, centro: CENTRO, gesti: FIGURINE.gesti, fps: FIGURINE.fps, figurine: {} };
const file = fs.readdirSync(entrata).filter((f) => /\.(jpe?g|png|webp)$/i.test(f)).sort();
for (const nomeFile of file) {
  const id = path.basename(nomeFile).replace(/\.[^.]+$/, '');
  /* Il secondo foglio di una carta (<id>_extra, FIGURINE.extra) ha le stesse regole della carta: si pulisce e si
     scala da solo, il gioco poi lo porta alla stessa statura con la sua misura in `alto`. */
  const carta = id.replace(/_(extra|diag)$/, '');
  /* la griglia: quella del secondo foglio (FIGURINE.extra) o del terzo in diagonale (<id>_diag, FIGURINE.diagonali),
     se ne ha una sua, altrimenti quella di tutte le tavole */
  const altro = id.endsWith('_diag') ? FIGURINE.diagonali[carta] : id !== carta ? FIGURINE.extra[carta] : null;
  const griglia = altro || FIGURINE;
  const C = griglia.colonne, R = griglia.righe;
  const st = statistiche(carta);
  if (!st) { console.log(`✗ ${nomeFile}: «${id}» non è una carta giocatore`); continue; }
  const vola = st.tipo === 'aria';
  const { data, info } = await sharp(path.join(entrata, nomeFile)).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const W = info.width, H = info.height;
  const celle = [];
  let tolti = 0, buchi = 0, firma = false;
  // le righe del disegno nell'ordine della tavola (FIGURINE.ordine): r è la riga della tavola, rr quella del disegno
  const ordine = griglia === FIGURINE && FIGURINE.ordine[carta] ? FIGURINE.ordine[carta] : null;
  for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) {
    const rr = ordine ? ordine[r] : r;
    const x0 = Math.round(c * W / C), x1 = Math.round((c + 1) * W / C), y0 = Math.round(rr * H / R), y1 = Math.round((rr + 1) * H / R);
    const w = x1 - x0, h = y1 - y0, px = Buffer.alloc(w * h * 4);
    for (let y = 0; y < h; y++) data.copy(px, y * w * 4, ((y0 + y) * W + x0) * 4, ((y0 + y) * W + x1) * 4);
    const p = pulisci(px, w, h, rr === R - 1 && c === C - 1, S.aste.includes(carta), S.maglia.includes(carta), S.sbavature.includes(carta), S.nuvola.includes(carta));
    tolti += p.tolti; buchi += p.buchi; firma ||= p.firma;
    if (!p.tenuti.length) { celle.push({ r, c, w, h, px, vuota: true }); continue; }
    const corpo = p.tenuti.reduce((a, b) => (b.area > a.area ? b : a));
    // Il punto d'appoggio è il baricentro del corpo in orizzontale; in verticale sono i piedi a terra, o il centro per chi vola.
    const ax = corpo.sx / corpo.area, ay = vola ? corpo.sy / corpo.area : corpo.y1 + 1;
    const tutto = p.tenuti.reduce((a, q) => ({ x0: Math.min(a.x0, q.x0), x1: Math.max(a.x1, q.x1), y0: Math.min(a.y0, q.y0), y1: Math.max(a.y1, q.y1) }), { x0: w, x1: 0, y0: h, y1: 0 });
    celle.push({ r, c, w, h, px, ax, ay, corpo, tutto, sotto: Math.max(0, tutto.y1 + 1 - ay) });
  }
  /* La scala: la più grande per cui in ogni fotogramma tutto il disegno sta nella cella (con un margine). Sotto i piedi
     c'è poco posto (lato − piedi): lì vale solo il corpo, un pallone più in basso dei piedi può uscire un poco. */
  const m = S.margine, cy = vola ? CENTRO : PIEDI;
  let scala = 1;
  for (const k of celle) {
    if (k.vuota) continue;
    const lim = [(L / 2 - m) / (k.ax - k.tutto.x0), (L / 2 - m) / (k.tutto.x1 + 1 - k.ax), (cy - m) / (k.ay - k.tutto.y0)];
    if (vola) lim.push((L - cy - m) / (k.tutto.y1 + 1 - k.ay));
    for (const v of lim) if (v > 0 && v < scala) scala = v;
  }
  // La tavola intera, fotogramma per fotogramma, ridotta con la stessa scala.
  const tavola = Buffer.alloc(C * L * R * L * 4);
  let tagliati = 0;
  for (const k of celle) {
    if (k.vuota) continue;
    const ww = Math.max(1, Math.round(k.w * scala)), hh = Math.max(1, Math.round(k.h * scala));
    const piccolo = await sharp(k.px, { raw: { width: k.w, height: k.h, channels: 4 } }).resize(ww, hh, { kernel: 'lanczos3' }).raw().toBuffer();
    const ox = Math.round(L / 2 - k.ax * ww / k.w), oy = Math.round(cy - k.ay * hh / k.h);
    for (let y = 0; y < hh; y++) for (let x = 0; x < ww; x++) {
      const s = (y * ww + x) * 4;
      if (!piccolo[s + 3]) continue;
      const tx = ox + x, ty = oy + y;
      if (tx < 0 || ty < 0 || tx >= L || ty >= L) { tagliati++; continue; }
      const d = ((k.r * L + ty) * C * L + k.c * L + tx) * 4;
      piccolo.copy(tavola, d, s, s + 4);
    }
  }
  const nomeTavola = `${id}${FIGURINE.versioni[id] || FIGURINE.versione}.webp`;
  const raw = { raw: { width: C * L, height: R * L, channels: 4 } };
  await sharp(tavola, raw).webp({ quality: FIGURINE.qualita.colore, alphaQuality: FIGURINE.qualita.trasparenza, effort: 6 }).toFile(path.join(uscita, nomeTavola));
  // Una copia su fondo a scacchi per controllare a occhio i bordi e l'allineamento (righe guida in rosso).
  const prova = Buffer.alloc(tavola.length);
  for (let y = 0; y < R * L; y++) for (let x = 0; x < C * L; x++) {
    const d = (y * C * L + x) * 4, a = tavola[d + 3] / 255;
    const sfondo = ((x >> 4) + (y >> 4)) % 2 ? 205 : 235;
    const guida = (y % L === cy || x % L === L / 2) ? [230, 40, 40] : [sfondo, sfondo, sfondo];
    for (let ch = 0; ch < 3; ch++) prova[d + ch] = Math.round(tavola[d + ch] * a + guida[ch] * (1 - a));
    prova[d + 3] = 255;
  }
  await sharp(prova, raw).png().toFile(path.join(uscita, `${id}-prova.png`));
  // L'altezza del corpo nella tavola, in pixel (la mediana dei fotogrammi): serve al gioco per la statura.
  const alte = celle.filter((k) => !k.vuota).map((k) => (k.corpo.y1 + 1 - k.corpo.y0) * scala).sort((a, b) => a - b);
  manifesto.figurine[id] = { file: nomeTavola, colonne: C, righe: R, volo: vola, scala: +scala.toFixed(4), alto: Math.round(alte[alte.length >> 1]) };
  const kb = Math.round(fs.statSync(path.join(uscita, nomeTavola)).size / 1024);
  console.log(`✓ ${id}${vola ? ' (vola)' : ''}: ${W}×${H} → ${C * L}×${R * L}, scala ${scala.toFixed(3)}, ${kb} KB, macchie tolte ${tolti}, buchi aperti ${buchi}${firma ? ', firma tolta' : ''}${tagliati ? `, ${tagliati} pixel fuori cella` : ''}`);
}
fs.writeFileSync(path.join(uscita, 'figurine.json'), JSON.stringify(manifesto, null, 1) + '\n');
console.log(`Misure in ${path.join(uscita, 'figurine.json')}`);

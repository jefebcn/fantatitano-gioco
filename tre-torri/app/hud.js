/* Quello che si legge sopra la scena 3D, disegnato su una tela 2D trasparente: in alto avversario e tempo, corone sul bordo destro;
   sopra torri e unità colpite le barre della vita; in basso il fiato, le 4 carte in mano e la prossima.
   Colori di Fantatitano: viola #4B06FC, inchiostro, bianco; viola chiaro per te, arancio per l'avversario. */
import { CAMPO, CARTE, FIATO, MAZZO, TEMPO, PASSI_SECONDO, VISTA, PERSONAGGI } from '../sim/config.js';
import { punteggioVisto, coroneArrivate, carteVia, orologioRosso, disegnaMomenti } from './momenti.js';
import { guardaMano, quantoFiato, postoCarta, postoPoi, lampoPronta, lampoSpesa } from './mano.js';
import { fiato, costo, statistiche, livelloIn, livelloTorri } from '../sim/partita.js';

// I colori dei ruoli sono quelli delle carte della home (src/casa/nuova/stile.css): lime la leggendaria, lilla le azioni.
export const COLORI = { inchiostro: '#0A0A0C', notte: '#120B26', viola: '#4B06FC', mio: VISTA.mio, suo: VISTA.suo, bianco: '#FFFFFF', grigio: '#3A3A44',
  ruoli: { P: '#E8B64C', D: '#5BE37A', C: '#3FC6FF', A: '#FF4D5E', L: '#D9F51F', T: '#FF9A3C', azione: '#B48CFF' } };
const ANTON = 'Anton, Impact, sans-serif', MONT = 'Montserrat, sans-serif';
const CLASSE = { portiere: 'PORTIERE', difensore: 'DIFENSORE', mediano: 'MEDIANO', regista: 'REGISTA', ala: 'ALA', bomber: 'BOMBER', mascotte: 'LEGGENDARIA', terzino: 'TERZINO', curva: 'TIFOSI', pullman: 'STRUTTURA' };

// Il ruolo scritto sotto il nome: la classe del giocatore, o AZIONE.
export const ruolo = (id) => (CARTE[id].azione ? 'AZIONE' : CLASSE[CARTE[id].classe] || '');

/* La card 2D del giocatore, scaricata la prima volta che serve. Finché non è arrivata, o se non arriva, si vede la
   sigla del ruolo. */
const foto = new Map();
export const urlRitratto = (id) => (CARTE[id] && CARTE[id].ritratto ? PERSONAGGI.ritratti + CARTE[id].ritratto : null);
/* Il disegno di ogni carta, lo stesso della home: il personaggio del giocatore, Tito, il disegno dell'azione
   (public/img/nuova/azione-<nome>.webp, disegni fatti con Higgsfield, Alex 18/12). La pagina sta in /tre-torri/, le immagini del sito una cartella sopra. */
export function urlFigura(id) {
  const c = CARTE[id];
  if (!c) return null;
  if (c.azione) return `../img/nuova/azione-${c.azione}.webp`;
  // i tifosi e il pullman: disegni nostri, nel sito
  if (c.figura) return `../img/nuova/${c.figura}.webp`;
  if (c.leggendaria) return '../img/saluta.webp';
  return urlRitratto(id);
}
function figura(id) {
  const url = urlFigura(id);
  if (!url) return null;
  if (!foto.has(url)) { const im = new Image(); im.crossOrigin = 'anonymous'; im.src = url; foto.set(url, im); }
  const im = foto.get(url);
  return im.complete && im.naturalWidth ? im : null;
}

// I disegni di tutte le carte scaricati all'avvio, così menu, mazzo e mano li hanno già.
export const precaricaRitratti = (ids) => ids.forEach(figura);
// Per le prove: le carte, tra queste, il cui disegno non è ancora arrivato.
export const senzaFigura = (ids) => ids.filter((id) => !figura(id));

/* Dove sta ogni cosa: barra in alto, pannello in basso con fiato e carte (la prossima a destra, più piccola). */
export function impagina(w, h) {
  const alto = Math.round(Math.min(58, h * 0.075));
  const gap = Math.max(6, w * 0.016);
  const prossima = Math.min(58, w * 0.13);
  const larga = Math.min(92, (w - prossima - gap * (MAZZO.mano + 2.5)) / MAZZO.mano);
  const altaC = Math.round(larga * 1.3);
  const fiatoH = 18;
  const basso = Math.round(10 + fiatoH + 18 + altaC + 12);
  const y0 = h - basso;
  const fiatoB = { x: gap + 30, y: y0 + 10, w: w - gap * 2 - 34, h: fiatoH };
  const yC = y0 + 10 + fiatoH + 18, carte = [];
  for (let i = 0; i < MAZZO.mano; i++) carte.push({ x: gap + i * (larga + gap), y: yC, w: larga, h: altaC, indice: i });
  carte.push({ x: w - gap - prossima, y: yC + altaC - prossima * 1.3, w: prossima, h: prossima * 1.3, prossima: true });
  return { w, h, alto, basso, carte, fiato: fiatoB };
}

// Il carattere delle cifre della vita delle torri, tondo e pesante come nel genere (public/font/lilitaone-400-latin.woff2).
const LILITA = '"Lilita One", Anton, sans-serif';

// Un colore #RRGGBB verso il bianco (quanto > 0) o verso il nero (quanto < 0), da 0 a 1.
function tono(hex, quanto) {
  const n = parseInt(hex.slice(1), 16), c = [n >> 16, (n >> 8) & 255, n & 255];
  const v = c.map((x) => Math.round(quanto >= 0 ? x + (255 - x) * quanto : x * (1 + quanto)));
  return `rgb(${v[0]},${v[1]},${v[2]})`;
}

// Un rettangolo con gli angoli tondi di raggio r.
function tondo(g, x, y, w, h, r) {
  g.beginPath(); g.roundRect(x, y, w, h, Math.min(r, h / 2, w / 2));
}

/* Lo stemma del livello come nel genere: una corona d'oro con tre punte squadrate, bordo scuro e il numero giallo
   in basso. x, y è il centro, w e h in punti. */
function stemma(g, x, y, w, h, livello) {
  const V = VISTA.vitaTorri, l = x - w / 2, r = x + w / 2, a = y - h / 2, b = y + h / 2, p = h * 0.3, q = w / 5;
  g.beginPath();
  g.moveTo(l, b); g.lineTo(l, a); g.lineTo(l + q, a); g.lineTo(l + q, a + p * 0.7); g.lineTo(x - q / 2, a + p * 0.7);
  g.lineTo(x - q / 2, a); g.lineTo(x + q / 2, a); g.lineTo(x + q / 2, a + p * 0.7); g.lineTo(r - q, a + p * 0.7);
  g.lineTo(r - q, a); g.lineTo(r, a); g.lineTo(r, b); g.closePath();
  g.lineJoin = 'round'; g.lineWidth = Math.max(1.5, w * 0.09); g.strokeStyle = V.bordoOro; g.stroke();
  const sf = g.createLinearGradient(0, a, 0, b);
  sf.addColorStop(0, V.oro); sf.addColorStop(1, V.oroScuro);
  g.fillStyle = sf; g.fill();
  g.font = `${Math.round(h * 0.72)}px ${LILITA}`; g.textAlign = 'center'; g.textBaseline = 'alphabetic';
  const ny = b - h * 0.12;
  g.lineWidth = Math.max(1.5, w * 0.1); g.strokeStyle = V.bordoOro; g.strokeText(String(livello), x, ny);
  g.fillStyle = V.oro; g.fillText(String(livello), x, ny);
}

/* Quanto sale una cifra di Lilita One sopra la riga, per un carattere grande 1: si misura una volta, a carattere
   caricato, così le cifre hanno l'altezza giusta. */
let salitaCifre = 0;
function salita(g) {
  if (salitaCifre) return salitaCifre;
  g.font = `100px ${LILITA}`;
  const m = g.measureText('0123456789');
  const v = m.actualBoundingBoxAscent / 100;
  if (document.fonts && document.fonts.check(`100px ${LILITA}`)) salitaCifre = v;
  return v || 0.7;
}

/* La vita di una torre copiata dalla foto del genere (VISTA.vitaTorri): corona a sinistra, barra a destra con la
   metà alta più chiara e il bordo scuro, cifre bianche tinte del colore della squadra sopra (avversario) o a cavallo
   sotto (le proprie). x, y è il centro della barra, k i punti di una casella. */
function vitaTorre(g, x, y, k, t, colore, livello) {
  const V = VISTA.vitaTorri, cw = V.corona[0] * k, ch = V.corona[1] * k;
  if (t.principale && t.vita >= t.vitaMax) { stemma(g, x, y, cw * V.coronaSola, ch * V.coronaSola, livello); return; }
  const lunga = (t.principale ? V.principale : V.barra) * k, alta = Math.max(5, V.alta * k), bordo = Math.max(1.5, V.bordo * k);
  const sx = x - (cw + lunga) / 2 + cw, sy = y - alta / 2, scuro = tono(colore, -0.62);
  // la barra: bordo scuro, vuoto scuro, poi la parte piena in due toni (alta chiara, bassa del colore)
  tondo(g, sx - bordo, sy - bordo, lunga + bordo * 2, alta + bordo * 2, alta * 0.35 + bordo);
  g.fillStyle = scuro; g.fill();
  const piena = lunga * Math.max(0, Math.min(1, t.vita / t.vitaMax));
  if (piena > 0) {
    g.save(); tondo(g, sx, sy, piena, alta, alta * 0.3); g.clip();
    g.fillStyle = colore; g.fillRect(sx, sy, piena, alta);
    g.fillStyle = tono(colore, 0.42); g.fillRect(sx, sy, piena, alta * V.luce);
    g.restore();
  }
  // le cifre: alte V.cifre, larghe V.largheCifre per quattro, con il bordo scuro della squadra
  const testo = String(t.vita), su = salita(g), dim = (V.cifre * k) / su;
  g.font = `${dim.toFixed(1)}px ${LILITA}`; g.textAlign = 'left'; g.textBaseline = 'alphabetic';
  const natura = g.measureText(testo).width;
  g.letterSpacing = `${((V.largheCifre * k * testo.length / 4 - natura) / testo.length).toFixed(2)}px`;
  const nx = sx + V.dentro * k, ny = t.lato === 0 ? y + V.cifre * k : sy;
  g.lineJoin = 'round'; g.lineWidth = Math.max(2, V.contorno * k * 2); g.strokeStyle = scuro;
  g.strokeText(testo, nx, ny);
  g.fillStyle = tono(colore, 1 - V.tinta); g.fillText(testo, nx, ny);
  g.letterSpacing = '0px';
  stemma(g, sx - cw / 2 - (t.principale ? 0 : V.staccoCorona * k), y, cw, ch, livello);
}

/* Il cerchio della gittata di una struttura mentre la si trascina: tratteggiato, con un velo chiaro dentro, disegnato
   sul prato (ogni punto del giro portato sullo schermo, così ha la prospettiva del campo). */
function gittata(g, vista, idCard, x, y) {
  const st = statistiche(idCard), G = VISTA.gittataStruttura, r = st.gittata + st.raggio;
  g.beginPath();
  for (let i = 0; i <= G.punti; i++) {
    const a = (i / G.punti) * Math.PI * 2, [px, py] = vista.proietta(x + Math.cos(a) * r, y + Math.sin(a) * r, 0);
    if (i) g.lineTo(px, py); else g.moveTo(px, py);
  }
  g.closePath();
  g.fillStyle = G.velo; g.fill();
  g.setLineDash([G.trattino, G.trattino]); g.lineWidth = G.linea; g.strokeStyle = G.bordo; g.stroke();
  g.setLineDash([]);
}

/* La barra della vita di un'unità: fondo scuro, bordo e parte piena del colore della squadra, così si capisce di chi
   è anche quando l'anello sotto è coperto. */
function barraUnita(g, x, y, larga, parte, colore) {
  const B = VISTA.barra, sx = Math.round(x - larga / 2), sy = Math.round(y);
  g.fillStyle = 'rgba(10,10,12,.85)'; g.fillRect(sx - B.bordo, sy - B.bordo, larga + B.bordo * 2, B.alta + B.bordo * 2);
  g.fillStyle = colore; g.fillRect(sx, sy, Math.round(larga * Math.max(0, Math.min(1, parte))), B.alta);
  g.strokeStyle = colore; g.lineWidth = B.bordo; g.strokeRect(sx - B.bordo / 2, sy - B.bordo / 2, larga + B.bordo, B.alta + B.bordo);
}

/* La targhetta del livello di un'unità (VISTA.livelloUnita), col punto in alto al centro. */
function targhetta(g, x, y, livello, colore) {
  const V = VISTA.livelloUnita, sx = Math.round(x - V.largo / 2), sy = Math.round(y);
  tondo(g, sx, sy, V.largo, V.alto, 4);
  g.fillStyle = tono(colore, -0.15); g.fill();
  g.lineWidth = 1.5; g.strokeStyle = tono(colore, -0.7); g.stroke();
  // due cifre stanno nella stessa targhetta, più piccole
  const testo = String(livello), corpo = Math.round(V.alto * V.cifra * (testo.length > 1 ? 0.8 : 1));
  g.font = `${corpo}px ${LILITA}`; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillStyle = COLORI.bianco; g.fillText(testo, sx + V.largo / 2, sy + V.alto / 2 + 0.5);
}

/* Dove mettere le barre perché non si coprano. barre: [{ x, y, larga, alta }] col punto in alto al centro di ognuna.
   Si sistemano dalla più lontana alla più vicina a chi guarda (y dello schermo che cresce; a pari y decide l'ordine
   d'arrivo, che è sempre lo stesso): una barra che ne tocca una già messa sale sopra di lei. Cambia solo la y. */
export function impilaBarre(barre) {
  const B = VISTA.barra, passo = (b) => (b.alta || B.alta) + B.bordo * 2 + B.stacco, messe = [];
  const tocca = (a, b) => Math.abs(a.x - b.x) < (a.larga + b.larga) / 2 + B.bordo * 2 + B.stacco && a.y < b.y + passo(b) && b.y < a.y + passo(a);
  for (const b of barre.map((v, i) => ({ v, i })).sort((p, q) => p.v.y - q.v.y || p.i - q.i).map((p) => p.v)) {
    for (let giro = 0; giro < B.pila; giro++) {
      const sotto = messe.find((m) => tocca(b, m));
      if (!sotto) break;
      b.y = sotto.y - passo(b);
    }
    messe.push(b);
  }
  return barre;
}

// Una corona piena (quella del logo, stilizzata), larga d.
function corona(g, x, y, d, colore) {
  const h = d * 0.75;
  g.fillStyle = colore; g.beginPath();
  g.moveTo(x - d / 2, y + h / 2); g.lineTo(x - d / 2, y - h / 2); g.lineTo(x - d / 4, y); g.lineTo(x, y - h / 2);
  g.lineTo(x + d / 4, y); g.lineTo(x + d / 2, y - h / 2); g.lineTo(x + d / 2, y + h / 2); g.closePath(); g.fill();
}

/* La fascia in alto, come nel genere: niente barra piena, un velo scuro che sfuma sul campo. A sinistra il nome
   dell'avversario, a destra il tempo (e sotto il fiato doppio quando c'è); le corone stanno sul bordo destro del
   campo, all'altezza del fossato: le sue sopra, le tue sotto. */
/* I due riquadri delle corone sul bordo destro, all'altezza del fossato: quello dell'altro sopra, il mio sotto. */
function tabelle(L, vista) {
  const [, fy] = vista.proietta(CAMPO.largo, (CAMPO.crestaDa + CAMPO.crestaA) / 2, 0);
  const d = L.alto * 0.36, w = d * 2.3, h = d * 1.45, x = L.w - w - 4;
  return [{ x, y: fy + 4, w, h, d }, { x, y: fy - h - 4, w, h, d }];
}
function barraAlta(g, L, s, nome, vista, momenti, ora) {
  const velo = g.createLinearGradient(0, 0, 0, L.alto * 1.5);
  velo.addColorStop(0, 'rgba(10,10,14,.78)'); velo.addColorStop(0.6, 'rgba(10,10,14,.45)'); velo.addColorStop(1, 'rgba(10,10,14,0)');
  g.fillStyle = velo; g.fillRect(0, 0, L.w, L.alto * 1.5);
  const m = L.alto / 2;
  g.textBaseline = 'middle'; g.textAlign = 'left';
  g.shadowColor = 'rgba(0,0,0,.7)'; g.shadowBlur = 4;
  g.font = `${Math.round(L.alto * 0.36)}px ${ANTON}`; g.fillStyle = COLORI.suo;
  g.fillText(nome.toUpperCase(), 12, m - L.alto * 0.13);
  g.font = `600 ${Math.round(L.alto * 0.19)}px ${MONT}`; g.fillStyle = 'rgba(255,255,255,.75)';
  g.fillText('AVVERSARIO', 12, m + L.alto * 0.24);
  g.shadowBlur = 0;
  const supp = s.fase === 'supplementari';
  const resta = Math.max(0, Math.ceil(((supp ? TEMPO.partita + TEMPO.supplementari : TEMPO.partita) - s.passo) / PASSI_SECONDO));
  const testo = `${Math.floor(resta / 60)}:${String(resta % 60).padStart(2, '0')}`;
  const bw = L.alto * 1.75, bx = L.w - bw - 8, by = 6, bh = L.alto - 12;
  g.fillStyle = 'rgba(23,23,28,.88)'; g.beginPath(); g.roundRect(bx, by, bw, bh, 8); g.fill();
  g.strokeStyle = 'rgba(255,255,255,.2)'; g.lineWidth = 2; g.stroke();
  g.textAlign = 'center';
  g.font = `600 ${Math.round(bh * 0.2)}px ${MONT}`; g.fillStyle = 'rgba(255,255,255,.6)';
  g.fillText(supp ? 'SUPPLEMENTARI' : 'TEMPO', bx + bw / 2, by + bh * 0.22);
  g.font = `${Math.round(bh * 0.5)}px ${ANTON}`; g.fillStyle = orologioRosso(resta) ? '#FF4D5E' : COLORI.bianco;
  g.fillText(testo, bx + bw / 2, by + bh * 0.68);
  // Il fiato doppio: un bollino viola «×2» sotto il tempo.
  if (supp || s.passo >= TEMPO.doppioDa) {
    const r = L.alto * 0.3, x = L.w - 8 - r, y = by + bh + r + 6;
    g.fillStyle = COLORI.viola; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
    g.strokeStyle = COLORI.bianco; g.lineWidth = 2; g.stroke();
    g.font = `${Math.round(r * 1.05)}px ${ANTON}`; g.fillStyle = COLORI.bianco; g.fillText('×2', x, y + 1);
  }
  // Le corone si vedono solo quando ne arriva una e nel finale, come nel genere: entrano ed escono dal bordo destro.
  const visto = punteggioVisto(momenti, ora);
  if (visto <= 0) return;
  const corone = coroneArrivate(momenti, s.giocatori.map((G) => G.corone), ora);
  g.save(); g.globalAlpha = visto;
  tabelle(L, vista).forEach(({ x, y, w, h, d }, lato) => {
    const col = lato === 0 ? COLORI.mio : COLORI.suo, px = x + (1 - visto) * (w + 4);
    g.fillStyle = 'rgba(23,23,28,.82)'; g.beginPath(); g.roundRect(px, y, w, h, 7); g.fill();
    g.strokeStyle = col; g.lineWidth = 2; g.stroke();
    corona(g, px + d * 0.7, y + h / 2, d, col);
    g.font = `${Math.round(d * 1.05)}px ${ANTON}`; g.fillStyle = COLORI.bianco; g.textAlign = 'center';
    g.fillText(String(corone[lato]), px + w - d * 0.62, y + h / 2 + 1);
  });
  g.restore();
}

// Un colore #RRGGBB con la trasparenza a (da 0 a 1).
const velato = (hex, a) => `rgba(${parseInt(hex.slice(1, 3), 16)},${parseInt(hex.slice(3, 5), 16)},${parseInt(hex.slice(5, 7), 16)},${a})`;

/* Sceglie il corpo più grande, da `massimo` in giù, con cui tutte le righe stanno in `largo` punti: così un nome
   lungo (CONTROPIEDE) si rimpicciolisce e resta intero. Lascia il font pronto e torna il corpo scelto. */
function corpoCheSta(g, righe, peso, massimo, largo) {
  let corpo = massimo;
  for (; corpo > 6; corpo -= 0.5) {
    g.font = `${peso} ${corpo}px ${MONT}`;
    if (righe.every((r) => g.measureText(r).width <= largo)) break;
  }
  g.font = `${peso} ${corpo}px ${MONT}`;
  return corpo;
}

/* Una carta in mano, come quella della home: cornice del colore del ruolo, il disegno a tutta carta (giocatore, Tito
   o azione), in basso la fascia scura col nome e la classe, in alto il fiato e il ruolo. Chi non si può ancora pagare
   è grigio e scuro, e riprende colore dal basso col fiato che arriva (quanto, da 0 a 1); il fiato che serve resta in
   chiaro. lampo: da 1 a 0 quando il fiato è appena bastato. */
function carta(g, box, id, quanto, scelta, livello = 1, lampo = 0) {
  const c = CARTE[id];
  const su = scelta && !box.prossima ? -8 : 0;
  const x = box.x, y = box.y + su, w = box.w, h = box.h, tondo = Math.min(10, w * 0.14), bordo = Math.max(2, w * 0.035);
  const colore = c.azione ? COLORI.ruoli.azione : COLORI.ruoli[c.ruolo];
  const ix = x + bordo, iy = y + bordo, iw = w - bordo * 2, ih = h - bordo * 2;
  g.fillStyle = colore; g.beginPath(); g.roundRect(x, y, w, h, tondo); g.fill();
  g.save();
  g.beginPath(); g.roundRect(ix, iy, iw, ih, tondo - bordo * 0.6); g.clip();
  // Il fondo: dal colore del ruolo, in alto, alla notte in basso.
  g.fillStyle = COLORI.notte; g.fillRect(ix, iy, iw, ih);
  const fondo = g.createLinearGradient(0, iy, 0, iy + ih);
  fondo.addColorStop(0, velato(colore, 0.8)); fondo.addColorStop(1, velato(colore, 0.2));
  g.fillStyle = fondo; g.fillRect(ix, iy, iw, ih);
  const im = figura(id);
  if (im && (c.azione || c.figura)) {
    // Il disegno dell'azione (o dei tifosi) è quadrato: sta nella parte alta, sopra il nome.
    const lato = c.figura ? Math.min(iw, ih * 0.72) : Math.min(iw * 0.86, ih * 0.6);
    g.drawImage(im, ix + (iw - lato) / 2, iy + ih * (c.figura ? 0.03 : 0.07), lato, lato);
  } else if (im) {
    // Il personaggio intero, alto quanto la carta e al centro.
    const largo = ih * (im.naturalWidth / im.naturalHeight);
    g.drawImage(im, ix + (iw - largo) / 2, iy, largo, ih);
  } else {
    g.fillStyle = COLORI.inchiostro; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `${Math.round(h * 0.3)}px ${ANTON}`;
    g.fillText(c.azione ? c.nome[0] : c.ruolo === 'L' ? '★' : c.ruolo, x + w / 2, iy + ih * 0.36);
  }
  g.textAlign = 'center'; g.textBaseline = 'middle';
  if (!box.prossima) {
    // La fascia in basso: nome (su due righe se ha due parole lunghe) e, per i giocatori, la classe.
    const nome = c.nome.toUpperCase(), righe = nome.length > 10 && nome.includes(' ') ? nome.split(' ') : [nome];
    const sotto = c.azione ? null : CLASSE[c.classe];
    const fascia = ih * (righe.length > 1 || sotto ? 0.3 : 0.2), fy = iy + ih - fascia;
    const ombra = g.createLinearGradient(0, fy - ih * 0.18, 0, fy);
    ombra.addColorStop(0, velato(COLORI.notte, 0)); ombra.addColorStop(1, velato(COLORI.notte, 0.86));
    g.fillStyle = ombra; g.fillRect(ix, fy - ih * 0.18, iw, ih * 0.18);
    g.fillStyle = velato(COLORI.notte, 0.86); g.fillRect(ix, fy, iw, fascia);
    g.fillStyle = COLORI.bianco;
    const corpo = corpoCheSta(g, righe, 800, Math.min(h * 0.115, w * 0.155), iw - 4);
    if (righe.length > 1) righe.forEach((r, i) => g.fillText(r, x + w / 2, fy + fascia * 0.3 + i * corpo * 1.08));
    else g.fillText(nome, x + w / 2, fy + fascia * (sotto ? 0.34 : 0.52));
    if (sotto) {
      g.fillStyle = 'rgba(255,255,255,.7)';
      corpoCheSta(g, [sotto], 600, Math.min(h * 0.075, w * 0.1), iw - 4);
      g.fillText(sotto, x + w / 2, fy + fascia * 0.74);
    }
  }
  g.restore();
  if (box.prossima) {
    g.fillStyle = 'rgba(255,255,255,.6)'; g.font = `600 ${Math.round(w * 0.2)}px ${MONT}`;
    g.fillText('POI', x + w / 2, y - 9);
    return;
  }
  // La sigla del ruolo in alto a destra: la stella per la leggendaria, niente per le azioni che hanno già il loro disegno.
  if (!c.azione) {
    const rr = Math.min(11, w * 0.13);
    g.fillStyle = colore; g.beginPath(); g.arc(x + w - 4 - rr, y + 4 + rr, rr, 0, Math.PI * 2); g.fill();
    g.strokeStyle = velato(COLORI.notte, 0.5); g.lineWidth = 1; g.stroke();
    g.fillStyle = COLORI.inchiostro; g.font = `${Math.round(rr * 1.4)}px ${ANTON}`;
    g.fillText(c.ruolo === 'L' ? '★' : c.ruolo, x + w - 4 - rr, y + 5 + rr);
  }
  if (quanto < 1) {
    const taglio = h * (1 - quanto);
    g.save(); g.beginPath(); g.roundRect(x, y, w, h, tondo); g.clip();
    // «saturation» toglie il colore a quello che c'è sotto (i filtri della tela su iPhone non ci sono)
    g.globalCompositeOperation = 'saturation'; g.fillStyle = '#808080'; g.fillRect(x, y, w, taglio);
    g.globalCompositeOperation = 'source-over'; g.fillStyle = `rgba(10,10,12,${VISTA.mano.velo})`; g.fillRect(x, y, w, taglio);
    g.fillStyle = 'rgba(255,255,255,.7)'; g.fillRect(x, y + taglio - 1, w, 1.5);
    g.restore();
  } else if (lampo > 0) { g.fillStyle = `rgba(255,255,255,${0.6 * lampo})`; g.beginPath(); g.roundRect(x, y, w, h, tondo); g.fill(); }
  if (scelta) { g.strokeStyle = COLORI.mio; g.lineWidth = 3; g.beginPath(); g.roundRect(x, y, w, h, tondo); g.stroke(); }
  // Il costo in fiato nel cerchio viola in alto a sinistra, sempre in chiaro.
  g.fillStyle = COLORI.viola; g.beginPath(); g.arc(x + 4, y + 4, Math.min(15, w * 0.17), 0, Math.PI * 2); g.fill();
  g.strokeStyle = COLORI.bianco; g.lineWidth = 2; g.stroke();
  g.fillStyle = COLORI.bianco; g.font = `${Math.round(Math.min(17, w * 0.2))}px ${ANTON}`;
  g.fillText(String(costo(id)), x + 4, y + 5);
  /* Il livello della carta (PR 2b), sopra la fascia del nome, come sulle carte della home; al primo livello niente,
     così chi non è ancora salito vede la carta di sempre. */
  if (livello > 1) {
    const testo = `Liv. ${livello}`, alto = Math.round(Math.min(12, w * 0.14));
    g.font = `800 ${alto}px ${MONT}`;
    const lw = g.measureText(testo).width + 8, ly = y + h - h * 0.3 - alto - 2;
    g.fillStyle = velato(COLORI.notte, 0.9); g.beginPath(); g.roundRect(x + (w - lw) / 2, ly, lw, alto + 4, 5); g.fill();
    g.fillStyle = COLORI.bianco; g.fillText(testo, x + w / 2, ly + alto / 2 + 2);
  }
}

function pannello(g, L, s, scelta, m, ora) {
  const y0 = L.h - L.basso;
  g.fillStyle = COLORI.inchiostro; g.fillRect(0, y0, L.w, L.basso);
  g.fillStyle = COLORI.viola; g.fillRect(0, y0, L.w, 2);
  const G = s.giocatori[0], F = L.fiato;
  const pieno = G.gocce / FIATO.goccePerPunto, tacca = F.w / FIATO.massimo;
  for (let i = 0; i < FIATO.massimo; i++) {
    const p = Math.max(0, Math.min(1, pieno - i));
    g.fillStyle = '#22222A'; g.fillRect(F.x + i * tacca + 1, F.y, tacca - 2, F.h);
    g.fillStyle = COLORI.mio; g.fillRect(F.x + i * tacca + 1, F.y, (tacca - 2) * p, F.h);
  }
  const tratto = (da, a) => { g.beginPath(); g.roundRect(F.x + da * tacca + 1, F.y, (a - da) * tacca - 2, F.h, 3); };
  // il fiato appena speso: un lampo bianco che si spegne
  const speso = lampoSpesa(m, ora);
  if (speso > 0) { tratto(m.spesa.dal, m.spesa.al); g.fillStyle = `rgba(255,255,255,${0.9 * speso})`; g.fill(); }
  // con una carta scelta: quello che costa, preso dal fiato che c'è, o fin dove deve arrivare il fiato se non basta
  if (scelta) {
    const c = costo(scelta), basta = pieno >= c;
    tratto(basta ? pieno - c : 0, basta ? pieno : c);
    if (basta) { g.fillStyle = 'rgba(255,255,255,.35)'; g.fill(); }
    g.strokeStyle = basta ? COLORI.bianco : 'rgba(255,255,255,.65)'; g.lineWidth = 2; g.stroke();
  }
  g.fillStyle = COLORI.viola; g.beginPath(); g.arc(F.x - 16, F.y + F.h / 2, F.h * 0.85, 0, Math.PI * 2); g.fill();
  g.strokeStyle = COLORI.bianco; g.lineWidth = 2; g.stroke();
  g.fillStyle = COLORI.bianco; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.font = `${Math.round(F.h * 1.05)}px ${ANTON}`; g.fillText(String(fiato(s, 0)), F.x - 16, F.y + F.h / 2 + 1);
  // «Poi» prima, così la carta che parte da lì le passa sopra
  const poi = L.carte.find((b) => b.prossima);
  if (G.coda[0]) carta(g, postoPoi(m, poi, ora), G.coda[0], 1, false);
  // quella in volo per ultima, sopra le altre
  for (const box of L.carte.filter((b) => !b.prossima).sort((a, b) => m.arrivo[a.indice] - m.arrivo[b.indice])) {
    const id = G.mano[box.indice];
    if (id) carta(g, postoCarta(m, box.indice, box, poi, ora), id, quantoFiato(G, id), scelta === id, livelloIn(s, 0, id), lampoPronta(m, box.indice, ora));
  }
}

/* Disegna tutto sopra la scena. vista dà proietta e cimaTorre; scritte sono i testi che salgono (torre caduta);
   mira: [x, y, valida] mentre si trascina una carta, o null. */
export function disegna(g, L, s, vista, pos, ora, scelta, nome, scritte, replay, mira, momenti) {
  g.clearRect(0, 0, L.w, L.h);
  const k = L.w / 18;
  if (scelta && mira && !CARTE[scelta].azione && statistiche(scelta).tipo === 'struttura' && statistiche(scelta).gittata) gittata(g, vista, scelta, mira[0], mira[1]);
  // Il livello di ogni unità e la barra di chi è ferito: prima si decide dove stanno tutti, poi si disegnano, così non si coprono.
  const barre = [], T = VISTA.livelloUnita;
  for (const u of s.unita) {
    if (s.passo < u.entraA) continue;
    const p = pos.get(u.id) || [u.x, u.y];
    // La barra di chi vola sta sopra la sua quota di volo, dove dice la sua posa, più su quanto più è grande il corpo.
    const classe = CARTE[u.carta].classe, corpo = VISTA.statura * (classe === 'mascotte' ? VISTA.mascotte : 1);
    const volo = VISTA.posaVolo[VISTA.posaVolo.diClasse[classe] || 'disteso'];
    // Chi sta a terra con la figurina ha la barra sopra la testa (vista.testa).
    const [x, y] = (u.tipo !== 'aria' && vista.testa(u.id)) || vista.proietta(p[0], p[1], u.tipo === 'aria' ? volo.quota + corpo * volo.barra : VISTA.sopraUnita);
    const barra = u.vita < u.vitaMax ? Math.round(Math.max(VISTA.barra.minima, u.raggio / 1000 * k * 1.6)) : 0;
    barre.push({ x, y: y - (T.alto - VISTA.barra.alta) / 2, larga: T.largo + (barra ? T.stacco + barra : 0), alta: T.alto, barra, parte: u.vita / u.vitaMax,
      livello: livelloIn(s, u.lato, u.carta), colore: u.lato === 0 ? COLORI.mio : COLORI.suo });
  }
  for (const b of impilaBarre(barre)) {
    if (b.barra) barraUnita(g, b.x + (b.larga - b.barra) / 2, b.y + (T.alto - VISTA.barra.alta) / 2, b.barra, b.parte, b.colore);
    targhetta(g, b.x - (b.larga - T.largo) / 2, b.y, b.livello, b.colore);
  }
  // La vita delle torri dopo quella delle unità: nessuna barra di chi le attacca la copre.
  for (const t of s.torri) {
    if (!t.viva || !vista.inPiedi(t.id)) continue;
    const col = t.lato === 0 ? COLORI.mio : COLORI.suo;
    const quota = t.lato === 0 ? vista.cimaTorre(t.id) * VISTA.vitaTorri.mia : vista.cimaTorre(t.id) + VISTA.sopraTorre;
    const [x, y] = vista.proietta(t.x, t.y, quota);
    vitaTorre(g, x, y, k, t, t.attiva ? col : COLORI.grigio, livelloTorri(s, t.lato));
  }
  for (const e of scritte) {
    const p = (ora - e.da) / e.dura;
    if (p < 0 || p > 1) continue;
    if (e.fermo) {
      // il nome della carta appena messa: fermo sopra il punto, sparisce alla fine
      const N = VISTA.nomeCarta, [px, py] = vista.proietta(e.x, e.y, N.quota);
      g.globalAlpha = p < N.sparisce ? 1 : (1 - p) / (1 - N.sparisce);
      g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 4; g.strokeStyle = COLORI.inchiostro;
      g.font = `${Math.round(k * 0.95)}px ${ANTON}`; g.strokeText(e.testo, px, py); g.fillStyle = e.colore; g.fillText(e.testo, px, py);
      if (e.sotto) {
        g.font = `800 ${Math.round(k * 0.4)}px ${MONT}`; g.lineWidth = 3;
        g.strokeText(e.sotto, px, py + k * 0.62); g.fillText(e.sotto, px, py + k * 0.62);
      }
      // il fiato speso, in un bollo viola che sale
      const W = VISTA.mano.meno, q = p / W.finche;
      if (e.costo && q < 1) {
        const r = k * W.raggio, by = py - k * (W.sopra + W.sale * (1 - (1 - q) ** 2));
        g.globalAlpha = Math.min(1, (1 - q) * 3);
        g.fillStyle = COLORI.viola; g.beginPath(); g.arc(px, by, r, 0, Math.PI * 2); g.fill();
        g.strokeStyle = COLORI.bianco; g.lineWidth = 2; g.stroke();
        g.font = `${Math.round(r * 1.15)}px ${ANTON}`; g.fillStyle = COLORI.bianco; g.fillText(`-${e.costo}`, px - r * 0.06, by + 1);
      }
      g.globalAlpha = 1;
      continue;
    }
    const [px, py] = vista.proietta(e.x, e.y, 3);
    g.globalAlpha = 1 - p;
    g.font = `${Math.round(k * 1.05)}px ${ANTON}`; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.lineWidth = 4; g.strokeStyle = COLORI.inchiostro; g.strokeText(e.testo, px, py - p * k * 2);
    g.fillStyle = e.colore; g.fillText(e.testo, px, py - p * k * 2);
    g.globalAlpha = 1;
  }
  barraAlta(g, L, s, nome, vista, momenti, ora);
  // nel finale le carte scendono via
  const via = carteVia(momenti, ora);
  g.save(); g.translate(0, L.basso * via);
  guardaMano(momenti.mano, s.giocatori[0], ora);
  if (via < 1) pannello(g, L, s, scelta, momenti.mano, ora);
  if (replay) {
    // nel replay le carte non si toccano: un velo sopra; la scritta e i tasti li porta la barra della pagina
    g.fillStyle = 'rgba(10,10,12,.86)'; g.fillRect(0, L.h - L.basso, L.w, L.basso);
  }
  g.restore();
  disegnaMomenti(g, momenti, ora, { proietta: vista.proietta, L, bersagli: tabelle(L, vista).map((t) => [t.x + t.d * 0.7, t.y + t.h / 2]),
    semplice: (c, x, y, d, lato) => corona(c, x, y, d, lato === 0 ? COLORI.mio : COLORI.suo) });
}

// Quale carta c'è sotto il dito: l'id della carta in mano, o null.
export function cartaSotto(L, s, x, y) {
  for (const b of L.carte) if (!b.prossima && x >= b.x && x <= b.x + b.w && y >= b.y - 10 && y <= b.y + b.h) return s.giocatori[0].mano[b.indice];
  return null;
}

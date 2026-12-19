/* Il tutorial della prima partita (piano, passo 3.2): cinque fumetti di Tito, 30-60 secondi in tutto.
   I primi tre fermano la partita finché non si fa quello che chiedono (il tempo non corre e il bot aspetta):
   il Fiato (si tocca per andare avanti), scegli una carta, mettila nella tua metà. Gli ultimi due lasciano andare la
   partita e spariscono da soli: difendi la Cesta e il Montale quando arriva un avversario, poi attacca la Guaita.
   Legge lo stato della partita e non lo cambia; i valori stanno in VISTA.tutorial (tre-torri/sim/config.js). */
import { CAMPO, TORRI, VISTA, PASSI_SECONDO } from '../sim/config.js';
import { zonaValida, costo, fiato } from '../sim/partita.js';

const PASSI = [
  { id: 'fiato', titolo: 'IL FIATO', testo: 'Si riempie da solo. Ogni carta costa i punti scritti nel suo cerchio viola.', ferma: true, tocca: true },
  { id: 'carta', titolo: 'SCEGLI UNA CARTA', testo: 'Toccala, oppure trascinala sul campo.', ferma: true },
  { id: 'meta', titolo: 'SCHIERALA', testo: 'Toccala nella tua metà del campo, prima del fiume: per esempio qui, davanti alla Cesta.', ferma: true },
  { id: 'difendi', titolo: 'DIFENDI', testo: 'Arriva un avversario! Proteggi la Cesta e il Montale: metti una carta vicino alla torre.' },
  { id: 'attacca', titolo: 'ATTACCA', testo: 'Butta giù la Cesta o il Montale, poi la Guaita: se cade la Guaita hai vinto!' },
];
const T = () => VISTA.tutorial;
const ANTON = 'Anton, Impact, sans-serif', MONT = 'Montserrat, sans-serif';

// Tito che indica, lo stesso dei consigli della home. La pagina sta in /tre-torri/, le immagini una cartella sopra.
let tito = null;
function disegnoTito() {
  if (!tito) { tito = new Image(); tito.src = '../img/indica.webp'; }
  return tito.complete && tito.naturalWidth ? tito : null;
}

/* Un tutorial nuovo, dal primo fumetto. passo: il numero del fumetto (PASSI.length a tutorial finito); mostra: se il
   fumetto si vede (Difendi aspetta che arrivi qualcuno); da: il passo della partita in cui è cominciata l'attesa o il
   fumetto; giocate: le carte messe fin lì; torre: la torre da difendere. */
export function nuovoTutorial() {
  disegnoTito();
  return { passo: 0, mostra: true, da: 0, giocate: 0, torre: null };
}
const adesso = (t) => PASSI[t.passo] || null;
export const finito = (t) => !t || t.passo >= PASSI.length;
// true se la partita deve aspettare (il tempo non corre, il bot non gioca).
export const ferma = (t) => !finito(t) && !!adesso(t).ferma;
// Il nome del fumetto di adesso, per le prove («difendi-attesa» finché nessun avversario è nella tua metà).
export const quale = (t) => (finito(t) ? 'fine' : adesso(t).id + (t.mostra ? '' : '-attesa'));

// Le carte messe da te, contando anche quelle appena chieste che la partita mette al passo dopo (s.giocate).
const messe = (s) => s.giocatori[0].giocate + s.giocate.filter((x) => x.giocatore === 0).length;

function vai(t, s, id) {
  t.passo = id === 'fine' ? PASSI.length : PASSI.findIndex((p) => p.id === id);
  t.da = s.passo; t.mostra = id !== 'difendi'; t.giocate = messe(s);
}

/* Un tocco sullo schermo: chiude il fumetto che si chiude toccando. Torna true se il tocco è servito a quello (e
   allora non tocca né carte né campo). */
export function tocco(t, s) {
  if (finito(t) || !adesso(t).tocca) return false;
  vai(t, s, PASSI[t.passo + 1].id);
  return true;
}

// Da chiamare a ogni fotogramma: passa al fumetto dopo quando si è fatto quello che chiedeva, o è passato il tempo.
export function avanzaTutorial(t, s, scelta) {
  if (finito(t)) return;
  if (s.fase === 'fine') { t.passo = PASSI.length; return; }
  const secondi = (s.passo - t.da) / PASSI_SECONDO, id = adesso(t).id;
  if (id === 'carta' && scelta) vai(t, s, 'meta');
  else if (id === 'meta' && !scelta) vai(t, s, messe(s) > t.giocate ? 'difendi' : 'carta');
  else if (id === 'difendi' && !t.mostra) {
    // un avversario nella tua metà: si difende la tua torre viva più vicina a lui
    const dentro = s.unita.find((u) => u.lato === 1 && s.passo >= u.entraA && zonaValida(s, 0, u.x, u.y));
    const mie = s.torri.filter((x) => x.lato === 0 && x.viva);
    if (dentro && mie.length) {
      t.torre = mie.reduce((a, b) => (Math.hypot(b.x - dentro.x, b.y - dentro.y) < Math.hypot(a.x - dentro.x, a.y - dentro.y) ? b : a)).id;
      t.mostra = true; t.da = s.passo; t.giocate = messe(s);
    } else if (secondi > T().attesa) vai(t, s, 'attacca');
  } else if (id === 'difendi') {
    if (secondi > T().difendi || (messe(s) > t.giocate && secondi > T().minimo)) vai(t, s, 'attacca');
  } else if (id === 'attacca' && secondi > T().attacca) vai(t, s, 'fine');
}

// Le righe di un testo che stanno in `largo` punti, col carattere già scelto.
function righe(g, testo, largo) {
  const out = [];
  let riga = '';
  for (const p of testo.split(' ')) {
    const prova = riga ? `${riga} ${p}` : p;
    if (riga && g.measureText(prova).width > largo) { out.push(riga); riga = p; } else riga = prova;
  }
  if (riga) out.push(riga);
  return out;
}

/* Il fumetto: riquadro scuro col bordo viola, Tito a sinistra, titolo giallo e testo bianco. y0: dove sta il bordo
   alto (o, con `su`, quello basso). Torna il riquadro disegnato. */
function fumetto(g, L, p, y0, su, ora) {
  const F = T().fumetto, w = Math.min(L.w * F.largo, 420), x = (L.w - w) / 2, pad = 12, lt = F.tito;
  const corpo = Math.round(Math.max(13, Math.min(15, L.w / 27)));
  g.font = `600 ${corpo}px ${MONT}`;
  const testo = righe(g, p.testo, w - lt - pad * 3);
  const tocca = p.tocca ? 'TOCCA PER CONTINUARE' : null;
  const h = Math.max(lt + pad, pad * 2 + 24 + testo.length * corpo * 1.32 + (tocca ? 22 : 0));
  const y = su ? y0 - h : y0;
  g.save();
  g.shadowColor = 'rgba(0,0,0,.5)'; g.shadowBlur = 12;
  g.fillStyle = F.sfondo; g.beginPath(); g.roundRect(x, y, w, h, 16); g.fill();
  g.shadowBlur = 0;
  g.strokeStyle = F.bordo; g.lineWidth = 2.5; g.stroke();
  const im = disegnoTito();
  if (im) {
    const alto = lt, largo = alto * (im.naturalWidth / im.naturalHeight);
    g.drawImage(im, x + pad + (lt - largo) / 2, y + (h - alto) / 2, largo, alto);
  }
  const tx = x + pad * 2 + lt;
  g.textAlign = 'left'; g.textBaseline = 'top';
  g.font = `${Math.round(corpo * 1.45)}px ${ANTON}`; g.fillStyle = F.titolo;
  g.fillText(p.titolo, tx, y + pad);
  g.font = `600 ${corpo}px ${MONT}`; g.fillStyle = '#FFFFFF';
  testo.forEach((r, i) => g.fillText(r, tx, y + pad + 24 + i * corpo * 1.32));
  if (tocca) {
    // la scritta per andare avanti respira piano, così si capisce che aspetta un tocco
    g.globalAlpha = 0.55 + 0.45 * Math.abs(Math.sin(ora * Math.PI));
    g.font = `800 ${Math.round(corpo * 0.75)}px ${MONT}`; g.fillStyle = F.titolo;
    g.fillText(tocca, tx, y + h - pad - corpo * 0.8);
    g.globalAlpha = 1;
  }
  g.restore();
  return { x, y, w, h };
}

// La freccia gialla che salta, con la punta in (x, y) rivolta in giù (o in su con `su`).
function freccia(g, x, y, ora, su = false) {
  const A = T().freccia, salto = Math.abs(Math.sin(ora * Math.PI * A.ritmo)) * A.salta, v = su ? -1 : 1;
  const py = y - v * salto, h = A.alta, l = A.larga;
  g.beginPath();
  g.moveTo(x, py);
  g.lineTo(x - l / 2, py - v * h * 0.55); g.lineTo(x - l / 5, py - v * h * 0.55); g.lineTo(x - l / 5, py - v * h);
  g.lineTo(x + l / 5, py - v * h); g.lineTo(x + l / 5, py - v * h * 0.55); g.lineTo(x + l / 2, py - v * h * 0.55);
  g.closePath();
  g.lineJoin = 'round'; g.lineWidth = 4; g.strokeStyle = A.contorno; g.stroke();
  g.fillStyle = A.colore; g.fill();
}

// Il bordo che pulsa attorno a un riquadro dello schermo.
function anelloRiquadro(g, x, y, w, h, ora) {
  const A = T().anello, f = (ora * A.ritmo) % 1, m = 3 + f * 8;
  g.save();
  g.globalAlpha = 1 - f; g.strokeStyle = A.colore; g.lineWidth = 3;
  g.beginPath(); g.roundRect(x - m, y - m, w + m * 2, h + m * 2, 10 + m); g.stroke();
  g.globalAlpha = 1; g.lineWidth = 2.5;
  g.beginPath(); g.roundRect(x - 3, y - 3, w + 6, h + 6, 10); g.stroke();
  g.restore();
}

// Il cerchio che pulsa sul prato attorno a (x, y), r in millesimi di casella come la partita.
function anelloPrato(g, vista, x, y, r, ora) {
  const A = T().anello, f = (ora * A.ritmo) % 1;
  g.save(); g.strokeStyle = A.colore;
  for (const [k, a, sp] of [[1, 1, 2.5], [1 + f * 0.45, 1 - f, 3]]) {
    g.globalAlpha = a; g.lineWidth = sp; g.beginPath();
    for (let i = 0; i <= 40; i++) {
      const an = (i / 40) * Math.PI * 2, [px, py] = vista.proietta(x + Math.cos(an) * r * k, y + Math.sin(an) * r * k, 0.05);
      if (i) g.lineTo(px, py); else g.moveTo(px, py);
    }
    g.stroke();
  }
  g.restore();
}

// Il punto dove mettere la prima carta: davanti alla tua Cesta, a metà tra la torre e il fiume.
function puntoMeta(s) {
  const x = TORRI.cesta.x, y = Math.round((TORRI.cesta.y + CAMPO.crestaA) / 2);
  return zonaValida(s, 0, x, y) ? [x, y] : [CAMPO.largo / 2, Math.round((CAMPO.crestaA + CAMPO.lungo) / 2)];
}

/* Disegna il fumetto di adesso e quello che indica. Va disegnato sopra tutto il resto (dopo `disegna` di hud.js). */
export function disegnaTutorial(g, L, s, vista, t, ora) {
  if (finito(t) || !t.mostra) return;
  const p = adesso(t), F = T().fumetto, sopraCarte = L.h - L.basso - F.stacco - T().freccia.alta - 22;
  if (p.ferma) {
    // la partita aspetta: un velo leggero sul campo, così si capisce che è ferma
    g.fillStyle = 'rgba(10,10,14,.28)'; g.fillRect(0, L.alto, L.w, L.h - L.alto - L.basso);
  }
  if (p.id === 'fiato') {
    const B = L.fiato, x = B.x - 16 - B.h, w = B.w + 16 + B.h;
    anelloRiquadro(g, x, B.y - 2, w, B.h + 4, ora);
    freccia(g, B.x + B.w * 0.25, B.y - 8, ora);
    fumetto(g, L, p, sopraCarte, true, ora);
  } else if (p.id === 'carta') {
    // la prima carta che si può pagare (o la prima della mano)
    const G = s.giocatori[0], f = fiato(s, 0);
    const box = L.carte.find((b) => !b.prossima && G.mano[b.indice] && costo(G.mano[b.indice]) <= f) || L.carte[0];
    anelloRiquadro(g, box.x, box.y, box.w, box.h, ora);
    freccia(g, box.x + box.w / 2, box.y - 12, ora);
    fumetto(g, L, p, sopraCarte, true, ora);
  } else if (p.id === 'meta') {
    const [x, y] = puntoMeta(s), [px, py] = vista.proietta(x, y, 0);
    anelloPrato(g, vista, x, y, T().anello.raggio * 1000, ora);
    freccia(g, px, py - 6, ora);
    fumetto(g, L, p, L.alto + F.stacco, false, ora);
  } else if (p.id === 'difendi') {
    const torre = s.torri.find((x) => x.id === t.torre);
    if (torre) {
      anelloPrato(g, vista, torre.x, torre.y, torre.raggio + 500, ora);
      const [px, py] = vista.proietta(torre.x, torre.y, vista.cimaTorre(torre.id) + 1.2);
      freccia(g, px, py, ora);
    }
    fumetto(g, L, p, L.alto + F.stacco, false, ora);
  } else if (p.id === 'attacca') {
    const guaita = s.torri.find((x) => x.lato === 1 && x.principale && x.viva);
    if (guaita) {
      anelloPrato(g, vista, guaita.x, guaita.y, guaita.raggio + 600, ora);
      const [px, py] = vista.proietta(guaita.x, guaita.y, 0);
      freccia(g, px, py + 24, ora, true);
    }
    fumetto(g, L, p, sopraCarte + T().freccia.alta, true, ora);
  }
}

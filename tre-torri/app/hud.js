/* Quello che si legge sopra la scena 3D, disegnato su una tela 2D trasparente: in alto avversario, corone e tempo;
   sopra torri e unità colpite le barre della vita; in basso il fiato, le 4 carte in mano e la prossima.
   Colori di Fantatitano: viola #4B06FC, inchiostro, bianco; viola chiaro per te, arancio per l'avversario. */
import { CARTE, FIATO, MAZZO, TEMPO, PASSI_SECONDO, VISTA, PERSONAGGI } from '../sim/config.js';
import { fiato, costo } from '../sim/partita.js';

export const COLORI = { inchiostro: '#0A0A0C', viola: '#4B06FC', mio: VISTA.mio, suo: VISTA.suo, bianco: '#FFFFFF', grigio: '#3A3A44',
  ruoli: { P: '#E8B64C', D: '#5BE37A', C: '#3FC6FF', A: '#FF4D5E', L: '#B57BFF', azione: '#F2F2F2' } };
const ANTON = 'Anton, Impact, sans-serif', MONT = 'Montserrat, sans-serif';
const CLASSE = { portiere: 'PORTIERE', difensore: 'DIFENSORE', mediano: 'MEDIANO', regista: 'REGISTA', ala: 'ALA', bomber: 'BOMBER', mascotte: 'LEGGENDARIA', terzino: 'TERZINO', curva: 'CURVA' };

/* La card 2D del giocatore, scaricata la prima volta che serve. Finché non è arrivata, o se non arriva, si vede la
   sigla del ruolo. */
const foto = new Map();
export const urlRitratto = (id) => (CARTE[id] && CARTE[id].ritratto ? PERSONAGGI.ritratti + CARTE[id].ritratto : null);
function ritratto(id) {
  const url = urlRitratto(id);
  if (!url) return null;
  if (!foto.has(url)) { const im = new Image(); im.crossOrigin = 'anonymous'; im.src = url; foto.set(url, im); }
  const im = foto.get(url);
  return im.complete && im.naturalWidth ? im : null;
}

// Le card di tutti i giocatori scaricate all'avvio, così menu, mazzo e mano le hanno già.
export const precaricaRitratti = (ids) => ids.forEach(ritratto);

/* Dove sta ogni cosa: barra in alto, pannello in basso con fiato e carte (la prossima a destra, più piccola). */
export function impagina(w, h) {
  const alto = Math.round(Math.min(58, h * 0.075));
  const gap = Math.max(6, w * 0.016);
  const prossima = Math.min(58, w * 0.13);
  const larga = Math.min(92, (w - prossima - gap * (MAZZO.mano + 2.5)) / MAZZO.mano);
  const altaC = Math.round(larga * 1.3);
  const fiatoH = 18;
  const basso = Math.round(10 + fiatoH + 10 + altaC + 12);
  const y0 = h - basso;
  const fiatoB = { x: gap + 30, y: y0 + 10, w: w - gap * 2 - 34, h: fiatoH };
  const yC = y0 + 10 + fiatoH + 10, carte = [];
  for (let i = 0; i < MAZZO.mano; i++) carte.push({ x: gap + i * (larga + gap), y: yC, w: larga, h: altaC, indice: i });
  carte.push({ x: w - gap - prossima, y: yC + altaC - prossima * 1.3, w: prossima, h: prossima * 1.3, prossima: true });
  return { w, h, alto, basso, carte, fiato: fiatoB };
}

function barra(g, x, y, larga, parte, colore) {
  g.fillStyle = 'rgba(0,0,0,.6)'; g.fillRect(x - larga / 2 - 1, y - 1, larga + 2, 7);
  g.fillStyle = colore; g.fillRect(x - larga / 2, y, larga * Math.max(0, parte), 5);
}

// Una corona piena (quella del logo, stilizzata), larga d.
function corona(g, x, y, d, colore) {
  const h = d * 0.75;
  g.fillStyle = colore; g.beginPath();
  g.moveTo(x - d / 2, y + h / 2); g.lineTo(x - d / 2, y - h / 2); g.lineTo(x - d / 4, y); g.lineTo(x, y - h / 2);
  g.lineTo(x + d / 4, y); g.lineTo(x + d / 2, y - h / 2); g.lineTo(x + d / 2, y + h / 2); g.closePath(); g.fill();
}

function barraAlta(g, L, s, nome) {
  g.fillStyle = COLORI.inchiostro; g.fillRect(0, 0, L.w, L.alto);
  g.fillStyle = COLORI.viola; g.fillRect(0, L.alto - 2, L.w, 2);
  const m = L.alto / 2;
  g.textBaseline = 'middle'; g.textAlign = 'left';
  g.font = `${Math.round(L.alto * 0.36)}px ${ANTON}`; g.fillStyle = COLORI.suo;
  g.fillText(nome.toUpperCase(), 12, m - L.alto * 0.13);
  g.font = `600 ${Math.round(L.alto * 0.19)}px ${MONT}`; g.fillStyle = 'rgba(255,255,255,.55)';
  g.fillText('AVVERSARIO', 12, m + L.alto * 0.24);
  // Le corone al centro: le sue a sinistra, le tue a destra.
  const d = L.alto * 0.34, cx = L.w / 2;
  for (const [lato, x, col] of [[1, cx - d * 1.6, COLORI.suo], [0, cx + d * 1.6, COLORI.mio]]) {
    corona(g, x - d * 0.55, m, d, col);
    g.font = `${Math.round(L.alto * 0.42)}px ${ANTON}`; g.fillStyle = COLORI.bianco; g.textAlign = 'left';
    g.fillText(String(s.giocatori[lato].corone), x + d * 0.15, m + 1);
  }
  const supp = s.fase === 'supplementari';
  const resta = Math.max(0, Math.ceil(((supp ? TEMPO.partita + TEMPO.supplementari : TEMPO.partita) - s.passo) / PASSI_SECONDO));
  const testo = `${Math.floor(resta / 60)}:${String(resta % 60).padStart(2, '0')}`;
  const bw = L.alto * 1.8, bx = L.w - bw - 8, by = 6, bh = L.alto - 12;
  g.fillStyle = '#17171C'; g.beginPath(); g.roundRect(bx, by, bw, bh, 8); g.fill();
  const doppio = supp || s.passo >= TEMPO.doppioDa;
  g.strokeStyle = doppio ? COLORI.mio : 'rgba(255,255,255,.2)'; g.lineWidth = 2; g.stroke();
  g.textAlign = 'center';
  g.font = `600 ${Math.round(bh * 0.2)}px ${MONT}`; g.fillStyle = 'rgba(255,255,255,.6)';
  g.fillText(supp ? 'SUPPLEMENTARI' : doppio ? 'FIATO ×2' : 'TEMPO', bx + bw / 2, by + bh * 0.22);
  g.font = `${Math.round(bh * 0.5)}px ${ANTON}`; g.fillStyle = resta <= 10 ? '#FF4D5E' : COLORI.bianco;
  g.fillText(testo, bx + bw / 2, by + bh * 0.68);
}

function carta(g, box, id, pronta, scelta) {
  const c = CARTE[id];
  const su = scelta && !box.prossima ? -8 : 0;
  const x = box.x, y = box.y + su, w = box.w, h = box.h;
  const colore = c.azione ? COLORI.ruoli.azione : COLORI.ruoli[c.ruolo];
  g.fillStyle = '#17171C'; g.beginPath(); g.roundRect(x, y, w, h, 10); g.fill();
  g.fillStyle = colore; g.beginPath(); g.roundRect(x + 3, y + 3, w - 6, h * 0.5, 8); g.fill();
  g.fillStyle = COLORI.inchiostro; g.textAlign = 'center'; g.textBaseline = 'middle';
  // Nella parte colorata il giocatore, viso e busto della sua card. Senza card la sigla del ruolo, o l'iniziale
  // dell'azione. Sotto il nome.
  const im = ritratto(id);
  if (im) {
    const fw = w - 6, fh = h * 0.5, sh = im.naturalWidth * (fh / fw);
    g.save(); g.beginPath(); g.roundRect(x + 3, y + 3, fw, fh, 8); g.clip();
    g.drawImage(im, 0, 0, im.naturalWidth, Math.min(sh, im.naturalHeight), x + 3, y + 3, fw, fh);
    g.restore();
    // La sigla del ruolo piccola, in alto a destra.
    const rr = Math.min(11, w * 0.13);
    g.fillStyle = colore; g.beginPath(); g.arc(x + w - 4 - rr, y + 4 + rr, rr, 0, Math.PI * 2); g.fill();
    g.fillStyle = COLORI.inchiostro; g.font = `${Math.round(rr * 1.4)}px ${ANTON}`;
    g.fillText(c.ruolo, x + w - 4 - rr, y + 5 + rr);
  } else {
    g.font = `${Math.round(h * 0.24)}px ${ANTON}`;
    g.fillText(c.azione ? c.nome[0] : c.ruolo === 'L' ? '★' : c.ruolo, x + w / 2, y + 3 + h * 0.25);
  }
  if (box.prossima) {
    g.fillStyle = 'rgba(255,255,255,.6)'; g.font = `600 ${Math.round(w * 0.2)}px ${MONT}`;
    g.fillText('POI', x + w / 2, y - 9);
  } else {
    g.fillStyle = COLORI.bianco; g.font = `800 ${Math.round(Math.min(h * 0.11, w * 0.15))}px ${MONT}`;
    const nome = c.nome.toUpperCase();
    const righe = nome.length > 10 && nome.includes(' ') ? nome.split(' ') : [nome];
    righe.forEach((r, i) => g.fillText(r, x + w / 2, y + h * (righe.length > 1 ? 0.65 : 0.7) + i * h * 0.12, w - 6));
    g.fillStyle = 'rgba(255,255,255,.55)'; g.font = `600 ${Math.round(Math.min(h * 0.075, w * 0.1))}px ${MONT}`;
    g.fillText(c.azione ? 'AZIONE' : CLASSE[c.classe], x + w / 2, y + h * 0.88, w - 6);
    // Il costo in fiato nel cerchio viola in alto a sinistra.
    g.fillStyle = COLORI.viola; g.beginPath(); g.arc(x + 4, y + 4, Math.min(15, w * 0.17), 0, Math.PI * 2); g.fill();
    g.strokeStyle = COLORI.bianco; g.lineWidth = 2; g.stroke();
    g.fillStyle = COLORI.bianco; g.font = `${Math.round(Math.min(17, w * 0.2))}px ${ANTON}`;
    g.fillText(String(costo(id)), x + 4, y + 5);
  }
  if (!pronta && !box.prossima) { g.fillStyle = 'rgba(10,10,12,.6)'; g.beginPath(); g.roundRect(x, y, w, h, 10); g.fill(); }
  if (scelta && !box.prossima) { g.strokeStyle = COLORI.mio; g.lineWidth = 3; g.beginPath(); g.roundRect(x, y, w, h, 10); g.stroke(); }
}

function pannello(g, L, s, scelta) {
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
  g.fillStyle = COLORI.viola; g.beginPath(); g.arc(F.x - 16, F.y + F.h / 2, F.h * 0.85, 0, Math.PI * 2); g.fill();
  g.strokeStyle = COLORI.bianco; g.lineWidth = 2; g.stroke();
  g.fillStyle = COLORI.bianco; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.font = `${Math.round(F.h * 1.05)}px ${ANTON}`; g.fillText(String(fiato(s, 0)), F.x - 16, F.y + F.h / 2 + 1);
  const f = fiato(s, 0);
  for (const box of L.carte) {
    const id = box.prossima ? G.coda[0] : G.mano[box.indice];
    if (id) carta(g, box, id, costo(id) <= f, !box.prossima && scelta === id);
  }
}

/* Disegna tutto sopra la scena. vista dà proietta e cimaTorre; scritte sono i testi che salgono (torre caduta). */
export function disegna(g, L, s, vista, pos, ora, scelta, nome, scritte, replay) {
  g.clearRect(0, 0, L.w, L.h);
  const k = L.w / 18;
  for (const t of s.torri) {
    if (!t.viva) continue;
    const col = t.lato === 0 ? COLORI.mio : COLORI.suo;
    const [x, y] = vista.proietta(t.x, t.y, vista.cimaTorre(t.id) + VISTA.sopraTorre);
    barra(g, x, y, t.raggio / 1000 * k * 1.3, t.vita / t.vitaMax, t.attiva ? col : COLORI.grigio);
    g.font = `${Math.max(10, Math.round(k * 0.45))}px ${ANTON}`; g.textAlign = 'center'; g.textBaseline = 'bottom'; g.fillStyle = COLORI.bianco;
    g.fillText(String(t.vita), x, y - 1);
  }
  for (const u of s.unita) {
    if (u.vita >= u.vitaMax || s.passo < u.entraA) continue;
    const p = pos.get(u.id) || [u.x, u.y];
    const [x, y] = vista.proietta(p[0], p[1], VISTA.sopraUnita + (u.tipo === 'aria' ? VISTA.volo : 0));
    barra(g, x, y, Math.max(16, u.raggio / 1000 * k * 1.6), u.vita / u.vitaMax, u.lato === 0 ? COLORI.mio : COLORI.suo);
  }
  for (const e of scritte) {
    const p = (ora - e.da) / e.dura;
    if (p < 0 || p > 1) continue;
    const [px, py] = vista.proietta(e.x, e.y, 3);
    g.globalAlpha = 1 - p;
    g.font = `${Math.round(k * 1.05)}px ${ANTON}`; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.lineWidth = 4; g.strokeStyle = COLORI.inchiostro; g.strokeText(e.testo, px, py - p * k * 2);
    g.fillStyle = e.colore; g.fillText(e.testo, px, py - p * k * 2);
    g.globalAlpha = 1;
  }
  barraAlta(g, L, s, nome);
  pannello(g, L, s, scelta);
  if (replay) {
    g.fillStyle = 'rgba(10,10,12,.55)'; g.fillRect(0, L.h - L.basso, L.w, L.basso);
    g.fillStyle = COLORI.bianco; g.font = `${Math.round(L.basso * 0.22)}px ${ANTON}`; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('REPLAY', L.w / 2, L.h - L.basso / 2);
  }
}

// Quale carta c'è sotto il dito: l'id della carta in mano, o null.
export function cartaSotto(L, s, x, y) {
  for (const b of L.carte) if (!b.prossima && x >= b.x && x <= b.x + b.w && y >= b.y - 10 && y <= b.y + b.h) return s.giocatori[0].mano[b.indice];
  return null;
}

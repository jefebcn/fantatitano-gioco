/* Disegno della partita su una tela 2D: campo, torri, calciatori, colpi e la parte bassa con fiato e carte.
   Legge lo stato delle regole e non lo cambia mai. Colori e caratteri di Fantatitano: inchiostro, lime, viola,
   Anton per i numeri e i titoli, Montserrat per i testi. */
import { CAMPO, CARTE, FIATO, MANO } from './valori.js';
import { nellaMeta, tempoRestante } from './regole.js';

export const COLORI = {
  inchiostro: '#0A0A0C', lime: '#D9F51F', viola: '#4B06FC', violaChiaro: '#8F6BFF', bianco: '#FFFFFF',
  erba: '#123A22', erba2: '#154428', linee: 'rgba(255,255,255,.55)', grigio: '#3A3A44',
  ruoli: { P: '#E8B64C', D: '#5BE37A', C: '#3FC6FF', A: '#FF4D5E' },
};
const ANTON = 'Anton, Impact, sans-serif', MONT = 'Montserrat, sans-serif';

/* Dove sta ogni cosa sullo schermo: in alto la barra del tempo, in mezzo il campo, in basso fiato e carte.
   Restituisce la scala (pixel per casella) e gli angoli, in pixel della tela. */
export function impagina(w, h) {
  const alto = Math.round(Math.min(64, h * 0.075));
  const basso = Math.round(Math.min(h * 0.24, w * 0.42 + 40));
  const scala = Math.min(w / CAMPO.largo, (h - alto - basso) / CAMPO.lungo);
  const cw = scala * CAMPO.largo, ch = scala * CAMPO.lungo;
  const cx = (w - cw) / 2, cy = alto + (h - alto - basso - ch) / 2;
  const gap = Math.max(6, w * 0.018);
  const largaCarta = Math.min(110, (w - gap * (MANO + 2)) / (MANO + 0.7));
  const carte = [];
  const yCarte = h - basso + 42;
  const altaCarta = Math.min(basso - 52, largaCarta * 1.3);
  const x0 = (w - (largaCarta * (MANO + 0.6) + gap * MANO)) / 2;
  carte.push({ x: x0, y: yCarte + altaCarta * 0.35, w: largaCarta * 0.6, h: altaCarta * 0.65, prossima: true });
  for (let i = 0; i < MANO; i++) carte.push({ x: x0 + largaCarta * 0.6 + gap + i * (largaCarta + gap), y: yCarte, w: largaCarta, h: altaCarta, indice: i });
  return { w, h, alto, basso, scala, cx, cy, cw, ch, carte, fiato: { x: x0 + largaCarta * 0.6 + gap, y: h - basso + 12, w: MANO * largaCarta + (MANO - 1) * gap, h: 20 } };
}

// Da caselle a pixel e ritorno.
export const aPixel = (L, x, y) => [L.cx + x * L.scala, L.cy + y * L.scala];
export const aCasella = (L, px, py) => [(px - L.cx) / L.scala, (py - L.cy) / L.scala];

function campo(g, L, scelta) {
  const { scala: k } = L;
  for (let i = 0; i < CAMPO.lungo / 2; i++) {
    g.fillStyle = i % 2 ? COLORI.erba : COLORI.erba2;
    g.fillRect(L.cx, L.cy + i * 2 * k, L.cw, 2 * k + 1);
  }
  g.strokeStyle = COLORI.linee;
  g.lineWidth = Math.max(1.5, k * 0.08);
  g.strokeRect(L.cx + k * 0.3, L.cy + k * 0.3, L.cw - k * 0.6, L.ch - k * 0.6);
  // Le due aree di rigore davanti alle Guaite e il cerchio di centrocampo.
  for (const [y0, verso] of [[CAMPO.lungo - 0.3, -1], [0.3, 1]]) {
    const [ax, ay] = aPixel(L, 3, y0);
    g.strokeRect(ax, ay, 12 * k, verso * 5.5 * k);
    const [bx, by] = aPixel(L, 6, y0);
    g.strokeRect(bx, by, 6 * k, verso * 2.2 * k);
  }
  const [mx, my] = aPixel(L, CAMPO.largo / 2, CAMPO.lungo / 2);
  g.beginPath(); g.arc(mx, my, 3 * k, 0, Math.PI * 2); g.stroke();
  // Il centrocampo è una barriera viola; i due ponti sono i varchi.
  const [fx, fy] = aPixel(L, 0, CAMPO.fiumeDa);
  g.fillStyle = COLORI.viola;
  g.fillRect(fx, fy, L.cw, (CAMPO.fiumeA - CAMPO.fiumeDa) * k);
  g.fillStyle = 'rgba(255,255,255,.08)';
  for (let x = 0; x < CAMPO.largo; x += 1) g.fillRect(L.cx + x * k + k * 0.1, fy + k * 0.15, k * 0.8, (CAMPO.fiumeA - CAMPO.fiumeDa) * k - k * 0.3);
  for (const p of CAMPO.ponti) {
    const [px] = aPixel(L, p - CAMPO.ponte, 0);
    g.fillStyle = COLORI.erba2;
    g.fillRect(px, fy, CAMPO.ponte * 2 * k, (CAMPO.fiumeA - CAMPO.fiumeDa) * k);
    g.fillStyle = COLORI.lime;
    g.fillRect(px - 2, fy, 3, (CAMPO.fiumeA - CAMPO.fiumeDa) * k);
    g.fillRect(px + CAMPO.ponte * 2 * k - 1, fy, 3, (CAMPO.fiumeA - CAMPO.fiumeDa) * k);
  }
  // Mentre si trascina un calciatore: la propria metà si illumina, il resto si scurisce.
  if (scelta && CARTE[scelta].tipo === 'unita') {
    const [, y0] = aPixel(L, 0, CAMPO.metaDa);
    g.fillStyle = 'rgba(0,0,0,.35)';
    g.fillRect(L.cx, L.cy, L.cw, y0 - L.cy);
    g.fillStyle = 'rgba(217,245,31,.10)';
    g.fillRect(L.cx, y0, L.cw, L.cy + L.ch - y0);
    g.strokeStyle = COLORI.lime; g.setLineDash([8, 6]); g.lineWidth = 2;
    g.beginPath(); g.moveTo(L.cx, y0); g.lineTo(L.cx + L.cw, y0); g.stroke(); g.setLineDash([]);
  }
}

function barraVita(g, x, y, larga, parte, colore) {
  g.fillStyle = 'rgba(0,0,0,.6)';
  g.fillRect(x - larga / 2 - 1, y - 1, larga + 2, 7);
  g.fillStyle = colore;
  g.fillRect(x - larga / 2, y, larga * Math.max(0, parte), 5);
}

function torre(g, L, t, io) {
  const [x, y] = aPixel(L, t.x, t.y);
  const r = t.raggio * L.scala;
  const mia = t.lato === io;
  const colore = mia ? COLORI.lime : COLORI.violaChiaro;
  if (!t.viva) {
    g.fillStyle = 'rgba(0,0,0,.45)';
    g.beginPath(); g.arc(x, y, r * 0.9, 0, Math.PI * 2); g.fill();
    g.fillStyle = 'rgba(255,255,255,.25)'; g.font = `${Math.round(r * 0.7)}px ${ANTON}`; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('✕', x, y);
    return;
  }
  g.fillStyle = COLORI.inchiostro;
  g.beginPath(); g.roundRect(x - r, y - r, r * 2, r * 2, r * 0.35); g.fill();
  g.lineWidth = Math.max(2, r * 0.14);
  g.strokeStyle = t.sveglia ? colore : COLORI.grigio;
  g.stroke();
  // Merli della torre, come quelle del Titano.
  g.fillStyle = t.sveglia ? colore : COLORI.grigio;
  const m = r * 0.32;
  for (let i = -1; i <= 1; i++) g.fillRect(x + i * m * 1.2 - m / 2, y - r * 0.55, m, m * 0.9);
  g.fillRect(x - r * 0.55, y - r * 0.2, r * 1.1, r * 0.75);
  g.fillStyle = COLORI.inchiostro;
  g.fillRect(x - r * 0.14, y + r * 0.12, r * 0.28, r * 0.43);
  barraVita(g, x, y - r - 9, r * 2, t.vita / t.vitaMax, colore);
  g.font = `${Math.max(10, Math.round(L.scala * 0.5))}px ${ANTON}`;
  g.textAlign = 'center'; g.textBaseline = 'bottom'; g.fillStyle = COLORI.bianco;
  g.fillText(String(Math.ceil(t.vita)), x, y - r - 10);
  // Il nome della torre va verso il centro del campo: sotto per quelle in alto, sopra la vita per quelle in basso.
  g.font = `600 ${Math.max(9, Math.round(L.scala * 0.42))}px ${MONT}`;
  g.fillStyle = 'rgba(255,255,255,.8)';
  const nome = { cesta: 'CESTA', montale: 'MONTALE', guaita: 'GUAITA' }[t.nome];
  const sopra = t.y > CAMPO.lungo / 2;
  g.textBaseline = sopra ? 'bottom' : 'top';
  g.fillText(nome, x, sopra ? y - r - 12 - Math.max(10, Math.round(L.scala * 0.5)) : y + r + 2);
}

function calciatore(g, L, u, x0, y0, s, io) {
  const c = CARTE[u.carta];
  const [x, y] = aPixel(L, x0, y0);
  const r = u.raggio * L.scala;
  const mia = u.lato === io;
  const nascosto = s.t < u.compare;
  g.globalAlpha = nascosto ? 0.35 : 1;
  g.fillStyle = 'rgba(0,0,0,.35)';
  g.beginPath(); g.ellipse(x, y + r * 0.6, r, r * 0.45, 0, 0, Math.PI * 2); g.fill();
  g.fillStyle = COLORI.ruoli[c.ruolo];
  g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
  g.lineWidth = Math.max(2, r * 0.22);
  g.strokeStyle = mia ? COLORI.lime : COLORI.viola;
  g.stroke();
  if (s.t < u.fermoFino) {
    g.strokeStyle = COLORI.bianco; g.setLineDash([4, 3]); g.lineWidth = 2;
    g.beginPath(); g.arc(x, y, r + 4, 0, Math.PI * 2); g.stroke(); g.setLineDash([]);
  }
  g.fillStyle = COLORI.inchiostro;
  g.font = `${Math.round(r * (c.sigla.length > 1 ? 0.85 : 1.1))}px ${ANTON}`;
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(c.sigla, x, y + 1);
  if (!nascosto && u.vita < u.vitaMax) barraVita(g, x, y - r - 7, Math.max(16, r * 2), u.vita / u.vitaMax, mia ? COLORI.lime : COLORI.violaChiaro);
  g.globalAlpha = 1;
}

/* Gli effetti durano poco e non fanno parte delle regole: tiri in volo, colpi, aree delle azioni, torri che cadono.
   La lista sta in «effetti», con l'ora in secondi dell'orologio della pagina. */
function effetti(g, L, lista, ora) {
  for (const e of lista) {
    const p = (ora - e.da) / e.dura;
    if (p < 0 || p > 1) continue;
    if (e.tipo === 'volo') {
      const x = e.a[0] + (e.b[0] - e.a[0]) * p, y = e.a[1] + (e.b[1] - e.a[1]) * p;
      const [px, py] = aPixel(L, x, y);
      g.fillStyle = COLORI.bianco;
      g.beginPath(); g.arc(px, py - Math.sin(p * Math.PI) * L.scala * 0.8, L.scala * 0.16, 0, Math.PI * 2); g.fill();
    } else if (e.tipo === 'botta') {
      const [px, py] = aPixel(L, e.a[0], e.a[1]);
      g.strokeStyle = `rgba(255,255,255,${1 - p})`; g.lineWidth = 2;
      g.beginPath(); g.arc(px, py, L.scala * (0.3 + p * 0.5), 0, Math.PI * 2); g.stroke();
    } else if (e.tipo === 'area') {
      const [px, py] = aPixel(L, e.a[0], e.a[1]);
      g.fillStyle = e.colore.replace('A', String(0.45 * (1 - p)));
      g.beginPath(); g.arc(px, py, e.r * L.scala * (0.6 + p * 0.4), 0, Math.PI * 2); g.fill();
    } else if (e.tipo === 'scritta') {
      const [px, py] = aPixel(L, e.a[0], e.a[1]);
      g.globalAlpha = 1 - p;
      g.font = `${Math.round(L.scala * 1.2)}px ${ANTON}`; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillStyle = e.colore; g.fillText(e.testo, px, py - p * L.scala * 2);
      g.globalAlpha = 1;
    }
  }
}

// Una corona piena, larga «d» pixel, centrata in (x, y).
function corona(g, x, y, d, colore) {
  const h = d * 0.75;
  g.fillStyle = colore;
  g.beginPath();
  g.moveTo(x - d / 2, y + h / 2);
  g.lineTo(x - d / 2, y - h / 2);
  g.lineTo(x - d / 4, y);
  g.lineTo(x, y - h / 2);
  g.lineTo(x + d / 4, y);
  g.lineTo(x + d / 2, y - h / 2);
  g.lineTo(x + d / 2, y + h / 2);
  g.closePath();
  g.fill();
}

function barraAlta(g, L, s, io) {
  g.fillStyle = COLORI.inchiostro;
  g.fillRect(0, 0, L.w, L.alto);
  const mezzo = L.alto / 2;
  const resta = Math.ceil(tempoRestante(s));
  const testo = `${Math.floor(resta / 60)}:${String(resta % 60).padStart(2, '0')}`;
  g.textBaseline = 'middle'; g.textAlign = 'center';
  g.font = `${Math.round(L.alto * 0.55)}px ${ANTON}`;
  g.fillStyle = resta <= 10 ? '#FF4D5E' : COLORI.bianco;
  g.fillText(testo, L.w / 2, mezzo);
  g.font = `600 ${Math.round(L.alto * 0.2)}px ${MONT}`;
  g.fillStyle = COLORI.lime;
  if (s.fase === 'supplementari') g.fillText('SUPPLEMENTARI · FIATO ×2', L.w / 2, L.alto * 0.88);
  else if (resta <= 60) g.fillText('FIATO ×2', L.w / 2, L.alto * 0.88);
  const corone = (lato, x, allinea, colore, nome) => {
    g.textAlign = allinea;
    g.font = `${Math.round(L.alto * 0.24)}px ${ANTON}`;
    g.fillStyle = colore;
    g.fillText(nome, x, mezzo - L.alto * 0.18);
    const n = s.lati[lato].corone, d = L.alto * 0.3;
    for (let i = 0; i < 3; i++) {
      const cx = allinea === 'left' ? x + d * 0.6 + i * d * 1.25 : x - d * 0.6 - (2 - i) * d * 1.25;
      corona(g, cx, mezzo + L.alto * 0.18, d, i < n ? colore : 'rgba(255,255,255,.18)');
    }
  };
  corone(io, 14, 'left', COLORI.lime, 'TU');
  corone(1 - io, L.w - 14, 'right', COLORI.violaChiaro, 'COMPUTER');
}

function carta(g, L, box, nome, s, io, scelta) {
  const c = CARTE[nome];
  const l = s.lati[io];
  const pronta = l.fiato >= c.costo;
  const su = scelta === box.indice && !box.prossima ? -8 : 0;
  const x = box.x, y = box.y + su, w = box.w, h = box.h;
  g.fillStyle = '#17171C';
  g.beginPath(); g.roundRect(x, y, w, h, 10); g.fill();
  g.fillStyle = COLORI.ruoli[c.ruolo];
  g.beginPath(); g.roundRect(x + 4, y + 4, w - 8, h * 0.56, 8); g.fill();
  g.fillStyle = COLORI.inchiostro;
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.font = `${Math.round(h * (box.prossima ? 0.3 : 0.26))}px ${ANTON}`;
  g.fillText(c.sigla, x + w / 2, y + 4 + h * 0.28);
  if (!box.prossima) {
    g.fillStyle = COLORI.bianco;
    g.font = `800 ${Math.round(Math.min(h * 0.1, w * 0.13))}px ${MONT}`;
    const parole = c.nome.toUpperCase().split(' ');
    const righe = parole.length > 2 ? [parole.slice(0, 2).join(' '), parole.slice(2).join(' ')] : [parole.join(' ')];
    righe.forEach((r, i) => g.fillText(r, x + w / 2, y + h * (righe.length > 1 ? 0.71 : 0.76) + i * h * 0.12, w - 6));
    // Il costo in fiato, nel cerchio viola in alto a sinistra.
    g.fillStyle = COLORI.viola;
    g.beginPath(); g.arc(x + 4, y + 4, Math.min(16, w * 0.17), 0, Math.PI * 2); g.fill();
    g.strokeStyle = COLORI.lime; g.lineWidth = 2; g.stroke();
    g.fillStyle = COLORI.bianco;
    g.font = `${Math.round(Math.min(18, w * 0.2))}px ${ANTON}`;
    g.fillText(String(c.costo), x + 4, y + 5);
  } else {
    g.fillStyle = 'rgba(255,255,255,.6)';
    g.font = `600 ${Math.round(w * 0.15)}px ${MONT}`;
    g.fillText('DOPO', x + w / 2, y + h * 0.82);
  }
  if (!pronta && !box.prossima) {
    g.fillStyle = 'rgba(10,10,12,.6)';
    g.beginPath(); g.roundRect(x, y, w, h, 10); g.fill();
  }
  if (scelta === box.indice && !box.prossima) {
    g.strokeStyle = COLORI.lime; g.lineWidth = 3;
    g.beginPath(); g.roundRect(x, y, w, h, 10); g.stroke();
  }
}

function barraBassa(g, L, s, io, scelta) {
  const y0 = L.h - L.basso;
  g.fillStyle = COLORI.inchiostro;
  g.fillRect(0, y0, L.w, L.basso);
  const l = s.lati[io];
  const F = L.fiato;
  // Il fiato: dieci tacche, quella in carica si riempie a poco a poco.
  const tacca = F.w / FIATO.massimo;
  for (let i = 0; i < FIATO.massimo; i++) {
    const pieno = Math.max(0, Math.min(1, l.fiato - i));
    g.fillStyle = '#22222A';
    g.fillRect(F.x + i * tacca + 1, F.y, tacca - 2, F.h);
    g.fillStyle = l.fiato >= FIATO.massimo ? (Math.floor(Date.now() / 300) % 2 ? COLORI.lime : '#B8D000') : COLORI.lime;
    g.fillRect(F.x + i * tacca + 1, F.y, (tacca - 2) * pieno, F.h);
  }
  g.fillStyle = COLORI.bianco;
  g.textAlign = 'right'; g.textBaseline = 'middle';
  g.font = `${Math.round(F.h * 1.3)}px ${ANTON}`;
  g.fillText(String(Math.floor(l.fiato)), F.x - 8, F.y + F.h / 2 + 1);
  for (const box of L.carte) carta(g, L, box, box.prossima ? l.coda[0] : l.mano[box.indice], s, io, scelta);
}

/* Disegna tutto. «pos» dà la posizione da disegnare di ogni calciatore (a metà tra un passo e l'altro, così il
   movimento è liscio anche se le regole vanno a 10 passi al secondo). «mira» è la carta trascinata sul campo. */
export function disegna(g, L, s, io, pos, lista, ora, scelta, mira) {
  g.fillStyle = COLORI.inchiostro;
  g.fillRect(0, 0, L.w, L.h);
  const carta = scelta !== null ? s.lati[io].mano[scelta] : null;
  campo(g, L, carta);
  for (const a of s.azioni) {
    const [px, py] = aPixel(L, a.x, a.y);
    g.strokeStyle = a.lato === io ? COLORI.lime : COLORI.violaChiaro; g.lineWidth = 2; g.setLineDash([6, 5]);
    g.beginPath(); g.arc(px, py, CARTE[a.carta].area * L.scala, 0, Math.PI * 2); g.stroke(); g.setLineDash([]);
  }
  for (const t of s.torri) torre(g, L, t, io);
  const ordinati = [...s.unita].sort((a, b) => (pos.get(a.id)?.[1] ?? a.y) - (pos.get(b.id)?.[1] ?? b.y));
  for (const u of ordinati) {
    const p = pos.get(u.id) || [u.x, u.y];
    calciatore(g, L, u, p[0], p[1], s, io);
  }
  effetti(g, L, lista, ora);
  if (carta && mira) {
    const c = CARTE[carta];
    const [px, py] = aPixel(L, mira[0], mira[1]);
    const ok = c.tipo === 'azione' || nellaMeta(io, mira[0], mira[1]);
    g.globalAlpha = 0.6;
    g.strokeStyle = ok ? COLORI.lime : '#FF4D5E'; g.lineWidth = 3;
    g.beginPath(); g.arc(px, py, (c.area || c.raggio * 1.4) * L.scala, 0, Math.PI * 2); g.stroke();
    if (c.tipo === 'unita') { g.fillStyle = COLORI.ruoli[c.ruolo]; g.beginPath(); g.arc(px, py, c.raggio * L.scala, 0, Math.PI * 2); g.fill(); }
    g.globalAlpha = 1;
  }
  barraAlta(g, L, s, io);
  barraBassa(g, L, s, io, scelta);
}

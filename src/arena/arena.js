/* Prototipo del gioco nuovo: una partita contro il computer, sul telefono, senza server.
   Le regole vanno a 10 passi al secondo (regole.js); qui si disegna a ogni fotogramma, a metà tra un passo e
   l'altro, e si leggono le dita: si trascina una carta sul campo, oppure si tocca la carta e poi il punto. */
import { PASSO, CARTE } from './valori.js';
import { nuovaPartita, passo, gioca, controlla, arrenditi } from './regole.js';
import { nuovoComputer, pensa } from './computer.js';
import { impagina, disegna, aCasella, COLORI } from './disegno.js';

const IO = 0;
const tela = document.getElementById('tela');
const g = tela.getContext('2d');
const schermo = document.getElementById('schermo');

let s = null, cpu = null, L = null, accumulo = 0, prima = 0;
let scelta = null, mira = null, trascina = false;
const vecchie = new Map(), lista = [];
let misura = '';

// Le misure si prendono dalla tela a ogni fotogramma: su iPhone, girando il telefono, l'evento «resize» arriva presto.
function misure() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const w = tela.clientWidth, h = tela.clientHeight;
  const chiave = `${w}x${h}x${dpr}`;
  if (chiave === misura) return;
  misura = chiave;
  tela.width = Math.round(w * dpr); tela.height = Math.round(h * dpr);
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  L = impagina(w, h);
}

function nuova() {
  const seme = (Date.now() & 0x7fffffff) || 1;
  s = nuovaPartita(seme);
  cpu = nuovoComputer(1, seme ^ 0x5bd1e995);
  scelta = null; mira = null; trascina = false;
  vecchie.clear(); lista.length = 0; accumulo = 0;
  schermo.hidden = true;
}

// Gli effetti da disegnare per quello che è successo nell'ultimo passo.
function raccogli(ora) {
  for (const e of s.eventi) {
    if (e.tipo === 'colpo') {
      if (e.lontano) lista.push({ tipo: 'volo', a: e.da, b: e.a, da: ora, dura: 0.25 });
      lista.push({ tipo: 'botta', a: e.a, da: ora + (e.lontano ? 0.25 : 0), dura: 0.25 });
    } else if (e.tipo === 'tiro') lista.push({ tipo: 'area', a: [e.x, e.y], r: e.area, colore: 'rgba(255,255,255,A)', da: ora, dura: 0.5 });
    else if (e.tipo === 'fuorigioco') lista.push({ tipo: 'area', a: [e.x, e.y], r: e.area, colore: 'rgba(63,198,255,A)', da: ora, dura: 0.6 });
    else if (e.tipo === 'torre') lista.push({ tipo: 'scritta', a: [e.x, e.y], testo: 'TORRE GIÙ!', colore: e.lato === IO ? '#FF4D5E' : COLORI.lime, da: ora, dura: 1.6 });
  }
  while (lista.length && ora - lista[0].da > 3) lista.shift();
}

function fine() {
  const e = s.esito;
  const titolo = e.vince === -1 ? 'PAREGGIO' : e.vince === IO ? 'HAI VINTO' : 'HAI PERSO';
  const come = { guaita: 'Guaita abbattuta', tempo: 'a fine tempo', supplementari: 'ai supplementari', spareggio: 'allo spareggio: torre più colpita', pari: 'torri colpite uguali', resa: 'resa' }[e.motivo];
  schermo.innerHTML = `<div class="riquadro"><p class="piccolo">Prototipo · contro il computer</p><h1 class="${e.vince === IO ? 'vinto' : ''}">${titolo}</h1>
    <p class="corone"><span class="mie">${e.corone[IO]}</span> – <span class="sue">${e.corone[1 - IO]}</span></p><p>${come}</p>
    <button id="ancora">Rigioca</button></div>`;
  schermo.hidden = false;
  document.getElementById('ancora').onclick = nuova;
}

function ciclo(t) {
  requestAnimationFrame(ciclo);
  misure();
  const ora = t / 1000;
  const dt = Math.min(0.25, ora - (prima || ora));
  prima = ora;
  // La partita va avanti solo quando non c'è una schermata sopra (inizio o fine).
  if (s && s.fase !== 'fine' && schermo.hidden) {
    accumulo += dt;
    while (accumulo >= PASSO && s.fase !== 'fine') {
      accumulo -= PASSO;
      for (const u of s.unita) vecchie.set(u.id, [u.x, u.y]);
      pensa(s, cpu);
      passo(s);
      raccogli(ora);
      if (s.fase === 'fine') fine();
    }
  }
  if (!s) return;
  // Posizione disegnata: tra quella del passo prima e quella di adesso.
  const k = Math.min(1, accumulo / PASSO);
  const pos = new Map();
  for (const u of s.unita) {
    const v = vecchie.get(u.id);
    pos.set(u.id, v ? [v[0] + (u.x - v[0]) * k, v[1] + (u.y - v[1]) * k] : [u.x, u.y]);
  }
  disegna(g, L, s, IO, pos, lista, ora, scelta, mira);
}

// Quale carta c'è sotto il dito (indice in mano), o null.
function cartaSotto(x, y) {
  for (const b of L.carte) if (!b.prossima && x >= b.x && x <= b.x + b.w && y >= b.y - 10 && y <= b.y + b.h) return b.indice;
  return null;
}
const sulCampo = (x, y) => x >= L.cx && x <= L.cx + L.cw && y >= L.cy && y <= L.cy + L.ch;

function punto(e) {
  const r = tela.getBoundingClientRect();
  return [e.clientX - r.left, e.clientY - r.top];
}

function prova(x, y) {
  const [cx, cy] = aCasella(L, x, y);
  if (!controlla(s, IO, scelta, cx, cy)) {
    gioca(s, IO, scelta, cx, cy);
    scelta = null;
  }
  mira = null;
}

tela.addEventListener('pointerdown', (e) => {
  if (!s || s.fase === 'fine') return;
  const [x, y] = punto(e);
  const i = cartaSotto(x, y);
  if (i !== null) {
    scelta = scelta === i ? null : i;
    trascina = scelta !== null;
    tela.setPointerCapture(e.pointerId);
    return;
  }
  // Carta già scelta e dito sul campo: si gioca lì.
  if (scelta !== null && sulCampo(x, y)) prova(x, y);
});

tela.addEventListener('pointermove', (e) => {
  if (!trascina || scelta === null) return;
  const [x, y] = punto(e);
  // Il punto sta un po' sopra il dito, così si vede dove cade.
  mira = sulCampo(x, y - 24) ? aCasella(L, x, y - 24) : null;
});

tela.addEventListener('pointerup', (e) => {
  if (!trascina) return;
  trascina = false;
  const [x, y] = punto(e);
  if (scelta !== null && sulCampo(x, y - 24)) prova(x, y - 24);
  else mira = null;
});

document.getElementById('resa').onclick = () => { if (s && s.fase !== 'fine' && confirm('Ti arrendi? Vale come sconfitta per 3 corone.')) { arrenditi(s, IO); fine(); } };

function inizio() {
  schermo.innerHTML = `<div class="riquadro"><img src="../img/logo-fantatitano.png" alt="Fantatitano" class="logo">
    <p class="piccolo">Gioco nuovo · nome da decidere</p><h1>Prototipo 2D</h1>
    <p>Trascina una carta nella tua metà. Abbatti la <b>Cesta</b> e il <b>Montale</b> dell'avversario, poi la <b>Guaita</b>: se cade, hai vinto.</p>
    <p class="piccolo">3 minuti · nell'ultimo il fiato va doppio</p>
    <button id="via">Gioca</button></div>`;
  schermo.hidden = false;
  document.getElementById('via').onclick = nuova;
}

document.fonts.ready.then(() => {
  misure();
  s = nuovaPartita(1);
  inizio();
  requestAnimationFrame(ciclo);
});

// In prova: window.arena dà accesso allo stato (per gli script di controllo).
window.arena = { stato: () => s, carte: CARTE };

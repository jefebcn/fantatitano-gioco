/* I suoni base della beta (fase 5), per home e partita: solo effetti, niente musica. I valori sono in SUONI
   (src/config.js), i file in public/suoni (scripts/suoni.mjs).
   - Si sente solo la grafica: la partita non sa niente dei suoni, la pagina li fa partire da quello che mostra.
   - L'audio è acceso di partenza; la scelta in Impostazioni resta nel telefono (una per telefono, non per account).
   - Su iPhone l'audio parte solo dopo un tocco: al primo tocco si sblocca. Con audioSession «ambient» il tasto
     silenzioso lo spegne e la musica di chi ascolta altro non si ferma.
   - Quando la pagina non si vede (app in sottofondo, schermo bloccato) l'audio si sospende subito.
   - Lo stesso effetto non riparte prima di SUONI.attesa millesimi e insieme ne suonano al massimo SUONI.insieme. */
import { SUONI } from './config.js';

const CHIAVE = 'tretorri.audio';
let ctx = null, uscita = null, inCorso = 0, sbloccato = false, radice = '';
const buffer = new Map(), ultimo = new Map();
// gli ultimi suoni partiti, per le prove automatiche (solo nomi)
export const suonati = [];

export function acceso() {
  try {
    const v = localStorage.getItem(CHIAVE);
    return v === null ? SUONI.acceso : v === '1';
  } catch { return SUONI.acceso; }
}

export function imposta(si) {
  try { localStorage.setItem(CHIAVE, si ? '1' : '0'); } catch { /* senza memoria vale fino a quando si chiude */ }
  if (!ctx) return;
  if (si && !document.hidden) ctx.resume().catch(() => {});
  else ctx.suspend().catch(() => {});
}

// decodeAudioData nei Safari vecchi vuole le funzioni di ritorno, non la promessa
function decodifica(dati) {
  return new Promise((ok, no) => {
    const p = ctx.decodeAudioData(dati, ok, no);
    if (p && p.then) p.then(ok, no);
  });
}

function crea() {
  if (ctx) return true;
  const Audio = window.AudioContext || window.webkitAudioContext;
  if (!Audio) return false;
  // prima di creare l'audio: su iPhone segue il tasto silenzioso e non interrompe la musica degli altri
  try { if (navigator.audioSession) navigator.audioSession.type = 'ambient'; } catch { /* Safari vecchi: non c'è */ }
  try { ctx = new Audio(); } catch { return false; }
  uscita = ctx.createGain();
  uscita.gain.value = SUONI.volume;
  uscita.connect(ctx.destination);
  for (const nome of Object.keys(SUONI.effetti)) {
    fetch(`${radice}${SUONI.cartella}${nome}.mp3`).then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(r.status)))
      .then(decodifica).then((b) => buffer.set(nome, b)).catch(() => { /* senza quel suono si gioca lo stesso */ });
  }
  return true;
}

// Al tocco: si crea o si riprende l'audio. Un suono vuoto lo sblocca anche sugli iPhone più vecchi.
function sblocca() {
  if (!acceso() || document.hidden || !crea()) return;
  if (ctx.state !== 'running') ctx.resume().catch(() => {});
  if (!sbloccato) {
    sbloccato = true;
    // se non riesce, ci riprova il tocco dopo
    try {
      const s = ctx.createBufferSource();
      s.buffer = ctx.createBuffer(1, 1, 22050);
      s.connect(ctx.destination); s.start(0);
    } catch { sbloccato = false; }
  }
}

// radice: come si arriva dalla pagina alla cartella principale del gioco (la partita, in tre-torri/, passa «../»)
export function prepara(daQui = '') {
  radice = daQui;
  // per le prove automatiche: quali suoni sono partiti e come sta l'audio
  window.__suoni = { suona, suonati, stato: () => (ctx ? ctx.state : 'nessuno'), pronti: () => buffer.size };
  for (const tipo of ['pointerdown', 'touchend', 'keydown']) document.addEventListener(tipo, sblocca, { capture: true, passive: true });
  // in sottofondo o a schermo bloccato si tace subito, al ritorno riparte: su iPhone magari al primo tocco
  document.addEventListener('visibilitychange', () => {
    if (!ctx) return;
    if (document.hidden) ctx.suspend().catch(() => {});
    else if (acceso()) ctx.resume().catch(() => {});
  });
  window.addEventListener('pagehide', () => { if (ctx) ctx.suspend().catch(() => {}); });
}

/* Fa partire un effetto. quanto: un moltiplicatore del suo volume (per esempio più piano per l'avversario). Si salta
   se l'audio è spento o non ancora sbloccato, se lo stesso effetto è appena partito o se ne suonano già troppi. */
export function suona(nome, quanto = 1) {
  if (!acceso() || !ctx || ctx.state !== 'running' || document.hidden) return false;
  const b = buffer.get(nome), adesso = performance.now();
  if (!b || inCorso >= SUONI.insieme || adesso - (ultimo.get(nome) ?? -Infinity) < SUONI.attesa) return false;
  ultimo.set(nome, adesso);
  const s = ctx.createBufferSource(), v = ctx.createGain();
  s.buffer = b;
  v.gain.value = (SUONI.effetti[nome] ?? 1) * quanto;
  s.connect(v); v.connect(uscita);
  inCorso++;
  s.onended = () => { inCorso--; s.disconnect(); v.disconnect(); };
  s.start();
  suonati.push(nome); if (suonati.length > 30) suonati.shift();
  return true;
}

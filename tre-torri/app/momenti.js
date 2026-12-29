/* I momenti forti della partita (Alex, 29/12, dopo il confronto fotogramma per fotogramma col genere): gli avvisi grandi
   a metà campo («60 secondi», «fiato ×2», «30 secondi»), la corona che esce dalla torre caduta e vola sul punteggio, il
   punteggio che si mostra solo allora, e il finale con le torri che saltano e la scritta. Solo grafica: legge lo stato e
   non lo cambia. I numeri stanno in VISTA.momenti. Il tempo è quello dello schermo, in secondi. */
import { nuovaMano } from './mano.js';
import { CAMPO, TEMPO, PASSI_SECONDO, VISTA } from '../sim/config.js';

const M = VISTA.momenti, ANTON = 'Anton, Impact, sans-serif';
const dentro = (k) => Math.max(0, Math.min(1, k));
// esce veloce e rallenta; salta un po' oltre e torna, come un tappo
const morbido = (k) => 1 - (1 - k) ** 3;
const salto = (k) => { const c = 1.7, q = k - 1; return 1 + (c + 1) * q ** 3 + c * q * q; };

// la corona dipinta, nei due colori delle squadre; finché non è arrivata si disegna quella semplice del punteggio
const disegni = ['corona-mia', 'corona-sua'].map((n) => { if (typeof Image === 'undefined') return null; const im = new Image(); im.src = `../img/nuova/${n}.webp`; return im; });
const pronta = (im) => !!im && im.complete && im.naturalWidth > 0;

export const nuoviMomenti = () => ({ avvisi: [], corone: [], mostra: { da: -9, fino: -9 }, salti: [], finale: null, detti: new Set(), visto: 0, mano: nuovaMano() });

function avvisa(m, ora, testo, stile) {
  // uno alla volta, in fila: il secondo parte quando il primo se ne va
  const ultimo = m.avvisi[m.avvisi.length - 1], da = ultimo ? Math.max(ora, ultimo.da + ultimo.dura - M.avviso.via) : ora;
  m.avvisi.push({ testo, stile, da, dura: M.avviso.dura });
}

/** Gli avvisi del tempo. Torna i nomi dei suoni da far partire. Chi rientra dopo un po' non se li vede arrivare in ritardo. */
export function segui(m, s, ora) {
  const suoni = [], prima = m.visto;
  m.visto = s.passo;
  if (s.fase === 'fine' || s.passo < prima) return suoni;
  const scatta = (nome, passo, fa) => {
    if (m.detti.has(nome) || s.passo < passo) return;
    m.detti.add(nome);
    if (s.passo - passo <= PASSI_SECONDO) { fa(); suoni.push('fischio'); }
  };
  scatta('doppio', TEMPO.doppioDa, () => { avvisa(m, ora, `${Math.round((TEMPO.partita - TEMPO.doppioDa) / PASSI_SECONDO)} SECONDI`, 'tempo'); avvisa(m, ora, 'FIATO X2', 'fiato'); });
  scatta('ultimi', TEMPO.partita - M.ultimi * PASSI_SECONDO, () => avvisa(m, ora, `${M.ultimi} SECONDI`, 'tempo'));
  if (s.fase === 'supplementari') scatta('supplementari', TEMPO.partita, () => { avvisa(m, ora, 'SUPPLEMENTARI', 'tempo'); avvisa(m, ora, 'GOLDEN GOL', 'fiato'); });
  return suoni;
}

/** Una torre caduta in x, y (millesimi, già girati): la corona va a chi l'ha buttata giù. lato: di chi era la torre. */
export function torreCaduta(m, x, y, lato, ora) {
  const C = M.corona;
  m.corone.push({ x, y, di: lato === 0 ? 1 : 0, da: ora });
  if (ora > m.mostra.fino) m.mostra.da = ora;
  m.mostra.fino = Math.max(m.mostra.fino, ora + C.sale + C.resta + C.vola + M.punteggio.resta);
}
/** Il punteggio si vede finché una corona vola e un po' dopo, e in tutto il finale: da 0 a 1. */
export function punteggioVisto(m, ora) {
  return dentro(Math.min((ora - m.mostra.da) / M.punteggio.entra, (m.mostra.fino - ora) / M.punteggio.entra));
}
/** Le corone da scrivere nel punteggio: quella in volo non è ancora arrivata. */
export const coroneArrivate = (m, corone, ora) => corone.map((n, di) => {
  const C = M.corona, inVolo = m.corone.filter((c) => c.di === di && ora < c.da + C.sale + C.resta + C.vola).length;
  return Math.max(0, n - inVolo);
});

/** La partita è finita. rimaste: le torri ancora in piedi di chi ha perso con la Guaita, che saltano una dopo l'altra. */
export function finisce(m, ora, testo, rimaste = []) {
  const F = M.finale, conTorri = m.corone.length > 0;
  m.finale = { da: ora, testo, scritta: conTorri ? F.scritta : F.subito }; m.avvisi.length = 0;
  if (ora > m.mostra.fino) m.mostra.da = ora;
  rimaste.forEach((t, i) => { const da = ora + F.torri + i * F.ogni; m.salti.push({ id: t.id, da }); torreCaduta(m, t.x, t.y, t.lato, da); });
  m.mostra.fino = Infinity;
  return m.finale.scritta;
}
/** Le torri da far saltare adesso: torna i loro numeri, una volta sola. */
export function saltano(m, ora) {
  const adesso = m.salti.filter((x) => ora >= x.da);
  if (adesso.length) m.salti = m.salti.filter((x) => ora < x.da);
  return adesso.map((x) => x.id);
}
/** Quanto sono scese le carte alla fine della partita: da 0 a 1. */
export const carteVia = (m, ora) => (m.finale === null ? 0 : morbido(dentro((ora - m.finale.da - M.finale.carte) / M.finale.scendono)));
/** L'orologio negli ultimi secondi lampeggia di rosso, un secondo sì e uno no. */
export const orologioRosso = (resta) => resta <= M.ultimi && resta > 0 && resta % 2 === 0;

function scritta(g, testo, x, y, corpo, colore, visto, scala) {
  g.save(); g.translate(x, y); g.scale(scala, scala); g.globalAlpha = visto;
  g.font = `${corpo}px ${ANTON}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
  g.lineWidth = corpo * 0.2; g.strokeStyle = 'rgba(18,11,38,.9)'; g.strokeText(testo, 0, 0);
  g.fillStyle = colore; g.fillText(testo, 0, 0); g.restore();
}

/** Disegna corone in volo, avvisi e finale. dove: { proietta, L, bersagli: [[x, y], [x, y]], semplice(g, x, y, d, lato) }. */
export function disegnaMomenti(g, m, ora, { proietta, L, bersagli, semplice }) {
  const A = M.avviso, C = M.corona, k = L.w / 18;
  const [cx, cy] = proietta(CAMPO.largo / 2, (CAMPO.crestaDa + CAMPO.crestaA) / 2, 0);
  m.avvisi = m.avvisi.filter((a) => ora < a.da + a.dura);
  for (const a of m.avvisi) {
    const t = ora - a.da;
    if (t < 0) continue;
    const entra = dentro(t / A.entra), via = dentro((a.dura - t) / A.via);
    scritta(g, a.testo, cx, cy, Math.round(k * A.corpo), A.colori[a.stile], A.visto * Math.min(entra * 2, 1) * via, 0.6 + 0.4 * salto(entra));
  }
  const intero = C.sale + C.resta + C.vola;
  m.corone = m.corone.filter((c) => ora < c.da + intero);
  for (const c of m.corone) {
    const t = ora - c.da;
    if (t < 0) continue;
    const [bx, by] = proietta(c.x, c.y, C.quota), su = dentro(t / C.sale), va = dentro((t - C.sale - C.resta) / C.vola), q = va * va * (3 - 2 * va);
    const [fx, fy] = bersagli[c.di], onda = Math.sin(t * 5) * k * 0.12 * (1 - va);
    const x = bx + (fx - bx) * q, y = by - k * C.salita * morbido(su) + onda + (fy - by + k * C.salita) * q - Math.sin(va * Math.PI) * k * C.arco;
    const d = k * (C.grande * Math.max(0, salto(su)) * (1 - q) + C.arriva * q);
    if (d < 1) continue;
    // un alone chiaro dietro, finché sta ferma
    const alone = (1 - va) * su;
    if (alone > 0) { const r = d * 1.1, gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, `rgba(255,240,170,${0.55 * alone})`); gr.addColorStop(1, 'rgba(255,240,170,0)'); g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2); }
    const im = disegni[c.di];
    if (pronta(im)) { const h = d * im.naturalHeight / im.naturalWidth; g.drawImage(im, x - d / 2, y - h / 2, d, h); } else semplice(g, x, y, d * 0.8, c.di);
  }
  if (m.finale !== null) {
    const t = ora - m.finale.da - m.finale.scritta;
    if (t > 0) { const e = dentro(t / A.entra); scritta(g, m.finale.testo, cx, cy, Math.round(k * M.finale.corpo), A.colori.fine, Math.min(1, e * 2), 0.5 + 0.5 * salto(e)); }
  }
}

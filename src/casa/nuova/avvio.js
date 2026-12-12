/* La home del gioco nuovo (docs/nuovo-gioco/home.md): pagina a parte, /nuova/, finché il gioco nuovo non prende il posto
   di quello di oggi. In verticale, con le cinque sezioni in basso come Clash Royale: Negozio, Mazzo, Gioca (al centro,
   si apre qui), Amici, Classifiche. Si passa da una all'altra toccando la barra o scorrendo col dito.
   Le regole (trofei, buste, corone, carte) stanno in stato.js; qui c'è solo la pagina. Lo stato si salva sul telefono.
   Finché la partita 2D non c'è, «Battaglia» apre una partita di prova in cui si sceglie come finisce. */
import CSS from './stile.css';
import CSS_PREMIO from '../premio.css';
import { HOME_NUOVA as H } from '../../config.js';
import { T } from './testi.js';
import { CARTE, TIPI, carta, fiatoDi, figuraDi } from './carte.js';
import * as N from './stato.js';
import { apriPremio } from '../premio.js';
import { ingresso } from './ingresso.js';

const CHIAVE = 'ftg-nuova';
const SEZIONI = ['negozio', 'mazzo', 'gioca', 'amici', 'classifiche'];
const IL = (n) => `img/illustrazioni/${n}@2x.webp`;
const IC = (n) => `img/nuova/${n}.svg`;
const $ = (s, d = document) => d.querySelector(s);

// L'ora del gioco: quella vera, più uno spostamento che usano solo le prove automatiche per far passare le ore
let spostamento = 0;
const ora = () => Date.now() + spostamento;

// ---------- salvataggio sul telefono ----------
let S;
try { S = N.leggi(localStorage.getItem(CHIAVE)); } catch { S = N.nuovo(); }
const salva = () => { try { localStorage.setItem(CHIAVE, JSON.stringify(S)); } catch { /* senza memoria si gioca lo stesso */ } };

// ---------- la pagina ----------
document.title = T.titolo;
document.head.insertAdjacentHTML('beforeend', `<style>${CSS_PREMIO}${CSS}</style>`);
document.body.insertAdjacentHTML('afterbegin', `<div id="app">
  <header class="su"></header>
  <main id="pagine">${SEZIONI.map((k) => `<section class="pagina" id="p-${k}" aria-label="${T.sezioni[k]}"></section>`).join('')}</main>
  <nav class="giu">${SEZIONI.map((k) => `<button class="tab${k === 'gioca' ? ' centro' : ''}" data-va="${k}"><img src="${IC(k)}" alt="">${T.sezioni[k]}</button>`).join('')}</nav>
</div><div id="finestraN" class="nas" role="dialog" aria-modal="true"></div><div id="gira">${T.gira}</div>`);
const pagine = $('#pagine');

// ---------- barra in alto ----------
function disegnaSu() {
  const liv = N.livelloGiocatore(S.esperienza);
  $('.su').innerHTML = `<div class="io"><span class="liv">${liv}</span><div><b>${S.nome}</b><small>${T.livello(liv)}</small></div></div>
    <span class="saldo" aria-label="${T.monete}"><img src="${IL('icona-monete')}" alt="">${T.num(S.monete)}</span>
    <span class="saldo" aria-label="${T.diamanti}"><img src="${IL('icona-diamanti')}" alt="">${T.num(S.diamanti)}</span>`;
}

// ---------- le sezioni: si va con la barra o col dito ----------
let attuale = 'gioca';
function vaiA(k, liscio = true) { pagine.scrollTo({ left: SEZIONI.indexOf(k) * pagine.clientWidth, behavior: liscio ? 'smooth' : 'instant' }); segna(k); }
function segna(k) { attuale = k; for (const b of document.querySelectorAll('.tab')) b.classList.toggle('si', b.dataset.va === k); }
$('.giu').addEventListener('click', (e) => { const b = e.target.closest('.tab'); if (b) vaiA(b.dataset.va); });
pagine.addEventListener('scroll', () => { const k = SEZIONI[Math.round(pagine.scrollLeft / Math.max(1, pagine.clientWidth))]; if (k && k !== attuale) segna(k); }, { passive: true });
// girando il telefono la larghezza cambia: si resta sulla stessa sezione
let largo = 0;
(function controlla() { if (pagine.clientWidth !== largo) { largo = pagine.clientWidth; vaiA(attuale, false); } requestAnimationFrame(controlla); })();

// ---------- finestre ----------
const fin = $('#finestraN');
function apriFinestra(html, quando) {
  fin.innerHTML = `<div class="fin">${html}</div>`; fin.classList.remove('nas');
  fin.onclick = (e) => {
    if (e.target === fin || e.target.closest('[data-chiudi]')) return chiudiFinestra();
    const b = e.target.closest('[data-fa]'); if (b && !b.disabled && quando) quando(b.dataset.fa, b);
  };
}
function chiudiFinestra() { fin.classList.add('nas'); fin.innerHTML = ''; fin.onclick = null; }
const chiudi = `<button class="tasto" data-chiudi>${T.chiudi}</button>`;

// ---------- Gioca ----------
function disegnaGioca() {
  const A = H.arene[S.arenaMax], dopo = H.arene[S.arenaMax + 1];
  const quota = dopo ? Math.min(1, (S.trofei - A.da) / (dopo.da - A.da)) : 1;
  const conto = Math.min(S.corone.n, H.corone.servono), piene = N.coronePronte(S, ora());
  $('#p-gioca').innerHTML = `
    <button class="arena" data-fa="percorso" style="background-image:url(${IL(A.figura)})">
      <span class="tit"><b>${A.nome}</b><span>${T.arenaNota}</span></span>
      <img class="torri" src="${IL('tre-torri')}" alt="">
      <span class="strada"><span class="coppa"><img src="${IC('trofeo')}" alt="${T.trofei}">${T.num(S.trofei)}</span><span class="riga"><i style="width:${quota * 100}%"></i></span><small>${dopo ? T.prossima(dopo.nome, dopo.da) : T.ultima}</small></span>
    </button>
    <button class="battaglia" data-fa="battaglia">${T.battaglia}<small>${T.battagliaSotto}</small></button>
    <div class="secondo"><button class="tasto" data-fa="amico"><img src="${IC('amici')}" alt="">${T.sfidaAmico}</button><button class="tasto" data-fa="percorso"><img src="${IC('trofeo')}" alt="">${T.percorso}</button></div>
    <button class="corone${piene ? ' pronta' : ''}" data-fa="corone"><img src="${IC('corona')}" alt=""><span>${T.corone}</span><span class="riga"><i style="width:${conto / H.corone.servono * 100}%"></i></span><b>${piene ? T.coroneApri : T.coroneConto(conto, H.corone.servono)}</b></button>
    <div class="posti">${S.buste.map((b, i) => posto(b, i)).join('')}</div>`;
}
function posto(b, i) {
  const c = N.comeSta(b, ora());
  if (c.stato === 'vuoto') return `<div class="posto vuoto"><b>${T.postoLibero}</b><span>${T.postoSotto}</span></div>`;
  const img = `<img src="${IL(H.buste[b.tipo].figura)}" alt="">`;
  if (c.stato === 'pronta') return `<button class="posto pronta" data-busta="${i}">${img}<b>${T.pronta}</b><span>${T.tocca}</span></button>`;
  if (c.stato === 'apre') return `<button class="posto apre" data-busta="${i}">${img}<b data-resta="${i}">${T.tempo(c.resta)}</b><span>${T.siApre}</span></button>`;
  return `<button class="posto" data-busta="${i}">${img}<b>${T.buste[b.tipo]}</b><span>${T.ore(H.buste[b.tipo].ore)}</span></button>`;
}
$('#p-gioca').addEventListener('click', (e) => {
  const b = e.target.closest('[data-busta]'); if (b) return tocca(Number(b.dataset.busta));
  const f = e.target.closest('[data-fa]'); if (!f) return;
  ({ battaglia: partitaDiProva, percorso: percorso, amico: () => apriFinestra(`<h2>${T.amicoTitolo}</h2><p>${T.amicoTesto}</p>${chiudi}`), corone: apriCorone })[f.dataset.fa]();
});

// una busta toccata: si apre se è pronta, se no si vede cosa c'è dentro e come aprirla
function tocca(i) {
  const b = S.buste[i], c = N.comeSta(b, ora()), B = H.buste[b.tipo];
  if (c.stato === 'pronta') return apriBusta(i);
  const costo = N.costoSubito(b, ora()), occupato = c.stato === 'chiusa' && N.unaInCorso(S, ora());
  apriFinestra(`<h2>${T.buste[b.tipo]}</h2><img class="figura" src="${IL(B.figura)}" alt=""><p>${T.dentro(B)}</p>
    ${c.stato === 'apre' ? `<p><b>${T.manca(c.resta)}</b></p>` : occupato ? `<p>${T.unaAllaVolta}</p>` : ''}
    <div class="tasti">${c.stato === 'chiusa' ? `<button class="tasto primo" data-fa="avvia"${occupato ? ' disabled' : ''}>${T.avvia(B.ore)}</button>` : ''}
    <button class="tasto oro" data-fa="subito"${S.diamanti < costo ? ' disabled' : ''}><img src="${IL('icona-diamanti')}" alt="">${T.subito(costo)}</button>
    ${S.diamanti < costo ? `<p class="nota">${T.pochiDiamanti}</p>` : ''}${chiudi}</div>`, (fa) => {
    if (fa === 'avvia' && N.avvia(S, i, ora())) { salva(); chiudiFinestra(); disegnaGioca(); }
    if (fa === 'subito' && N.subito(S, i, ora())) { salva(); chiudiFinestra(); disegnaSu(); apriBusta(i); }
  });
}
// l'elenco dei premi di una busta per l'animazione di apertura: monete, diamanti, poi le carte
const premiDi = (d) => [
  { figura: 'icona-monete', quanti: d.monete, nota: T.premioMonete(d.monete) },
  { figura: 'icona-diamanti', quanti: d.diamanti, nota: T.premioDiamanti(d.diamanti) },
  ...d.carte.map((c) => ({ src: figuraDi(carta(c.id)), quanti: c.quanti, nota: T.copie(carta(c.id).nome, c.quanti) }))];
function mostra(d) {
  salva();
  apriPremio({ titolo: T.aperta(d.tipo), premi: premiDi(d), busta: H.buste[d.tipo].apertura, fatto: () => { disegnaTutto(); } });
}
function apriBusta(i) { const d = N.apri(S, i, ora()); if (d) mostra(d); }
function apriCorone() { const d = N.apriCorone(S, ora()); if (d) mostra(d); }

// la partita di prova: si sceglie come finisce, poi si vede cosa ha dato
function partitaDiProva() {
  apriFinestra(`<h2>${T.provaTitolo}</h2><p>${T.provaTesto}</p><div class="tasti">${T.esiti.map(([e, c, testo], k) => `<button class="tasto${e === 'vinta' ? ' primo' : ''}" data-fa="${k}">${testo}</button>`).join('')}${chiudi}</div>`, (fa) => {
    const [esito, corone] = T.esiti[Number(fa)], prima = S.buste.slice();
    const r = N.partita(S, { esito, corone }, ora()); salva();
    const dove = r.busta ? S.buste.findIndex((b, i) => b && !prima[i]) + 1 : 0;
    const righe = [
      r.trofei ? `<div><img src="${IC('trofeo')}" alt="">${T.rTrofei(r.trofei)}</div>` : '',
      r.monete ? `<div><img src="${IL('icona-monete')}" alt="">${T.rMonete(r.monete)}</div>` : '',
      r.busta ? `<div><img src="${IL(H.buste[r.busta].figura)}" alt="">${T.rBusta(r.busta, dove)}</div>` : '',
      r.pieni ? `<div>${T.rPieni}</div>` : '',
      r.corone ? `<div><img src="${IC('corona')}" alt="">${T.rCorone(r.corone)}</div>` : '',
      r.arena !== null ? `<div class="qui">${T.rArena(H.arene[r.arena].nome)}</div>` : ''].join('');
    apriFinestra(`<p class="esito${esito === 'persa' ? ' perso' : ''}">${esito === 'vinta' ? T.vinto : esito === 'persa' ? T.perso : T.pari}</p>
      <div class="righe">${righe}</div><button class="tasto primo" data-chiudi>${T.continua}</button>`);
    disegnaTutto();
  });
}
// il percorso dei trofei: le arene dall'ultima alla prima
function percorso() {
  apriFinestra(`<h2>${T.percorso}</h2><p>${T.percorsoTesto}</p><div class="righe">${H.arene.map((a, i) => `<div class="${i === S.arenaMax ? 'qui' : i > S.arenaMax ? 'chiusa' : ''}"><img src="${IC('trofeo')}" alt="">${a.nome}<small>${i === S.arenaMax ? T.seiQui : i < S.arenaMax ? T.raggiunta : T.daTrofei(a.da)}</small></div>`).reverse().join('')}</div>${chiudi}`);
}

// ---------- Mazzo ----------
// Come l'esempio di Alex (docs/nuovo-gioco/home.md): in cima la fila dei mazzi, poi le 8 carte con fiato, livello e
// copie, il fiato medio, le tre torri con il capitano sulla Guaita e sotto la collezione.
let scelta = null;
function cartaHtml(id, { chiusa = false, posto = -1, trema = false } = {}) {
  const c = carta(id), tipo = TIPI[c.tipo], mia = S.carte[id], serve = mia && N.perMigliorare(S, id);
  const pronta = serve && mia.copie >= serve.copie;
  const barra = chiusa || !mia ? '' : serve
    ? `<span class="barra${pronta ? ' su' : ''}"><img src="${IC('freccia')}" alt=""><span class="pieno"><i style="width:${Math.min(1, mia.copie / serve.copie) * 100}%"></i></span><span class="conto">${T.num(mia.copie)}/${T.num(serve.copie)}</span></span>`
    : `<span class="barra su"><span class="pieno"><i style="width:100%"></i></span><span class="conto">${T.massimo}</span></span>`;
  return `<button class="carta ${tipo.ruolo} ${c.rarita}${chiusa ? ' chiusa' : ''}${trema ? ' trema' : ''}" data-carta="${id}"${posto >= 0 ? ` data-posto="${posto}"` : ''}${chiusa ? ' disabled' : ''}>
    <span class="cornice"><span class="fig"><img${c.squadra ? '' : ' class="az"'} src="${figuraDi(c)}" alt="" loading="lazy"></span>
    <span class="nome${c.nome.length > 12 ? ' lungo' : ''}">${c.nome}</span><span class="lv">${chiusa ? T.arenaN(c.arena) : T.liv(mia.livello)}</span></span>
    <span class="costo"><img src="${IC('fiato')}" alt=""><b>${fiatoDi(id)}</b></span>${mia && mia.nuova ? `<span class="nuovo">${T.nuova}</span>` : ''}${barra}</button>`;
}
// le tre torri: salgono con il livello del giocatore; sulla Guaita c'è il capitano
function torriHtml() {
  const liv = N.livelloGiocatore(S.esperienza);
  const torre = (nome, figura, grande) => `<div class="torre${grande ? ' grande' : ''}">${grande ? `<img class="capitano" src="img/braccia.webp" alt="Tito">` : ''}<img class="pietra" src="${IC(figura)}" alt=""><span class="lv">${T.liv(liv)}</span><b>${nome}</b></div>`;
  return `<div class="torri-mazzo"><div class="capo"><h2>${T.torri}</h2></div><div class="tre">${torre(T.cesta, 'torre')}${torre(T.guaita, 'guaita', true)}${torre(T.montale, 'torre')}</div><p class="nota">${T.torriNota}</p></div>`;
}
function disegnaMazzo() {
  const m = S.mazzi[S.attivo], trovate = CARTE.filter((c) => S.carte[c.id]);
  const fuori = trovate.filter((c) => !m.includes(c.id)), mancanti = CARTE.filter((c) => !S.carte[c.id]);
  $('#p-mazzo').innerHTML = `
    <div class="fila" role="tablist" aria-label="${T.mazzi}">${S.mazzi.map((_, k) => `<button class="numero${k === S.attivo ? ' si' : ''}" data-mazzo="${k}" role="tab" aria-selected="${k === S.attivo}" aria-label="${T.mazzoN(k + 1)}">${k + 1}</button>`).join('')}</div>
    ${scelta ? `<div class="scegli"><span>${T.scegliPosto}</span><button class="tasto" data-annulla>${T.annulla}</button></div>` : ''}
    <div class="carte mazzo">${m.map((id, k) => cartaHtml(id, { posto: k, trema: !!scelta })).join('')}</div>
    <div class="sotto"><span class="goccia"><img src="${IC('fiato')}" alt=""><span>${T.fiatoMedioCorto}</span><b>${T.decimale(N.fiatoMedio(m))}</b></span><button class="tasto" data-vai="collezione"><img src="${IC('mazzo')}" alt="">${T.collezione}</button></div>
    ${torriHtml()}
    <div class="riquadro" id="collezione"><div class="capo"><h2>${T.collezione}</h2><span class="nota">${T.trovate(trovate.length, CARTE.length)}</span></div>
      ${fuori.length ? `<div class="carte">${fuori.map((c) => cartaHtml(c.id)).join('')}</div>` : `<p class="nota">${T.tutteNelMazzo}</p>`}
      ${mancanti.length ? `<h2>${T.daTrovare}</h2><div class="carte">${mancanti.map((c) => cartaHtml(c.id, { chiusa: true })).join('')}</div>` : ''}</div>`;
}
$('#p-mazzo').addEventListener('click', (e) => {
  const k = e.target.closest('[data-mazzo]'); if (k) { S.attivo = Number(k.dataset.mazzo); scelta = null; salva(); return disegnaMazzo(); }
  if (e.target.closest('[data-annulla]')) { scelta = null; return disegnaMazzo(); }
  if (e.target.closest('[data-vai="collezione"]')) return $('#collezione').scrollIntoView({ behavior: 'smooth', block: 'start' });
  const c = e.target.closest('[data-carta]'); if (!c || c.disabled) return;
  // scegliendo il posto: la carta toccata nel mazzo lascia il posto a quella scelta
  if (scelta && c.dataset.posto !== undefined) { N.cambia(S, Number(c.dataset.posto), scelta); scelta = null; salva(); return disegnaMazzo(); }
  schedaCarta(c.dataset.carta);
});
// la scheda di una carta: cosa fa, livello, copie, migliora, usa nel mazzo
function schedaCarta(id) {
  const c = carta(id), tipo = TIPI[c.tipo], mia = S.carte[id], serve = N.perMigliorare(S, id), nelMazzo = S.mazzi[S.attivo].includes(id);
  if (mia.nuova) { delete mia.nuova; salva(); disegnaMazzo(); }
  apriFinestra(`${cartaHtml(id)}<h2>${c.nome}</h2><p>${tipo.nome} · ${T.rarita[c.rarita]} · ${T.liv(mia.livello)}</p><p>${tipo.fa}</p>
    <div class="righe"><div><img src="${IC('fiato')}" alt="">${T.fiato(fiatoDi(id))}</div>${serve ? `<div>${T.copieDi(mia.copie, serve.copie)}</div>` : `<div>${T.massimo}</div>`}</div>
    <div class="tasti">${serve ? `<button class="tasto primo" data-fa="migliora"${N.migliorabile(S, id) ? '' : ' disabled'}><img src="${IL('icona-monete')}" alt="">${T.migliora(serve.monete)}</button>${N.migliorabile(S, id) ? '' : `<p class="nota">${T.nonBasta}</p>`}` : ''}
    ${nelMazzo ? `<p class="nota">${T.nelMazzo}</p>` : `<button class="tasto oro" data-fa="usa">${T.usa}</button>`}${chiudi}</div>`, (fa) => {
    if (fa === 'migliora' && N.migliora(S, id)) { salva(); disegnaTutto(); schedaCarta(id); }
    if (fa === 'usa') { scelta = id; chiudiFinestra(); disegnaMazzo(); $('#p-mazzo').scrollTo({ top: 0, behavior: 'smooth' }); }
  });
}

// ---------- le sezioni ancora da fare ----------
for (const k of ['negozio', 'amici', 'classifiche']) {
  $(`#p-${k}`).innerHTML = `<div class="cantiere"><img src="${IC(k)}" alt=""><h2>${T.sezioni[k]}</h2><span class="etichetta">${T.costruzione}</span><ul>${T[k].map((r) => `<li>${r}</li>`).join('')}</ul></div>`;
}

function disegnaTutto() { disegnaSu(); disegnaGioca(); disegnaMazzo(); }
disegnaTutto();
vaiA('gioca', false);
// sopra la home appena pronta, la schermata d'ingresso: si entra con un tocco
ingresso();

// il conto alla rovescia delle buste: ogni secondo; quando una è pronta si ridisegna
setInterval(() => {
  let cambiata = false;
  for (const el of document.querySelectorAll('[data-resta]')) {
    const c = N.comeSta(S.buste[Number(el.dataset.resta)], ora());
    if (c.stato === 'apre') el.textContent = T.tempo(c.resta); else cambiata = true;
  }
  if (cambiata || (N.coronePronte(S, ora()) && !$('.corone.pronta'))) disegnaGioca();
}, 1000);

// per le prove automatiche (scripts/prove/home-nuova.cjs): lo stato, e far passare il tempo
window.__nuova = { stato: () => S, avanti: (ms) => { spostamento += ms; disegnaTutto(); }, ricomincia: () => { S = N.nuovo(); salva(); scelta = null; disegnaTutto(); } };

/* La home di Fantatitano Tre Torri (docs/nuovo-gioco/home.md): pagina a parte, /nuova/, in verticale, finché non prende
   il posto del gioco di oggi. Cinque sezioni in basso: Premi, Mazzo, Gioca (al centro, si apre qui), Squadra, Eventi;
   si passa da una all'altra toccando la barra o scorrendo col dito.
   GIOCA apre la ricerca dell'avversario (una persona dalla sala sul server, o il bot), poi la partita su /tre-torri/; finita la
   partita si torna qui e si vede il risultato (src/ponte-tre-torri.js, docs/ponte-partita.md).
   Le regole (coppe, buste, mazzi) stanno in stato.js; le carte e i loro numeri nel file della partita (carte.js).
   Al centro di Gioca l'arena in 3D come un plastico, con sopra 1-3 giocatori del mazzo (vetrina3d.js, caricata dopo,
   così la home si apre subito). */
import CSS from './stile.css';
import CSS_PREMIO from '../premio.css';
import { HOME_NUOVA as H, IMPOSTAZIONI, CLASSIFICA_GENERALE as CG } from '../../config.js';
import * as A from '../../suoni.js';
import { DIRETTA } from '../../../tre-torri/sim/config.js';
import { T } from './testi.js';
import { CARTE, carta, figuraDi, ruoloDi, schedaDi, fiatoDi } from './carte.js';
import * as N from './stato.js';
import * as P from '../../ponte-tre-torri.js';
import { apriPremio } from '../premio.js';
import { ponteGoogle } from './negozio-google.js';
import { ponteApple } from './negozio-apple.js';
import { avviaSquadra } from './squadra.js';
import { inizia, avanza, fine } from './caricamento.js';
import { seguiAltezza, toccaPerMisure } from './altezza.js';

const CHIAVE = 'ftg-nuova';
const SEZIONI = ['premi', 'mazzo', 'gioca', 'squadra', 'eventi'];
// la scheda Squadra di squadra.js si avvia più giù, quando ci sono le finestre: fino ad allora non fa niente
let squadra = { mostra() {} };
const IL = (n) => `img/illustrazioni/${n}@2x.webp`;
const IC = (n) => `img/nuova/${n}.svg`;
// «?fps» nell'indirizzo della home accende (e «?fps=0» spegne) il contatore dei fotogrammi nella partita (passo 2.8)
P.contaFps(location.search, localStorage);
const $ = (s, d = document) => d.querySelector(s);

// L'ora del gioco: quella vera, più uno spostamento che usano solo le prove automatiche per far passare le ore
let spostamento = 0;
const ora = () => Date.now() + spostamento;

// ---------- salvataggio sul telefono (e sull'account, più sotto) ----------
let S;
try { S = N.leggi(localStorage.getItem(CHIAVE)); } catch { S = N.nuovo(); }
const scriviTelefono = () => { try { localStorage.setItem(CHIAVE, JSON.stringify(S)); } catch { /* senza memoria si gioca lo stesso */ } };
// ogni cambio conta un salvataggio in più (rev), va sul telefono subito e sull'account poco dopo
const salva = () => { S.rev = (S.rev || 0) + 1; scriviTelefono(); prossimoSalvataggio(); };

// ---------- la pagina ----------
document.title = T.titolo;
// le schermate fisse arrivano fino in fondo anche sugli iPhone che danno alla pagina meno altezza (altezza.js)
seguiAltezza();
// cinque tocchi svelti sul numero del livello mostrano le misure dello schermo (altezza.js)
toccaPerMisure('.liv');
// gli errori della pagina finiscono nelle misure della beta (solo se chi gioca è un tester)
P.segnaErrori('home');
// i suoni della home, in src/suoni.js: si sbloccano al primo tocco e ogni pulsante fa un piccolo «tic»
A.prepara();
document.addEventListener('click', (e) => { if (e.target.closest('button, a.tasto')) A.suona('tocco'); }, true);
document.head.insertAdjacentHTML('beforeend', `<style>${CSS_PREMIO}${CSS}</style>`);
document.body.insertAdjacentHTML('afterbegin', `<div id="app">
  <header class="su"></header>
  <main id="pagine">${SEZIONI.map((k) => `<section class="pagina" id="p-${k}" aria-label="${T.sezioni[k]}"></section>`).join('')}</main>
  <nav class="giu">${SEZIONI.map((k) => `<button class="tab${k === 'gioca' ? ' centro' : ''}" data-va="${k}"><i class="fr sx" data-passo="-1" aria-label="${T.indietro}"></i><span class="ico"><img src="${IC(k)}" alt=""></span><i class="fr dx" data-passo="1" aria-label="${T.avanti}"></i><span class="nome">${T.sezioni[k]}</span></button>`).join('')}</nav>
</div><div id="finestraN" class="nas" role="dialog" aria-modal="true"></div><div id="schermoN" class="nas"></div><div id="tendinaN" class="nas" role="dialog" aria-modal="true"></div><div id="gira">${T.gira}</div>`);
const pagine = $('#pagine');

// ---------- barra in alto: livello, nome e coppe; monete e diamanti ----------
function disegnaSu() {
  const liv = N.livelloGiocatore(S.esperienza);
  /* Alex, 28/12: nome e coppe finivano sotto le monete. Delle coppe si vede solo il numero, i saldi grandi si accorciano
     e «Segnala» dei tester sta nelle Impostazioni, così il nome ha il suo posto. */
  // la casetta riporta alla home di Fantatitano (Alex, 19/12: dal gioco non c'era un modo per tornare)
  $('.su').innerHTML = `<a class="segnala casa" href="${H.fantasy.casa}" aria-label="${T.tornaCasa}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3 2 11.5h3V21h5.5v-6h3v6H19v-9.5h3z"/></svg></a>
    <div class="io"><span class="liv" aria-label="${T.livello(liv)}">${liv}</span><div class="chi"><b>${S.nome}</b><small aria-label="${T.nCoppe(S.coppe)}"><img src="${IC('trofeo')}" alt="">${T.num(S.coppe)}</small></div></div>
    <span class="saldo" aria-label="${T.monete} ${T.num(S.monete)}"><img src="${IL('icona-monete')}" alt="">${T.corto(S.monete)}</span>
    <span class="saldo" aria-label="${T.diamanti} ${T.num(S.diamanti)}"><img src="${IL('icona-diamanti')}" alt="">${T.corto(S.diamanti)}</span>
    <button class="segnala" data-impostazioni aria-label="${T.impostazioni}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19.4 13a7.5 7.5 0 0 0 0-2l2.1-1.6-2-3.5-2.5 1a7.4 7.4 0 0 0-1.7-1L15 3.3h-4l-.4 2.6a7.4 7.4 0 0 0-1.7 1l-2.5-1-2 3.5L6.6 11a7.5 7.5 0 0 0 0 2l-2.1 1.6 2 3.5 2.5-1a7.4 7.4 0 0 0 1.7 1l.3 2.6h4l.4-2.6a7.4 7.4 0 0 0 1.7-1l2.5 1 2-3.5zM13 15.5a3.5 3.5 0 1 1 0-7 3.5 3.5 0 0 1 0 7z" transform="translate(-1 0)"/></svg></button>`;
}
$('.su').addEventListener('click', (e) => {
  if (e.target.closest('[data-impostazioni]')) apriImpostazioni();
});
/* Impostazioni (fase 5): l'audio acceso o spento (una scelta per telefono), «Segnala un problema» per i tester (Alex,
   28/12, prima era una bandierina nella barra), la versione e le pagine di privacy e termini. Privacy e termini si leggono e si mostrano qui dentro: niente cambio di pagina, la sessione resta. */
function apriImpostazioni() {
  const si = A.acceso();
  apriFinestra(`<h2>${T.impostazioni}</h2>
    <div class="impost"><span><b>${T.audio}</b><small>${T.audioNota}</small></span>
      <button class="interruttore${si ? ' si' : ''}" role="switch" aria-checked="${si}" data-fa="audio" aria-label="${T.audio}"><i></i></button></div>
    <div class="tasti">${ammessoSi ? `<button class="tasto primo" data-fa="segnala">${T.segnala}</button>` : ''}<button class="tasto" data-fa="privacy">${T.privacy}</button><button class="tasto" data-fa="termini">${T.termini}</button>${chiudi}</div>
    <p class="nota">${T.versione(H.versione)}</p>`, (fa, b) => {
    if (fa === 'audio') {
      const ora = !A.acceso();
      A.imposta(ora);
      b.classList.toggle('si', ora); b.setAttribute('aria-checked', String(ora));
      if (ora) A.suona('tocco');
    }
    if (fa === 'segnala') apriSegnala();
    if (fa === 'privacy' || fa === 'termini') apriLegale(fa);
  });
}
// Le pagine di Fantatitano non si lasciano mettere in una cornice: si leggono e se ne tiene solo il testo (titoli,
// paragrafi, elenchi, grassetti), senza attributi né script. Se non si riesce, resta il collegamento.
const TENGO = { H1: 'h3', H2: 'h3', H3: 'h3', H4: 'h4', P: 'p', B: 'b', STRONG: 'b', EM: 'i', I: 'i', UL: 'ul', OL: 'ol', LI: 'li', BR: 'br' };
const BUTTO = new Set(['SCRIPT', 'STYLE', 'IFRAME', 'OBJECT', 'EMBED', 'FORM', 'INPUT', 'BUTTON', 'SVG', 'IMG', 'VIDEO', 'AUDIO', 'TEMPLATE', 'NOSCRIPT', 'HEADER', 'NAV', 'FOOTER']);
function soloTesto(da, a) {
  for (const n of da.childNodes) {
    if (n.nodeType === 3) a.append(n.textContent);
    else if (n.nodeType === 1 && !BUTTO.has(n.nodeName.toUpperCase())) {
      const tag = TENGO[n.nodeName.toUpperCase()];
      if (tag) { const x = document.createElement(tag); soloTesto(n, x); a.append(x); } else soloTesto(n, a);
    }
  }
}
async function apriLegale(quale) {
  const indirizzo = IMPOSTAZIONI[quale], titolo = T[quale];
  const indietro = `<div class="tasti"><button class="tasto" data-fa="indietro">${T.torna}</button>${chiudi}</div>`;
  const quando = (fa) => { if (fa === 'indietro') apriImpostazioni(); };
  apriFinestra(`<h2>${titolo}</h2><div class="legale"><p>${T.caricando}</p></div>${indietro}`, quando);
  const riquadro = fin.querySelector('.legale');
  try {
    const r = await fetch(indirizzo, { credentials: 'omit' });
    if (!r.ok) throw new Error(r.status);
    const doc = new DOMParser().parseFromString(await r.text(), 'text/html');
    const corpo = doc.querySelector('main') || doc.body;
    if (!fin.contains(riquadro)) return;
    riquadro.textContent = '';
    soloTesto(corpo, riquadro);
    if (!riquadro.textContent.trim()) throw new Error('vuota');
  } catch {
    if (!fin.contains(riquadro)) return;
    riquadro.innerHTML = `<p>${T.legaleNo}</p><p><a class="tasto" href="${indirizzo}" target="_blank" rel="noopener">${T.apriPagina}</a></p>`;
  }
}
/* Il tasto «Segnala» dei tester (fase 5): una riga di testo; telefono, schermo, versione e sezione li aggiunge lui.
   Per i commenti lunghi e i video c'è il gruppo WhatsApp dei tester. */
function apriSegnala() {
  const ua = navigator.userAgent || '', telefono = (/Android [\d.]+; ([^;)]+)/.exec(ua) || [])[1] || (/iPhone|iPad/.exec(ua) || ['altro'])[0];
  const tecnici = { telefono: telefono.slice(0, 40), sistema: ((/(?:iPhone OS|Android) ([\d_.]+)/.exec(ua) || [])[1] || '').replace(/_/g, '.'),
    schermo: `${innerWidth}x${innerHeight}@${Math.round(devicePixelRatio * 10) / 10}`, versione: H.versione, sezione: attuale, piattaforma: P.piattaforma() };
  apriFinestra(`<h2>${T.segnala}</h2><p>${T.segnalaTesto}</p><textarea class="segnala-testo" maxlength="500" rows="4" placeholder="${T.segnalaEsempio}"></textarea>
    <p class="nota">${T.segnalaTecnici}</p><div class="tasti"><button class="tasto primo" data-fa="manda">${T.segnalaManda}</button>${chiudi}</div>`, async (fa, b) => {
    if (fa !== 'manda') return;
    const testo = fin.querySelector('.segnala-testo').value.trim();
    if (testo.length < 3) return fin.querySelector('.segnala-testo').focus();
    b.disabled = true;
    const ok = window.__account && window.__account.segnala ? await window.__account.segnala(testo, tecnici) : false;
    apriFinestra(`<h2>${T.segnala}</h2><p>${ok ? T.segnalaGrazie : T.segnalaNo}</p>${chiudi}`);
  });
}

// ---------- le sezioni: si va con la barra o col dito ----------
let attuale = 'gioca';
/* Va alla sezione k. Liscio: la pagina scorre da sé in pochi millesimi (HOME_NUOVA.schede), con l'aggancio delle
   pagine spento mentre corre (se no il browser la riporta indietro a ogni passo) e senza che lo scorrimento accenda le
   schede in mezzo; intanto il plastico 3D sta fermo, così il telefono ha tutto il tempo per la corsa. */
let corsa = 0;
function vaiA(k, liscio = true) {
  const da = pagine.scrollLeft, a = SEZIONI.indexOf(k) * pagine.clientWidth;
  segna(k);
  cancelAnimationFrame(corsa); corsa = 0;
  if (!liscio || Math.abs(a - da) < 2) { pagine.style.scrollSnapType = ''; pagine.scrollLeft = a; fermaVetrina(); return; }
  const C = H.schede, quante = Math.round(Math.abs(a - da) / Math.max(1, pagine.clientWidth));
  const dura = Math.min(C.tetto, C.corsa + C.passo * Math.max(0, quante - 1)), t0 = performance.now();
  pagine.style.scrollSnapType = 'none';
  if (vetrina && vetrina.ferma) vetrina.ferma(true);
  const passo = (t) => {
    const x = Math.min(1, (t - t0) / dura), e = 1 - (1 - x) ** 3;
    pagine.scrollLeft = da + (a - da) * e;
    if (x < 1) { corsa = requestAnimationFrame(passo); return; }
    corsa = 0; pagine.style.scrollSnapType = ''; pagine.scrollLeft = a; fermaVetrina();
  };
  corsa = requestAnimationFrame(passo);
}
// il plastico si disegna solo con Gioca aperta
function fermaVetrina() { if (vetrina && vetrina.ferma) vetrina.ferma(attuale !== 'gioca'); }
function segna(k) {
  if (k !== 'eventi' && presoOra) { presoOra = ''; disegnaEventi(); }
  attuale = k; for (const b of document.querySelectorAll('.tab')) b.classList.toggle('si', b.dataset.va === k); disegnaSegni();
  // la scheda Squadra si aggiorna quando la si apre
  if (k === 'squadra') squadra.mostra();
}
/* Le frecce ai lati della scheda attiva portano alla sezione vicina, come scorrere col dito; toccando un'altra
   scheda si va lì. */
$('.giu').addEventListener('click', (e) => {
  const f = e.target.closest('.tab.si .fr');
  if (f) { const k = SEZIONI[SEZIONI.indexOf(attuale) + Number(f.dataset.passo)]; if (k) vaiA(k); return; }
  const b = e.target.closest('.tab'); if (b) vaiA(b.dataset.va);
});
// scorrendo col dito si accende la scheda della pagina che si vede; durante la corsa di vaiA no
pagine.addEventListener('scroll', () => {
  if (corsa) return;
  const k = SEZIONI[Math.round(pagine.scrollLeft / Math.max(1, pagine.clientWidth))];
  if (k && k !== attuale) { segna(k); fermaVetrina(); }
}, { passive: true });
// girando il telefono la larghezza cambia: si resta sulla stessa sezione
let largo = 0;
(function controlla() { if (pagine.clientWidth !== largo) { largo = pagine.clientWidth; vaiA(attuale, false); } requestAnimationFrame(controlla); })();

// ---------- finestre ----------
const fin = $('#finestraN');
function apriFinestra(html, quando) {
  delete fin.dataset.amici;
  fin.innerHTML = `<div class="fin pannello">${html}</div>`; fin.classList.remove('nas');
  fin.onclick = (e) => {
    if (e.target === fin || e.target.closest('[data-chiudi]')) return chiudiFinestra();
    const b = e.target.closest('[data-fa]'); if (b && !b.disabled && quando) quando(b.dataset.fa, b);
  };
}
function chiudiFinestra() { delete fin.dataset.amici; fin.classList.add('nas'); fin.innerHTML = ''; fin.onclick = null; classificaAperta = false; }
const chiudi = `<button class="tasto" data-chiudi>${T.chiudi}</button>`;

// ---------- Gioca: il plastico dell'arena, le buste, GIOCA ----------
/* Come nelle schermate del genere che Alex ha mandato il 13/12: al centro l'arena in 3D come un plastico (vetrina3d.js),
   a sinistra la colonna delle buste, a destra amico e classifica, sotto il cammino verso la prossima arena e la
   fascia con GIOCA in mezzo, il mazzo a sinistra e a destra la coppa che apre la tendina delle modalità.
   Il riquadro del plastico nasce una volta sola (la tela non si rifà); il resto si ridisegna. Finché il plastico non
   c'è (o senza 3D) si vede l'immagine dell'arena. */
$('#p-gioca').innerHTML = `
  <div class="arena"><div class="arena-su"></div>
    <div class="campo3d"><div class="vetrina" id="vetrina"></div></div>
    <div class="colonna sx posti" aria-label="${T.bustePremi}"></div>
    <div class="colonna dx"><button class="tondo" data-fa="amico" aria-label="${T.sfidaAmico}"><span class="disco"><img src="${IC('amici')}" alt=""></span><small>${T.amico}</small></button>
        <button class="tondo" data-fa="classifica" aria-label="${T.classifica}"><span class="disco"><img src="${IC('classifiche')}" alt=""></span><small>${T.classifica}</small></button></div>
    <div class="arena-giu"></div></div>
  <div class="comando"><button class="tondo grande" data-fa="mazzo" aria-label="${T.vaiMazzo}"><span class="disco faccia"></span></button>
    <button class="gioca grosso" data-fa="gioca"><img src="${IC('gioca')}" alt="">${T.gioca}</button>
    <button class="tondo grande" data-fa="modalita" aria-label="${T.modalita}"><span class="disco"><img src="${IC('trofeo')}" alt=""></span></button></div>`;
function disegnaGioca() {
  const i = S.arenaMax, A = H.arene[i], dopo = H.arene[i + 1];
  const quota = dopo ? Math.min(1, Math.max(0, (S.coppe - A.da) / (dopo.da - A.da))) : 1;
  $('#p-gioca .arena').style.backgroundImage = `linear-gradient(rgba(18,11,38,.7),rgba(18,11,38,.55) 40%,rgba(18,11,38,.92)),url(${IL(A.figura)})`;
  $('#p-gioca .arena-su').innerHTML = `<span class="etichetta-arena">${T.arenaCorta(i + 1)}</span><h1 class="titolo-gioco">${A.nome}</h1>`;
  $('#p-gioca .arena-giu').innerHTML = `<div class="strada"><span>${dopo ? T.prossima(dopo.nome) : T.ultima}</span>
      <div class="barra-coppe"><img src="${IC('trofeo')}" alt=""><span class="riga"><i style="width:${Math.round(quota * 100)}%"></i></span><small>${dopo ? T.conto(S.coppe, dopo.da) : T.nCoppe(S.coppe)}</small></div></div>
    <a class="fantasy" hidden></a>`;
  disegnaFantasy();
  $('#p-gioca .posti').innerHTML = S.buste.map((b, k) => posto(b, k)).join('');
  // il pulsante del mazzo mostra il primo giocatore del mazzo in uso
  const primo = N.mazzo(S).find((k) => !carta(k).azione), fig = primo && figuraDi(primo);
  $('#p-gioca .faccia').innerHTML = `${fig ? `<img src="${fig}" alt="">` : `<img src="${IC('mazzo')}" alt="">`}<b>${S.attivo + 1}</b>`;
  // sul tondo della coppa, quanti premi del cammino aspettano di essere presi
  const pronti = N.premiPronti(S), modi = $('#p-gioca [data-fa="modalita"]');
  modi.querySelector('.disco').innerHTML = `<img src="${IC('trofeo')}" alt="">${pronti ? `<b class="segno">${pronti}</b>` : ''}`;
  modi.setAttribute('aria-label', pronti ? `${T.modalita}, ${T.daPrendere(pronti)}` : T.modalita);
}
// un posto della colonna delle buste: un tondo con la busta e sotto il tempo, o vuoto
function posto(b, i) {
  const c = N.comeSta(b, ora());
  // il posto libero mostra una busta grigia in trasparenza: si capisce che lì ne arriva una vincendo
  if (c.stato === 'vuoto') return `<div class="posto vuoto" aria-label="${T.postoLibero}"><span class="disco"><img src="${IL(H.buste.blu.figura)}" alt=""></span><b>${T.libero}</b></div>`;
  const img = `<span class="disco"><img src="${IL(H.buste[b.tipo].figura)}" alt="${T.buste[b.tipo]}"></span>`;
  if (c.stato === 'pronta') return `<button class="posto pronta" data-busta="${i}">${img}<b>${T.pronta}</b></button>`;
  if (c.stato === 'apre') return `<button class="posto apre" data-busta="${i}">${img}<b data-resta="${i}">${T.tempo(c.resta)}</b></button>`;
  return `<button class="posto" data-busta="${i}">${img}<b>${T.ore(H.buste[b.tipo].ore)}</b></button>`;
}
$('#p-gioca').addEventListener('click', (e) => {
  const b = e.target.closest('[data-busta]'); if (b) return tocca(Number(b.dataset.busta));
  const f = e.target.closest('[data-fa]'); if (!f || f.disabled) return;
  ({
    gioca: premiGioca,
    amico: apriAmico,
    classifica: apriClassifica,
    mazzo: () => vaiA('mazzo'),
    modalita: apriModalita,
  })[f.dataset.fa]();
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
    ${S.diamanti < costo ? `<p class="nota">${T.pochiDiamanti}</p>` : ''}${chiudi}</div>`, async (fa, b) => {
    if (fa !== 'avvia' && fa !== 'subito') return;
    b.disabled = true;
    const r = await alServer({ azione: fa, busta: i });
    if (r === null) return nonRiuscito();
    if (r === undefined && !(fa === 'avvia' ? N.avvia(S, i, ora()) : N.subito(S, i, ora()))) return;
    if (r === undefined) salva();
    chiudiFinestra(); disegnaTutto();
    if (fa === 'subito') apriBusta(i);
  });
}
async function apriBusta(i) {
  // col server la busta la apre lui, col suo caso, e senza server il telefono
  const r = await alServer({ azione: 'apri', busta: i });
  if (r === null) return nonRiuscito();
  const d = r ? r.contenuto : N.apri(S, i, ora());
  if (!d) return;
  if (r === undefined) salva();
  P.evento('busta_aperta', { tipo: d.tipo });
  A.suona('busta');
  apriPremio({ titolo: T.aperta(d.tipo), busta: H.buste[d.tipo].apertura, fatto: disegnaTutto, premi: premiDi(d) });
}
// monete, diamanti e carte trovate, per l'apertura del premio (src/casa/premio.js): le carte dalla più rara
const ORDINE_RARITA = ['leggendaria', 'epica', 'rara', 'comune'];
function premiDi(d) {
  const premi = [{ figura: 'icona-monete', quanti: d.monete, nota: T.premioMonete(d.monete) }];
  if (d.diamanti) premi.push({ figura: 'icona-diamanti', quanti: d.diamanti, nota: T.premioDiamanti(d.diamanti) });
  const carte = Object.entries(d.carte || {}).filter(([k]) => carta(k))
    .sort(([a, x], [b, y]) => ORDINE_RARITA.indexOf(carta(a).rarita) - ORDINE_RARITA.indexOf(carta(b).rarita) || y - x);
  for (const [k, n] of carte) premi.push({ src: figuraDi(k), quanti: n, nota: carta(k).nome });
  return premi;
}

// ---------- il plastico 3D dell'arena ----------
// i giocatori del mazzo in uso, i primi della fila; sul plastico vanno quelli che hanno il modello 3D
const inVetrina = () => N.mazzo(S).filter((k) => carta(k).modello).slice(0, H.plastico.posti.length);
let vetrina = null;
function caricaVetrina() {
  const m = document.querySelector('meta[name="vetrina"]');
  if (!m || /[?&]vetrina=0/.test(location.search)) return fine();
  const s = document.createElement('script'); s.src = m.content; s.async = true;
  // la schermata di caricamento resta finché il plastico non è pronto, coi giocatori sopra (o finché non fallisce)
  s.onload = () => {
    avanza('vetrina');
    vetrina = window.__vetrina || null;
    if (vetrina) vetrina.monta($('#vetrina'), inVetrina()).then(fine, fine).then(fermaVetrina); else fine();
  };
  s.onerror = fine;
  document.body.appendChild(s);
}
const vetrinaDiNuovo = () => { if (vetrina) vetrina.monta($('#vetrina'), inVetrina()); };
// GIOCA: i giocatori sul plastico esultano, poi parte la ricerca dell'avversario
function premiGioca() {
  const g = $('#p-gioca .gioca'), dura = vetrina && vetrina.esulta() ? H.plastico.esulta : 0;
  g.disabled = true;
  setTimeout(() => { g.disabled = false; ricerca(); }, dura);
}

// ---------- la copia sull'account Fantatitano (account.js) ----------
/* Dentro Fantatitano chi gioca ha già fatto l'accesso nell'app: lo script dell'account lo ritrova, legge la copia
   salvata lì e tiene quella giusta (N.scegli, senza domande); poi ogni cambio va anche sull'account. Senza accesso,
   o se la copia dell'account non si riesce a leggere, si gioca con quella del telefono come sempre. */
let conto = null, chi = null, inCoda = 0, conflitti = 0;
// come sta l'accesso dell'app: 'no' (non c'è), 'carica' (lo si sta ritrovando) o 'si'
let statoConto = 'no';
// chi ha fatto l'accesso può giocare (proprietario o tester della beta) ed è il proprietario: li dice il database
let ammessoSi = false, proprietarioSi = false;
/* Le righe del fantasy di chi è dentro (passo 4.2): si leggono dopo l'accesso, una volta, e la striscia in Gioca si
   ridisegna ogni minuto per il conto alla rovescia. Senza accesso la striscia non c'è. */
let fanta = null;
/* Dentro Fantatitano (fantatitano.site/gioco/) il gioco è riservato al proprietario dell'app (Alex, 16/12): sopra la
   home sta un velo che si toglie solo quando il database dice che chi ha fatto l'accesso è lui. È un controllo della
   pagina: i dati veri li protegge il database, e i file del gioco sono comunque pubblici. Le prove lo saltano con
   window.__nuovaProprietario. */
const riservato = location.pathname.startsWith(H.riservato.percorso) && window.__nuovaProprietario !== true;
/* Gli inviti alla beta (Alex 17/12, supabase/011): il link porta ?invito=<codice>. Il codice si toglie subito
   dall'indirizzo e aspetta nel telefono finché chi l'ha aperto non ha fatto l'accesso (anche dopo essere passato
   dall'app a registrarsi); allora il database lo mette nella beta e il codice si butta. */
const INV = H.inviti, CODICE_INVITO = /^[0-9a-f]{12}$/;
(function prendiInvito() {
  const p = new URLSearchParams(location.search);
  if (!p.has(INV.parametro)) return;
  const c = String(p.get(INV.parametro) || '').toLowerCase();
  p.delete(INV.parametro);
  try { history.replaceState(null, '', location.pathname + (p.toString() ? `?${p}` : '') + location.hash); } catch { /* resta nell'indirizzo */ }
  if (CODICE_INVITO.test(c)) try { localStorage.setItem(INV.chiave, c); } catch { /* senza memoria si prova solo adesso */ }
})();
const invitoInAttesa = () => { try { const c = localStorage.getItem(INV.chiave); return CODICE_INVITO.test(c || '') ? c : null; } catch { return null; } };
const togliInvito = () => { try { localStorage.removeItem(INV.chiave); } catch { /* niente da togliere */ } };
// com'è andato l'invito di questo ingresso: 'ok', 'gia', 'usato', 'scaduto', 'no', o null se non c'era
let esitoInvito = null;
const velo = riservato ? document.createElement('div') : null;
function mostraVelo(fase) {
  if (!velo) return;
  velo.id = 'riservatoN';
  velo.innerHTML = fase === 'controllo' ? `<div class="fin pannello"><h2>${T.riservatoTitolo}</h2><p>${T.riservatoControllo}</p></div>`
    : `<div class="fin pannello"><h2>${T.riservatoTitolo}</h2><p>${T.invitoNo[esitoInvito] ? `${T.invitoNo[esitoInvito]} ${T.invitoChiedi}` : invitoInAttesa() ? T.invitoAccedi : T.riservatoTesto}</p><div class="tasti">
      <a class="tasto primo" href="${H.riservato.accesso}">${T.riservatoVai}</a>${fase === 'rete' ? `<button class="tasto" data-riprova>${T.riprova}</button>` : ''}</div></div>`;
  velo.onclick = (e) => { if (e.target.closest('[data-riprova]')) location.reload(); };
  if (!velo.parentNode) document.body.appendChild(velo);
}
function apriRiservato() {
  P.scrivi(P.CHIAVE_RISERVATO, 1);
  if (velo) velo.remove();
}
if (riservato) { P.togli(P.CHIAVE_RISERVATO); mostraVelo('controllo'); }

function caricaConto() {
  const m = document.querySelector('meta[name="account"]');
  let accesso = null;
  try { accesso = localStorage.getItem(H.account.sessione); } catch { /* senza memoria niente account */ }
  if (!m || !accesso || /[?&]account=0/.test(location.search)) { if (riservato) mostraVelo('chiuso'); return; }
  statoConto = 'carica';
  const s = document.createElement('script'); s.src = m.content; s.async = true;
  s.onerror = () => { contoFatto('no'); if (riservato) mostraVelo('rete'); };
  s.onload = () => {
    const a = window.__account;
    if (!a) { contoFatto('no'); if (riservato) mostraVelo('rete'); return; }
    a.avvia(H.account).then(async (u) => {
      if (!u) { contoFatto('no'); if (riservato) mostraVelo('chiuso'); return; }
      // nella beta della fase 5 il cancello guarda chi è ammesso, e con lo script vecchio dell'account solo il proprietario
      const chiedi = (f) => (typeof f === 'function' ? f().catch(() => false) : Promise.resolve(false));
      // un invito in attesa: prima di guardare chi è ammesso, così chi l'ha appena usato entra subito
      const inv = invitoInAttesa();
      if (inv && a.usaInvito) { const r = await a.usaInvito(inv).catch(() => null); if (r !== null) { togliInvito(); esitoInvito = r; } }
      [ammessoSi, proprietarioSi] = await Promise.all([a.ammesso ? chiedi(a.ammesso) : chiedi(a.proprietario), chiedi(a.proprietario)]);
      if (riservato) { if (ammessoSi) apriRiservato(); else return mostraVelo('chiuso'); }
      chi = u;
      contoFatto('si');
      if (ammessoSi) { P.evento('home'); inviaCoda(a); disegnaSu(); disegnaPremi(); }
      if (ammessoSi && esitoInvito === 'ok') apriFinestra(`<h2>${T.invitoBenvenuto}</h2><p>${T.invitoBenvenutoTesto}</p>${chiudi}`);
      // il fantasy si legge a parte: se non risponde, la home resta com'è
      if (a.fantasy) a.fantasy().then((r) => { fanta = r; disegnaFantasy(); }).catch(() => {});
      // dopo il salvataggio dell'account, le coppe ufficiali della classifica generale
      return allinea(a).then(() => sincronizzaCoppe());
    }).catch(() => { conto = null; if (statoConto === 'carica') contoFatto('no'); if (riservato) mostraVelo('rete'); });
  };
  document.body.appendChild(s);
}
/* Le misure della beta: la coda dei momenti segnati (src/ponte-tre-torri.js) va al database una volta per avvio, e
   poi a ogni ritorno nella home. Resta in coda solo quello che non è arrivato per la rete. */
let codaInVolo = false;
async function inviaCoda(a = window.__account) {
  if (!a || !a.segna || !ammessoSi || codaInVolo) return;
  let coda = [];
  try { coda = JSON.parse(localStorage.getItem(P.CHIAVE_CODA) || '[]'); } catch { return; }
  if (!coda.length) return;
  codaInVolo = true;
  try { localStorage.setItem(P.CHIAVE_CODA, '[]'); } catch { /* si riprova la volta dopo */ }
  const resta = [], dove = P.piattaforma();
  for (const x of coda) if (x && typeof x.e === 'string' && (await a.segna(x.e, x.d || {}, dove)) === null) resta.push(x);
  if (resta.length) { try { localStorage.setItem(P.CHIAVE_CODA, JSON.stringify([...resta, ...JSON.parse(localStorage.getItem(P.CHIAVE_CODA) || '[]')].slice(-P.CODA_MAX))); } catch { /* perse */ } }
  codaInVolo = false;
}
// l'accesso ha finito di cercarsi: se intanto si era aperta la classifica, si ridisegna con quello che c'è
function contoFatto(come) {
  statoConto = come;
  if (classificaAperta) apriClassifica();
  squadra.mostra(true);
}

/* ---------- la classifica della lega (passo 4.3) ----------
   Solo con l'accesso dell'app: legge tretorri_classifica_lega() (supabase/005-tretorri-classifica.sql), che dà solo
   le leghe di chi è dentro. Una scheda per lega se sono più di una (scorrono di lato, il telefono ricorda l'ultima),
   i primi HOME_NUOVA.classifica.righe, la mia riga sotto un separatore se sono più giù, in fondo quanti compagni non
   giocano ancora. Nomi, squadre e stemmi vengono dai compagni: si mettono solo come testo e come immagine https. */
let classificaAperta = false, leghe = null, legaScelta = null, giriClassifica = 0;
const CHIAVE_LEGA = 'tretorri.classifica.lega';
/* La cornice di tutti i pannelli della classifica: in alto la coppa, il titolo, sotto il nome della lega e quanti
   giocano, a destra la X per chiudere (così in basso resta posto per le righe). */
function cornice(corpo, sotto = '') {
  apriFinestra(`<header class="cl-su"><img class="cl-coppa" src="${IL('trofeo-castelli')}" alt=""><div class="cl-titolo"><h2 class="titolo-gioco">${T.classificaTitolo}</h2><small class="cl-sotto">${sotto}</small></div><button class="cl-x" data-chiudi aria-label="${T.chiudi}">×</button></header>${corpo}`,
    (fa, b) => quandoClassifica(fa, b));
  fin.querySelector('.fin').classList.add('fin-cl');
}
// un pannello senza classifica (senza accesso, senza leghe, senza rete): icona, titolo, due righe, un tasto
const avviso = (icona, titolo, testo, tasto) => `<div class="cl-vuoto"><img class="cl-ill" src="${IL(icona)}" alt=""><b>${titolo}</b><p>${testo}</p></div><div class="tasti">${tasto}</div>`;
function quandoClassifica(fa, b) {
  if (fa === 'riprova') return apriClassifica();
  if (fa === 'vista') {
    vistaClassifica = b.dataset.vista === 'lega' ? 'lega' : 'generale';
    try { localStorage.setItem(CHIAVE_VISTA, vistaClassifica); } catch { /* resta per questa volta */ }
    return apriClassifica();
  }
  if (fa !== 'lega') return;
  legaScelta = b.dataset.lega;
  try { localStorage.setItem(CHIAVE_LEGA, legaScelta); } catch { /* resta per questa volta */ }
  disegnaClassifica();
}
/* Due schede (Alex 17/12): Generale, tutti quelli che giocano, con le coppe ufficiali del server; Lega, i compagni
   delle proprie leghe del fantasy. Si riapre sull'ultima guardata. */
const CHIAVE_VISTA = 'tretorri.classificaVista';
let vistaClassifica = null;
const schedeViste = () => `<div class="cl-viste" role="tablist">${['generale', 'lega'].map((v) => `<button class="cl-vista${v === vistaClassifica ? ' scelta' : ''}" role="tab" aria-selected="${v === vistaClassifica}" data-fa="vista" data-vista="${v}">${T.classificaViste[v]}</button>`).join('')}</div>`;
function apriClassifica() {
  if (!vistaClassifica) { try { vistaClassifica = localStorage.getItem(CHIAVE_VISTA); } catch { /* si parte dalla generale */ } }
  if (vistaClassifica !== 'lega') vistaClassifica = 'generale';
  if (vistaClassifica === 'generale' && statoConto === 'si' && ammessoSi) return apriGenerale();
  return apriLega();
}
// la classifica generale: i primi CG.primi per coppe e, se sono più giù, io sotto un separatore
function apriGenerale() {
  classificaAperta = true;
  const attesa = `${schedeViste()}<ol class="classifica attesa" aria-label="${T.classificaCarico}">${'<li><i></i><i></i><i></i><i></i></li>'.repeat(5)}</ol>`;
  cornice(attesa, T.classificaGeneraleSotto(CG.primi));
  const giro = ++giriClassifica;
  const chiedi = window.__account && window.__account.classificaGenerale ? window.__account.classificaGenerale(CG.primi) : Promise.resolve(null);
  chiedi.then((righe) => {
    if (!classificaAperta || giro !== giriClassifica) return;
    if (!righe) return cornice(schedeViste() + avviso('icona-rete', T.classificaReteTitolo, T.classificaRete, `<button class="tasto primo" data-fa="riprova">${T.riprova}</button>`));
    const g = N.classificaGenerale(righe, CG.primi);
    cornice(`${schedeViste()}<ol class="classifica generale"></ol><div class="cl-solo" hidden><img src="${IL('trofeo-castelli')}" alt=""><b>${T.classificaGeneraleVuota}</b></div>`, T.classificaGeneraleSotto(CG.primi));
    const lista = fin.querySelector('.classifica');
    const el = (tag, cls, testo) => { const e = document.createElement(tag); if (cls) e.className = cls; if (testo != null) e.textContent = testo; return e; };
    const MEDAGLIE = ['', 'oro', 'argento', 'bronzo'];
    // nomi dal database: sempre e solo come testo
    const riga = (x, i) => {
      const li = el('li', [x.io ? 'io' : '', MEDAGLIE[x.posto] || ''].filter(Boolean).join(' '));
      li.style.setProperty('--i', String(Math.min(i, 10)));
      if (x.io) li.setAttribute('aria-current', 'true');
      li.append(el('span', 'cl-n', String(x.posto)), el('span', 'stemma', x.iniziali));
      const nomi = el('span', 'nomi'), nome = el('b', '', x.nome);
      if (x.io) nome.append(el('em', 'cl-tu', T.classificaTu));
      nomi.append(nome, el('small', '', H.arene[x.arena].nome));
      const cp = el('span', 'coppe'); const ic = el('img'); ic.src = IC('trofeo'); ic.alt = ''; cp.append(ic, document.createTextNode(String(x.coppe)));
      cp.setAttribute('aria-label', T.nCoppe(x.coppe));
      li.append(nomi, cp);
      return li;
    };
    const voci = g.righe.map(riga);
    if (g.mia) voci.push(el('li', 'salto', '⋯'), riga(g.mia, g.righe.length + 1));
    lista.replaceChildren(...voci);
    fin.querySelector('.cl-solo').hidden = g.righe.length > 0;
  });
}
function apriLega() {
  const C = H.classifica;
  classificaAperta = true;
  // nella stessa finestra: una finestra nuova, nell'app Android, si apre in Chrome
  const link = (href, nome) => `<a class="tasto primo" href="${href}">${nome}</a>`;
  if (statoConto === 'no') return cornice(avviso('icona-accesso', T.classificaAccediTitolo, T.classificaAccedi, link(C.accedi, T.classificaEntra)));
  // mentre arriva: righe grigie al posto delle vere, così il pannello non salta
  const attesa = `<ol class="classifica attesa" aria-label="${T.classificaCarico}">${'<li><i></i><i></i><i></i><i></i></li>'.repeat(5)}</ol>`;
  const viste = statoConto === 'si' && ammessoSi ? schedeViste() : '';
  if (statoConto === 'carica' || !window.__account || !window.__account.classifica) return cornice(viste + attesa);
  cornice(viste + attesa);
  // se intanto la finestra si chiude o si riapre, la risposta vecchia non si mostra
  const giro = ++giriClassifica;
  window.__account.classifica().then((righe) => {
    if (!classificaAperta || giro !== giriClassifica) return;
    if (!righe) return cornice(viste + avviso('icona-rete', T.classificaReteTitolo, T.classificaRete, `<button class="tasto primo" data-fa="riprova">${T.riprova}</button>`));
    leghe = N.classificaLega(righe, S, C);
    if (!leghe.length) return cornice(viste + avviso('icona-lega', T.classificaNessunaTitolo, T.classificaNessuna, link(C.leghe, T.classificaVaiLeghe)));
    try { legaScelta = localStorage.getItem(CHIAVE_LEGA); } catch { /* senza memoria si parte dalla prima */ }
    if (!leghe.some((l) => l.id === legaScelta)) legaScelta = leghe[0].id;
    cornice(`${viste}<div class="schede" role="tablist"></div><ol class="classifica"></ol><div class="cl-solo" hidden><img src="${IL('trofeo-castelli')}" alt=""><b>${T.classificaSolo}</b></div><p class="altri" hidden><img src="${IC('amici')}" alt=""><span></span></p>`);
    disegnaClassifica();
  });
}
// la lega scelta, nella finestra già aperta
function disegnaClassifica() {
  const schede = fin.querySelector('.schede'), lista = fin.querySelector('.classifica'), altri = fin.querySelector('.altri');
  if (!schede || !leghe) return;
  const el = (tag, cls, testo) => { const e = document.createElement(tag); if (cls) e.className = cls; if (testo != null) e.textContent = testo; return e; };
  schede.hidden = leghe.length < 2;
  schede.replaceChildren(...leghe.map((l) => {
    const b = el('button', `cl-lega${l.id === legaScelta ? ' scelta' : ''}`, l.nome);
    b.dataset.fa = 'lega'; b.dataset.lega = l.id; b.setAttribute('role', 'tab'); b.setAttribute('aria-selected', String(l.id === legaScelta));
    return b;
  }));
  const scelta = schede.querySelector('.scelta');
  if (scelta) scelta.scrollIntoView({ block: 'nearest', inline: 'center' });
  const l = leghe.find((q) => q.id === legaScelta);
  // sotto il titolo: la lega (se le schede non ci sono) e quanti giocano su quanti iscritti
  fin.querySelector('.cl-sotto').textContent = [leghe.length < 2 ? l.nome : '', T.classificaGiocano(l.giocano, l.iscritti)].filter(Boolean).join(' · ');
  const MEDAGLIE = ['', 'oro', 'argento', 'bronzo'];
  const riga = (r, i) => {
    const li = el('li', [r.io ? 'io' : '', MEDAGLIE[r.posto] || ''].filter(Boolean).join(' '));
    li.style.setProperty('--i', String(Math.min(i, 10)));
    if (r.io) li.setAttribute('aria-current', 'true');
    li.append(el('span', 'cl-n', String(r.posto)));
    const s = el('span', 'stemma');
    if (r.colore) s.style.background = r.colore;
    if (r.stemma) { const im = el('img'); im.src = r.stemma; im.alt = ''; im.loading = 'lazy'; im.referrerPolicy = 'no-referrer'; im.onerror = () => { im.remove(); s.textContent = r.iniziali; }; s.append(im); } else s.textContent = r.iniziali;
    const nomi = el('span', 'nomi'), nome = el('b', '', r.squadra);
    if (r.io) nome.append(el('em', 'cl-tu', T.classificaTu));
    nomi.append(nome, el('small', '', r.allenatore));
    const cp = el('span', 'coppe'); const ic = el('img'); ic.src = IC('trofeo'); ic.alt = ''; cp.append(ic, document.createTextNode(String(r.coppe)));
    cp.setAttribute('aria-label', T.nCoppe(r.coppe));
    li.append(s, nomi, cp);
    return li;
  };
  const voci = l.righe.map(riga);
  if (l.mia) voci.push(el('li', 'salto', '⋯'), riga(l.mia, l.righe.length + 1));
  lista.replaceChildren(...voci);
  lista.scrollTop = 0;
  // solo io in classifica: lo si dice con la coppa; poi quanti compagni non giocano ancora
  fin.querySelector('.cl-solo').hidden = !(l.righe.length === 1 && l.righe[0].io);
  altri.hidden = !l.altri;
  altri.querySelector('span').textContent = l.altri ? T.classificaAltri(l.altri) : '';
}

// la striscia del fantasy, piccola, accanto al cammino delle coppe sotto l'arena: non copre né sposta niente
function disegnaFantasy() {
  const posto = $('#p-gioca .fantasy');
  if (!posto) return;
  const f = N.statoFantasy(fanta, Date.now(), H.fantasy);
  posto.hidden = !f;
  if (!f) return;
  posto.className = `fantasy ${f.tipo}`;
  posto.href = f.tipo === 'fare' ? H.fantasy.formazione : H.fantasy.lega;
  // due righe brevi; il nome della lega viene dal database, quindi solo testo
  const [su, giu] = f.tipo === 'fare' ? [T.daFare, T.scadeTra(f.resta)] : [T.lega(f.lega), T.formazioneOk];
  posto.replaceChildren(Object.assign(document.createElement('b'), { textContent: su }), Object.assign(document.createElement('small'), { textContent: giu }));
  posto.setAttribute('aria-label', `${su} · ${giu} · ${T.vaiFantasy}`);
}
setInterval(() => { if (fanta) disegnaFantasy(); }, 60000);
// legge la copia dell'account, sceglie quale tenere e la rimette sia sul telefono sia sull'account
async function allinea(a) {
  const dati = await a.carica();
  const remoto = dati ? N.leggi(JSON.stringify(dati)) : null;
  const via = N.scegli(S, remoto, chi.id);
  if (via !== 'locale') { S = via === 'remoto' ? remoto : N.nuovo(); scelta = null; }
  S.conto = chi.id;
  S.nome = N.nomeMostrato(chi.nome) || S.nome;
  conto = a;
  scriviTelefono(); disegnaTutto();
  if (via !== 'locale') vetrinaDiNuovo();
  return salvaConto();
}
function prossimoSalvataggio() {
  if (!conto) return;
  clearTimeout(inCoda); inCoda = setTimeout(salvaConto, H.account.ritardo);
}
async function salvaConto() {
  const r = await conto.salva(S);
  if (r.ok) conflitti = 0;
  // un altro telefono ha salvato nel frattempo: si rilegge e si sceglie di nuovo (non all'infinito)
  else if (r.conflitto && ++conflitti <= 2) return allinea(conto).catch(() => {});
}

// ---------- La tendina delle modalità e il cammino delle coppe ----------
/* Come nel genere: il tondo con la coppa fa scendere dall'alto la tendina delle modalità. Ci sono il
   cammino delle coppe e la sfida a un amico (4.1); la sfida del giorno, mai fatta, è stata tolta quando sono arrivate
   le missioni (Alex, 27/12). Il cammino è la strada delle coppe dal basso in alto, con le arene e il punto dove sei. */
const tendina = $('#tendinaN');
const LUCCHETTO = '<svg viewBox="0 0 24 24" width="26" height="26" aria-hidden="true"><path fill="#FFE27A" stroke="#4A2C00" stroke-width="1.5" d="M7 10V7a5 5 0 0 1 10 0v3h1.5a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1h-13a1 1 0 0 1-1-1v-9a1 1 0 0 1 1-1zm2.5 0h5V7a2.5 2.5 0 0 0-5 0z"/></svg>';
function apriModalita() {
  tendina.innerHTML = `<div class="td-pannello"><button class="td-giu" data-chiudi aria-label="${T.chiudi}"></button>
    <h2 class="td-titolo titolo-gioco">${T.modalita}</h2>
    <button class="modo" data-modo="cammino" style="--fig:url(${IL(H.arene[S.arenaMax].banner)})"><span class="modo-testo"><b>${T.cammino}</b><small><img src="${IC('trofeo')}" alt="">${T.num(S.coppe)}</small>${N.premiPronti(S) ? `<small class="da-prendere">${T.daPrendere(N.premiPronti(S))}</small>` : ''}</span><span class="modo-ico"><img src="${IC('trofeo')}" alt=""></span></button>
    <button class="modo amico" data-modo="amico" style="--fig:url(${IL('modo-amico')})"><span class="modo-testo"><b>${T.sfidaAmico}</b><small>${T.sfidaAmicoNota}</small></span><span class="modo-ico"><img src="${IC('amici')}" alt=""></span></button></div>`;
  tendina.classList.remove('nas', 'esce');
}
function chiudiModalita(poi) {
  tendina.classList.add('esce');
  setTimeout(() => { tendina.classList.add('nas'); tendina.innerHTML = ''; if (poi) poi(); }, H.cammino.tendina);
}
tendina.addEventListener('click', (e) => {
  if (e.target === tendina || e.target.closest('[data-chiudi]')) return chiudiModalita();
  if (e.target.closest('[data-modo="cammino"]')) chiudiModalita(apriCammino);
  // la sfida a un amico (passo 4.1) si apre come dal tasto Amico
  if (e.target.closest('[data-modo="amico"]')) chiudiModalita(apriAmico);
});

/* Il cammino: una riga ogni H.cammino.passo coppe, e una per ogni premio che sta in mezzo, dalla più alta in cima a
   zero in fondo, fino a H.cammino.oltre coppe dopo l'ultima arena. La striscia è piena fin dove sei arrivato; dove
   comincia un'arena c'è il suo riquadro; sulla riga delle tue coppe c'è il segno con quante ne hai. Accanto alle
   righe coi premi c'è il premio: lontano, pronto con «Prendi» (le coppe più alte mai fatte ci arrivano), o preso.
   Si apre già scorso fin dove sei. */
function apriCammino() {
  const C = H.cammino, cima = H.arene[H.arene.length - 1].da + C.oltre, valori = new Set();
  for (let v = 0; v <= cima; v += C.passo) valori.add(v);
  for (const p of C.premi) if (p.coppe <= cima) valori.add(p.coppe);
  const fila = [...valori].sort((a, b) => b - a), qui = fila.find((v) => v <= S.coppe);
  let righe = '';
  for (const v of fila) {
    const a = H.arene.findIndex((x) => x.da === v), A = H.arene[a], p = C.premi.find((x) => x.coppe === v);
    const riquadro = A ? `<div class="cm-arena${a > S.arenaMax ? ' chiusa' : ''}"><img src="${IL(A.banner)}" alt=""><div><small>${T.arenaCorta(a + 1)}</small><b>${A.nome}</b></div></div>` : '';
    righe += `<div class="cm-riga${A ? ' con-arena' : ''}${v <= S.coppe ? ' piena' : ''}"><span class="cm-coppe">${T.num(v)}</span><span class="cm-strada">${v === qui ? `<b class="cm-tu"><img src="${IC('trofeo')}" alt="">${T.num(S.coppe)}</b>` : '<i></i>'}</span><div class="cm-destra">${p ? premioCammino(p) : ''}${riquadro}</div></div>`;
  }
  schermo.innerHTML = `<div class="cammino"><h2 class="titolo-gioco">${T.cammino}</h2><div class="cm-strada-tutta">${righe}</div>
    <div class="cm-giu"><button class="tasto" data-chiudi>${T.ok}</button></div></div>`;
  schermo.classList.remove('nas');
  schermo.onclick = (e) => {
    if (e.target.closest('[data-chiudi]')) return chiudiSchermo();
    const p = e.target.closest('[data-premio]'); if (p) prendi(Number(p.dataset.premio));
  };
  const tu = schermo.querySelector('.cm-tu'), lista = schermo.querySelector('.cm-strada-tutta');
  if (tu) lista.scrollTop += tu.getBoundingClientRect().top - lista.getBoundingClientRect().top - lista.clientHeight / 2;
}
// un premio del cammino: la figura (la carta, la busta, le monete o i diamanti), cosa dà e a che punto è
function premioCammino(p) {
  const st = N.statoPremio(S, p);
  const fig = p.carta ? figuraDi(p.carta) : p.busta ? IL(H.buste[p.busta].figura) : IL(p.monete ? 'icona-monete' : 'icona-diamanti');
  const cosa = T.cosaPremio({ ...p, nomeCarta: p.carta && carta(p.carta).nome });
  if (st === 'pronto') return `<button class="cm-premio pronto" data-premio="${p.coppe}"><img src="${fig}" alt=""><span>${cosa}</span><b class="tasto">${T.prendi}</b></button>`;
  return `<div class="cm-premio ${st}"><img src="${fig}" alt=""><span>${cosa}</span>${st === 'preso' ? `<small>${T.preso}</small>` : ''}</div>`;
}
/* Prende un premio del cammino e lo apre come una busta (quella del premio, o la blu se non ce n'è): monete,
   diamanti e la carta nuova; chiuso il premio si torna al cammino, già aggiornato. */
async function prendi(coppe) {
  const r = await alServer({ azione: 'premio', coppe });
  if (r === null) return nonRiuscito();
  const d = r ? r.premio : N.prendiPremio(S, coppe); if (!d) return;
  if (r === undefined) salva();
  const monete = d.monete + (d.busta ? d.busta.monete : 0), diamanti = d.diamanti + (d.busta ? d.busta.diamanti : 0);
  const premi = [];
  if (d.carta) premi.push({ src: figuraDi(d.carta), quanti: 1, nota: carta(d.carta).nome });
  premi.push({ figura: 'icona-monete', quanti: monete, nota: T.premioMonete(monete) });
  premi.push({ figura: 'icona-diamanti', quanti: diamanti, nota: T.premioDiamanti(diamanti) });
  if (d.busta) premi.push(...premiDi({ ...d.busta, monete: 0, diamanti: 0 }).filter((x) => x.src));
  apriPremio({
    titolo: T.premioCammino, sotto: d.carta ? T.cartaAperta(carta(d.carta).nome) : T.nCoppe(coppe),
    busta: d.busta ? H.buste[d.busta.tipo].apertura : 'giorno', premi,
    fatto: () => { disegnaTutto(); apriCammino(); },
  });
}

// ---------- Ricerca dell'avversario: la sala sul server, e se nessuno arriva il bot ----------
/* Alex, 15/12: la ricerca mette insieme chi cerca partita nello stesso momento (la sala sul server, server/src/sala.js)
   e, se non c'è nessuno, si gioca col bot di oggi, gentile alle prime partite e poi quello dell'arena. Il bot non si
   dichiara: nome inventato, livello e coppe vicini ai propri. Le prime partite di chi comincia (bot gentile, tutorial)
   sono sempre col bot. Senza rete, o se la sala non risponde, il bot arriva come prima, dopo H.ricerca.attesa. */
const schermo = $('#schermoN');
let attesa = null, sala = null;
function chiudiSchermo() { schermo.classList.add('nas'); schermo.innerHTML = ''; schermo.onclick = null; }
// l'indirizzo del server delle partite: nelle prove la pagina lo può cambiare (window.__nuovaServer)
const SERVER = () => window.__nuovaServer || DIRETTA.indirizzo;
function chiudiSala() {
  if (!sala) return;
  const s = sala; sala = null;
  try { s.close(); } catch { /* già chiusa */ }
}
function ricerca() {
  const seed = 1 + Math.floor(Math.random() * 0x7ffffffe), livelloBot = N.botDi(S), liv = N.livelloGiocatore(S.esperienza);
  const m = N.mazzo(S).slice(), i = S.arenaMax, A = H.arene[i], dopo = H.arene[i + 1];
  // il consiglio di Tito: su una carta del mazzo, o uno di quelli che valgono sempre
  const scelte = [...m.filter((k) => T.consigli[k]), 'sempre'], consiglio = T.consigli[scelte[seed % scelte.length]];
  const dura = H.ricerca.attesa[0] + (seed % (H.ricerca.attesa[1] - H.ricerca.attesa[0] + 1));
  schermo.innerHTML = `<div class="ricerca" style="background-image:linear-gradient(rgba(18,11,38,.72),rgba(18,11,38,.96)),url(${IL(A.figura)})">
    <span class="etichetta-arena">${T.arenaN(i + 1, A.da, dopo && dopo.da)}</span>
    <h1 class="titolo-gioco cerca">${T.cerco}</h1>
    <div class="anelli"><i></i><i></i><div class="tempo"><b class="orologio">${T.durata(0)}</b><small>${T.inCoda}</small></div></div>
    <div class="vs-riga"><div class="lato mio pannello"><b>${S.nome}</b><small>${T.tuLivello(liv, S.coppe)}</small></div><span class="vs titolo-gioco">${T.vs}</span>
      <div class="lato suo pannello attesa"><b>${T.sconosciuto}</b><small>${T.cercando}</small></div></div>
    <div class="consiglio pannello"><img src="img/indica.webp" alt="Tito"><p><b>${T.consiglio}</b>${consiglio}</p></div>
    <button class="tasto annulla" data-annulla>${T.annulla}</button></div>`;
  schermo.classList.remove('nas');
  const inizio = Date.now();
  const orologio = setInterval(() => { const el = $('.orologio', schermo); if (el) el.textContent = T.durata(Math.floor((Date.now() - inizio) / 1000)); }, 250);
  let finito = false;
  schermo.onclick = (e) => { if (e.target.closest('[data-annulla]')) { finito = true; clearTimeout(attesa); clearInterval(orologio); attesa = null; chiudiSala(); chiudiSchermo(); } };

  // trovato: con una persona, e allora diretta porta il codice della stanza, o col bot. Poi la schermata col nome e la partita
  const trovato = async (avv, diretta) => {
    if (finito) return;
    finito = true;
    clearTimeout(attesa); clearInterval(orologio); chiudiSala();
    const r = $('.ricerca', schermo);
    r.classList.add('trovato');
    $('.cerca', r).textContent = T.trovato;
    $('.suo', r).classList.remove('attesa');
    $('.suo b', r).textContent = avv.nome;
    $('.suo small', r).textContent = T.tuLivello(avv.livello, avv.coppe);
    $('[data-annulla]', r).remove();
    /* La partita ufficiale (classifica generale): il server delle coppe la apre e, col bot, dà lui seme e livello del
       bot. Senza accesso o senza rete si gioca lo stesso, ma la partita non conta per la classifica. */
    const uff = await apriUfficiale(m, diretta ? 'diretta' : 'bot');
    const semeUsato = uff && uff.seme ? uff.seme : seed, botUsato = uff && uff.livello ? uff.livello : livelloBot;
    /* i livelli delle carte in partita (PR 2b): quelli che il server ha salvato aprendo la partita ufficiale, con cui
       poi la rigioca; senza server, quelli della collezione del telefono */
    const livelli = uff && uff.livelli && typeof uff.livelli === 'object' ? uff.livelli : N.livelliDi(S, m);
    // la richiesta per la partita: mazzo, livello del bot, seed e i nomi da mostrare (src/ponte-tre-torri.js)
    S.ultimoSeed = semeUsato; salva();
    P.scrivi(P.CHIAVE_RICHIESTA, { versione: P.VERSIONE, seed: semeUsato, mazzo: m, livelloBot: botUsato, avversario: { nome: avv.nome },
      giocatore: { nome: S.nome, livello: liv, coppe: S.coppe }, ritorno: new URL(H.partita.ritorno, document.baseURI).pathname,
      ...(diretta ? { diretta: uff ? { ...diretta, partita: uff.id } : diretta } : N.conTutorial(S, botUsato) ? { tutorial: true } : {}),
      ...(uff && !diretta ? { ufficiale: uff.id } : {}), livelli });
    P.evento('partita_inizio', { tipo: diretta ? 'diretta' : 'bot', livello: botUsato, tutorial: !diretta && N.conTutorial(S, botUsato) ? 1 : 0 });
    attesa = setTimeout(() => { attesa = null; if (!window.__nuovaResta) location.assign(H.partita.indirizzo); }, H.ricerca.vs);
  };
  // il bot, mai prima di H.ricerca.attesa dall'inizio: livello e coppe vicini ai propri, come una persona
  const conBot = () => {
    if (finito) return;
    chiudiSala();
    const scarto = H.ricerca.scarto, coppe = Math.max(0, S.coppe + (seed % (2 * scarto + 1)) - scarto);
    const avv = { nome: P.nomeBot(seed), livello: liv, coppe };
    clearTimeout(attesa);
    attesa = setTimeout(() => trovato(avv, null), Math.max(0, dura - (Date.now() - inizio)));
  };
  // se la sala non risponde in tempo si va col bot lo stesso
  attesa = setTimeout(conBot, H.ricerca.massimo);
  if (livelloBot === 'primo') return conBot();
  try {
    const ws = new WebSocket(`${SERVER()}/cerca`);
    sala = ws;
    ws.onopen = () => ws.send(JSON.stringify({ t: 'cerca', v: DIRETTA.versione, nome: S.nome, mazzo: m, coppe: S.coppe, livello: liv, forza: N.forza(S, m) }));
    ws.onmessage = (e) => {
      let x = null;
      try { x = JSON.parse(e.data); } catch { x = null; }
      if (x && x.t === 'trovato' && P.CODICE_STANZA.test(x.stanza) && x.avversario) {
        const a = x.avversario, num = (n) => (Number.isInteger(n) && n >= 0 ? n : 0);
        trovato({ nome: String(a.nome || T.sconosciuto).replace(/[&<>"']/g, ''), livello: num(a.livello) || 1, coppe: num(a.coppe) },
          { stanza: x.stanza, ...(window.__nuovaServer ? { server: window.__nuovaServer } : {}) });
      } else conBot();
    };
    ws.onerror = conBot;
    ws.onclose = () => { if (sala === ws) conBot(); };
  } catch { conBot(); }
}

// ---------- Sfida un amico (passo 4.1) ----------
/* Alex, 16/12: «passa al prossimo passo». Chi sfida crea una stanza col suo codice e manda il link (WhatsApp, col
   foglio di condivisione del telefono; dove non c'è, il link si copia); poi entra nella partita e aspetta l'amico,
   che apre il link, vede chi lo sfida e gioca. Nessun bot: se l'amico non arriva, la partita lo dice. È
   un'amichevole: coppe, monete, buste e statistiche non cambiano, e tutte le carte dei due sono allo stesso livello
   (LIVELLI_CARTE.amichevole, lo decide la stanza). Alla fine «Rivincita» porta tutti e due nella stanza dopo
   (P.rivincita), senza bisogno di un altro link. */
const nuovoCodice = () => { let c = 'a'; while (c.length < DIRETTA.cifre) c += Math.floor(Math.random() * 36).toString(36); return c; };
// la partita con l'amico, nella stanza «codice»: la richiesta come per la ricerca, ma con diretta.amico
function vaiInSfida(codice, nome, ospite = false) {
  // chi entra nella sfida di un amico non la rivede arrivare (guardaSfide)
  if (ospite) segnaSfidaVista(codice);
  const seed = 1 + Math.floor(Math.random() * 0x7ffffffe), liv = N.livelloGiocatore(S.esperienza);
  S.ultimoSeed = seed; salva();
  P.scrivi(P.CHIAVE_RICHIESTA, { versione: P.VERSIONE, seed, mazzo: N.mazzo(S).slice(), livelloBot: N.botDi(S), avversario: { nome },
    giocatore: { nome: S.nome, livello: liv, coppe: S.coppe }, ritorno: new URL(H.partita.ritorno, document.baseURI).pathname,
    diretta: { stanza: codice, amico: true, ...(ospite ? { ospite: true } : {}), ...(window.__nuovaServer ? { server: window.__nuovaServer } : {}) } });
  P.evento('partita_inizio', { tipo: 'amico', ospite: ospite ? 1 : 0 });
  if (!window.__nuovaResta) location.assign(H.partita.indirizzo);
}
/* Gli amici nel gioco (Alex, 17/12: «un tasto amici, invitarlo proprio dal gioco», supabase/012). Con l'accesso e la
   beta la finestra di «Sfida un amico» è l'elenco degli amici: «Sfida» crea la stanza come per il link, la scrive nel
   database (che la fa arrivare all'amico, nel gioco e con la notifica) ed entra ad aspettarlo. Sotto si cercano
   giocatori della beta per nome e si mandano le richieste; quelle ricevute si accettano qui. Chi non è nella beta
   riceve ancora il link (apriAmicoLink). I nomi arrivano da altri giocatori: solo come testo pulito. */
const AM = H.amici;
const conAmici = () => ammessoSi && !!(window.__account && window.__account.elencoAmici);
/* il numerino rosso sul tasto Amico: quante richieste di amicizia aspettano una risposta (Alex, 19/12). Si aggiorna
   quando si apre l'elenco e, con la home in vista, ogni AM.segno millesimi insieme al giro delle sfide */
let ultimoSegno = 0;
function segnaRichieste(elenco) {
  const b = $('#p-gioca [data-fa="amico"]');
  if (!b || !Array.isArray(elenco)) return;
  const n = elenco.filter((x) => x && x.stato === 'ricevuta').length, disco = b.querySelector('.disco');
  const vecchio = disco.querySelector('.segno'); if (vecchio) vecchio.remove();
  if (n) disco.insertAdjacentHTML('beforeend', `<b class="segno">${n}</b>`);
  b.setAttribute('aria-label', n ? `${T.sfidaAmico}, ${T.amiciNuove(n)}` : T.sfidaAmico);
}
async function controllaRichieste() {
  if (!conAmici() || Date.now() - ultimoSegno < AM.segno) return;
  ultimoSegno = Date.now();
  segnaRichieste(await window.__account.elencoAmici());
}
async function apriAmico() {
  if (!conAmici()) return apriAmicoLink();
  apriFinestra(`<h2>${T.amicoTitolo}</h2><p>${T.classificaCarico}</p>${chiudi}`);
  disegnaAmici(await window.__account.elencoAmici());
}
/* una riga dell'elenco (Alex, 19/12: più chiara): la figurina del primo giocatore del suo mazzo, il nome, coppe e
   livello; per gli amici anche se è in gioco ora o quando è passato; poi i tasti secondo com'è il rapporto */
function rigaAmico(x, trovato = false) {
  const id = testoPulito(x.id), nome = testoPulito(x.nome) || T.unAmico, dati = `data-id="${id}" data-nome="${nome}"`;
  const tasti = x.stato === 'amici' ? (trovato ? `<small>${T.amiciGia}</small>` : `<button class="tasto primo" data-fa="sfida" ${dati}>${T.amiciSfida}</button>`)
    : x.stato === 'ricevuta' ? `<span class="tasti-amico"><button class="tasto primo" data-fa="si" ${dati}>${T.amiciSi}</button><button class="tasto" data-fa="no" ${dati}>${T.amiciNo}</button></span>`
      : x.stato === 'mandata' ? `<small>${T.amiciMandata}</small>` : `<button class="tasto" data-fa="aggiungi" ${dati}>${T.amiciAggiungiTasto}</button>`;
  const primo = Array.isArray(x.mazzo) ? x.mazzo.find((k) => typeof k === 'string' && CARTE.includes(k) && !carta(k).azione) : null;
  const faccia = `<span class="faccia-amico${primo ? '' : ' vuota'}">${primo ? `<img src="${figuraDi(primo)}" alt="">` : ''}</span>`;
  const conti = Number.isFinite(x.coppe) ? `<span class="conti"><img src="${IC('trofeo')}" alt="">${T.num(x.coppe)} · ${T.amiciLiv(N.livelloGiocatore(Number(x.esperienza) || 0))}</span>` : '';
  const quando = x.visto ? Date.now() - Date.parse(x.visto) : NaN;
  const ora = x.stato === 'amici' && quando < AM.presente;
  const sotto = trovato ? '' : x.stato === 'ricevuta' ? `<small>${T.amiciRicevuta}</small>`
    : x.stato === 'amici' ? `<small class="${ora ? 'ora' : ''}">${ora ? T.amiciOra : Number.isFinite(quando) ? T.amiciVisto(quando) : T.amiciMai}</small>` : '';
  return `<li class="${x.stato || 'nuovo'}${ora ? ' presente' : ''}">${faccia}<span class="chi"><b>${nome}</b>${conti}${sotto}</span>${tasti}</li>`;
}
/* l'elenco a gruppi: prima chi vuole essere mio amico, poi gli amici (chi è in gioco ora in cima, poi chi è passato
   da meno tempo), in fondo le richieste che ho mandato */
function elencoAmici(elenco) {
  const tempo = (x) => (x.visto ? Date.parse(x.visto) || 0 : 0);
  const gruppi = [
    [T.amiciGruppoRichieste, elenco.filter((x) => x.stato === 'ricevuta')],
    [T.amiciGruppoAmici(elenco.filter((x) => x.stato === 'amici').length), elenco.filter((x) => x.stato === 'amici').sort((a, b) => tempo(b) - tempo(a))],
    [T.amiciGruppoMandate, elenco.filter((x) => x.stato === 'mandata')],
  ].filter(([, l]) => l.length);
  return `<ul class="amici" id="mieiAmici">${gruppi.map(([titolo, l]) => `<li class="gruppo">${titolo}</li>${l.map((x) => rigaAmico(x)).join('')}`).join('')}</ul>`;
}
function disegnaAmici(elenco, nota = '') {
  const a = window.__account;
  segnaRichieste(elenco);
  apriFinestra(`<img class="testata" src="${IL('modo-amico')}" alt=""><h2>${T.amicoTitolo}</h2><p>${T.amiciTesto}</p>
    ${nota ? `<p class="nota">${nota}</p>` : ''}
    ${elenco === null ? `<p>${T.classificaRete}</p>` : elenco.length ? elencoAmici(elenco) : `<p>${T.amiciNessuno}</p>`}
    <h3>${T.amiciAggiungi}</h3><label class="campo-testo"><span>${T.amiciCerca}</span><input id="cercaAmico" maxlength="40" autocomplete="off" enterkeyhint="search"></label>
    <ul class="amici" id="trovati"></ul><p class="nota">${T.amiciOppure}</p>
    <div class="tasti"><button class="tasto" data-fa="link">${T.mandaLink}</button>${chiudi}</div>`, async (fa, b) => {
    if (fa === 'link') return apriAmicoLink();
    const id = b.dataset.id, nome = b.dataset.nome || T.unAmico;
    b.disabled = true;
    if (fa === 'sfida') return sfidaGiocatore(id, nome, 'amico');
    let detto = '';
    if (fa === 'si' || fa === 'no') { if ((await a.rispondiAmico(id, fa === 'si')) === null) return nonRiuscito(); if (fa === 'si') detto = T.amiciFatto; }
    if (fa === 'aggiungi') {
      const r = await a.chiediAmico(id);
      if (r === null) return nonRiuscito();
      detto = r === 'amici' ? T.amiciFatto : r === 'troppi' ? T.amiciTroppi : T.amiciChiesta;
    }
    disegnaAmici(await a.elencoAmici(), detto);
  });
  // sopra l'elenco degli amici le sfide che arrivano si mostrano lo stesso (guardaSfide)
  fin.dataset.amici = '1';
  // la ricerca parte da sola mentre si scrive, poco dopo l'ultima lettera; vale solo l'ultima risposta
  const campo = document.getElementById('cercaAmico'), trovati = document.getElementById('trovati');
  let attesa = 0, giro = 0;
  if (campo) campo.addEventListener('input', () => {
    clearTimeout(attesa);
    const t = campo.value.trim(), mio = ++giro;
    if (t.length < AM.minimo) { trovati.innerHTML = ''; return; }
    attesa = setTimeout(async () => {
      const l = await a.cercaAmici(t);
      if (mio !== giro || !document.body.contains(trovati)) return;
      trovati.innerHTML = Array.isArray(l) && l.length ? l.map((x) => rigaAmico(x, true)).join('') : `<li><small>${l === null ? T.classificaRete : T.amiciNessunTrovato}</small></li>`;
    }, AM.attesa);
  });
}

/* La sfida a un amico o a un compagno di squadra: crea la stanza, la scrive nel database (che la fa arrivare
   all'altro, nel gioco e con la notifica) ed entra ad aspettarlo. Se l'altro mi ha appena sfidato (ci si sfida a
   vicenda nello stesso momento) si entra nella sua stanza invece di aprirne un'altra, se no ognuno aspetterebbe
   l'altro nella sua. come: 'amico' o 'squadra', per le misure. */
async function sfidaGiocatore(id, nome, come) {
  const a = window.__account;
  const sue = await a.sfidePerMe(), sua = Array.isArray(sue) ? sue.find((x) => x && x.da === id && P.CODICE_STANZA.test(x.codice || '')) : null;
  if (sua) {
    const suo = await a.rispondiSfida(sua.id, true);
    if (suo && P.CODICE_STANZA.test(suo)) { P.evento('sfida_aperta', { come }); return vaiInSfida(suo, nome, true); }
  }
  const codice = nuovoCodice();
  if (!(await a.sfidaAmico(id, codice, AM.funzione, AM.avvisoAttesa))) return nonRiuscito();
  P.evento('sfida_mandata', { come });
  return vaiInSfida(codice, nome);
}

/* Le sfide degli amici che arrivano: ogni AM.ogni millesimi, con la pagina in vista e nessuna finestra aperta (o
   aperto l'elenco degli amici), la home chiede se ce n'è una e la mostra come quella del link. Una sfida già vista (o entrata dal link della notifica,
   stesso codice) non si mostra più: i codici restano nel telefono. */
const CHIAVE_SFIDE_VISTE = 'tretorri.sfideViste';
const sfideViste = () => { try { const v = JSON.parse(localStorage.getItem(CHIAVE_SFIDE_VISTE)); return Array.isArray(v) ? v : []; } catch { return []; } };
function segnaSfidaVista(codice) { try { localStorage.setItem(CHIAVE_SFIDE_VISTE, JSON.stringify([...sfideViste().filter((c) => c !== codice), codice].slice(-20))); } catch { /* senza memoria si rivede */ } }
let guardaInCorso = false;
// una sfida si mostra con la home libera o sopra l'elenco degli amici, dove di solito si è quando si sfida (Alex, 18/12)
const finestraLibera = () => fin.classList.contains('nas') || fin.dataset.amici === '1';
async function guardaSfide() {
  if (guardaInCorso || document.hidden || !conAmici() || !finestraLibera()) return;
  controllaRichieste();
  guardaInCorso = true;
  try {
    const l = await window.__account.sfidePerMe(), viste = sfideViste();
    const s = Array.isArray(l) ? l.find((x) => x && P.CODICE_STANZA.test(x.codice || '') && !viste.includes(x.codice)) : null;
    if (!s || !finestraLibera()) return;
    segnaSfidaVista(s.codice);
    const nome = testoPulito(s.nome) || T.unAmico;
    apriFinestra(`<h2></h2><p>${T.sfidaTesto}</p><div class="tasti"><button class="tasto primo" data-fa="accetta">${T.accetta}</button>
      <button class="tasto" data-fa="rifiuta">${T.noGrazie}</button></div>`, async (fa, b) => {
      b.disabled = true;
      if (fa === 'rifiuta') { window.__account.rispondiSfida(s.id, false); return chiudiFinestra(); }
      const codice = await window.__account.rispondiSfida(s.id, true);
      if (!codice || !P.CODICE_STANZA.test(codice)) return nonRiuscito();
      P.evento('sfida_aperta', { come: 'amico' });
      vaiInSfida(codice, nome, true);
    });
    $('#finestraN h2').textContent = T.tiSfida(nome);
  } finally { guardaInCorso = false; }
}
setInterval(guardaSfide, AM.ogni);
document.addEventListener('visibilitychange', () => { if (!document.hidden) guardaSfide(); });

function apriAmicoLink() {
  apriFinestra(`<img class="testata" src="${IL('modo-amico')}" alt=""><h2>${T.amicoTitolo}</h2><p>${T.amicoTesto}</p><div class="tasti"><button class="tasto primo" data-fa="manda">${T.mandaLink}</button>${chiudi}</div>`, async (fa) => {
    if (fa !== 'manda') return;
    const codice = nuovoCodice(), link = new URL(`${H.partita.ritorno}?${P.SFIDA}=${codice}&${P.DA}=${encodeURIComponent(S.nome)}`, document.baseURI).href;
    if (navigator.share) {
      // mandato, o il telefono non sa dire se è andato: si entra e si aspetta. Annullato: si resta qui
      try { await navigator.share({ title: T.amicoTitolo, text: T.invito(S.nome), url: link }); } catch (e) { if (e && e.name === 'AbortError') return; }
      P.evento('sfida_mandata', { come: 'condividi' });
      return vaiInSfida(codice, T.unAmico);
    }
    try { await navigator.clipboard.writeText(link); } catch { /* si vede il link qui sotto, da copiare a mano */ }
    P.evento('sfida_mandata', { come: 'copia' });
    apriFinestra(`<h2>${T.amicoTitolo}</h2><p>${T.copiato}</p><p class="link-sfida">${link.replace(/&/g, '&amp;').replace(/[<>"']/g, '')}</p>
      <div class="tasti"><button class="tasto primo" data-fa="entra">${T.entraSfida}</button>${chiudi}</div>`, (f) => { if (f === 'entra') vaiInSfida(codice, T.unAmico); });
  });
}
// il link aperto da chi è sfidato: chi sfida e il codice della stanza, poi via dall'indirizzo (ricaricando non torna)
function sfidaDalLink() {
  const p = new URLSearchParams(location.search), codice = p.get(P.SFIDA);
  if (!codice) return;
  // il nome di chi sfida viene dall'indirizzo, cioè da chiunque: solo testo, senza segni di controllo, al massimo DIRETTA.nome lettere
  p.delete(P.SFIDA); const nome = [...(p.get(P.DA) || '').replace(/[\u0000-\u001f\u007f<>&"'`]/g, '').trim()].slice(0, DIRETTA.nome).join('').trim() || T.unAmico; p.delete(P.DA);
  try { history.replaceState(null, '', location.pathname + (p.toString() ? `?${p}` : '')); } catch { /* resta nell'indirizzo */ }
  if (!P.CODICE_STANZA.test(codice)) return;
  apriFinestra(`<h2></h2><p>${T.sfidaTesto}</p><div class="tasti"><button class="tasto primo" data-fa="accetta">${T.accetta}</button>
    <button class="tasto" data-chiudi>${T.noGrazie}</button></div>`, (fa) => { if (fa === 'accetta') { P.evento('sfida_aperta'); vaiInSfida(codice, nome, true); } });
  // il titolo come testo puro, mai come HTML
  $('#finestraN h2').textContent = T.tiSfida(nome);
}

// ---------- Classifica generale: le partite che contano (Alex 17/12) ----------
/* Le coppe ufficiali le scrive il server delle coppe (supabase/funzioni/tretorri-partita). La home le conta da sé
   come prima, con la stessa regola (N.contaCoppe), e poi si mette in pari col server: dopo ogni partita ufficiale e
   quando si entra. Le partite senza rete si giocano ma non contano. Una partita col bot finita senza rete resta in coda
   nel telefono e si manda appena si può, prima di aprirne un'altra (se no il server la conterebbe persa). */
const CHIAVE_DA_CHIUDERE = 'tretorri.daChiudere';
const puoUfficiale = () => ammessoSi && !!(window.__account && window.__account.partita);
async function apriUfficiale(mazzo, tipo) {
  if (!puoUfficiale()) return null;
  await chiudiInSospeso();
  const r = await window.__account.partita({ azione: 'inizia', tipo, mazzo }, CG.funzione);
  return r && P.NUMERO_PARTITA.test(r.id || '') && (tipo === 'diretta' || (Number.isInteger(r.seme) && r.seme > 0 && P.LIVELLI_BOT.includes(r.livello))) ? r : null;
}
function daChiudere() { try { const c = JSON.parse(localStorage.getItem(CHIAVE_DA_CHIUDERE)); return Array.isArray(c) ? c : []; } catch { return []; } }
function scriviCoda(c) { try { localStorage.setItem(CHIAVE_DA_CHIUDERE, JSON.stringify(c.slice(-5))); } catch { /* senza memoria si manda solo adesso */ } }
// le giocate di chi gioca (lato 0), dal replay lasciato dalla partita: solo quelle servono al server
function mandaUfficiale(id, seed) {
  const rp = P.leggiReplay();
  if (!rp || rp.seme !== seed) return;
  const giocate = rp.giocate.filter((g) => g.giocatore === 0).map((g) => ({ passo: g.passo, idCard: g.idCard, x: g.x, y: g.y }));
  scriviCoda([...daChiudere().filter((c) => c.id !== id), { id, giocate, resa: Number.isInteger(rp.resa) ? rp.resa : null }]);
  chiudiInSospeso();
}
let chiudendo = null;
function chiudiInSospeso() {
  if (!puoUfficiale()) return Promise.resolve();
  if (chiudendo) return chiudendo;
  chiudendo = (async () => {
    for (const c of daChiudere()) {
      const r = await window.__account.partita({ azione: 'chiudi', id: c.id, giocate: c.giocate, resa: c.resa }, CG.funzione);
      // senza rete resta in coda; chiusa, già chiusa o rifiutata si toglie
      if (!r) break;
      scriviCoda(daChiudere().filter((q) => q.id !== c.id));
      if (r.progresso) adotta(r.progresso);
    }
  })().finally(() => { chiudendo = null; });
  return chiudendo;
}
async function sincronizzaCoppe() {
  if (!puoUfficiale()) return;
  await chiudiInSospeso();
  const r = await window.__account.partita({ azione: 'stato' }, CG.funzione);
  if (r && r.progresso) adotta(r.progresso);
  // con il progresso in pari, anche il negozio: probabilità per questo giocatore, casse di oggi, acquisti in sospeso
  caricaNegozio();
}
/* Il progresso del server al posto di quello del telefono (Alex, 17/12): coppe, monete, diamanti, buste, collezione,
   mazzi e premi li decide il server. Restano del telefono solo nome, account e le cose della pagina. Il progresso
   passa da N.leggi come un salvataggio, così quello che arriva è sempre in ordine. */
const DEL_SERVER = ['v', 'monete', 'diamanti', 'coppe', 'record', 'arenaMax', 'buste', 'giro', 'partite', 'esperienza', 'premi', 'chiuse', 'chiuseNote', 'collezione', 'mazzi', 'attivo', 'missioni', 'mercato'];
function adotta(pr) {
  if (!pr || typeof pr !== 'object') return;
  const L = N.leggi(JSON.stringify({ ...S, ...Object.fromEntries(DEL_SERVER.filter((k) => k in pr).map((k) => [k, pr[k]])) }));
  for (const k of DEL_SERVER) S[k] = L[k];
  scriviTelefono(); disegnaTutto();
}
/* Un'azione sul progresso fatta dal server (buste, premi, livelli, mazzi). Torna la risposta (già adottata), null se
   il server dice di no o non risponde, o undefined se non c'è il server (senza accesso: si gioca sul telefono). */
async function alServer(corpo) {
  if (!puoUfficiale()) return undefined;
  const r = await window.__account.partita(corpo, CG.funzione);
  if (r && r.progresso) { adotta(r.progresso); return r; }
  return null;
}
// il server non ha risposto o ha detto di no: si riallinea e lo si dice
// dettaglio (facoltativo): la causa vera in piccolo, per esempio l'errore dello store, che i tester ci possono mandare
function nonRiuscito(dettaglio = '') {
  sincronizzaCoppe();
  const d = String(dettaglio || '').replace(/[<>&"']/g, '').slice(0, 160);
  apriFinestra(`<h2>${T.nonRiuscito}</h2><p>${T.controllaRete}</p>${d ? `<p class="nota">${d}</p>` : ''}${chiudi}`);
}

// ---------- Fine partita: l'esito lasciato dalla partita, letto una volta sola ----------
function leggiEsito() {
  const x = P.leggi(P.CHIAVE_ESITO), r = P.leggi(P.CHIAVE_RICHIESTA);
  const foto = P.leggi(P.CHIAVE_FOTO);
  P.togli(P.CHIAVE_FOTO);
  if (!x) return null;
  P.togli(P.CHIAVE_ESITO); P.togli(P.CHIAVE_RICHIESTA);
  // un esito rovinato, o di una partita che non è l'ultima chiesta da qui (seed diverso), non vale
  if (P.erroriEsito(x).length || !S.ultimoSeed || x.seed !== S.ultimoSeed) return null;
  S.ultimoSeed = 0;
  return { x, r, foto: P.fotoValida(foto) ? foto : null };
}
// Rivedere l'ultima partita: la pagina della partita la rigioca da sola, con pausa, velocità ed esci, e torna qui.
function rivedi() { location.assign(`${H.partita.indirizzo}?${P.RIVEDI}`); }
/* La fine partita come nel genere (Alex, 13/12): dietro, sfocata, la foto dell'arena lasciata dalla partita; in
   alto l'esito, poi l'avversario e tu, ognuno con le sue tre corone, e sotto i premi in riquadri. */
function finePartita({ x, r, foto }) {
  // l'amichevole con un amico non cambia niente: né coppe né premi né statistiche
  const amico = !!(r && r.diretta && r.diretta.amico);
  const dato = amico ? { coppe: 0, monete: 0, xp: 0, busta: null, posto: -1, pieni: false, arena: null, torri: null } : N.registra(S, x.esito, x.motivo === 'resa' && x.esito === 'sconfitta' ? null : { ora: ora(), corone: x.corone[0] });
  // la classifica generale: la partita col bot va al server con le giocate; quella in diretta la manda la stanza
  if (r && r.ufficiale) mandaUfficiale(r.ufficiale, x.seed);
  else if (r && r.diretta && r.diretta.partita) setTimeout(sincronizzaCoppe, 2500);
  P.evento('partita_fine', { esito: { vittoria: 'vinta', sconfitta: 'persa', pareggio: 'pari' }[x.esito], durata: x.durata, motivo: x.motivo,
    tipo: amico ? 'amico' : r && r.diretta ? 'diretta' : 'bot', livello: r && r.livelloBot ? r.livelloBot : '?' });
  salva();
  // la partita appena finita si può rivedere, se la partita l'ha lasciata nella memoria del telefono
  const salvata = P.leggiReplay(), siRivede = !!salvata && (salvata.seme === x.seed || salvata.seed === x.seed);
  const contro = typeof x.avversario === 'string' && x.avversario ? x.avversario.replace(/[&<>"']/g, '') : r && r.avversario ? r.avversario.nome : T.sue;
  const dopo = amico ? P.rivincita(r.diretta.stanza) : null;
  const piu = Object.entries(x.cardUsate).filter(([k, n]) => carta(k) && n > 0).sort((a, b) => b[1] - a[1])[0];
  const corone = (n) => `<span class="tre" aria-label="${T.corone}: ${n}">${[0, 1, 2].map((i) => `<img class="${i < n ? 'si' : 'no'}" src="${IC('corona')}" alt="">`).join('')}</span>`;
  const premio = (img, valore, nome) => `<div class="premio pannello"><img src="${img}" alt=""><b>${valore}</b><small>${nome}</small></div>`;
  const premi = [
    dato.monete ? premio(IL('icona-monete'), `+${T.num(dato.monete)}`, T.monete) : '',
    dato.xp ? premio(IC('premi'), `+${T.num(dato.xp)}`, T.pXp) : '',
    dato.busta ? premio(IL(H.buste[dato.busta].figura), T.buste[dato.busta], T.pPosto(dato.posto + 1)) : ''].join('');
  const righe = [dato.pieni ? `<div>${T.rPieni}</div>` : '',
    dato.arena !== null ? `<div class="qui"><img src="${IL(H.arene[dato.arena].figura)}" alt=""><span>${T.rArena(H.arene[dato.arena].nome)}</span></div>` : '',
    dato.torri ? `<div class="qui torri"><img src="${IC('corona')}" alt=""><span>${T.rTorri(dato.torri)}</span></div>` : ''].join('');
  schermo.innerHTML = `<div class="fine ${x.esito}">${foto ? '<div class="fondo-foto"></div>' : ''}
    <p class="esito titolo-gioco">${T.esiti[x.esito]}</p>
    <div class="sfida">
      <div class="lato suo pannello"><div><b>${contro}</b></div>${corone(x.corone[1])}</div>
      <p class="vs titolo-gioco">${T.vs}</p>
      <div class="lato mio pannello"><div><b>${S.nome || T.tue}</b>${amico ? '' : `<small class="coppe"><img src="${IC('trofeo')}" alt="">${T.rCoppe(dato.coppe)}</small>`}</div>${corone(x.corone[0])}</div>
    </div>
    <p class="nota">${[T.motivi[x.motivo], T.durataPartita(x.durata)].filter(Boolean).join(' · ')}</p>
    ${piu ? `<p class="nota">${T.piuUsata(carta(piu[0]).nome, piu[1])}</p>` : ''}
    ${amico ? `<p class="nota">${T.amichevole}</p>` : ''}
    ${premi ? `<div class="premi">${premi}</div>` : ''}
    ${righe ? `<div class="righe">${righe}</div>` : ''}
    <div class="tasti"><button class="gioca" data-fa="${dopo ? 'rivincita' : 'ancora'}">${dopo ? T.rivincita : T.rigioca}</button>
      <div class="${siRivede ? 'due' : ''}">${siRivede ? `<button class="tasto" data-fa="rivedi">${T.rivedi}</button>` : ''}<button class="tasto" data-fa="casa">${T.tornaHome}</button></div></div></div>`;
  // la foto si mette dallo script e non nel testo, così non passa mai dentro l'HTML
  if (foto) $('.fondo-foto', schermo).style.backgroundImage = `url("${foto}")`;
  schermo.classList.remove('nas');
  schermo.onclick = (e) => {
    const f = e.target.closest('[data-fa]'); if (!f) return;
    chiudiSchermo(); disegnaTutto();
    if (f.dataset.fa === 'ancora') ricerca();
    if (f.dataset.fa === 'rivincita') vaiInSfida(dopo, contro);
    if (f.dataset.fa === 'rivedi') rivedi();
  };
}

// ---------- Mazzo ----------
// le torri sotto il mazzo (Alex, 26/12): livello, quanta esperienza manca al prossimo e come si guadagna
function torriHtml() {
  const v = N.versoTorri(S), n = N.livelloTorri(S);
  return `<div class="torri-riga pannello"><img src="${IC('corona')}" alt=""><div><b>${T.torriLivello(n)}</b>
    ${v ? `<div class="barra-copie" role="img" aria-label="${T.torriVerso(v.fatti, v.servono, v.livello)}"><i style="width:${Math.round(v.fatti / v.servono * 100)}%"></i><small>${T.torriXp(v.fatti, v.servono)}</small></div>` : ''}
    <small>${v ? T.torriNota : T.torriMassimo}</small></div></div>`;
}
// In cima i tre mazzi, poi le 8 carte (fiato, ruolo, cognome), il fiato medio e sotto le altre carte.
/* La sostituzione guidata (passo 3.6). Il mazzo è sempre pieno: toccando una carta fuori si apre sopra di lei
   «Usa» e «Info». Con «Usa» le carte del mazzo tremano, in cima la carta scelta chiede chi deve uscire e una carta
   è segnata come consigliata (stesso ruolo o fiato simile, N.daTogliere). Toccata quella da togliere, la nuova entra
   con un piccolo salto e per qualche secondo una riga dice chi è entrato e come cambia il fiato medio.
   aperta: la carta fuori col menu aperto; scelta: quella che sta entrando; cambio: l'ultimo cambio da mostrare. */
let scelta = null, aperta = null, cambio = null, tempoCambio = 0;
function cartaHtml(k, posto = -1, segni = '') {
  const c = carta(k), r = ruoloDi(k), fig = figuraDi(k);
  // la parola più lunga del nome decide il corpo della scritta: da 10 lettere più piccolo, da 11 ancora un po'
  const lettere = Math.max(...c.nome.split(' ').map((p) => p.length)), stretto = lettere >= 11 ? ' l11' : lettere >= 10 ? ' l10' : '';
  return `<button class="carta R${r}${scelta && posto >= 0 ? ' trema' : ''}${k === scelta ? ' scelta' : ''}${segni}" data-carta="${k}"${posto >= 0 ? ` data-posto="${posto}"` : ''}>
    <span class="cornice"><span class="fig">${fig ? `<img${c.figura ? ' class="az tifosi"' : c.azione ? ' class="az"' : ''} src="${fig}" alt="" loading="lazy">` : ''}</span>
    <span class="ruolo${T.tondino[r].length > 1 ? ' lungo' : ''}" aria-label="${T.ruoli[r]}">${T.tondino[r]}</span><span class="nome${stretto}">${c.nome}</span></span>
    <span class="costo" aria-label="${T.fiato} ${fiatoDi(k)}">${fiatoDi(k)}</span>${livelloHtml(k)}</button>`;
}
// il livello della carta sotto il nome, e un segno se si può già salire (Alex, 17/12)
function livelloHtml(k) {
  const c = S.collezione && S.collezione[k];
  if (!c) return '';
  const p = N.prossimo(S, k);
  return `<span class="livello${p && p.puo ? ' sale' : ''}" aria-label="${T.livelloCarta(c.livello)}">${T.livCorto(c.livello)}</span>`;
}
// una carta fuori dal mazzo: se è quella toccata, sopra ha i due tasti
function cartaFuori(k) {
  // una carta chiusa è grigia, col lucchetto e le coppe del premio che la apre: toccandola si vede solo la scheda
  if (N.chiusa(S, k)) return `<div class="tiene chiusa">${cartaHtml(k)}<span class="lucchetto">${LUCCHETTO}<b>${T.apreA(N.coppeDi(k))}</b></span></div>`;
  // una carta da trovare (Liverani) ancora mai trovata: col lucchetto, si trova nelle casse e nelle buste
  if (N.daTrovare(S, k)) return `<div class="tiene chiusa">${cartaHtml(k)}<span class="lucchetto">${LUCCHETTO}<b>${T.daTrovareBreve}</b></span></div>`;
  return `<div class="tiene">${cartaHtml(k)}${k === aperta ? `<div class="bolla"><button class="tasto primo" data-usa="${k}">${T.usaBreve}</button><button class="tasto" data-info="${k}">${T.info}</button></div>` : ''}</div>`;
}
function disegnaMazzo() {
  const m = N.mazzo(S), guida = scelta && N.daTogliere(m, scelta);
  const segni = (i) => (guida && i === guida.posto ? ' consigliato' : '') + (cambio && i === cambio.posto ? ' entra' : '');
  const fig = scelta && figuraDi(scelta);
  $('#p-mazzo').innerHTML = `
    <div class="capo-mazzo"><h2 class="titolo-gioco">${T.ilMazzo}</h2><div class="fila" role="tablist">${S.mazzi.map((_, k) => `<button class="numero${k === S.attivo ? ' si' : ''}" data-mazzo="${k}" role="tab" aria-selected="${k === S.attivo}" aria-label="${T.mazzoN(k + 1)}">${k + 1}</button>`).join('')}</div></div>
    ${scelta ? `<div class="scegli">${fig ? `<img src="${fig}" alt="">` : ''}<span><b>${T.chiEsce(carta(scelta).nome)}</b><small>${T.consiglioUscita(carta(m[guida.posto]).nome, guida.perche)}</small></span><button class="tasto" data-annulla>${T.annulla}</button></div>` : ''}
    ${cambio ? `<div class="cambiata" role="status"><b>${T.entra(carta(cambio.entra).nome, carta(cambio.esce).nome)}</b><small>${T.fiatoDaA(T.dec(cambio.prima), T.dec(cambio.dopo))}</small></div>` : ''}
    <div class="carte mazzo pannello">${m.map((k, i) => cartaHtml(k, i, segni(i))).join('')}</div>
    <div class="sotto"><span class="goccia"><img src="${IC('fiato')}" alt=""><span>${T.fiatoMedio}</span><b>${T.dec(N.fiatoMedio(m))}</b></span><span class="nota">${T.salvato}</span></div>
    ${torriHtml()}
    <div class="riquadro pannello"><h2>${T.altre}</h2><p class="nota">${T.altreNota}</p><div class="carte">${[...N.fuori(S).filter((k) => !N.bloccata(S, k)), ...N.fuori(S).filter((k) => N.bloccata(S, k))].map(cartaFuori).join('')}</div></div>`;
  // il segno «Consigliata» sulla carta del mazzo da togliere
  if (guida) $(`#p-mazzo [data-posto="${guida.posto}"]`).insertAdjacentHTML('beforeend', `<span class="consigliata">${T.consigliata}</span>`);
}
// comincia la sostituzione: la carta k sta per entrare, si torna in cima al mazzo
function scegli(k) {
  if (N.bloccata(S, k)) return;
  scelta = k; aperta = null; cambio = null; disegnaMazzo();
  $('#p-mazzo').scrollTo({ top: 0, behavior: 'smooth' });
}
$('#p-mazzo').addEventListener('click', (e) => {
  const k = e.target.closest('[data-mazzo]'); if (k) { S.attivo = Number(k.dataset.mazzo); scelta = aperta = cambio = null; salva(); mandaMazzi(); disegnaMazzo(); return vetrinaDiNuovo(); }
  if (e.target.closest('[data-annulla]')) { scelta = null; return disegnaMazzo(); }
  const usa = e.target.closest('[data-usa]'); if (usa) return scegli(usa.dataset.usa);
  const info = e.target.closest('[data-info]'); if (info) { aperta = null; disegnaMazzo(); return schedaCarta(info.dataset.info); }
  const c = e.target.closest('[data-carta]');
  // un tocco fuori dalle carte chiude il menu aperto
  if (!c) { if (aperta) { aperta = null; disegnaMazzo(); } return; }
  const posto = c.dataset.posto;
  // scegliendo il posto: la carta toccata nel mazzo lascia il posto a quella scelta
  if (scelta && posto !== undefined) {
    const m = N.mazzo(S), prima = N.fiatoMedio(m), esce = m[Number(posto)];
    N.cambia(S, Number(posto), scelta);
    cambio = { entra: scelta, esce, posto: Number(posto), prima, dopo: N.fiatoMedio(m) }; scelta = null;
    salva(); mandaMazzi(); disegnaMazzo(); vetrinaDiNuovo();
    // la riga del cambio sparisce da sola, se nel frattempo non ne è arrivato un altro
    clearTimeout(tempoCambio);
    tempoCambio = setTimeout(() => { cambio = null; disegnaMazzo(); }, H.mazzo.avviso);
    return;
  }
  // una carta fuori apre il suo menu, o lo chiude se era aperto, e annulla una sostituzione in corso
  if (posto === undefined && N.bloccata(S, c.dataset.carta)) { aperta = scelta = null; disegnaMazzo(); return schedaCarta(c.dataset.carta); }
  if (posto === undefined) { const t = c.dataset.carta; aperta = aperta === t ? null : t; scelta = null; cambio = null; return disegnaMazzo(); }
  aperta = null;
  schedaCarta(c.dataset.carta);
});
// i mazzi vanno al server poco dopo l'ultimo cambio (se si cambiano tre carte di fila, parte una volta sola)
let tempoMazzi = null;
function mandaMazzi() {
  if (!puoUfficiale()) return;
  clearTimeout(tempoMazzi);
  tempoMazzi = setTimeout(() => { alServer({ azione: 'mazzo', mazzi: S.mazzi, attivo: S.attivo }); }, H.mazzo.manda);
}
/* La scheda di una carta (passo 3.5): ruolo, classe e rarità accanto alla carta, sotto sei numeri (fiato, vita, danno,
   velocità, gittata, bersagli), il tratto e cosa fa; «Usa nel mazzo» per le carte fuori. */
function schedaCarta(k) {
  const c = carta(k), sc = schedaDi(k, (S.collezione[k] || { livello: 1 }).livello), nelMazzo = N.mazzo(S).includes(k);
  apriFinestra(`<div class="scheda"><div class="grande">${cartaHtml(k)}</div><div class="dati">
      <h2>${c.nome}</h2><p class="nota">${sc.classe ? `${sc.ruolo} · ${sc.classe}` : sc.ruolo}</p>
      <span class="rarita ${c.rarita}">${sc.rarita}</span></div></div>
    <div class="numeri">${sc.numeri.map(([n, v]) => `<div><small>${n}</small><b>${v}</b></div>`).join('')}</div>
    ${sc.tratto ? `<div class="tratto"><small>${T.tratto}</small><b>${sc.tratto.nome}</b><p>${sc.tratto.fa}</p></div>` : ''}
    <p>${sc.fa}</p>
    ${livelloScheda(k)}
    <div class="tasti">${N.chiusa(S, k) ? `<p class="nota">${T.chiusaFino(N.coppeDi(k))}</p>` : N.daTrovare(S, k) ? `<p class="nota">${T.daTrovare}</p>` : nelMazzo ? `<p class="nota">${T.nelMazzo}</p>` : `<button class="tasto primo" data-fa="usa">${T.usa}</button>`}${chiudi}</div>`, async (fa, b) => {
    if (fa === 'usa') { chiudiFinestra(); scegli(k); }
    if (fa === 'sali') {
      b.disabled = true;
      const r = await alServer({ azione: 'sali', carta: k });
      if (r === null) return nonRiuscito();
      if (r === undefined && !N.sali(S, k, ora())) return;
      if (r === undefined) salva();
      A.suona('busta');
      disegnaTutto(); schedaCarta(k);
    }
  });
}
/* Il livello nella scheda: livello di adesso, le copie verso il prossimo (barra) e il tasto per salire, con le monete
   che costa. Al tetto si dice che è al massimo. Le carte chiuse dal cammino non salgono. */
function livelloScheda(k) {
  const c = S.collezione && S.collezione[k];
  if (!c || N.chiusa(S, k)) return '';
  const p = N.prossimo(S, k);
  if (!p) return `<div class="livello-scheda"><b>${T.livelloCarta(c.livello)}</b><small>${T.livelloMassimo}</small></div>`;
  const quota = Math.min(1, c.copie / p.carte);
  return `<div class="livello-scheda"><b>${T.livelloCarta(c.livello)}</b>
    <div class="barra-copie" aria-label="${T.copieVerso(c.copie, p.carte, p.livello)}"><i style="width:${Math.round(quota * 100)}%"></i><small>${c.copie} / ${p.carte}</small></div>
    <button class="tasto ${p.puo ? 'oro' : ''}" data-fa="sali"${p.puo ? '' : ' disabled'}><img src="${IL('icona-monete')}" alt="">${T.saliA(p.livello, p.monete)}</button>
    ${p.puo ? '' : `<p class="nota">${c.copie < p.carte ? T.servonoCopie(p.carte - c.copie) : T.servonoMonete(p.monete - S.monete)}</p>`}</div>`;
}

// ---------- Il negozio: le casse (PR 3a, Alex 17/12) ----------
/* Le casse si pagano con lo store dell'app (Apple nell'app iOS, Google Play nell'app Android): il tasto «Compra» c'è
   solo dove la pagina ha il ponte con lo store, window.__negozio, che mettono le app (PR 3b e 3c):
     prezzi(prodotti) → { prodotto: prezzo da mostrare }; compra(prodotto) → { piattaforma, ricevuta } o null se
     annullato; finisci(ricevuta) chiude la transazione con lo store; sospesi() → [{ piattaforma, ricevuta }] pagate e
     non ancora chiuse (rete caduta subito dopo il pagamento), da mandare al server a ogni ingresso.
   Il server controlla la ricevuta con lo store e solo allora apre la cassa. Nel browser niente tasto e niente
   collegamenti a pagamenti fuori dagli store. Le probabilità si vedono sempre prima di comprare. */
let negozio = null, prezzi = {}, inAcquisto = false;
const ponte = () => (window.__negozio && typeof window.__negozio.compra === 'function' ? window.__negozio : null);
// dentro un'app di Fantatitano (iOS o Android) ma senza ancora gli acquisti
const inApp = () => !!(window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform()) || /^android-app:/.test(document.referrer || '');
// le probabilità vengono dal server, che sa quali carte sono vendibili; senza server, quelle delle sole carte senza persone
const probabilitaDi = (nome) => (negozio && negozio.casse[nome] ? negozio.casse[nome].probabilita : N.probabilita(S, nome, H.negozio.carteBase));
// nell'app Android il ponte con Google Play si prepara subito; il negozio lo aspetta prima di disegnare i tasti
/* nell'app iOS il ponte con l'App Store (StoreKit), nell'app Android quello con Google Play: si preparano subito e il
   negozio li aspetta prima di disegnare i tasti. Su iPhone c'è solo l'App Store. */
const googlePronto = ponteApple().catch(() => false).then((si) => si || ponteGoogle().catch(() => false));
async function caricaNegozio() {
  await googlePronto;
  if (puoUfficiale()) {
    const r = await window.__account.partita({ azione: 'negozio' }, CG.funzione);
    if (r && r.casse) { negozio = r; diciRimborsi(r.rimborsi); }
  }
  await caricaPrezzi();
  recuperaSospesi();
}
/* Le casse che lo store ha rimborsato (Alex, 28/12): il server ha già tolto quello che avevano dato, qui lo si dice una
   volta sola. Se è aperta un'altra finestra (la fine della partita, un premio) si aspetta il prossimo ingresso. */
const CHIAVE_RIMBORSI = 'tretorri.rimborsiVisti';
function diciRimborsi(lista) {
  let visti = [];
  try { visti = JSON.parse(localStorage.getItem(CHIAVE_RIMBORSI)) || []; } catch { /* si ricomincia da capo */ }
  const nuovi = (Array.isArray(lista) ? lista : []).filter((x) => x && T.casse[x.cassa] && !visti.includes(x.id));
  if (!nuovi.length || fin.innerHTML) return;
  try { localStorage.setItem(CHIAVE_RIMBORSI, JSON.stringify(lista.map((x) => x.id))); } catch { /* senza memoria lo si ridice */ }
  apriFinestra(`<h2>${T.rimborso}</h2><p>${T.rimborsoTesto(nuovi.map((x) => T.casse[x.cassa]))}</p>${chiudi}`);
}
/* I prezzi sul tasto vengono dallo store (App Store: displayPrice; Google Play: Digital Goods API), nella valuta e col
   negozio di chi compra; quelli di HOME_NUOVA.casse solo se lo store non risponde. Si richiedono a ogni ingresso, quando
   si torna nell'app e quando lo store avvisa che è cambiato il negozio (Alex 19/12: su iPhone il tasto diceva $1.99 e
   la finestra di Apple 2,39 €). Il negozio e la valuta dello store li vede il proprietario sotto le casse. */
let infoPrezzi = null;
async function caricaPrezzi() {
  const p = ponte();
  if (p && typeof p.prezzi === 'function') {
    // quanti prezzi ha dato lo store (0: si vedono quelli scritti in HOME_NUOVA.casse), e l'errore se non risponde
    try {
      prezzi = (await p.prezzi(Object.values(H.casse).map((c) => c.prodotto))) || {};
      infoPrezzi = p.ultimo && typeof p.ultimo === 'object' ? p.ultimo : null;
      P.evento('negozio_prezzi', { dallo_store: Object.keys(prezzi).length, ...(infoPrezzi ? { paese: String(infoPrezzi.paese || '').slice(0, 8), valuta: String(infoPrezzi.valuta || '').slice(0, 8) } : {}) });
    } catch (e) {
      prezzi = {}; infoPrezzi = null;
      P.evento('prezzi_errore', { msg: `${(e && e.name) || 'errore'}: ${(e && e.message) || e}`.slice(0, 160) });
    }
  }
  disegnaPremi();
}
// lo store avvisa che è cambiato il negozio, o l'account: si richiedono i prezzi, e così quando si torna nell'app
window.addEventListener('negozio:prezzi', () => caricaPrezzi());
document.addEventListener('visibilitychange', () => { if (!document.hidden && ponte()) caricaPrezzi(); });
function negozioHtml() {
  const p = ponte(), puo = p && puoUfficiale() && !inAcquisto;
  const nota = !p ? (inApp() ? T.negozioPresto : T.negozioApp) : !puoUfficiale() ? T.negozioAccedi : '';
  return `<div class="riquadro pannello negozio"><h2 class="titolo-gioco">${T.negozioTitolo}</h2><p class="nota">${T.negozioTesto}</p>
    <div class="casse">${Object.entries(H.casse).map(([n, c]) => `<div class="cassa" data-cassa="${n}"><img src="${IL(c.chiusa)}" alt="">
      <div class="cassa-testo"><b>${T.casse[n]}</b><span>${T.dentroCassa[n]}</span>
        <div class="cassa-tasti">${p ? `<button class="tasto oro" data-fa="compra" data-cassa="${n}"${puo ? '' : ' disabled'}><span>${T.compra}</span><b class="prezzo">${String(prezzi[c.prodotto] || c.prezzo).replace(/[<>&"']/g, '')}</b></button>` : ''}
        <button class="quote" data-fa="probabilita" data-cassa="${n}">${T.probabilitaTasto}</button></div></div></div>`).join('')}</div>
    ${nota ? `<p class="nota negozio-nota">${nota}</p>` : ''}
    ${p && proprietarioSi ? `<p class="nota negozio-fonte">${T.prezziDa(Object.keys(prezzi).length > 0, infoPrezzi).replace(/[<>&"']/g, '')}</p>` : ''}
    ${p && proprietarioSi && infoPrezzi && infoPrezzi.grezzi ? `<p class="nota negozio-fonte negozio-controllo">${T.prezziControllo(infoPrezzi, Object.entries(H.casse).map(([n, c]) => [T.casse[n], c.prodotto])).map((r) => r.replace(/[<>&"']/g, '')).join('<br>')}</p>` : ''}</div>`;
}
function apriProbabilita(nome) {
  const pr = probabilitaDi(nome), C = H.casse[nome];
  // le carte vendibili ancora chiuse dal cammino: non escono, e si dice da quando
  const chiuse = [...new Set([...H.negozio.carteBase, ...(negozio ? Object.values(negozio.casse).flatMap((c) => c.probabilita.rarita.flatMap((r) => r.carte)) : [])])]
    .filter((k) => S.chiuse.includes(k)).map((k) => T.entraDopo(carta(k).nome, (H.cammino.premi.find((x) => x.carta === k) || {}).coppe));
  apriFinestra(`<h2>${T.probabilitaTitolo(T.casse[nome])}</h2><p>${T.probabilitaTesto(pr.carte)}</p>
    <table class="probabilita">${pr.rarita.map((r) => `<tr><th>${T.rarita[r.rarita]}</th><td>${T.quotaRarita(r.percento)}</td><td>${r.carte.map((k) => carta(k).nome).join(', ')}</td></tr>`).join('')}</table>
    <p><b>${T.almenoEpica(pr.almenoEpica, !!C.epica)}</b></p>${chiuse.map((t) => `<p class="nota">${t}</p>`).join('')}${chiudi}`);
}
// la cassa per l'apertura del premio: chiusa, aperta e le buste che ne escono (premio.js)
function cassaDaAprire(c) {
  const C = H.casse[c.cassa];
  return C ? { chiusa: C.chiusa, aperta: C.figura, buste: C.buste.map((b) => H.buste[b].figura) } : null;
}
// le buste di una cassa messe insieme, per una sola apertura del premio
function insieme(cassa) {
  const d = { monete: 0, diamanti: 0, carte: {} };
  for (const b of cassa.buste) { d.monete += b.monete; d.diamanti += b.diamanti; for (const [k, n] of Object.entries(b.carte || {})) d.carte[k] = (d.carte[k] || 0) + n; }
  return d;
}
/* Le ricevute degli acquisti pagati e non ancora consumati, nel telefono: si scrivono appena lo store ha preso il
   pagamento e si tolgono quando l'acquisto è consumato. A ogni ingresso si rimandano al server, che consegna la cassa
   se non l'aveva ancora fatto e poi la consuma: così una cassa pagata arriva sempre, anche se la rete cade, e la stessa
   cassa si può ricomprare (Alex 18/12). Restano al massimo H.negozio.ricevute.massimo, per H.negozio.ricevute.tieni. */
const CHIAVE_RICEVUTE = 'tretorri.ricevute', RV = H.negozio.ricevute;
// Google la riconosce dal token, Apple dall'ID della transazione
const chiaveDi = (a) => `${a.piattaforma}:${a.ricevuta && (a.ricevuta.token || a.ricevuta.transazione)}`;
function ricevute() {
  try { const l = JSON.parse(localStorage.getItem(CHIAVE_RICEVUTE)); return Array.isArray(l) ? l.filter((x) => x && x.ricevuta && Date.now() - x.quando < RV.tieni) : []; } catch { return []; }
}
function scriviRicevute(l) { try { localStorage.setItem(CHIAVE_RICEVUTE, JSON.stringify(l.slice(-RV.massimo))); } catch { /* senza memoria resta lo store */ } }
const tieniRicevuta = (a) => scriviRicevute([...ricevute().filter((x) => chiaveDi(x) !== chiaveDi(a)), { piattaforma: a.piattaforma, ricevuta: a.ricevuta, quando: Date.now() }]);
const togliRicevuta = (a) => scriviRicevute(ricevute().filter((x) => chiaveDi(x) !== chiaveDi(a)));
/* Manda un acquisto al server: consegnato (o già consegnato prima) e consumato dal server, la ricevuta si butta; se il
   server non l'ha consumato lo chiude il telefono con lo store. Senza rete, o con lo store che non risponde, la
   ricevuta resta e si riprova al prossimo ingresso. */
async function consegnaAcquisto(a, mostra) {
  const r = await window.__account.partita({ azione: 'compra', piattaforma: a.piattaforma, ricevuta: a.ricevuta }, CG.funzione);
  if (r && r.consumato) togliRicevuta(a);
  else if (r && (r.finisci || r.cassa)) {
    try { await ponte().finisci(a.ricevuta); togliRicevuta(a); } catch { /* resta: il server ci riprova al prossimo ingresso */ }
  }
  if (r && r.progresso) adotta(r.progresso);
  if (r && r.cassa && mostra) {
    A.suona('busta');
    apriPremio({ titolo: T.cassaAperta(T.casse[r.cassa.cassa]), busta: H.buste.oro.apertura, fatto: disegnaTutto, premi: premiDi(insieme(r.cassa)), cassa: cassaDaAprire(r.cassa) });
  }
  return r;
}
async function compraCassa(nome) {
  const p = ponte();
  if (!p || inAcquisto || !puoUfficiale()) return;
  inAcquisto = true; disegnaPremi();
  try {
    const a = await p.compra(H.casse[nome].prodotto);
    // annullato da chi compra: niente addebito, lo si dice e basta
    if (!a) { apriFinestra(`<h2>${T.acquistoAnnullato}</h2><p>${T.acquistoAnnullatoTesto}</p>${chiudi}`); return; }
    // in attesa di un'approvazione (per esempio «Chiedi di acquistare»): la cassa arriva quando lo store la conferma
    if (a.stato === 'attesa') { P.evento('cassa_comprata', { cassa: nome, fase: 'attesa' }); apriFinestra(`<h2>${T.acquistoAttesa}</h2><p>${T.acquistoAttesaTesto}</p>${chiudi}`); return; }
    // pagato: la ricevuta resta nel telefono finché l'acquisto non è consegnato e consumato
    tieniRicevuta(a);
    const r = await consegnaAcquisto(a, true);
    if (!r || !r.cassa) apriFinestra(`<h2>${T.casse[nome]}</h2><p>${T.pagamentoSospeso}</p>${chiudi}`);
    // come è finito l'acquisto, per le misure della beta: consumato dal server, o da chiudere ancora
    P.evento('cassa_comprata', { cassa: nome, fase: r && r.cassa ? (r.consumato ? 'consumata' : 'consegnata') : 'sospesa' });
  } catch (e) {
    /* Il pagamento non è partito (Alex, 18/12: la finestra di Google si chiudeva con «Non è andata» e non si sapeva
       perché): l'errore dello store va nelle misure della beta e si legge sotto il messaggio. */
    const msg = `${(e && e.name) || 'errore'}: ${(e && e.message) || e}`.slice(0, 160);
    P.evento('cassa_errore', { cassa: nome, msg });
    apriFinestra(`<h2>${T.acquistoFallito}</h2><p>${T.acquistoFallitoTesto}</p><p class="nota">${msg.replace(/[&<>"']/g, '')}</p>${chiudi}`);
  } finally { inAcquisto = false; disegnaPremi(); }
}
/* Gli acquisti pagati e non ancora consumati (rete caduta dopo il pagamento, consumo non riuscito): quelli che lo store
   dice ancora aperti e le ricevute tenute nel telefono, una volta sola ciascuno, al server uno per volta. Una cassa
   che arriva adesso per la prima volta si apre. */
let recuperando = false;
// lo store avvisa di un acquisto arrivato più tardi (approvato dopo l'attesa): lo si manda subito al server
window.addEventListener('negozio:sospesi', () => recuperaSospesi());
async function recuperaSospesi() {
  const p = ponte();
  if (!p || !puoUfficiale() || recuperando) return;
  recuperando = true;
  try {
    let lista = [];
    if (typeof p.sospesi === 'function') { try { lista = (await p.sospesi()) || []; } catch { lista = []; } }
    const viste = new Set(lista.map(chiaveDi));
    for (const a of [...lista, ...ricevute().filter((x) => !viste.has(chiaveDi(x)))]) {
      const r = await consegnaAcquisto(a, false);
      if (r && r.cassa && !r.gia) { A.suona('busta'); apriPremio({ titolo: T.cassaAperta(T.casse[r.cassa.cassa]), busta: H.buste.oro.apertura, fatto: disegnaTutto, premi: premiDi(insieme(r.cassa)), cassa: cassaDaAprire(r.cassa) }); }
    }
  } finally { recuperando = false; }
}

// ---------- Premi: il percorso delle arene ----------
/* Il mercato del giorno (Alex, 28/12): un regalo di monete e cinque carte da comprare con le monete, ognuna una volta
   sola; a mezzanotte cambia tutto. Le carte sono quelle vendibili delle casse, dal server; senza server quelle senza
   persone. Toccando una carta si vede cosa si compra e quante copie mancano, poi si conferma. */
function alMercato() { return N.mercato(S, ora(), negozio && Array.isArray(negozio.vendibili) ? negozio.vendibili : H.negozio.carteBase); }
function monetine(n) { return `<span class="me-prezzo"><img src="${IL('icona-monete')}" alt="${T.monete}">${T.num(n)}</span>`; }
function mercatoHtml() {
  const m = alMercato(), g = m.gratis;
  const riquadro = (o) => {
    const p = N.prossimo(S, o.carta), copie = S.collezione[o.carta].copie, fig = figuraDi(o.carta);
    return `<button class="offerta R-${o.rarita}${o.presa ? ' presa' : ''}" data-mercato="${o.carta}"${o.presa ? ' disabled' : ''}><b>${carta(o.carta).nome}</b><small>${T.rarita[o.rarita]}</small>
      <span class="me-fig">${fig ? `<img src="${fig}" alt="" loading="lazy">` : ''}<i>x${o.quante}</i></span>
      ${p ? `<span class="barra-copie${copie >= p.carte ? ' piena' : ''}"><i style="width:${Math.min(100, Math.round(copie / p.carte * 100))}%"></i><small>${copie} / ${p.carte}</small></span>` : ''}
      ${o.presa ? `<span class="me-prezzo">${T.mercatoPreso}</span>` : monetine(o.prezzo)}</button>`;
  };
  return `<div class="riquadro pannello mercato"><div class="mi-capo"><h2 class="titolo-gioco">${T.mercatoTitolo}</h2><small>${T.mercatoTra(m.resta)}</small></div><p class="nota">${T.mercatoTesto}</p>
    <div class="offerte"><button class="offerta regalo${g.presa ? ' presa' : ''}" data-mercato="${N.GRATIS}"${g.presa ? ' disabled' : ''}><b>${T.monete}</b><small>${T.mercatoRegalo}</small>
      <span class="me-fig"><img src="${IL('icona-monete')}" alt=""><i>${T.num(g.monete)}</i></span><span class="me-prezzo">${g.presa ? T.mercatoPreso : T.mercatoGratis}</span></button>${m.offerte.map(riquadro).join('')}</div></div>`;
}
function apriOfferta(k) {
  const o = alMercato().offerte.find((x) => x.carta === k);
  if (!o || o.presa) return disegnaPremi();
  const p = N.prossimo(S, k), copie = S.collezione[k].copie, poche = o.prezzo - S.monete, fig = figuraDi(k);
  apriFinestra(`<h2>${carta(k).nome}</h2>${fig ? `<p class="me-grande"><img src="${fig}" alt=""></p>` : ''}<p><b>${T.mercatoQuante(o.quante, carta(k).nome)}</b></p>
    ${p ? `<p>${copie >= p.carte ? T.mercatoBastano(p.livello) : T.mercatoMancano(p.carte - copie, p.livello)}</p>` : ''}
    ${poche > 0 ? `<p class="nota">${T.mercatoPoche(poche)}</p>` : ''}
    <div class="tasti"><button class="tasto oro" data-fa="prendi"${poche > 0 ? ' disabled' : ''}><img src="${IL('icona-monete')}" alt=""> ${T.mercatoCompra(o.prezzo)}</button>${chiudi}</div>`, (fa, b) => {
    if (fa === 'prendi') { b.disabled = true; prendiDalMercato(k); }
  });
}
// il conto alla rovescia, senza toccare il resto di Premi
function disegnaMercato() { const m = $('#p-premi .mercato'); if (m) m.outerHTML = mercatoHtml(); }
let alBanco = false;
async function prendiDalMercato(cosa) {
  if (alBanco) return;
  alBanco = true;
  try {
    const r = await alServer({ azione: 'mercato', cosa });
    if (r === null) return nonRiuscito(T.mercatoFatto);
    // senza accesso si gioca sul telefono, con le sole carte senza persone
    const d = r ? r.mercato : N.prendiMercato(S, cosa, ora(), H.negozio.carteBase);
    if (d && r === undefined) salva();
    chiudiFinestra();
    if (d) A.suona('busta');
    disegnaTutto();
  } finally { alBanco = false; }
}
function disegnaPremi() {
  const ultima = P.leggiReplay();
  $('#p-premi').innerHTML = `${mercatoHtml()}${negozioHtml()}<div class="riquadro pannello"><h2 class="titolo-gioco">${T.percorsoTitolo}</h2><p class="nota">${T.percorsoTesto}</p>
    <div class="percorso">${H.arene.map((a, i) => `<div class="tappa${i === S.arenaMax ? ' qui' : i > S.arenaMax ? ' chiusa' : ''}" style="--fig:url(${IL(a.banner)})"><div class="tappa-testo"><small>${T.arenaCorta(i + 1)}</small><b>${a.nome}</b><small>${T.daCoppe(a.da)}</small></div>${i <= S.arenaMax ? `<span class="etichetta">${i === S.arenaMax ? T.seiQui : T.raggiunta}</span>` : ''}</div>`).reverse().join('')}</div>
    <p class="nota">${T.statistiche(S.partite.vittorie, S.partite.sconfitte, S.partite.pareggi)}</p>
    ${proprietarioSi ? `<button class="tasto" data-fa="misure">${T.misureTitolo}</button><button class="tasto" data-fa="inviti">${T.invitiTitolo}</button>` : ''}
    ${ultima ? `<div class="ultima"><span class="nota">${T.ultimaPartita(ultima.nomeBot.replace(/[&<>"']/g, ''))}</span><button class="tasto" data-fa="rivedi">${T.rivedi}</button></div>` : ''}</div>`;
}
$('#p-premi').addEventListener('click', (e) => {
  if (e.target.closest('[data-fa="rivedi"]')) rivedi();
  if (e.target.closest('[data-fa="misure"]')) apriMisure();
  if (e.target.closest('[data-fa="inviti"]')) apriInviti();
  const c = e.target.closest('[data-fa="compra"], [data-fa="probabilita"]');
  if (c) { if (c.dataset.fa === 'compra') compraCassa(c.dataset.cassa); else apriProbabilita(c.dataset.cassa); }
  const m = e.target.closest('[data-mercato]');
  if (m && !m.disabled) { if (m.dataset.mercato === N.GRATIS) prendiDalMercato(N.GRATIS); else apriOfferta(m.dataset.mercato); }
});
/* Gli inviti alla beta, solo per il proprietario: un link nuovo (con una nota per ricordare a chi l'ha mandato) da
   condividere o copiare, e gli ultimi inviti con com'è andata. Le note le scrive il proprietario: solo come testo. */
const testoPulito = (t) => String(t || '').replace(/[&<>"']/g, '');
async function apriInviti() {
  const a = window.__account;
  if (!a || !a.creaInvito) return;
  apriFinestra(`<h2>${T.invitiTitolo}</h2><p>${T.classificaCarico}</p>${chiudi}`);
  const elenco = a.inviti ? await a.inviti() : null;
  const stato = (x) => (x.usato ? T.invitiUsato : new Date(x.scade) < new Date() ? T.invitiScaduto : T.invitiLibero);
  apriFinestra(`<h2>${T.invitiTitolo}</h2><p>${T.invitiTesto}</p>
    <label class="campo-testo"><span>${T.invitiNota}</span><input id="invitoNota" maxlength="40" autocomplete="off"></label>
    <div class="tasti"><button class="tasto primo" data-fa="crea">${T.invitiCrea}</button>${chiudi}</div>
    ${elenco && elenco.length ? `<h3>${T.invitiElenco}</h3><ul class="inviti">${elenco.slice(0, INV.elenco).map((x) => `<li><b>${testoPulito(x.nota) || T.invitiSenzaNome}</b><small class="${x.usato ? 'usato' : ''}">${stato(x)}</small></li>`).join('')}</ul>` : ''}`, async (fa, b) => {
    if (fa !== 'crea') return;
    b.disabled = true;
    const c = await a.creaInvito(String((document.getElementById('invitoNota') || {}).value || '').trim().slice(0, 40));
    if (!c || !CODICE_INVITO.test(c)) return nonRiuscito();
    mostraInvito(`${INV.indirizzo}?${INV.parametro}=${c}`);
  });
}
// il link dell'invito appena creato: col foglio di condivisione del telefono, o da copiare
function mostraInvito(link) {
  apriFinestra(`<h2>${T.invitiTitolo}</h2><p class="link-sfida">${testoPulito(link)}</p><div class="tasti"><button class="tasto primo" data-fa="manda">${T.invitiManda}</button>${chiudi}</div>`, async (fa) => {
    if (fa !== 'manda') return;
    if (navigator.share) { try { await navigator.share({ title: T.invitiTitolo, text: T.invitiMessaggio, url: link }); return; } catch (e) { if (e && e.name === 'AbortError') return; } }
    try { await navigator.clipboard.writeText(link); } catch { /* si vede qui sopra, da copiare a mano */ }
    const p = document.querySelector('#finestraN .link-sfida');
    if (p) p.insertAdjacentHTML('afterend', `<p class="nota">${T.invitiCopiato}</p>`);
  });
}
/* Il riassunto della beta, solo per il proprietario (tretorri_misure()): le misure del piano e le ultime
   segnalazioni. Testi e nomi arrivano dai tester: solo come testo. */
async function apriMisure() {
  apriFinestra(`<h2>${T.misureTitolo}</h2><p>${T.classificaCarico}</p>${chiudi}`);
  const m = window.__account && window.__account.misure ? await window.__account.misure() : null;
  if (!m) return apriFinestra(`<h2>${T.misureTitolo}</h2><p>${T.classificaRete}</p>${chiudi}`);
  const pc = (n, d) => (d ? `${Math.round((100 * n) / d)}%` : '—'), num = (o) => Object.entries(o || {}).map(([k, v]) => `${k} ${typeof v === 'object' ? `${v.vinte}/${v.partite}` : v}`).join(' · ') || '—';
  const righe = [
    [T.misure.tester, `${m.tester} · ${m.aperta ? T.misure.aperta : T.misure.chiusa}`], [T.misure.attivi, `${m.attivi} (${m.attivi7} ${T.misure.in7})`],
    [T.misure.iniziano, `${m.iniziano} · ${T.misure.finiscono} ${m.finiscono} (${pc(m.finiscono, m.iniziano)})`], [T.misure.rigiocano, `${m.rigiocano} (${pc(m.rigiocano, m.finiscono)})`],
    [T.misure.tornano, `${m.tornano}`], [T.misure.invitano, `${m.invitano}`], [T.misure.partite, `${m.partite} · ${T.misure.durata} ${m.durata_media ?? '—'} s`],
    [T.misure.livelli, num(m.per_livello)], [T.misure.tipi, num(m.per_tipo)], [T.misure.piattaforme, num(m.piattaforme)],
    [T.misure.errori, num(m.errori)], [T.misure.disconnessioni, num(m.disconnessioni)], [T.misure.lasciano, num(m.lasciano)],
  ];
  apriFinestra(`<h2>${T.misureTitolo}</h2><dl class="misure"></dl><h3 class="misure-sotto">${T.misure.segnalazioni}</h3><ol class="segnalazioni"></ol>${chiudi}`);
  const dl = fin.querySelector('.misure'), ol = fin.querySelector('.segnalazioni');
  for (const [k, v] of righe) { const dt = document.createElement('dt'), dd = document.createElement('dd'); dt.textContent = k; dd.textContent = v; dl.append(dt, dd); }
  for (const x of m.segnalazioni || []) {
    const li = document.createElement('li'), t = x.tecnici || {};
    li.append(Object.assign(document.createElement('b'), { textContent: x.testo }),
      Object.assign(document.createElement('small'), { textContent: [x.squadra, t.telefono, t.sistema, t.schermo, t.sezione, t.versione, new Date(x.quando).toLocaleString('it-IT')].filter(Boolean).join(' · ') }));
    ol.append(li);
  }
  if (!ol.children.length) ol.append(Object.assign(document.createElement('li'), { textContent: T.misure.nessuna }));
}

// ---------- Squadra: i gruppi di giocatori (squadra.js, supabase/013) ----------
squadra = avviaSquadra({
  pannello: $('#p-squadra'), apriFinestra, chiudiFinestra, chiudi, IC, IL,
  conto: () => ({ stato: statoConto, ammesso: ammessoSi }), mieCoppe: () => S.coppe,
  sfida: (id, nome) => sfidaGiocatore(id, nome, 'squadra'), nonRiuscito: () => nonRiuscito(),
});
if (attuale === 'squadra') squadra.mostra();

// ---------- Eventi: le missioni del giorno e della settimana (Alex, 26/12) ----------
/* Due riquadri, il giorno e la settimana, con quanto manca alle prossime; per ogni missione cosa fare, la barra e il
   premio, che diventa «Prendi» quando è fatta; in fondo la busta di chi le fa tutte e tre, che si apre subito.
   presoOra: la riga che dice cosa si è appena preso, finché non si cambia sezione. */
let presoOra = '';
const statoMissione = (stato, periodo, quale, premio) => (stato === 'pronta' ? `<button class="tasto oro" data-missione="${periodo}" data-quale="${quale}">${T.prendi}</button>`
  : stato === 'presa' ? `<small class="fatta">${T.preso}</small>` : premio);
function disegnaEventi() {
  const M = N.missioni(S, ora());
  const premioDi = (p) => `<span class="mi-premio"><span><img src="${IL('icona-monete')}" alt="${T.monete}">${T.num(p.monete)}</span>${p.diamanti ? `<span><img src="${IL('icona-diamanti')}" alt="${T.diamanti}">${p.diamanti}</span>` : ''}<span>+${p.xp} XP</span></span>`;
  $('#p-eventi').innerHTML = `${presoOra ? `<p class="mi-preso" role="status">${presoOra}</p>` : ''}${N.PERIODI.map((p) => {
    const m = M[p];
    return `<div class="missioni pannello"><div class="mi-capo"><h2 class="titolo-gioco">${T.missioni[p]}</h2><small>${T.nuoveTra(m.resta)}</small></div>
      ${m.lista.map((x, i) => `<div class="missione ${x.stato}"><div><b>${T.missione[x.cosa](x.quante)}</b>
        <div class="barra-copie"><i style="width:${Math.round(x.fatte / x.quante * 100)}%"></i><small>${x.fatte} / ${x.quante}</small></div></div>${statoMissione(x.stato, p, i, premioDi(m.premio))}</div>`).join('')}
      <div class="missione tutte ${m.tutte}"><img src="${IL(H.buste[m.busta].figura)}" alt=""><div><b>${T.missioniTutte}</b><small>${T.missioniBusta(m.busta)}</small></div>${statoMissione(m.tutte, p, N.TUTTE, `<small class="fatta">${m.lista.filter((x) => x.stato !== 'aperta').length} / ${m.lista.length}</small>`)}</div></div>`;
  }).join('')}<p class="nota">${T.missioniNota}</p>`;
}
$('#p-eventi').addEventListener('click', async (e) => {
  const b = e.target.closest('[data-missione]'); if (!b || b.disabled) return;
  b.disabled = true;
  const periodo = b.dataset.missione, quale = b.dataset.quale === N.TUTTE ? N.TUTTE : Number(b.dataset.quale);
  const r = await alServer({ azione: 'missione', periodo, quale });
  if (r === null) return nonRiuscito();
  const d = r ? r.missione : N.prendiMissione(S, periodo, quale, ora());
  if (!d) return disegnaTutto();
  if (r === undefined) salva();
  A.suona('busta');
  if (d.busta) return apriPremio({ titolo: T.missioniTutte, busta: H.buste[d.busta.tipo].apertura, fatto: disegnaTutto, premi: premiDi(d.busta) });
  presoOra = [T.rMonete(d.monete), d.diamanti ? `+${d.diamanti} ${T.premioDiamanti(d.diamanti)}` : '', T.rXp(d.xp), d.torri ? T.rTorri(d.torri) : ''].filter(Boolean).join(' · ');
  disegnaTutto();
});
// il conto alla rovescia, e le missioni nuove quando scatta il giorno
setInterval(() => { if (!document.hidden) { disegnaEventi(); disegnaMercato(); disegnaSegni(); } }, H.missioni.ogni);

function disegnaTutto() { disegnaSu(); disegnaGioca(); disegnaMazzo(); disegnaPremi(); disegnaEventi(); disegnaSegni(); }

/* ---------- gli avvisi dentro il gioco (passo 4.5, parte A) ----------
   Sulla barra in basso, il pallino rosso col numero come quello della coppa delle modalità: su Gioca le buste
   pronte, su Premi i premi del cammino da prendere, ma non sulla sezione che si sta guardando. Al ritorno nella home
   (pagina aperta di nuovo o telefono riacceso) un avviso breve in alto per le buste diventate pronte mentre si era
   via, uno solo anche se sono più di una. Sta sotto la barra in alto (fuori dalla zona del notch e lontano dalla
   striscia del fantasy, che è giù accanto al cammino), si chiude da solo, con la X o toccandolo, e fuori dal suo
   riquadro non ferma i tocchi. */
function disegnaSegni() {
  const conta = { gioca: N.bustePronte(S, ora()).length, premi: N.premiPronti(S) + (alMercato().gratis.presa ? 0 : 1), eventi: N.missioniPronte(S, ora()) };
  for (const [k, n] of Object.entries(conta)) {
    const ico = document.querySelector(`.tab[data-va="${k}"] .ico`);
    if (!ico) continue;
    let b = ico.querySelector('.segno');
    const mostra = n > 0 && attuale !== k;
    if (!mostra) { if (b) b.remove(); continue; }
    if (!b) { b = document.createElement('b'); b.className = 'segno'; ico.append(b); }
    b.textContent = String(n);
  }
}
const CHIAVE_VISTO = 'tretorri.visto';
let breve = null, fineAvviso = 0;
const segnaVisto = () => { try { localStorage.setItem(CHIAVE_VISTO, String(ora())); } catch { /* senza memoria niente avvisi al ritorno */ } };
function controllaRientro() {
  inviaCoda();
  // tornando nell'app il progresso si rimette in pari col server (buste, monete, collezione cambiate altrove)
  sincronizzaCoppe();
  let da = NaN;
  try { da = Number(localStorage.getItem(CHIAVE_VISTO)); } catch { /* come la prima volta */ }
  segnaVisto();
  disegnaSegni();
  // la prima volta non si sa da quando si era via: niente avviso
  if (!da) return;
  const nuove = N.prontePoi(S, da, ora());
  if (nuove.length) mostraAvviso(nuove);
}
function mostraAvviso(nuove) {
  chiudiAvviso();
  const n = nuove.length, B = H.buste[nuove[0].tipo];
  breve = document.createElement('div');
  breve.id = 'avvisoN'; breve.setAttribute('role', 'status'); breve.setAttribute('aria-live', 'polite');
  breve.innerHTML = `<div class="avviso"><button class="avviso-vai" data-fa="vai"><img src="${IL(B.figura)}" alt=""><span><b>${n === 1 ? T.avvisoBusta(T.buste[nuove[0].tipo]) : T.avvisoBuste(n)}</b><small>${T.avvisoApri(n)}</small></span></button><button class="avviso-x" data-fa="chiudi" aria-label="${T.chiudi}">×</button></div>`;
  // sotto la barra in alto, che tiene già conto del notch
  const su = $('.su');
  breve.style.top = `${Math.round((su ? su.getBoundingClientRect().bottom : 0) + 6)}px`;
  breve.addEventListener('click', (e) => {
    const b = e.target.closest('[data-fa]');
    if (!b) return;
    chiudiAvviso();
    if (b.dataset.fa === 'vai') vaiA('gioca');
  });
  document.body.append(breve);
  clearTimeout(fineAvviso); fineAvviso = setTimeout(chiudiAvviso, H.avvisi.dura);
}
function chiudiAvviso() {
  clearTimeout(fineAvviso);
  if (!breve) return;
  const via = breve; breve = null;
  via.classList.add('esce');
  setTimeout(() => via.remove(), 220);
}
document.addEventListener('visibilitychange', () => { if (document.hidden) segnaVisto(); else controllaRientro(); });
window.addEventListener('pagehide', segnaVisto);
setInterval(() => { if (!document.hidden) segnaVisto(); }, H.avvisi.ogni);
// tornando dalla partita: prima si registra l'esito, poi si disegna
const tornato = leggiEsito();
disegnaTutto();
vaiA('gioca', false);
// chi torna dal replay ha lasciato un segno: si legge una volta sola
const dalReplay = P.leggi(P.CHIAVE_RITORNO);
P.togli(P.CHIAVE_RITORNO);
if (tornato) finePartita(tornato);
else sfidaDalLink();
// nell'app per iPhone: i link toccati fuori (sfide, inviti) portano qui, anche quello arrivato durante la partita
P.ascoltaLinkApp();
const linkArrivato = P.linkInAttesa();
if (linkArrivato && linkArrivato !== location.href) location.href = linkArrivato;
/* Prima il caricamento con Tito, poi subito la home (Alex, 13/12: la seconda schermata d'ingresso, col fulmine e
   «Tocca per entrare», è tolta); non quando si torna da una partita o dal replay. Il consiglio è su una carta del
   mazzo o uno di quelli che valgono sempre. */
const scelte = [...N.mazzo(S).filter((k) => T.consigli[k]), 'sempre'];
const consiglio = `<b>${T.consiglio}</b>${T.consigli[scelte[Math.floor(Math.random() * scelte.length)]]}`;
inizia(consiglio, !tornato && !dalReplay);
const sfondo = new Image();
sfondo.src = 'img/nuova/sfondo-home.webp';
sfondo.decode().then(() => avanza('sfondo'), () => avanza('sfondo'));
caricaVetrina();
caricaConto();
// al primo avvio della pagina: le buste diventate pronte dall'ultima volta che la si guardava
controllaRientro();

// il conto alla rovescia delle buste: ogni secondo; quando una è pronta si ridisegna
setInterval(() => {
  for (const el of document.querySelectorAll('[data-resta]')) {
    const c = N.comeSta(S.buste[Number(el.dataset.resta)], ora());
    if (c.stato === 'apre') el.textContent = T.tempo(c.resta); else { disegnaSegni(); return disegnaGioca(); }
  }
}, 1000);

// per le prove automatiche (scripts/prove/home-nuova.cjs): lo stato, far passare il tempo, ricominciare
// livelloBot: solo per le prove, sceglie il bot della prossima partita (nella home non c'è più il tasto)
// fantasy: solo per le prove, le righe che darebbe tretorri_mio_fantasy(), e rientro fa come chi torna nella home
window.__nuova = { rientro: controllaRientro, fantasy: (r) => { fanta = r; disegnaFantasy(); }, livelloBot: (l) => { S.livelloBot = l; }, stato: () => S, carte: CARTE, vetrina: () => vetrina, avanti: (ms) => { spostamento += ms; disegnaTutto(); }, ricomincia: () => { S = N.nuovo(); salva(); scelta = null; disegnaTutto(); vetrinaDiNuovo(); } };

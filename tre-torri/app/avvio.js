/* Il prototipo di Tre Torri (fase 1): menu, mazzo, ricerca avversario finta, VS, partita contro il bot, risultato e
   replay. La simulazione va a passi fissi da 50 ms; la grafica disegna a ogni fotogramma a metà tra due passi.
   Contro il bot il giocatore è il lato 0, in basso. Nella partita in diretta contro una persona (richiesta.diretta)
   può essere il lato 1: la vista, la HUD e i tocchi vedono allora il campo girato (girato.js), con lui in basso. */
import { CARTE, PASSO_MS, MAZZO, MAZZO_INIZIALE, VISTA, CAMPO, PASSI_SECONDO, DIRETTA, AZIONI } from '../sim/config.js';
import { nuovaPartita, passo, giocata, controlla, arrenditi, costo, zonaValida, puntoValido, fiato, improntaStato } from '../sim/partita.js';
import { segui, turno, avanzaFino, ritardo } from '../sim/segui.js';
import { girato, giraEvento, giraPosizioni, giraY } from './girato.js';
import { nuovoBot, pensa, mazzoBot, livelliConBot } from '../sim/bot.js';
import { generatore } from '../sim/casuale.js';
import { creaVista } from '../grafica/vista.js';
import { caricaAnimazioni, caricaOggetti, precarica } from '../grafica/personaggi.js';
import { caricaArena } from '../grafica/arena.js';
import { impagina, disegna, cartaSotto, COLORI, urlRitratto, precaricaRitratti, senzaFigura, ruolo } from './hud.js';
import { nuoviMomenti, segui as seguiMomenti, torreCaduta, finisce, saltano } from './momenti.js';
import { nuovoTutorial, avanzaTutorial, disegnaTutorial, ferma, tocco, quale, finito as finitoTutorial } from './tutorial.js';
import * as P from '../../src/ponte-tre-torri.js';
import { HOME_NUOVA, SUONI } from '../../src/config.js';
import * as A from '../../src/suoni.js';

// gli errori della partita finiscono nelle misure della beta, che la home manda se chi gioca è un tester
P.segnaErrori('partita');
// nell'app per iPhone un link toccato fuori (una sfida, un invito) non interrompe la partita: lo segue la home dopo
P.ascoltaLinkApp(() => !s || s.fase === 'fine');
// i suoni (src/suoni.js): si sbloccano al primo tocco e tacciono quando la pagina non si vede
A.prepara('../');
const tela3d = document.getElementById('tela3d');
const tela = document.getElementById('tela');
const g = tela.getContext('2d');
const schermo = document.getElementById('schermo');
const barra = document.getElementById('barra-replay');
const pausa = document.getElementById('pausa'), uscita = document.getElementById('esci-partita');

// Il mazzo salvato nel telefono (fase 1: solo localStorage, con try/catch).
const CHIAVE_MAZZO = 'tretorri.mazzo', CHIAVE_REPLAY = P.CHIAVE_REPLAY;
function leggi(chiave) { try { return JSON.parse(localStorage.getItem(chiave)); } catch { return null; } }
function scrivi(chiave, v) { try { localStorage.setItem(chiave, JSON.stringify(v)); } catch { /* senza memoria si va avanti lo stesso */ } }
const giocabili = Object.keys(CARTE).filter((c) => !CARTE[c].soloBot);
function mazzoSalvato() {
  const m = leggi(CHIAVE_MAZZO);
  return Array.isArray(m) && m.length === MAZZO.carte && m.every((c) => giocabili.includes(c)) ? m : MAZZO_INIZIALE.slice();
}

let vista = null, L = null, misura = '';
let s = null, bot = null, registro = [], replay = null, nomeBot = '', livello = 'medio';
let accumulo = 0, prima = 0, eventi = [], scritte = [];
// La richiesta lasciata dalla home (mazzo, livello del bot, seed, nomi): con questa non si passa dal menu di prova.
let richiesta = null;
// Con «?rivedi» si rivede l'ultima partita arrivando dalla home; con «?prova» c'è il menu del prototipo.
const indirizzo = new URLSearchParams(location.search), rivedi = indirizzo.has(P.RIVEDI), inProva = indirizzo.has(P.PROVA);
// Nel replay: quante volte più svelto del vero, se è fermo; nella partita vera, a che passo ci si è arresi.
let velocita = 1, fermo = false, resaAl = null;
let scelta = null, mira = null, trascina = false, finita = false;
// Il tutorial della prima partita (tutorial.js): solo se la home lo chiede, o nelle prove con «?prova&tutorial».
let tut = null;
// Gli avvisi grandi, le corone in volo e il finale (momenti.js).
let momenti = nuoviMomenti();
const vecchie = new Map();
/* Il lato del giocatore: 0 contro il bot, 0 o 1 nella partita in diretta (e nel suo replay). Col lato 1 la grafica
   riceve lo stato girato. dir: la partita in diretta, col collegamento al server (null contro il bot). */
let lato = 0, dir = null;
const visto = () => (lato ? girato(s) : s);
const pulito = (n) => String(n).replace(/[&<>"']/g, '');
/* Il contatore dei fotogrammi al secondo (passo 2.8): con «?fps» (anche aperto prima nella home) in alto al centro, sotto il nome
   compaiono i fotogrammi al secondo dell'ultimo tratto di VISTA.fps.ogni secondi, il più basso visto in questa partita
   e il fotogramma più lento del tratto in millesimi. Solo grafica: la partita non lo vede. */
const fps = P.contaFps(location.search, localStorage) ? { el: document.createElement('div'), n: 0, da: 0, min: Infinity, lento: 0 } : null;
if (fps) {
  fps.el.style.cssText = 'position:fixed;left:50%;transform:translateX(-50%);top:calc(env(safe-area-inset-top) + 58px);white-space:nowrap;z-index:99;padding:3px 7px;border-radius:8px;background:rgba(0,0,0,.7);color:#fff;font:700 12px/1.2 system-ui,sans-serif;pointer-events:none';
  document.body.appendChild(fps.el);
}
function contaFotogramma(ora, dt) {
  if (!fps.da) { fps.da = ora; return; }
  fps.n++; fps.lento = Math.max(fps.lento, dt);
  if (ora - fps.da < VISTA.fps.ogni) return;
  const v = Math.round(fps.n / (ora - fps.da));
  fps.min = Math.min(fps.min, v);
  fps.el.textContent = `${v} fps · min ${fps.min} · lento ${Math.round(fps.lento * 1000)} ms`;
  fps.n = 0; fps.da = ora; fps.lento = 0;
}

// Le misure si prendono dalla tela a ogni fotogramma (su iPhone, girando il telefono, «resize» arriva troppo presto).
function misure() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const w = tela.clientWidth, h = tela.clientHeight, chiave = `${w}x${h}x${dpr}`;
  if (chiave === misura) return;
  misura = chiave;
  tela.width = Math.round(w * dpr); tela.height = Math.round(h * dpr);
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  L = impagina(w, h);
  barra.style.height = `${L.basso}px`;
  if (vista) vista.inquadra(w, h, L.alto, L.basso);
}

// Nomi dei bot sempre inventati, mai di persone vere.
function nomeInventato(seme) {
  const r = generatore(seme ^ 0x77);
  const a = ['Ultras', 'Titano', 'Penna', 'Rocca', 'Borgo', 'Guaita', 'Lupo', 'Falco', 'Cresta', 'Varco'];
  const b = ['Kid', 'Rossa', 'Boy', 'Matto', 'Veloce', 'Bomber', 'Fantasma', 'Re'];
  return `${a[r.intero(a.length)]}${r.intero(2) ? '_' + b[r.intero(b.length)] : b[r.intero(b.length)]}${r.intero(2) ? r.tra(1, 99) : ''}`;
}

// ---------- schermate ----------
function mostra(html) { schermo.innerHTML = html; schermo.hidden = false; pausa.hidden = true; uscita.hidden = true; }

function menu() {
  finita = true; s = null; barra.hidden = true;
  const r = leggi(CHIAVE_REPLAY);
  mostra(`<div class="riquadro"><img src="../img/logo-fantatitano.png" alt="Fantatitano" class="logo">
    <p class="piccolo">Prototipo · fase 1</p><h1>Tre Torri</h1>
    <p>Abbatti la <b>Cesta</b> e il <b>Montale</b>, poi la <b>Guaita</b>. Trascina le carte nella tua metà.</p>
    <p class="piccolo">Contro il bot</p>
    <div class="livelli">${['facile', 'medio', 'difficile'].map((l) => `<button data-livello="${l}" class="${l === livello ? 'scelto' : ''}">${l}</button>`).join('')}</div>
    <button id="gioca" class="grande">Gioca</button>
    <div class="riga"><button id="mazzo" class="secondo">Mazzo</button>${r ? '<button id="rivedi" class="secondo">Rivedi</button>' : ''}</div></div>`);
  for (const b of schermo.querySelectorAll('[data-livello]')) b.onclick = () => { livello = b.dataset.livello; menu(); };
  document.getElementById('gioca').onclick = ricerca;
  document.getElementById('mazzo').onclick = schermataMazzo;
  if (r) document.getElementById('rivedi').onclick = () => avviaReplay(r);
}

function schermataMazzo() {
  let scelte = mazzoSalvato();
  const disegnaM = () => {
    const medio = scelte.length ? (scelte.reduce((a, c) => a + costo(c), 0) / scelte.length).toFixed(1) : '-';
    mostra(`<div class="riquadro largo"><h2>Il tuo mazzo</h2>
      <p class="piccolo">${scelte.length} carte su ${MAZZO.carte} · costo medio ${medio}</p>
      <div class="griglia">${giocabili.map((c) => {
        const k = CARTE[c], col = k.azione ? COLORI.ruoli.azione : COLORI.ruoli[k.ruolo];
        return `<button data-carta="${c}" class="carta ${scelte.includes(c) ? 'dentro' : ''}"><span class="costo">${costo(c)}</span>
          <span class="testa${urlRitratto(c) ? ' foto' : ''}" style="background:${col}">${urlRitratto(c) ? `<img src="${urlRitratto(c)}" alt=""><b>${k.ruolo}</b>` : k.azione ? k.nome[0] : k.ruolo === 'L' ? '★' : k.ruolo}</span>
          <span class="nome">${k.nome}</span><span class="tipo">${k.azione ? 'azione' : k.classe === 'mascotte' ? 'leggendaria' : k.classe}${k.tratto ? ' · ' + k.tratto.replace('tiroLungo', 'tiro lungo') : ''}</span></button>`;
      }).join('')}</div>
      <div class="riga"><button id="salva" ${scelte.length === MAZZO.carte ? '' : 'disabled'}>Salva</button><button id="indietro" class="secondo">Indietro</button></div></div>`);
    for (const b of schermo.querySelectorAll('[data-carta]')) b.onclick = () => {
      const c = b.dataset.carta;
      if (scelte.includes(c)) scelte = scelte.filter((x) => x !== c);
      else if (scelte.length < MAZZO.carte) scelte.push(c);
      disegnaM();
    };
    document.getElementById('salva').onclick = () => { scrivi(CHIAVE_MAZZO, scelte); menu(); };
    document.getElementById('indietro').onclick = menu;
  };
  disegnaM();
}

// La ricerca avversario è finta nella fase 1: dopo qualche secondo arriva sempre il bot.
function ricerca() {
  const seme = (Date.now() & 0x7fffffff) || 1;
  nomeBot = nomeInventato(seme);
  mostra(`<div class="riquadro"><p class="piccolo">Partita</p><h2>Cerco avversario…</h2><div class="rotella"></div></div>`);
  const attesa = 3000 + (seme % 2000);
  setTimeout(() => {
    mostra(`<div class="riquadro vs"><p class="tu">TU</p><h1>VS</h1><p class="lui">${nomeBot}</p><p class="piccolo">bot · ${livello}</p></div>`);
    setTimeout(() => avvia(seme), 1600);
  }, attesa);
}

// mazzo: quello scelto nella home; senza, quello salvato dal menu di prova.
async function avvia(seme, dati = null, mazzo = null) {
  const mazzi = dati ? dati.mazzi : [mazzo || mazzoSalvato(), mazzoBot(livello, seme)];
  /* i livelli delle carte (PR 2b): nel replay quelli della partita; contro il bot quelli della richiesta (il server li
     ha dati alla home) e per il bot i suoi, dal seme, come li calcola il server quando rigioca la partita */
  const livelli = dati ? dati.livelli || null : richiesta && richiesta.livelli ? livelliConBot(richiesta.livelli, livello, seme) : null;
  await precarica([...mazzi[0], ...mazzi[1]]);
  s = nuovaPartita(seme, mazzi, livelli);
  bot = dati ? null : nuovoBot(1, livello, seme ^ 0x5bd1e995);
  replay = dati;
  registro = [];
  vecchie.clear(); eventi = []; scritte = []; accumulo = 0; finita = false; momenti = nuoviMomenti();
  scelta = null; mira = null; trascina = false;
  tut = !dati && ((richiesta && richiesta.tutorial) || (inProva && indirizzo.has('tutorial'))) ? nuovoTutorial() : null;
  if (vista) vista.azzera();
  schermo.hidden = true; pausa.hidden = !!dati; uscita.hidden = true;
  velocita = 1; fermo = false; resaAl = null;
  lato = dati && dati.lato ? dati.lato : 0;
  barra.hidden = !dati; scriviBarra();
  mazzoPartita = mazzi;
}
let mazzoPartita = null;

function avviaReplay(r) { nomeBot = r.nomeBot; livello = r.livello; avvia(r.seme, r); }
// La partita salvata, se è fatta bene (i mazzi possono avere anche le carte solo del bot).
const replaySalvato = () => P.leggiReplay(Object.keys(CARTE));

// I tasti del replay: ferma e riprendi, più svelto (×1, ×2, ×4 e da capo), esci.
function scriviBarra() {
  barra.querySelector('[data-fa="pausa"]').textContent = fermo ? 'Riprendi' : 'Pausa';
  barra.querySelector('[data-fa="veloce"]').textContent = `${velocita}x`;
}
// Uscendo dal replay si torna da dove si è venuti: la home, o il menu del prototipo nelle prove.
function esci() {
  if (!rivedi) return menu();
  P.scrivi(P.CHIAVE_RITORNO, 1);
  location.replace(P.INGRESSO);
}
barra.onclick = (e) => {
  const b = e.target.closest('[data-fa]');
  if (!b || !replay) return;
  if (b.dataset.fa === 'pausa') fermo = !fermo;
  if (b.dataset.fa === 'veloce') velocita = VISTA.replayVelocita[(VISTA.replayVelocita.indexOf(velocita) + 1) % VISTA.replayVelocita.length];
  if (b.dataset.fa === 'esci') return esci();
  scriviBarra();
};

function fine() {
  finita = true;
  // le misure della beta: fin dove è arrivato il tutorial della prima partita
  if (tut && !replay) P.evento('tutorial', { passo: tut.passo, finito: finitoTutorial(tut) ? 1 : 0 });
  // esito e giocatori come li vede il giocatore: lui è il lato 0 anche se in diretta giocava dal lato 1
  const v = visto(), e = v.esito;
  // Si fa festa solo a partita vinta sul campo: Guaita abbattuta o tempo scaduto, non dopo una resa.
  if (vista && e.vince >= 0 && VISTA.festa.motivi.includes(e.motivo)) vista.esulta(v, e.vince);
  /* Il finale (momenti.js): il triplice fischio, le carte che scendono via e, se è caduta la Guaita, saltano anche le
     altre torri di chi ha perso; poi la scritta, con la musichetta di vittoria o sconfitta (nel pareggio niente). */
  const rimaste = e.motivo === 'guaita' ? v.torri.filter((t) => t.viva && t.lato !== e.vince) : [];
  const dopo = finisce(momenti, prima, 'PARTITA FINITA!', rimaste);
  scelta = null; mira = null;
  A.suona('fischio-fine');
  if (e.vince >= 0) setTimeout(() => A.suona(e.vince === 0 ? 'vittoria' : 'sconfitta'), dopo * 1000);
  // La resa non è una giocata: si segna a che passo è arrivata, così il replay finisce dove è finita la partita.
  if (dir) {
    // in diretta: tutte le giocate dal server, il lato per rivederla girata e chi si è arreso
    chiudiDiretta();
    // seed: quello della richiesta, così la home sa che questa è la partita appena finita (il seme lo sceglie il server)
    scrivi(CHIAVE_REPLAY, { seme: s.seme, seed: richiesta.seed, mazzi: mazzoPartita, giocate: dir.giocate, livello, nomeBot, lato,
      ...(dir.resa ? { resa: dir.resa.passo, resaLato: dir.resa.lato } : {}), ...(s.livelli ? { livelli: s.livelli } : {}) });
  } else if (!replay) scrivi(CHIAVE_REPLAY, { seme: s.seme, mazzi: mazzoPartita, giocate: registro, livello, nomeBot, ...(resaAl === null ? {} : { resa: resaAl }), ...(s.livelli ? { livelli: s.livelli } : {}) });
  barra.hidden = true;
  const G = v.giocatori[0];
  const piu = Object.entries(G.carte).sort((a, b) => b[1] - a[1])[0];
  const titolo = e.vince === -1 ? 'PAREGGIO' : e.vince === 0 ? 'HAI VINTO' : 'HAI PERSO';
  const come = { guaita: 'Guaita abbattuta', tempo: 'a fine tempo', golden: 'golden gol ai supplementari', torri: 'torre messa peggio', pari: 'tutto pari', resa: 'resa' }[e.motivo];
  const durata = Math.round(e.durata / PASSI_SECONDO);
  /* Partita chiesta dalla home: l'esito resta nella memoria della scheda e, dopo l'esultanza, si torna alla home, che
     mostra risultato e ricompense. Si sostituisce la pagina, così il tasto indietro non riporta sul campo. */
  if (richiesta && !replay) {
    const r = richiesta;
    P.scrivi(P.CHIAVE_ESITO, { versione: P.VERSIONE, seed: r.seed, esito: e.vince === -1 ? 'pareggio' : e.vince === 0 ? 'vittoria' : 'sconfitta',
      motivo: e.motivo, corone: [e.corone[0], e.corone[1]], durata, cardUsate: { ...G.carte }, ...(dir ? { avversario: nomeBot } : {}) });
    setTimeout(() => {
      // la foto dell'arena a fine festa: la home la mette sfocata dietro il risultato, come nel genere
      const f = vista ? vista.foto(VISTA.fotoFine.largo, VISTA.fotoFine.qualita) : null;
      if (P.fotoValida(f)) P.scrivi(P.CHIAVE_FOTO, f);
      location.replace(r.ritorno);
    }, VISTA.momenti.finale.dura * 1000);
    return;
  }
  setTimeout(() => {
    mostra(`<div class="riquadro"><p class="piccolo">${replay ? 'Replay · ' : ''}contro ${nomeBot}</p><h1 class="${e.vince === 0 ? 'vinto' : ''}">${titolo}</h1>
      <p class="corone"><span class="mie">${e.corone[0]}</span> – <span class="sue">${e.corone[1]}</span></p><p>${come} · ${Math.floor(durata / 60)}:${String(durata % 60).padStart(2, '0')}</p>
      ${piu ? `<p class="piccolo">carta più giocata: ${CARTE[piu[0]].nome} (${piu[1]})</p>` : ''}
      ${rivedi ? '<button id="rivedi" class="grande">Rivedi</button><div class="riga"><button id="menu" class="secondo">Home</button></div>'
    : '<button id="ancora" class="grande">Rigioca</button><div class="riga"><button id="rivedi" class="secondo">Rivedi</button><button id="menu" class="secondo">Menu</button></div>'}</div>`);
    // Arrivati dalla home per rivedere: si può rivedere ancora o tornare alla home, da qui non si gioca.
    if (!rivedi) document.getElementById('ancora').onclick = ricerca;
    document.getElementById('rivedi').onclick = () => { const r = replaySalvato(); if (r) avviaReplay(r); else esci(); };
    document.getElementById('menu').onclick = esci;
  }, VISTA.momenti.finale.dura * 1000);
}

/* La richiesta della home, se c'è ed è fatta bene (src/ponte-tre-torri.js). L'indirizzo di ritorno deve stare su
   questo sito. */
function leggiRichiesta() {
  const r = P.leggi(P.CHIAVE_RICHIESTA);
  if (!r) return null;
  const errori = P.erroriRichiesta(r, giocabili);
  if (errori.length || !/^\/(?!\/)/.test(r.ritorno)) { console.warn('richiesta della home scartata', errori); return null; }
  return r;
}

// ---------- ciclo ----------
/* Alex, 12/12: la partita non si ferma neanche se esci dall'app e ci rientri poco dopo. Quando la pagina non si vede il
   telefono non disegna e il ciclo sta fermo: al ritorno si recupera tutto il tempo passato fuori, in una volta sola,
   e intanto il bot ha giocato. Il tempo si misura con l'orologio del telefono, che va avanti anche quando la pagina
   dorme. Nel replay no: lì si guarda e basta. */
let nascostaDa = null, recupero = 0;
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'hidden') { nascostaDa = Date.now(); return; }
  // in diretta il tempo lo dà il server: al ritorno il telefono è indietro rispetto al turno e recupera da sé
  if (nascostaDa !== null && s && !replay && !dir && s.fase !== 'fine') recupero += Math.max(0, Date.now() - nascostaDa);
  nascostaDa = null;
  // il primo fotogramma dopo il ritorno non conta il tempo fuori una seconda volta
  prima = 0;
});
// I passi persi fuori: di quei passi si tengono solo le torri cadute, colpi e lampi già passati non si mostrano.
function recupera(ora) {
  const quanti = Math.floor(recupero / PASSO_MS);
  recupero = 0;
  for (let i = 0; i < quanti && s.fase !== 'fine'; i++) unPasso(ora);
  eventi = eventi.filter((e) => e.t === 'torre');
  vecchie.clear();
}
function unPasso(ora) {
  for (const u of s.unita) vecchie.set(u.id, [u.x, u.y]);
  if (replay) {
    // la resa della partita vera, al passo in cui è arrivata (in diretta può essersi arreso l'altro)
    if (replay.resa === s.passo) return arrenditi(s, replay.resaLato || 0);
    for (const gg of replay.giocate) if (gg.passo === s.passo) s.giocate.push({ ...gg });
  } else {
    const fatta = pensa(s, bot);
    if (fatta) registro.push({ ...fatta });
  }
  passo(s);
  mostraEventi(s.eventi, ora);
}
// Gli eventi di un passo per la grafica, girati se il giocatore è il lato 1.
function mostraEventi(lista, ora) {
  for (const e0 of lista) {
    const e = lato ? giraEvento(e0) : e0;
    eventi.push(e);
    if (e.t === 'torre') torreCaduta(momenti, e.x, e.y, e.lato, ora);
  }
}

function ciclo(t) {
  requestAnimationFrame(ciclo);
  misure();
  const ora = t / 1000, dt = Math.min(0.25, ora - (prima || ora));
  if (fps) contaFotogramma(ora, ora - (prima || ora));
  prima = ora;
  if (!s || !vista) return;
  if (tut) avanzaTutorial(tut, s, scelta);
  // Il tutorial può tenere ferma la partita: allora non corre neanche il tempo passato fuori dall'app.
  const attende = ferma(tut);
  if (attende) { recupero = 0; accumulo = 0; }
  if (recupero > 0 && !replay && !dir && s.fase !== 'fine') recupera(ora);
  if (dir) passiDiretta(ora, dt);
  else if (s.fase !== 'fine' && schermo.hidden && !attende) {
    // il replay può andare più svelto o stare fermo; la partita vera va sempre al suo passo
    accumulo += dt * 1000 * (replay ? (fermo ? 0 : velocita) : 1);
    while (accumulo >= PASSO_MS && s.fase !== 'fine') { accumulo -= PASSO_MS; unPasso(ora); }
    if (s.fase === 'fine' && !finita) fine();
  }
  const k = s.fase === 'fine' ? 1 : Math.min(1, accumulo / PASSO_MS);
  const vere = new Map();
  for (const u of s.unita) { const v = vecchie.get(u.id); vere.set(u.id, v ? [v[0] + (u.x - v[0]) * k, v[1] + (u.y - v[1]) * k] : [u.x, u.y]); }
  // la grafica vede il campo dal lato del giocatore: stato e posizioni girati se è il lato 1
  const v = visto(), pos = lato ? giraPosizioni(vere) : vere;
  // Gli eventi si svuotano prima di mostrarli: se uno fa inciampare la vista, non si ripete a ogni fotogramma.
  const daMostrare = eventi;
  eventi = [];
  suoniDi(daMostrare);
  vista.aggiorna(v, pos, daMostrare, ora, dt, scelta, mira);
  for (const nome of seguiMomenti(momenti, s, ora)) A.suona(nome);
  for (const id of saltano(momenti, ora)) { const t = v.torri.find((w) => w.id === id); vista.butta(id, t.nome, t.lato, ora); A.suona('crollo'); }
  while (scritte.length && ora - scritte[0].da > 3) scritte.shift();
  disegna(g, L, v, vista, pos, ora, scelta, nomeBot, scritte, !!replay, mira, momenti);
  if (tut) disegnaTutorial(g, L, v, vista, tut, ora);
}

/* I suoni di quello che si vede (src/suoni.js): chi entra in campo, i colpi (da vicino, da lontano, sulle torri), le
   cure, le azioni e le torri che cadono. Quello che fa l'avversario si sente più piano. Solo grafica: la partita non
   ne sa niente. Dopo il tempo passato fuori dall'app restano solo le torri cadute, come per la grafica. */
function suoniDi(lista) {
  const mio = (id) => { const u = s.unita.find((w) => w.id === id) || s.torri.find((w) => w.id === id); return !u || u.lato === lato; };
  const piano = (id) => (mio(id) ? 1 : SUONI.avversario);
  for (const e of lista) {
    if (e.t === 'entra') A.suona('schiera', piano(e.id));
    else if (e.t === 'colpo') A.suona(s.torri.some((t) => t.id === e.a) ? 'torre' : e.lontano ? 'freccia' : 'colpo', piano(e.da));
    else if (e.t === 'torre') A.suona('crollo');
    else if (e.t === 'cura') A.suona('cura', piano(e.id));
    else if (AZIONI[e.t]) A.suona('torre');
  }
}

// ---------- dita ----------
const punto = (e) => { const r = tela.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
// Il punto del campo sotto (x, y), o null se è fuori dal campo o sotto le barre.
function casella(x, y) {
  if (!vista || y < L.alto || y > L.h - L.basso) return null;
  const c = vista.suCampo(x, y);
  return c && c[0] >= 0 && c[0] <= CAMPO.largo && c[1] >= 0 && c[1] <= CAMPO.lungo ? c : null;
}
const valida = (c) => !!c && !!scelta && (CARTE[scelta].azione || zonaValida(visto(), 0, c[0], c[1]));
/* Dove cade davvero la carta scelta (Alex, 18/12, come nel genere): un'unità oltre la linea va sulla linea, nella
   colonna del dito (puntoValido); un'azione dove si tocca. */
const dove = (c) => (!c || !scelta ? c : CARTE[scelta].azione ? c : puntoValido(visto(), 0, c[0], c[1], scelta) || c);
function prova(c) {
  if (dir) return provaDiretta(c);
  if (c && !controlla(s, 0, scelta, c[0], c[1])) {
    const fatta = giocata(s, 0, scelta, c[0], c[1]);
    if (fatta) {
      registro.push({ ...fatta });
      // come nel genere, il nome della carta appena messa resta un momento sopra il punto
      scritte.push({ x: c[0], y: c[1], testo: CARTE[scelta].nome.toUpperCase(), sotto: ruolo(scelta), costo: costo(scelta), colore: COLORI.bianco, da: prima, dura: VISTA.nomeCarta.dura, fermo: true });
    }
    scelta = null;
  }
  mira = null;
}
// Il punto mirato sta un po' sopra il dito, così si vede dove cade.
const SOPRA = 28;

tela.addEventListener('pointerdown', (e) => {
  if (!s || s.fase === 'fine' || replay || !schermo.hidden) return;
  // il fumetto che si chiude toccando prende il tocco tutto per sé
  if (tut && tocco(tut, s)) return;
  const [x, y] = punto(e);
  const c = cartaSotto(L, visto(), x, y);
  // in diretta una carta appena mandata al server resta in mano finché non si esegue: non si rigioca
  if (c && dir && dir.inviate.some((i) => i.carta === c)) return;
  if (c) { scelta = scelta === c ? null : c; trascina = !!scelta; A.suona('tocco'); tela.setPointerCapture(e.pointerId); return; }
  if (scelta) prova(dove(casella(x, y)));
});
tela.addEventListener('pointermove', (e) => {
  if (!trascina || !scelta) return;
  const [x, y] = punto(e);
  const c = dove(casella(x, y - SOPRA));
  mira = c ? [c[0], c[1], valida(c)] : null;
});
tela.addEventListener('pointerup', (e) => {
  if (!trascina) return;
  trascina = false;
  const [x, y] = punto(e);
  const c = dove(casella(x, y - SOPRA));
  if (c) prova(c); else mira = null;
});
/* Alex, 12/12: il tasto per arrendersi non c'è (non c'è nel video). C'è il tasto della pausa, che però non ferma la
   partita: apre un riquadro da cui si continua o si esce, e uscire vale come una sconfitta (si perdono le coppe di
   una partita persa, mai sotto zero). Sotto il riquadro la partita va avanti. */
function resaOra() {
  if (!s || s.fase === 'fine' || replay) return;
  uscita.hidden = true;
  // in diretta la resa la decide il server, che la manda a tutti e due; senza rete si perde subito
  if (dir && dir.ws && dir.ws.readyState === 1) return dir.ws.send(JSON.stringify({ t: 'resa' }));
  if (dir) return perdiDiretta();
  resaAl = s.passo; arrenditi(s, 0); fine();
}
pausa.onclick = () => {
  if (!s || s.fase === 'fine' || replay) return;
  const perdi = Math.min(HOME_NUOVA.coppe.sconfitta, richiesta && richiesta.giocatore ? richiesta.giocatore.coppe : HOME_NUOVA.coppe.sconfitta);
  document.getElementById('esci-testo').textContent = perdi > 0
    ? `Se esci adesso vale come una partita persa: perdi ${perdi} coppe.` : 'Se esci adesso vale come una partita persa.';
  uscita.hidden = false;
};
uscita.onclick = (e) => {
  const b = e.target.closest('button');
  if (b && b.dataset.fa === 'esci') resaOra();
  else if (b || e.target === uscita) uscita.hidden = true;
};

// ---------- partita in diretta ----------
/* Contro una persona (richiesta.diretta, fase 4): la partita la fa girare la stanza sul server (server/src/stanza.js).
   Il telefono si collega, entra con nome e mazzo e al «via» rifà da sé la partita (sim/segui.js), senza mai andare
   oltre il turno del server. Le giocate vanno al server, che le controlla e le rimanda a tutti e due col passo in cui
   si eseguono. Se cade la rete il telefono si ricollega con la sua chiave; dopo DIRETTA.assenza fuori ha perso. */
function avviaDiretta() {
  dir = { url: richiesta.diretta.server || DIRETTA.indirizzo, stanza: richiesta.diretta.stanza, ws: null, f: null, lato: 0, chiave: null,
    numero: 0, inviate: [], giocate: [], resa: null, fine: null, uguale: null, chiuso: false, fuoriDa: null, partita: false };
  // la sfida a un amico aspetta lui, fino a DIRETTA.attesa (lo decide la stanza), mai il bot
  dir.amico = !!richiesta.diretta.amico;
  mostra(`<div class="riquadro"><p class="piccolo">${dir.amico ? 'Sfida a un amico' : 'Partita'}</p><h2>${dir.amico ? 'Aspetto il tuo amico…' : 'Aspetto l\'avversario…'}</h2><div class="rotella"></div>
    ${dir.amico ? '<button id="a-casa" class="secondo">Annulla</button>' : ''}</div>`);
  // Annulla: la stanza si chiude, così chi apre il link dopo trova la sfida scaduta
  if (dir.amico) document.getElementById('a-casa').onclick = () => {
    dir.chiuso = true;
    if (dir.ws) { try { if (dir.ws.readyState === 1) dir.ws.send(JSON.stringify({ t: 'annulla' })); } catch { /* già chiusa */ } dir.ws.close(); }
    location.replace(richiesta.ritorno);
  };
  else dir.timer = setTimeout(senzaAvversario, DIRETTA.partenza);
  collega();
}

/* L'avversario trovato dalla sala non arriva nella stanza (ha chiuso l'app, rete persa) o il server non risponde:
   invece di lasciare il giocatore ad aspettare si gioca col bot della richiesta, contro lo stesso nome. */
function senzaAvversario() {
  if (!dir || dir.f) return;
  if (dir.amico) return amicoNonArriva();
  dir.chiuso = true;
  clearTimeout(dir.timer);
  if (dir.ws) try { dir.ws.close(1000, 'bot'); } catch { /* già chiusa */ }
  dir = null;
  avvia(richiesta.seed, null, richiesta.mazzo.slice());
}

function collega() {
  // dir sparisce se si è passati al bot
  if (!dir || dir.chiuso) return;
  let ws;
  try { ws = new WebSocket(`${dir.url}/stanza/${dir.stanza}`); } catch { return cadutaRete(); }
  dir.ws = ws;
  // chi ha aperto il link di una sfida è un ospite: entra solo se l'amico lo sta aspettando
  // il numero della partita dato dal server delle coppe, per la classifica generale: a fine partita la stanza manda lì il risultato
  ws.onopen = () => ws.send(JSON.stringify({ t: 'entra', v: DIRETTA.versione, nome: richiesta.giocatore.nome, mazzo: richiesta.mazzo,
    ...(typeof richiesta.diretta.partita === 'string' ? { partita: richiesta.diretta.partita } : {}),
    ...(dir.chiave ? { chiave: dir.chiave } : richiesta.diretta.ospite ? { ospite: true } : {}) }));
  ws.onmessage = (e) => {
    let m = null;
    try { m = JSON.parse(e.data); } catch { m = null; }
    if (m && dir && dir.ws === ws) dalServer(m);
  };
  ws.onclose = () => { if (dir && dir.ws === ws) { dir.ws = null; if (!finita) P.evento('disconnesso', { passo: s ? s.passo : 0 }); cadutaRete(); } };
}

// la rete è caduta (o il server non risponde): si riprova fra poco, finché non è passato troppo tempo
function cadutaRete() {
  if (dir.chiuso) return;
  if (dir.fuoriDa === null) dir.fuoriDa = Date.now();
  if (Date.now() - dir.fuoriDa > DIRETTA.assenza) return perdiDiretta();
  setTimeout(collega, DIRETTA.riprova);
}

function dalServer(m) {
  if (m.t === 'attesa') {
    dir.chiave = m.chiave; dir.fuoriDa = null;
    // la stanza ha ricominciato da capo mentre si era fuori: la partita è persa
    if (dir.f) perdiDiretta();
  } else if (m.t === 'via') viaDiretta(m);
  else if (m.t === 'turno' && dir.f) {
    turno(dir.f, m);
    dir.giocate.push(...(m.giocate || []));
    if (m.resa) dir.resa = m.resa;
    // le mie giocate arrivate dal server non sono più in attesa
    for (const gg of m.giocate || []) {
      const i = gg.giocatore === dir.lato ? dir.inviate.findIndex((x) => x.carta === gg.idCard) : -1;
      if (i >= 0) dir.inviate.splice(i, 1);
    }
  } else if (m.t === 'no') dir.inviate = dir.inviate.filter((x) => x.n !== m.n);
  else if (m.t === 'fine') { dir.fine = m; controllaImpronta(); }
  else if (m.t === 'assente' || m.t === 'rientrato') {
    scritte.push({ x: CAMPO.largo / 2, y: CAMPO.lungo / 2, testo: m.t === 'assente' ? `${nomeBot.toUpperCase()} È USCITO` : `${nomeBot.toUpperCase()} È TORNATO`,
      colore: COLORI.bianco, da: prima, dura: VISTA.nomeCarta.dura, fermo: true });
  } else if (m.t === 'errore') {
    if (dir.f) { dir.chiuso = true; return perdiDiretta(); }
    if (m.perche === 'scaduta') return amicoNonArriva(true);
    senzaAvversario();
  }
}

// nella sfida a un amico non c'è bot: se non arriva (o non si raggiunge il server) lo si dice, e si torna alla home
function amicoNonArriva(scaduta = false) {
  dir.chiuso = true;
  if (dir.ws) try { dir.ws.close(1000, 'nessuno'); } catch { /* già chiusa */ }
  // scaduta: chi ha aperto il link arriva tardi, o chi l'ha mandato ha annullato
  mostra(scaduta ? `<div class="riquadro"><h2>Sfida scaduta</h2><p>Chi ti ha sfidato non ti sta più aspettando. Chiedigli un link nuovo.</p><button id="a-casa" class="grande">Home</button></div>`
    : `<div class="riquadro"><h2>L'amico non è arrivato</h2><p>Mandagli di nuovo il link quando può giocare.</p><button id="a-casa" class="grande">Home</button></div>`);
  document.getElementById('a-casa').onclick = () => location.replace(richiesta.ritorno);
}

// il via (anche per chi rientra: tutta la partita da capo fin qui, poi si continua da dove si è)
async function viaDiretta(m) {
  const primo = !dir.f;
  clearTimeout(dir.timer);
  dir.chiave = m.chiave; dir.fuoriDa = null; dir.lato = m.lato;
  dir.f = segui(m);
  dir.giocate = (m.giocate || []).slice(); dir.resa = m.resa || null; dir.inviate = [];
  nomeBot = pulito(m.nomi[1 - m.lato]);
  mazzoPartita = m.mazzi;
  if (primo) await precarica([...m.mazzi[0], ...m.mazzi[1]]);
  s = dir.f.s; lato = dir.lato; bot = null; replay = null; registro = []; tut = null;
  vecchie.clear(); eventi = []; accumulo = 0;
  if (dir.partita) return;
  // la prima volta: la partita compare
  dir.partita = true;
  finita = false; scelta = null; mira = null; trascina = false; momenti = nuoviMomenti();
  if (vista) vista.azzera();
  schermo.hidden = true; pausa.hidden = false; uscita.hidden = true; barra.hidden = true;
}

/* Il tempo in diretta: un passo ogni PASSO_MS, mai oltre il turno del server. Se il telefono è rimasto indietro (pagina
   nascosta, telefono lento) fa in una volta i passi mancanti e delle cose passate tiene solo le torri cadute. */
function passiDiretta(ora, dt) {
  const f = dir.f;
  if (!f || s !== f.s) return;
  if (s.fase !== 'fine' && ritardo(f) > DIRETTA.recupera) {
    while (ritardo(f) > DIRETTA.turno && s.fase !== 'fine') unPassoDiretta(ora);
    eventi = eventi.filter((e) => e.t === 'torre');
    vecchie.clear(); accumulo = 0;
  }
  accumulo += dt * 1000;
  while (accumulo >= PASSO_MS && s.passo < f.fino && s.fase !== 'fine') { accumulo -= PASSO_MS; unPassoDiretta(ora); }
  // fermi al turno il tempo non si accumula, se no al turno dopo si correrebbe. La resa vale anche lì
  if (s.passo >= f.fino) accumulo = Math.min(accumulo, PASSO_MS);
  avanzaFino(f, s.passo);
  if (s.fase === 'fine' && !finita) fine();
}
function unPassoDiretta(ora) {
  for (const u of s.unita) vecchie.set(u.id, [u.x, u.y]);
  mostraEventi(avanzaFino(dir.f, s.passo + 1), ora);
}

// il fiato delle carte mandate al server e non ancora eseguite
const inAttesa = () => dir.inviate.reduce((a, i) => a + costo(i.carta), 0);
// una giocata in diretta: si controlla qui (coordinate vere, non girate) e si manda al server, che la rimanda a tutti
function provaDiretta(c) {
  if (c) {
    const x = c[0] | 0, y = (lato ? giraY(c[1]) : c[1]) | 0, ws = dir.ws;
    if (!controlla(s, lato, scelta, x, y) && fiato(s, lato) - inAttesa() >= costo(scelta) && ws && ws.readyState === 1) {
      const n = dir.numero++;
      ws.send(JSON.stringify({ t: 'gioca', n, carta: scelta, x, y }));
      dir.inviate.push({ n, carta: scelta });
      scritte.push({ x: c[0], y: c[1], testo: CARTE[scelta].nome.toUpperCase(), sotto: ruolo(scelta), costo: costo(scelta), colore: COLORI.bianco, da: prima, dura: VISTA.nomeCarta.dura, fermo: true });
      scelta = null;
    }
  }
  mira = null;
}

// persa senza il server (rete assente da troppo, stanza ricominciata): la partita finisce qui come una resa
function perdiDiretta() {
  if (!dir.f) return senzaAvversario();
  dir.chiuso = true;
  if (s.fase === 'fine') return;
  dir.resa = { lato, passo: s.passo };
  arrenditi(s, lato);
}

// a fine partita la rete non serve più
function chiudiDiretta() {
  dir.chiuso = true;
  controllaImpronta();
  if (dir.ws) try { dir.ws.close(1000, 'finita'); } catch { /* già chiusa */ }
}

/* L'impronta del server e quella del telefono devono essere uguali: se no il telefono ha visto un'altra partita. Non
   dovrebbe succedere mai: si segna come errore (vale l'esito del server, che la home riceve comunque da qui). */
function controllaImpronta() {
  if (!dir.fine || !dir.f || dir.f.s.fase !== 'fine' || dir.uguale !== null) return;
  dir.uguale = improntaStato(dir.f.s) === dir.fine.impronta;
  if (!dir.uguale) console.error('partita in diretta: la partita del telefono è diversa da quella del server', dir.fine.esito);
}

// ---------- avvio ----------
// il carattere delle cifre della vita delle torri si usa solo nella tela: va chiesto, se no non si carica
/* Dentro Fantatitano (fantatitano.site/gioco/) la partita si apre solo se la home ha già visto che chi gioca è il
   proprietario dell'app (P.CHIAVE_RISERVATO, Alex 16/12): se no si torna alla home, che controlla l'accesso. */
const chiusa = location.pathname.startsWith(HOME_NUOVA.riservato.percorso) && window.__nuovaProprietario !== true && !P.leggi(P.CHIAVE_RISERVATO);
if (chiusa) location.replace(P.INGRESSO);
if (!chiusa) Promise.all([document.fonts.load('20px "Lilita One"').catch(() => null), document.fonts.ready]).then(async () => {
  // Senza richiesta non si gioca da qui: si entra dalla home, prima ancora di caricare il 3D. Il menu del prototipo
  // resta per le prove, con «?prova» nell'indirizzo.
  richiesta = rivedi ? null : leggiRichiesta();
  if (rivedi ? !replaySalvato() : !richiesta && !inProva) return location.replace(P.INGRESSO);
  mostra(`<div class="riquadro"><img src="../img/logo-fantatitano.png" alt="Fantatitano" class="logo"><h1>Tre Torri</h1><p class="piccolo">Carico…</p></div>`);
  try {
    // Torri, rocce, animazioni e oggetti prima della scena: la scena monta l'arena appena nasce.
    precaricaRitratti(Object.keys(CARTE));
    await Promise.all([caricaArena('', true), caricaAnimazioni(), caricaOggetti()]);
    vista = creaVista(tela3d);
  } catch (e) {
    mostra(`<div class="riquadro"><h2>Il 3D non parte</h2><p>Questo telefono o browser non riesce a disegnare la partita in 3D (WebGL).</p></div>`);
    console.warn(e);
    return;
  }
  misura = '';
  misure();
  requestAnimationFrame(ciclo);
  if (rivedi) return avviaReplay(replaySalvato());
  if (!richiesta) return menu();
  // Tornati qui a partita già finita (pagina ricaricata): l'esito c'è già, si va alla home.
  const gia = P.leggi(P.CHIAVE_ESITO);
  if (gia && gia.seed === richiesta.seed) return location.replace(richiesta.ritorno);
  // Dalla home: niente menu, niente seconda scelta del livello, niente seconda ricerca. Si parte subito.
  livello = richiesta.livelloBot;
  nomeBot = richiesta.avversario.nome.replace(/[&<>"']/g, '');
  if (richiesta.diretta) return avviaDiretta();
  avvia(richiesta.seed, null, richiesta.mazzo.slice());
});

// In prova: accesso allo stato per gli script di controllo.
window.treTorri = { tutorial: () => (tut ? quale(tut) : null), stato: () => s, visto: () => (s ? visto() : null), lato: () => lato,
  diretta: () => (dir ? { lato: dir.lato, uguale: dir.uguale, fine: !!dir.fine, collegato: !!dir.ws && dir.ws.readyState === 1, giocate: dir.giocate.length } : null),
  chiudiRete: () => dir && dir.ws && dir.ws.close(),
  // il dito finto delle prove in diretta: una carta unità che si può pagare, messa nel punto (x, y) del campo visto
  provaDito: (x, y) => {
    if (!s || s.fase === 'fine' || !dir) return false;
    const c = visto().giocatori[0].mano.find((k) => !CARTE[k].azione && costo(k) <= fiato(s, lato) - inAttesa() && !dir.inviate.some((i) => i.carta === k));
    if (!c) return false;
    const n = dir.numero;
    scelta = c; prova([x, y]); scelta = null;
    return dir.numero > n;
  }, vista: () => vista, registro: () => registro, livello: () => livello, nomeBot: () => nomeBot, senzaFigura, VISTA };

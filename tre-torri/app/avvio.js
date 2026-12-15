/* Il prototipo di Tre Torri (fase 1): menu, mazzo, ricerca avversario finta, VS, partita contro il bot, risultato e
   replay. La simulazione va a passi fissi da 50 ms; la grafica disegna a ogni fotogramma a metà tra due passi.
   Il giocatore è sempre il lato 0, in basso. */
import { CARTE, PASSO_MS, MAZZO, MAZZO_INIZIALE, VISTA, CAMPO, PASSI_SECONDO } from '../sim/config.js';
import { nuovaPartita, passo, giocata, controlla, arrenditi, costo, zonaValida } from '../sim/partita.js';
import { nuovoBot, pensa, mazzoBot } from '../sim/bot.js';
import { generatore } from '../sim/casuale.js';
import { creaVista } from '../grafica/vista.js';
import { caricaAnimazioni, caricaOggetti, precarica } from '../grafica/personaggi.js';
import { caricaArena } from '../grafica/arena.js';
import { impagina, disegna, cartaSotto, COLORI, urlRitratto, precaricaRitratti, senzaFigura, ruolo } from './hud.js';
import { nuovoTutorial, avanzaTutorial, disegnaTutorial, ferma, tocco, quale } from './tutorial.js';
import * as P from '../../src/ponte-tre-torri.js';
import { HOME_NUOVA } from '../../src/config.js';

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
const vecchie = new Map();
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
  await precarica([...mazzi[0], ...mazzi[1]]);
  s = nuovaPartita(seme, mazzi);
  bot = dati ? null : nuovoBot(1, livello, seme ^ 0x5bd1e995);
  replay = dati;
  registro = [];
  vecchie.clear(); eventi = []; scritte = []; accumulo = 0; finita = false;
  scelta = null; mira = null; trascina = false;
  tut = !dati && ((richiesta && richiesta.tutorial) || (inProva && indirizzo.has('tutorial'))) ? nuovoTutorial() : null;
  if (vista) vista.azzera();
  schermo.hidden = true; pausa.hidden = !!dati; uscita.hidden = true;
  velocita = 1; fermo = false; resaAl = null;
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
  const e = s.esito;
  // Si fa festa solo a partita vinta sul campo: Guaita abbattuta o tempo scaduto, non dopo una resa.
  if (vista && e.vince >= 0 && VISTA.festa.motivi.includes(e.motivo)) vista.esulta(s, e.vince);
  // La resa non è una giocata: si segna a che passo è arrivata, così il replay finisce dove è finita la partita.
  if (!replay) scrivi(CHIAVE_REPLAY, { seme: s.seme, mazzi: mazzoPartita, giocate: registro, livello, nomeBot, ...(resaAl === null ? {} : { resa: resaAl }) });
  barra.hidden = true;
  const G = s.giocatori[0];
  const piu = Object.entries(G.carte).sort((a, b) => b[1] - a[1])[0];
  const titolo = e.vince === -1 ? 'PAREGGIO' : e.vince === 0 ? 'HAI VINTO' : 'HAI PERSO';
  const come = { guaita: 'Guaita abbattuta', tempo: 'a fine tempo', golden: 'golden gol ai supplementari', torri: 'torre messa peggio', pari: 'tutto pari', resa: 'resa' }[e.motivo];
  const durata = Math.round(e.durata / PASSI_SECONDO);
  /* Partita chiesta dalla home: l'esito resta nella memoria della scheda e, dopo l'esultanza, si torna alla home, che
     mostra risultato e ricompense. Si sostituisce la pagina, così il tasto indietro non riporta sul campo. */
  if (richiesta && !replay) {
    const r = richiesta;
    P.scrivi(P.CHIAVE_ESITO, { versione: P.VERSIONE, seed: r.seed, esito: e.vince === -1 ? 'pareggio' : e.vince === 0 ? 'vittoria' : 'sconfitta',
      motivo: e.motivo, corone: [e.corone[0], e.corone[1]], durata, cardUsate: { ...G.carte } });
    setTimeout(() => {
      // la foto dell'arena a fine festa: la home la mette sfocata dietro il risultato, come nel genere
      const f = vista ? vista.foto(VISTA.fotoFine.largo, VISTA.fotoFine.qualita) : null;
      if (P.fotoValida(f)) P.scrivi(P.CHIAVE_FOTO, f);
      location.replace(r.ritorno);
    }, VISTA.esultaFine * 1000);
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
  }, VISTA.esultaFine * 1000);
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
  if (nascostaDa !== null && s && !replay && s.fase !== 'fine') recupero += Math.max(0, Date.now() - nascostaDa);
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
    // la resa della partita vera, al passo in cui è arrivata
    if (replay.resa === s.passo) return arrenditi(s, 0);
    for (const gg of replay.giocate) if (gg.passo === s.passo) s.giocate.push({ ...gg });
  } else {
    const fatta = pensa(s, bot);
    if (fatta) registro.push({ ...fatta });
  }
  passo(s);
  for (const e of s.eventi) {
    eventi.push(e);
    if (e.t === 'torre') scritte.push({ x: e.x, y: e.y, testo: 'TORRE GIÙ!', colore: e.lato === 0 ? COLORI.suo : COLORI.mio, da: ora, dura: 1.6 });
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
  if (recupero > 0 && !replay && s.fase !== 'fine') recupera(ora);
  if (s.fase !== 'fine' && schermo.hidden && !attende) {
    // il replay può andare più svelto o stare fermo; la partita vera va sempre al suo passo
    accumulo += dt * 1000 * (replay ? (fermo ? 0 : velocita) : 1);
    while (accumulo >= PASSO_MS && s.fase !== 'fine') { accumulo -= PASSO_MS; unPasso(ora); }
    if (s.fase === 'fine' && !finita) fine();
  }
  const k = s.fase === 'fine' ? 1 : Math.min(1, accumulo / PASSO_MS);
  const pos = new Map();
  for (const u of s.unita) { const v = vecchie.get(u.id); pos.set(u.id, v ? [v[0] + (u.x - v[0]) * k, v[1] + (u.y - v[1]) * k] : [u.x, u.y]); }
  // Gli eventi si svuotano prima di mostrarli: se uno fa inciampare la vista, non si ripete a ogni fotogramma.
  const daMostrare = eventi;
  eventi = [];
  vista.aggiorna(s, pos, daMostrare, ora, dt, scelta, mira);
  while (scritte.length && ora - scritte[0].da > 3) scritte.shift();
  disegna(g, L, s, vista, pos, ora, scelta, nomeBot, scritte, !!replay, mira);
  if (tut) disegnaTutorial(g, L, s, vista, tut, ora);
}

// ---------- dita ----------
const punto = (e) => { const r = tela.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
// Il punto del campo sotto (x, y), o null se è fuori dal campo o sotto le barre.
function casella(x, y) {
  if (!vista || y < L.alto || y > L.h - L.basso) return null;
  const c = vista.suCampo(x, y);
  return c && c[0] >= 0 && c[0] <= CAMPO.largo && c[1] >= 0 && c[1] <= CAMPO.lungo ? c : null;
}
const valida = (c) => !!c && !!scelta && (CARTE[scelta].azione || zonaValida(s, 0, c[0], c[1]));
function prova(c) {
  if (c && !controlla(s, 0, scelta, c[0], c[1])) {
    const fatta = giocata(s, 0, scelta, c[0], c[1]);
    if (fatta) {
      registro.push({ ...fatta });
      // come nel genere, il nome della carta appena messa resta un momento sopra il punto
      scritte.push({ x: c[0], y: c[1], testo: CARTE[scelta].nome.toUpperCase(), sotto: ruolo(scelta), colore: COLORI.bianco, da: prima, dura: VISTA.nomeCarta.dura, fermo: true });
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
  const c = cartaSotto(L, s, x, y);
  if (c) { scelta = scelta === c ? null : c; trascina = !!scelta; tela.setPointerCapture(e.pointerId); return; }
  if (scelta) prova(casella(x, y));
});
tela.addEventListener('pointermove', (e) => {
  if (!trascina || !scelta) return;
  const [x, y] = punto(e);
  const c = casella(x, y - SOPRA);
  mira = c ? [c[0], c[1], valida(c)] : null;
});
tela.addEventListener('pointerup', (e) => {
  if (!trascina) return;
  trascina = false;
  const [x, y] = punto(e);
  const c = casella(x, y - SOPRA);
  if (c) prova(c); else mira = null;
});
/* Alex, 12/12: il tasto per arrendersi non c'è (non c'è nel video). C'è il tasto della pausa, che però non ferma la
   partita: apre un riquadro da cui si continua o si esce, e uscire vale come una sconfitta (si perdono le coppe di
   una partita persa, mai sotto zero). Sotto il riquadro la partita va avanti. */
function resaOra() { if (s && s.fase !== 'fine' && !replay) { uscita.hidden = true; resaAl = s.passo; arrenditi(s, 0); fine(); } }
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

// ---------- avvio ----------
// il carattere delle cifre della vita delle torri si usa solo nella tela: va chiesto, se no non si carica
Promise.all([document.fonts.load('20px "Lilita One"').catch(() => null), document.fonts.ready]).then(async () => {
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
  avvia(richiesta.seed, null, richiesta.mazzo.slice());
});

// In prova: accesso allo stato per gli script di controllo.
window.treTorri = { tutorial: () => (tut ? quale(tut) : null), stato: () => s, vista: () => vista, registro: () => registro, livello: () => livello, nomeBot: () => nomeBot, senzaFigura, VISTA };

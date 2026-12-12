/* La schermata d'ingresso della home nuova (Alex, 12/12/2026): la prima cosa che si vede aprendo /nuova/.
   Sullo schema dell'esempio di Alex: lo schermo diviso in due da un fulmine, metà blu e metà rossa, in alto «FTG» bianco
   e «27» oro con lo stemma, al centro Tito con la fascia da capitano, ai lati dieci personaggini dell'app (cinque per
   parte, senza nome) e in basso la coppa. Un tocco dovunque fa entrare nella home.
   I personaggini sono quelli dei giocatori che hanno detto sì a comparire nel gioco: si caricano dal loro archivio
   dell'app e non stanno in questo progetto, così se uno ritira il consenso basta togliere il suo file da lì.
   Il disegno è una tavola di 430×932 punti (assets/arrivo/ingresso-verticale/composizione.html) che si rimpicciolisce
   per stare intera nello schermo; i fondi blu e rosso escono dalla tavola e coprono anche i bordi dei telefoni più larghi
   o più lunghi. «Tocca per entrare» è testo vero fuori dalla tavola, così resta leggibile a ogni misura.
   Nelle prove automatiche (browser comandato da programma) non compare, a meno di chiederla con ?ingresso=1. */
import { HOME_NUOVA as H } from '../../config.js';
import { T } from './testi.js';
import { margineSu } from './altezza.js';

// i dieci personaggini: cinque nella metà blu (a sinistra) e cinque nella rossa; il posto di ognuno è nello stile
const ARCHIVIO = 'https://nskgzpbcssnpfuxmbepa.supabase.co/storage/v1/object/public/personaggi/giocatori/';
const BLU = ['academy_11', 'lafiorita_22', 'academy_5', 'trepenne_8', 'fiorentino_14'];
const ROSSI = ['domagnano_9', 'juvenes_2', 'domagnano_5', 'sangiovanni_8', 'folgore_21'];
// se l'archivio non risponde il personaggino non compare, senza lasciare l'icona dell'immagine rotta
const figura = (id, lato, i) => `<img class="pg ${lato} p${i + 1}" src="${ARCHIVIO}${id}.webp" alt="" decoding="async" onerror="this.remove()">`;

// il fulmine che divide le due metà: la stessa linea fa da bordo alla metà rossa (stile.css, .iN-rosso)
const LINEA = '250,110 204,230 246,330 196,470 236,560 215,700';
const FULMINE = `<svg class="iN-lampo" viewBox="0 0 430 932" width="430" height="932" aria-hidden="true"><defs>
  <filter id="iN-g" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="7"/></filter>
  <filter id="iN-g2" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="2"/></filter></defs>
  <polyline points="${LINEA}" fill="none" stroke="#9fd2ff" stroke-width="34" filter="url(#iN-g)"/>
  <polyline points="${LINEA}" fill="none" stroke="#fff" stroke-width="12" filter="url(#iN-g2)"/>
  <polyline points="${LINEA}" fill="none" stroke="#fff" stroke-width="5"/>
  <polyline points="204,230 176,262 160,300" fill="none" stroke="#fff" stroke-width="2" opacity=".8"/>
  <polyline points="246,330 274,372 280,410" fill="none" stroke="#fff" stroke-width="2" opacity=".8"/>
  <polyline points="196,470 170,500" fill="none" stroke="#fff" stroke-width="1.6" opacity=".7"/></svg>`;

// salta: nelle prove automatiche la home parte subito, come prima
const salta = () => navigator.webdriver && !/[?&]ingresso=1/.test(location.search);

/** Mette la schermata d'ingresso sopra la home appena nata; al tocco sfuma ed esce dalla pagina. */
export function ingresso() {
  if (salta()) return;
  document.body.insertAdjacentHTML('beforeend', `<div id="ingressoN" role="button" tabindex="0" aria-label="${T.ingresso.tocca}">
    <div class="iN-tavola">
      <div class="iN-blu"></div><div class="iN-rosso"></div><div class="iN-stadio"></div><div class="iN-raggi"></div>
      ${FULMINE}
      <img class="iN-tito" src="img/braccia.webp" alt="${T.ingresso.tito}">
      <span class="iN-fascia">${T.ingresso.capitano}</span>
      <span class="iN-ftg" aria-hidden="true">FTG</span><span class="iN-anno" aria-hidden="true">27</span>
      <img class="iN-stemma" src="img/logo-fantatitano.png" alt="">
      <div class="iN-alone"></div>
      <img class="iN-schizzi sa" src="img/nuova/schizzi.webp" alt=""><img class="iN-schizzi sb" src="img/nuova/schizzi.webp" alt="">
      ${BLU.map((id, i) => figura(id, 'bl', i)).join('')}${ROSSI.map((id, i) => figura(id, 'rs', i)).join('')}
      <img class="iN-coppa" src="img/nuova/coppa.webp" alt="${T.ingresso.coppa}">
    </div>
    <div class="iN-scuro"></div>
    <p class="iN-tocca">${T.ingresso.tocca}</p></div>`);
  const radice = document.getElementById('ingressoN');
  const tavola = radice.firstElementChild;
  for (const [k, v] of [['--iN-entra', H.ingresso.entra + 'ms'], ['--iN-esce', H.ingresso.esce + 'ms'], ['--iN-pulsa', H.ingresso.pulsa + 's']]) radice.style.setProperty(k, v);
  radice.focus({ preventScroll: true });

  // la tavola si rimpicciolisce per stare intera; le misure si rileggono a ogni fotogramma (girando l'iPhone arrivano tardi).
  // In alto si lascia libera la barra di stato (ora, batteria), meno lo spazio vuoto che la tavola ha già sopra «FTG».
  let misura = '';
  (function adatta() {
    if (!radice.isConnected) return;
    const w = radice.clientWidth, h = radice.clientHeight, [lw, la] = H.ingresso.tavola;
    const su = Math.max(0, margineSu() - H.ingresso.sottoBarra);
    if (`${w}x${h}x${su}` !== misura) {
      misura = `${w}x${h}x${su}`;
      const s = Math.min(w / lw, (h - su) / la);
      tavola.style.transform = `translate(${(w - lw * s) / 2}px,${su + (h - su - la * s) / 2}px) scale(${s})`;
    }
    requestAnimationFrame(adatta);
  })();

  // al tocco (o Invio, Spazio) la schermata sfuma e poi esce dalla pagina
  const entra = (e) => {
    if (e.type === 'keydown' && e.key !== 'Enter' && e.key !== ' ') return;
    e.preventDefault();
    radice.removeEventListener('click', entra); radice.removeEventListener('keydown', entra);
    radice.classList.add('esce');
    setTimeout(() => radice.remove(), H.ingresso.esce);
  };
  radice.addEventListener('click', entra); radice.addEventListener('keydown', entra);
}

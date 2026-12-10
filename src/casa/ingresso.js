/* La schermata d'ingresso (Alex, 08/12/2026): la prima cosa che si vede aprendo il gioco, prima della home.
   Sullo schema di una copertina da videogioco di calcio: in alto «FANTATITANO GAME 2027», al centro «FTG» bianco e
   «27» oro, ai lati due calciatori (i due ragazzi delle foto di Alex, vestiti da calciatori con Canva) col pallone in
   basso, dietro le Tre Torri di San Marino. Un tocco dovunque fa entrare nella home; lo stesso tocco fa partire la
   musica, perché il browser lascia suonare solo dopo un tocco.
   Le immagini sono due strati (public/img/ingresso, sorgenti in assets/arrivo/ingresso): il fondo copre tutto lo
   schermo, il centro si adatta all'altezza e resta intero anche sullo schermo più stretto. Le scritte piccole, il
   marchio e «Tocca per entrare» sono testo vero, così restano leggibili a ogni misura.
   Nelle prove automatiche (browser comandato da programma, o partita col seme fisso) non compare, a meno di chiederla
   con ?ingresso=1 nell'indirizzo: le prove partono dalla home come prima. */
import { INGRESSO } from '../config.js';
import { t } from './testi.js';

const DOVE = 'img/ingresso/';
// un'immagine alle due grandezze: il browser prende quella giusta per lo schermo
const coppia = (nome) => `src="${DOVE}${nome}@2x.webp" srcset="${DOVE}${nome}@1x.webp 1x, ${DOVE}${nome}@2x.webp 2x"`;
const lato = (classe) => `<span class="iLato ${classe}" aria-hidden="true"><i></i><b>${t('ingresso.titolo')}</b><i></i></span>`;

// La schermata nasce subito, nascosta: le immagini si scaricano mentre il gioco finisce di caricare
document.getElementById('vs').insertAdjacentHTML('beforebegin', `<div id="ingresso" class="nas" role="button" tabindex="0" aria-label="${t('ingresso.tocca')}">
  <img class="iFondo" ${coppia('fondo')} alt="" decoding="async">
  <img class="iCentro" ${coppia('centro')} alt="${t('ingresso.immagine')}" decoding="async">
  <p class="iSopra">${t('ingresso.titolo')}</p>${lato('sx')}${lato('dx')}
  <span class="iMarchio"><img src="img/logo-fantatitano.png" alt=""><b>${t('ingresso.marchio')}</b></span>
  <p class="iTocca">${t('ingresso.tocca')}</p></div>`);

const radice = document.getElementById('ingresso');
for (const [k, v] of [['--i-centro', INGRESSO.centro], ['--i-entra', INGRESSO.entra + 'ms'], ['--i-esce', INGRESSO.esce + 'ms'], ['--i-pulsa', INGRESSO.pulsa + 's']]) radice.style.setProperty(k, v);

// salta: nelle prove automatiche la home parte subito, come prima
const salta = () => (navigator.webdriver || /[?&]seme=\d/.test(location.search)) && !/[?&]ingresso=1/.test(location.search);
let vista = false;

/**
 * Mostra la schermata d'ingresso sopra la home, una volta sola per apertura del gioco.
 * poi: prepara la home sotto (chiamata subito, così al tocco è già pronta).
 * @param {() => void} poi
 */
export function ingresso(poi) {
  poi();
  if (vista || salta()) { vista = true; radice.remove(); return; }
  vista = true;
  radice.classList.remove('nas');
  radice.focus({ preventScroll: true });
  // al tocco la schermata sfuma e poi esce dalla pagina; la musica parte da sola col primo tocco (src/audio.js)
  const entra = (e) => {
    if (e.type === 'keydown' && e.key !== 'Enter' && e.key !== ' ') return;
    e.preventDefault();
    radice.removeEventListener('click', entra); radice.removeEventListener('keydown', entra);
    radice.classList.add('esce');
    setTimeout(() => radice.remove(), INGRESSO.esce);
  };
  radice.addEventListener('click', entra); radice.addEventListener('keydown', entra);
}

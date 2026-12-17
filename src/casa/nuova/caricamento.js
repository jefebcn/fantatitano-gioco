/* La schermata di caricamento della home nuova (Alex, 13/12/2026), come nel genere: un'illustrazione grande (Tito e
   le tre torri, fatta con Higgsfield), il nome del gioco, un consiglio di Tito e la barra con la percentuale.
   Il disegno sta già nella pagina (pagina.html), così si vede prima che arrivi lo script; qui la barra va avanti a
   ogni pezzo pronto (lo script, lo sfondo, il plastico 3D) e alla fine la schermata sfuma e lascia la home.
   Se il plastico tarda troppo (HOME_NUOVA.caricamento.massimo) si entra lo stesso: il plastico arriva dopo.
   Nelle prove automatiche (browser comandato da programma) sparisce subito, a meno di chiederla con ?carica=1. */
import { HOME_NUOVA as H } from '../../config.js';

const C = H.caricamento;
// salta: nelle prove automatiche la home parte subito
const salta = () => navigator.webdriver && !/[?&]carica=1/.test(location.search);

let el = null, mostrato = 0, meta = 0, finito = false, poi = null;

/** Accende la barra con questo consiglio sotto; «quando» parte appena la schermata se ne va (subito, se non serve). */
export function inizia(consiglio, mostra, quando) {
  el = document.getElementById('caricaN');
  if (!el || !mostra || salta()) { if (el) el.remove(); el = null; if (quando) quando(); return; }
  poi = quando;
  el.querySelector('.cr-consiglio').innerHTML = consiglio;
  el.querySelector('.cr-consiglio').hidden = false;
  avanza('app');
  setTimeout(() => fine(), C.massimo);
  requestAnimationFrame(passo);
}

/** Un pezzo è pronto: la barra può arrivare almeno fin qui (HOME_NUOVA.caricamento.passi). */
export function avanza(pezzo) { meta = Math.max(meta, C.passi[pezzo]); }

/** Tutto pronto (o troppo tempo): la barra corre a 100 e la schermata sfuma. */
export function fine() {
  if (!el) return;
  finito = true; meta = 100;
}

/* La barra si avvicina alla meta a tempo, non a fotogrammi: col 3D che parte sotto un telefono lento ne fa pochi.
   Quanto è svelta lo dice «corsa»; alla fine corre a 100 in «chiude» millesimi e lì resta per «sosta» millesimi. */
let prima = 0;
function passo(t) {
  if (!el) return;
  const dt = prima ? Math.min(0.25, (t - prima) / 1000) : 0;
  prima = t;
  if (finito) mostrato = Math.min(100, mostrato + (dt * 1000 * 100) / C.chiude);
  else mostrato += (meta - mostrato) * (1 - Math.exp(-C.corsa * dt));
  el.querySelector('.cr-barra i').style.width = `${mostrato}%`;
  el.querySelector('.cr-barra b').textContent = `${Math.floor(mostrato)}%`;
  if (mostrato < 100) return requestAnimationFrame(passo);
  const via = el;
  el = null;
  // a 100% la schermata resta ancora un poco (sosta), poi sfuma e lascia la home
  setTimeout(() => {
    via.classList.add('esce');
    setTimeout(() => via.remove(), C.esce);
    if (poi) { const p = poi; poi = null; p(); }
  }, C.sosta);
}

/* L'altezza vera dello schermo per /nuova/ (registrazione e foto di Alex, 12-13/12/2026).
   Su iPhone con iOS 26, con la pagina aperta dall'icona sulla schermata Home e la barra di stato trasparente, iOS apre
   la pagina più corta dello schermo di quanto è alta la barra di stato (59 punti) e sotto lascia una fascia dove non
   disegna niente: nemmeno le schermate fisse allungate fin là (era la correzione di prima, non serviva).
   Quello che funziona, secondo chi ha lo stesso difetto, è una pagina alta quanto lo schermo intero (100vh): iOS
   rimisura la finestra e le schermate fisse arrivano in fondo. Qui si mette la classe «dalla-home» sulla pagina
   aperta dall'icona; la regola sta in stile.css.
   Cinque tocchi svelti sul numero del livello, in alto a sinistra, mostrano le misure: servono a capire un telefono
   dove la fascia resta. */

// le sonde: elementi invisibili, uno alto quanto la barra di stato, uno appoggiato al fondo delle schermate fisse
let sonda = null, fondo = null;

function crea(id, stile) {
  const d = document.createElement('div');
  d.id = id;
  d.setAttribute('aria-hidden', 'true');
  d.style.cssText = 'position:fixed;left:0;width:1px;visibility:hidden;pointer-events:none;' + stile;
  document.body.appendChild(d);
  return d;
}

/** Lo spazio coperto in alto dalla barra di stato (ora, batteria), in punti; 0 dove non c'è. */
export function margineSu() {
  if (!sonda) sonda = crea('sondaN', 'top:0;height:env(safe-area-inset-top,0px)');
  return sonda.getBoundingClientRect().height;
}

/** Dove finiscono in basso le schermate fisse, in punti dall'alto della pagina. */
function fondoFisso() {
  if (!fondo) fondo = crea('fondoN', 'bottom:0;height:0');
  return fondo.getBoundingClientRect().bottom;
}

/** Vero se la pagina è stata aperta dall'icona sulla schermata Home, senza le barre del browser. */
export function dallaHome() {
  return navigator.standalone === true || (typeof matchMedia === 'function'
    && (matchMedia('(display-mode: standalone)').matches || matchMedia('(display-mode: fullscreen)').matches));
}

/** Quanti punti mancano tra il fondo delle schermate fisse e il fondo dello schermo (0 se arrivano in fondo). */
export function mancaGiu() {
  const alta = document.documentElement.clientHeight, larga = document.documentElement.clientWidth;
  // lo schermo in punti: su iPhone screen.height è sempre il lato lungo, anche col telefono girato
  const lato = larga < alta ? Math.max(screen.width, screen.height) : Math.min(screen.width, screen.height);
  return Math.max(0, Math.round((lato - fondoFisso()) * 10) / 10);
}

/** Mette la classe «dalla-home» sulla pagina aperta dall'icona e tiene aggiornate le misure, se sono a vista. */
export function seguiAltezza() {
  document.documentElement.classList.toggle('dalla-home', dallaHome());
  (function guarda() {
    if (cartello) scriviMisure();
    requestAnimationFrame(guarda);
  })();
}

// ---------- le misure a vista, per capire un telefono dove la fascia resta ----------
let cartello = null;

function scriviMisure() {
  const d = document.documentElement, v = window.visualViewport;
  const righe = [
    `schermo ${screen.width}×${screen.height}`,
    `pagina ${d.clientWidth}×${d.clientHeight}`,
    `finestra ${innerWidth}×${innerHeight}`,
    `vista ${v ? Math.round(v.width) + '×' + Math.round(v.height) + ' da ' + Math.round(v.offsetTop) : '-'}`,
    `barra su ${margineSu()}`,
    `fondo fisso ${Math.round(fondoFisso() * 10) / 10}`,
    `dalla Home ${dallaHome() ? 'sì' : 'no'} ${d.classList.contains('dalla-home') ? '(classe)' : ''}`,
    `manca giù ${mancaGiu()}`,
  ];
  cartello.textContent = righe.join('\n');
}

/** Mostra o nasconde il cartellino con le misure dello schermo. */
export function misureAVista() {
  if (cartello) { cartello.remove(); cartello = null; return; }
  cartello = document.createElement('pre');
  cartello.id = 'misureN';
  cartello.style.cssText = 'position:fixed;left:8px;top:calc(env(safe-area-inset-top,0px) + 60px);z-index:99;margin:0;padding:8px 10px;'
    + 'border-radius:8px;background:rgba(0,0,0,.85);color:#D9F51F;font:700 13px/1.35 monospace;white-space:pre;pointer-events:none';
  document.body.appendChild(cartello);
  scriviMisure();
}

/** Cinque tocchi svelti su un elemento (entro due secondi) accendono o spengono le misure. */
export function toccaPerMisure(selettore) {
  let tocchi = [];
  document.addEventListener('click', (e) => {
    if (!e.target.closest || !e.target.closest(selettore)) return;
    const ora = Date.now();
    tocchi = tocchi.filter((t) => ora - t < 2000).concat(ora);
    if (tocchi.length >= 5) { tocchi = []; misureAVista(); }
  });
}

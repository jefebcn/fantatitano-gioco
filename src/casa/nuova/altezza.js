/* L'altezza vera dello schermo per /nuova/ (foto e registrazione di Alex, 12/12/2026).
   Su iPhone, con la pagina aperta a tutto schermo (dalla schermata Home), iOS a volte fa finire le schermate fisse
   prima del fondo: sotto resta una fascia vuota alta proprio quanto la barra di stato in alto (59 punti).
   Qui si misura quanto manca e lo si scrive nella variabile --giu: in stile.css le schermate fisse scendono di tanto.
   Si misura in due modi, perché iOS non dice sempre la stessa bugia:
   1. la pagina dichiara l'altezza dello schermo meno la barra di stato;
   2. aperta dalla schermata Home, un elemento fisso appoggiato al fondo finisce prima del fondo dello schermo
      (così era sull'iPhone di Alex nella registrazione delle 20:40, dove il primo modo non scattava).
   Dove la pagina è già alta quanto lo schermo, --giu resta 0.
   Le misure si rileggono a ogni fotogramma, perché girando l'iPhone arrivano tardi (CLAUDE.md, trappole).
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
function dallaHome() {
  return navigator.standalone === true || (typeof matchMedia === 'function' && matchMedia('(display-mode: standalone)').matches);
}

/** Lo schermo in punti: su iPhone screen.height è sempre il lato lungo, anche col telefono girato. */
function latoSchermo(alta, larga) {
  return larga < alta ? Math.max(screen.width, screen.height) : Math.min(screen.width, screen.height);
}

/** Quanti punti mancano in fondo alla pagina rispetto allo schermo intero (0 se non manca niente). */
export function mancaGiu() {
  const alta = document.documentElement.clientHeight, larga = document.documentElement.clientWidth;
  const su = margineSu();
  if (!(su > 0)) return 0;
  const lato = latoSchermo(alta, larga);
  // primo modo: la pagina è lo schermo meno la barra di stato, al punto
  const primo = Math.abs(alta + su - lato) < 1.5 ? su : 0;
  // secondo modo: dalla schermata Home la pagina comincia in cima allo schermo, quindi le schermate fisse devono
  // finire a «lato»; se finiscono prima, di non più della barra di stato, manca la differenza
  const buco = lato - fondoFisso();
  const secondo = dallaHome() && buco > 0.5 && buco < su + 1.5 ? buco : 0;
  return Math.max(primo, secondo);
}

/** Tiene aggiornata la variabile --giu per tutta la vita della pagina. */
export function seguiAltezza() {
  let ultima = -1;
  (function guarda() {
    const m = mancaGiu();
    if (m !== ultima) { ultima = m; document.documentElement.style.setProperty('--giu', m + 'px'); }
    if (cartello) scriviMisure(m);
    requestAnimationFrame(guarda);
  })();
}

// ---------- le misure a vista, per capire un telefono dove la fascia resta ----------
let cartello = null;

function scriviMisure(m) {
  const d = document.documentElement, v = window.visualViewport;
  const righe = [
    `schermo ${screen.width}×${screen.height}`,
    `pagina ${d.clientWidth}×${d.clientHeight}`,
    `finestra ${innerWidth}×${innerHeight}`,
    `vista ${v ? Math.round(v.width) + '×' + Math.round(v.height) + ' da ' + Math.round(v.offsetTop) : '-'}`,
    `barra su ${margineSu()}`,
    `fondo fisso ${Math.round(fondoFisso() * 10) / 10}`,
    `dalla Home ${dallaHome() ? 'sì' : 'no'}`,
    `giù ${m}`,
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
  scriviMisure(mancaGiu());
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

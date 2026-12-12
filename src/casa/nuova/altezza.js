/* L'altezza vera dello schermo per /nuova/ (foto di Alex, 12/12/2026).
   Su iPhone, con la pagina aperta a tutto schermo (dalla schermata Home), iOS a volte dà alla pagina l'altezza dello
   schermo meno la barra di stato in alto: le schermate fisse finiscono prima e sotto resta una fascia vuota alta
   proprio quanto quella barra. Qui si misura quanto manca e lo si scrive nella variabile --giu: in stile.css le
   schermate fisse scendono di tanto. Dove la pagina è già alta quanto lo schermo, --giu resta 0.
   Le misure si rileggono a ogni fotogramma, perché girando l'iPhone arrivano tardi (CLAUDE.md, trappole). */

// la sonda: un elemento invisibile alto quanto la barra di stato, che il telefono dichiara come spazio da lasciare
let sonda = null;

/** Lo spazio coperto in alto dalla barra di stato (ora, batteria), in punti; 0 dove non c'è. */
export function margineSu() {
  if (!sonda) {
    sonda = document.createElement('div');
    sonda.id = 'sondaN';
    sonda.setAttribute('aria-hidden', 'true');
    sonda.style.cssText = 'position:fixed;left:0;top:0;width:1px;height:env(safe-area-inset-top,0px);visibility:hidden;pointer-events:none';
    document.body.appendChild(sonda);
  }
  return sonda.getBoundingClientRect().height;
}

/** Quanti punti mancano in fondo alla pagina rispetto allo schermo intero (0 se non manca niente). */
export function mancaGiu() {
  const alta = document.documentElement.clientHeight, larga = document.documentElement.clientWidth;
  const su = margineSu();
  // lo schermo in punti: su iPhone screen.height è sempre il lato lungo, anche col telefono girato
  const lato = larga < alta ? Math.max(screen.width, screen.height) : Math.min(screen.width, screen.height);
  // si corregge solo il caso del difetto: la pagina è lo schermo meno la barra di stato, al punto
  return su > 0 && Math.abs(alta + su - lato) < 1.5 ? su : 0;
}

/** Tiene aggiornata la variabile --giu per tutta la vita della pagina. */
export function seguiAltezza() {
  let ultima = -1;
  (function guarda() {
    const m = mancaGiu();
    if (m !== ultima) { ultima = m; document.documentElement.style.setProperty('--giu', m + 'px'); }
    requestAnimationFrame(guarda);
  })();
}

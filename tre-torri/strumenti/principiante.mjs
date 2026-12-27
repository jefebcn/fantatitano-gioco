/* Il giocatore di prova: gioca come chi apre Tre Torri la prima volta (piano dei lavori, passi 3.1 e 3.3). Mette
   carte a caso nella sua metà quando ha un po' di fiato, a volte davanti a chi lo attacca, e non usa le azioni. Serve
   solo alle misure di `npm run sim -- --principiante`: nel gioco non c'è. I suoi numeri sono in BOT.principiante. */
import { CAMPO, BOT, CARTE } from '../sim/config.js';
import { generatore } from '../sim/casuale.js';
import { giocata, fiato, costo, zonaValida, specchio } from '../sim/partita.js';

export function nuovoPrincipiante(lato, seme) {
  const g = generatore(seme);
  return { lato, g, voglia: g.tra(BOT.principiante.soglia[0], BOT.principiante.soglia[1]) };
}

// Prova il punto e, se non si può, qualche punto più verso casa.
function metti(s, p, c, x, y) {
  const casa = p.lato === 0 ? 1 : -1;
  for (let k = 0; k < 10; k++) {
    const xx = Math.max(CAMPO.bordo, Math.min(CAMPO.largo - CAMPO.bordo, x)), yy = Math.max(CAMPO.bordo, Math.min(CAMPO.lungo - CAMPO.bordo, y + casa * k * 700));
    if (zonaValida(s, p.lato, xx, yy, c)) {
      const fatta = giocata(s, p.lato, c, xx, yy);
      if (fatta) return fatta;
    }
  }
  return null;
}

// Un passo del giocatore di prova: la giocata fatta o null.
export function pensaPrincipiante(s, p) {
  const P = BOT.principiante, g = p.g;
  if (s.fase === 'fine' || s.passo % P.ogni !== 0 || fiato(s, p.lato) < p.voglia) return null;
  const mano = s.giocatori[p.lato].mano.filter((c) => !CARTE[c].azione && costo(c) <= fiato(s, p.lato));
  if (!mano.length) return null;
  const c = mano[g.intero(mano.length)];
  p.voglia = g.tra(P.soglia[0], P.soglia[1]);
  const nemico = s.unita.find((u) => u.lato !== p.lato && u.vita > 0 && specchio(p.lato, u.y) > CAMPO.crestaDa);
  if (nemico && g.intero(100) < P.reagisce) return metti(s, p, c, nemico.x, nemico.y + (p.lato === 0 ? 2000 : -2000));
  const x = CAMPO.varchi[g.intero(CAMPO.varchi.length)].x + g.tra(-P.sparso, P.sparso);
  return metti(s, p, c, x, specchio(p.lato, CAMPO.crestaA + g.tra(P.fondo[0], P.fondo[1])));
}

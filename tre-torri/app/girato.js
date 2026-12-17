/* Il campo visto dal lato 1, nella partita in diretta. La vista, la HUD e i tocchi pensano sempre «io = lato 0, in
   basso»: per chi gioca dal lato 1 si passa loro una copia dello stato coi lati scambiati e la y specchiata.
   Solo la y: la x resta com'è, perché i nomi delle corsie (cesta a sinistra, montale a destra, da corsia(x)) e la
   vista (le sacche davanti alle torri) dipendono dalla x. La copia è solo da guardare: la partita vera (s) non cambia
   e la simulazione non sa niente di questo file. */
import { CAMPO } from '../sim/config.js';

// la y vista dall'altra parte del campo
export const giraY = (y) => CAMPO.lungo - y;
const giraLato = (l) => (l === 0 || l === 1 ? 1 - l : l);

/** Un evento della partita visto dall'altra parte: y specchiata e lato scambiato, se li ha (colpo, torre, azioni, morto, scaduto). */
export function giraEvento(e) {
  const r = { ...e };
  if (typeof e.y === 'number') r.y = giraY(e.y);
  if ('lato' in e) r.lato = giraLato(e.lato);
  return r;
}

/** Lo stato visto dal lato 1: io torno a essere il lato 0, in basso. */
export function girato(s) {
  const e = s.esito;
  return {
    ...s,
    giocatori: [s.giocatori[1], s.giocatori[0]],
    ...(s.livelli ? { livelli: [s.livelli[1], s.livelli[0]] } : {}),
    torri: s.torri.map((t) => ({ ...t, lato: giraLato(t.lato), y: giraY(t.y) })),
    unita: s.unita.map((u) => ({ ...u, lato: giraLato(u.lato), y: giraY(u.y) })),
    attese: s.attese.map((a) => ({ ...a, lato: giraLato(a.lato), y: giraY(a.y) })),
    giocate: s.giocate.map((g) => ({ ...g, giocatore: giraLato(g.giocatore), y: giraY(g.y) })),
    eventi: s.eventi.map(giraEvento),
    esito: e && { ...e, vince: giraLato(e.vince), corone: [e.corone[1], e.corone[0]] },
  };
}

/** Le posizioni a metà tra due passi (id → [x, y]) viste dall'altra parte. */
export const giraPosizioni = (pos) => new Map([...pos].map(([id, [x, y]]) => [id, [x, giraY(y)]]));

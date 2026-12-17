/* Il telefono in una partita in diretta: rifà da sé la partita che il server (server/src/stanza.js) gli racconta.
   Dal messaggio «via» nascono seed, mazzi, livelli delle carte e le giocate già fatte; ogni «turno» porta le giocate nuove e il passo fin
   dove si può andare avanti. Niente rete né pagina: le usa la partita (tre-torri/app) e le prove (scripts/prova-diretta.mjs).
   Il telefono non va mai oltre il turno: così ogni giocata arriva prima del passo in cui si esegue. */
import { nuovaPartita, passo, arrenditi } from './partita.js';

/** La partita seguita, dal messaggio «via» (anche per chi rientra: rifà subito tutto fino al turno). */
export function segui(via) {
  const f = { lato: via.lato, s: nuovaPartita(via.seme, via.mazzi, via.livelli || null), fino: 0, resa: null };
  turno(f, { fino: via.fino, giocate: via.giocate, resa: via.resa });
  avanzaFino(f, Infinity);
  return f;
}

/** Un turno dal server: le giocate nuove entrano nella partita, il limite si sposta avanti. */
export function turno(f, msg) {
  for (const g of msg.giocate || []) if (g.passo >= f.s.passo) f.s.giocate.push({ ...g });
  if (msg.fino > f.fino) f.fino = msg.fino;
  if (msg.resa) f.resa = msg.resa;
}

/** Va avanti fino al passo «meta», ma non oltre il turno. Torna gli eventi dei passi fatti (per la grafica). */
export function avanzaFino(f, meta) {
  const eventi = [];
  const limite = Math.min(meta, f.fino);
  while (f.s.fase !== 'fine') {
    // la resa vale al suo passo, prima di farlo: come sul server
    if (f.resa && f.resa.passo === f.s.passo) { arrenditi(f.s, f.resa.lato); break; }
    if (f.s.passo >= limite) break;
    passo(f.s);
    eventi.push(...f.s.eventi);
  }
  return eventi;
}

/** Quanti passi il telefono ha ancora da fare rispetto all'ultimo turno (se resta indietro, la grafica accelera). */
export const ritardo = (f) => f.fino - f.s.passo;

/* L'avversario computer: guarda la partita e ogni tanto gioca una carta, come farebbe una persona.
   Usa solo le funzioni di regole.js e un suo generatore di numeri, quindi la stessa partita finisce sempre uguale.
   Funziona per tutti e due i lati: le prove in Node fanno giocare il computer contro sé stesso. */
import { CAMPO, CARTE, COMPUTER } from './valori.js';
import { casuale, controlla, gioca, specchioY } from './regole.js';

const hyp = (x, y) => Math.sqrt(x * x + y * y);

export function nuovoComputer(lato, seme = 7) {
  return { lato, seme: seme | 0, prossimo: 2 + (seme % 3), vistoDa: {}, ultima: '' };
}

// Gioca la prima carta della lista che si può giocare in quel punto; restituisce il nome della carta o null.
function prova(s, io, nomi, x, y) {
  const l = s.lati[io.lato];
  for (const nome of nomi) {
    const i = l.mano.indexOf(nome);
    if (i < 0 || controlla(s, io.lato, i, x, y)) continue;
    gioca(s, io.lato, i, x, y);
    return nome;
  }
  return null;
}

// Il punto più vicino a (x, y) dentro la propria metà.
function dentro(io, x, y) {
  const yy = Math.min(CAMPO.lungo - 0.6, Math.max(CAMPO.metaDa + 0.1, specchioY(io.lato, y)));
  return [Math.min(CAMPO.largo - 0.6, Math.max(0.6, x)), specchioY(io.lato, yy)];
}

export function pensa(s, io) {
  if (s.fase === 'fine' || s.t < io.prossimo) return null;
  const l = s.lati[io.lato];
  const mie = s.torri.filter((t) => t.lato === io.lato && t.viva);
  /* Gli avversari entrati nella mia metà, dal più vicino alle mie torri. Chi colpisce solo i calciatori non è una
     minaccia se è da solo: davanti alle torri non fa niente. */
  const pericolosi = s.unita.filter((u) => u.lato !== io.lato && CARTE[u.carta].bersaglio !== 'niente');
  const minacce = pericolosi
    .filter((u) => specchioY(io.lato, u.y) >= CAMPO.fiumeA + COMPUTER.oltre)
    .filter((u) => CARTE[u.carta].bersaglio !== 'unita' || s.unita.some((v) => v.lato === io.lato && hyp(v.x - u.x, v.y - u.y) < CAMPO.vista))
    .map((u) => ({ u, d: Math.min(...mie.map((t) => hyp(t.x - u.x, t.y - u.y))) }))
    .sort((a, b) => a.d - b.d);
  for (const m of minacce) if (io.vistoDa[m.u.id] === undefined) io.vistoDa[m.u.id] = s.t;
  const pronte = minacce.filter((m) => s.t - io.vistoDa[m.u.id] >= COMPUTER.reazione);
  let fatta = null;

  if (pronte.length) {
    const { u } = pronte[0];
    const c = CARTE[u.carta];
    // Tanti avversari vicini, o un avversario attaccato a una torre: tiro da fuori.
    const vicini = s.unita.filter((v) => v.lato !== io.lato && hyp(v.x - u.x, v.y - u.y) < 2.5);
    const vita = vicini.reduce((a, v) => a + Math.min(v.vita, CARTE.tiro.unita), 0);
    if (vita >= COMPUTER.tiroSu) fatta = prova(s, io, ['tiro'], u.x, u.y);
    // Contro chi punta le torri: un portiere che lo attira, o chi lo marca davanti alla torre.
    if (!fatta && c.bersaglio === 'torri') {
      const avanti = specchioY(io.lato, u.y) + 2.5;
      const [x, y] = dentro(io, u.x, specchioY(io.lato, avanti));
      fatta = prova(s, io, ['terzini', 'difensore', 'portiere', 'ala'], x, y);
      if (!fatta && pronte[0].d < 4) fatta = prova(s, io, ['fuorigioco'], u.x, u.y);
    }
    // Contro gli altri: chi colpisce le unità, un po' dietro, così la torre aiuta.
    if (!fatta) {
      const [x, y] = dentro(io, u.x + (casuale(io) - 0.5) * 2, specchioY(io.lato, specchioY(io.lato, u.y) + 3));
      fatta = prova(s, io, ['difensore', 'ala', 'terzini', 'centrocampista', 'attaccante'], x, y);
    }
  } else if (l.fiato >= COMPUTER.attaccaCon || (l.fiato >= COMPUTER.rilancioCon && s.unita.some((u) => u.lato === io.lato && specchioY(io.lato, u.y) < CAMPO.fiumeA + 2 && CARTE[u.carta].bersaglio !== 'unita'))) {
    /* Nessuna minaccia: con il fiato pieno si attacca sulla corsia della torre più debole, prima chi punta le torri e
       poi chi lo copre; se un mio calciatore sta già andando avanti, lo si accompagna. */
    const nemiche = s.torri.filter((t) => t.lato !== io.lato && t.viva && !t.re);
    const debole = nemiche.sort((a, b) => a.vita - b.vita)[0];
    const x = debole ? debole.x : CAMPO.ponti[casuale(io) < 0.5 ? 0 : 1];
    const [px, py] = dentro(io, x, specchioY(io.lato, CAMPO.metaDa + 0.5));
    fatta = prova(s, io, io.ultima === 'attaccante' ? ['centrocampista', 'ala', 'terzini'] : ['attaccante', 'difensore', 'ala', 'centrocampista'], px, py);
    if (!fatta) {
      const [qx, qy] = dentro(io, x, specchioY(io.lato, CAMPO.lungo - 4));
      fatta = prova(s, io, ['centrocampista', 'terzini', 'ala', 'difensore', 'portiere'], qx, qy);
    }
  }
  if (fatta) {
    io.ultima = fatta;
    io.prossimo = s.t + COMPUTER.pausa + casuale(io) * 0.8;
  } else io.prossimo = s.t + 0.3;
  return fatta;
}

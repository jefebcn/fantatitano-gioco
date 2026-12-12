/* Prova del gioco nuovo (2D): il computer gioca contro sé stesso su tanti semi e si controlla che le partite
   finiscano, che nessuno esca dal campo o passi il centrocampo fuori dai ponti, e che la stessa partita
   rigiocata finisca uguale. Esce con errore alla prima anomalia.
   Uso: node scripts/prove/arena.mjs [partite]   (di solito 40) */
import { nuovaPartita, passo } from '../../src/arena/regole.js';
import { nuovoComputer, pensa } from '../../src/arena/computer.js';
import { CAMPO, PASSO, TEMPO } from '../../src/arena/valori.js';

const N = Number(process.argv[2] || 40);
const MAX = Math.ceil((TEMPO.partita + TEMPO.supplementari) / PASSO) + 5;

function gioca(seme) {
  const s = nuovaPartita(seme);
  const io = [nuovoComputer(0, seme * 3 + 1), nuovoComputer(1, seme * 7 + 2)];
  const anomalie = [];
  let maxUnita = 0, colpi = 0;
  const carte = [{}, {}];
  while (s.fase !== 'fine' && s.passo < MAX) {
    for (const c of io) { const n = pensa(s, c); if (n) carte[c.lato][n] = (carte[c.lato][n] || 0) + 1; }
    passo(s);
    maxUnita = Math.max(maxUnita, s.unita.length);
    colpi += s.eventi.filter((e) => e.tipo === 'colpo').length;
    for (const u of s.unita) {
      if (!Number.isFinite(u.x) || !Number.isFinite(u.y)) anomalie.push(`passo ${s.passo}: ${u.carta} ${u.id} posizione non valida`);
      else if (u.x < 0 || u.x > CAMPO.largo || u.y < 0 || u.y > CAMPO.lungo) anomalie.push(`passo ${s.passo}: ${u.carta} ${u.id} fuori dal campo`);
      else if (u.y > CAMPO.fiumeDa + 0.01 && u.y < CAMPO.fiumeA - 0.01 && !CAMPO.ponti.some((p) => Math.abs(u.x - p) <= CAMPO.ponte + 0.01)) anomalie.push(`passo ${s.passo}: ${u.carta} ${u.id} nel centrocampo fuori dal ponte (${u.x.toFixed(2)}, ${u.y.toFixed(2)})`);
    }
    for (const l of s.lati) if (l.fiato < -1e-9 || l.fiato > 10 + 1e-9) anomalie.push(`passo ${s.passo}: fiato ${l.fiato}`);
  }
  if (s.fase !== 'fine') anomalie.push('la partita non finisce');
  return { s, anomalie, maxUnita, colpi, carte, firma: JSON.stringify([s.esito, s.lati, s.torri.map((t) => t.vita)]) };
}

let vinte = [0, 0, 0], corone = [0, 0], durata = 0, giocate = 0, maxU = 0, problemi = 0;
const motivi = {};
const carte = {};
for (let seme = 1; seme <= N; seme++) {
  const r = gioca(seme);
  const e = r.s.esito;
  vinte[e.vince === -1 ? 2 : e.vince]++;
  corone[0] += e.corone[0]; corone[1] += e.corone[1];
  durata += e.t;
  giocate += r.s.lati[0].giocate + r.s.lati[1].giocate;
  maxU = Math.max(maxU, r.maxUnita);
  motivi[e.motivo] = (motivi[e.motivo] || 0) + 1;
  for (const lato of r.carte) for (const [n, k] of Object.entries(lato)) carte[n] = (carte[n] || 0) + k;
  if (r.anomalie.length) { problemi++; console.log(`seme ${seme}: ${r.anomalie.length} anomalie, prima: ${r.anomalie[0]}`); }
  // La stessa partita rigiocata deve finire uguale.
  if (seme <= 5 && gioca(seme).firma !== r.firma) { problemi++; console.log(`seme ${seme}: rigiocata finisce diversa`); }
}
const f = (x) => (x / N).toFixed(2);
console.log(`${N} partite: vince in basso ${vinte[0]}, in alto ${vinte[1]}, pari ${vinte[2]}`);
console.log(`come finiscono: ${Object.entries(motivi).map(([k, v]) => `${k} ${v}`).join(', ')}`);
console.log(`corone a partita: in basso ${f(corone[0])}, in alto ${f(corone[1])} · durata media ${f(durata)} s · carte giocate ${f(giocate)} · massimo in campo ${maxU}`);
console.log(`carte: ${Object.entries(carte).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${f(v)}`).join(', ')}`);
console.log(problemi ? `${problemi} partite con problemi` : 'nessuna anomalia');
process.exit(problemi ? 1 : 0);

/* Attrezzo per le foto della Fase 2 (non è una prova: non entra nella CI). Gioca cinque partite bot contro bot con
   seed fissi, tiene quella con la mischia più fitta (unità dei due lati a meno di 5 caselle) e la scrive nella forma
   che la pagina sa rivedere, col passo della mischia. Poi le foto le fa foto-mischia.cjs.
   Uso: node scripts/prove/mischia.mjs <file di uscita.json> */
import path from 'node:path';
import fs from 'node:fs';
const repo = path.resolve(import.meta.dirname, '..', '..');
const { MAZZO_INIZIALE } = await import(path.join(repo, 'tre-torri/sim/config.js'));
const { nuovaPartita, passo } = await import(path.join(repo, 'tre-torri/sim/partita.js'));
const { nuovoBot, pensa, mazzoBot } = await import(path.join(repo, 'tre-torri/sim/bot.js'));
let meglio = null;
for (const seme of [4242, 9001, 31337, 777, 2027]) {
  const mazzi = [MAZZO_INIZIALE.slice(), mazzoBot('difficile', seme)];
  const s = nuovaPartita(seme, mazzi);
  const bot = [nuovoBot(0, 'difficile', seme + 1), nuovoBot(1, 'difficile', seme + 2)];
  const giocate = [];
  let top = { n: 0, passo: 0 };
  while (s.fase !== 'fine') {
    for (const b of bot) { const g = pensa(s, b); if (g) giocate.push({ ...g }); }
    passo(s);
    // mischia: unità dei due lati vicine tra loro (entro 5 caselle da un'unità dell'altro lato)
    const vicine = s.unita.filter((u) => s.unita.some((v) => v.lato !== u.lato && Math.hypot(u.x - v.x, u.y - v.y) < 5000));
    const lati = new Set(vicine.map((u) => u.lato)).size;
    if (lati === 2 && vicine.length > top.n) top = { n: vicine.length, passo: s.passo, tutte: s.unita.length };
  }
  console.log(`seed ${seme}: mischia più fitta ${top.n} unità (su ${top.tutte}) al passo ${top.passo}`);
  if (!meglio || top.n > meglio.top.n) meglio = { top, replay: { seme, mazzi, giocate, livello: 'difficile', nomeBot: 'Rocca_Bomber7' } };
}
fs.writeFileSync(process.argv[2], JSON.stringify({ passo: meglio.top.passo, replay: meglio.replay }));
console.log(`scelto seed ${meglio.replay.seme}, passo ${meglio.top.passo}, ${meglio.top.n} unità in mischia`);

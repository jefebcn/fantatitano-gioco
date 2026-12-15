/* Cerca i commenti «//» che si sono mangiati del codice: in src/game.js le righe sono lunghe e un commento messo a metà riga
   spegne tutto quello che segue (è successo due volte). Esce con errore se ne trova. Uso: npm run controlla */
import { readFileSync } from 'node:fs';
const commento = (l) => {
  let q = null;
  for (let i = 0; i < l.length; i++) {
    const c = l[i];
    if (q) { if (c === '\\') i++; else if (c === q) q = null; }
    else if (c === "'" || c === '"' || c === '`') q = c;
    else if (c === '/' && l[i + 1] === '/') return l.slice(i + 2);
  }
  return null;
};
let trovati = 0;
for (const f of ['src/game.js', 'src/casa/casa.js', 'src/casa/home.js', 'src/casa/vista-carriera.js', 'src/casa/vista-sfida.js', 'src/casa/vista-squadra.js', 'src/casa/scheda-giocatore.js', 'src/casa/campo.js', 'src/casa/rosa.js', 'src/dati/divisioni.js', 'src/casa/finestra.js', 'src/casa/giocatore.js', 'src/dati/squadre.js', 'src/casa/barra.js', 'src/casa/nav.js', 'src/casa/carte.js', 'src/casa/testi.js', 'src/casa/icone.js', 'src/dati/scala.js', 'src/config.js', 'src/carriera.js', 'src/fisica/pallone.js', 'src/fisica/corpo.js', 'src/fisica/contatti.js', 'src/grafica/campo.js', 'src/grafica/stadio.js', 'src/grafica/luce.js', 'src/grafica/spalti.js', 'src/grafica/bordocampo.js', 'scripts/tifoso.mjs', 'scripts/animazioni-tre-torri.mjs', 'scripts/pubblica.mjs', 'scripts/figurine.mjs', 'src/sw.js', 'src/prestazioni.js', 'src/regia.js', 'src/audio.js', 'src/arena/valori.js', 'src/arena/regole.js', 'src/arena/computer.js', 'src/arena/disegno.js', 'src/arena/arena.js', 'src/arena/figure.js', 'src/arena/vista3d.js', 'server/src/index.js', 'tre-torri/app/avvio.js', 'tre-torri/app/hud.js', 'tre-torri/grafica/arena.js', 'tre-torri/grafica/personaggi.js', 'tre-torri/grafica/figurine.js', 'tre-torri/grafica/vista.js', 'tre-torri/sim/bot.js', 'tre-torri/sim/casuale.js', 'tre-torri/sim/config.js', 'tre-torri/sim/partita.js', 'tre-torri/strumenti/replay.mjs', 'tre-torri/strumenti/sim.mjs']) {
  readFileSync(new URL('../' + f, import.meta.url), 'utf8').split('\n').forEach((l, n) => {
    const c = commento(l);
    if (c && /;\s*\S/.test(c) && /[=(]/.test(c)) { trovati++; console.log(`${f}:${n + 1}: nel commento sembra esserci del codice → ${c.trim().slice(0, 140)}`); }
  });
}
console.log(trovati ? `${trovati} da controllare` : 'Commenti a posto');
process.exit(trovati ? 1 : 0);

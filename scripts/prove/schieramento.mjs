/* Prova dello schieramento agganciato (Alex, 18/12, come nel genere), senza browser: puntoValido in
   tre-torri/sim/partita.js.
   Controlla: un punto già valido resta uguale; oltre la linea il giocatore va sulla linea nella stessa colonna;
   sul fiume fuori dai varchi va sulla riva della propria metà; sopra una torre va appena fuori; caduta la torre
   avversaria la linea avanza; su 20.000 punti a caso il punto trovato è sempre valido per zonaValida (o non c'è).
   Uso: node scripts/prove/schieramento.mjs */
import { CAMPO, MAZZO_INIZIALE } from '../../tre-torri/sim/config.js';
import { nuovaPartita, zonaValida, puntoValido } from '../../tre-torri/sim/partita.js';

const guai = [], ok = (c, cosa) => { if (!c) guai.push(cosa); };
const s = nuovaPartita(7, [MAZZO_INIZIALE.slice(), MAZZO_INIZIALE.slice()]);
const giusto = (p) => p && zonaValida(s, 0, p[0], p[1]);

// già valido: uguale
const p0 = puntoValido(s, 0, 9000, 20000);
ok(p0 && p0[0] === 9000 && p0[1] === 20000, `punto valido cambiato: ${p0}`);
// oltre la linea (metà avversaria): sulla linea, stessa colonna (sul ponte proprio sulla linea, fuori appena sotto)
const p1 = puntoValido(s, 0, 3500, 8000);
ok(giusto(p1) && p1[0] === 3500 && p1[1] === CAMPO.crestaA, `oltre la linea sul ponte: ${p1}`);
const p1b = puntoValido(s, 0, 6000, 8000);
ok(giusto(p1b) && p1b[0] === 6000 && p1b[1] === CAMPO.crestaA + 1, `oltre la linea: ${p1b}`);
// sul fiume fuori dai varchi: sulla riva della propria metà
const p2 = puntoValido(s, 0, 9000, 16000);
ok(giusto(p2) && p2[0] === 9000 && p2[1] === CAMPO.crestaA + 1, `sul fiume: ${p2}`);
// sopra la propria torre laterale: appena fuori
const t = s.torri.find((x) => x.lato === 0 && x.nome === 'cesta');
const p3 = puntoValido(s, 0, t.x + 200, t.y + 300);
ok(giusto(p3) && Math.hypot(p3[0] - t.x, p3[1] - t.y) <= t.raggio + 5, `sopra la torre: ${p3}`);
// fuori dal bordo del campo: dentro
const p4 = puntoValido(s, 0, 50, 25000);
ok(giusto(p4) && p4[0] === CAMPO.bordo, `fuori dal bordo: ${p4}`);
// caduta la torre avversaria di sinistra: la linea a sinistra avanza oltre il fiume
s.torri.find((x) => x.lato === 1 && x.nome === 'cesta').viva = false;
const p5 = puntoValido(s, 0, 3000, 5000);
ok(giusto(p5) && p5[1] === CAMPO.crestaDa - CAMPO.avanzaDopoTorre, `linea avanzata: ${p5}`);
// a destra no
const p6 = puntoValido(s, 0, 15000, 5000);
ok(giusto(p6) && p6[1] === CAMPO.crestaA, `linea non avanzata a destra: ${p6}`);
// a caso: sempre valido o null
let nulli = 0;
for (let i = 0; i < 20000; i++) {
  const x = (i * 7919) % (CAMPO.largo + 2000) - 1000, y = (i * 104729) % (CAMPO.lungo + 2000) - 1000;
  const p = puntoValido(s, 0, x, y);
  if (!p) { nulli++; continue; }
  ok(giusto(p), `punto non valido da (${x}, ${y}): ${p}`);
  if (guai.length > 5) break;
}
ok(nulli < 200, `troppi punti senza posto: ${nulli}`);

if (guai.length) { console.log(guai.map((g) => `✗ ${g}`).join('\n')); console.log(`schieramento: ${guai.length} problemi`); process.exit(1); }
console.log(`schieramento: tutto a posto (valido uguale, linea, fiume, torre, bordo, linea avanzata, 20.000 punti a caso, ${nulli} senza posto)`);

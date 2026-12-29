/* Prova delle barre della vita di Tre Torri (passo 2.2): in mille mischie a caso, dopo `impilaBarre` nessuna barra
   ne copre un'altra, nessuna si sposta di lato né scende, e due barre lontane restano dove sono.
   Uso: node scripts/prove/barre.mjs */
import { impilaBarre } from '../../tre-torri/app/hud.js';
import { VISTA } from '../../tre-torri/sim/config.js';
const B = VISTA.barra, alta = B.alta + B.bordo * 2;
let guai = 0;
// mille mischie a caso di 2–9 barre in pochi punti di schermo: dopo, nessuna coppia si copre
let seme = 7; const caso = () => (seme = (seme * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
for (let k = 0; k < 1000; k++) {
  const n = 2 + Math.floor(caso() * 8);
  const barre = Array.from({ length: n }, () => ({ x: 150 + caso() * 60, y: 300 + caso() * 30, larga: 22 + Math.floor(caso() * 14) }));
  const prima = barre.map((b) => ({ ...b }));
  impilaBarre(barre);
  for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
    const a = barre[i], b = barre[j];
    if (Math.abs(a.x - b.x) < (a.larga + b.larga) / 2 + B.bordo * 2 && Math.abs(a.y - b.y) < alta) guai++;
  }
  if (barre.some((b, i) => b.x !== prima[i].x || b.y > prima[i].y)) guai++;
}
// lo stesso con le targhette del livello (più alte) mescolate alle barre
for (let k = 0; k < 1000; k++) {
  const barre = Array.from({ length: 2 + Math.floor(caso() * 8) }, () => ({ x: 150 + caso() * 60, y: 300 + caso() * 30, larga: 14 + Math.floor(caso() * 30), alta: caso() < 0.5 ? VISTA.livelloUnita.alto : B.alta }));
  impilaBarre(barre);
  for (const [i, a] of barre.entries()) for (const b of barre.slice(i + 1)) {
    if (Math.abs(a.x - b.x) < (a.larga + b.larga) / 2 + B.bordo * 2 && a.y < b.y + b.alta && b.y < a.y + a.alta) guai++;
  }
}
// due barre lontane restano dove sono
const due = impilaBarre([{ x: 50, y: 100, larga: 24 }, { x: 200, y: 100, larga: 24 }]);
if (due[0].y !== 100 || due[1].y !== 100) guai++;
console.log(guai ? `barre: ${guai} problemi` : 'barre: mai coperte in 2000 mischie a caso');
process.exit(guai ? 1 : 0);

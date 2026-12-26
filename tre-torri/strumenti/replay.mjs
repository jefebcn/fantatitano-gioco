/* Prova automatica del replay (documento di Alex, §6 e §9): si gioca una partita bot contro bot registrando seed,
   mazzi e giocate; poi la si rigioca solo da quei dati e l'impronta dello stato finale deve essere identica.
   Si prova anche che un seed diverso dia una partita diversa, e che una partita rigiocata a metà coincida. */
import { readFileSync } from 'node:fs';
import { CARTE, MAZZO, VISTA, LIVELLI_CARTE, LIVELLI_TORRI } from '../sim/config.js';
import { nuovaPartita, passo, improntaStato, rigioca } from '../sim/partita.js';
import { nuovoBot, pensa } from '../sim/bot.js';
import { mescola } from '../sim/casuale.js';

const giocabili = Object.keys(CARTE).filter((c) => !CARTE[c].soloBot);
const livelli = ['facile', 'medio', 'difficile'];
let errori = 0, provate = 0;
const impronte = new Set();
for (let k = 0; k < 30; k++) {
  const seme = 1000 + k * 7777;
  const mazzi = [0, 1].map((l) => mescola(giocabili, seme + l).slice(0, MAZZO.carte));
  const s = nuovaPartita(seme, mazzi);
  const bot = [nuovoBot(0, livelli[k % 3], seme + 1), nuovoBot(1, livelli[(k + 1) % 3], seme + 2)];
  const registro = [];
  let meta = null;
  while (s.fase !== 'fine') {
    for (const b of bot) { const g = pensa(s, b); if (g) registro.push({ ...g }); }
    passo(s);
    if (s.passo === 1500) meta = improntaStato(s);
  }
  const fine = improntaStato(s);
  const r = rigioca(seme, mazzi, registro);
  const r2 = rigioca(seme, mazzi, registro, 1500);
  provate++;
  if (improntaStato(r) !== fine) { errori++; console.log(`seed ${seme}: impronta diversa (${fine} contro ${improntaStato(r)})`); }
  if (meta && improntaStato(r2) !== meta) { errori++; console.log(`seed ${seme}: diversa a metà partita`); }
  impronte.add(fine);
}
if (impronte.size < provate) { errori++; console.log('due seed diversi hanno dato la stessa partita'); }
// coi livelli delle carte (PR 2b): il replay porta i livelli e rifà la stessa partita, con ogni carta al suo livello
for (let k = 0; k < 10; k++) {
  const seme = 5000 + k * 3331;
  const mazzi = [0, 1].map((l) => mescola(giocabili, seme + l).slice(0, MAZZO.carte));
  const liv = mazzi.map((m, l) => ({ ...Object.fromEntries(m.map((c, i) => [c, 1 + ((k + i + l * 4) % LIVELLI_CARTE.massimo)])), torri: 1 + ((k + l * 3) % LIVELLI_TORRI.massimo) }));
  const s = nuovaPartita(seme, mazzi, liv);
  const bot = [nuovoBot(0, livelli[k % 3], seme + 1), nuovoBot(1, livelli[(k + 2) % 3], seme + 2)];
  const registro = [];
  while (s.fase !== 'fine') { for (const b of bot) { const g = pensa(s, b); if (g) registro.push({ ...g }); } passo(s); }
  provate++;
  const r = rigioca(seme, mazzi, registro, Infinity, s.livelli);
  if (improntaStato(r) !== improntaStato(s)) { errori++; console.log(`livelli, seed ${seme}: il replay è un'altra partita`); }
  if (improntaStato(rigioca(seme, mazzi, registro)) === improntaStato(s)) { errori++; console.log(`livelli, seed ${seme}: senza livelli viene la stessa partita`); }
}
// I colpi assegnati alle carte devono esserci nel file dei colpi: un nome sbagliato farebbe tornare al tiro di sempre
// senza dire niente.
const colpi = JSON.parse(readFileSync(new URL('../../public/tre-torri/animazioni/colpi.json', import.meta.url), 'utf8')).clip;
for (const [chi, lista] of [...Object.entries(VISTA.colpi.diClasse), ...Object.entries(VISTA.colpi.diCarta)]) {
  for (const nome of lista) if (!colpi[nome]) { errori++; console.log(`colpi di ${chi}: «${nome}» non è nel file dei colpi`); }
}
for (const carta of Object.keys(VISTA.colpi.diCarta)) if (!CARTE[carta]) { errori++; console.log(`colpi: la carta «${carta}» non esiste`); }
for (const nome of VISTA.festa.esultanze) if (!colpi[nome]) { errori++; console.log(`festa: «${nome}» non è nel file dei colpi`); }
console.log(`${provate} partite rigiocate dal replay: ${errori ? errori + ' errori' : 'stesso stato finale, sempre'}`);
process.exit(errori ? 1 : 0);

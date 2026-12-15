/* Il simulatore di bilanciamento (documento di Alex, §9): bot contro bot senza grafica.
   Uso: npm run sim -- --partite 1000 [--livello medio] [--contro difficile] [--seme 1]
   Con --contro il bot in alto gioca a quel livello: così si misura quanto un livello è più forte di un altro.
   Stampa le vittorie per carta presente nel mazzo, la durata media, supplementari e pareggi, e controlla che
   nessuna partita si blocchi o mandi qualcuno fuori dal campo. */
import { CARTE, CAMPO, MAZZO, PASSI_SECONDO, TEMPO, FIATO } from '../sim/config.js';
import { nuovaPartita, passo, fiato } from '../sim/partita.js';
import { nuovoBot, pensa } from '../sim/bot.js';
import { generatore, mescola } from '../sim/casuale.js';

const arg = (nome, base) => { const i = process.argv.indexOf('--' + nome); return i > 0 ? process.argv[i + 1] : base; };
const N = Number(arg('partite', 200)), livello = arg('livello', 'medio'), contro = arg('contro', livello), seme0 = Number(arg('seme', 1));
const giocabili = Object.keys(CARTE).filter((c) => !CARTE[c].soloBot);
const conta = Object.fromEntries(giocabili.map((c) => [c, { partite: 0, vinte: 0, giocate: 0 }]));
const esiti = { 0: 0, 1: 0, '-1': 0 }, motivi = {};
let durata = 0, supplementari = 0, anomalie = [], massimo = 0;
const t0 = Date.now();

for (let k = 0; k < N; k++) {
  const seme = (seme0 * 7919 + k * 104729) | 0;
  const g = generatore(seme ^ 0x1234);
  const mazzi = [0, 1].map((l) => mescola(giocabili, seme + l * 31).slice(0, MAZZO.carte));
  const s = nuovaPartita(seme, mazzi);
  const bot = [nuovoBot(0, livello, seme ^ 0xa1), nuovoBot(1, contro, seme ^ 0xb2)];
  let fuSupp = false;
  while (s.fase !== 'fine') {
    pensa(s, bot[0]); pensa(s, bot[1]);
    passo(s);
    if (s.fase === 'supplementari') fuSupp = true;
    massimo = Math.max(massimo, s.unita.length);
    for (const u of s.unita) {
      if (!Number.isInteger(u.x) || !Number.isInteger(u.y) || u.x < 0 || u.x > CAMPO.largo || u.y < 0 || u.y > CAMPO.lungo) anomalie.push(`partita ${k}: ${u.carta} fuori (${u.x}, ${u.y})`);
      if (u.tipo === 'terra' && u.y > CAMPO.crestaDa + 200 && u.y < CAMPO.crestaA - 200 && !CAMPO.varchi.some((v) => Math.abs(u.x - v.x) <= CAMPO.varcoMezzo)) anomalie.push(`partita ${k}: ${u.carta} sulla cresta (${u.x}, ${u.y})`);
    }
    for (const l of [0, 1]) if (fiato(s, l) < 0 || fiato(s, l) > FIATO.massimo) anomalie.push(`partita ${k}: fiato ${fiato(s, l)}`);
    if (s.passo > TEMPO.partita + TEMPO.supplementari + 5) { anomalie.push(`partita ${k}: non finisce`); break; }
    if (anomalie.length > 20) break;
  }
  esiti[s.esito.vince]++;
  motivi[s.esito.motivo] = (motivi[s.esito.motivo] || 0) + 1;
  durata += s.esito.durata;
  if (fuSupp) supplementari++;
  for (const l of [0, 1]) for (const c of mazzi[l]) {
    conta[c].partite++;
    if (s.esito.vince === l) conta[c].vinte++;
    conta[c].giocate += s.giocatori[l].carte[c] || 0;
  }
}

const pc = (a, b) => (b ? (100 * a / b).toFixed(1) : '-') + '%';
console.log(`${N} partite, bot ${livello} (in basso) contro bot ${contro} (in alto), ${((Date.now() - t0) / 1000).toFixed(1)} s`);
console.log(`vince in basso ${esiti[0]}, in alto ${esiti[1]}, pari ${esiti['-1']} · come: ${Object.entries(motivi).map(([m, n]) => `${m} ${n}`).join(', ')}`);
console.log(`durata media ${(durata / N / PASSI_SECONDO).toFixed(1)} s · supplementari ${pc(supplementari, N)} · pareggi ${pc(esiti['-1'], N)} · massimo in campo ${massimo}`);
console.log('vittorie quando la carta è nel mazzo (obiettivo tra 45% e 55%):');
for (const [c, v] of Object.entries(conta).sort((a, b) => b[1].vinte / b[1].partite - a[1].vinte / a[1].partite)) {
  const p = v.partite ? 100 * v.vinte / v.partite : 0;
  console.log(`  ${CARTE[c].nome.padEnd(14)} ${pc(v.vinte, v.partite).padStart(6)}  (${v.partite} partite, giocata ${(v.giocate / Math.max(1, v.partite)).toFixed(1)} volte)${p > 55 || p < 45 ? '  ← fuori' : ''}`);
}
if (anomalie.length) { console.log('ANOMALIE:\n' + anomalie.slice(0, 20).join('\n')); process.exit(1); }
console.log('nessuna anomalia');

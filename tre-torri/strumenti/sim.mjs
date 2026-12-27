/* Il simulatore di bilanciamento (documento di Alex, §9): bot contro bot senza grafica.
   Uso: npm run sim -- --partite 1000 [--livello medio] [--contro difficile] [--seme 1] [--principiante]
   Con --contro il bot in alto gioca a quel livello: così si misura quanto un livello è più forte di un altro.
   Con --principiante in basso gioca il giocatore di prova (chi è nuovo) al posto del bot: si misura quanto è
   difficile ogni livello per chi comincia, con il mazzo iniziale.
   Livelli: --liv e --livContro delle carte, --torri e --torriContro delle torri, --livBot quelli veri del bot.
   Stampa le vittorie per carta presente nel mazzo, la durata media, supplementari e pareggi, il ritmo (torri cadute
   entro 30 e 60 s, rimonte di chi perde la prima torre, durate fino a 2 minuti, da 2 a 3 e oltre) e controlla che
   nessuna partita si blocchi o mandi qualcuno fuori dal campo, e che nessuno attraversi le strutture (Alex, 27/12). */
import { CARTE, CAMPO, MAZZO, PASSI_SECONDO, TEMPO, FIATO, MAZZO_INIZIALE, LIVELLI_CARTE } from '../sim/config.js';
import { nuovaPartita, passo, fiato } from '../sim/partita.js';
import { nuovoBot, pensa, mazzoBot, livelliBot } from '../sim/bot.js';
import { generatore, mescola } from '../sim/casuale.js';
import { nuovoPrincipiante, pensaPrincipiante } from './principiante.mjs';

const arg = (nome, base) => { const i = process.argv.indexOf('--' + nome); return i > 0 ? process.argv[i + 1] : base; };
const N = Number(arg('partite', 200)), livello = arg('livello', 'medio'), contro = arg('contro', livello), seme0 = Number(arg('seme', 1));
const nuovo = process.argv.includes('--principiante');
// i livelli delle torri: --torri in basso, --torriContro in alto
const torri = Number(arg('torri', 1)), torriContro = Number(arg('torriContro', 1));
const liv = Number(arg('liv', 1)), livContro = Number(arg('livContro', 1)), livBot = process.argv.includes('--livBot');
// i livelli dei due mazzi per una partita, o null se è tutto al primo livello (la partita di sempre)
const tutti = (m, n, t) => ({ ...Object.fromEntries(m.map((c) => [c, n])), torri: t });
const livelliDi = (mazzi, seme) => (liv > 1 || livContro > 1 || torri > 1 || torriContro > 1 || livBot ? [tutti(mazzi[0], liv, torri), livBot ? livelliBot(contro, seme, tutti(mazzi[0], liv, torri)) : tutti(mazzi[1], livContro, torriContro)] : null);
const giocabili = Object.keys(CARTE).filter((c) => !CARTE[c].soloBot);
const conta = Object.fromEntries(Object.keys(CARTE).map((c) => [c, { partite: 0, vinte: 0, giocate: 0 }]));
const esiti = { 0: 0, 1: 0, '-1': 0 }, motivi = {};
// i passi delle unità di terra, e quanti dentro una struttura per più di `tolto` millesimi: oltre uno su mille è un'anomalia
let aTerra = 0, dentro = 0;
const tolto = 60;
let durata = 0, supplementari = 0, anomalie = [], massimo = 0;
// Corone prese da chi sta in basso e in alto, e il passo in cui cade la prima torre di ognuno (per la mediana).
const corone = [0, 0], primaCaduta = [[], []];
/* Il ritmo (passo 3.4): chi perde la prima torre e poi vince o pareggia (rimonta), e le durate (fino a 2 minuti, da 2
   a 3, oltre i 3 coi supplementari). */
const rimonte = { perse: 0, vinte: 0, pari: 0 }, durate = [0, 0, 0];
const t0 = Date.now();

for (let k = 0; k < N; k++) {
  const seme = (seme0 * 7919 + k * 104729) | 0;
  const g = generatore(seme ^ 0x1234);
  const mazzi = [0, 1].map((l) => mescola(giocabili, seme + l * 31).slice(0, MAZZO.carte));
  // Chi è nuovo gioca col mazzo iniziale, il bot col mazzo del suo livello come nel gioco.
  if (nuovo) { mazzi[0] = MAZZO_INIZIALE.slice(); mazzi[1] = mazzoBot(contro, seme); }
  // con --livBot il bot in alto gioca col mazzo del suo livello, come nel gioco (i suoi livelli sono di quel mazzo)
  if (livBot) mazzi[1] = mazzoBot(contro, seme);
  const s = nuovaPartita(seme, mazzi, livelliDi(mazzi, seme));
  const bot = [nuovo ? nuovoPrincipiante(0, seme ^ 0xa1) : nuovoBot(0, livello, seme ^ 0xa1), nuovoBot(1, contro, seme ^ 0xb2)];
  let fuSupp = false;
  while (s.fase !== 'fine') {
    if (nuovo) pensaPrincipiante(s, bot[0]); else pensa(s, bot[0]);
    pensa(s, bot[1]);
    passo(s);
    for (const e of s.eventi) if (e.t === 'torre' && primaCaduta[e.lato].length === k) primaCaduta[e.lato].push(s.passo);
    if (s.fase === 'supplementari') fuSupp = true;
    massimo = Math.max(massimo, s.unita.length);
    for (const u of s.unita) {
      if (!Number.isInteger(u.x) || !Number.isInteger(u.y) || u.x < 0 || u.x > CAMPO.largo || u.y < 0 || u.y > CAMPO.lungo) anomalie.push(`partita ${k}: ${u.carta} fuori (${u.x}, ${u.y})`);
      if (u.tipo === 'terra' && u.y > CAMPO.crestaDa + 200 && u.y < CAMPO.crestaA - 200 && !CAMPO.varchi.some((v) => Math.abs(u.x - v.x) <= CAMPO.varcoMezzo)) anomalie.push(`partita ${k}: ${u.carta} sulla cresta (${u.x}, ${u.y})`);
    }
    const strutture = s.unita.filter((u) => u.tipo === 'struttura' && s.passo >= u.entraA);
    for (const u of s.unita) {
      if (u.tipo !== 'terra' || s.passo < u.entraA) continue;
      aTerra++;
      if (strutture.some((w) => Math.hypot(u.x - w.x, u.y - w.y) < u.raggio + w.raggio - tolto)) dentro++;
    }
    for (const l of [0, 1]) if (fiato(s, l) < 0 || fiato(s, l) > FIATO.massimo) anomalie.push(`partita ${k}: fiato ${fiato(s, l)}`);
    if (s.passo > TEMPO.partita + TEMPO.supplementari + 5) { anomalie.push(`partita ${k}: non finisce`); break; }
    if (anomalie.length > 20) break;
  }
  esiti[s.esito.vince]++;
  for (const l of [0, 1]) { corone[l] += s.esito.corone[l]; if (primaCaduta[l].length === k) primaCaduta[l].push(null); }
  motivi[s.esito.motivo] = (motivi[s.esito.motivo] || 0) + 1;
  durata += s.esito.durata;
  durate[s.esito.durata <= 120 * PASSI_SECONDO ? 0 : s.esito.durata <= 180 * PASSI_SECONDO ? 1 : 2]++;
  // chi ha perso per primo una torre: il lato con la prima caduta più presto (a pari passo nessuno)
  const [a, b] = primaCaduta.map((v) => v[k]);
  const primo = a == null && b == null ? null : b == null || (a != null && a < b) ? 0 : a == null || b < a ? 1 : null;
  if (primo != null) { rimonte.perse++; if (s.esito.vince === primo) rimonte.vinte++; if (s.esito.vince === -1) rimonte.pari++; }
  if (fuSupp) supplementari++;
  for (const l of [0, 1]) for (const c of mazzi[l]) {
    conta[c].partite++;
    if (s.esito.vince === l) conta[c].vinte++;
    conta[c].giocate += s.giocatori[l].carte[c] || 0;
  }
}

const pc = (a, b) => (b ? (100 * a / b).toFixed(1) : '-') + '%';
console.log(`${N} partite, ${nuovo ? 'giocatore di prova (chi è nuovo)' : 'bot ' + livello} (in basso) contro bot ${contro} (in alto)${liv > 1 || livContro > 1 || livBot ? ` · livelli ${liv} contro ${livBot ? 'bot ' + LIVELLI_CARTE.bot[contro].join('-') : livContro}` : ''}, ${((Date.now() - t0) / 1000).toFixed(1)} s`);
console.log(`vince in basso ${esiti[0]}, in alto ${esiti[1]}, pari ${esiti['-1']} · come: ${Object.entries(motivi).map(([m, n]) => `${m} ${n}`).join(', ')}`);
console.log(`durata media ${(durata / N / PASSI_SECONDO).toFixed(1)} s · supplementari ${pc(supplementari, N)} · pareggi ${pc(esiti['-1'], N)} · massimo in campo ${massimo}`);
// La mediana dei secondi alla prima torre caduta, tra le partite in cui ne cade almeno una.
const mediana = (v) => { const a = v.filter((x) => x != null).sort((p, q) => p - q); return a.length ? `${(a[a.length >> 1] / PASSI_SECONDO).toFixed(0)} s (in ${pc(a.length, N)} delle partite)` : 'mai'; };
console.log(`corone medie: in basso ${(corone[0] / N).toFixed(2)}, in alto ${(corone[1] / N).toFixed(2)} · prima torre caduta in basso ${mediana(primaCaduta[0])}, in alto ${mediana(primaCaduta[1])}`);
// Quante prime torri cadono presto: entro 30 e 60 secondi, per chi sta in basso e in alto.
const presto = (l, sec) => primaCaduta[l].filter((x) => x != null && x <= sec * PASSI_SECONDO).length;
console.log(`prima torre entro 30 s: in basso ${pc(presto(0, 30), N)}, in alto ${pc(presto(1, 30), N)} · entro 60 s: in basso ${pc(presto(0, 60), N)}, in alto ${pc(presto(1, 60), N)}`);
console.log(`rimonte: chi perde per primo una torre poi vince ${pc(rimonte.vinte, rimonte.perse)}, pareggia ${pc(rimonte.pari, rimonte.perse)} (${rimonte.perse} partite) · durata fino a 2:00 ${pc(durate[0], N)}, 2:00-3:00 ${pc(durate[1], N)}, oltre ${pc(durate[2], N)}`);
// Con il giocatore di prova i mazzi sono fissi: le vittorie per carta non dicono niente e non si stampano.
if (!nuovo) console.log('vittorie quando la carta è nel mazzo (obiettivo tra 45% e 55%):');
if (!nuovo) for (const [c, v] of Object.entries(conta).filter(([, v]) => v.partite).sort((a, b) => b[1].vinte / b[1].partite - a[1].vinte / a[1].partite)) {
  const p = v.partite ? 100 * v.vinte / v.partite : 0;
  console.log(`  ${CARTE[c].nome.padEnd(14)} ${pc(v.vinte, v.partite).padStart(6)}  (${v.partite} partite, giocata ${(v.giocate / Math.max(1, v.partite)).toFixed(1)} volte)${p > 55 || p < 45 ? '  ← fuori' : ''}`);
}
console.log(`dentro le strutture: ${dentro} passi su ${aTerra} (${(dentro * 1000 / Math.max(1, aTerra)).toFixed(3)} su mille)`);
if (dentro * 1000 > aTerra) anomalie.push('i personaggi attraversano le strutture');
if (anomalie.length) { console.log('ANOMALIE:\n' + anomalie.slice(0, 20).join('\n')); process.exit(1); }
console.log('nessuna anomalia');

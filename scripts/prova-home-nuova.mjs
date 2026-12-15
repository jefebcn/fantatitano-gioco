// Prove delle regole della home di Tre Torri (src/casa/nuova/stato.js e carte.js) e del passaggio con la partita
// (src/ponte-tre-torri.js), senza browser: coppe e arene, buste a tempo, tre mazzi, carte lette dal file della partita.
// Uso: node scripts/prova-home-nuova.mjs
import { HOME_NUOVA as H } from '../src/config.js';
import { CARTE, MAZZO_INIZIALE, carta, figuraDi, schedaDi, fiatoDi, ruoloDi } from '../src/casa/nuova/carte.js';
import { CARTE as TUTTE } from '../tre-torri/sim/config.js';
import { costo } from '../tre-torri/sim/partita.js';
import * as N from '../src/casa/nuova/stato.js';
import * as P from '../src/ponte-tre-torri.js';
import { T } from '../src/casa/nuova/testi.js';
import { existsSync } from 'node:fs';

let errori = 0;
const ok = (cond, cosa) => { if (!cond) { errori++; console.log('✗ ' + cosa); } };
// un caso sempre uguale
const seme = (s) => () => ((s = (s * 1664525 + 1013904223) >>> 0) / 2 ** 32);
const ORA = 3600e3;

// ---------- le carte: quelle della partita, senza copiarne i numeri ----------
ok(CARTE.length === 12, `12 carte nella home (${CARTE.length})`);
ok(CARTE.every((k) => TUTTE[k] && !TUTTE[k].soloBot), 'le carte della home sono quelle della partita, senza quelle solo del bot');
ok(CARTE.every((k) => fiatoDi(k) === costo(k)), 'il fiato è quello che calcola la partita');
for (const k of CARTE) {
  const f = figuraDi(k);
  ok(f && (f.startsWith('http') || existsSync('public/' + f)), `figura della carta ${k}`);
  const sc = schedaDi(k);
  // la scheda completa (passo 3.5): ruolo, rarità, sei numeri con un valore, cosa fa
  ok(sc.ruolo && sc.rarita && sc.numeri.length === 6 && sc.numeri.every(([n, v]) => n && v !== undefined && v !== '') && sc.fa, `scheda della carta ${k}`);
  ok(T.tondino[ruoloDi(k)] && T.ruoli[ruoloDi(k)], `ruolo della carta ${k}`);
  if (TUTTE[k].tratto) ok(sc.tratto && sc.tratto.nome && sc.tratto.fa, `tratto della carta ${k}`);
}
ok(schedaDi('azzurro').tratto.nome.includes('Deltaplano') && schedaDi('azzurro').tratto.nome.includes(T.tratti.vola.nome), 'Azzurro: deltaplano, vola sopra il fossato');
ok(MAZZO_INIZIALE.length === 8 && new Set(MAZZO_INIZIALE).size === 8 && MAZZO_INIZIALE.every((k) => CARTE.includes(k)), 'il mazzo iniziale ha 8 carte diverse');

// ---------- tre mazzi ----------
let S = N.nuovo();
ok(S.mazzi.length === H.mazzi && S.mazzi.every(N.mazzoValido), 'tre mazzi validi all\'inizio');
const fuori = N.fuori(S);
ok(fuori.length === 4, 'quattro carte fuori dal mazzo');
ok(N.cambia(S, 0, fuori[0]) && N.mazzo(S)[0] === fuori[0] && N.mazzoValido(N.mazzo(S)), 'una carta fuori prende il posto di una del mazzo');
const m1 = N.mazzo(S).slice(); ok(N.cambia(S, 0, m1[3]) && N.mazzo(S)[3] === m1[0], 'una carta già nel mazzo si scambia di posto');
S.attivo = 1; ok(JSON.stringify(N.mazzo(S)) !== JSON.stringify(m1), 'il secondo mazzo non cambia col primo');
// la guida alla sostituzione (passo 3.6): per ogni carta fuori consiglia un posto del mazzo, dello stesso ruolo se c'è
for (const k of CARTE) {
  const m = MAZZO_INIZIALE.filter((j) => j !== k).concat(CARTE.filter((j) => j !== k && !MAZZO_INIZIALE.includes(j))).slice(0, 8);
  const g = N.daTogliere(m, k), stesso = m.some((j) => ruoloDi(j) === ruoloDi(k));
  ok(g.posto >= 0 && g.posto < 8 && (stesso ? ruoloDi(m[g.posto]) === ruoloDi(k) && g.perche === 'ruolo' : g.perche === 'fiato'), `guida alla sostituzione per ${k}`);
  const vicino = Math.min(...m.filter((j) => !stesso || ruoloDi(j) === ruoloDi(k)).map((j) => Math.abs(costo(j) - costo(k))));
  ok(Math.abs(costo(m[g.posto]) - costo(k)) === vicino, `la guida per ${k} sceglie il fiato più vicino`);
}
ok(N.fiatoMedio(MAZZO_INIZIALE) === Math.round(MAZZO_INIZIALE.reduce((s, k) => s + costo(k), 0) / 8 * 10) / 10, 'fiato medio a un decimale');
// il salvataggio: si rilegge uguale; uno rovinato o vecchio non rompe niente
ok(JSON.stringify(N.leggi(JSON.stringify(S))) === JSON.stringify(S), 'lo stato si rilegge uguale');
ok(N.leggi('{rotto').v === N.VERSIONE, 'un salvataggio rovinato riparte da capo');

// la copia sull'account (N.scegli): quale tenere tra telefono e account, senza domande
{
  const gioca = (st, n) => { for (let i = 0; i < n; i++) N.registra(st, 'vittoria'); return st; };
  const tel = gioca(N.nuovo(), 2), acc = gioca(N.nuovo(), 5);
  ok(N.scegli(tel, null, 'a') === 'locale', 'senza copia sull\'account resta quella del telefono');
  ok(N.scegli(N.nuovo(), acc, 'a') === 'remoto', 'su un telefono nuovo arriva la copia dell\'account');
  ok(N.scegli(tel, acc, 'a') === 'remoto' && N.scegli(acc, tel, 'a') === 'locale', 'vince la copia con più partite');
  const uguale = gioca(N.nuovo(), 2);
  uguale.rev = 9; tel.rev = 4;
  ok(N.scegli(tel, uguale, 'a') === 'remoto' && N.scegli(uguale, tel, 'a') === 'locale', 'a pari partite vince quella salvata più volte');
  ok(N.scegli(tel, { ...tel }, 'a') === 'locale', 'a pari tutto resta quella del telefono');
  const diB = { ...gioca(N.nuovo(), 9), conto: 'b' };
  ok(N.scegli(diB, acc, 'a') === 'remoto', 'la copia di un altro account non passa a questo, anche se ha giocato di più');
  ok(N.scegli(diB, null, 'a') === 'nuovo' && N.scegli(diB, null, 'b') === 'locale', 'un altro account senza copia riparte da capo');
  ok(N.scegli({ ...tel, conto: 'a' }, acc, 'a') === 'remoto', 'stesso account: vince chi ha giocato di più');
  ok(JSON.stringify(N.leggi(JSON.stringify(acc))) === JSON.stringify(acc) && N.nuovo().rev === 0 && N.nuovo().conto === null, 'rev e conto si rileggono');
  ok(N.nomeMostrato('<b>Alex</b> & "co"') === 'bAlex/b  co' && N.nomeMostrato('x'.repeat(40)).length === H.account.nome && N.nomeMostrato(null) === '', 'il nome dell\'account si mostra senza segni pericolosi e non troppo lungo');
}
ok(N.leggi(JSON.stringify({ v: 1, monete: 77, trofei: 900 })).monete === 77, 'da un salvataggio vecchio si tengono le monete');

// ---------- coppe, arene, bot ----------
S = N.nuovo();
let r = N.registra(S, 'vittoria');
ok(r.coppe === H.coppe.vittoria && S.coppe === H.coppe.vittoria, 'una vittoria dà le coppe');
ok(r.busta === H.giro[0] && r.posto === 0 && S.buste[0].tipo === H.giro[0], 'una vittoria dà la prima busta del giro nel primo posto');
ok(r.monete === H.monete.vittoria && r.xp === H.esperienza.vittoria, 'monete ed esperienza della vittoria');
r = N.registra(S, 'pareggio'); ok(r.coppe === 0 && r.busta === null && S.partite.pareggi === 1, 'il pareggio non toglie coppe e non dà buste');
S.coppe = H.arene[1].da + 10; S.arenaMax = N.arenaDi(S.coppe);
r = N.registra(S, 'sconfitta');
ok(S.coppe === H.arene[1].da && r.coppe === -10, 'perdendo non si scende sotto l\'arena raggiunta');
S.coppe = H.arene[2].da - 5; r = N.registra(S, 'vittoria');
ok(r.arena === 2 && S.arenaMax === 2, 'si passa all\'arena dopo');
ok(N.botDi(N.nuovo()) === 'primo', 'chi comincia incontra il bot gentile');
{
  // il bot gentile resta fino alla prima vittoria, o al massimo per H.primo.partite partite
  const vinto = N.nuovo(); vinto.partite.vittorie = 1;
  ok(N.botDi(vinto) === H.arene[0].bot, 'dopo la prima vittoria arriva il bot dell\'arena');
  const perso = N.nuovo(); perso.partite.sconfitte = H.primo.partite;
  ok(N.botDi(perso) === H.arene[0].bot, `dopo ${H.primo.partite} partite senza vittorie arriva il bot dell'arena`);
  const quasi = N.nuovo(); quasi.partite.sconfitte = H.primo.partite - 1;
  ok(N.botDi(quasi) === 'primo', 'prima di allora resta il bot gentile');
}
const S2 = N.nuovo(); N.cambiaBot(S2); ok(N.botDi(S2) === N.LIVELLI[0] && P.LIVELLI_BOT.includes(N.botDi(S2)), 'il livello del bot si cambia (dal bot gentile al primo dell\'arena)');
N.cambiaBot(S2); ok(N.botDi(S2) === N.LIVELLI[1], 'e poi al successivo');
S = N.nuovo(); for (let i = 0; i < H.posti; i++) N.registra(S, 'vittoria');
r = N.registra(S, 'vittoria');
ok(r.pieni && r.busta === null && r.posto === -1 && S.buste.every(Boolean), 'con i posti pieni la vittoria non dà buste');

// ---------- buste: una alla volta, tempo, apertura subito con i diamanti; dentro solo monete e diamanti ----------
const t = 1e12;
ok(N.avvia(S, 0, t), 'si avvia la prima busta');
ok(!N.avvia(S, 1, t), 'non se ne avvia una seconda mentre la prima si apre');
ok(N.comeSta(S.buste[0], t + 1).stato === 'apre', 'la busta si sta aprendo');
const ore = H.buste[S.buste[0].tipo].ore;
ok(N.comeSta(S.buste[0], t + ore * ORA).stato === 'pronta', 'passate le ore è pronta');
ok(N.costoSubito(S.buste[0], t + ore * ORA - 25 * 60e3) === Math.ceil(25 / H.diamantiOra), 'il costo per aprire subito segue i minuti che mancano');
const tipo1 = S.buste[1].tipo; S.diamanti = 1000;
ok(N.subito(S, 1, t) && S.diamanti === 1000 - Math.ceil(H.buste[tipo1].ore * 60 / H.diamantiOra), 'aprire subito costa diamanti');
const prima = S.monete, dentro = N.apri(S, 1, t, seme(7));
ok(dentro && S.buste[1] === null && S.monete === prima + dentro.monete, 'una busta aperta lascia il posto libero e dà le monete');
for (const [tipo, B] of Object.entries(H.buste)) for (let s = 1; s < 30; s++) {
  const d = N.contenuto(tipo, 0, seme(s));
  if (d.monete < B.monete[0] || d.monete > B.monete[1] || d.diamanti < B.diamanti[0] || d.diamanti > B.diamanti[1]) { ok(false, `${tipo}: ${d.monete} monete, ${d.diamanti} diamanti`); break; }
}
ok(JSON.stringify(N.contenuto('oro', 2, seme(5))) === JSON.stringify(N.contenuto('oro', 2, seme(5))), 'stesso seme, stessa busta');

// ---------- il passaggio con la partita ----------
const richiesta = { versione: P.VERSIONE, seed: 12345, mazzo: MAZZO_INIZIALE, livelloBot: 'facile', avversario: { nome: P.nomeBot(12345) }, giocatore: { nome: 'Giocatore', livello: 1, coppe: 0 }, ritorno: H.partita.ritorno };
ok(P.erroriRichiesta(richiesta, CARTE).length === 0, 'la richiesta della home va bene: ' + P.erroriRichiesta(richiesta, CARTE).join(', '));
ok(P.erroriRichiesta({ ...richiesta, mazzo: MAZZO_INIZIALE.slice(0, 7) }, CARTE).length > 0, 'un mazzo da 7 non va');
ok(P.erroriRichiesta({ ...richiesta, mazzo: [...MAZZO_INIZIALE.slice(0, 7), 'pesciarelli'] }, CARTE).length > 0, 'una carta solo del bot non va');
ok(P.erroriRichiesta({ ...richiesta, seed: 0 }, CARTE).length > 0, 'un seed zero non va');
const esito = { versione: P.VERSIONE, seed: 12345, esito: 'vittoria', motivo: 'tempo', corone: [2, 1], durata: 181, cardUsate: { azzurro: 3 } };
ok(P.erroriEsito(esito).length === 0, 'l\'esito della partita va bene');
// la partita salvata per rivederla: forma giusta, mazzi da 8 carte vere, la resa (se c'è) è un passo
const salvata = { seme: 77, mazzi: [MAZZO_INIZIALE.slice(), MAZZO_INIZIALE.slice()], giocate: [{ passo: 40, lato: 0, carta: MAZZO_INIZIALE[0], x: 5, y: 20 }], livello: 'facile', nomeBot: 'Rocca_Kid7' };
ok(P.erroriReplay(salvata, Object.keys(TUTTE)).length === 0, 'la partita salvata va bene: ' + P.erroriReplay(salvata, Object.keys(TUTTE)).join(', '));
ok(P.erroriReplay({ ...salvata, resa: 120 }, Object.keys(TUTTE)).length === 0, 'una partita salvata con la resa va bene');
ok(P.erroriReplay({ ...salvata, mazzi: [MAZZO_INIZIALE.slice(0, 7), MAZZO_INIZIALE.slice()] }).length > 0, 'una partita salvata con un mazzo da 7 non va');
ok(P.erroriReplay({ ...salvata, mazzi: [[...MAZZO_INIZIALE.slice(0, 7), 'inventata'], MAZZO_INIZIALE.slice()] }, Object.keys(TUTTE)).length > 0, 'una partita salvata con una carta che non esiste non va');
ok(P.erroriReplay({ ...salvata, giocate: 'no' }).length > 0 && P.erroriReplay(null).length > 0 && P.erroriReplay({ ...salvata, resa: 'x' }).length > 0, 'una partita salvata rovinata non va');
ok(P.erroriEsito({ ...esito, corone: [4, 0] }).length > 0, 'più di tre corone non va');
ok(P.erroriEsito({ ...esito, esito: 'vinta' }).length > 0, 'un esito sconosciuto non va');
ok(P.nomeBot(12345) === P.nomeBot(12345) && P.nomeBot(12345) !== P.nomeBot(54321), 'il nome del bot dipende solo dal seed');
// i nomi dei bot non sono mai cognomi delle carte
const cognomi = Object.values(TUTTE).map((c) => c.nome.toLowerCase());
let tuttiInventati = true;
for (let s = 1; s < 2000; s++) if (cognomi.some((c) => P.nomeBot(s).toLowerCase().includes(c))) tuttiInventati = false;
ok(tuttiInventati, 'i nomi dei bot non contengono cognomi dei giocatori');
ok(Object.keys(T.motivi).length >= 3 && P.ESITI.every((e) => T.esiti[e]), 'testi per ogni esito');

if (errori) { console.log(`home nuova: ${errori} errori`); process.exit(1); }
console.log('home nuova: tutto a posto');

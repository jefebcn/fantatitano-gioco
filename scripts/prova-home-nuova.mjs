// Prove delle regole della home di Tre Torri (src/casa/nuova/stato.js e carte.js) e del passaggio con la partita
// (src/ponte-tre-torri.js), senza browser: coppe e arene, buste a tempo, tre mazzi, carte lette dal file della partita.
// Uso: node scripts/prova-home-nuova.mjs
import { HOME_NUOVA as H } from '../src/config.js';
import { CARTE, MAZZO_INIZIALE, carta, figuraDi, schedaDi, fiatoDi, ruoloDi } from '../src/casa/nuova/carte.js';
import { CARTE as TUTTE, LIVELLI_CARTE, LIVELLI_TORRI, CLASSI, ENTRATA, FIGURINE, VELOCITA, PASSI_SECONDO } from '../tre-torri/sim/config.js';
import { costo, nuovaPartita, giocata, passo } from '../tre-torri/sim/partita.js';
import * as N from '../src/casa/nuova/stato.js';
import * as P from '../src/ponte-tre-torri.js';
import { T } from '../src/casa/nuova/testi.js';
import { creaFigurina, animaFigurina, inseguiPosto, natoFigurina } from '../tre-torri/grafica/figurine.js';
import { existsSync } from 'node:fs';

let errori = 0;
const ok = (cond, cosa) => { if (!cond) { errori++; console.log('✗ ' + cosa); } };
// un caso sempre uguale
const seme = (s) => () => ((s = (s * 1664525 + 1013904223) >>> 0) / 2 ** 32);
const ORA = 3600e3;

// ---------- le carte: quelle della partita, senza copiarne i numeri ----------
ok(CARTE.length === 16, `16 carte nella home (${CARTE.length})`);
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
ok(fuori.length === 8, 'otto carte fuori dal mazzo');
// Liverani (Alex, 19/12): da trovare. Chi comincia non lo può mettere nel mazzo, nelle buste e nelle casse esce,
// alla prima copia entra; un salvataggio con Liverani nel mazzo senza averlo trovato torna al mazzo iniziale
ok(N.daTrovare(S, 'liverani') && N.bloccata(S, 'liverani') && !N.chiusa(S, 'liverani') && N.aperte(S).includes('liverani'), 'Liverani da trovare, ma nelle buste');
ok(N.daCassa(S, ['liverani', 'tito']).includes('liverani'), 'Liverani nelle casse');
{
  const t = N.nuovo(); t.collezione.liverani.copie = 1;
  ok(!N.daTrovare(t, 'liverani') && !N.bloccata(t, 'liverani'), 'Liverani trovato si usa');
  const furbo = { ...N.nuovo(), mazzi: [['liverani', ...MAZZO_INIZIALE.slice(1)], MAZZO_INIZIALE, MAZZO_INIZIALE] };
  ok(!N.leggi(JSON.stringify(furbo)).mazzi[0].includes('liverani'), 'un mazzo con Liverani non trovato non vale');
  const trovato = { ...furbo, collezione: { ...furbo.collezione, liverani: { livello: 1, copie: 2 } } };
  ok(N.leggi(JSON.stringify(trovato)).mazzi[0].includes('liverani'), 'un mazzo con Liverani trovato resta');
}
ok(JSON.stringify(S.chiuse) === JSON.stringify(N.CHIUSE) && N.CHIUSE.join() === 'fusco,prandelli,tito', 'chi comincia ha chiuse Fusco, Prandelli e Tito');
// Prandelli (17/12) in un salvataggio di prima: chiuso, ma aperto per chi ha già preso il premio delle 700 coppe
{
  const vecchio = { ...N.nuovo(), chiuse: ['tito'], premi: [400] };
  delete vecchio.chiuseNote;
  ok(JSON.stringify(N.leggi(JSON.stringify(vecchio)).chiuse) === '["prandelli","tito"]', 'un salvataggio di prima apre Prandelli senza premio');
  ok(JSON.stringify(N.leggi(JSON.stringify({ ...vecchio, premi: [400, 700] })).chiuse) === '["tito"]', 'chi aveva già il premio delle 700 coppe non ha Prandelli');
  ok(JSON.stringify(N.leggi(JSON.stringify({ ...N.nuovo(), chiuse: ['tito'] })).chiuse) === '["tito"]', 'un salvataggio nuovo non richiude le carte aperte');
}
ok(!N.cambia(S, 0, 'fusco') && !N.mazzo(S).includes('fusco'), 'una carta chiusa non entra nel mazzo');
const aperte = fuori.filter((k) => !N.chiusa(S, k));
ok(N.cambia(S, 0, aperte[0]) && N.mazzo(S)[0] === aperte[0] && N.mazzoValido(N.mazzo(S)), 'una carta fuori prende il posto di una del mazzo');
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
// i premi del cammino: ognuno una volta sola, quando le coppe più alte mai fatte ci arrivano
{
  const PR = H.cammino.premi;
  ok(PR.every((p, i) => !i || p.coppe > PR[i - 1].coppe) && PR.every((p) => p.monete || p.diamanti || p.busta || p.carta), 'premi del cammino in fila e tutti con qualcosa');
  ok(PR.every((p) => !p.busta || H.buste[p.busta]) && PR.every((p) => !p.carta || CARTE.includes(p.carta)), 'buste e carte dei premi esistono');
  ok(PR.every((p) => p.coppe <= H.arene[H.arene.length - 1].da + H.cammino.oltre), 'tutti i premi stanno sul cammino');
  // le monete dei premi non scendono mai salendo il cammino
  const soloMonete = PR.filter((p) => p.monete).map((p) => p.monete);
  ok(soloMonete.every((m, i) => !i || m >= soloMonete[i - 1]), `monete dei premi sempre in salita (${soloMonete.join(', ')})`);
  // chi comincia ha abbastanza carte aperte per un mazzo intero, e il mazzo iniziale non ha carte chiuse
  ok(CARTE.length - N.CHIUSE.length >= MAZZO_INIZIALE.length && !MAZZO_INIZIALE.some((k) => N.CHIUSE.includes(k)), `carte aperte all'inizio: ${CARTE.length - N.CHIUSE.length} per un mazzo da ${MAZZO_INIZIALE.length}`);
  const C = N.nuovo();
  ok(N.premiPronti(C) === 0 && N.prendiPremio(C, 50) === null, 'a zero coppe nessun premio');
  C.coppe = 60; N.registra(C, 'vittoria');
  ok(C.record === 90 && N.premiPronti(C) === 1, 'con 90 coppe è pronto il premio delle 50');
  const m0 = C.monete, d50 = N.prendiPremio(C, 50, seme(3));
  ok(d50 && d50.monete === 100 && C.monete === m0 + 100 && N.statoPremio(C, PR[0]) === 'preso', 'il premio delle 50 dà 100 monete');
  ok(N.prendiPremio(C, 50) === null, 'un premio si prende una volta sola');
  N.registra(C, 'vittoria'); N.registra(C, 'sconfitta');
  ok(C.coppe === 95 && C.record === 120 && N.statoPremio(C, PR[1]) === 'pronto', 'perdendo coppe il premio raggiunto resta pronto');
  const mb = C.monete, db = C.diamanti, d100 = N.prendiPremio(C, 100, seme(4));
  ok(d100.busta && d100.busta.tipo === 'blu' && C.monete === mb + d100.busta.monete && C.diamanti === db + d100.busta.diamanti, 'la busta del premio si apre subito nei saldi');
  C.record = 450;
  const d400 = N.prendiPremio(C, 400, seme(5));
  ok(d400.carta === 'fusco' && !N.chiusa(C, 'fusco') && N.chiusa(C, 'tito') && N.cambia(C, 0, 'fusco'), 'a 400 coppe Fusco si apre ed entra nel mazzo');
  ok(N.coppeDi('tito') === 800 && N.coppeDi('nanni') === undefined, 'Tito si apre a 800 coppe');
  // un salvataggio di prima dei premi: tiene tutte le carte, e i premi fin dove è arrivato sono pronti
  const vecchio = { ...N.nuovo(), coppe: 520, arenaMax: 1 }; delete vecchio.chiuse; delete vecchio.premi; delete vecchio.record;
  vecchio.mazzi = vecchio.mazzi.map((m) => ['tito', ...m.slice(1)]);
  const L = N.leggi(JSON.stringify(vecchio));
  ok(L.chiuse.length === 0 && L.record === 520 && L.mazzi[0][0] === 'tito' && N.premiPronti(L) === PR.filter((p) => p.coppe <= 520).length, 'chi giocava prima tiene tutte le carte');
  // un mazzo salvato con una carta ancora chiusa torna al mazzo iniziale
  const furbo = { ...N.nuovo() }; furbo.mazzi = furbo.mazzi.map((m) => ['tito', ...m.slice(1)]);
  ok(N.leggi(JSON.stringify(furbo)).mazzi[0].join() === MAZZO_INIZIALE.join(), 'un mazzo con una carta chiusa non vale');
  ok(PR.every((p) => T.cosaPremio({ ...p, nomeCarta: p.carta && carta(p.carta).nome })), 'ogni premio ha la sua scritta');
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

// il contatore dei fotogrammi: «?fps» lo accende e il telefono se lo ricorda, «?fps=0» lo spegne
{
  const mem = new Map(), memoria = { getItem: (k) => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, v), removeItem: (k) => mem.delete(k) };
  ok(!P.contaFps('', memoria) && P.contaFps('?fps', memoria) && P.contaFps('?altro=1', memoria) && !P.contaFps('?fps=0', memoria) && !P.contaFps('', memoria), 'il contatore dei fotogrammi si accende e si spegne');
  ok(P.contaFps('?fps', { getItem: () => { throw new Error('no'); }, setItem: () => { throw new Error('no'); } }), 'senza memoria il contatore vale solo per quella pagina');
}
// ---------- la classifica della lega (passo 4.3) ----------
{
  const C = { ...H.classifica, righe: 3 }, S = { coppe: 120, record: 200 };
  ok(N.classificaLega(null, S, C).length === 0 && N.classificaLega([], S, C).length === 0, 'classifica: senza righe ci sono leghe');
  const r = (lega, io, squadra, coppe, record, extra = {}) => ({ lega_id: lega, lega: lega === 'a' ? 'Titano' : 'Un nome lunghissimo di lega', iscritti: 9, io, squadra, allenatore: 'Al', colore: '#7B4DFF', iniziali: 'ab', stemma: null, coppe, record, ...extra });
  const righe = [
    r('a', false, 'Falchi', 300, 300), r('a', false, 'Orsi', 300, 300), r('a', false, 'Lupi', 250, 260), r('a', false, 'Gufi', 200, 200),
    // la mia riga: le coppe vengono dal telefono (120), non da quelle salvate (999)
    r('a', true, 'Io', 999, 999, { colore: 'red;background:url(x)', stemma: 'javascript:alert(1)' }),
    r('b', true, 'Io B', null, null),
  ];
  const [a, b] = N.classificaLega(righe, S, C);
  ok(a.nome === 'Titano' && b.nome.length <= C.nome, 'classifica: nomi delle leghe sbagliati');
  ok(a.righe.length === 3 && a.righe.map((x) => x.posto).join() === '1,1,3', `classifica: i primi e i posti a pari coppe (${a.righe.map((x) => x.posto)})`);
  ok(a.mia && a.mia.io && a.mia.coppe === 120 && a.mia.posto === 5, `classifica: la mia riga oltre i primi (${JSON.stringify(a.mia)})`);
  ok(a.mia.colore === null && a.mia.stemma === null && a.mia.iniziali === 'AB', 'classifica: colore o stemma strani passano');
  ok(a.altri === 4 && b.altri === 8, `classifica: chi non gioca (${a.altri}, ${b.altri})`);
  ok(b.righe.length === 1 && b.righe[0].io && b.righe[0].posto === 1 && !b.mia, 'classifica: da solo nella lega');
}
// ---------- la striscia del fantasy (passo 4.2) ----------
{
  const ora = Date.parse('2026-12-16T12:00:00Z'), F = H.fantasy, tra = (h) => new Date(ora + h * 3600000).toISOString();
  ok(N.statoFantasy(null, ora, F) === null && N.statoFantasy([], ora, F) === null, 'fantasy: senza leghe compare la striscia');
  const due = [
    { lega: 'Titano', attiva: true, giornata: 14, scade_at: tra(5), fatta: true },
    { lega: 'Borgo', attiva: true, giornata: 14, scade_at: tra(5), fatta: false },
  ];
  const f = N.statoFantasy(due, ora, F);
  ok(f && f.tipo === 'fare' && f.lega === 'Borgo' && f.resta === 5 * 3600000, `fantasy: la formazione da fare non si vede (${JSON.stringify(f)})`);
  ok(N.statoFantasy(due.map((r) => ({ ...r, fatta: true })), ora, F).tipo === 'ok', 'fantasy: tutto fatto ma «da fare»');
  ok(N.statoFantasy(due.map((r) => ({ ...r, scade_at: tra(24 * 10) })), ora, F).tipo === 'ok', 'fantasy: scadenza lontana mostrata in evidenza');
  ok(N.statoFantasy(due.map((r) => ({ ...r, scade_at: null, giornata: null })), ora, F).lega === 'Titano', 'fantasy: senza giornate non c\'è la prima lega');
  ok(N.statoFantasy([{ lega: 'X', attiva: false, scade_at: tra(1), fatta: false }], ora, F).tipo === 'ok', 'fantasy: lega non partita con formazione da fare');
  ok(N.statoFantasy([{ lega: 'Un nome davvero lunghissimo di lega', attiva: true, scade_at: tra(1), fatta: true }], ora, F).lega.length <= F.nome, 'fantasy: nome della lega troppo lungo');
  ok(T.scadeTra(5 * 3600000 + 1) === 'scade tra 5 h' && T.scadeTra(25 * 60000) === 'scade tra 25 min' && T.scadeTra(10) === 'scade tra 1 min', 'fantasy: conto alla rovescia');
  ok(T.lega('Titano') === 'Lega Titano' && T.lega('Lega del Borgo') === 'Lega del Borgo', 'fantasy: «Lega» davanti al nome');
  ok(/^https:\/\/fantatitano\.site\//.test(F.formazione) && /^https:\/\/fantatitano\.site\//.test(F.lega), 'fantasy: i link non vanno a fantatitano.site');
}

// ---------- collezione e livelli (Alex, 17/12) ----------
{
  const C = N.nuovo();
  ok(Object.keys(C.collezione).length === CARTE.length && Object.values(C.collezione).every((c) => c.livello === 1 && c.copie === 0), 'collezione nuova: tutte al livello 1, zero copie');
  // le rarità escono coi loro pesi: 20000 carte pescate, ogni rarità entro un punto dal suo peso
  const fuori = N.pesca(N.aperte(C), 20000, seme(11)), per = {};
  for (const [k, n] of Object.entries(fuori)) per[carta(k).rarita] = (per[carta(k).rarita] || 0) + n;
  const tot = Object.values(H.rarita).reduce((a, b) => a + b, 0);
  ok(Object.keys(H.rarita).filter((r) => r !== 'leggendaria').every((r) => Math.abs((per[r] || 0) / 20000 - H.rarita[r] / tot) < 0.01), `pesi delle rarità: ${JSON.stringify(per)}`);
  ok(!fuori.fusco && !fuori.prandelli && !fuori.tito, 'nelle buste escono carte chiuse dal cammino');
  // una busta pronta porta carte nella collezione
  C.buste[0] = { tipo: 'oro', apre: 0 };
  const d = N.apri(C, 0, 1, seme(12)), copie = Object.values(C.collezione).reduce((a, c) => a + c.copie, 0);
  ok(d && Object.values(d.carte).reduce((a, b) => a + b, 0) === H.buste.oro.carte && copie === H.buste.oro.carte, `busta d'oro: ${H.buste.oro.carte} carte nella collezione (${copie})`);
  // salire di livello: servono copie e monete, si pagano, al tetto ci si ferma
  const k = 'nanni';
  C.collezione[k] = { livello: 1, copie: 1 }; C.monete = 1000;
  ok(N.prossimo(C, k).puo === false && N.sali(C, k) === 0, 'si sale di livello senza abbastanza copie');
  C.collezione[k].copie = H.livelli.carte.comune[0];
  ok(N.sali(C, k, 1) === 2 && C.collezione[k].copie === 0 && C.monete === 1000 - H.livelli.monete[0], 'salire al livello 2 non paga copie e monete');
  C.collezione[k] = { livello: LIVELLI_CARTE.massimo, copie: 9999 }; C.monete = 1e9;
  ok(N.prossimo(C, k) === null && N.sali(C, k) === 0, 'si sale oltre il tetto');
  C.collezione.fusco = { livello: 1, copie: 100 };
  ok(N.sali(C, 'fusco') === 0, 'sale di livello una carta chiusa dal cammino');
  ok(JSON.stringify(N.livelliDi(C, ['nanni', 'tordella'])) === `{"nanni":${LIVELLI_CARTE.massimo},"tordella":1,"torri":1}`, 'livelli del mazzo e delle torri per la partita');
  ok(CARTE.every((c) => H.livelli.carte[carta(c).rarita].length === LIVELLI_CARTE.massimo - 1 && H.livelli.carte[carta(c).rarita].every((n, i, l) => n >= 1 && (!i || n >= l[i - 1]))) && H.livelli.monete.length === LIVELLI_CARTE.massimo - 1, 'i costi non arrivano fino al livello più alto delle carte');
  // più una carta è rara, meno copie servono (27/12)
  C.collezione.rovesciata = { livello: 5, copie: 0 }; C.collezione.fallo = { livello: 5, copie: 0 };
  ok(N.prossimo(C, 'rovesciata').carte === H.livelli.carte.epica[4] && N.prossimo(C, 'rovesciata').carte < N.prossimo(C, 'fallo').carte, 'un\'epica chiede tante copie quante una comune');
  // le torri (Alex, 26/12): salgono con l'esperienza, fino al loro massimo, e la fine partita lo dice
  const X = N.nuovo(), soglie = H.esperienza.livelli;
  ok(soglie.length >= LIVELLI_TORRI.massimo, 'l\'esperienza non arriva fino al livello più alto delle torri');
  ok(N.livelloTorri(X) === 1 && N.versoTorri(X).servono === soglie[1], 'torri nuove: non al livello 1');
  X.esperienza = soglie[1] - 1;
  ok(N.registra(X, 'sconfitta').torri === 2 && N.livelloTorri(X) === 2 && N.livelliDi(X, ['nanni']).torri === 2, 'le torri non salgono con l\'esperienza');
  ok(N.registra(X, 'sconfitta').torri === null, 'le torri salgono senza cambiare livello');
  X.esperienza = 1e6;
  ok(N.livelloTorri(X) === LIVELLI_TORRI.massimo && N.versoTorri(X) === null, 'le torri vanno oltre il massimo');
  ok(N.forza(X, ['nanni', 'tordella', 'fallo']) === Math.round((3 + LIVELLI_TORRI.massimo) / 4 * 10) / 10, 'forza del mazzo');
  // un salvataggio con collezione strana si mette in ordine; uno di prima ne riceve una nuova
  const strano = N.leggi(JSON.stringify({ ...N.nuovo(), collezione: { nanni: { livello: 99, copie: -4 }, inventata: { livello: 3, copie: 3 } } }));
  ok(strano.collezione.nanni.livello === LIVELLI_CARTE.massimo && strano.collezione.nanni.copie === 0 && !strano.collezione.inventata && strano.collezione.tordella.livello === 1, 'collezione salvata non messa in ordine');
  const vecchio = { ...N.nuovo() }; delete vecchio.collezione;
  ok(Object.keys(N.leggi(JSON.stringify(vecchio)).collezione).length === CARTE.length, 'un salvataggio di prima resta senza collezione');
}

// ---------- la Curva e il Pullman (Alex, 27/12) ----------
{
  ok(['curva', 'pullman'].every((k) => CARTE.includes(k) && ruoloDi(k) === 'T' && existsSync(new URL(`../public/${figuraDi(k)}`, import.meta.url)) && existsSync(new URL(`../public/tre-torri/figurine/${k}.webp`, import.meta.url))), 'tifosi: manca la carta, il disegno o la tavola');
  ok(FIGURINE.locali.every((k) => (FIGURINE.alto[k] || k.endsWith('_fluido')) && existsSync(new URL(`../public/tre-torri/figurine/${k}.webp`, import.meta.url))), 'tifosi: una tavola locale manca o non ha la misura');
  ok(['curva', 'pullman'].every((k) => !carta(k).modello && H.negozio.carteBase.includes(k) && !N.bloccata(N.nuovo(), k)), 'tifosi: non sono persone vere, escono nelle casse e si usano da subito');
  const sp = schedaDi('pullman'), m = CLASSI.pullman.manda;
  const s = nuovaPartita(3, [['pullman', ...MAZZO_INIZIALE.slice(1)], MAZZO_INIZIALE]);
  s.giocatori[0].mano = ['pullman', 'nanni', 'fallo', 'azzurro'];
  ok(!!giocata(s, 0, 'pullman', 9000, 23000), 'pullman: non si può giocare');
  let scesi = 0, primo = 0;
  for (let i = 0; i < CLASSI.pullman.durata + 50; i++) { passo(s); for (const e of s.eventi) if (e.t === 'scende') { scesi += m.quanti; primo ||= s.passo; } }
  ok(sp.numeri.some(([, v]) => v === T.tifosi(scesi)) && scesi === 10, `pullman: la scheda non dice quanti scendono davvero (${scesi}): ${JSON.stringify(sp.numeri)}`);
  ok(primo === ENTRATA + m.prima + 1 && !s.unita.some((u) => u.carta === 'pullman'), `pullman: prima discesa al passo ${primo}, o resta in campo`);
  const muto = s.unita.concat(s.torri).every((x) => Number.isInteger(x.x) && Number.isInteger(x.vita));
  ok(muto, 'pullman: numeri non interi in partita');
}

// ---------- le missioni del giorno e della settimana (Alex, 26/12) ----------
{
  const V = H.missioni, COSE = ['partite', 'vittorie', 'corone', 'buste', 'livelli'];
  ok(N.PERIODI.every((p) => V[p].giri.every((g) => g.length === 3 && new Set(g.map((m) => m.cosa)).size === 3 && g.every((m) => COSE.includes(m.cosa) && m.quante > 0 && T.missione[m.cosa](m.quante))) && H.buste[V[p].tutte]), 'missioni: una terna non va');
  // sabato 26/12/2026 a mezzogiorno in Italia: mancano 12 ore al giorno nuovo e un giorno e mezzo a lunedì
  const sabato = Date.parse('2026-12-26T11:00:00Z'), M = N.missioni(N.nuovo(), sabato);
  ok(M.giorno.resta === 12 * ORA && M.settimana.resta === 36 * ORA, `missioni: mancano ${M.giorno.resta / ORA} h e ${M.settimana.resta / ORA} h`);
  // si contano le partite con l'ora; abbandonate o senza ora no
  const S = N.nuovo(), conta = (cosa, p = 'settimana') => S.missioni[p].fatte[cosa] || 0;
  N.registra(S, 'sconfitta');
  ok(conta('partite') === 0, 'missioni: conta una partita abbandonata');
  N.registra(S, 'vittoria', { ora: sabato, corone: 2 }); N.registra(S, 'sconfitta', { ora: sabato, corone: 9 });
  ok(conta('partite') === 2 && conta('vittorie') === 1 && conta('corone') === 5 && conta('corone', 'giorno') === 5, `missioni: conti ${JSON.stringify(S.missioni)}`);
  // il giorno dopo il giorno riparte e la settimana no; dal lunedì anche la settimana
  N.missioni(S, sabato + 13 * ORA);
  ok(conta('partite', 'giorno') === 0 && conta('partite') === 2, 'missioni: domenica il giorno non riparte, o riparte la settimana');
  N.missioni(S, sabato + 37 * ORA);
  ok(conta('partite') === 0, 'missioni: lunedì la settimana non riparte');
  // i premi: solo a missione fatta, una volta sola; con tutte e tre la busta, e il giorno dopo non si prende più
  const P2 = N.nuovo(), m0 = N.missioni(P2, sabato).giorno, prima = P2.monete;
  ok(N.prendiMissione(P2, 'giorno', 0, sabato) === null && N.prendiMissione(P2, 'giorno', N.TUTTE, sabato) === null, 'missioni: un premio prima di farla');
  for (const m of m0.lista) P2.missioni.giorno.fatte[m.cosa] = m.quante;
  ok(N.missioniPronte(P2, sabato) === 4, `missioni: pronte ${N.missioniPronte(P2, sabato)}`);
  const d = N.prendiMissione(P2, 'giorno', 0, sabato);
  ok(d && P2.monete === prima + V.giorno.premio.monete && P2.esperienza === V.giorno.premio.xp, 'missioni: il premio non arriva');
  ok(N.prendiMissione(P2, 'giorno', 0, sabato) === null, 'missioni: lo stesso premio due volte');
  const b = N.prendiMissione(P2, 'giorno', N.TUTTE, sabato, seme(3));
  ok(b && Object.values(b.busta.carte).reduce((a, n) => a + n, 0) === H.buste[V.giorno.tutte].carte && N.prendiMissione(P2, 'giorno', N.TUTTE, sabato) === null, 'missioni: la busta di chi le fa tutte');
  ok(N.prendiMissione(P2, 'giorno', 1, sabato + 24 * ORA) === null, 'missioni: si prende un premio di ieri');
  ok(['anno', '__proto__', null].every((p) => N.prendiMissione(P2, p, 0, sabato) === null) && [5, -1, 'x', null, '__proto__'].every((q) => N.prendiMissione(P2, 'settimana', q, sabato) === null), 'missioni: un premio che non esiste');
  // un salvataggio rovinato si mette in ordine, uno buono resta
  const rotto = N.leggi(JSON.stringify({ ...N.nuovo(), missioni: { giorno: { n: 5, fatte: { partite: 'tante', corone: 2, altro: 4 }, prese: [0, 7, 'tutte', 0] }, settimana: 'x' } }));
  ok(JSON.stringify(rotto.missioni) === '{"giorno":{"n":5,"fatte":{"corone":2},"prese":[0,"tutte"]},"settimana":{"n":0,"fatte":{},"prese":[]}}', `missioni salvate: ${JSON.stringify(rotto.missioni)}`);
}

// ---------- il mercato del giorno (Alex, 28/12) ----------
{
  const M = H.mercato, sabato = Date.parse('2026-12-26T11:00:00Z'), GIORNO = 24 * ORA;
  const V = [...H.negozio.carteBase, 'babboni', 'liverani'];
  ok(['quante', 'prezzo', 'pesi'].every((v) => Object.keys(H.rarita).every((r) => Number.isInteger(M[v][r]) && M[v][r] > 0)), 'mercato: a una rarità manca un numero');
  // sempre lo stesso nello stesso giorno, per tutti; ogni carta una volta; mai chiuse, da trovare o non vendibili
  const viste = new Set(), giri = [];
  for (let g = 0; g < 60; g++) {
    const S = N.nuovo(), m = N.mercato(S, sabato + g * GIORNO, V), carte = m.offerte.map((o) => o.carta);
    ok(m.resta === 12 * ORA && !m.gratis.presa && m.gratis.monete === M.gratis, `mercato: ${JSON.stringify(m).slice(0, 120)}`);
    ok(carte.length === M.offerte && new Set(carte).size === carte.length && carte.every((k) => V.includes(k) && !N.bloccata(S, k)), `mercato, giorno ${g}: ${carte}`);
    ok(m.offerte.every((o) => o.quante === M.quante[o.rarita] && o.prezzo === M.prezzo[o.rarita]), 'mercato: prezzo o copie di un\'altra rarità');
    ok(JSON.stringify(N.mercato(N.nuovo(), sabato + g * GIORNO + 11 * ORA, V.slice().reverse()).offerte.map((o) => o.carta)) === JSON.stringify(carte), 'mercato: nello stesso giorno cambia');
    carte.forEach((k) => viste.add(k)); giri.push(carte.join());
  }
  ok(viste.size === V.filter((k) => !N.bloccata(N.nuovo(), k)).length && new Set(giri).size > 3, `mercato: sempre le stesse carte (${[...viste]})`);
  // con Tito e Liverani aperti si vedono anche loro, meno spesso delle altre
  const conta = {};
  for (let g = 0; g < 600; g++) { const S = N.nuovo(); S.chiuse = []; S.collezione.liverani.copie = 1; for (const o of N.mercato(S, sabato + g * GIORNO, V).offerte) conta[o.carta] = (conta[o.carta] || 0) + 1; }
  ok(conta.tito > 0 && conta.liverani > 0 && Math.max(conta.tito, conta.liverani) < Math.min(conta.curva, conta.fallo), `mercato: quanto spesso ${JSON.stringify(conta)}`);
  // il regalo una volta al giorno, il giorno dopo di nuovo
  const S = N.nuovo(); S.monete = 100;
  ok(N.prendiMercato(S, N.GRATIS, sabato, V).monete === M.gratis && S.monete === 100 + M.gratis && N.prendiMercato(S, N.GRATIS, sabato + 11 * ORA, V) === null, 'mercato: il regalo due volte');
  ok(N.prendiMercato(S, N.GRATIS, sabato + 13 * ORA, V) !== null, 'mercato: dopo mezzanotte il regalo non torna');
  // una carta: monete via, copie dentro, una volta sola; senza monete, o una carta che oggi non c'è, niente
  const o = N.mercato(S, sabato, V).offerte[0], P = N.nuovo(); P.monete = o.prezzo;
  const d = N.prendiMercato(P, o.carta, sabato, V);
  ok(d && d.quante === o.quante && P.monete === 0 && P.collezione[o.carta].copie === o.quante && N.mercato(P, sabato, V).offerte.find((x) => x.carta === o.carta).presa, `mercato: ${JSON.stringify(d)}`);
  P.monete = 9999;
  ok(N.prendiMercato(P, o.carta, sabato, V) === null && P.monete === 9999, 'mercato: la stessa carta due volte');
  const Z = N.nuovo(); Z.monete = o.prezzo - 1;
  ok(N.prendiMercato(Z, o.carta, sabato, V) === null && Z.monete === o.prezzo - 1, 'mercato: si compra senza monete');
  Z.monete = 9999;
  ok(['tito', 'fusco', 'liverani', 'x', '__proto__', '', null].every((k) => N.prendiMercato(Z, k, sabato, V) === null), 'mercato: una carta che non si può comprare');
  // al livello massimo non si offre più
  const X = N.nuovo(); X.collezione[o.carta].livello = LIVELLI_CARTE.massimo;
  ok(!N.mercato(X, sabato, V).offerte.some((x) => x.carta === o.carta), 'mercato: una carta già al massimo');
  // un salvataggio rovinato si mette in ordine
  const rotto = (m) => JSON.stringify(N.leggi(JSON.stringify({ ...N.nuovo(), mercato: m })).mercato);
  ok(rotto({ n: 5, prese: ['curva', 'gratis', 'curva', 'boh', 3] }) === '{"n":5,"prese":["gratis","curva"]}' && rotto('x') === '{"n":0,"prese":[]}' && rotto(undefined) === '{"n":0,"prese":[]}', `mercato salvato: ${rotto({ n: 5, prese: ['curva', 'gratis'] })}`);
}

// ---------- le figurine guardano dove vanno (Alex, 27/12: tifosi verso sinistra che guardavano a destra) ----------
// (in volo: senza l'ombra, che per disegnarsi vuole la pagina)
for (const [giro, sinistra] of [[-Math.PI / 2, true], [Math.PI / 2, false]]) {
  const f = creaFigurina('curva', true);
  f.radice.rotation.y = giro; animaFigurina(f, 1.5, 0.05);
  // lo specchio sta nella texture: three.js ignora il segno della scala delle immagini piatte
  ok(f.riga === FIGURINE.gesti.lato && (f.mappa.repeat.x < 0) === sinistra && f.immagine.scale.x > 0, `figurina: di lato verso ${sinistra ? 'sinistra' : 'destra'}`);
  ok(f.mappa.offset.x >= 0 && f.mappa.offset.x + f.mappa.repeat.x >= -1e-9, 'figurina: il fotogramma specchiato resta nella tavola');
}
{
  // chi scende dal pullman non corre mai più di «svelto» volte la sua velocità
  const f = creaFigurina('curva', true);
  natoFigurina(f, 2, 1, -1.8, 1);
  const v = VELOCITA.veloce * PASSI_SECONDO / 1000, p = v * 0.05;
  let svelto = 0, qui = [2, 1];
  for (let i = 0; i < 100 && f.esce; i++) { inseguiPosto(f, 0, -1.8 - i * p, v, 0.05, []); const ora = f.via ? [f.via[0], f.via[1] - 1.8 - i * p] : qui; svelto = Math.max(svelto, Math.hypot(ora[0] - qui[0], ora[1] - qui[1]) / 0.05); qui = ora; }
  ok(svelto > 1 && svelto <= v * FIGURINE.scende.svelto + 0.01, `tifosi che scendono: ${svelto.toFixed(2)} caselle al secondo`);
}

if (errori) { console.log(`home nuova: ${errori} errori`); process.exit(1); }
console.log('home nuova: tutto a posto');

// Prove delle regole della home nuova (src/casa/nuova/stato.js), senza browser: trofei e arene, buste a tempo,
// corone, contenuto delle buste, miglioramenti, mazzo. Uso: node scripts/prova-home-nuova.mjs
import { HOME_NUOVA as H } from '../src/config.js';
import { CARTE, MAZZO_INIZIALE } from '../src/casa/nuova/carte.js';
import * as N from '../src/casa/nuova/stato.js';
import { existsSync } from 'node:fs';

let errori = 0;
const ok = (cond, cosa) => { if (!cond) { errori++; console.log('✗ ' + cosa); } };
// un caso sempre uguale
const seme = (s) => () => ((s = (s * 1664525 + 1013904223) >>> 0) / 2 ** 32);
const ORA = 3600e3;

// le carte: figure esistenti, mazzo iniziale di 8 carte dell'arena 1
for (const c of CARTE) ok(existsSync(c.squadra ? `public/img/ritratti-carte/${c.squadra}-${c.id}-256.webp` : `public/img/nuova/azione-${c.tipo}.svg`), `figura della carta ${c.id}`);
ok(MAZZO_INIZIALE.length === 8 && new Set(MAZZO_INIZIALE).size === 8, 'il mazzo iniziale ha 8 carte diverse');
ok(MAZZO_INIZIALE.every((id) => CARTE.find((c) => c.id === id).arena === 1), 'il mazzo iniziale è tutto dell\'arena 1');

// vittoria: trofei, monete, busta nel primo posto libero secondo il giro
let S = N.nuovo(), t = 1e12;
let r = N.partita(S, { esito: 'vinta', corone: 3 }, t);
ok(r.trofei === H.trofei.vinta && S.trofei === H.trofei.vinta, 'una vittoria dà i trofei');
ok(r.busta === H.giro[0] && S.buste[0] && S.buste[0].tipo === H.giro[0], 'una vittoria dà la prima busta del giro');
ok(S.corone.n === 3, 'le corone si contano');
// sconfitta: non si scende sotto l'arena raggiunta
S.trofei = H.arene[1].da + 10; S.arenaMax = N.arenaDi(S.trofei);
r = N.partita(S, { esito: 'persa' }, t);
ok(S.trofei === H.arene[1].da && r.trofei === -10, 'perdendo non si scende sotto l\'arena raggiunta');
// arena nuova
S.trofei = H.arene[2].da - 5; r = N.partita(S, { esito: 'vinta' }, t);
ok(r.arena === 2 && S.arenaMax === 2, 'si passa all\'arena dopo');
// posti pieni: niente busta
S = N.nuovo(); for (let i = 0; i < H.posti; i++) N.partita(S, { esito: 'vinta' }, t);
r = N.partita(S, { esito: 'vinta' }, t);
ok(r.pieni && r.busta === null && S.buste.every(Boolean), 'con i posti pieni la vittoria non dà buste');

// buste: una alla volta, tempo, apertura subito con i diamanti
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
const tot = dentro.carte.reduce((s, c) => s + c.quanti, 0), B = H.buste[tipo1];
ok(tot >= B.carte[0] && tot <= B.carte[1], `le carte della busta sono tra ${B.carte[0]} e ${B.carte[1]} (${tot})`);
ok(dentro.carte.every((c) => CARTE.find((k) => k.id === c.id).arena <= S.arenaMax + 1), 'nelle buste solo carte delle arene raggiunte');

// contenuto: rare sicure, nessuna carta di arene lontane, sempre uguale con lo stesso seme
for (const [tipo, B] of Object.entries(H.buste)) for (let a = 0; a < H.arene.length; a++) for (let s = 1; s < 30; s++) {
  const d = N.contenuto(tipo, a, seme(s)), n = d.carte.reduce((x, c) => x + c.quanti, 0);
  if (n < B.carte[0] || n > B.carte[1]) { ok(false, `${tipo} arena ${a + 1}: ${n} carte`); break; }
  const rare = d.carte.filter((c) => CARTE.find((k) => k.id === c.id).rarita !== 'comune').reduce((x, c) => x + c.quanti, 0);
  if (rare < B.rare) { ok(false, `${tipo} arena ${a + 1}: ${rare} rare, ne servono ${B.rare}`); break; }
}
ok(JSON.stringify(N.contenuto('oro', 3, seme(5))) === JSON.stringify(N.contenuto('oro', 3, seme(5))), 'stesso seme, stessa busta');

// corone: si riempiono, si apre una volta, si ricomincia il giorno dopo
S = N.nuovo();
for (let i = 0; i < 4; i++) N.partita(S, { esito: 'vinta', corone: 3 }, t);
ok(S.corone.n === H.corone.servono && N.coronePronte(S, t), 'la busta delle corone si riempie');
ok(N.apriCorone(S, t, seme(3)) && !N.coronePronte(S, t), 'la busta delle corone si apre una volta');
r = N.partita(S, { esito: 'vinta', corone: 3 }, t + 1);
ok(r.corone === 0, 'aperta la busta, le corone di oggi non contano più');
ok(N.partita(S, { esito: 'vinta', corone: 2 }, t + H.corone.ore * ORA).corone === 2 && S.corone.n === 2, 'il giorno dopo si ricomincia');

// migliorare: copie e monete, poi esperienza e livello del giocatore
S = N.nuovo(); const p = N.perMigliorare(S, 'bernardi');
ok(!N.migliora(S, 'bernardi'), 'senza copie non si migliora');
S.carte.bernardi.copie = p.copie; S.monete = p.monete;
ok(N.migliora(S, 'bernardi') && S.carte.bernardi.livello === 2 && S.monete === 0 && S.carte.bernardi.copie === 0, 'migliorare spende copie e monete');
ok(S.esperienza > 0 && N.livelloGiocatore(0) === 1 && N.livelloGiocatore(H.esperienza.livelli[2]) === 3, 'esperienza e livello del giocatore');

// mazzo: cambio di carta, scambio se è già nel mazzo, fiato medio
S = N.nuovo(); S.carte.barriera = { livello: 1, copie: 0 };
ok(N.cambia(S, 0, 'barriera') && S.mazzi[0][0] === 'barriera', 'una carta della collezione entra nel mazzo');
ok(N.cambia(S, 1, 'barriera') && S.mazzi[0][1] === 'barriera' && S.mazzi[0][0] === MAZZO_INIZIALE[1], 'una carta già nel mazzo si scambia di posto');
ok(!N.cambia(S, 0, 'rosso'), 'una carta non trovata non entra nel mazzo');
ok(S.mazzi[1].join() === MAZZO_INIZIALE.join(), 'gli altri mazzi non cambiano');
ok(N.fiatoMedio(MAZZO_INIZIALE) === 3.3, `fiato medio del primo mazzo (${N.fiatoMedio(MAZZO_INIZIALE)})`);

// salvataggio: si rilegge uguale, uno rovinato riparte da capo
S = N.nuovo(); N.partita(S, { esito: 'vinta', corone: 1 }, t);
ok(JSON.stringify(N.leggi(JSON.stringify(S))) === JSON.stringify(S), 'lo stato salvato si rilegge uguale');
// un salvataggio di quando i mazzi erano 3: i 3 restano, gli altri partono dal mazzo iniziale
const vecchio = N.nuovo(); vecchio.mazzi = vecchio.mazzi.slice(0, 3); vecchio.mazzi[2] = [...MAZZO_INIZIALE].reverse(); vecchio.attivo = 2;
const riletto = N.leggi(JSON.stringify(vecchio));
ok(riletto.mazzi.length === H.mazzi && riletto.mazzi[2][0] === MAZZO_INIZIALE[7] && riletto.mazzi[4].join() === MAZZO_INIZIALE.join() && riletto.attivo === 2, 'i mazzi salvati restano e quelli nuovi si aggiungono');
ok(N.leggi(JSON.stringify({ ...vecchio, attivo: 9 })).attivo === 0, 'un mazzo in uso che non c\'è torna al primo');
ok(N.leggi('{rotto').trofei === H.inizio.trofei && N.leggi(null).monete === H.inizio.monete, 'uno stato rovinato riparte da capo');

console.log(errori ? `home nuova: ${errori} errori` : 'home nuova: tutto a posto');
process.exitCode = errori ? 1 : 0;

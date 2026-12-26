/* Prova della partita in diretta senza rete vera: la stanza del server (server/src/stanza.js) e due telefoni finti
   (tre-torri/sim/segui.js) che giocano col bot, con un orologio finto e messaggi che arrivano in ritardo (da 20 a
   250 ms, in ordine come su un WebSocket). Alla fine i due telefoni e il server devono avere la stessa partita.
   Prova anche: resa, telefono che esce e rientra, telefono che non torna più, stanza piena, mazzo sbagliato,
   versione sbagliata, chi crea la sfida ed esce prima che arrivi l'altro, stanza che nessuno raggiunge, i livelli delle
   carte (chi ha il numero di partita li riceve dal server delle coppe, finto, prima del via; se non arrivano si parte
   dopo DIRETTA.livelli al primo livello).
   Uso: node scripts/prova-diretta.mjs */
import { nuovaStanza, entra, ricevi, avanza, esce, risultati, livelliArrivati, daChiedere } from '../server/src/stanza.js';
import * as Sala from '../server/src/sala.js';
import { segui, turno, avanzaFino } from '../tre-torri/sim/segui.js';
import { nuovoBot, pensa } from '../tre-torri/sim/bot.js';
import { improntaStato } from '../tre-torri/sim/partita.js';
import { DIRETTA, MAZZO_INIZIALE, PASSO_MS, LIVELLI_CARTE, LIVELLI_TORRI, TORRI } from '../tre-torri/sim/config.js';
import { HOME_NUOVA } from '../src/config.js';

let errori = 0;
const ok = (cond, cosa) => { if (!cond) { errori++; console.log('✗ ' + cosa); } };
const seme = (s) => () => ((s = (s * 1664525 + 1013904223) >>> 0) / 2 ** 32);
const ALTRO = ['fusco', 'ulizio', 'nanni', 'pasolini', 'azzurro', 'bernardi', 'contropiede', 'rovesciata'];

/* Una partita intera. piano: cosa succede e quando, in millesimi (esce: [lato, da, a o null], resa: [lato, ora],
   livelli: il livello di tutte le carte che il server delle coppe finto manda a chi ha il numero di partita, dopo
   300 ms; muto: il server delle coppe non risponde). Torna stanza, telefoni e i messaggi ricevuti da ognuno. */
// i livelli finti del server delle coppe, per default: tutte le carte al livello 3
const LIVELLO_FINTO = 3;
function partita(n, piano = {}) {
  const caso = seme(n), rete = seme(n * 7 + 1);
  const st = nuovaStanza(0, caso);
  const tel = [0, 1].map((lato) => ({ lato, f: null, bot: nuovoBot(lato, 'medio', n + lato), chiave: null, dentro: false, coda: [], su: [], numero: 0, visti: [], fine: null }));
  let ora = 0;
  // un messaggio parte ora e arriva dopo 20-250 ms, mai prima del precedente sulla stessa strada
  const spedisci = (coda, m) => { const ultimo = coda.length ? coda[coda.length - 1].quando : 0; coda.push({ quando: Math.max(ultimo, ora + 20 + Math.floor(rete() * 230)), m: JSON.parse(JSON.stringify(m)) }); };
  const dalServer = (out) => { for (const { lato, m } of out) if (lato !== null && tel[lato].dentro) spedisci(tel[lato].coda, m); };
  // come il Durable Object: chiede i livelli di chi ha il numero di partita, la risposta arriva 300 ms dopo
  const chieste = [];
  const chiedi = () => { for (const l of daChiedere(st)) { st.giocatori[l].chiesto = true; if (!piano.muto) chieste.push({ quando: ora + 300, lato: l }); } };
  const entraTel = (t, mazzo) => {
    t.dentro = true;
    // nelle partite pari il lato 0 ha il numero di partita della classifica generale, il lato 1 no (un'amichevole)
    const partita = n % 2 === 0 && t.lato === 0 ? `00000000-0000-4000-8000-00000000000${n}` : undefined;
    const out = entra(st, { t: 'entra', v: DIRETTA.versione, nome: `Prova ${t.lato}`, mazzo, chiave: t.chiave, partita }, ora);
    // la risposta a chi entra non ha ancora il lato giusto se è un errore: qui va sempre al telefono che entra
    for (const o of out) if (o.lato === null) spedisci(t.coda, o.m); else spedisci(tel[o.lato].coda, o.m);
    chiedi();
  };
  const mazzi = [MAZZO_INIZIALE, ALTRO];
  entraTel(tel[0], mazzi[0]);
  const fine = 600000;
  for (ora = 0; ora < fine; ora += PASSO_MS / 2) {
    // l'arrivo del secondo telefono
    if (ora === (piano.secondo ?? 1000)) entraTel(tel[1], mazzi[1]);
    for (const t of tel) {
      // uscite e rientri
      const e = piano.esce && piano.esce[0] === t.lato ? piano.esce : null;
      if (e && ora === e[1]) { t.dentro = false; t.coda = []; dalServer(esce(st, t.lato, ora)); }
      if (e && e[2] !== null && ora === e[2]) entraTel(t, mazzi[t.lato]);
      if (piano.resa && piano.resa[0] === t.lato && ora === piano.resa[1]) spedisci(t.su, { t: 'resa' });
      // i messaggi arrivati al telefono
      while (t.coda.length && t.coda[0].quando <= ora) {
        const m = t.coda.shift().m;
        t.visti.push(m.t);
        if (m.t === 'attesa') t.chiave = m.chiave;
        if (m.t === 'via') { t.chiave = m.chiave; t.f = segui(m); }
        if (m.t === 'turno' && t.f) turno(t.f, m);
        if (m.t === 'fine') t.fine = m;
      }
      // il telefono va avanti fin dove può, e il bot pensa sulla copia della partita, poi manda la giocata
      if (t.f && t.dentro) {
        avanzaFino(t.f, Infinity);
        if (t.f.s.fase !== 'fine') {
          const copia = structuredClone(t.f.s), g = pensa(copia, t.bot);
          if (g) spedisci(t.su, { t: 'gioca', n: t.numero++, carta: g.idCard, x: g.x, y: g.y });
        }
      }
      // i messaggi arrivati al server
      while (t.su.length && t.su[0].quando <= ora) { const m = t.su.shift().m; if (t.dentro) dalServer(ricevi(st, t.lato, m, ora)); }
    }
    while (chieste.length && chieste[0].quando <= ora) {
      const c = chieste.shift(), n = piano.livelli ?? LIVELLO_FINTO;
      dalServer(livelliArrivati(st, c.lato, Object.fromEntries([...st.giocatori[c.lato].mazzo, 'torri'].map((k) => [k, n])), ora));
    }
    dalServer(avanza(st, ora));
    if (st.chiusa || (st.finita && tel.every((t) => !t.dentro || t.fine))) break;
  }
  for (const t of tel) if (t.f) avanzaFino(t.f, Infinity);
  return { st, tel };
}

// 1. partite intere bot contro bot: i due telefoni e il server finiscono uguali
for (const n of [1, 2, 3, 4, 5]) {
  const { st, tel } = partita(n);
  const imp = improntaStato(st.s);
  ok(st.finita && st.s.esito, `partita ${n}: finita sul server`);
  ok(tel.every((t) => t.fine && t.fine.impronta === imp && improntaStato(t.f.s) === imp), `partita ${n}: i telefoni hanno visto un'altra partita`);
  ok(st.giocate.length > 10 && st.giocate.every((g) => g.passo >= DIRETTA.ritardo), `partita ${n}: giocate ${st.giocate.length}`);
  if (n === 1) console.log(`partita 1: ${st.giocate.length} giocate, esito ${JSON.stringify(st.s.esito)}`);
  // il risultato per il server delle coppe: solo per chi ha il numero di partita, giusto, e una volta sola
  const r = risultati(st), atteso = st.s.esito.vince === -1 ? 'pareggio' : st.s.esito.vince === 0 ? 'vittoria' : 'sconfitta';
  if (n % 2 === 0) ok(r.length === 1 && r[0].id.endsWith(String(n)) && r[0].esito === atteso && Number.isInteger(r[0].corone) && r[0].corone === st.s.esito.corone[Number(r[0].id.endsWith(String(n)) ? st.giocatori.findIndex((g) => g.partita === r[0].id) : 0)] && r[0].arreso === false, `partita ${n}: risultato ${JSON.stringify(r)} (atteso ${atteso})`);
  else ok(r.length === 0, `partita ${n}: risultato senza numero di partita`);
  ok(risultati(st).length === 0, `partita ${n}: il risultato parte due volte`);
}
// 1b. i livelli: chi ha il numero di partita gioca coi livelli del server delle coppe, l'altro al primo
{
  const { st, tel } = partita(2);
  ok(st.s.livelli && Object.values(st.s.livelli[0]).every((n) => n === LIVELLO_FINTO) && Object.keys(st.s.livelli[1]).length === 0,
    `livelli: ${JSON.stringify(st.s.livelli)}`);
  ok(tel.every((t) => improntaStato(t.f.s) === improntaStato(st.s) && JSON.stringify(t.f.s.livelli) === JSON.stringify(st.s.livelli)), 'livelli: i telefoni non hanno gli stessi livelli');
  // anche le torri (Alex, 26/12): più vita solo per chi le ha più alte, uguale sui telefoni
  const vita = (s, lato) => s.torri.find((x) => x.lato === lato && x.nome === 'guaita').vitaMax;
  ok(st.s.livelli[0].torri === LIVELLO_FINTO && vita(st.s, 0) > TORRI.guaita.vita && vita(st.s, 1) === TORRI.guaita.vita && tel.every((t) => vita(t.f.s, 0) === vita(st.s, 0)), 'torri: il livello non arriva in partita');
  // il server delle coppe non risponde: si parte dopo DIRETTA.livelli, tutto al primo livello
  const muto = partita(4, { muto: true });
  ok(!muto.st.s.livelli && muto.st.inizio === DIRETTA.livelli + PASSO_MS / 2, `livelli che non arrivano: via a ${muto.st.inizio} ms, livelli ${JSON.stringify(muto.st.s.livelli)}`);
  ok(muto.tel.every((t) => improntaStato(t.f.s) === improntaStato(muto.st.s)), 'livelli che non arrivano: partite diverse');
  // un livello oltre il massimo vale il massimo
  const alto = partita(2, { livelli: 99 });
  ok(Object.entries(alto.st.s.livelli[0]).every(([k, n]) => n === (k === 'torri' ? LIVELLI_TORRI : LIVELLI_CARTE).massimo), `livello oltre il massimo: ${JSON.stringify(alto.st.s.livelli[0])}`);
}
// 2. la resa: il lato 1 si arrende a 40 secondi, vince il lato 0 per 3 corone, uguale ovunque
{
  const { st, tel } = partita(6, { resa: [1, 40000] });
  ok(st.s.esito && st.s.esito.motivo === 'resa' && st.s.esito.vince === 0, `resa: esito ${JSON.stringify(st.s.esito)}`);
  ok(tel.every((t) => improntaStato(t.f.s) === improntaStato(st.s)), 'resa: i telefoni non sono uguali al server');
}
// 3. il lato 0 esce a 30 s e rientra a 45 s: l'altro lo sa, chi rientra rifà la partita e finisce uguale
{
  const { st, tel } = partita(7, { esce: [0, 30000, 45000] });
  ok(tel[1].visti.includes('assente') && tel[1].visti.includes('rientrato'), 'rientro: l\'altro non ha saputo');
  ok(st.s.esito && st.s.esito.motivo !== 'resa' && tel.every((t) => improntaStato(t.f.s) === improntaStato(st.s)), `rientro: ${JSON.stringify(st.s.esito)}`);
}
// 4. il lato 0 esce e non torna: dopo DIRETTA.assenza ha perso
{
  const { st, tel } = partita(8, { esce: [0, 20000, null] });
  ok(st.s.esito && st.s.esito.motivo === 'resa' && st.s.esito.vince === 1, `assente: esito ${JSON.stringify(st.s.esito)}`);
  ok(Math.abs(st.s.esito.durata * PASSO_MS - (20000 + DIRETTA.assenza - 1000)) <= 200, `assente: persa dopo ${st.s.esito.durata * PASSO_MS} ms di partita`);
  ok(improntaStato(tel[1].f.s) === improntaStato(st.s), 'assente: chi resta ha un\'altra partita');
}
// 5. chi crea la sfida esce prima che arrivi l'altro (va su WhatsApp) e torna: si parte solo allora
{
  const { st, tel } = partita(9, { esce: [0, 500, 8000] });
  ok(st.inizio === 8000 && st.finita && tel.every((t) => improntaStato(t.f.s) === improntaStato(st.s)), `attesa del creatore: partita partita a ${st.inizio}`);
}
// 6. nessuno arriva: la stanza si chiude dopo DIRETTA.attesa
{
  const { st, tel } = partita(10, { secondo: -1 });
  ok(st.chiusa && !st.s && tel[0].coda.some((c) => c.m.perche === 'nessun avversario'), 'stanza vuota: non si è chiusa');
}
// 7. stanza piena, mazzo sbagliato, versione sbagliata, giocate rifiutate o ripetute
{
  const st = nuovaStanza(0, seme(11));
  ok(entra(st, { t: 'entra', v: DIRETTA.versione, nome: 'A', mazzo: ['tordella'] }, 0)[0].m.perche === 'mazzo', 'mazzo corto accettato');
  ok(entra(st, { t: 'entra', v: DIRETTA.versione, nome: 'A', mazzo: [...MAZZO_INIZIALE.slice(0, 7), 'pesciarelli'] }, 0)[0].m.perche === 'mazzo', 'carta del bot accettata');
  ok(entra(st, { t: 'entra', v: 99, nome: 'A', mazzo: MAZZO_INIZIALE }, 0)[0].m.perche === 'versione', 'versione sbagliata accettata');
  entra(st, { t: 'entra', v: DIRETTA.versione, nome: '<b>Alex</b>', mazzo: MAZZO_INIZIALE }, 0);
  const via = entra(st, { t: 'entra', v: DIRETTA.versione, nome: 'B', mazzo: ALTRO }, 0);
  ok(via.length === 2 && via[0].m.t === 'via' && via[0].m.nomi[0] === 'bAlex/b' && via[1].m.lato === 1, 'il via non è arrivato a tutti e due');
  ok(entra(st, { t: 'entra', v: DIRETTA.versione, nome: 'C', mazzo: ALTRO }, 0)[0].m.perche === 'stanza piena', 'terzo telefono accettato');
  ok(ricevi(st, 0, { t: 'gioca', n: 0, carta: 'tito', x: 9000, y: 30000 }, 0)[0].m.t === 'no', 'carta non in mano accettata');
  ok(ricevi(st, 0, { t: 'gioca', n: 0, carta: 'tordella', x: 9000, y: 30000 }, 0).length === 0, 'giocata ripetuta col numero vecchio accettata');
  ok(ricevi(st, 0, { t: 'gioca', n: 1, carta: 'inventata', x: 9000, y: 30000 }, 0)[0].m.perche === 'carta', 'carta inventata accettata');
}

// 7b. la sfida a un amico: l'ospite, chi apre il link, entra solo se chi l'ha mandato lo aspetta. Annulla chiude
{
  const vuota = nuovaStanza(0, seme(13));
  ok(entra(vuota, { t: 'entra', v: DIRETTA.versione, nome: 'B', mazzo: ALTRO, ospite: true }, 0)[0].m.perche === 'scaduta' && vuota.giocatori.length === 0, 'ospite in una stanza vuota: non è scaduta');
  const st = nuovaStanza(0, seme(14));
  entra(st, { t: 'entra', v: DIRETTA.versione, nome: 'A', mazzo: MAZZO_INIZIALE }, 0);
  const via = entra(st, { t: 'entra', v: DIRETTA.versione, nome: 'B', mazzo: ALTRO, ospite: true }, 1000);
  ok(via.length === 2 && via.every((x) => x.m.t === 'via'), 'ospite con l\'amico che aspetta: la partita non parte');
  const st2 = nuovaStanza(0, seme(15));
  entra(st2, { t: 'entra', v: DIRETTA.versione, nome: 'A', mazzo: MAZZO_INIZIALE }, 0);
  ricevi(st2, 0, { t: 'annulla' }, 500);
  ok(st2.chiusa && entra(st2, { t: 'entra', v: DIRETTA.versione, nome: 'B', mazzo: ALTRO, ospite: true }, 1000)[0].m.perche === 'scaduta', 'sfida annullata: l\'ospite non trova «scaduta»');
  // a partita cominciata «annulla» non vale
  ricevi(st, 0, { t: 'annulla' }, 2000);
  ok(!st.chiusa, 'annulla a partita cominciata ha chiuso la stanza');
}

// 8. la sala: due che cercano si trovano con lo stesso codice di stanza, chi resta solo riceve «nessuno»
{
  const sala = Sala.nuovaSala(seme(12)), cerca = (id, nome, coppe, ora, mazzo = MAZZO_INIZIALE) => Sala.cerca(sala, id, { t: 'cerca', v: DIRETTA.versione, nome, mazzo, coppe, livello: 3 }, ora);
  ok(cerca(1, 'Anna', 120, 0).length === 0 && sala.coda.length === 1, 'sala: il primo aspetta');
  const t = cerca(2, '<i>Bruno</i>', 80, 1000);
  ok(t.length === 2 && t.every((x) => x.m.t === 'trovato') && t[0].m.stanza === t[1].m.stanza && /^[a-z0-9]+$/.test(t[0].m.stanza) && t[0].m.stanza.length === DIRETTA.cifre, `sala: trovati ${JSON.stringify(t)}`);
  ok(t[0].id === 1 && t[0].m.avversario.nome === 'iBruno/i' && t[0].m.avversario.coppe === 80 && t[1].m.avversario.nome === 'Anna' && t[1].m.avversario.livello === 3, 'sala: ognuno riceve il nome dell\'altro');
  ok(sala.coda.length === 0, 'sala: chi si è trovato esce dalla coda');
  // chi è solo: «nessuno» dopo DIRETTA.cerca, non prima
  cerca(3, 'Carla', 0, 2000);
  ok(Sala.avanza(sala, 2000 + DIRETTA.cerca - 1).length === 0, 'sala: «nessuno» troppo presto');
  const n = Sala.avanza(sala, 2000 + DIRETTA.cerca);
  ok(n.length === 1 && n[0].id === 3 && n[0].m.t === 'nessuno' && sala.coda.length === 0, 'sala: «nessuno» non arriva');
  // chi annulla esce dalla coda e non si trova con nessuno
  cerca(4, 'Dario', 0, 9000); Sala.esce(sala, 4);
  ok(cerca(5, 'Elena', 0, 9100).length === 0 && sala.coda.length === 1 && sala.coda[0].id === 5, 'sala: chi ha annullato è stato accoppiato');
  ok(cerca(5, 'Elena', 0, 9200).length === 0 && sala.coda.length === 1, 'sala: chi cerca due volte è in coda due volte');
  ok(cerca(6, 'F', 0, 9300, ['tordella'])[0].m.perche === 'mazzo' && sala.coda.length === 1, 'sala: mazzo sbagliato accettato');
  ok(Sala.cerca(sala, 7, { t: 'cerca', v: 99, mazzo: MAZZO_INIZIALE }, 9400)[0].m.perche === 'versione', 'sala: versione sbagliata accettata');
  // la zona si allarga (Alex, 26/12): simili subito, meno simili dopo, e all'ultima zona chiunque
  const Z = DIRETTA.zone, fine = Z[Z.length - 1];
  const chi = (s2, id, coppe, forza, ora) => Sala.cerca(s2, id, { t: 'cerca', v: DIRETTA.versione, nome: `G${id}`, mazzo: MAZZO_INIZIALE, coppe, livello: 1, forza }, ora);
  ok(fine.coppe === undefined && fine.da + 2000 <= HOME_NUOVA.ricerca.massimo, 'zone: l\'ultima non accetta tutti, o arriva quando il telefono è già col bot');
  for (const [cosa, coppe, forza] of [['coppe', Z[1].coppe, 1], ['forza', 0, 1 + Z[1].forza]]) {
    const s2 = Sala.nuovaSala(seme(50));
    chi(s2, 1, 0, 1, 0);
    ok(chi(s2, 2, coppe, forza, 0).length === 0, `zone (${cosa}): due diversi si trovano subito`);
    ok(Sala.avanza(s2, Z[1].da - 1).length === 0 && Sala.avanza(s2, Z[1].da).length === 2 && !s2.coda.length, `zone (${cosa}): la seconda zona non li mette insieme`);
  }
  {
    const s2 = Sala.nuovaSala(seme(51));
    chi(s2, 1, 0, 1, 0); chi(s2, 2, 9000, 14, 1000);
    ok(Sala.avanza(s2, fine.da - 1).length === 0, 'zone: chi non è solo riceve «nessuno», o troppo diversi insieme');
    const u = Sala.avanza(s2, fine.da);
    ok(u.length === 2 && u.every((x) => x.m.t === 'trovato') && u[0].m.stanza === u[1].m.stanza, 'zone: all\'ultima non va bene chiunque');
  }
  {
    // tra più avversari possibili il più simile, non il primo arrivato
    const s2 = Sala.nuovaSala(seme(52));
    chi(s2, 1, 0, 1, 0); chi(s2, 2, Z[0].coppe * 1.5, 1, 0);
    const u = chi(s2, 3, Z[0].coppe, 1, 0);
    ok(u.length === 2 && u[0].id === 2 && s2.coda.length === 1 && s2.coda[0].id === 1, `zone: non si sceglie il più simile (${JSON.stringify(u.map((x) => x.id))})`);
    // chi resta solo dopo che gli altri si sono trovati va col bot, senza aspettare all'infinito
    ok(Sala.avanza(s2, DIRETTA.cerca)[0].m.t === 'nessuno' && !s2.coda.length, 'zone: chi resta solo non riceve «nessuno»');
  }
  // ogni coppia ha una stanza sua: i codici non si ripetono
  const codici = new Set();
  for (let i = 0; i < 200; i++) { const s2 = Sala.nuovaSala(seme(100 + i)); Sala.cerca(s2, 1, { t: 'cerca', v: DIRETTA.versione, mazzo: MAZZO_INIZIALE }, 0); codici.add(Sala.cerca(s2, 2, { t: 'cerca', v: DIRETTA.versione, mazzo: ALTRO }, 0)[0].m.stanza); }
  ok(codici.size === 200, `sala: codici di stanza ripetuti (${codici.size} diversi su 200)`);
}

if (errori) { console.log(`diretta: ${errori} errori`); process.exit(1); }
console.log('diretta: tutto a posto (5 partite uguali su server e telefoni, livelli delle carte, resa, rientro, assenza, attesa, stanza vuota, controlli, sala)');

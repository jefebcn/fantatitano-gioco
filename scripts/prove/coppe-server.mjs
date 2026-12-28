/* Prova della funzione del server della classifica generale (supabase/funzioni/tretorri-partita), senza rete: il
   database è finto, in memoria, e fa quello che fanno tretorri_chi_sono, tretorri_srv_stato e tretorri_srv_scrivi
   (supabase/007-tretorri-coppe.sql, provato a parte su Postgres). Le partite le gioca un bot dal lato del telefono,
   nello stesso ordine della pagina della partita.
   Controlla: senza accesso o non ammesso niente; inizia dà seme e bot giusto (il bot gentile alle prime partite);
   una vittoria vera dà le coppe, una sconfitta le toglie ma non sotto l'arena; una partita lasciata aperta conta
   persa alla successiva; una registrazione truccata conta persa; la stessa partita non si chiude due volte; il tetto
   delle partite al giorno; se un altro telefono scrive nel frattempo si riprova.
   Uso: node scripts/prove/coppe-server.mjs */
import { gestisci } from '../../supabase/funzioni/tretorri-partita/index.js';
import { HOME_NUOVA as H, CLASSIFICA_GENERALE as C } from '../../src/config.js';
import { MAZZO_INIZIALE, CARTE } from '../../tre-torri/sim/config.js';
const MAZZO_RARITA = (k) => CARTE[k].rarita;
import { nuovaPartita, passo } from '../../tre-torri/sim/partita.js';
import { nuovoBot, pensa, mazzoBot, livelliConBot } from '../../tre-torri/sim/bot.js';
import * as N from '../../src/casa/nuova/stato.js';
import { semeBot } from '../../tre-torri/sim/verifica.js';

const guai = [], ok = (c, cosa) => { if (!c) guai.push(cosa); };
// il database finto
const db = { coppe: new Map(), partite: [], ammessi: new Set(['t1', 't2']), scritture: 0, disturbo: 0, acquisti: [], vendibili: [] };
const riga = (u) => {
  if (!db.coppe.has(u)) db.coppe.set(u, { coppe: 0, record: 0, arenaMax: 0, partite: { vittorie: 0, sconfitte: 0, pareggi: 0 }, versione: 0, dati: null });
  return db.coppe.get(u);
};
const RPC = {
  tretorri_chi_sono: (b, token) => (db.ammessi.has(token) ? token : null),
  tretorri_srv_chiave_ok: ({ p_nome, p_valore }) => p_nome === 'diretta' && p_valore === SEGRETO,
  tretorri_srv_partita: ({ p_id }) => { const p = db.partite.find((x) => x.id === p_id); return p ? { user: p.user, tipo: p.tipo, stato: p.stato, livelli: p.livelli ?? null } : null; },
  tretorri_srv_stato: ({ p_user: u }) => {
    const r = riga(u);
    return { ...structuredClone(r), aperte: db.partite.filter((p) => p.user === u && p.stato === 'aperta').map((p) => ({ id: p.id, tipo: p.tipo, seme: p.seme, livello: p.livello, mazzo: p.mazzo, livelli: p.livelli })),
      oggi: db.partite.filter((p) => p.user === u).length };
  },
  // il negozio: i giocatori col consenso commerciale e le casse delle ultime 24 ore (qui tutte)
  tretorri_srv_negozio: ({ p_user: u }) => ({ vendibili: db.vendibili.slice(), oggi: db.acquisti.filter((a) => a.user === u).length,
    rimborsi: db.acquisti.filter((a) => a.user === u && a.stato === 'rimborsato').map((a) => ({ id: a.id, cassa: a.contenuto.cassa })) }),
  tretorri_srv_compra: ({ p_user: u, p_versione, p_dati, p_acquisto }) => {
    const gia = db.acquisti.find((a) => a.piattaforma === p_acquisto.piattaforma && a.transazione === p_acquisto.transazione);
    if (gia) return { gia: true, mio: gia.user === u, contenuto: gia.contenuto };
    const r = riga(u);
    if (r.versione !== p_versione) return null;
    r.dati = structuredClone(p_dati); r.versione++;
    db.acquisti.push({ id: `a${db.acquisti.length}`, user: u, stato: 'consegnato', ...structuredClone(p_acquisto) });
    return { versione: r.versione };
  },
  // i rimborsi (supabase/016): il turno, gli acquisti di questi numeri, la scrittura insieme di progresso e acquisto
  tretorri_srv_rimborsi_turno: () => (db.turno ? { apple: [] } : null),
  tretorri_srv_rimborsi_di: ({ p_piattaforma, p_transazioni }) => db.acquisti.filter((a) => a.piattaforma === p_piattaforma && p_transazioni.includes(a.transazione) && a.stato === 'consegnato').map((a) => ({ id: a.id, user: a.user, contenuto: a.contenuto })),
  tretorri_srv_rimborsa: ({ p_id, p_versione, p_dati }) => {
    const a = db.acquisti.find((x) => x.id === p_id), r = a.user && riga(a.user);
    if (a.stato !== 'consegnato') return { gia: true };
    if (db.disturbo > 0) { db.disturbo--; r.versione++; return null; }
    if (r) { if (r.versione !== p_versione) return null; r.dati = structuredClone(p_dati); r.versione++; }
    a.stato = 'rimborsato';
    return { rimborsato: true };
  },
  tretorri_srv_rimborsi_esito: ({ p_esito }) => { db.esito = p_esito; return true; },
  tretorri_srv_scrivi: ({ p_user: u, p_versione, p_valori, p_chiudi, p_apri, p_dati }) => {
    const r = riga(u);
    // un altro telefono che scrive proprio adesso
    if (db.disturbo > 0) { db.disturbo--; r.versione++; return null; }
    if (r.versione !== p_versione) return null;
    db.scritture++;
    Object.assign(r, structuredClone(p_valori), { versione: r.versione + 1 });
    if (p_dati) r.dati = structuredClone(p_dati);
    for (const c of p_chiudi || []) { const p = db.partite.find((x) => x.id === c.id && x.user === u && x.stato === 'aperta'); if (p) Object.assign(p, c); }
    let id = null;
    if (p_apri) { id = `00000000-0000-4000-8000-${String(db.partite.length + 1).padStart(12, '0')}`; db.partite.push({ id, user: u, stato: 'aperta', ...p_apri }); }
    return { versione: r.versione, id };
  },
};
const SEGRETO = 'chiave-della-diretta-di-prova-0123456789';
/* lo store finto: una ricevuta «buona:<transazione>:<prodotto>» è un acquisto pagato, il resto no (come uno store
   che non conferma) */
const STORE = { prova: async (r) => { const m = /^buona:([\w-]+):([\w.]+)$/.exec(String(r || '')); return m ? { transazione: m[1], prodotto: m[2] } : null; } };
// il consumo finto: si segna; le transazioni che cominciano con «nc» lo store non le consuma, come Google che non risponde
const consumati = [];
const CONSUMA = { prova: async (r) => { consumati.push(r); return !/^buona:nc/.test(String(r)); } };
const ENV = { SUPABASE_URL: 'https://finto', SUPABASE_SECRET_KEYS: '{"default":"sb_secret_finto"}', SUPABASE_PUBLISHABLE_KEYS: '{"default":"sb_publishable_finto"}' };
async function finto(url, o) {
  const nome = url.split('/rpc/')[1], h = o.headers;
  const token = h.Authorization ? h.Authorization.replace('Bearer ', '') : null;
  // le funzioni del server solo con la chiave segreta, chi_sono solo col token di chi gioca
  if (nome.startsWith('tretorri_srv_') && (h.apikey !== 'sb_secret_finto' || token)) return new Response('no', { status: 401 });
  if (nome === 'tretorri_chi_sono' && h.apikey !== 'sb_publishable_finto') return new Response('no', { status: 401 });
  return new Response(JSON.stringify(RPC[nome](JSON.parse(o.body), token)), { status: 200 });
}
const chiama = async (chi, corpo, segreto = null) => {
  const h = chi ? { Authorization: `Bearer ${chi}` } : {};
  if (segreto) h['x-segreto'] = segreto;
  const r = await gestisci(new Request('https://f/', { method: 'POST', headers: h, body: JSON.stringify(corpo) }), ENV, finto, STORE, CONSUMA);
  return { stato: r.status, ...(await r.json()) };
};

/* una partita come sul telefono, contro il bot che il server ha scelto: torna le giocate del giocatore. livelli: quelli
   delle carte dati dal server con la partita (il bot ha i suoi, dal seme); null: tutto al primo livello */
function gioca(seme, livello, mazzo, forza, livelli = null) {
  const s = nuovaPartita(seme, [mazzo, mazzoBot(livello, seme)], livelli ? livelliConBot(livelli, livello, seme) : null);
  const io = nuovoBot(0, forza, seme + 3), lui = nuovoBot(1, livello, semeBot(seme)), giocate = [];
  while (s.fase !== 'fine') { const g = pensa(s, io); if (g) giocate.push(g); pensa(s, lui); passo(s); }
  return { giocate, vinta: s.esito.vince === 0, persa: s.esito.vince === 1 };
}

const mazzo = MAZZO_INIZIALE.slice();
ok((await chiama(null, { azione: 'inizia', mazzo })).stato === 401, 'senza accesso si gioca');
ok((await chiama('x', { azione: 'inizia', mazzo })).stato === 403, 'chi non è ammesso gioca');
ok((await chiama('t1', { azione: 'inizia', mazzo: ['tito'] })).errore === 'mazzo', 'un mazzo sbagliato passa');

// partite vere finché non se ne vince una e se ne perde una
let vinte = 0, perse = 0, giro = 0;
while ((vinte < 2 || perse < 1) && giro++ < 40) {
  const a = await chiama('t1', { azione: 'inizia', mazzo });
  const st = riga('t1'), attesa = st.partite.vittorie === 0 && st.partite.sconfitte + st.partite.pareggi < H.primo.partite ? 'primo' : H.arene[st.arenaMax].bot;
  ok(a.stato === 200 && a.id && Number.isInteger(a.seme) && a.livello === attesa, `inizia: ${JSON.stringify(a)} (bot atteso ${attesa})`);
  ok(a.livelli && mazzo.every((k) => a.livelli[k] === 1), `inizia senza i livelli del mazzo: ${JSON.stringify(a.livelli)}`);
  const prima = st.coppe, m = gioca(a.seme, a.livello, mazzo, giro % 2 ? 'difficile' : 'facile', a.livelli);
  const c = await chiama('t1', { azione: 'chiudi', id: a.id, giocate: m.giocate, resa: null });
  ok(c.stato === 200 && c.valida, `una partita vera non vale: ${JSON.stringify(c)}`);
  if (m.vinta) { vinte++; ok(c.esito === 'vittoria' && c.coppe === H.coppe.vittoria && c.totale === prima + H.coppe.vittoria, `vittoria: ${JSON.stringify(c)}`); }
  if (m.persa) { perse++; ok(c.esito === 'sconfitta' && c.coppe <= 0 && c.totale >= H.arene[riga('t1').arenaMax].da, `sconfitta: ${JSON.stringify(c)}`); }
  // la stessa partita non si chiude due volte
  if (giro === 1) ok((await chiama('t1', { azione: 'chiudi', id: a.id, giocate: m.giocate })).errore === 'partita', 'la stessa partita si chiude due volte');
}
ok(vinte >= 2 && perse >= 1, `non si è riusciti a vincere e perdere (${vinte} vinte, ${perse} perse)`);

// una partita lasciata aperta conta persa all'apertura della successiva
riga('t1').coppe = 300; riga('t1').arenaMax = 0;
const lasciata = await chiama('t1', { azione: 'inizia', mazzo });
const dopo = await chiama('t1', { azione: 'inizia', mazzo });
ok(dopo.coppe === 300 - H.coppe.sconfitta && db.partite.find((p) => p.id === lasciata.id).stato === 'abbandonata', `la partita lasciata non conta persa: ${dopo.coppe}`);

// una registrazione truccata conta persa
const vera = gioca(dopo.seme, dopo.livello, mazzo, 'difficile');
const finta = await chiama('t1', { azione: 'chiudi', id: dopo.id, giocate: [{ passo: 0, idCard: mazzo[0], x: 9000, y: 8000 }, { passo: 0, idCard: mazzo[1], x: 9000, y: 8000 }, { passo: 0, idCard: mazzo[2], x: 9000, y: 8000 }] });
ok(finta.stato === 200 && !finta.valida && finta.esito === 'sconfitta' && db.partite.find((p) => p.id === dopo.id).stato === 'rifiutata', `il trucco passa: ${JSON.stringify(finta)}`);
void vera;

// un altro telefono scrive proprio adesso: si riprova e va
db.disturbo = 1;
const ripresa = await chiama('t1', { azione: 'inizia', mazzo });
ok(ripresa.stato === 200 && ripresa.id, `senza secondo tentativo: ${JSON.stringify(ripresa)}`);

// il tetto delle partite al giorno
for (let i = db.partite.filter((p) => p.user === 't2').length; i < C.partiteGiorno; i++) db.partite.push({ id: `z${i}`, user: 't2', stato: 'chiusa' });
ok((await chiama('t2', { azione: 'inizia', mazzo })).errore === 'troppe', 'il tetto delle partite al giorno non c\'è');

// la diretta: t1 e t2 aprono la loro partita, il server della diretta manda il risultato con la chiave
db.partite = db.partite.filter((p) => !(p.user === 't2' && String(p.id).startsWith('z')));
const d1 = await chiama('t1', { azione: 'inizia', tipo: 'diretta', mazzo }), d2 = await chiama('t2', { azione: 'inizia', tipo: 'diretta', mazzo });
// dopo l'apertura (che conta persa la partita lasciata aperta prima), coppe uguali per tutti e due
riga('t1').coppe = 500; riga('t1').arenaMax = 1; riga('t2').coppe = 500; riga('t2').arenaMax = 1;
ok(d1.id && d2.id && d1.seme === undefined, `la partita in diretta non si apre: ${JSON.stringify(d1)} ${JSON.stringify(d2)}`);
const risultati = [{ id: d1.id, esito: 'vittoria' }, { id: d2.id, esito: 'sconfitta' }];
ok((await chiama(null, { azione: 'diretta', risultati }, 'chiave-della-diretta-di-prova-012345678X')).stato === 403, 'il risultato della diretta passa senza la chiave giusta');
ok((await chiama('t1', { azione: 'diretta', risultati })).stato === 403, 'un giocatore manda da sé il risultato della diretta');
ok((await chiama('t1', { azione: 'chiudi', id: d1.id, giocate: [] })).errore === 'partita', 'una partita in diretta si chiude come una col bot');
const fatti = await chiama(null, { azione: 'diretta', risultati }, SEGRETO);
ok(fatti.fatti === 2 && riga('t1').coppe === 500 + H.coppe.vittoria && riga('t2').coppe === 500 - H.coppe.sconfitta, `diretta: ${JSON.stringify(fatti)} t1 ${riga('t1').coppe} t2 ${riga('t2').coppe}`);
ok((await chiama(null, { azione: 'diretta', risultati }, SEGRETO)).fatti === 0 && riga('t1').coppe === 500 + H.coppe.vittoria, 'lo stesso risultato conta due volte');

// lo stato ufficiale: si legge senza scrivere
const scritture = db.scritture, s = await chiama('t1', { azione: 'stato' });
ok(s.progresso && s.progresso.coppe === riga('t1').coppe && Object.keys(s.progresso.collezione).length > 10 && db.scritture === scritture, `stato: ${JSON.stringify(s).slice(0, 120)}`);
ok(s.progresso.rev === undefined && s.progresso.conto === undefined, 'lo stato manda indietro i campi solo del telefono');

// ---------- il progresso sul server (collezione, livelli, buste) ----------
// le vittorie danno monete e buste nei posti, col giro del server
const P0 = riga('t1').dati;
ok(P0 && Array.isArray(P0.buste) && P0.monete > 0 && P0.collezione, 'dopo le partite il server non tiene monete, buste e collezione');
// una busta: si avvia, non si apre prima del tempo, con i diamanti si apre subito e porta carte nella collezione
riga('t1').dati.buste = [{ tipo: 'oro', apre: null }, null, null, null]; riga('t1').dati.diamanti = 500;
ok((await chiama('t1', { azione: 'apri', busta: 0 })).errore === 'busta', 'una busta chiusa si apre');
ok((await chiama('t1', { azione: 'avvia', busta: 0 })).progresso.buste[0].apre > Date.now(), 'la busta non parte');
ok((await chiama('t1', { azione: 'apri', busta: 0 })).errore === 'busta', 'una busta che si sta aprendo si apre subito gratis');
const su = await chiama('t1', { azione: 'subito', busta: 0 });
ok(su.progresso && su.progresso.diamanti < 500, `aprire subito non costa diamanti: ${JSON.stringify(su).slice(0, 100)}`);
const ap = await chiama('t1', { azione: 'apri', busta: 0 });
const trovate = ap.contenuto ? Object.values(ap.contenuto.carte).reduce((a, b) => a + b, 0) : 0;
ok(trovate === H.buste.oro.carte && ap.progresso.buste[0] === null && Object.values(ap.progresso.collezione).reduce((a, c) => a + c.copie, 0) >= trovate, `busta d'oro aperta: ${trovate} carte`);
ok((await chiama('t1', { azione: 'apri', busta: 0 })).errore === 'busta', 'la stessa busta si apre due volte');
// salire di livello: col server, pagando copie e monete; senza abbastanza, no
riga('t1').dati.collezione.nanni = { livello: 1, copie: 1 };
ok((await chiama('t1', { azione: 'sali', carta: 'nanni' })).errore === 'livello', 'si sale di livello senza copie');
riga('t1').dati.collezione.nanni = { livello: 1, copie: 50 }; riga('t1').dati.monete = 1000;
const sl = await chiama('t1', { azione: 'sali', carta: 'nanni' });
ok(sl.livello === 2 && sl.progresso.collezione.nanni.copie === 50 - H.livelli.carte.comune[0] && sl.progresso.monete === 1000 - H.livelli.monete[0], `salire di livello: ${JSON.stringify(sl).slice(0, 120)}`);
// i livelli del mazzo li legge il server all'inizio della partita, non il telefono
const conLivelli = await chiama('t1', { azione: 'inizia', mazzo: MAZZO_INIZIALE.includes('nanni') ? MAZZO_INIZIALE : MAZZO_INIZIALE, livelli: { nanni: 9 } });
const aperta = db.partite.find((p) => p.id === conLivelli.id);
ok(aperta && aperta.livelli && aperta.livelli.mio.nanni === 2 && aperta.livelli.partita === true && conLivelli.livelli.nanni === 2, `livelli della partita: ${JSON.stringify(aperta && aperta.livelli)}`);
/* la partita rigiocata coi livelli: giocata coi livelli giusti vale ed è la stessa (che senza livelli venga un'altra
   partita lo prova tre-torri/strumenti/verifica.mjs) */
{
  const g = gioca(conLivelli.seme, conLivelli.livello, MAZZO_INIZIALE, 'difficile', conLivelli.livelli);
  const v = await chiama('t1', { azione: 'chiudi', id: conLivelli.id, giocate: g.giocate, resa: null });
  ok(v.valida && v.esito === (g.vinta ? 'vittoria' : g.persa ? 'sconfitta' : 'pareggio'), `la partita coi livelli non vale: ${JSON.stringify(v).slice(0, 120)}`);
  // una partita aperta prima dei livelli (senza «partita») si rigioca tutta al primo livello, com'era stata giocata
  const vecchia = await chiama('t1', { azione: 'inizia', mazzo: MAZZO_INIZIALE });
  db.partite.find((p) => p.id === vecchia.id).livelli = { mio: vecchia.livelli };
  const gv = gioca(vecchia.seme, vecchia.livello, MAZZO_INIZIALE, 'difficile', null);
  const vv = await chiama('t1', { azione: 'chiudi', id: vecchia.id, giocate: gv.giocate, resa: null });
  ok(vv.valida, `una partita di prima dei livelli non vale più: ${JSON.stringify(vv).slice(0, 120)}`);
}
// i livelli per la stanza della diretta: solo con la chiave, solo per le partite in diretta aperte
{
  const dl = await chiama('t1', { azione: 'inizia', tipo: 'diretta', mazzo: MAZZO_INIZIALE });
  const L = await chiama(null, { azione: 'livelli', ids: [dl.id, 'nessuna', conLivelli.id] }, SEGRETO);
  ok(L.livelli && L.livelli.length === 2 && L.livelli[0].nanni === 2 && L.livelli[1] === null, `livelli per la diretta: ${JSON.stringify(L)}`);
  ok((await chiama(null, { azione: 'livelli', ids: [dl.id] }, 'chiave-della-diretta-di-prova-012345678X')).stato === 403, 'i livelli si leggono senza la chiave');
  ok((await chiama('t1', { azione: 'livelli', ids: [dl.id] })).stato === 403, 'un giocatore legge i livelli come la stanza');
}
// i premi del cammino: solo quelli raggiunti, una volta sola
riga('t1').record = 450; riga('t1').dati.premi = [];
const pr = await chiama('t1', { azione: 'premio', coppe: 400 });
ok(pr.premio && pr.premio.carta === 'fusco' && !pr.progresso.chiuse.includes('fusco'), `premio delle 400 coppe: ${JSON.stringify(pr).slice(0, 120)}`);
ok((await chiama('t1', { azione: 'premio', coppe: 400 })).errore === 'premio', 'lo stesso premio due volte');
ok((await chiama('t1', { azione: 'premio', coppe: 1400 })).errore === 'premio', 'un premio non raggiunto');
// i mazzi: solo mazzi fatti bene e senza carte chiuse
const mz = (await chiama('t1', { azione: 'stato' })).progresso.mazzi;
ok((await chiama('t1', { azione: 'mazzo', mazzi: mz.map((m, i) => (i === 1 ? ['tito', ...m.slice(1)] : m)), attivo: 1 })).errore === 'mazzo', 'un mazzo con una carta chiusa passa');
const nuovoM = ['fusco', ...mz[1].filter((k) => k !== 'fusco').slice(0, 7)];
const okM = await chiama('t1', { azione: 'mazzo', mazzi: mz.map((m, i) => (i === 1 ? nuovoM : m)), attivo: 1 });
ok(okM.progresso && okM.progresso.attivo === 1 && okM.progresso.mazzi[1][0] === 'fusco', `mazzo salvato: ${JSON.stringify(okM).slice(0, 100)}`);
ok((await chiama('t1', { azione: 'inizia', mazzo: ['tito', ...MAZZO_INIZIALE.slice(1)] })).errore === 'mazzo', 'si gioca con una carta chiusa');

// ---------- le missioni (Alex, 26/12): le conta e le paga il server ----------
{
  const t = riga('t1'), M = N.missioni(N.leggi(JSON.stringify(t.dati)), Date.now()).giorno;
  ok((await chiama('t1', { azione: 'stato' })).progresso.missioni.giorno.fatte.partite > 0, 'missioni: le partite giocate non contano');
  t.dati.missioni.giorno.fatte = {}; t.dati.missioni.giorno.prese = [];
  ok((await chiama('t1', { azione: 'missione', periodo: 'giorno', quale: 0 })).errore === 'missione', 'missioni: un premio senza averla fatta');
  for (const m of M.lista) t.dati.missioni.giorno.fatte[m.cosa] = m.quante;
  const prima = t.dati.monete, a = await chiama('t1', { azione: 'missione', periodo: 'giorno', quale: 0 });
  ok(a.missione && a.progresso.monete === prima + H.missioni.giorno.premio.monete, `missioni: ${JSON.stringify(a).slice(0, 120)}`);
  ok((await chiama('t1', { azione: 'missione', periodo: 'giorno', quale: 0 })).errore === 'missione', 'missioni: lo stesso premio due volte');
  const b = await chiama('t1', { azione: 'missione', periodo: 'giorno', quale: 'tutte' });
  ok(b.missione && b.missione.busta && b.missione.busta.tipo === H.missioni.giorno.tutte, `missioni, tutte e tre: ${JSON.stringify(b).slice(0, 120)}`);
  ok((await chiama('t1', { azione: 'missione' })).errore === 'missione', 'missioni: senza dire quale');
}

// ---------- il negozio (PR 3a) ----------
{
  const t = riga('t1');
  const neg = await chiama('t1', { azione: 'negozio' });
  const pr = neg.casse && neg.casse.piccola && neg.casse.piccola.probabilita;
  const somma = pr ? pr.rarita.reduce((n, r) => n + r.percento, 0) : 0;
  ok(!('limite' in neg) && neg.oggi === 0 && neg.casse.grande.prodotto === 'tretorri.cassa.grande', `negozio: ${JSON.stringify(neg).slice(0, 150)}`);
  ok(pr && Math.abs(somma - 100) < 0.2 && pr.carte === 45, `probabilità che non fanno 100: ${somma} ${JSON.stringify(pr)}`);
  // Tito è ancora chiuso: la leggendaria non c'è e le altre fanno 100; aperto, c'è all'1%
  ok(t.dati.chiuse.includes('tito') ? !pr.rarita.some((r) => r.rarita === 'leggendaria') : pr.rarita.some((r) => r.rarita === 'leggendaria' && r.percento === 1), `Tito nelle probabilità: ${JSON.stringify(pr.rarita)}`);
  ok(neg.casse.grande.probabilita.almenoEpica === 100 && neg.casse.piccola.probabilita.almenoEpica < 100, 'l\'epica sicura della cassa grande');
  ok(Object.values(neg.casse).every((c) => c.probabilita.rarita.every((r) => r.carte.every((k) => H.negozio.carteBase.includes(k)))), 'nelle casse un giocatore senza consenso commerciale');
  // un giocatore col consenso commerciale entra nelle casse
  db.vendibili = ['trefiori_24'];
  const conP = await chiama('t1', { azione: 'negozio' });
  ok(conP.casse.piccola.probabilita.rarita.some((r) => r.carte.includes('prandelli')) === !t.dati.chiuse.includes('prandelli'), `il giocatore col consenso: ${JSON.stringify(conP.casse.piccola.probabilita.rarita)}`);
  db.vendibili = [];
  // comprare: senza store, con una ricevuta falsa, con un prodotto che non c'è
  ok((await chiama('t1', { azione: 'compra', piattaforma: 'apple', ricevuta: 'x' })).errore === 'piattaforma', 'si compra con uno store che il server non controlla');
  ok((await chiama('t1', { azione: 'compra', piattaforma: 'prova', ricevuta: 'falsa' })).errore === 'ricevuta', 'una ricevuta falsa apre una cassa');
  ok((await chiama('t1', { azione: 'compra', piattaforma: 'prova', ricevuta: 'buona:tx0:tretorri.cassa.enorme' })).errore === 'ricevuta', 'un prodotto che non c\'è');
  const prima = structuredClone(riga('t1').dati), copie = (d) => Object.values(d.collezione).reduce((n, c) => n + c.copie, 0);
  const c1 = await chiama('t1', { azione: 'compra', piattaforma: 'prova', ricevuta: 'buona:tx1:tretorri.cassa.grande' });
  const dopo = riga('t1').dati;
  ok(c1.stato === 200 && c1.finisci && c1.consumato === true && consumati.at(-1) === 'buona:tx1:tretorri.cassa.grande' && c1.cassa && c1.cassa.buste.length === 5 && copie(dopo) - copie(prima) === 5 * H.buste.oro.carte && dopo.monete > prima.monete,
    `cassa grande: ${JSON.stringify(c1).slice(0, 160)}`);
  // con l'acquisto si scrive la parte dei giocatori di oggi; senza prezzo dallo store resta vuoto, e non è una prova
  ok(db.acquisti[0].quota === H.negozio.incassi.quota && db.acquisti[0].prezzo === null && db.acquisti[0].prova === false, `quota sull'acquisto: ${JSON.stringify(db.acquisti[0]).slice(0, 200)}`);
  ok(c1.cassa.buste.some((b) => Object.keys(b.carte).some((k) => ['epica', 'leggendaria'].includes(MAZZO_RARITA(k)))), 'la cassa grande senza epica');
  ok(c1.cassa.buste.every((b) => Object.keys(b.carte).every((k) => !prima.chiuse.includes(k))), 'una carta chiusa dalla cassa');
  // la stessa transazione due volte: niente doppio, stessa cassa
  const c2 = await chiama('t1', { azione: 'compra', piattaforma: 'prova', ricevuta: 'buona:tx1:tretorri.cassa.grande' });
  ok(c2.gia && c2.finisci && c2.consumato === true && JSON.stringify(c2.cassa) === JSON.stringify(c1.cassa) && copie(riga('t1').dati) === copie(dopo) && db.acquisti.length === 1, `la stessa cassa due volte: ${JSON.stringify(c2).slice(0, 120)}`);
  // un altro account con la stessa transazione: niente
  ok((await chiama('t2', { azione: 'compra', piattaforma: 'prova', ricevuta: 'buona:tx1:tretorri.cassa.grande' })).errore === 'altro', 'la cassa di un altro');
  // la stessa cassa comprata tante volte di fila (Alex 18/12): ogni acquisto nuovo si consegna e si consuma, nessun tetto
  const tante = [];
  for (let i = 2; i <= 16; i++) tante.push(await chiama('t1', { azione: 'compra', piattaforma: 'prova', ricevuta: `buona:tx${i}:tretorri.cassa.piccola` }));
  const dopoTante = await chiama('t1', { azione: 'negozio' });
  ok(tante.every((x) => x.stato === 200 && x.cassa && !x.gia && x.consumato === true) && dopoTante.oggi === 16 && db.acquisti.filter((a) => a.user === 't1').length === 16, `la stessa cassa più volte: ${JSON.stringify(tante.map((x) => x.errore || (x.gia ? 'gia' : x.consumato)))}`);
  // lo store che non consuma: la cassa arriva lo stesso e il telefono sa che deve chiuderla lui; rimandata, non si raddoppia
  const nc = await chiama('t1', { azione: 'compra', piattaforma: 'prova', ricevuta: 'buona:nc1:tretorri.cassa.media' });
  const nc2 = await chiama('t1', { azione: 'compra', piattaforma: 'prova', ricevuta: 'buona:nc1:tretorri.cassa.media' });
  ok(nc.cassa && nc.consumato === false && nc.finisci && nc2.gia && nc2.consumato === false && db.acquisti.length === 17, `consumo non riuscito: ${JSON.stringify([nc.consumato, nc2.gia])}`);
  // l'acquisto di un altro account: niente cassa, ma si consuma (così non resta bloccato)
  const al = await chiama('t2', { azione: 'compra', piattaforma: 'prova', ricevuta: 'buona:tx3:tretorri.cassa.piccola' });
  ok(al.errore === 'altro' && al.finisci && al.consumato === true, `un acquisto di un altro: ${JSON.stringify(al)}`);
}

// ---------- il mercato del giorno (Alex, 28/12) ----------
{
  const t = riga('t1');
  t.dati.mercato = { n: 0, prese: [] }; t.dati.monete = 1000; db.vendibili = ['domagnano_23'];
  const neg = await chiama('t1', { azione: 'negozio' });
  ok(neg.vendibili.includes('curva') && neg.vendibili.includes('babboni') && !neg.vendibili.includes('fusco'), `le carte del mercato: ${neg.vendibili}`);
  const m = N.mercato(N.leggi(JSON.stringify(t.dati)), Date.now(), neg.vendibili), o = m.offerte[0];
  const a = await chiama('t1', { azione: 'mercato', cosa: 'gratis' });
  ok(a.mercato && a.progresso.monete === 1000 + H.mercato.gratis && (await chiama('t1', { azione: 'mercato', cosa: 'gratis' })).errore === 'mercato', `il regalo: ${JSON.stringify(a.mercato || a)}`);
  const prima = a.progresso.collezione[o.carta].copie, b = await chiama('t1', { azione: 'mercato', cosa: o.carta });
  ok(b.mercato && b.progresso.monete === 1000 + H.mercato.gratis - o.prezzo && b.progresso.collezione[o.carta].copie === prima + o.quante && b.progresso.mercato.prese.length === 2, `una carta al mercato: ${JSON.stringify(b.mercato || b)}`);
  ok((await chiama('t1', { azione: 'mercato', cosa: o.carta })).errore === 'mercato', 'la stessa carta due volte in un giorno');
  // una carta senza consenso commerciale, una cosa che non c'è, niente
  for (const cosa of ['fusco', 'boh', '__proto__', undefined, 7]) ok((await chiama('t1', { azione: 'mercato', cosa })).errore === 'mercato', `dal mercato: ${cosa}`);
  t.dati.monete = 0;
  const altra = m.offerte[1];
  ok((await chiama('t1', { azione: 'mercato', cosa: altra.carta })).errore === 'mercato' && riga('t1').dati.monete === 0, 'si compra senza monete');
  db.vendibili = []; t.dati.monete = 500;
}

// ---------- i rimborsi (Alex, 28/12) ----------
{
  // togliere una cassa appena aperta riporta tutto com'era, anche se le copie sono già servite a salire di livello
  for (let giro = 0; giro < 200; giro++) {
    const S = N.nuovo();
    S.chiuse = []; S.monete = 100000; S.diamanti = 40;
    for (const k of Object.keys(S.collezione)) { S.collezione[k].livello = 1 + (giro % 4); S.collezione[k].copie = giro % 7; }
    const prima = JSON.stringify([S.monete, S.diamanti, S.collezione]);
    const d = N.apriCassa(S, ['piccola', 'media', 'grande'][giro % 3], Math.random, Object.keys(CARTE));
    for (const k of Object.keys(S.collezione)) while (N.sali(S, k, Date.now())) { /* usa tutte le copie che può */ }
    N.togliCassa(S, d);
    const ora = [S.monete, S.diamanti, S.collezione], era = JSON.parse(prima);
    // chi è salito solo con le copie della cassa torna indietro; chi aveva già di suo le copie per salire resta salito
    const valore = (c, k) => { let n = c.copie; for (let l = 1; l < c.livello; l++) n += H.livelli.carte[CARTE[k].rarita][l - 1]; return n; };
    ok(Object.keys(S.collezione).every((k) => valore(ora[2][k], k) === valore(era[2][k], k) && ora[2][k].copie >= 0 && ora[2][k].livello >= 1), `copie dopo il rimborso, giro ${giro}`);
    ok(ora[1] === era[1] && ora[0] <= era[0], `monete e diamanti dopo il rimborso: ${ora[0]} ${era[0]}`);
  }
  // spese già fatte: mai sotto zero
  const P = N.nuovo(); P.monete = 3; P.diamanti = 0;
  N.togliCassa(P, { buste: [{ monete: 500, diamanti: 9, carte: { fusco: 9999, cartaCheNonEsiste: 2 } }] });
  ok(P.monete === 0 && P.diamanti === 0 && P.collezione.fusco.copie === 0 && P.collezione.fusco.livello === 1, `sotto zero: ${P.monete} ${P.diamanti}`);
  // il giro intero, dalla richiesta della home: una cassa rimborsata, un acquisto di un profilo cancellato, un altro telefono che scrive
  const conta = (d) => Object.values(d.collezione).reduce((n, c) => n + c.copie, 0);
  const prima = structuredClone(riga('t1').dati);
  await chiama('t1', { azione: 'compra', piattaforma: 'prova', ricevuta: 'buona:rim1:tretorri.cassa.grande' });
  const senza = await chiama('t1', { azione: 'compra', piattaforma: 'prova', ricevuta: 'buona:rim2:tretorri.cassa.piccola' });
  db.acquisti.find((a) => a.transazione === 'rim2').user = null;
  const conDue = conta(riga('t1').dati), daRim2 = senza.cassa.buste.reduce((n, b) => n + Object.values(b.carte).reduce((x, y) => x + y, 0), 0);
  ok(conDue === conta(prima) + 5 * H.buste.oro.carte + daRim2, 'le due casse da rimborsare');
  // senza il turno non si chiede niente
  ok((await chiama('t1', { azione: 'negozio' })).rimborsi.length === 0 && !db.esito, 'il giro dei rimborsi parte senza il turno');
  db.turno = true; db.disturbo = 1;
  const RIMB = { prova: async () => ['rim1', 'rim2', 'mai-visto'], muto: async () => null, rotto: async () => { throw new Error('giù'); } };
  const r = await gestisci(new Request('https://f/', { method: 'POST', headers: { Authorization: 'Bearer t1' }, body: '{"azione":"negozio"}' }), ENV, finto, STORE, CONSUMA, RIMB);
  ok(r.status === 200, 'il negozio non risponde durante il giro');
  ok(db.esito && db.esito.prova.rimborsati === 2 && db.esito.prova.tolti === 2 && db.esito.muto === 'niente risposta' && /giù/.test(db.esito.rotto), `esito del giro: ${JSON.stringify(db.esito)}`);
  ok(conta(riga('t1').dati) === conta(prima) + daRim2, `copie dopo il giro: ${conta(riga('t1').dati)} invece di ${conta(prima) + daRim2}`);
  // un secondo giro non toglie due volte, e la home lo viene a sapere
  await gestisci(new Request('https://f/', { method: 'POST', headers: { Authorization: 'Bearer t1' }, body: '{"azione":"negozio"}' }), ENV, finto, STORE, CONSUMA, RIMB);
  ok(conta(riga('t1').dati) === conta(prima) + daRim2 && db.esito.prova.tolti === 0, 'un rimborso tolto due volte');
  db.turno = false;
  const saputo = (await chiama('t1', { azione: 'negozio' })).rimborsi;
  ok(saputo.length === 1 && saputo[0].cassa === 'grande', `la home non sa del rimborso: ${JSON.stringify(saputo)}`);
}

if (guai.length) { console.log(guai.map((g) => `✗ ${g}`).join('\n')); console.log(`coppe sul server: ${guai.length} problemi`); process.exit(1); }
console.log(`coppe sul server: tutto a posto (${vinte} vinte e ${perse} perse rigiocate, abbandono, trucco, due telefoni, tetto del giorno, diretta con la chiave, livelli in partita, negozio e casse comprate più volte e consumate, mercato, rimborsi)`);

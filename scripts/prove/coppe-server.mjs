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
import { MAZZO_INIZIALE } from '../../tre-torri/sim/config.js';
import { nuovaPartita, passo } from '../../tre-torri/sim/partita.js';
import { nuovoBot, pensa, mazzoBot } from '../../tre-torri/sim/bot.js';
import { semeBot } from '../../tre-torri/sim/verifica.js';

const guai = [], ok = (c, cosa) => { if (!c) guai.push(cosa); };
// il database finto
const db = { coppe: new Map(), partite: [], ammessi: new Set(['t1', 't2']), scritture: 0, disturbo: 0 };
const riga = (u) => {
  if (!db.coppe.has(u)) db.coppe.set(u, { coppe: 0, record: 0, arenaMax: 0, partite: { vittorie: 0, sconfitte: 0, pareggi: 0 }, versione: 0 });
  return db.coppe.get(u);
};
const RPC = {
  tretorri_chi_sono: (b, token) => (db.ammessi.has(token) ? token : null),
  tretorri_srv_chiave_ok: ({ p_nome, p_valore }) => p_nome === 'diretta' && p_valore === SEGRETO,
  tretorri_srv_partita: ({ p_id }) => { const p = db.partite.find((x) => x.id === p_id); return p ? { user: p.user, tipo: p.tipo, stato: p.stato } : null; },
  tretorri_srv_stato: ({ p_user: u }) => {
    const r = riga(u);
    return { ...structuredClone(r), aperte: db.partite.filter((p) => p.user === u && p.stato === 'aperta').map((p) => ({ id: p.id, tipo: p.tipo, seme: p.seme, livello: p.livello, mazzo: p.mazzo })),
      oggi: db.partite.filter((p) => p.user === u).length };
  },
  tretorri_srv_scrivi: ({ p_user: u, p_versione, p_valori, p_chiudi, p_apri }) => {
    const r = riga(u);
    // un altro telefono che scrive proprio adesso
    if (db.disturbo > 0) { db.disturbo--; r.versione++; return null; }
    if (r.versione !== p_versione) return null;
    db.scritture++;
    Object.assign(r, structuredClone(p_valori), { versione: r.versione + 1 });
    for (const c of p_chiudi || []) { const p = db.partite.find((x) => x.id === c.id && x.user === u && x.stato === 'aperta'); if (p) Object.assign(p, c); }
    let id = null;
    if (p_apri) { id = `00000000-0000-4000-8000-${String(db.partite.length + 1).padStart(12, '0')}`; db.partite.push({ id, user: u, stato: 'aperta', ...p_apri }); }
    return { versione: r.versione, id };
  },
};
const SEGRETO = 'chiave-della-diretta-di-prova-0123456789';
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
  const r = await gestisci(new Request('https://f/', { method: 'POST', headers: h, body: JSON.stringify(corpo) }), ENV, finto);
  return { stato: r.status, ...(await r.json()) };
};

// una partita come sul telefono, contro il bot che il server ha scelto: torna le giocate del giocatore
function gioca(seme, livello, mazzo, forza) {
  const s = nuovaPartita(seme, [mazzo, mazzoBot(livello, seme)]);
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
  const prima = st.coppe, m = gioca(a.seme, a.livello, mazzo, giro % 2 ? 'difficile' : 'facile');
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

// lo stato ufficiale
const s = await chiama('t1', { azione: 'stato' });
ok(s.stato === 200 && s.coppe === riga('t1').coppe, `stato: ${JSON.stringify(s)}`);

if (guai.length) { console.log(guai.map((g) => `✗ ${g}`).join('\n')); console.log(`coppe sul server: ${guai.length} problemi`); process.exit(1); }
console.log(`coppe sul server: tutto a posto (${vinte} vinte e ${perse} perse rigiocate, abbandono, trucco, due telefoni, tetto del giorno, diretta con la chiave)`);

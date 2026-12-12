/* Lo stato della home nuova e le sue regole, senza pagina: trofei e arene, buste a tempo, corone, carte e mazzi.
   Tutto quello che cambia nel tempo riceve l'ora (in millesimi) da fuori, e il caso da una funzione: così le prove
   (scripts/prova-home-nuova.mjs) lo fanno girare sempre uguale, anche senza browser.
   Per ora lo stato sta solo sul telefono (localStorage); con gli account andrà anche sul server. */
import { HOME_NUOVA as H } from '../../config.js';
import { CARTE, MAZZO_INIZIALE, carta, fiatoDi } from './carte.js';

const ORA = 3600e3;
export const VERSIONE = 1;

/** Lo stato di chi apre il gioco per la prima volta. */
export function nuovo() {
  return {
    v: VERSIONE, nome: 'Giocatore', esperienza: 0,
    monete: H.inizio.monete, diamanti: H.inizio.diamanti, trofei: H.inizio.trofei, arenaMax: 0,
    corone: { n: 0, da: 0, aperta: false },
    buste: Array(H.posti).fill(null), giro: 0,
    carte: Object.fromEntries(MAZZO_INIZIALE.map((id) => [id, { livello: 1, copie: 0 }])),
    mazzi: Array.from({ length: H.mazzi }, () => MAZZO_INIZIALE.slice()), attivo: 0,
    partite: { vinte: 0, perse: 0, pari: 0 },
  };
}

/** Rilegge uno stato salvato; se manca o è rovinato si riparte da capo. Le voci nuove prendono il valore iniziale. */
export function leggi(testo) {
  try {
    const s = JSON.parse(testo);
    if (!s || s.v !== VERSIONE) return nuovo();
    const n = nuovo();
    const buste = Array.from({ length: H.posti }, (_, i) => (s.buste && s.buste[i] && H.buste[s.buste[i].tipo] ? s.buste[i] : null));
    // i mazzi salvati restano; se ora se ne tengono di più, quelli nuovi partono dal mazzo iniziale
    const mazzi = n.mazzi.map((m, i) => (Array.isArray(s.mazzi) && s.mazzi[i] && s.mazzi[i].length === MAZZO_INIZIALE.length ? s.mazzi[i] : m));
    const attivo = s.attivo >= 0 && s.attivo < H.mazzi ? s.attivo : 0;
    return { ...n, ...s, corone: { ...n.corone, ...s.corone }, partite: { ...n.partite, ...s.partite }, buste, mazzi, attivo };
  } catch { return nuovo(); }
}

// ---------- trofei e arene ----------
/** L'arena (da 0) che spetta a questi trofei. */
export const arenaDi = (trofei) => H.arene.reduce((k, a, i) => (trofei >= a.da ? i : k), 0);
/** Quanti trofei mancano all'arena dopo; null se si è nell'ultima. */
export const mancano = (S) => (S.arenaMax + 1 < H.arene.length ? Math.max(0, H.arene[S.arenaMax + 1].da - S.trofei) : null);

/** Il livello del giocatore dai punti esperienza (da 1). */
export const livelloGiocatore = (xp) => H.esperienza.livelli.reduce((k, soglia, i) => (xp >= soglia ? i + 1 : k), 1);

// ---------- corone ----------
// la busta delle corone si riempie in un giorno: passate le ore si ricomincia da zero
function coroneFresche(S, ora) {
  if (S.corone.da && ora - S.corone.da >= H.corone.ore * ORA) S.corone = { n: 0, da: 0, aperta: false };
}
export const coronePronte = (S, ora) => { coroneFresche(S, ora); return S.corone.n >= H.corone.servono && !S.corone.aperta; };

/**
 * Il risultato di una partita classificata. esito: 'vinta', 'persa' o 'pari'; corone: le proprie.
 * Torna cosa è cambiato, per mostrarlo: trofei (con il segno), monete, busta vinta (o null), posti pieni, nuova arena.
 */
export function partita(S, { esito, corone = 0 }, ora) {
  const prima = S.arenaMax, minimo = H.arene[S.arenaMax].da;
  let trofei = 0, monete = 0, busta = null, pieni = false;
  if (esito === 'vinta') {
    trofei = H.trofei.vinta; monete = H.monete; S.partite.vinte++;
    const libero = S.buste.indexOf(null);
    if (libero < 0) pieni = true;
    else { busta = H.giro[S.giro % H.giro.length]; S.giro++; S.buste[libero] = { tipo: busta, apre: null }; }
  } else if (esito === 'persa') { trofei = -Math.min(H.trofei.persa, Math.max(0, S.trofei - minimo)); S.partite.perse++; } else S.partite.pari++;
  S.trofei += trofei; S.monete += monete;
  S.arenaMax = Math.max(S.arenaMax, arenaDi(S.trofei));
  coroneFresche(S, ora);
  const prese = S.corone.aperta ? 0 : Math.min(corone, H.corone.servono - S.corone.n);
  if (prese > 0) { if (!S.corone.da) S.corone.da = ora; S.corone.n += prese; }
  return { trofei, monete, busta, pieni, corone: prese, arena: S.arenaMax > prima ? S.arenaMax : null };
}

// ---------- buste ----------
/** A che punto è una busta: 'chiusa' (da avviare), 'apre' (con i millesimi che mancano) o 'pronta'. */
export function comeSta(b, ora) {
  if (!b) return { stato: 'vuoto' };
  if (b.apre === null) return { stato: 'chiusa' };
  return b.apre > ora ? { stato: 'apre', resta: b.apre - ora } : { stato: 'pronta' };
}
/** C'è già una busta che si sta aprendo? (se ne apre una alla volta) */
export const unaInCorso = (S, ora) => S.buste.some((b) => comeSta(b, ora).stato === 'apre');
/** Fa partire il tempo di una busta chiusa. Torna false se un'altra si sta già aprendo. */
export function avvia(S, i, ora) {
  const b = S.buste[i];
  if (!b || comeSta(b, ora).stato !== 'chiusa' || unaInCorso(S, ora)) return false;
  b.apre = ora + H.buste[b.tipo].ore * ORA;
  return true;
}
/** Quanti diamanti servono per aprire subito una busta (chiusa o che si sta aprendo). */
export function costoSubito(b, ora) {
  const c = comeSta(b, ora);
  const resta = c.stato === 'apre' ? c.resta : c.stato === 'chiusa' ? H.buste[b.tipo].ore * ORA : 0;
  return resta > 0 ? Math.max(1, Math.ceil(resta / 60e3 / H.diamantiOra)) : 0;
}
/** Paga i diamanti e rende la busta pronta. Torna false se non bastano. */
export function subito(S, i, ora) {
  const costo = costoSubito(S.buste[i], ora);
  if (!costo || S.diamanti < costo) return false;
  S.diamanti -= costo; S.buste[i].apre = ora;
  return true;
}

// un numero intero tra da e a, compresi
const tra = (caso, [da, a]) => da + Math.floor(caso() * (a - da + 1));
// k carte diverse a caso da un elenco
function scegli(caso, elenco, k) {
  const l = elenco.slice();
  for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(caso() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; }
  return l.slice(0, k);
}
// divide n copie tra le carte scelte: ognuna almeno una, il resto a caso
function dividi(caso, ids, n) {
  if (!ids.length || n <= 0) return [];
  const q = ids.map(() => 1);
  for (let r = n - ids.length; r > 0; r--) q[Math.floor(caso() * q.length)]++;
  return ids.map((id, i) => ({ id, quanti: q[i] })).filter((c) => c.quanti > 0);
}

/**
 * Cosa c'è in una busta: monete, diamanti e carte (con le copie), tra quelle delle arene raggiunte.
 * Le carte rare ed epiche sicure, se nelle arene raggiunte non ce ne sono ancora, diventano della rarità più bassa.
 */
export function contenuto(tipo, arenaMax, caso = Math.random) {
  const B = H.buste[tipo], ok = CARTE.filter((c) => c.arena <= arenaMax + 1);
  const di = (r) => ok.filter((c) => c.rarita === r).map((c) => c.id);
  const tot = tra(caso, B.carte);
  let epiche = B.epiche + (caso() < B.epica ? 1 : 0), rare = B.rare;
  if (!di('epica').length) { rare += epiche; epiche = 0; }
  if (!di('rara').length) rare = 0;
  const comuni = Math.max(0, tot - rare - epiche);
  const carte = [
    ...dividi(caso, scegli(caso, di('comune'), Math.min(3, comuni)), comuni),
    ...dividi(caso, scegli(caso, di('rara'), Math.min(2, rare)), rare),
    ...dividi(caso, scegli(caso, di('epica'), epiche), epiche),
  ];
  const monete = Math.round(tra(caso, B.monete) * (1 + H.perArena * arenaMax));
  return { tipo, monete, diamanti: tra(caso, B.diamanti), carte };
}

// mette nello stato quello che c'era nella busta
function prendi(S, dentro) {
  S.monete += dentro.monete; S.diamanti += dentro.diamanti;
  for (const { id, quanti } of dentro.carte) {
    const c = S.carte[id] || (S.carte[id] = { livello: 1, copie: 0, nuova: true });
    c.copie += quanti;
  }
  return dentro;
}
/** Apre una busta pronta: la toglie dal suo posto e torna il contenuto (già preso). null se non è pronta. */
export function apri(S, i, ora, caso = Math.random) {
  const b = S.buste[i];
  if (comeSta(b, ora).stato !== 'pronta') return null;
  S.buste[i] = null;
  return prendi(S, contenuto(b.tipo, S.arenaMax, caso));
}
/** Apre la busta delle corone, se è piena. */
export function apriCorone(S, ora, caso = Math.random) {
  if (!coronePronte(S, ora)) return null;
  S.corone.aperta = true;
  return prendi(S, contenuto('corone', S.arenaMax, caso));
}

// ---------- carte e mazzi ----------
const LIV = (id) => H.livelli[carta(id).rarita];
/** Il livello più alto di una carta. */
export const livelloMax = (id) => LIV(id).copie.length + 1;
/** Cosa serve per migliorare una carta: copie e monete, o null se è già al massimo. */
export function perMigliorare(S, id) {
  const c = S.carte[id], L = LIV(id);
  if (!c || c.livello >= livelloMax(id)) return null;
  return { copie: L.copie[c.livello - 1], monete: L.monete[c.livello - 1] };
}
/** Si può migliorare adesso? */
export const migliorabile = (S, id) => { const p = perMigliorare(S, id); return !!p && S.carte[id].copie >= p.copie && S.monete >= p.monete; };
/** Migliora una carta: spende copie e monete, dà punti esperienza. Torna false se non si può. */
export function migliora(S, id) {
  if (!migliorabile(S, id)) return false;
  const p = perMigliorare(S, id), c = S.carte[id];
  c.copie -= p.copie; S.monete -= p.monete; c.livello++;
  S.esperienza += H.esperienza.carta * c.livello;
  return true;
}
/** Mette una carta della collezione al posto di un'altra nel mazzo attivo. Se c'è già, le due si scambiano di posto. */
export function cambia(S, posto, id) {
  const m = S.mazzi[S.attivo];
  if (!S.carte[id] || posto < 0 || posto >= m.length) return false;
  const gia = m.indexOf(id);
  if (gia >= 0) [m[gia], m[posto]] = [m[posto], m[gia]];
  else m[posto] = id;
  return true;
}
/** Il fiato medio di un mazzo, con un decimale. */
export const fiatoMedio = (ids) => Math.round(ids.reduce((s, id) => s + fiatoDi(id), 0) / ids.length * 10) / 10;

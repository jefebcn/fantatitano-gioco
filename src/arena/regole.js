/* Le regole della partita del gioco nuovo, scritte una volta sola: le usano il telefono (prototipo contro il computer),
   il server su Cloudflare e le prove in Node. Niente DOM, niente orologio, niente Math.random: lo stesso seme e gli
   stessi comandi danno sempre la stessa partita.

   Coordinate in caselle: x da 0 a 18 (sinistra → destra), y da 0 a 30 (alto → basso). Il lato 0 gioca in basso, il
   lato 1 in alto; le sue torri sono specchiate in verticale. Lo stato è un oggetto semplice (si può mandare in JSON). */
import { PASSO, CAMPO, TEMPO, FIATO, TORRI, CARTE, MAZZO, MANO, COMPARE, PRIMO_COLPO, SPINTA } from './valori.js';

const hyp = (x, y) => Math.sqrt(x * x + y * y);

// Generatore di numeri pseudocasuali con lo stato in un intero (mulberry32), così si salva nello stato della partita.
export function casuale(s) {
  s.seme = (s.seme + 0x6d2b79f5) | 0;
  let t = s.seme;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

// y vista da un lato: per il lato 1 il campo è capovolto.
export const specchioY = (lato, y) => (lato === 0 ? y : CAMPO.lungo - y);

export function nuovaPartita(seme = 1, mazzi = [MAZZO, MAZZO]) {
  const s = { t: 0, passo: 0, fase: 'gioco', seme: seme | 0, prossimoId: 1, lati: [], torri: [], unita: [], azioni: [], eventi: [], esito: null };
  for (const lato of [0, 1]) {
    const m = [...mazzi[lato]];
    for (let i = m.length - 1; i > 0; i--) {
      const j = Math.floor(casuale(s) * (i + 1));
      [m[i], m[j]] = [m[j], m[i]];
    }
    s.lati.push({ fiato: FIATO.inizio, mano: m.slice(0, MANO), coda: m.slice(MANO), corone: 0, giocate: 0 });
    for (const [nome, v] of Object.entries(TORRI)) {
      s.torri.push({ id: s.prossimoId++, lato, nome, x: v.x, y: specchioY(lato, v.y), raggio: v.raggio, vita: v.vita, vitaMax: v.vita,
        danno: v.danno, cadenza: v.cadenza, gittata: v.gittata, re: v.re, sveglia: !v.re, carica: 0, bersaglio: 0, viva: true });
    }
  }
  return s;
}

// Tempo che resta nella fase in corso, in secondi.
export function tempoRestante(s) {
  return s.fase === 'supplementari' ? TEMPO.partita + TEMPO.supplementari - s.t : Math.max(0, TEMPO.partita - s.t);
}

// La casella (x, y) è nella metà dove il lato può mettere i calciatori?
export function nellaMeta(lato, x, y) {
  const yy = specchioY(lato, y);
  return x >= 0.5 && x <= CAMPO.largo - 0.5 && yy >= CAMPO.metaDa && yy <= CAMPO.lungo - 0.5;
}

// Perché la carta non si può giocare lì (testo), oppure null se si può.
export function controlla(s, lato, indice, x, y) {
  if (s.fase === 'fine') return 'partita finita';
  const l = s.lati[lato];
  const nome = l.mano[indice];
  if (!nome) return 'carta non in mano';
  const c = CARTE[nome];
  if (l.fiato < c.costo) return 'fiato insufficiente';
  if (!(x >= 0 && x <= CAMPO.largo && y >= 0 && y <= CAMPO.lungo)) return 'fuori dal campo';
  if (c.tipo === 'unita') {
    if (!nellaMeta(lato, x, y)) return 'solo nella tua metà';
    for (const t of s.torri) if (t.viva && hyp(t.x - x, t.y - y) < t.raggio) return 'sopra una torre';
  }
  return null;
}

// Gioca la carta in mano numero «indice» nella casella (x, y). Restituisce null se è andata, altrimenti il motivo.
export function gioca(s, lato, indice, x, y) {
  const errore = controlla(s, lato, indice, x, y);
  if (errore) return errore;
  const l = s.lati[lato];
  const nome = l.mano[indice];
  const c = CARTE[nome];
  l.fiato -= c.costo;
  l.mano[indice] = l.coda.shift();
  l.coda.push(nome);
  l.giocate++;
  if (c.tipo === 'azione') {
    s.azioni.push({ id: s.prossimoId++, lato, carta: nome, x, y, scatta: s.t + c.ritardo });
    return null;
  }
  for (let i = 0; i < c.quanti; i++) {
    const dx = c.quanti > 1 ? (i - (c.quanti - 1) / 2) * 1.2 : 0;
    s.unita.push({ id: s.prossimoId++, lato, carta: nome, x: Math.min(CAMPO.largo - 0.5, Math.max(0.5, x + dx)), y,
      vita: c.vita, vitaMax: c.vita, raggio: c.raggio, carica: 0, bersaglio: 0, compare: s.t + COMPARE,
      fermoFino: 0, scade: c.durata ? s.t + COMPARE + c.durata : 0 });
  }
  return null;
}

const attiva = (s, u) => u.vita > 0 && s.t >= u.compare;

// Il bersaglio di un calciatore: il più vicino che può colpire entro la vista, altrimenti la torre della sua corsia.
function scegliBersaglio(s, u, c) {
  let meglio = null, dMeglio = Infinity;
  if (c.bersaglio === 'tutto' || c.bersaglio === 'unita' || c.bersaglio === 'torri') {
    for (const v of s.unita) {
      if (v.lato === u.lato || !attiva(s, v)) continue;
      // Chi punta le torri si lascia attirare solo dal portiere.
      if (c.bersaglio === 'torri' && !CARTE[v.carta].attira) continue;
      const d = hyp(v.x - u.x, v.y - u.y) - v.raggio - u.raggio;
      if (d < dMeglio && d <= CAMPO.vista) { meglio = v; dMeglio = d; }
    }
  }
  if (c.bersaglio === 'tutto' || c.bersaglio === 'torri') {
    for (const t of s.torri) {
      if (t.lato === u.lato || !t.viva) continue;
      const d = hyp(t.x - u.x, t.y - u.y) - t.raggio - u.raggio;
      if (d < dMeglio && d <= CAMPO.vista) { meglio = t; dMeglio = d; }
    }
  }
  if (meglio) return meglio;
  const corsia = u.x < CAMPO.largo / 2 ? 'cesta' : 'montale';
  const nemiche = s.torri.filter((t) => t.lato !== u.lato && t.viva);
  return nemiche.find((t) => t.nome === corsia) || nemiche.find((t) => t.nome === 'guaita') || nemiche[0] || null;
}

// Dove andare per raggiungere (tx, ty): dritto se si è dalla stessa parte, altrimenti dal ponte della propria corsia.
function tappa(u, tx, ty) {
  const lato = (y) => (y >= CAMPO.fiumeA ? 1 : y <= CAMPO.fiumeDa ? -1 : 0);
  const da = lato(u.y), a = lato(ty);
  if (da === a || a === 0) return [tx, ty];
  const ponte = CAMPO.ponti.reduce((p, b) => (Math.abs(b - u.x) < Math.abs(p - u.x) ? b : p));
  // Già sul ponte: si esce dall'altra parte, verso il bersaglio.
  if (da === 0) return [ponte, a > 0 ? CAMPO.fiumeA + 0.3 : CAMPO.fiumeDa - 0.3];
  if (Math.abs(u.x - ponte) > CAMPO.ponte * 0.5) return [ponte, da > 0 ? CAMPO.fiumeA + 0.3 : CAMPO.fiumeDa - 0.3];
  return [ponte, a > 0 ? CAMPO.fiumeA + 0.3 : CAMPO.fiumeDa - 0.3];
}

function colpisci(s, chi, bersaglio, danno, lontano) {
  bersaglio.vita -= danno;
  if (bersaglio.re !== undefined && bersaglio.re) bersaglio.sveglia = true;
  s.eventi.push({ tipo: 'colpo', lato: chi.lato, da: [chi.x, chi.y], a: [bersaglio.x, bersaglio.y], lontano });
}

function muoviCalciatore(s, u) {
  const c = CARTE[u.carta];
  if (!attiva(s, u) || s.t < u.fermoFino || c.vel === 0 && c.danno === 0) return;
  // Si tiene il bersaglio finché è vivo e a tiro; se no se ne sceglie uno nuovo a ogni passo.
  let b = s.unita.find((v) => v.id === u.bersaglio && v.vita > 0) || s.torri.find((t) => t.id === u.bersaglio && t.viva);
  const aTiro = (x) => x && hyp(x.x - u.x, x.y - u.y) - x.raggio - u.raggio <= c.gittata;
  // Chi colpisce solo unità non attacca le torri: le raggiunge e si ferma lì vicino, finché non arriva qualcuno.
  const puoColpire = (x) => c.bersaglio === 'tutto' || (c.bersaglio === 'unita' && x.re === undefined) || (c.bersaglio === 'torri' && (x.re !== undefined || CARTE[x.carta].attira));
  if (!aTiro(b) || !puoColpire(b)) b = scegliBersaglio(s, u, c);
  if (!b) return;
  if (b.id !== u.bersaglio) { u.bersaglio = b.id; u.carica = c.cadenza * (1 - PRIMO_COLPO); }
  const d = hyp(b.x - u.x, b.y - u.y) - b.raggio - u.raggio;
  if (d <= c.gittata) {
    if (!puoColpire(b)) return;
    u.carica += PASSO;
    if (u.carica >= c.cadenza - 1e-9) { u.carica = 0; colpisci(s, u, b, c.danno, c.gittata > 1); }
    return;
  }
  u.carica = c.cadenza * (1 - PRIMO_COLPO);
  if (c.vel === 0) return;
  const [tx, ty] = tappa(u, b.x, b.y);
  const dx = tx - u.x, dy = ty - u.y, dt = hyp(dx, dy);
  if (dt < 1e-6) return;
  const passo = Math.min(c.vel * PASSO, dt);
  u.x += (dx / dt) * passo;
  u.y += (dy / dt) * passo;
}

// I calciatori non si sovrappongono tra loro e alle torri, non escono dal campo e non attraversano il centrocampo fuori dai ponti.
function separa(s) {
  const vivi = s.unita.filter((u) => u.vita > 0);
  for (let i = 0; i < vivi.length; i++) {
    for (let j = i + 1; j < vivi.length; j++) {
      const a = vivi[i], b = vivi[j];
      const dx = b.x - a.x, dy = b.y - a.y, d = hyp(dx, dy), min = a.raggio + b.raggio;
      if (d >= min) continue;
      const nx = d > 1e-6 ? dx / d : 1, ny = d > 1e-6 ? dy / d : 0;
      const fa = CARTE[a.carta].vel === 0 ? 0 : 1, fb = CARTE[b.carta].vel === 0 ? 0 : 1;
      if (fa + fb === 0) continue;
      const sp = (min - d) * SPINTA / (fa + fb);
      a.x -= nx * sp * fa; a.y -= ny * sp * fa;
      b.x += nx * sp * fb; b.y += ny * sp * fb;
    }
  }
  for (const u of vivi) {
    for (const t of s.torri) {
      if (!t.viva) continue;
      const dx = u.x - t.x, dy = u.y - t.y, d = hyp(dx, dy), min = u.raggio + t.raggio;
      if (d < min) { const k = d > 1e-6 ? min / d : 0; u.x = t.x + dx * k; u.y = t.y + (d > 1e-6 ? dy * k : min); }
    }
    u.x = Math.min(CAMPO.largo - u.raggio, Math.max(u.raggio, u.x));
    u.y = Math.min(CAMPO.lungo - u.raggio, Math.max(u.raggio, u.y));
    if (u.y > CAMPO.fiumeDa && u.y < CAMPO.fiumeA) {
      const ponte = CAMPO.ponti.reduce((p, b) => (Math.abs(b - u.x) < Math.abs(p - u.x) ? b : p));
      const margine = CAMPO.ponte - u.raggio * 0.5;
      if (Math.abs(u.x - ponte) > margine) {
        // Fuori dal ponte: si torna sul bordo più vicino, o dentro il ponte se è più vicino.
        const versoPonte = Math.abs(u.x - ponte) - margine;
        const versoBordo = Math.min(u.y - CAMPO.fiumeDa, CAMPO.fiumeA - u.y);
        if (versoPonte < versoBordo) u.x = ponte + Math.sign(u.x - ponte) * margine;
        else u.y = u.y - CAMPO.fiumeDa < CAMPO.fiumeA - u.y ? CAMPO.fiumeDa : CAMPO.fiumeA;
      }
    }
  }
}

function tiraTorri(s) {
  for (const t of s.torri) {
    if (!t.viva || !t.sveglia) continue;
    let b = s.unita.find((u) => u.id === t.bersaglio && attiva(s, u));
    const aTiro = (u) => hyp(u.x - t.x, u.y - t.y) - u.raggio - t.raggio <= t.gittata;
    if (!b || !aTiro(b)) {
      b = null;
      let dm = Infinity;
      for (const u of s.unita) {
        if (u.lato === t.lato || !attiva(s, u) || !aTiro(u)) continue;
        const d = hyp(u.x - t.x, u.y - t.y);
        if (d < dm) { dm = d; b = u; }
      }
    }
    if (!b) { t.bersaglio = 0; t.carica = Math.min(t.carica + PASSO, t.cadenza); continue; }
    t.bersaglio = b.id;
    t.carica += PASSO;
    if (t.carica >= t.cadenza - 1e-9) { t.carica = 0; colpisci(s, t, b, t.danno, true); }
  }
}

function scattaAzioni(s) {
  for (const a of s.azioni) {
    if (a.scatta > s.t + 1e-9) continue;
    const c = CARTE[a.carta];
    for (const u of s.unita) {
      if (u.lato === a.lato || u.vita <= 0 || hyp(u.x - a.x, u.y - a.y) - u.raggio > c.area) continue;
      if (c.unita) u.vita -= c.unita;
      if (c.fermo) u.fermoFino = Math.max(u.fermoFino, s.t + c.fermo);
    }
    if (c.torri) {
      for (const t of s.torri) {
        if (t.lato === a.lato || !t.viva || hyp(t.x - a.x, t.y - a.y) - t.raggio > c.area) continue;
        t.vita -= c.torri;
        if (t.re) t.sveglia = true;
      }
    }
    s.eventi.push({ tipo: a.carta, lato: a.lato, x: a.x, y: a.y, area: c.area });
    a.fatta = true;
  }
  s.azioni = s.azioni.filter((a) => !a.fatta);
}

function contaTorri(s) {
  for (const t of s.torri) {
    if (!t.viva || t.vita > 0) continue;
    t.viva = false;
    t.vita = 0;
    const altro = s.lati[1 - t.lato];
    s.eventi.push({ tipo: 'torre', lato: t.lato, nome: t.nome, x: t.x, y: t.y });
    if (t.re) altro.corone = 3;
    else {
      altro.corone = Math.min(3, altro.corone + 1);
      // Cade una torre laterale: si sveglia la Guaita.
      for (const g of s.torri) if (g.lato === t.lato && g.re) g.sveglia = true;
    }
  }
}

// Vita della torre più colpita di un lato, in parte (0..1): serve per lo spareggio.
const peggiore = (s, lato) => Math.min(...s.torri.filter((t) => t.lato === lato).map((t) => t.vita / t.vitaMax));

function fine(s, vince, motivo) {
  s.fase = 'fine';
  s.esito = { vince, motivo, corone: [s.lati[0].corone, s.lati[1].corone], t: s.t };
}

function controllaFine(s) {
  const [a, b] = [s.lati[0].corone, s.lati[1].corone];
  const reCaduto = s.torri.some((t) => t.re && !t.viva);
  if (reCaduto) return fine(s, a > b ? 0 : 1, 'guaita');
  if (s.fase === 'gioco' && s.t >= TEMPO.partita - 1e-9) {
    if (a !== b) return fine(s, a > b ? 0 : 1, 'tempo');
    s.fase = 'supplementari';
    return;
  }
  if (s.fase === 'supplementari') {
    if (a !== b) return fine(s, a > b ? 0 : 1, 'supplementari');
    if (s.t >= TEMPO.partita + TEMPO.supplementari - 1e-9) {
      const p0 = peggiore(s, 0), p1 = peggiore(s, 1);
      if (Math.abs(p0 - p1) < 1e-9) return fine(s, -1, 'pari');
      return fine(s, p0 > p1 ? 0 : 1, 'spareggio');
    }
  }
}

// Chi si arrende perde per 3 corone.
export function arrenditi(s, lato) {
  if (s.fase === 'fine') return;
  s.lati[1 - lato].corone = 3;
  fine(s, 1 - lato, 'resa');
}

// Un passo di gioco (PASSO secondi).
export function passo(s) {
  if (s.fase === 'fine') return s;
  s.eventi = [];
  s.passo++;
  s.t = s.passo * PASSO;
  const doppio = s.fase === 'supplementari' || TEMPO.partita - s.t <= TEMPO.doppioDa;
  for (const l of s.lati) l.fiato = Math.min(FIATO.massimo, l.fiato + (doppio ? 2 : 1) * PASSO / FIATO.ricarica);
  scattaAzioni(s);
  for (const u of s.unita) muoviCalciatore(s, u);
  separa(s);
  tiraTorri(s);
  for (const u of s.unita) if (u.scade && s.t >= u.scade) u.vita = 0;
  s.unita = s.unita.filter((u) => u.vita > 0);
  contaTorri(s);
  controllaFine(s);
  return s;
}

/* La partita di Tre Torri: solo calcolo, niente grafica, niente orologio, niente Math.random.
   Passi fissi da 50 ms, posizioni in millesimi di casella, tutti numeri interi; il caso passa solo dal seed.
   Stesso seed e stesse giocate danno sempre la stessa partita, su ogni dispositivo (documento di Alex, §6).
   Ingresso: le giocate { passo, giocatore, idCard, x, y }. Uscita: lo stato, con gli eventi dell'ultimo passo
   per la grafica (entra, colpo, morto, torre, rovesciata, fallo, contropiede, cura). */
import { CAMPO, TORRI, TEMPO, FIATO, MAZZO, ENTRATA, RITARDO_GIOCATA, VISIONE, VELOCITA, CORPO, CLASSI, TRATTI, CARTE, AZIONI, LIVELLI_CARTE, LIVELLI_TORRI } from './config.js';
import { mescola, impronta } from './casuale.js';

// Radice quadrata intera esatta (la parte intera), uguale su ogni dispositivo.
export function radice(n) {
  if (n <= 0) return 0;
  let r = Math.floor(Math.sqrt(n));
  while (r * r > n) r--;
  while ((r + 1) * (r + 1) <= n) r++;
  return r;
}

const distanza = (ax, ay, bx, by) => radice((ax - bx) * (ax - bx) + (ay - by) * (ay - by));
// Quota y vista dal giocatore: il giocatore 1 ha il campo capovolto.
export const specchio = (lato, y) => (lato === 0 ? y : CAMPO.lungo - y);
// La corsia di un punto: 0 sinistra, 1 destra.
export const corsia = (x) => (x < CAMPO.largo / 2 ? 0 : 1);

/* Quanto vale un livello, in centesimi: 100 al primo, LIVELLI_CARTE.crescita in più a ogni livello sopra. */
export const perLivello = (livello) => 100 + LIVELLI_CARTE.crescita * (livello - 1);
// un livello come lo accetta la partita: intero da 1 al massimo, se no 1
export const livelloGiusto = (n) => (Number.isInteger(n) && n >= 1 ? Math.min(n, LIVELLI_CARTE.massimo) : 1);

// lo stesso per le torri, coi numeri di LIVELLI_TORRI
const torreGiusta = (n) => (Number.isInteger(n) && n >= 1 ? Math.min(n, LIVELLI_TORRI.massimo) : 1);
const crescitaTorre = (valore, livello) => Math.trunc(valore * (100 + LIVELLI_TORRI.crescita * (livello - 1)) / 100);

/* I numeri veri di una carta: classe più tratto, poi il livello (vita e danno crescono di perLivello). Restituisce null
   per le azioni. */
export function statistiche(idCard, livello = 1) {
  const c = CARTE[idCard];
  if (!c || c.azione) return null;
  const k = CLASSI[c.classe], t = c.tratto ? TRATTI[c.tratto] : null;
  const st = {
    costo: k.costo + (c.piuCosto || 0), tipo: k.tipo, quanti: k.quanti || 1,
    vita: k.vita, danno: k.danno, area: k.area || 0, colpoOgni: k.colpoOgni, gittata: k.gittata,
    velocita: k.velocita ? VELOCITA[k.velocita] : 0, bersagli: k.bersagli, raggio: CORPO[k.corpo],
    durata: k.durata || 0, attira: k.attira || 0, dannoRicevuto: 100, tratto: c.tratto || null, ...(k.manda ? { manda: k.manda } : {}),
  };
  if (c.tratto === 'corazza') { st.dannoRicevuto = t.dannoRicevuto; if (st.velocita) st.velocita = VELOCITA[t.velocita]; }
  if (c.tratto === 'vola') st.tipo = 'aria';
  if (c.tratto === 'tiroLungo') { st.gittata += t.gittata; if (st.bersagli === 'tutto') st.bersagli = 'terraAria'; }
  if (c.tratto === 'raffica') { st.colpoOgni = Math.trunc(st.colpoOgni * t.colpoOgni / 100); st.vita = Math.trunc(st.vita * t.vita / 100); st.gittata += t.gittata; }
  if (livello > 1) { const f = perLivello(livelloGiusto(livello)); st.vita = Math.trunc(st.vita * f / 100); st.danno = Math.trunc(st.danno * f / 100); }
  return st;
}

// Quanto costa giocare una carta.
export const costo = (idCard) => (CARTE[idCard].azione ? AZIONI[CARTE[idCard].azione].costo : statistiche(idCard).costo);

/* I livelli dei due giocatori: [{ carta: livello, torri: livello }, { ... }], ognuno ripulito (solo le carte del mazzo
   e le torri, livelli giusti). Null se è tutto al primo livello: allora lo stato della partita resta quello di sempre (stesse impronte
   delle partite di prima dei livelli). */
function livelliPartita(mazzi, livelli) {
  if (!Array.isArray(livelli)) return null;
  const L = [0, 1].map((l) => {
    const suoi = livelli[l] || {};
    return Object.fromEntries([...mazzi[l].map((c) => [c, livelloGiusto(suoi[c])]), ['torri', torreGiusta(suoi.torri)]].filter(([, n]) => n > 1));
  });
  return L.some((x) => Object.keys(x).length) ? L : null;
}
// il livello di una carta di un giocatore in questa partita
export const livelloIn = (s, lato, idCard) => (s.livelli && s.livelli[lato][idCard]) || 1;
// il livello delle torri di un giocatore in questa partita
export const livelloTorri = (s, lato) => livelloIn(s, lato, 'torri');

/* Una partita nuova. livelli (facoltativo): i livelli delle carte e delle torri dei due giocatori,
   [{ carta: livello, torri: livello }, { ... }]. */
export function nuovaPartita(seme, mazzi, livelli = null) {
  const s = { passo: 0, fase: 'gioco', seme: seme | 0, prossimoId: 1, giocatori: [], torri: [], unita: [], attese: [], giocate: [], eventi: [], esito: null };
  const L = livelliPartita(mazzi, livelli);
  if (L) s.livelli = L;
  for (const lato of [0, 1]) {
    const ordine = mescola(mazzi[lato], (seme ^ (lato ? 0x51ed27 : 0x2a4f1d)) | 0);
    s.giocatori.push({ gocce: FIATO.inizio * FIATO.goccePerPunto, mano: ordine.slice(0, MAZZO.mano), coda: ordine.slice(MAZZO.mano), corone: 0, giocate: 0, carte: {} });
    for (const [nome, t] of Object.entries(TORRI)) {
      const liv = livelloTorri(s, lato), vita = crescitaTorre(t.vita, liv);
      s.torri.push({ id: s.prossimoId++, lato, nome, x: t.x, y: specchio(lato, t.y), raggio: t.raggio, base: t.base, vita, vitaMax: vita,
        danno: crescitaTorre(t.danno, liv), colpoOgni: t.colpoOgni, gittata: t.gittata, corone: t.corone, principale: !!t.principale,
        attiva: !t.principale, carica: t.colpoOgni, bersaglio: 0, viva: true });
    }
  }
  return s;
}

// Il fiato intero di un giocatore (quello che si può spendere).
export const fiato = (s, lato) => Math.floor(s.giocatori[lato].gocce / FIATO.goccePerPunto);
const doppio = (s) => s.fase === 'supplementari' || s.passo >= TEMPO.doppioDa;

const torreViva = (s, lato, nome) => s.torri.find((t) => t.lato === lato && t.nome === nome && t.viva);
const nomeCorsia = (c) => (c === 0 ? 'cesta' : 'montale');

/* Si può schierare un'unità qui? Solo nella propria metà, fuori dalla cresta (tranne nei varchi) e fuori dalle torri.
   Se è caduta la torre laterale avversaria, in quella corsia la zona avanza di 4 caselle oltre la cresta. Con idCard
   conta anche lo spazio delle strutture grandi (il pullman, CLASSI spazio): lontane da rive, bordi e basamenti; e nessuna
   struttura va sopra un'altra. */
export function zonaValida(s, lato, x, y, idCard = null) {
  const k = idCard && CLASSI[CARTE[idCard].classe], r = k ? CORPO[k.corpo] : 0;
  // una struttura non va sopra un'altra
  if (k && k.tipo === 'struttura' && s.unita.some((u) => u.tipo === 'struttura' && u.vita > 0 && distanza(x, y, u.x, u.y) < r + u.raggio)) return false;
  if (k && k.spazio) {
    if (x < k.spazio || x > CAMPO.largo - k.spazio || y < r || y > CAMPO.lungo - r) return false;
    if (y > CAMPO.crestaDa - k.spazio && y < CAMPO.crestaA + k.spazio) return false;
    if (s.torri.some((t) => t.viva && suBase(t, x, y).fuori < k.spazio)) return false;
  }
  if (x < CAMPO.bordo || x > CAMPO.largo - CAMPO.bordo) return false;
  const yy = specchio(lato, y);
  if (yy > CAMPO.lungo - CAMPO.bordo) return false;
  const avanzata = !torreViva(s, 1 - lato, nomeCorsia(corsia(x)));
  const limite = avanzata ? CAMPO.crestaDa - CAMPO.avanzaDopoTorre : CAMPO.crestaA;
  if (yy < limite) return false;
  if (yy >= CAMPO.crestaDa && yy <= CAMPO.crestaA && !CAMPO.varchi.some((v) => Math.abs(x - v.x) <= CAMPO.varcoMezzo)) return false;
  return !s.torri.some((t) => t.viva && distanza(x, y, t.x, t.y) < t.raggio);
}

/* Il punto valido più vicino a (x, y) per schierare un'unità, o null (Alex, 18/12, come nel genere): oltre la linea
   del limite il giocatore va sulla linea, nella stessa colonna; sul fiume fuori dai varchi va sulla riva più vicina
   della propria zona; sopra una torre va appena fuori, dalla parte del dito. Serve al telefono per il tocco e
   l'anteprima: la regola resta zonaValida, che il punto trovato rispetta sempre (se no null). Per le strutture
   (idCard) è il punto più vicino, a mezze caselle, in cui ci stanno tutte. */
export function puntoValido(s, lato, x, y, idCard = null) {
  const B = CAMPO.bordo;
  const px = Math.min(CAMPO.largo - B, Math.max(B, x | 0));
  let yy = Math.min(CAMPO.lungo - B, specchio(lato, y | 0));
  const avanzata = !torreViva(s, 1 - lato, nomeCorsia(corsia(px)));
  const limite = avanzata ? CAMPO.crestaDa - CAMPO.avanzaDopoTorre : CAMPO.crestaA;
  if (yy < limite) yy = limite;
  if (yy >= CAMPO.crestaDa && yy <= CAMPO.crestaA && !CAMPO.varchi.some((v) => Math.abs(px - v.x) <= CAMPO.varcoMezzo)) {
    // sul fiume: la riva più vicina tra quelle dove si può stare (quella oltre il fiume solo se la zona è avanzata)
    yy = limite < CAMPO.crestaDa && yy - CAMPO.crestaDa < CAMPO.crestaA - yy ? CAMPO.crestaDa - 1 : CAMPO.crestaA + 1;
  }
  let qx = px, qy = specchio(lato, yy);
  for (const t of s.torri) {
    if (!t.viva) continue;
    const d = distanza(qx, qy, t.x, t.y);
    if (d >= t.raggio) continue;
    // appena fuori dalla torre, sulla retta dal suo centro al punto (dritto verso la propria metà se il punto è al centro)
    const vx = d > 0 ? (qx - t.x) / d : 0, vy = d > 0 ? (qy - t.y) / d : (lato === 0 ? 1 : -1);
    qx = Math.round(t.x + vx * (t.raggio + 1)); qy = Math.round(t.y + vy * (t.raggio + 1));
  }
  if (zonaValida(s, lato, qx, qy, idCard)) return [qx, qy];
  if (!idCard || !zonaValida(s, lato, qx, qy)) return null;
  let vicino = null, dm = Infinity;
  for (let gx = 0; gx <= CAMPO.largo; gx += 500) for (let gy = 0; gy <= CAMPO.lungo; gy += 500) {
    const d = distanza(qx, qy, gx, gy);
    if (d < dm && zonaValida(s, lato, gx, gy, idCard)) { dm = d; vicino = [gx, gy]; }
  }
  return vicino;
}

/* Perché la giocata non si può fare (testo breve), oppure null se si può. */
export function controlla(s, lato, idCard, x, y) {
  if (s.fase === 'fine') return 'partita finita';
  const g = s.giocatori[lato];
  if (!g.mano.includes(idCard)) return 'carta non in mano';
  if (fiato(s, lato) < costo(idCard)) return 'fiato insufficiente';
  if (x < 0 || x > CAMPO.largo || y < 0 || y > CAMPO.lungo) return 'fuori dal campo';
  if (!CARTE[idCard].azione && !zonaValida(s, lato, x, y, idCard)) return 'zona non valida';
  return null;
}

/* Mette in coda una giocata: verrà eseguita al passo attuale più il ritardo (0 contro il bot, 6 online).
   Restituisce la giocata registrata (serve ai replay) oppure null se non si può fare adesso. */
export function giocata(s, giocatore, idCard, x, y) {
  x |= 0; y |= 0;
  if (controlla(s, giocatore, idCard, x, y)) return null;
  const g = { passo: s.passo + RITARDO_GIOCATA, giocatore, idCard, x, y };
  s.giocate.push(g);
  return g;
}

// Esegue una giocata arrivata al suo passo: paga il fiato, gira la mano, mette l'unità o l'azione.
function esegui(s, g) {
  if (controlla(s, g.giocatore, g.idCard, g.x, g.y)) return;
  const G = s.giocatori[g.giocatore];
  G.gocce -= costo(g.idCard) * FIATO.goccePerPunto;
  const i = G.mano.indexOf(g.idCard);
  G.coda.push(g.idCard);
  G.mano[i] = G.coda.shift();
  G.giocate++;
  G.carte[g.idCard] = (G.carte[g.idCard] || 0) + 1;
  const c = CARTE[g.idCard];
  if (c.azione) {
    const a = AZIONI[c.azione];
    const liv = livelloIn(s, g.giocatore, g.idCard);
    // il livello dell'azione fa crescere il suo danno; al primo livello non si scrive, come prima dei livelli
    s.attese.push({ id: s.prossimoId++, lato: g.giocatore, azione: c.azione, x: g.x, y: g.y, scatta: s.passo + a.ritardo, ...(liv > 1 ? { livello: liv } : {}) });
    return;
  }
  const liv = livelloIn(s, g.giocatore, g.idCard), { manda, ...st } = statistiche(g.idCard, liv);
  for (let k = 0; k < st.quanti; k++) {
    // Più unità della stessa carta (la Curva) si dispongono a quadrato attorno al punto.
    const dx = st.quanti > 1 ? ((k % 2) * 2 - 1) * 400 : 0, dy = st.quanti > 1 ? ((k >> 1) * 2 - 1) * 400 : 0;
    const u = nuovaUnita(s, g.giocatore, g.idCard, st, g.x + dx, g.y + dy, s.passo + ENTRATA);
    // chi fa scendere altre unità (il pullman) tiene il suo livello e il passo della prossima discesa
    if (manda) { u.livello = liv; u.prossimaDiscesa = u.entraA + manda.prima; }
  }
}
// un'unità nuova in campo, coi numeri «st», nel punto dato; dal passo «entraA» si muove e colpisce
function nuovaUnita(s, lato, carta, st, x, y, entraA) {
  const u = { id: s.prossimoId++, lato, carta, ...st, x, y, vitaMax: st.vita,
    entraA, carica: 0, ingaggio: false, bersaglio: 0,
    colpiti: 0, fermoFino: 0, lentoFino: 0, piuFino: 0, prossimaCura: 0, giro: 0, giroDa: 0, qui: [x, y], daQui: entraA };
  s.unita.push(u);
  s.eventi.push({ t: 'entra', id: u.id });
  return u;
}

/* Il pullman (CLASSI.pullman.manda): quando è ora fa scendere i suoi tifosi davanti a sé, verso l'avversario, e loro
   partono appena scesi. Fermato (fallo tattico) aspetta, e fa scendere appena si riparte. */
function scendono(s) {
  for (const u of s.unita.slice()) {
    const m = u.prossimaDiscesa && CLASSI[CARTE[u.carta].classe].manda;
    if (!m || u.vita <= 0 || s.passo < u.prossimaDiscesa || s.passo < u.fermoFino) continue;
    u.prossimaDiscesa = s.passo + m.ogni;
    const { quanti, ...st } = statistiche(m.carta, u.livello), avanti = u.lato === 0 ? -1 : 1;
    for (let k = 0; k < m.quanti; k++) {
      const dx = Math.trunc((2 * k - (m.quanti - 1)) * m.largo / 2), dy = avanti * (u.raggio + st.raggio);
      nuovaUnita(s, u.lato, m.carta, { quanti: 1, ...st }, u.x + dx, u.y + dy, s.passo).fermoFino = s.passo + m.scesa;
    }
    s.eventi.push({ t: 'scende', id: u.id, x: u.x, y: u.y });
  }
}

const attivaU = (s, u) => u.vita > 0 && s.passo >= u.entraA;
const prendeAria = (b) => b === 'terraAria';

// Il bersaglio con quell'id (unità o torre), se c'è ancora.
function trova(s, id) {
  if (!id) return null;
  for (const t of s.torri) if (t.id === id) return t.viva ? t : null;
  for (const u of s.unita) if (u.id === id) return u.vita > 0 ? u : null;
  return null;
}

// Chi può colpire chi: le unità in volo solo da chi prende l'aria; chi va solo alle torri colpisce torri e strutture.
function valido(chi, b) {
  if (b.lato === chi.lato || chi.bersagli === 'nessuno') return false;
  const torre = b.vitaMax !== undefined && b.nome !== undefined;
  if (chi.bersagli === 'torri') return torre || b.tipo === 'struttura';
  if (!torre && b.tipo === 'aria' && !prendeAria(chi.bersagli)) return false;
  return true;
}

// Distanza tra i bordi di due corpi.
const bordo = (a, b) => distanza(a.x, a.y, b.x, b.y) - a.raggio - b.raggio;

/* Dove sta (x, y) rispetto al basamento quadrato della torre t (TORRI.base), allargato di CAMPO.fronteTorri dal lato
   del centro del campo: qx e qy quanto è fuori dal quadrato di lato e in avanti o indietro (negativi se dentro), sx e
   sy da che parte, fuori la distanza dal quadrato (negativa se è dentro). */
function suBase(t, x, y) {
  const centro = t.y > CAMPO.lungo / 2 ? -1 : 1, dy = (y - t.y) * centro, avanti = dy > 0;
  const sx = x > t.x ? 1 : x < t.x ? -1 : 1, qx = Math.abs(x - t.x) - t.base;
  const qy = avanti ? dy - t.base - CAMPO.fronteTorri : -dy - t.base;
  const fuori = qx > 0 && qy > 0 ? radice(qx * qx + qy * qy) : Math.max(qx, qy);
  return { qx, qy, sx, sy: avanti ? centro : -centro, avanti, fuori };
}

// true se u, a terra, è appoggiato al basamento della torre t: lì la tocca, quindi la può colpire da vicino.
const controBase = (u, t) => u.tipo === 'terra' && t.base !== undefined && suBase(t, u.x, u.y).fuori <= u.raggio + CAMPO.staccoTorri;

/* Spinge u, a terra, fuori dal basamento della torre t: il bordo del suo corpo a CAMPO.staccoTorri dal quadrato. Va
   al punto del bordo più vicino, così chi trova il davanti occupato scivola lungo il lato; negli angoli va lungo la
   diagonale dall'angolo. */
function fuoriBase(u, t) {
  const b = suBase(t, u.x, u.y), R = u.raggio + CAMPO.staccoTorri;
  if (b.fuori >= R) return;
  const avanti = b.avanti ? CAMPO.fronteTorri : 0;
  let qx = b.qx, qy = b.qy;
  if (qx > 0 && qy > 0) { qx = Math.trunc(qx * R / b.fuori) + 1; qy = Math.trunc(qy * R / b.fuori) + 1; }
  else {
    // dietro la Guaita, tra il basamento e il bordo del campo, non ci si sta: si esce di lato
    const y = t.y + b.sy * (t.base + avanti + R), entra = y >= u.raggio && y <= CAMPO.lungo - u.raggio;
    if (qx >= qy || !entra) qx = R; else qy = R;
  }
  if (qx >= b.qx) u.x = t.x + b.sx * (t.base + qx);
  if (qy >= b.qy) u.y = t.y + b.sy * (t.base + avanti + qy);
}

/* Dove va adesso un'unità di terra che vuole arrivare in (tx, ty): se c'è la cresta in mezzo, prima al varco
   (quello che allunga meno la strada), poi dritta. Sul ponte si tiene vicino alla linea di mezzo (CAMPO.varcoTieni).
   Le unità in volo vanno sempre dritte. */
function tappa(u, tx, ty) {
  if (u.tipo === 'aria') return [tx, ty];
  const parte = (y) => (y < CAMPO.crestaDa ? 1 : y > CAMPO.crestaA ? -1 : 0);
  const pu = parte(u.y), pt = parte(ty);
  if (pu === pt && pu !== 0) return [tx, ty];
  let v = CAMPO.varchi[0], migliore = Infinity;
  for (const w of CAMPO.varchi) { const l = Math.abs(u.x - w.x) + Math.abs(tx - w.x); if (l < migliore) { migliore = l; v = w; } }
  const largo = Math.max(150, CAMPO.varcoMezzo - u.raggio - CAMPO.varcoMargine);
  // il punto del ponte verso cui andare: dov'è adesso, ma mai più lontano di varcoTieni dalla linea di mezzo
  const centro = v.x + Math.max(-CAMPO.varcoTieni, Math.min(CAMPO.varcoTieni, u.x - v.x));
  const uscita = pt > 0 ? CAMPO.crestaDa - u.raggio - 50 : pt < 0 ? CAMPO.crestaA + u.raggio + 50 : ty;
  // Fuori dalla corsia del ponte va prima sulla riva davanti al ponte; se è già più avanti della riva, solo di lato.
  if (pu > 0 && Math.abs(u.x - v.x) > largo) return [centro, Math.max(u.y, CAMPO.crestaDa - u.raggio - 50)];
  if (pu < 0 && Math.abs(u.x - v.x) > largo) return [centro, Math.min(u.y, CAMPO.crestaA + u.raggio + 50)];
  if (pt === 0) return [tx, ty];
  return [centro, uscita];
}

// Quanto va veloce adesso (in percento): contropiede in più, incantesimo in meno.
function ritmo(s, u) {
  let r = 100;
  if (s.passo < u.piuFino) r += AZIONI.contropiede.piu;
  if (s.passo < u.lentoFino) r = Math.trunc(r * TRATTI.incantesimo.rallenta / 100);
  return r;
}

// true se un corpo di raggio r in (x, y) starebbe sul fossato fuori dai varchi. Con stretto conta anche il margine
// della corsia del ponte, CAMPO.varcoMargine in più dal bordo, come in tappa.
function sulFossato(x, y, r, stretto = false) {
  if (y <= CAMPO.crestaDa - r || y >= CAMPO.crestaA + r) return false;
  return !CAMPO.varchi.some((v) => Math.abs(x - v.x) <= CAMPO.varcoMezzo - r - (stretto ? CAMPO.varcoMargine : 0));
}

/* Il punto verso cui camminare per aggirare la prima cosa ferma che u ha davanti e che toccherebbe con questo passo
   (torri vive per chi sta a terra, strutture e unità che combattono o non camminano, dello stesso strato; mai quella
   che è la sua meta). Toglie dalla direzione la parte che va contro l'ostacolo e tiene quella di lato; se l'ostacolo
   è preso in pieno gira di lato, dalla parte della meta o, se la meta è dritta dietro, da una parte fissa per unità. */
function aggira(s, u, tx, ty, passo, b) {
  let dx = tx - u.x, dy = ty - u.y;
  const d = radice(dx * dx + dy * dy);
  if (d === 0) return [tx, ty];
  let ostacolo = null, vicino = Infinity;
  const prova = (o, r) => {
    const ox = o.x - u.x, oy = o.y - u.y, od = radice(ox * ox + oy * oy);
    if (od >= u.raggio + r + passo || ox * dx + oy * dy <= 0 || od >= vicino) return;
    vicino = od; ostacolo = { ox, oy, od, id: o.id };
  };
  // la torre come ostacolo è il cerchio attorno al suo basamento, col davanti più largo
  if (u.tipo === 'terra') for (const t of s.torri) if (t.viva && t !== b) prova(t, Math.trunc(t.base * 1415 / 1000) + CAMPO.fronteTorri);
  for (const w of s.unita) {
    if (w === u || w === b || w.vita <= 0 || (w.tipo === 'aria') !== (u.tipo === 'aria')) continue;
    if (w.tipo === 'struttura' || w.ingaggio || !w.velocita || s.passo < w.fermoFino) prova(w, w.raggio);
  }
  if (!ostacolo) return [tx, ty];
  const { ox, oy } = ostacolo, od = ostacolo.od || 1;
  // la parte della direzione che va contro l'ostacolo, in millesimi lungo la linea dei centri
  const contro = Math.trunc((dx * ox + dy * oy) / od);
  let lx = dx - Math.trunc(contro * ox / od), ly = dy - Math.trunc(contro * oy / od);
  // in pieno: di lato, perpendicolare alla linea dei centri, lungo quanto il passo che restava
  const diLato = (verso) => [Math.trunc(-oy * verso * d / od), Math.trunc(ox * verso * d / od)];
  let verso = (ox * dy - oy * dx) !== 0 ? Math.sign(ox * dy - oy * dx) : (u.id % 2 ? 1 : -1);
  // Chi ha già cominciato a girare attorno a questo ostacolo continua dalla stessa parte: senza, davanti a un ostacolo
  // appoggiato al fossato andrebbe un passo da una parte e uno dall'altra, senza muoversi.
  const ricorda = u.giroDa === ostacolo.id && u.giro !== 0 && u.giro !== verso;
  if (ricorda) verso = u.giro;
  if (ricorda || radice(lx * lx + ly * ly) * CAMPO.aggira < d) [lx, ly] = diLato(verso);
  /* Chi sta a terra non gira verso il fossato fuori dai varchi: lì non può andare, prende l'altro lato. Se anche
     l'altro lato finisce nel fossato, o lo porta indietro (il ponte è chiuso da chi combatte), va dritto e spinge:
     le spinte lo fanno passare, invece di lasciarlo a tremare sulla riva. */
  // Il fossato con il margine della corsia del ponte: lo scarto non porta fuori dalla corsia.
  const nelFossato = (x, y) => u.tipo === 'terra' && sulFossato(u.x + Math.sign(x) * passo, u.y + Math.sign(y) * passo, u.raggio, true);
  if (nelFossato(lx, ly)) {
    verso = -verso; [lx, ly] = diLato(verso);
    // indietro: lo scarto lo allontana dalla meta
    if (nelFossato(lx, ly) || lx * dx + ly * dy < 0) return [tx, ty];
  }
  u.giro = verso; u.giroDa = ostacolo.id;
  return [u.x + lx, u.y + ly];
}

// Sposta u verso (tx, ty) di al massimo «passo» millesimi.
function muovi(u, tx, ty, passo) {
  const dx = tx - u.x, dy = ty - u.y, d = radice(dx * dx + dy * dy);
  if (d === 0) return;
  if (d <= passo) { u.x = tx; u.y = ty; return; }
  u.x += Math.trunc(dx * passo / d);
  u.y += Math.trunc(dy * passo / d);
}

// Toglie vita a un bersaglio, unità o torre, tenendo conto della corazza, e accende la Guaita colpita.
function ferisci(s, b, danno) {
  const d = b.dannoRicevuto ? Math.trunc(danno * b.dannoRicevuto / 100) : danno;
  b.vita -= d;
  if (b.principale) b.attiva = true;
}

// Un colpo di chi, unità o torre, su b, con l'area se c'è. Restituisce true se era il primo colpo dell'unità.
function colpisci(s, chi, b) {
  let danno = chi.danno;
  const primo = chi.colpiti === 0;
  if (primo && chi.tratto === 'carica') danno = Math.trunc(danno * TRATTI.carica.primoColpo / 100);
  if (chi.area) {
    for (const v of [...s.unita, ...s.torri]) {
      if ((v.vita <= 0 || v.viva === false) || !valido(chi, v)) continue;
      if (distanza(v.x, v.y, b.x, b.y) <= chi.area + v.raggio) ferisci(s, v, danno);
    }
  } else ferisci(s, b, danno);
  s.eventi.push({ t: 'colpo', da: chi.id, a: b.id, x: b.x, y: b.y, lontano: chi.gittata > 2000 });
  if (chi.colpiti !== undefined) chi.colpiti++;
  if (primo && chi.tratto === 'incantesimo') {
    const k = TRATTI.incantesimo;
    for (const v of s.unita) if (v.lato !== chi.lato && v.vita > 0 && distanza(v.x, v.y, b.x, b.y) <= k.raggio) v.lentoFino = s.passo + k.durata;
  }
}

// La torre nemica verso cui cammina un'unità senza bersaglio: quella della sua corsia, o la Guaita se è caduta.
function metaTorre(s, u) {
  const nemico = 1 - u.lato;
  return torreViva(s, nemico, nomeCorsia(corsia(u.x))) || torreViva(s, nemico, 'guaita') || s.torri.find((t) => t.lato === nemico && t.viva);
}

// Il bersaglio valido più vicino entro la visione, o null. Chi va solo alle torri punta sempre la torre della corsia.
function cerca(s, u) {
  let migliore = null, dm = Infinity;
  for (const v of s.unita) {
    if (v.vita <= 0 || !valido(u, v)) continue;
    const d = bordo(u, v) + u.raggio;
    if (d <= VISIONE && d < dm) { dm = d; migliore = v; }
  }
  for (const t of s.torri) {
    if (!t.viva || !valido(u, t)) continue;
    const d = bordo(u, t) + u.raggio;
    if (d <= VISIONE && d < dm) { dm = d; migliore = t; }
  }
  if (!migliore && u.bersagli === 'torri') return metaTorre(s, u);
  return migliore;
}

// Il portiere avversario che attira questa unità di terra, se ce n'è uno vicino.
function attirata(s, u) {
  if (u.tipo !== 'terra') return null;
  let p = null, dm = Infinity;
  for (const v of s.unita) {
    if (v.lato === u.lato || !v.attira || v.vita <= 0 || s.passo < v.entraA) continue;
    const d = distanza(u.x, u.y, v.x, v.y);
    if (d <= v.attira && d < dm) { dm = d; p = v; }
  }
  return p;
}

// Un passo di un'unità: bersaglio, movimento, colpo.
function agisci(s, u) {
  if (!attivaU(s, u) || s.passo < u.fermoFino) return;
  const r = ritmo(s, u);
  // Il bersaglio: il portiere che attira vince su tutto; poi quello agganciato, finché vive ed è in vista.
  let b = attirata(s, u);
  if (!b) {
    b = trova(s, u.bersaglio);
    if (b && !valido(u, b)) b = null;
    if (b && b.nome === undefined && bordo(u, b) + u.raggio > VISIONE) b = null;
    if (!b) b = cerca(s, u);
  }
  if (!b || b.id !== u.bersaglio) { u.bersaglio = b ? b.id : 0; u.ingaggio = false; u.carica = 0; }
  if (b && (bordo(u, b) <= u.gittata || controBase(u, b))) {
    // In tiro: il primo colpo arriva dopo metà del tempo di colpo, poi a intervalli regolari.
    const pieno = u.colpoOgni * 100;
    if (!u.ingaggio) { u.ingaggio = true; u.carica = pieno / 2; }
    u.carica += r;
    if (u.carica >= pieno) { u.carica -= pieno; colpisci(s, u, b); }
    return;
  }
  if (u.ingaggio) u.daQui = s.passo;
  u.ingaggio = false; u.carica = 0;
  if (!u.velocita) return;
  const meta = b || metaTorre(s, u);
  if (!meta) return;
  let v = Math.trunc(u.velocita * r / 100);
  if (b && u.tratto === 'carica' && u.colpiti === 0) v = Math.trunc(v * TRATTI.carica.scatto / 100);
  const [tx, ty] = tappa(u, meta.x, meta.y);
  // chi vuole camminare ma da un po' non si sposta (chiuso tra due ostacoli) prova a girare dall'altra parte
  if (distanza(u.x, u.y, u.qui[0], u.qui[1]) > CAMPO.sbloccaEntro) { u.qui = [u.x, u.y]; u.daQui = s.passo; }
  else if (s.passo - u.daQui >= CAMPO.sbloccaDopo) { u.giro = -u.giro; u.daQui = s.passo; }
  const [ax, ay] = aggira(s, u, tx, ty, v, meta);
  muovi(u, ax, ay, v);
}

// Le torri attive tirano all'unità nemica più vicina in gittata, tenendo quella che hanno finché resta a tiro.
function tiraTorri(s) {
  for (const t of s.torri) {
    if (!t.viva) continue;
    if (t.carica < t.colpoOgni) t.carica++;
    if (!t.attiva) continue;
    let b = trova(s, t.bersaglio);
    if (b && (b.lato === t.lato || bordo(t, b) > t.gittata)) b = null;
    if (!b) {
      let dm = Infinity;
      for (const u of s.unita) {
        if (u.lato === t.lato || u.vita <= 0) continue;
        const d = bordo(t, u);
        if (d <= t.gittata && d < dm) { dm = d; b = u; }
      }
    }
    t.bersaglio = b ? b.id : 0;
    if (b && t.carica >= t.colpoOgni) { t.carica = 0; colpisci(s, t, b); }
  }
}

// Le azioni arrivate al loro passo: Rovesciata (dopo 1 s), Fallo tattico e Contropiede (subito).
function scattaAzioni(s) {
  for (const a of s.attese) {
    if (a.scatta > s.passo) continue;
    a.fatta = true;
    const A = AZIONI[a.azione], danno = a.livello ? Math.trunc(A.danno * perLivello(a.livello) / 100) : A.danno;
    if (a.azione === 'contropiede') {
      for (const u of s.unita) if (u.lato === a.lato && u.vita > 0 && distanza(u.x, u.y, a.x, a.y) <= A.raggio) u.piuFino = s.passo + A.durata;
    } else {
      for (const u of s.unita) {
        if (u.lato === a.lato || u.vita <= 0 || (u.tipo === 'aria' && !A.aria)) continue;
        if (distanza(u.x, u.y, a.x, a.y) > A.area + u.raggio) continue;
        ferisci(s, u, danno);
        if (A.stordisce) { u.fermoFino = s.passo + A.stordisce; u.carica = 0; u.ingaggio = false; }
      }
      for (const t of s.torri) {
        if (t.lato === a.lato || !t.viva || distanza(t.x, t.y, a.x, a.y) > A.area + t.raggio) continue;
        ferisci(s, t, Math.trunc(danno * A.torri / 100));
      }
    }
    s.eventi.push({ t: a.azione, lato: a.lato, x: a.x, y: a.y });
  }
  s.attese = s.attese.filter((a) => !a.fatta);
}

/* Il tratto «cura»: a intervalli regolari ridà vita alle unità alleate vicine. Le strutture no: si consumano da sole,
   e curate non finivano mai (27/12: Tordella in campo per due minuti e mezzo accanto a Ulizio). */
function cura(s) {
  const k = TRATTI.cura;
  for (const u of s.unita) {
    if (u.tratto !== 'cura' || !attivaU(s, u) || s.passo < u.prossimaCura) continue;
    u.prossimaCura = s.passo + k.ogni;
    let curati = 0;
    for (const v of s.unita) {
      if (v.lato !== u.lato || v.tipo === 'struttura' || v.vita <= 0 || v.vita >= v.vitaMax || distanza(u.x, u.y, v.x, v.y) > k.raggio) continue;
      v.vita = Math.min(v.vitaMax, v.vita + k.cura); curati++;
    }
    if (curati) s.eventi.push({ t: 'cura', id: u.id });
  }
}

/* Spinte: due corpi che si sovrappongono si allontanano (metà a testa); torri e strutture non si spostano.
   Poi nessuno esce dal campo e quelli di terra non entrano nella cresta fuori dai varchi. */
function separa(s) {
  const lista = s.unita.filter((u) => u.vita > 0);
  for (let i = 0; i < lista.length; i++) {
    const a = lista[i];
    for (let j = i + 1; j < lista.length; j++) {
      const b = lista[j];
      if ((a.tipo === 'aria') !== (b.tipo === 'aria')) continue;
      const fa = a.tipo !== 'struttura', fb = b.tipo !== 'struttura';
      if (!fa && !fb) continue;
      const dx = b.x - a.x, dy = b.y - a.y, d = radice(dx * dx + dy * dy), min = a.raggio + b.raggio;
      if (d >= min) continue;
      const sopra = min - d;
      const ux = d ? dx : (a.id % 2 ? 1 : -1), uy = d ? dy : 0, ud = d || 1;
      const pa = fa && fb ? Math.trunc(sopra / 2) + 1 : fa ? sopra + 1 : 0, pb = fa && fb ? Math.trunc(sopra / 2) + 1 : fb ? sopra + 1 : 0;
      a.x -= Math.trunc(ux * pa / ud); a.y -= Math.trunc(uy * pa / ud);
      b.x += Math.trunc(ux * pb / ud); b.y += Math.trunc(uy * pb / ud);
    }
  }
  const ferme = lista.filter((u) => u.tipo === 'struttura');
  for (const u of lista) {
    if (u.tipo === 'struttura') continue;
    if (u.tipo === 'terra') {
      // chi è stato spinto da un compagno dentro una struttura ne esce subito (Alex, 27/12: non si attraversano)
      for (const w of ferme) {
        const dx = u.x - w.x, dy = u.y - w.y, d = radice(dx * dx + dy * dy), fuori = u.raggio + w.raggio;
        if (d > 0 && d < fuori) { u.x = w.x + Math.trunc(dx * (fuori + 1) / d); u.y = w.y + Math.trunc(dy * (fuori + 1) / d); }
      }
      for (const t of s.torri) if (t.viva) fuoriBase(u, t);
      dentroCresta(u);
    }
    u.x = Math.max(u.raggio, Math.min(CAMPO.largo - u.raggio, u.x));
    u.y = Math.max(u.raggio, Math.min(CAMPO.lungo - u.raggio, u.y));
  }
}

// Un'unità di terra non può stare sulla cresta: se è fuori da un varco viene spinta al bordo più vicino.
function dentroCresta(u) {
  const r = u.raggio;
  if (u.y <= CAMPO.crestaDa - r || u.y >= CAMPO.crestaA + r) return;
  let v = CAMPO.varchi[0];
  for (const w of CAMPO.varchi) if (Math.abs(u.x - w.x) < Math.abs(u.x - v.x)) v = w;
  const libero = CAMPO.varcoMezzo - r;
  if (Math.abs(u.x - v.x) <= libero) return;
  const dentro = u.y > CAMPO.crestaDa && u.y < CAMPO.crestaA;
  if (dentro && Math.abs(u.x - v.x) < CAMPO.varcoMezzo + r) { u.x = v.x + (u.x > v.x ? libero : -libero); return; }
  u.y = u.y < (CAMPO.crestaDa + CAMPO.crestaA) / 2 ? CAMPO.crestaDa - r : CAMPO.crestaA + r;
}

/* Le strutture si consumano: a ogni passo da quando entrano perdono la loro parte di vita, così in «durata» passi
   la vita piena arriva a zero. La parte si calcola dal totale perso finora, quindi con numeri interi non resta
   niente per strada. */
function consuma(s) {
  for (const u of s.unita) {
    if (!u.durata || !attivaU(s, u)) continue;
    const vissuti = s.passo - u.entraA + 1;
    const perso = (n) => Math.trunc(u.vitaMax * Math.min(n, u.durata) / u.durata);
    u.vita -= perso(vissuti) - perso(vissuti - 1);
    if (u.vita <= 0) u.esaurita = true;
  }
}

// Chi è morto esce, anche le strutture consumate, e le torri cadute danno le corone.
function togli(s) {
  for (const u of s.unita) if (u.vita <= 0) s.eventi.push({ t: u.esaurita ? 'scaduto' : 'morto', id: u.id, x: u.x, y: u.y });
  s.unita = s.unita.filter((u) => u.vita > 0);
  for (const t of s.torri) {
    if (!t.viva || t.vita > 0) continue;
    t.viva = false; t.vita = 0;
    const G = s.giocatori[1 - t.lato];
    G.corone = t.principale ? 3 : Math.min(3, G.corone + t.corone);
    s.eventi.push({ t: 'torre', id: t.id, lato: t.lato, nome: t.nome, x: t.x, y: t.y });
    // Cade una laterale: si sveglia la Guaita dello stesso lato.
    for (const g of s.torri) if (g.lato === t.lato && g.principale) g.attiva = true;
  }
}

// La torre messa peggio di un giocatore, in millesimi di vita rimasta (0 se ne ha persa una).
const peggio = (s, lato) => Math.min(...s.torri.filter((t) => t.lato === lato).map((t) => Math.trunc(t.vita * 1000 / t.vitaMax)));

function chiudi(s, vince, motivo) {
  s.fase = 'fine';
  s.esito = { vince, motivo, corone: s.giocatori.map((g) => g.corone), durata: s.passo };
}

// Fine partita: Guaita abbattuta, fine tempo, golden gol nei supplementari, torre messa peggio, pareggio.
function arbitro(s) {
  const [c0, c1] = s.giocatori.map((g) => g.corone);
  if (s.torri.some((t) => t.principale && !t.viva)) return chiudi(s, c0 > c1 ? 0 : 1, 'guaita');
  if (s.fase === 'supplementari' && c0 !== c1) return chiudi(s, c0 > c1 ? 0 : 1, 'golden');
  if (s.fase === 'gioco' && s.passo >= TEMPO.partita) {
    if (c0 !== c1) return chiudi(s, c0 > c1 ? 0 : 1, 'tempo');
    s.fase = 'supplementari';
    return;
  }
  if (s.fase === 'supplementari' && s.passo >= TEMPO.partita + TEMPO.supplementari) {
    const p0 = peggio(s, 0), p1 = peggio(s, 1);
    chiudi(s, p0 === p1 ? -1 : p0 > p1 ? 0 : 1, p0 === p1 ? 'pari' : 'torri');
  }
}

/* Un passo da 50 ms. Le giocate di questo passo, il fiato, le azioni, le torri, le unità, le spinte, le uscite,
   l'arbitro. s.eventi contiene quello che è successo, per la grafica. */
export function passo(s) {
  if (s.fase === 'fine') return s;
  s.eventi = [];
  for (const g of s.giocate) if (g.passo === s.passo) esegui(s, g);
  s.giocate = s.giocate.filter((g) => g.passo > s.passo);
  const piu = doppio(s) ? 2 : 1;
  for (const G of s.giocatori) G.gocce = Math.min(FIATO.massimo * FIATO.goccePerPunto, G.gocce + piu);
  scattaAzioni(s);
  tiraTorri(s);
  for (const u of s.unita) agisci(s, u);
  cura(s);
  consuma(s);
  scendono(s);
  separa(s);
  togli(s);
  s.passo++;
  arbitro(s);
  return s;
}

// La resa: vale come sconfitta per 3 corone.
export function arrenditi(s, lato) {
  if (s.fase === 'fine') return;
  s.giocatori[1 - lato].corone = 3;
  chiudi(s, 1 - lato, 'resa');
}

// L'impronta dello stato (senza gli eventi del momento): due partite uguali hanno la stessa impronta.
export function improntaStato(s) {
  const { eventi, ...resto } = s;
  return impronta(JSON.stringify(resto));
}

/* Rigioca una partita da seed, mazzi, giocate registrate (e livelli, se c'erano): serve ai replay e alla prova
   automatica. */
export function rigioca(seme, mazzi, giocate, finoA = Infinity, livelli = null) {
  const s = nuovaPartita(seme, mazzi, livelli);
  let i = 0;
  const ordinate = giocate.slice().sort((a, b) => a.passo - b.passo);
  while (s.fase !== 'fine' && s.passo < finoA) {
    while (i < ordinate.length && ordinate[i].passo === s.passo) { s.giocate.push({ ...ordinate[i] }); i++; }
    passo(s);
  }
  return s;
}

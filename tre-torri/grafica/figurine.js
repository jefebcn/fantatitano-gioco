/* Le figurine animate in partita: al posto del modello 3D, un'immagine piatta sempre rivolta alla telecamera che
   prende i fotogrammi dalla tavola della carta (FIGURINE in sim/config.js). Sta nel campo 3D come le altre cose:
   la profondità la sistema la scena, chi vola si disegna sopra chi sta a terra.
   Da che parte guarda la figura lo decide già la vista, girando la radice: qui si legge quel giro e si sceglie la
   riga (di schiena, di fronte, di lato) e se specchiarla. Sopra il disegno il codice aggiunge il movimento: ombra a
   terra, passo che sale e scende, schiaccia e allunga, polvere dietro i piedi e le ruote. Tutto dipende solo dal tempo
   che passa, mai da numeri a caso: la stessa partita si vede sempre uguale. */
import * as T from 'three';
import { FIGURINE, VISTA, CARTE, CLASSI, VELOCITA, PASSI_SECONDO } from '../sim/config.js';

const F = FIGURINE;
const fogli = new Map();
const caricatore = new T.TextureLoader().setCrossOrigin('anonymous');

/* Un tondo sfumato, pieno al centro e trasparente al bordo, in bianco o in nero: in nero è la macchia delle ombre, in
   bianco lo sbuffo di polvere (il colore glielo dà il materiale). Una sola tela per tinta. */
const tondi = {};
export function tondoSfumato(nero = true) {
  const k = nero ? 'nero' : 'bianco';
  if (tondi[k]) return tondi[k];
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const g = c.getContext('2d'), s = g.createRadialGradient(32, 32, 0, 32, 32, 32), t = nero ? '0,0,0' : '255,255,255';
  s.addColorStop(0, `rgba(${t},1)`); s.addColorStop(0.55, `rgba(${t},.85)`); s.addColorStop(1, `rgba(${t},0)`);
  g.fillStyle = s; g.fillRect(0, 0, 64, 64);
  tondi[k] = new T.CanvasTexture(c);
  return tondi[k];
}

// Le cartelle delle tavole: sul computer di prova mai il bucket.
function cartelle() {
  const casa = typeof location === 'undefined' ? '' : location.hostname;
  return ['localhost', '127.0.0.1', '[::1]', '0.0.0.0'].includes(casa) ? F.cartelleProva : F.cartelle;
}

/* Carica la tavola di una carta, provando le cartelle una dopo l'altra. Se non arriva (rete assente) si riprova la
   volta dopo che serve: una carta con la tavola non usa mai il vecchio modello 3D. */
let basePagina = '';
async function caricaFoglio(id, base = basePagina) {
  if (fogli.has(id)) return fogli.get(id);
  const prova = (async () => {
    for (const c of F.locali.includes(id) ? [F.cartellaLocali] : cartelle()) {
      try {
        const t = await caricatore.loadAsync(c.startsWith('http') ? c + id + (F.versioni[id] || F.versione) + '.webp' : base + c + id + '.webp');
        t.colorSpace = T.SRGBColorSpace;
        return t;
      } catch { /* si prova la cartella dopo */ }
    }
    return null;
  })();
  fogli.set(id, prova);
  const t = await prova;
  if (t) fogli.set(id, t); else fogli.delete(id);
  return t;
}

// Il nome del secondo foglio di una carta (FIGURINE.extra), o null se non ce l'ha.
const extraDi = (idCard) => (F.extra[idCard] ? idCard + '_extra' : null);
// il terzo foglio, in diagonale (FIGURINE.diagonali)
const diagDi = (idCard) => (F.diagonali[idCard] ? idCard + '_diag' : null);
// il foglio fluido, ricavato dal modello 3D (FIGURINE.fluidi)
const fluidoDi = (idCard) => (F.fluidi[idCard] ? idCard + '_fluido' : null);

// Carica insieme, prima della partita, le tavole delle carte dei due mazzi che ne hanno una, e i loro secondi fogli.
export async function precaricaFigurine(carte, base = '') {
  if (!F.attive) return;
  basePagina = base;
  // col pullman servono anche i tifosi che ne scendono
  const tutte = carte.flatMap((c) => [c, ((CLASSI[CARTE[c].classe] || {}).manda || {}).carta].filter(Boolean));
  const ids = [...new Set(tutte)].filter((c) => F.alto[c]).flatMap((c) => [c, extraDi(c), diagDi(c), fluidoDi(c)].filter(Boolean));
  await Promise.all(ids.map((c) => caricaFoglio(c, base)));
}

// true se la carta ha una tavola: allora la sua figura è sempre la figurina, anche prima che la tavola arrivi.
export const haTavola = (idCard) => F.attive && !!F.alto[idCard];

/* L'immagine è piatta e guarda la telecamera, che sta in alto: così la sua parte alta pende all'indietro e, davanti a
   una torre, finiva dentro la torre e spariva (Alex, 17/12: la testa del cavaliere del toro dentro la Guaita). Qui la
   profondità di ogni punto dell'immagine diventa quella del punto alla stessa altezza sopra i piedi, come se la figura
   fosse dritta verso il cielo: davanti a una torre si vede tutta, dietro resta coperta. Cambia solo la profondità,
   non dove si disegna. */
const SPOSTA = 'gl_Position = projectionMatrix * mvPosition;';
function colonna(materiale) {
  materiale.onBeforeCompile = (sh) => {
    if (!sh.vertexShader.includes(SPOSTA)) return;
    sh.vertexShader = sh.vertexShader.replace(SPOSTA, `${SPOSTA}
      vec3 suVisto = normalize( ( viewMatrix * vec4( 0.0, 1.0, 0.0, 0.0 ) ).xyz );
      vec4 dritto = mvPosition;
      dritto.z += rotatedPosition.y / max( suVisto.y, 0.2 ) * suVisto.z;
      vec4 fondo = projectionMatrix * dritto;
      gl_Position.z = fondo.z / fondo.w * gl_Position.w;`);
  };
  materiale.customProgramCacheKey = () => 'figurina-dritta';
}
/* La divisa dell'avversario (FIGURINE.divisa): dove il disegno è blu il rosso e il blu si scambiano, e un po' di verde
   se ne va. Sta nello shader, quindi non serve una seconda tavola. */
function divisa(materiale) {
  const D = F.divisa, prima = materiale.onBeforeCompile;
  materiale.onBeforeCompile = (sh, r) => {
    prima(sh, r);
    sh.fragmentShader = sh.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
      float blu = smoothstep( 0.0, ${D.soglia.toFixed(3)}, diffuseColor.b - diffuseColor.r );
      diffuseColor.rgb = mix( diffuseColor.rgb, vec3( diffuseColor.b, diffuseColor.g * ${D.verde.toFixed(2)}, diffuseColor.r ), blu );`);
  };
  materiale.customProgramCacheKey = () => 'figurina-divisa';
}

/* La figura: una radice da mettere in campo, con dentro l'immagine. A terra il punto d'appoggio sono i piedi, in volo
   il centro del corpo. Ogni figura ha la sua copia della tavola (stessa immagine, fotogramma suo) e il suo materiale,
   così può accendersi da sola quando prende un colpo. Chi sta a terra ha sotto i piedi il suo ovale d'ombra; chi è su
   un mezzo è un po' più grande (peso). fisso: una struttura (il portiere), che non cammina: sta di fronte e respira.
   Se la tavola non è ancora arrivata la figura resta invisibile e si mostra appena arriva. */
export function creaFigurina(idCard, inVolo, fisso = false, avversario = false) {
  const c = CARTE[idCard];
  const pronta = fogli.get(idCard) instanceof T.Texture;
  const mappa = pronta ? fogli.get(idCard).clone() : new T.Texture();
  mappa.repeat.set(1 / F.colonne, 1 / F.righe);
  const materiale = new T.SpriteMaterial({ map: mappa, transparent: true, alphaTest: 0.1, depthWrite: true });
  colonna(materiale);
  if (avversario && F.divisa.carte.includes(idCard)) divisa(materiale);
  materiale.color.setScalar(F.luce);
  const immagine = new T.Sprite(materiale);
  immagine.visible = pronta;
  // L'immagine è larga quanto la cella: la cella sta al corpo come `lato` sta ad `alto`.
  const peso = F.peso[idCard] || 1;
  const statura = VISTA.statura * (c.classe === 'mascotte' ? VISTA.mascotte : 1) * peso;
  const lato = (statura * F.statura * F.lato) / F.alto[idCard];
  immagine.scale.set(lato, lato, 1);
  immagine.center.set(0.5, inVolo ? 1 - F.centro / F.lato : 1 - F.piedi / F.lato);
  if (inVolo) immagine.position.y = F.alzaVolo * statura;
  // Chi vola si disegna dopo chi sta a terra, così gli passa sopra.
  immagine.renderOrder = inVolo ? 2 : 1;
  const radice = new T.Group(), corpo = new T.Group();
  radice.add(corpo); corpo.add(immagine);
  /* L'ombra sta in un piano che gira al contrario della radice: l'ovale resta sempre largo verso lo schermo, da
     qualunque parte guardi la figura. Si disegna prima dell'anello della squadra, che le resta sopra. */
  let piano = null;
  if (!inVolo) {
    const O = F.ombra;
    const ombra = new T.Mesh(new T.PlaneGeometry(statura * O.larga, statura * O.fonda), new T.MeshBasicMaterial({ map: tondoSfumato(), transparent: true, opacity: O.scura, depthWrite: false }));
    ombra.rotation.x = -Math.PI / 2; ombra.position.y = 0.03; ombra.renderOrder = -1;
    piano = new T.Group(); piano.add(ombra); radice.add(piano);
  }
  const f = {
    radice, corpo, immagine, materiale, mappa, lato, statura, piano, tipo: 'figurina', vola: inVolo, mezzo: F.veicoli.includes(idCard),
    fisso, mixer: null, fase: 0, colpo: null, riga: F.gesti.su, specchio: false, lampo: 0,
    tempo: 0, slancio: 0, molla: null, sbuffi: [], sbuffiFatti: 0, prossimo: 0, passoFatto: 0, balzo: 0, respiro: 1,
    porta: F.porta.carte.includes(idCard) ? 9 : null, nato: null, esce: null, via: null, diLato: false,
    extra: null, diag: null, fluido: null, otto: 0, colpiDiag: 0, suExtra: false, colpoExtra: false, ko: null, fermo: 0,
  };
  /* Il secondo foglio (FIGURINE.extra): una sua copia della tavola, la sua griglia, le sue righe e la sua misura,
     perché il corpo resti alto uguale. Finché non arriva la figura usa solo il primo foglio. */
  const ex = extraDi(idCard);
  if (ex && F.alto[ex]) {
    const { colonne, righe, gesti } = F.extra[idCard];
    const metti = (t) => {
      const m = t.clone(); m.repeat.set(1 / colonne, 1 / righe);
      f.extra = { mappa: m, colonne, righe, gesti, lato: (statura * F.statura * F.lato) / F.alto[ex] };
    };
    const t = fogli.get(ex);
    if (t instanceof T.Texture) metti(t); else caricaFoglio(ex).then((q) => { if (q) metti(q); });
  }
  // Il terzo foglio, in diagonale: come il secondo, finché non arriva la figura guarda solo su, giù e di lato.
  const dg = diagDi(idCard);
  if (dg && F.alto[dg]) {
    const { colonne, righe, gesti } = F.diagonali[idCard];
    const metti = (t) => {
      const m = t.clone(); m.repeat.set(1 / colonne, 1 / righe);
      f.diag = { mappa: m, colonne, righe, gesti, lato: (statura * F.statura * F.lato) / F.alto[dg] };
    };
    const t = fogli.get(dg);
    if (t instanceof T.Texture) metti(t); else caricaFoglio(dg).then((q) => { if (q) metti(q); });
  }
  // Il foglio fluido: più fotogrammi e otto direzioni. Finché non arriva si usa la tavola disegnata.
  const fl = fluidoDi(idCard);
  if (fl) {
    const D = F.fluidi[idCard];
    const metti = (t) => { const m = t.clone(); m.repeat.set(1 / D.colonne, 1 / D.righe); f.fluido = { ...D, mappa: m, lato: (statura * F.statura * D.lato) / D.alto }; };
    const t = fogli.get(fl);
    if (t instanceof T.Texture) metti(t); else caricaFoglio(fl).then((q) => { if (q) metti(q); });
  }
  if (!pronta) {
    caricaFoglio(idCard).then((t) => {
      if (!t) return;
      // la tavola arrivata prende il posto di quella vuota, con lo stesso fotogramma
      const nuova = t.clone();
      nuova.repeat.copy(f.mappa.repeat); nuova.offset.copy(f.mappa.offset);
      if (materiale.map === f.mappa) { materiale.map = nuova; materiale.needsUpdate = true; }
      f.mappa = nuova;
      immagine.visible = true;
    });
  }
  return f;
}

/* Da dove guarda la radice alla riga della tavola. Il giro y della radice punta la figura verso (sin, cos) sul campo;
   la telecamera sta dalla parte delle z grandi, quindi z che cala vuol dire andare verso l'alto dello schermo.
   Restituisce la riga, se specchiarla e il foglio: false il primo, true il secondo, 'diag' quello in diagonale. */
function verso(f, colpo) {
  const r = f.radice.rotation.y, x = Math.sin(r), z = Math.cos(r);
  const G = F.gesti;
  /* il foglio fluido: cinque righe di volo e cinque di colpo (di fronte, a destra di sbieco, a destra, a destra di
     schiena, di schiena), le tre verso sinistra si specchiano. La direzione cambia solo quando si è girato oltre metà
     spicchio più un margine (F.margineOtto), così non sfarfalla. */
  if (f.fluido) {
    const a = Math.atan2(x, z) / (Math.PI / 4), scarto = a - f.otto - 8 * Math.round((a - f.otto) / 8);
    if (Math.abs(scarto) > 0.5 + F.margineOtto) f.otto = (Math.round(a) + 8) % 8;
    const riga = f.otto <= 4 ? f.otto : 8 - f.otto;
    return [colpo ? riga + 5 : riga, f.otto > 4, 'fluido'];
  }
  // di sbieco, chi ha il foglio in diagonale usa quello: il disegno guarda a sinistra, a destra si specchia
  if (f.diag && Math.abs(x) > F.obliquo && Math.abs(z) > F.obliquo) {
    const D = f.diag.gesti;
    if (z < 0) return [colpo ? D.colpoSu : D.su, x > 0, 'diag'];
    // i due tiri di fronte si danno il turno, se il foglio ne ha due
    const bis = D.colpoGiuBis != null && f.colpiDiag++ % 2;
    return [colpo ? (bis ? D.colpoGiuBis : D.colpoGiu) : D.giu, x > 0, 'diag'];
  }
  // chi è di lato ci resta finché non gira di molto (F.stabile), e così chi va su e giù: in diagonale non sfarfalla
  f.diLato = Math.abs(x) * (f.diLato ? F.stabile : 1 / F.stabile) > Math.abs(z);
  if (f.diLato) return [colpo ? G.colpoLato : G.lato, x < 0];
  // verso l'alto chi ha il secondo foglio tira di schiena (terzo valore: la riga è del secondo foglio)
  if (z < 0 && colpo && f.extra && f.extra.gesti.colpoSu != null) return [f.extra.gesti.colpoSu, false, true];
  if (z < 0) return [colpo ? G.colpoLato : G.su, colpo ? x < 0 : false];
  return [colpo ? G.colpoGiu : G.giu, false];
}

// Il foglio scelto da verso: 'diag' quello in diagonale, true il secondo, false nessuno dei due (il primo).
const foglio = (f, quale) => (quale === 'diag' ? f.diag : quale === 'fluido' ? f.fluido : quale ? f.extra : null);
// Quanti fotogrammi ha una riga del foglio scelto.
const colonneDi = (f, quale) => (foglio(f, quale) || F).colonne;

/* Mette in vista il fotogramma n della riga r, del secondo foglio se extra (o di quello in diagonale se 'diag'). La
   tavola ha la riga 0 in alto, la texture conta dal basso. Lo schiaccia e allunga cambia la forma dell'immagine
   attorno ai piedi: più larga e più bassa, o il contrario. Lo specchio gira la texture, non la larghezza: three.js
   sulle immagini piatte ignora il segno della scala (fino al 27/12 nessuno si girava davvero). */
function fotogramma(f, r, n, extra = false) {
  const usa = foglio(f, extra);
  const mappa = usa ? usa.mappa : f.mappa, lato = usa ? usa.lato : f.lato;
  const colonne = usa ? usa.colonne : F.colonne, righe = usa ? usa.righe : F.righe;
  if (f.materiale.map !== mappa) { f.materiale.map = mappa; f.materiale.needsUpdate = true; }
  mappa.repeat.x = (f.specchio ? -1 : 1) / colonne;
  mappa.offset.set((f.specchio ? n + 1 : n) / colonne, 1 - (r + 1) / righe);
  let largo = 1, alto = 1;
  if (f.molla) {
    const k = Math.max(0, 1 - f.molla.t / F.molla.dura), d = F.molla.forza * k * k * f.molla.verso;
    largo = 1 + d; alto = 1 - d;
  }
  f.immagine.scale.set(lato * largo, lato * alto * f.respiro, 1);
}

/* Fa partire lo schiaccia e allunga: verso 1 si allarga e si abbassa (tocca terra), -1 si stringe e si allunga
   (il colpo). */
export function spintaFigurina(f, verso = 1) {
  f.molla = { t: 0, verso };
}

/* Uno sbuffo dietro la figura: di polvere dietro le ruote e gli zoccoli, d'erba dietro i piedi. Gli sbuffi stanno
   accanto alla figura (nello stesso gruppo), così restano dove sono nati mentre lei va avanti. Lo spostamento di lato
   viene dal conto degli sbuffi, non dal caso. */
function sbuffo(f) {
  const casa = f.radice.parent;
  if (!casa) return;
  const P = F.polvere;
  let s = f.sbuffi.find((q) => q.vita <= 0);
  if (!s) {
    const m = new T.SpriteMaterial({ map: tondoSfumato(false), transparent: true, depthWrite: false });
    s = { sprite: new T.Sprite(m), vita: 0 };
    // Lo sbuffo cresce dal prato in su: il punto d'appoggio è in basso, così non finisce sotto terra.
    s.sprite.center.set(0.5, 0.15);
    s.sprite.renderOrder = 0;
    f.sbuffi.push(s);
  }
  if (s.sprite.parent !== casa) casa.add(s.sprite);
  s.sprite.material.color.set(f.mezzo ? P.mezzi : P.piedi);
  const r = f.radice.rotation.y, dietro = f.statura * 0.1, lato = (((f.sbuffiFatti++ * 5) % 7) - 3) / 3 * f.statura * 0.07;
  const p = f.radice.position;
  s.sprite.position.set(p.x - Math.sin(r) * dietro + Math.cos(r) * lato, p.y + f.statura * 0.01, p.z - Math.cos(r) * dietro - Math.sin(r) * lato);
  s.sprite.visible = true;
  s.vita = P.vive;
}

// Gli sbuffi crescono, salgono un poco e svaniscono.
function polvere(f, dt) {
  const P = F.polvere;
  for (const s of f.sbuffi) {
    if (s.vita <= 0) continue;
    s.vita -= dt;
    if (s.vita <= 0) { s.sprite.visible = false; continue; }
    const k = 1 - s.vita / P.vive, misura = (P.da + (P.a - P.da) * k) * f.statura;
    s.sprite.scale.set(misura, misura * 0.7, 1);
    s.sprite.position.y += (P.sale * f.statura * dt) / P.vive;
    s.sprite.material.opacity = P.chiara * (1 - k);
  }
}

// Scende qualcuno: la porta si apre, il pullman sobbalza e ai lati escono due sbuffi.
export function apriPorta(f) {
  if (f.porta == null) return;
  f.porta = 1 / F.porta.fps;
  spintaFigurina(f, 1);
  sbuffo(f); sbuffo(f);
}
/* Chi è appena sceso cresce fino alla sua misura e va dalla porta del pullman al suo posto. x e z: dov'è la porta sul
   campo, in caselle; fine: fin dove costeggia il pullman verso l'alto prima di rientrare, null se esce già davanti; bus: il
   pullman da cui scende.
   Si sposta solo il disegno (f.via, che la vista somma alla posizione), non l'unità. */
export function natoFigurina(f, x, z, fine, bus) { f.nato = 0; f.esce = { x, z, fine, bus }; f.corpo.scale.setScalar(F.scende.da); }

/* La strada dalla porta al posto vero (x, z) dell'unità, che intanto cammina già a v caselle al secondo: il disegno la
   insegue senza passare «svelto» volte la sua velocità (media: una spinta di un passo non lo fa scattare). ferme:
   le strutture e le torri, [x, z, raggio più il suo, id], che nemmeno il disegno attraversa. manca: i secondi prima
   che l'unità parta; se la strada è corta il disegno va più piano e arriva in quel momento, così non si ferma ad
   aspettare (Alex, 27/12: «nascono e poi rimangono bloccati»). Restituisce la velocità del disegno, che muove le gambe. */
export function inseguiPosto(f, x, z, v, dt, ferme, manca = 0) {
  const e = f.esce, normale = VELOCITA.veloce * PASSI_SECONDO / 1000;
  e.v = (e.v || normale) + (Math.max(v, normale) - (e.v || normale)) * Math.min(1, dt * 3);
  const lungo = e.fine != null && e.z > e.fine;
  const dx = lungo ? 0 : x - e.x, dz = (lungo ? e.fine : z) - e.z, d = Math.hypot(dx, dz);
  const corsa = Math.min(F.scende.svelto * e.v, lungo || manca <= 0 ? Infinity : d / (manca + dt)), fa = Math.min(d, corsa * dt);
  if (d > 0) { e.x += dx / d * fa; e.z += dz / d * fa; }
  if (!lungo && fa === d) { f.esce = null; f.via = null; return v; }
  for (const [fx, fz, r, id] of ferme) {
    // il suo pullman conta solo dopo che gli ha girato attorno: prima ne sta uscendo
    if (id === e.bus && (lungo || e.fine == null)) continue;
    const ox = e.x - fx, oz = e.z - fz, o = Math.hypot(ox, oz);
    if (o > 0 && o < r) { e.x = fx + ox * r / o; e.z = fz + oz * r / o; }
  }
  f.via = [e.x - x, e.z - z];
  return corsa;
}

// Quando la figura esce di scena, i suoi sbuffi se ne vanno con lei.
export function lasciaFigurina(f) {
  for (const s of f.sbuffi) if (s.sprite.parent) s.sprite.parent.remove(s.sprite);
  f.sbuffi.length = 0;
}

/* Avanza la figurina di dt secondi; v è la velocità in caselle al secondo. Durante il colpo si gioca la riga del colpo
   una volta sola, con un attimo di fermo sul fotogramma del tocco; altrimenti la camminata, che va più o meno svelta
   secondo la velocità vera. Ferma resta sul primo fotogramma, tranne chi vola che continua a muoversi.
   Mentre cammina, chi va a piedi sale e scende a ogni passo e ondeggia appena; chi è su un mezzo sobbalza fitto.
   `slancio` porta questo movimento da zero a pieno e ritorno, così fermarsi non dà scatti. */
export function animaFigurina(f, v, dt) {
  f.tempo += dt;
  if (f.piano) f.piano.rotation.y = -f.radice.rotation.y;
  if (f.molla && (f.molla.t += dt) >= F.molla.dura) f.molla = null;
  polvere(f, dt);
  if (f.nato != null) {
    f.nato += dt;
    const k = Math.min(1, f.nato / F.scende.dura);
    f.corpo.scale.setScalar(F.scende.da + (1 - F.scende.da) * k);
    if (k === 1) f.nato = null;
  }
  if (f.lampo > 0) {
    f.lampo = Math.max(0, f.lampo - dt);
    const L = VISTA.lampo, k = f.lampo / L.dura;
    f.materiale.color.setScalar(F.luce * (1 + k * L.dipinto));
    f.corpo.scale.setScalar(1 + k * L.gonfia);
  }
  f.materiale.rotation = 0;
  // Colpito a terra (secondo foglio): la riga del KO una volta sola, poi resta sull'ultimo fotogramma.
  if (f.ko != null) {
    f.ko += dt;
    f.corpo.position.y = 0;
    fotogramma(f, f.extra.gesti.ko, Math.min(f.extra.colonne - 1, Math.floor(f.ko * F.fpsKo)), true);
    return;
  }
  if (f.festa != null) {
    f.festa += dt;
    f.fase += dt * F.fps;
    f.specchio = false;
    // A ogni salto, quando tocca terra, si schiaccia.
    const balzo = Math.floor((f.festa * 6) / Math.PI);
    if (balzo !== f.balzo) { f.balzo = balzo; spintaFigurina(f, 1); }
    // chi ha il secondo foglio usa la sua esultanza
    if (f.extra && f.extra.gesti.festa != null) fotogramma(f, f.extra.gesti.festa, Math.floor(f.fase) % f.extra.colonne, true);
    else if (f.fluido) fotogramma(f, 0, Math.floor(f.festa * f.fluido.fps) % f.fluido.colonne, 'fluido');
    else fotogramma(f, F.gesti.giu, Math.floor(f.fase) % F.colonne);
    f.corpo.position.y = Math.abs(Math.sin(f.festa * 6)) * F.salto * VISTA.statura;
    return;
  }
  if (f.colpo != null) {
    f.colpo += dt;
    const K = f.colpoExtra === 'fluido' ? f.fluido : F;
    const tocco = K.colpo / K.fpsColpo, t = f.colpo < tocco ? f.colpo : Math.max(tocco, f.colpo - F.fermo);
    const n = Math.floor(t * K.fpsColpo + 1e-6);
    if (n < colonneDi(f, f.colpoExtra)) {
      if (n >= K.colpo && !f.toccato) { f.toccato = true; spintaFigurina(f, -1); }
      f.slancio = 0;
      f.corpo.position.y = 0;
      fotogramma(f, f.riga, n, f.colpoExtra);
      return;
    }
    f.colpo = null;
  }
  /* La struttura sta ferma di fronte (primo fotogramma della riga di fronte) e respira: si allunga e si accorcia
     appena attorno ai piedi. Se guarda verso l'alto (l'ha messa chi guarda) e ha la riga fermoSu del secondo foglio,
     ci dà le spalle e gioca quella riga al ritmo fpsFermo. */
  if (f.porta != null) {
    // il pullman si vede di schiena se l'ha messo chi guarda. La porta si apre quando scende qualcuno, con apriPorta
    f.porta += dt;
    f.riga = Math.cos(f.radice.rotation.y) < 0 ? F.gesti.su : F.gesti.giu; f.specchio = false;
    // i primi tre fotogrammi aprono, poi resta aperta, poi gli altri la richiudono
    const apre = 3 / F.porta.fps, t = f.porta < apre ? f.porta : Math.max(apre - 0.001, f.porta - F.porta.aperta), n = Math.floor(t * F.porta.fps);
    f.respiro = 1 + Math.sin(f.tempo * F.respiro.ritmo * Math.PI * 2) * F.respiro.ampio * 0.5;
    fotogramma(f, f.riga, n < F.colonne ? n : 0);
    f.respiro = 1;
    return;
  }
  if (f.fisso) {
    f.riga = F.gesti.giu; f.specchio = false;
    f.corpo.position.y = 0;
    if (f.extra && f.extra.gesti.fermoSu != null && Math.cos(f.radice.rotation.y) < 0) {
      f.fermo += dt * F.fpsFermo;
      fotogramma(f, f.extra.gesti.fermoSu, Math.floor(f.fermo) % f.extra.colonne, true);
      return;
    }
    f.respiro = 1 + Math.sin(f.tempo * F.respiro.ritmo * Math.PI * 2) * F.respiro.ampio;
    fotogramma(f, F.gesti.giu, 0);
    f.respiro = 1;
    return;
  }
  const [r, specchio, quale = false] = verso(f, false);
  f.riga = r; f.specchio = specchio;
  const muove = v > 0.15;
  const ritmo = quale === 'fluido' ? f.fluido.fps : muove ? Math.min(F.ritmo[1], Math.max(F.ritmo[0], (F.fps * v) / F.passo)) : F.fps;
  if (muove || f.vola) f.fase += dt * ritmo;
  fotogramma(f, r, muove || f.vola ? Math.floor(f.fase) % colonneDi(f, quale) : 0, quale);
  /* Da fermo chi ha il secondo foglio respira: di fronte o di schiena, al ritmo fpsFermo; di lato resta sul passo.
     Di sbieco verso l'alto c'è il fermo di schiena del foglio in diagonale; di sbieco verso il basso resta sul passo. */
  const diag = quale === 'diag';
  const fermoRiga = diag ? (r === f.diag.gesti.su ? f.diag.gesti.fermoSu : null)
    : f.extra && (r === F.gesti.su ? f.extra.gesti.fermoSu : r === F.gesti.giu ? f.extra.gesti.fermoGiu : null);
  if (!muove && !f.vola && fermoRiga != null) {
    f.fermo += dt * F.fpsFermo;
    const fermoFoglio = diag ? 'diag' : true;
    fotogramma(f, fermoRiga, Math.floor(f.fermo) % colonneDi(f, fermoFoglio), fermoFoglio);
  }
  if (f.vola) { f.corpo.position.y = Math.sin(f.tempo * F.fps * 0.6) * F.dondolo; return; }
  f.slancio += ((muove ? 1 : 0) - f.slancio) * Math.min(1, dt * 8);
  const S = F.passi, onda = Math.sin((f.fase * Math.PI) / 3);
  if (f.mezzo) {
    f.corpo.position.y = (0.5 + 0.5 * Math.sin(f.tempo * S.mezzo.volte * Math.PI * 2)) * S.mezzo.su * f.statura * f.slancio;
    f.materiale.rotation = onda * S.mezzo.piega * (Math.PI / 180) * f.slancio;
  } else {
    // Un passo ogni tre fotogrammi: su e giù a ogni passo, l'ondeggiare a ogni coppia di passi.
    f.corpo.position.y = Math.abs(onda) * S.su * f.statura * f.slancio;
    f.materiale.rotation = onda * S.piega * (Math.PI / 180) * f.slancio;
  }
  if (!muove) return;
  // La polvere: dai mezzi a tempo fisso, dai piedi a ogni passo.
  if (f.mezzo) {
    f.prossimo -= dt;
    if (f.prossimo <= 0) { f.prossimo = F.polvere.ogni; sbuffo(f); }
  } else {
    const passo = Math.floor(f.fase / 3);
    if (passo !== f.passoFatto) { f.passoFatto = passo; sbuffo(f); }
  }
}

// Il colpo: la riga si sceglie adesso, da dove guarda la figura, e resta quella fino alla fine.
export function colpoFigurina(f) {
  if (f.festa != null || f.ko != null) return;
  const [r, specchio, extra = false] = verso(f, true);
  f.riga = r; f.specchio = specchio; f.colpo = 0; f.toccato = false; f.colpoExtra = extra;
}

// Chi ha il secondo foglio, quando esce dal campo, cade colpito (riga del KO). true se lo fa.
export function koFigurina(f) {
  if (!cadeFigurina(f)) return false;
  f.ko = 0; f.colpo = null; f.festa = null; f.specchio = false;
  return true;
}
// true se la figurina sa cadere (ha il secondo foglio, già arrivato, con la riga del KO).
export const cadeFigurina = (f) => !!f.extra && f.extra.gesti.ko != null;

/* Chi è caduto colpito non si rimpicciolisce come gli altri che escono: svanisce. k va da 1 (si vede) a 0. */
export function svanisciFigurina(f, k) {
  f.materiale.opacity = Math.max(0, Math.min(1, k));
}

// Quanto manca, dall'inizio del colpo, al fotogramma in cui parte il pallone.
export const anticipoFigurina = () => F.colpo / F.fpsColpo;

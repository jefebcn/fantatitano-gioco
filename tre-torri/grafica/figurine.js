/* Le figurine animate in partita: al posto del modello 3D, un'immagine piatta sempre rivolta alla telecamera che
   prende i fotogrammi dalla tavola della carta (FIGURINE in sim/config.js). Sta nel campo 3D come le altre cose:
   la profondità la sistema la scena, chi vola si disegna sopra chi sta a terra.
   Da che parte guarda la figura lo decide già la vista, girando la radice: qui si legge quel giro e si sceglie la
   riga (di schiena, di fronte, di lato) e se specchiarla. Tutto dipende solo dal tempo che passa, mai da numeri a
   caso: la stessa partita si vede sempre uguale. */
import * as T from 'three';
import { FIGURINE, VISTA, CARTE } from '../sim/config.js';

const F = FIGURINE;
const fogli = new Map();
const caricatore = new T.TextureLoader().setCrossOrigin('anonymous');

// Le cartelle delle tavole: sul computer di prova mai il bucket.
function cartelle() {
  const casa = typeof location === 'undefined' ? '' : location.hostname;
  return ['localhost', '127.0.0.1', '[::1]', '0.0.0.0'].includes(casa) ? F.cartelleProva : F.cartelle;
}

// Carica la tavola di una carta, provando le cartelle una dopo l'altra. Se non c'è resta il modello 3D.
async function caricaFoglio(id, base) {
  if (fogli.has(id)) return fogli.get(id);
  const prova = (async () => {
    for (const c of cartelle()) {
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
  fogli.set(id, t);
  return t;
}

// Carica insieme, prima della partita, le tavole delle carte dei due mazzi che ne hanno una.
export async function precaricaFigurine(carte, base = '') {
  if (!F.attive) return;
  await Promise.all([...new Set(carte)].filter((c) => F.alto[c]).map((c) => caricaFoglio(c, base)));
}

// true se la carta ha la sua tavola già pronta.
export const haFigurina = (idCard) => F.attive && fogli.get(idCard) instanceof T.Texture;

/* La figura: una radice da mettere in campo, con dentro l'immagine. A terra il punto d'appoggio sono i piedi, in volo
   il centro del corpo. Ogni figura ha la sua copia della tavola (stessa immagine, fotogramma suo) e il suo materiale,
   così può accendersi da sola quando prende un colpo. */
export function creaFigurina(idCard, inVolo) {
  const c = CARTE[idCard];
  const mappa = fogli.get(idCard).clone();
  mappa.repeat.set(1 / F.colonne, 1 / F.righe);
  const materiale = new T.SpriteMaterial({ map: mappa, transparent: true, alphaTest: 0.1, depthWrite: true });
  materiale.color.setScalar(F.luce);
  const immagine = new T.Sprite(materiale);
  // L'immagine è larga quanto la cella: la cella sta al corpo come `lato` sta ad `alto`.
  const statura = VISTA.statura * (c.classe === 'mascotte' ? VISTA.mascotte : 1);
  const lato = (statura * F.statura * F.lato) / F.alto[idCard];
  immagine.scale.set(lato, lato, 1);
  immagine.center.set(0.5, inVolo ? 1 - F.centro / F.lato : 1 - F.piedi / F.lato);
  if (inVolo) immagine.position.y = F.alzaVolo * statura;
  // Chi vola si disegna dopo chi sta a terra, così gli passa sopra.
  immagine.renderOrder = inVolo ? 2 : 1;
  const radice = new T.Group(), corpo = new T.Group();
  radice.add(corpo); corpo.add(immagine);
  return { radice, corpo, immagine, materiale, mappa, lato, tipo: 'figurina', vola: inVolo, mixer: null, fase: 0, colpo: null, riga: F.gesti.su, specchio: false, lampo: 0 };
}

/* Da dove guarda la radice alla riga della tavola. Il giro y della radice punta la figura verso (sin, cos) sul campo;
   la telecamera sta dalla parte delle z grandi, quindi z che cala vuol dire andare verso l'alto dello schermo. */
function verso(f, colpo) {
  const r = f.radice.rotation.y, x = Math.sin(r), z = Math.cos(r);
  const G = F.gesti;
  if (Math.abs(x) > Math.abs(z)) return [colpo ? G.colpoLato : G.lato, x < 0];
  if (z < 0) return [colpo ? G.colpoLato : G.su, colpo ? x < 0 : false];
  return [colpo ? G.colpoGiu : G.giu, false];
}

// Mette in vista il fotogramma n della riga r. La tavola ha la riga 0 in alto, la texture conta dal basso.
function fotogramma(f, r, n) {
  f.mappa.offset.set(n / F.colonne, 1 - (r + 1) / F.righe);
  f.immagine.scale.x = f.specchio ? -f.lato : f.lato;
}

/* Avanza la figurina di dt secondi; v è la velocità in caselle al secondo. Durante il colpo si gioca la riga del colpo
   una volta sola; altrimenti la camminata, più svelta se si corre. Ferma resta sul primo fotogramma, tranne chi vola
   che continua a muoversi. */
export function animaFigurina(f, v, dt) {
  if (f.lampo > 0) {
    f.lampo = Math.max(0, f.lampo - dt);
    const L = VISTA.lampo, k = f.lampo / L.dura;
    f.materiale.color.setScalar(F.luce * (1 + k * L.dipinto));
    f.corpo.scale.setScalar(1 + k * L.gonfia);
  }
  if (f.festa != null) {
    f.festa += dt;
    f.fase += dt * F.fps;
    f.specchio = false;
    fotogramma(f, F.gesti.giu, Math.floor(f.fase) % F.colonne);
    f.corpo.position.y = Math.abs(Math.sin(f.festa * 6)) * F.salto * VISTA.statura;
    return;
  }
  if (f.colpo != null) {
    f.colpo += dt;
    const n = Math.floor(f.colpo * F.fps);
    if (n < F.colonne) { fotogramma(f, f.riga, n); return; }
    f.colpo = null;
  }
  const [r, specchio] = verso(f, false);
  f.riga = r; f.specchio = specchio;
  const muove = v > 0.15;
  if (muove || f.vola) f.fase += dt * F.fps * (muove ? Math.min(1.6, Math.max(0.6, v / F.passo)) : 1);
  fotogramma(f, r, muove || f.vola ? Math.floor(f.fase) % F.colonne : 0);
  f.corpo.position.y = f.vola ? Math.sin(f.fase * 0.6) * F.dondolo : 0;
}

// Il colpo: la riga si sceglie adesso, da dove guarda la figura, e resta quella fino alla fine.
export function colpoFigurina(f) {
  if (f.festa != null) return;
  const [r, specchio] = verso(f, true);
  f.riga = r; f.specchio = specchio; f.colpo = 0;
}

// Quanto manca, dall'inizio del colpo, al fotogramma in cui parte il pallone.
export const anticipoFigurina = () => F.colpo / F.fps;

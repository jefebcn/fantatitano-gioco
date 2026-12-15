/* I personaggi 3D di Tre Torri. Ogni carta giocatore ha il suo modello (<id>.glb), tutti con lo stesso scheletro da
   24 ossa: le animazioni condivise (fermo, camminata, corsa, tiro, scivolata, tuffo, caduta, esultanza) si caricano
   una volta e valgono per tutti. Gli oggetti dei tratti (deltaplano, cappelli, arco) si attaccano a un osso.
   Se il modello non c'è si usa una capsula col nome. Le carte che hanno la figurina disegnata la usano al posto del
   modello (figurine.js): le funzioni qui sotto passano a lei. */
import * as T from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import * as SkeletonUtils from 'three/examples/jsm/utils/SkeletonUtils.js';
import { CARTE, VISTA, PERSONAGGI, OGGETTI } from '../sim/config.js';
import { precaricaFigurine, haFigurina, creaFigurina, animaFigurina, colpoFigurina, anticipoFigurina, spintaFigurina, lasciaFigurina } from './figurine.js';

// i personaggi nel bucket sono compressi con Meshopt (scripts/personaggi-leggeri.mjs)
const caricatore = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
const modelli = new Map();
const pronti = new Map();
const clip = {};
const oggetti = new Map();
// I cicli che si ripetono; gli altri gesti si fermano all'ultimo fotogramma.
const CICLI = new Set(['fermo', 'camminata', 'corsa']);
// Dei colpi letti dal file: il momento del contatto, in secondi dall'inizio.
const contatti = {};

// Le animazioni condivise. Il movimento lo fa il gioco: della traslazione delle anche resta solo l'altezza.
export async function caricaAnimazioni(base = '') {
  await Promise.all([...PERSONAGGI.clip.map(async (nome) => {
    try {
      const g = await caricatore.loadAsync(base + PERSONAGGI.animazioni + nome + '.glb');
      const c = g.animations[0];
      for (const t of c.tracks) {
        if (t.name !== 'Hips.position') continue;
        const v = t.values;
        for (let i = 0; i < v.length; i += 3) { v[i] = v[0]; v[i + 2] = v[2]; }
      }
      clip[nome] = c;
    } catch (e) { console.warn('animazione non caricata', nome, e); }
  }), caricaColpi(base)]);
}

/* I colpi: un file solo con le rotazioni di ogni osso a ogni fotogramma (numeri interi, diecimillesimi) e l'altezza
   delle anche. Di ogni colpo si tiene anche dopo quanti secondi arriva il contatto. Se il file manca restano i
   gesti di prima. */
async function caricaColpi(base) {
  try {
    const r = await fetch(base + PERSONAGGI.animazioni + PERSONAGGI.colpi);
    if (!r.ok) throw new Error('risposta ' + r.status);
    const d = await r.json(), B = d.ossa.length;
    for (const [nome, c] of Object.entries(d.clip)) {
      // Le esultanze sono salvate con meno fotogrammi al secondo: ogni clip può avere il suo ritmo.
      const fps = c.fps || d.fps, tempi = new Float32Array(c.n), pos = new Float32Array(c.n * 3);
      for (let i = 0; i < c.n; i++) {
        tempi[i] = i / fps;
        pos[i * 3] = c.p[0] / 100; pos[i * 3 + 1] = c.p[i * 3 + 1] / 100; pos[i * 3 + 2] = c.p[2] / 100;
      }
      const tracce = [new T.VectorKeyframeTrack('Hips.position', tempi, pos)];
      d.ossa.forEach((osso, n) => {
        const v = new Float32Array(c.n * 4);
        for (let i = 0; i < c.n; i++) for (let j = 0; j < 4; j++) v[i * 4 + j] = c.q[(i * B + n) * 4 + j] / 10000;
        tracce.push(new T.QuaternionKeyframeTrack(osso + '.quaternion', tempi, v));
      });
      clip[nome] = new T.AnimationClip(nome, (c.n - 1) / fps, tracce);
      // Solo i colpi hanno un momento di contatto: le esultanze no.
      if (c.tocco != null) contatti[nome] = c.tocco;
    }
  } catch (e) { console.warn('colpi non caricati', e); }
}

/* Dopo quanti secondi dall'inizio del gesto arriva il contatto: zero per i gesti che partono sul colpo. Il colpo di
   chi vola («volo») ha il contatto scritto nella sua posa. */
export function anticipo(nome, f) {
  if (f && f.tipo === 'figurina') return anticipoFigurina();
  if (nome === 'tiro') return VISTA.tiroRincorsa / VISTA.tiroRitmo;
  if (nome === 'volo') return f && f.posaVolo && f.posaVolo.attacco ? f.posaVolo.attacco.tocco : 0;
  return contatti[nome] != null ? contatti[nome] / VISTA.colpi.ritmo : 0;
}

/* Gli oggetti dei tratti, messi una volta per tutte con il centro nell'origine e il lato lungo lungo 1, così poi
   basta una scala. Se un file manca il giocatore va in campo senza. */
export async function caricaOggetti(base = '') {
  await Promise.all(Object.keys(OGGETTI).map(async (nome) => {
    try {
      const g = await caricatore.loadAsync(base + PERSONAGGI.oggetti + nome + '.glb');
      const box = new T.Box3().setFromObject(g.scene), c = box.getCenter(new T.Vector3()), d = box.getSize(new T.Vector3());
      const lungo = Math.max(d.x, d.y, d.z);
      g.scene.position.sub(c);
      const pronto = new T.Group(); pronto.add(g.scene); pronto.scale.setScalar(1 / lungo);
      const fuori = new T.Group(); fuori.add(pronto);
      fuori.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.frustumCulled = false; } });
      oggetti.set(nome, fuori);
    } catch (e) { console.warn('oggetto non caricato', nome, e); }
  }));
}

/* Attacca l'oggetto del tratto all'osso giusto. Si mette dove deve stare nella posa ad A, rispetto alla figura,
   e si ricava dove sta rispetto all'osso: da lì in poi segue l'osso in ogni animazione. */
const mDes = new T.Matrix4(), mOsso = new T.Matrix4(), qUno = new T.Quaternion(), vScala = new T.Vector3(), vPosto = new T.Vector3(), vOsso = new T.Vector3();
function attacca(corpo, obj, nome, inVolo = false) {
  const o = OGGETTI[nome], modello = oggetti.get(nome);
  if (!o || !modello) return;
  // In volo l'ala non segue la schiena: resta in piano sopra il corpo disteso, attaccata alla figura.
  if (inVolo) {
    const S = VISTA.statura, P = VISTA.posaVolo, ala = modello.clone();
    ala.scale.setScalar(o.misura * P.alaMisura * S);
    ala.position.set(0, S * (0.5 + P.ala), S * P.alaAvanti);
    ala.rotation.x = P.alaPiega * Math.PI / 180;
    // Chi vola non fa ombra vera: a terra ha la sua macchia scura, dritta sotto di lui.
    ala.traverse((n) => { if (n.isMesh) n.castShadow = false; });
    corpo.add(ala);
    return;
  }
  let osso = null;
  obj.traverse((n) => { if (!osso && n.isBone && n.name === o.osso) osso = n; });
  if (!osso) return;
  corpo.updateMatrixWorld(true);
  const S = VISTA.statura;
  osso.getWorldPosition(vOsso);
  vPosto.set(vOsso.x + o.lato * S, o.quota * S, vOsso.z + o.avanti * S);
  mDes.compose(vPosto, qUno, vScala.setScalar(o.misura * S));
  mOsso.copy(osso.matrixWorld).invert().multiply(mDes);
  const copia = modello.clone();
  mOsso.decompose(copia.position, copia.quaternion, copia.scale);
  osso.add(copia);
}

// La posa di volo di una carta: la sceglie la sua classe.
export function posaDi(idCard) {
  const P = VISTA.posaVolo;
  return P[P.diClasse[CARTE[idCard].classe] || 'disteso'];
}

/* La posa di volo si fa girando le ossa, non con una clip: ogni pezzo di braccio o di gamba punta nella direzione
   scritta nella sua posa (VISTA.posaVolo), qualunque sia lo scheletro. Le direzioni sono
   nel sistema del modello in piedi: x verso fuori, y verso la testa, z verso dove guarda. */
const ARTI = [['Arm', 'ForeArm', 'braccio'], ['ForeArm', 'Hand', 'avambraccio'], ['UpLeg', 'Leg', 'coscia'], ['Leg', 'Foot', 'gamba'], ['Foot', 'ToeBase', 'piede']];
const vDa = new T.Vector3(), vA = new T.Vector3(), vDir = new T.Vector3();
const qGiro = new T.Quaternion(), qMondo = new T.Quaternion(), qPadre = new T.Quaternion(), qModello = new T.Quaternion();
// Mette qGiro, una rotazione nel mondo, sopra la posa che l'osso ha adesso. Il peso va da 0, niente, a 1, tutta.
function gira(osso, peso) {
  osso.getWorldQuaternion(qMondo);
  qGiro.multiply(qMondo);
  osso.parent.getWorldQuaternion(qPadre).invert().multiply(qGiro);
  osso.quaternion.slerp(qPadre, peso);
}
// e dice quanto si è dentro il colpo di chi vola, da 0 a 1 al contatto: le direzioni vanno verso quelle dell'attacco.
const vAtt = new T.Vector3();
function distendi(f, peso, e = 0) {
  const P = f.posaVolo, O = f.ossa, X = P.attacco || {};
  f.modello.getWorldQuaternion(qModello);
  // Le ali stanno attaccate alle spalle: si aprono e si chiudono girandole attorno alla direzione in cui guarda.
  // In festa e mentre colpisce battono più forte.
  if (P.batte && O.LeftShoulder && O.RightShoulder) {
    const forza = 1 + e * ((X.batte || 1) - 1) + (f.festa != null ? 1 : 0);
    const giro = Math.sin(f.fase * P.batte.ritmo / VISTA.posaVolo.ritmo) * P.batte.gradi * forza * Math.PI / 180;
    for (const [osso, s] of [[O.LeftShoulder, f.sinistra], [O.RightShoulder, -f.sinistra]]) {
      qGiro.setFromAxisAngle(vDir.set(0, 0, 1).applyQuaternion(qModello), giro * s);
      gira(osso, peso);
    }
  }
  for (const [lato, s] of [['Left', f.sinistra], ['Right', -f.sinistra]]) {
    for (const [da, a, quale] of ARTI) {
      const osso = O[lato + da], figlio = O[lato + a], d = P[quale], x = X[quale];
      if (!osso || !figlio) continue;
      osso.getWorldPosition(vDa); figlio.getWorldPosition(vA);
      vDir.set(d[0] * s, d[1], d[2]).normalize();
      if (x && e > 0) vDir.lerp(vAtt.set(x[0] * s, x[1], x[2]).normalize(), e).normalize();
      qGiro.setFromUnitVectors(vA.sub(vDa).normalize(), vDir.applyQuaternion(qModello));
      gira(osso, peso);
    }
  }
  // La testa si alza per guardare avanti invece che a terra.
  if (O.Head) {
    qGiro.setFromAxisAngle(vDir.set(1, 0, 0).applyQuaternion(qModello), -P.testa * Math.PI / 180);
    gira(O.Head, peso);
  }
}

// Le cartelle dei personaggi: sul computer di prova mai il bucket (PERSONAGGI.locali).
function cartelle() {
  const casa = typeof location === 'undefined' ? '' : location.hostname;
  return PERSONAGGI.locali.includes(casa) ? PERSONAGGI.cartelleProva : PERSONAGGI.cartelle;
}

// Carica il modello di un giocatore, provando le cartelle una dopo l'altra; null se non c'è.
export async function caricaModello(id, base = '') {
  if (!id) return null;
  if (modelli.has(id)) return modelli.get(id);
  const prova = (async () => {
    for (const c of cartelle()) {
      try {
        // nel bucket il nome porta la versione del file (PERSONAGGI.versione), nelle cartelle del sito no
        const g = await caricatore.loadAsync(c.startsWith('http') ? c + id + PERSONAGGI.versione + '.glb' : base + c + id + '.glb');
        const box = new T.Box3().setFromObject(g.scene);
        return { scena: g.scene, altezza: box.max.y - box.min.y };
      } catch { /* si prova la cartella dopo */ }
    }
    return null;
  })();
  modelli.set(id, prova);
  pronti.set(id, await prova);
  return pronti.get(id);
}

// Carica prima della partita i modelli delle carte dei due mazzi, così le figure nascono subito.
export async function precarica(carte, base = '') {
  await Promise.all([...carte.map((c) => caricaModello(CARTE[c] && CARTE[c].modello, base)), precaricaFigurine(carte, base)]);
}

// Il cartellino col nome sopra la capsula: una scritta su una tela, sempre rivolta verso la telecamera.
function cartellino(testo, colore) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 64;
  const g = c.getContext('2d');
  g.fillStyle = 'rgba(10,10,12,.75)'; g.beginPath(); g.roundRect(4, 8, 248, 48, 14); g.fill();
  g.strokeStyle = colore; g.lineWidth = 4; g.stroke();
  g.fillStyle = '#fff'; g.font = '800 30px Montserrat, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(testo.toUpperCase(), 128, 33);
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace;
  const s = new T.Sprite(new T.SpriteMaterial({ map: t, depthWrite: false }));
  s.scale.set(1.6, 0.4, 1);
  return s;
}

// La capsula segnaposto: corpo nel colore della squadra, testa chiara, nome sopra.
function capsula(nome, colore, statura) {
  const g = new T.Group();
  const mat = new T.MeshStandardMaterial({ color: colore, roughness: 0.55 });
  const corpo = new T.Mesh(new T.CapsuleGeometry(0.32, statura * 0.42, 4, 12), mat);
  corpo.position.y = statura * 0.38; corpo.castShadow = true; g.add(corpo);
  const testa = new T.Mesh(new T.SphereGeometry(0.24, 16, 12), new T.MeshStandardMaterial({ color: '#F1D3B3', roughness: 0.7 }));
  testa.position.y = statura * 0.82; testa.castShadow = true; g.add(testa);
  const nomeS = cartellino(nome, colore); nomeS.position.y = statura * 1.12; g.add(nomeS);
  return g;
}

// Tito, la mascotte che vola: per ora un draghetto fatto di forme semplici.
function draghetto(colore) {
  const g = new T.Group();
  const verde = new T.MeshStandardMaterial({ color: '#3FBF6A', roughness: 0.5 });
  const corpo = new T.Mesh(new T.SphereGeometry(0.55, 16, 12), verde); corpo.scale.set(1, 0.85, 1.3); corpo.castShadow = true; g.add(corpo);
  const testa = new T.Mesh(new T.SphereGeometry(0.38, 16, 12), verde); testa.position.set(0, 0.35, 0.7); testa.castShadow = true; g.add(testa);
  const ala = new T.Mesh(new T.ConeGeometry(0.5, 1.2, 3), new T.MeshStandardMaterial({ color: colore, roughness: 0.5, side: T.DoubleSide }));
  for (const s of [-1, 1]) { const a = ala.clone(); a.rotation.z = s * Math.PI / 2; a.position.set(s * 0.8, 0.2, 0); a.scale.set(1, 1, 0.2); g.add(a); }
  const nomeS = cartellino('Tito', colore); nomeS.position.y = 1.2; g.add(nomeS);
  return g;
}

/* Una figura per una carta: { radice, mixer, azioni, tipo } da muovere con anima(). colore = quello della squadra.
   inVolo: la figura sta in aria in partita e prende la posa di volo (nella vetrina della home resta in piedi). */
// conOggetto: false nella vetrina della home, dove il deltaplano o il cappello coprirebbero gli altri.
export function creaFigura(idCard, colore, inVolo = false, conOggetto = true) {
  const c = CARTE[idCard];
  // In partita chi ha la figurina disegnata usa quella, la vetrina della home, che non mette gli oggetti, resta col 3D.
  if (conOggetto && haFigurina(idCard)) return creaFigurina(idCard, c.classe === 'mascotte' || c.tratto === 'vola');
  const radice = new T.Group(), corpo = new T.Group();
  radice.add(corpo);
  const m = c.modello ? pronti.get(c.modello) : null;
  if (!m && c.classe === 'mascotte') { corpo.add(draghetto(colore)); return { radice, corpo, mixer: null, tipo: 'tito' }; }
  if (!m) { corpo.add(capsula(c.nome, colore, VISTA.statura)); return { radice, corpo, mixer: null, tipo: 'capsula' }; }
  const obj = SkeletonUtils.clone(m.scena);
  obj.scale.multiplyScalar((VISTA.statura * (c.classe === 'mascotte' ? VISTA.mascotte : 1)) / m.altezza);
  // Ogni figura ha i suoi materiali: così può accendersi da sola quando prende un colpo.
  const materiali = [];
  obj.traverse((o) => {
    if (!o.isMesh) return;
    o.castShadow = !inVolo; o.frustumCulled = false;
    o.material = o.material.clone();
    // Alcuni modelli sono dipinti solo con la luce propria: lì il lampo alza quella, negli altri ne accende una bianca.
    if (o.material.emissive) materiali.push({ m: o.material, dipinto: !!o.material.emissiveMap, forza: o.material.emissiveIntensity, colore: o.material.emissive.clone() });
  });
  // In volo il corpo si distende girando attorno al suo centro: tra la figura e il modello c'è un gruppo che si inclina.
  let posa = null, ossa = null, sinistra = 1;
  if (inVolo) {
    const meta = (VISTA.statura * (c.classe === 'mascotte' ? VISTA.mascotte : 1)) / 2;
    posa = new T.Group(); posa.position.y = meta; obj.position.y -= meta;
    posa.add(obj); corpo.add(posa);
    // Le ossa da girare per la posa, e da che parte sta la sinistra del modello.
    ossa = {};
    obj.traverse((n) => { if (n.isBone) ossa[n.name] = n; });
    if (ossa.LeftArm && ossa.RightArm) {
      radice.updateMatrixWorld(true);
      sinistra = Math.sign(ossa.LeftArm.getWorldPosition(vDa).x - ossa.RightArm.getWorldPosition(vA).x) || 1;
    }
  } else corpo.add(obj);
  if (c.oggetto && conOggetto) attacca(corpo, obj, c.oggetto, inVolo);
  const mixer = new T.AnimationMixer(obj), azioni = {};
  for (const [nome, cl] of Object.entries(clip)) {
    const a = mixer.clipAction(cl);
    if (!CICLI.has(nome)) { a.setLoop(T.LoopOnce, 1); a.clampWhenFinished = true; }
    azioni[nome] = a;
  }
  // I tre cicli girano sempre, ognuno col suo peso; i gesti partono quando servono.
  for (const nome of CICLI) if (azioni[nome]) { azioni[nome].play(); azioni[nome].setEffectiveWeight(nome === 'fermo' ? 1 : 0); }
  // Chi vola non cammina: in aria si passa da fermo a corsa.
  const vola = c.classe === 'mascotte' || c.tratto === 'vola';
  return { radice, corpo, mixer, azioni, tipo: 'modello', vola, posa, ossa, sinistra, modello: obj, disteso: 1, materiali, lampo: 0,
    posaVolo: inVolo ? posaDi(idCard) : null,
    pesi: { fermo: 1, camminata: 0, corsa: 0 }, gesto: 0, attivo: null };
}

/* Avanza le animazioni di dt secondi; v è la velocità in caselle al secondo. Fermo, camminata e corsa si mescolano
   secondo la velocità; un gesto, quando parte, copre tutto finché non finisce. */
/* Quanto si è dentro il colpo di chi vola: sale fino al contatto e poi torna giù, morbido ai due capi. Senza colpo
   in corso vale 0. */
function inAttacco(f, dt) {
  const X = f.posaVolo && f.posaVolo.attacco;
  if (f.attacco == null || !X) return 0;
  const t = (f.attacco += dt);
  if (t >= X.dura) { f.attacco = null; return 0; }
  const liscio = (x) => x * x * (3 - 2 * x);
  return t < X.tocco ? liscio(t / X.tocco) : 1 - liscio((t - X.tocco) / (X.dura - X.tocco));
}

export function anima(f, v, dt) {
  if (f.tipo === 'figurina') { animaFigurina(f, v, dt); return; }
  if (f.festa != null) f.festa += dt;
  if (!f.mixer) {
    // Capsule e Tito: un piccolo saltello quando si muovono, più alto e più svelto in festa.
    f.fase = (f.fase || 0) + dt * (v > 0.1 || f.festa != null ? 10 : 2);
    const salta = f.festa != null ? 0.4 : v > 0.1 ? 0.12 : 0;
    f.corpo.position.y = (f.tipo === 'tito' ? 0.15 * Math.sin(f.fase * 0.5) : 0) + Math.abs(Math.sin(f.fase)) * salta;
    return;
  }
  const A = f.azioni;
  // Il lampo di chi ha preso un colpo si spegne da solo.
  if (f.lampo > 0) {
    f.lampo = Math.max(0, f.lampo - dt);
    const L = VISTA.lampo, k = f.lampo / L.dura;
    for (const x of f.materiali) {
      if (x.dipinto) x.m.emissiveIntensity = x.forza * (1 + k * L.dipinto);
      else if (k > 0) { x.m.emissive.set(L.colore); x.m.emissiveIntensity = k * L.forza; }
      else { x.m.emissive.copy(x.colore); x.m.emissiveIntensity = x.forza; }
    }
    f.corpo.scale.setScalar(1 + k * L.gonfia);
  }
  if (f.gesto > 0) f.gesto -= dt;
  const inGesto = f.gesto > 0;
  if (!inGesto && f.attivo) { const a = A[f.attivo]; if (a && f.attivo !== 'caduta') { a.stop(); f.attivo = null; } }
  // Chi è in posa di volo non muove le gambe: sta disteso e dondola; quando colpisce la posa stessa fa il colpo.
  const voglio = f.posa ? 'fermo' : v < 0.15 ? 'fermo' : v < VISTA.cammina && !f.vola ? 'camminata' : 'corsa';
  const k = Math.min(1, dt * 10);
  const e = f.posa ? inAttacco(f, dt) : 0;
  if (f.posa) {
    const P = VISTA.posaVolo, Q = f.posaVolo, X = Q.attacco || {}, gradi = Math.PI / 180;
    f.fase = (f.fase || 0) + dt * P.ritmo * Math.PI * 2;
    // L'inclinazione segue il colpo direttamente: un inseguimento morbido arriverebbe a metà quando il colpo è già finito.
    f.posa.rotation.x = (Q.inclina + e * ((X.inclina ?? Q.inclina) - Q.inclina)) * gradi;
    f.corpo.position.y = Math.sin(f.fase) * P.dondolo - e * (X.scende || 0);
    f.corpo.rotation.z = Math.sin(f.fase * 0.5) * P.rollio * gradi;
    // In festa chi vola gira su sé stesso.
    f.corpo.rotation.y = f.festa != null ? (f.festa / VISTA.festa.giro) * Math.PI * 2 : 0;
  }
  for (const nome of CICLI) {
    f.pesi[nome] += ((nome === voglio ? 1 : 0) - f.pesi[nome]) * k;
    if (A[nome]) A[nome].setEffectiveWeight(inGesto || f.attivo === 'caduta' ? 0 : f.pesi[nome]);
  }
  if (A.camminata) A.camminata.timeScale = Math.max(0.6, v / VISTA.camminataNormale);
  if (A.corsa) A.corsa.timeScale = Math.max(0.6, v / VISTA.corsaNormale);
  f.mixer.update(dt);
  // Dopo la clip, le ossa della posa di volo. Durante un gesto con la clip, cioè la caduta, si lascia vedere quello.
  if (f.posa) {
    f.disteso += ((inGesto && f.attivo ? 0 : 1) - f.disteso) * Math.min(1, dt * 8);
    if (f.disteso > 0.01) distendi(f, f.disteso, e);
  }
}

/* Fa partire un gesto: «tiro» (con il piede che tocca il pallone adesso), «scivolata», «tuffo», «caduta» o
   «esultanza». La caduta resta sull'ultimo fotogramma: dopo la figura sparisce. */
export function gesto(f, nome) {
  if (f.tipo === 'figurina') { if (nome === 'tiro') colpoFigurina(f); return; }
  if (f.attivo === 'caduta') return;
  // Chi vola colpisce muovendo la posa: nessuna clip, solo il tempo del colpo.
  if (nome === 'volo') {
    if (f.posa && f.posaVolo.attacco) { f.attacco = 0; f.gesto = f.posaVolo.attacco.dura; }
    return;
  }
  if (!f.mixer || !f.azioni[nome]) return;
  if (f.attivo && f.attivo !== nome && f.azioni[f.attivo]) f.azioni[f.attivo].stop();
  const a = f.azioni[nome];
  for (const n of CICLI) if (f.azioni[n]) f.azioni[n].setEffectiveWeight(0);
  a.reset(); a.paused = false; a.setEffectiveWeight(1); a.play();
  if (nome === 'tiro') { a.timeScale = VISTA.tiroRitmo; a.time = Math.max(0, VISTA.tiroContatto - VISTA.tiroRincorsa); f.gesto = (a.getClip().duration - a.time) / a.timeScale * 0.55; }
  else if (contatti[nome] != null) { a.timeScale = VISTA.colpi.ritmo; f.gesto = Math.min(a.getClip().duration, contatti[nome] + VISTA.colpi.coda) / a.timeScale; }
  else { a.timeScale = 1; f.gesto = a.getClip().duration; }
  f.attivo = nome;
}

// Chi prende un colpo si accende per un attimo.
export function colpito(f) {
  if (f.tipo === 'figurina') f.lampo = VISTA.lampo.dura;
  if (f.materiali) f.lampo = VISTA.lampo.dura;
}

// true se il personaggio ha quel gesto, per scegliere un'alternativa quando manca.
export const haGesto = (f, nome) => (f.tipo === 'figurina' ? nome === 'tiro' : nome === 'volo' ? !!(f.posa && f.posaVolo.attacco) : !!(f.mixer && f.azioni[nome]));

/* La festa di chi vince: chi sta a terra fa la sua esultanza e la ripete, chi vola gira su sé stesso (in anima),
   capsule e Tito saltellano. */
export function festeggia(f, nome) {
  f.festa = 0;
  if (f.tipo === 'figurina') { spintaFigurina(f, 1); return; }
  if (f.posa || !f.mixer || !f.azioni[nome] || f.attivo === 'caduta') return;
  gesto(f, nome);
  const a = f.azioni[nome];
  a.setLoop(T.LoopRepeat, Infinity); a.clampWhenFinished = false;
  f.gesto = Infinity;
}

// La figura tocca terra (dopo la caduta d'entrata): la figurina si schiaccia un attimo, i modelli 3D non cambiano.
export function atterra(f) {
  if (f.tipo === 'figurina') spintaFigurina(f, 1);
}

// La figura esce di scena: si porta via quello che aveva lasciato attorno (gli sbuffi della figurina).
export function lascia(f) {
  if (f.tipo === 'figurina') lasciaFigurina(f);
}

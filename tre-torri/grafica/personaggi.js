/* I personaggi 3D di Tre Torri. Ogni carta giocatore ha il suo modello (<id>.glb), tutti con lo stesso scheletro da
   24 ossa: le animazioni condivise (fermo, camminata, corsa, tiro, scivolata, tuffo, caduta, esultanza) si caricano
   una volta e valgono per tutti. Gli oggetti dei tratti (deltaplano, cappelli, arco) si attaccano a un osso.
   Se il modello non c'è si usa una capsula col nome. */
import * as T from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'three/examples/jsm/utils/SkeletonUtils.js';
import { CARTE, VISTA, PERSONAGGI, OGGETTI } from '../sim/config.js';

const caricatore = new GLTFLoader();
const modelli = new Map();
const pronti = new Map();
const clip = {};
const oggetti = new Map();
// I cicli che si ripetono; gli altri gesti si fermano all'ultimo fotogramma.
const CICLI = new Set(['fermo', 'camminata', 'corsa']);

// Le animazioni condivise. Il movimento lo fa il gioco: della traslazione delle anche resta solo l'altezza.
export async function caricaAnimazioni(base = '') {
  await Promise.all(PERSONAGGI.clip.map(async (nome) => {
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
  }));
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
    ala.scale.setScalar(o.misura * S);
    ala.position.set(0, S * (0.5 + P.ala), S * P.alaAvanti);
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

// Carica il modello di un giocatore, provando le cartelle una dopo l'altra; null se non c'è.
export async function caricaModello(id, base = '') {
  if (!id) return null;
  if (modelli.has(id)) return modelli.get(id);
  const prova = (async () => {
    for (const c of PERSONAGGI.cartelle) {
      try {
        const g = await caricatore.loadAsync((c.startsWith('http') ? '' : base) + c + id + '.glb');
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
  await Promise.all(carte.map((c) => caricaModello(CARTE[c] && CARTE[c].modello, base)));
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
export function creaFigura(idCard, colore, inVolo = false) {
  const c = CARTE[idCard];
  const radice = new T.Group(), corpo = new T.Group();
  radice.add(corpo);
  const m = c.modello ? pronti.get(c.modello) : null;
  if (!m && c.classe === 'mascotte') { corpo.add(draghetto(colore)); return { radice, corpo, mixer: null, tipo: 'tito' }; }
  if (!m) { corpo.add(capsula(c.nome, colore, VISTA.statura)); return { radice, corpo, mixer: null, tipo: 'capsula' }; }
  const obj = SkeletonUtils.clone(m.scena);
  obj.scale.multiplyScalar((VISTA.statura * (c.classe === 'mascotte' ? VISTA.mascotte : 1)) / m.altezza);
  obj.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.frustumCulled = false; } });
  // In volo il corpo si distende girando attorno al suo centro: tra la figura e il modello c'è un gruppo che si inclina.
  let posa = null;
  if (inVolo) {
    const meta = (VISTA.statura * (c.classe === 'mascotte' ? VISTA.mascotte : 1)) / 2;
    posa = new T.Group(); posa.position.y = meta; obj.position.y -= meta;
    posa.add(obj); corpo.add(posa);
  } else corpo.add(obj);
  if (c.oggetto) attacca(corpo, obj, c.oggetto, inVolo);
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
  return { radice, corpo, mixer, azioni, tipo: 'modello', vola, posa, inclina: c.classe === 'mascotte' ? VISTA.posaVolo.mascotte : VISTA.posaVolo.inclina,
    pesi: { fermo: 1, camminata: 0, corsa: 0 }, gesto: 0, attivo: null };
}

/* Avanza le animazioni di dt secondi; v è la velocità in caselle al secondo. Fermo, camminata e corsa si mescolano
   secondo la velocità; un gesto, quando parte, copre tutto finché non finisce. */
export function anima(f, v, dt) {
  if (!f.mixer) {
    // Capsule e Tito: un piccolo saltello quando si muovono.
    f.fase = (f.fase || 0) + dt * (v > 0.1 ? 10 : 2);
    f.corpo.position.y = (f.tipo === 'tito' ? 0.15 * Math.sin(f.fase * 0.5) : 0) + (v > 0.1 ? Math.abs(Math.sin(f.fase)) * 0.12 : 0);
    return;
  }
  const A = f.azioni;
  if (f.gesto > 0) f.gesto -= dt;
  const inGesto = f.gesto > 0;
  if (!inGesto && f.attivo) { const a = A[f.attivo]; if (a && f.attivo !== 'caduta') { a.stop(); f.attivo = null; } }
  // Chi è in posa di volo non muove le gambe: sta disteso, dondola e si raddrizza un po' quando colpisce.
  const voglio = f.posa ? 'fermo' : v < 0.15 ? 'fermo' : v < VISTA.cammina && !f.vola ? 'camminata' : 'corsa';
  const k = Math.min(1, dt * 10);
  if (f.posa) {
    const P = VISTA.posaVolo, gradi = Math.PI / 180;
    f.fase = (f.fase || 0) + dt * P.ritmo * Math.PI * 2;
    f.posa.rotation.x += ((inGesto ? P.colpo : f.inclina) * gradi - f.posa.rotation.x) * Math.min(1, dt * 6);
    f.corpo.position.y = Math.sin(f.fase) * P.dondolo;
    f.corpo.rotation.z = Math.sin(f.fase * 0.5) * P.rollio * gradi;
  }
  for (const nome of CICLI) {
    f.pesi[nome] += ((nome === voglio ? 1 : 0) - f.pesi[nome]) * k;
    if (A[nome]) A[nome].setEffectiveWeight(inGesto || f.attivo === 'caduta' ? 0 : f.pesi[nome]);
  }
  if (A.camminata) A.camminata.timeScale = Math.max(0.6, v / VISTA.camminataNormale);
  if (A.corsa) A.corsa.timeScale = Math.max(0.6, v / VISTA.corsaNormale);
  f.mixer.update(dt);
}

/* Fa partire un gesto: «tiro» (con il piede che tocca il pallone adesso), «scivolata», «tuffo», «caduta» o
   «esultanza». La caduta resta sull'ultimo fotogramma: dopo la figura sparisce. */
export function gesto(f, nome) {
  if (!f.mixer || !f.azioni[nome] || f.attivo === 'caduta') return;
  if (f.attivo && f.attivo !== nome && f.azioni[f.attivo]) f.azioni[f.attivo].stop();
  const a = f.azioni[nome];
  for (const n of CICLI) if (f.azioni[n]) f.azioni[n].setEffectiveWeight(0);
  a.reset(); a.paused = false; a.setEffectiveWeight(1); a.play();
  if (nome === 'tiro') { a.timeScale = VISTA.tiroRitmo; a.time = Math.max(0, VISTA.tiroContatto - 0.35); f.gesto = (a.getClip().duration - a.time) / a.timeScale * 0.55; }
  else { a.timeScale = 1; f.gesto = a.getClip().duration; }
  f.attivo = nome;
}

// true se il personaggio ha quel gesto, per scegliere un'alternativa quando manca.
export const haGesto = (f, nome) => !!(f.mixer && f.azioni[nome]);

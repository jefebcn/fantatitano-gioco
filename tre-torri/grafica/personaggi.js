/* I personaggi 3D di Tre Torri. Ogni carta giocatore ha il suo modello (<id>.glb), tutti con lo stesso scheletro da
   24 ossa: le animazioni condivise (corsa, tiro, esultanza) si caricano una volta e valgono per tutti
   (docs/tre-torri, PIPELINE dei personaggi). Se il modello non c'è si usa una capsula col nome. */
import * as T from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'three/examples/jsm/utils/SkeletonUtils.js';
import { CARTE, VISTA, PERSONAGGI } from '../sim/config.js';

const caricatore = new GLTFLoader();
const modelli = new Map();
const pronti = new Map();
const clip = {};

// Le animazioni condivise. Il movimento lo fa il gioco: della traslazione delle anche resta solo l'altezza.
export async function caricaAnimazioni(base = '') {
  for (const nome of ['corsa', 'tiro', 'esultanza']) {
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
  }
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

/* Una figura per una carta: { radice, mixer, azioni, tipo } da muovere con anima(). colore = quello della squadra. */
export function creaFigura(idCard, colore) {
  const c = CARTE[idCard];
  const radice = new T.Group(), corpo = new T.Group();
  radice.add(corpo);
  if (c.classe === 'mascotte') { corpo.add(draghetto(colore)); return { radice, corpo, mixer: null, tipo: 'tito' }; }
  const m = c.modello ? pronti.get(c.modello) : null;
  if (!m) { corpo.add(capsula(c.nome, colore, VISTA.statura)); return { radice, corpo, mixer: null, tipo: 'capsula' }; }
  const obj = SkeletonUtils.clone(m.scena);
  obj.scale.multiplyScalar(VISTA.statura / m.altezza);
  obj.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.frustumCulled = false; } });
  corpo.add(obj);
  const mixer = new T.AnimationMixer(obj), azioni = {};
  for (const [nome, cl] of Object.entries(clip)) {
    const a = mixer.clipAction(cl);
    if (nome !== 'corsa') { a.setLoop(T.LoopOnce, 1); a.clampWhenFinished = true; }
    azioni[nome] = a;
  }
  // Ferma: la prima posa del tiro, che è in piedi.
  if (azioni.tiro) { azioni.tiro.play(); azioni.tiro.paused = true; azioni.tiro.time = 0; azioni.tiro.setEffectiveWeight(1); }
  if (azioni.corsa) { azioni.corsa.play(); azioni.corsa.setEffectiveWeight(0); }
  return { radice, corpo, mixer, azioni, tipo: 'modello', peso: 0, gesto: 0 };
}

/* Avanza le animazioni di dt secondi; v è la velocità in caselle al secondo. La corsa si mescola con la posa ferma;
   il tiro e l'esultanza, quando partono, coprono tutto finché non finiscono. */
export function anima(f, v, dt) {
  if (!f.mixer) {
    // Capsule e Tito: un piccolo saltello quando si muovono.
    f.fase = (f.fase || 0) + dt * (v > 0.1 ? 10 : 2);
    f.corpo.position.y = (f.tipo === 'tito' ? 0.15 * Math.sin(f.fase * 0.5) : 0) + (v > 0.1 ? Math.abs(Math.sin(f.fase)) * 0.12 : 0);
    return;
  }
  const A = f.azioni;
  const corre = v > 0.15 ? 1 : 0;
  f.peso += (corre - f.peso) * Math.min(1, dt * 10);
  if (f.gesto > 0) f.gesto -= dt;
  const inGesto = f.gesto > 0;
  if (A.corsa) { A.corsa.setEffectiveWeight(inGesto ? 0 : f.peso); A.corsa.timeScale = Math.max(0.5, v / VISTA.corsaNormale); }
  if (A.tiro && !inGesto && f.attivo !== 'fermo') { A.tiro.paused = true; A.tiro.time = 0; f.attivo = 'fermo'; }
  if (A.tiro) A.tiro.setEffectiveWeight(inGesto && f.attivo === 'tiro' ? 1 : inGesto ? 0 : 1 - f.peso);
  if (A.esultanza) A.esultanza.setEffectiveWeight(inGesto && f.attivo === 'esultanza' ? 1 : 0);
  f.mixer.update(dt);
}

// Fa partire un gesto: «tiro» (con il piede che tocca il pallone adesso) o «esultanza».
export function gesto(f, nome) {
  if (!f.mixer || !f.azioni[nome]) return;
  const a = f.azioni[nome];
  a.reset(); a.paused = false; a.play();
  if (nome === 'tiro') { a.timeScale = VISTA.tiroRitmo; a.time = Math.max(0, VISTA.tiroContatto - 0.35); f.gesto = (a.getClip().duration - a.time) / a.timeScale * 0.55; }
  else { a.timeScale = 1; f.gesto = a.getClip().duration; }
  f.attivo = nome;
}

/* Il plastico 3D al centro della home di Tre Torri: l'arena della partita in piccolo (prato, fossato coi ponti,
   cornice, piazza in festa, le sei torri), poggiata su uno zoccolo e vista un po' dall'alto, come nelle schermate
   del genere che Alex ha mandato il 13/12. Sul prato, nella mia metà, 1-3 giocatori del mazzo in uso, piccoli come
   in partita. Chi ha la figurina (come in partita) vive: respira, ogni tanto fa due passi attorno al suo posto e
   torna, ogni tanto fa il suo colpo; gli altri stanno fermi col modello 3D. Quando si tocca GIOCA esultano.
   È uno script a parte (public/nuova/vetrina.js) che la home carica dopo essersi disegnata, perché three.js pesa:
   la home si apre subito anche su un telefono lento, e fino a che il plastico non c'è si vede l'immagine dell'arena.
   Arena, torri, modelli e animazioni li fanno i moduli della partita (tre-torri/grafica/arena.js e personaggi.js):
   stessi file, stesso codice, niente copie (docs/ponte-partita.md). Se un modello di un giocatore non c'è (in
   produzione i giocatori veri non sono nel repo) quel giocatore non si vede. */
import * as T from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { caricaArena, montaArena, creaTorre, X, Z } from '../../../tre-torri/grafica/arena.js';
import { caricaAnimazioni, caricaModello, modelloDa, creaFigura, anima, gesto, festeggia, lascia } from '../../../tre-torri/grafica/personaggi.js';
import { precaricaFigurine } from '../../../tre-torri/grafica/figurine.js';
import { CARTE, CAMPO, TORRI, VISTA } from '../../../tre-torri/sim/config.js';
import { HOME_NUOVA } from '../../config.js';

const V = HOME_NUOVA.plastico;
// gli indirizzi dei file 3D partono dalla cartella del gioco (la pagina ha <base> su quella cartella)
const BASE = 'tre-torri/';
const L = CAMPO.largo / 1000, H = CAMPO.lungo / 1000;

let tela = null, motore = null, scena = null, camera = null, dentro = null, arena = null, pronto = false;
let figure = [], gruppo = null, chiesti = null, quali = '', prima = 0, visibile = true, tempo = 0, fermo = false, ultimo = 0;

/* L'animazione «fermo» si guarda intorno e gira il bacino fino a 80 gradi: i giocatori finirebbero di lato o di
   spalle. Si misura quanto il bacino è girato rispetto alla posa di partenza e si gira il corpo al contrario: resta
   rivolto a chi guarda, la testa si guarda ancora intorno. */
const qRadice = new T.Quaternion(), qBacino = new T.Quaternion(), avanti = new T.Vector3();
function giroBacino(f) {
  f.radice.updateMatrixWorld(true);
  f.radice.getWorldQuaternion(qRadice).invert();
  f.bacino.getWorldQuaternion(qBacino).premultiply(qRadice);
  avanti.set(0, 0, 1).applyQuaternion(qBacino);
  return Math.atan2(avanti.x, avanti.z);
}
function dritto(f) {
  if (!f.bacino) return;
  f.corpo.rotation.y = 0;
  f.corpo.rotation.y = f.dritto - giroBacino(f);
}

/* Lo zoccolo del plastico: la piazza lastricata di montaArena è grande quanto il mondo, qui la si taglia a un
   rettangolo poco più largo della piazza in festa, e sotto si mette un blocco con i lati scuri e un filo d'oro. */
function zoccolo() {
  const Z0 = V.zoccolo, largo = L + 2 * Z0.lati, lungo = H + Z0.dietro + Z0.davanti, mezzo = (Z0.davanti - Z0.dietro) / 2;
  // la piazza di montaArena è il primo piano grande quanto VISTA.campo.piazza: la si riduce al piano del plastico
  const piazza = scena.children.find((o) => o.isMesh && o.geometry.type === 'PlaneGeometry' && o.geometry.parameters.width === VISTA.campo.piazza);
  if (piazza) {
    piazza.geometry.dispose();
    piazza.geometry = new T.PlaneGeometry(largo, lungo);
    piazza.position.z = mezzo;
    const m = piazza.material.map;
    if (m) m.repeat.set(largo / VISTA.campo.passo.lastre, lungo / VISTA.campo.passo.lastre);
  }
  const blocco = new T.Mesh(new T.BoxGeometry(largo, Z0.alto, lungo), new T.MeshStandardMaterial({ color: Z0.lato, roughness: 0.8 }));
  blocco.position.set(0, -0.03 - Z0.alto / 2, mezzo); blocco.receiveShadow = true;
  const filo = new T.Mesh(new T.BoxGeometry(largo + 0.12, Z0.filo, lungo + 0.12), new T.MeshStandardMaterial({ color: Z0.oro, metalness: 0.5, roughness: 0.35, emissive: Z0.oro, emissiveIntensity: 0.2 }));
  filo.position.set(0, -0.03 - Z0.filo / 2, mezzo);
  scena.add(blocco, filo);
  return { largo, lungo, mezzo };
}

// Le sei torri, dove le mette la partita: le mie in basso (verso chi guarda), le sue in alto, girate verso di me.
function torri() {
  for (const lato of [0, 1]) for (const [nome, t] of Object.entries(TORRI)) {
    const { gruppo: g } = creaTorre(nome, lato ? VISTA.suo : VISTA.mio);
    g.position.set(X(t.x), 0, Z(lato ? CAMPO.lungo - t.y : t.y));
    if (lato) g.rotation.y = Math.PI;
    scena.add(g);
  }
}

/* Le decorazioni attorno al campo (V.decorazioni, modelli di Kenney): ogni file si carica una volta e si copia dove
   serve. Se un file non arriva, quel pezzo manca e basta. */
async function decorazioni() {
  const caricatore = new GLTFLoader(), file = new Map();
  for (const d of V.decorazioni) if (!file.has(d.file)) file.set(d.file, caricatore.loadAsync(`${BASE}arena/kenney/${d.file}.glb`).catch(() => null));
  for (const d of V.decorazioni) {
    const g = await file.get(d.file);
    if (!g) continue;
    const m = g.scene.clone(true);
    m.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
    m.scale.setScalar(d.scala || 1);
    m.position.set(d.x, d.y || 0, d.z);
    m.rotation.y = ((d.giro || 0) * Math.PI) / 180;
    scena.add(m);
  }
}

// La scena una volta sola: luci con le ombre su tutto il plastico, l'arena, le torri e la telecamera.
async function prepara(el) {
  dentro = el;
  tela = document.createElement('canvas'); tela.className = 'tela3d'; tela.setAttribute('aria-hidden', 'true');
  motore = new T.WebGLRenderer({ canvas: tela, alpha: true, antialias: true });
  motore.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
  motore.outputColorSpace = T.SRGBColorSpace;
  // serve all'arena: delle rocce ai lati del fossato si tiene solo la fetta fuori dal campo
  motore.localClippingEnabled = true;
  motore.shadowMap.enabled = true; motore.shadowMap.type = T.PCFShadowMap;
  scena = new T.Scene();
  scena.add(new T.HemisphereLight('#E8EEFF', '#3A2A80', 1.5));
  const sole = new T.DirectionalLight('#FFF6E6', 2.4);
  sole.position.set(-9, 24, 10); sole.castShadow = true; sole.shadow.mapSize.set(V.ombre, V.ombre);
  Object.assign(sole.shadow.camera, { left: -16, right: 16, top: 24, bottom: -24, near: 1, far: 70 });
  sole.shadow.bias = -0.0004; sole.shadow.normalBias = 0.03;
  scena.add(sole, sole.target);
  camera = new T.PerspectiveCamera(V.apertura, 1, 1, 200);
  await caricaArena(BASE);
  arena = montaArena(scena, [VISTA.mio, VISTA.suo]);
  const misura = zoccolo();
  torri();
  decorazioni();
  gruppo = new T.Group(); scena.add(gruppo);
  camera.userData.misura = misura;
  el.appendChild(tela);
  el.classList.add('con3d');
  pronto = true;
  // si disegna solo quando il plastico si vede: con un'altra sezione aperta il telefono riposa
  new IntersectionObserver((v) => { visibile = v[0].isIntersecting; }).observe(el);
  requestAnimationFrame(giro);
}

// Le misure si prendono dal riquadro a ogni fotogramma: girando l'iPhone l'evento «resize» arriva con quelle vecchie.
let largo = 0, alto = 0;
function misure() {
  const w = dentro.clientWidth, h = dentro.clientHeight;
  if (w === largo && h === alto) return;
  largo = w; alto = h;
  motore.setSize(w, h, false);
  camera.aspect = w / Math.max(1, h);
  inquadra();
}

/* La telecamera guarda il plastico dall'alto, inclinata di V.angolo: si cerca la distanza a cui gli otto spigoli
   dello zoccolo e la cima delle torri stanno tutti dentro il riquadro, col margine, e lo si mette al centro. */
const spigoli = [];
function inquadra() {
  const { largo: lg, lungo: lu, mezzo } = camera.userData.misura, a = T.MathUtils.degToRad(V.angolo);
  const dir = new T.Vector3(0, Math.sin(a), Math.cos(a)), centro = new T.Vector3(0, 0, mezzo);
  if (!spigoli.length) {
    for (const x of [-lg / 2, lg / 2]) for (const z of [mezzo - lu / 2, mezzo + lu / 2]) for (const y of [-V.zoccolo.alto, V.sopra]) spigoli.push(new T.Vector3(x, y, z));
  }
  // ai lati stanno le colonne di tondi: il plastico può passarci sotto solo per una parte (V.fianchi, in punti)
  const fianchi = (2 * V.fianchi) / Math.max(1, largo), q = new T.Vector3();
  const prova = (dist) => {
    camera.position.copy(centro).addScaledVector(dir, dist); camera.lookAt(centro); camera.updateMatrixWorld(); camera.updateProjectionMatrix();
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
    for (const p of spigoli) { q.copy(p).project(camera); x0 = Math.min(x0, q.x); x1 = Math.max(x1, q.x); y0 = Math.min(y0, q.y); y1 = Math.max(y1, q.y); }
    return { x0, x1, y0, y1 };
  };
  // due giri: la distanza giusta, poi il centro spostato perché il plastico stia a metà del riquadro
  for (let giro = 0; giro < 2; giro++) {
    let lo = 5, hi = 200;
    for (let i = 0; i < 30; i++) {
      const d = (lo + hi) / 2, b = prova(d);
      if (Math.max(-b.x0 - fianchi, b.x1 + fianchi, -b.y0, b.y1) > 1 - V.margine) lo = d; else hi = d;
    }
    const b = prova(hi), sposta = (b.y0 + b.y1) / 2;
    // quanto spostare il centro in profondità per portare a metà l'altezza del plastico (in parti dello schermo)
    centro.z += sposta * Math.tan(T.MathUtils.degToRad(V.apertura) / 2) * hi / Math.sin(a);
  }
}

function giro() {
  requestAnimationFrame(giro);
  // il tempo tra due fotogrammi, in secondi; dopo una pausa lunga si riparte piano
  const adesso = performance.now();
  // fermo mentre la home cambia sezione o con un'altra sezione aperta; poi al massimo V.fps disegni al secondo
  if (!visibile || document.hidden || fermo) { prima = 0; return; }
  if (prima && adesso - ultimo < 1000 / V.fps - 4) return;
  ultimo = adesso;
  const dt = Math.min(0.05, (adesso - (prima || adesso)) / 1000);
  prima = adesso;
  misure();
  tempo += dt;
  arena.anima(tempo);
  for (const f of figure) {
    if (f.tipo === 'figurina') { vive(f, dt); continue; }
    anima(f, 0, dt);
    // durante l'esultanza il corpo segue il gesto, senza correzione
    if (f.gesto > 0) f.corpo.rotation.y = 0; else dritto(f);
  }
  motore.render(scena, camera);
}

/* La vita di una figurina sul plastico (V.vita): ferma rivolta a chi guarda, respira; dopo una pausa va verso un
   punto vicino al suo posto, poi torna; a volte, ferma, fa il suo colpo. Non è la partita: qui il caso può essere
   quello del browser. In festa saltella e basta. */
const tra = ([a, b]) => a + Math.random() * (b - a);
function vive(f, dt) {
  const W = V.vita;
  if (f.festa != null) { anima(f, 0, dt); return; }
  /* Il conto del tempo del respiro ha un nome suo: f.respiro è dell'animazione della figurina, che ci moltiplica
     l'altezza, e usarlo come orologio allungava le figure un po' di più a ogni secondo. */
  f.orologio = (f.orologio || Math.random() * 6) + dt;
  f.corpo.scale.y = 1 + Math.sin(f.orologio * W.respiro) * W.gonfia;
  if (f.pausa > 0) {
    f.pausa -= dt;
    f.radice.rotation.y = 0;
    anima(f, 0, dt);
    return;
  }
  const p = f.radice.position, dx = f.meta[0] - p.x, dz = f.meta[1] - p.z, d = Math.hypot(dx, dz), passo = W.passo * dt;
  if (d <= passo) {
    p.x = f.meta[0]; p.z = f.meta[1];
    f.radice.rotation.y = 0;
    f.pausa = tra(W.pausa);
    // la prossima meta: se è lontano da casa torna, se no un punto a caso attorno al posto
    const lontano = Math.hypot(p.x - f.casa[0], p.z - f.casa[1]) > 0.1;
    const a = Math.random() * Math.PI * 2, r = tra(W.raggio);
    f.meta = lontano ? f.casa.slice() : [f.casa[0] + Math.cos(a) * r, f.casa[1] + Math.sin(a) * r * W.schiaccia];
    if (Math.random() < W.colpo) gesto(f, 'tiro');
    anima(f, 0, dt);
    return;
  }
  p.x += (dx / d) * passo; p.z += (dz / d) * passo;
  f.radice.rotation.y = Math.atan2(dx, dz);
  anima(f, W.passo, dt);
}

/* Mette sul prato queste carte (chiavi), al posto di quelle di prima: nei punti di V.posti (caselle, x dal centro e z
   dal centro del campo verso di me), girati verso chi guarda. */
async function giocatori(carte) {
  const chiave = carte.join(',');
  if (chiave === quali) return;
  quali = chiave;
  if (!chiesti) chiesti = caricaAnimazioni(BASE);
  await chiesti;
  await Promise.all([precaricaFigurine(carte, BASE), ...carte.map((k) => caricaModello(modelloDa(k), BASE))]);
  // nel frattempo il mazzo può essere cambiato di nuovo: vale solo l'ultima richiesta
  if (chiave !== quali) return;
  for (const f of figure) { gruppo.remove(f.radice); lascia(f); }
  // con la figurina come in partita, per ogni carta che ce l'ha; le altre col modello 3D, se c'è, senza oggetti
  figure = carte.map((k) => ({ k, f: creaFigura(k, VISTA.mio, false, false) }))
    .filter(({ f }) => f.tipo === 'modello' || f.tipo === 'figurina').map(({ k, f }) => { f.carta = k; return f; });
  figure.forEach((f, i) => {
    const [x, z] = V.posti[i];
    // Tito, la mascotte, vola: il modello 3D sta appena sopra il prato, la figurina in volo si alza da sola
    f.radice.position.set(x, CARTE[f.carta].classe === 'mascotte' && f.tipo === 'modello' ? V.titoSu : 0, z);
    gruppo.add(f.radice);
    if (f.tipo === 'figurina') {
      // ognuna parte da un punto diverso della sua pausa, così non si muovono tutte insieme
      f.casa = [x, z]; f.meta = [x, z]; f.pausa = tra(V.vita.pausa) * Math.random();
      return;
    }
    // il bacino e quanto è girato nella posa di partenza, prima di ogni animazione: è la direzione da tenere
    f.modello.traverse((o) => { if (!f.bacino && o.isBone && /hips/i.test(o.name)) f.bacino = o; });
    if (f.bacino) f.dritto = giroBacino(f);
  });
}

// Monta il plastico nel riquadro (la prima volta) e ci mette sopra queste carte.
async function monta(el, carte) {
  // senza WebGL (telefono vecchio, risparmio energetico) resta l'immagine dell'arena
  if (!tela) {
    try { await prepara(el); } catch (e) { console.warn('plastico 3D non disponibile', e); window.__vetrina.pronto = () => false; return; }
  }
  if (!pronto) return;
  await giocatori(carte.slice(0, V.posti.length));
}

// Tutti esultano. Torna false se non c'è nessuno che possa farlo: così la home non aspetta per niente.
function esulta() {
  let fatto = false;
  for (const f of figure) {
    if (f.tipo === 'figurina') { f.radice.rotation.y = 0; festeggia(f); fatto = true; }
    else if (f.mixer && f.azioni.esultanza) { gesto(f, 'esultanza'); fatto = true; }
  }
  return fatto;
}

window.__vetrina = { monta, esulta, quanti: () => figure.length, pronto: () => pronto, ferma: (si) => { fermo = !!si; } };

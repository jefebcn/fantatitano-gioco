/* La vetrina 3D della home di Tre Torri: 1-3 giocatori del mazzo in uso, in piedi su una pedana in fondo all'arena,
   rivolti verso chi guarda, fermi con l'animazione «fermo»; quando si tocca GIOCA esultano. Gli oggetti dei tratti
   (deltaplano, cappelli) qui non ci sono: coprirebbero gli altri (Alex, 13/12). È uno script a parte (public/nuova/vetrina.js) che la home carica dopo essersi
   disegnata, perché three.js pesa: la home si apre subito anche su un telefono lento.
   Modelli e animazioni li carica il modulo della partita (tre-torri/grafica/personaggi.js): stessi file, stesso codice,
   niente copie (docs/ponte-partita.md). Se un modello non c'è (in produzione i giocatori veri non sono nel repo) quel
   giocatore non si vede; se non se ne vede nessuno resta il Tito disegnato. */
import * as T from 'three';
import { caricaAnimazioni, caricaOggetti, caricaModello, creaFigura, anima, gesto } from '../../../tre-torri/grafica/personaggi.js';
import { CARTE, VISTA } from '../../../tre-torri/sim/config.js';
import { HOME_NUOVA } from '../../config.js';

const V = HOME_NUOVA.vetrina;
// gli indirizzi dei file 3D partono dalla radice del sito (la pagina ha <base href="/">)
const BASE = 'tre-torri/';

let tela = null, motore = null, scena = null, camera = null, gruppo = null, figure = [], dentro = null;
let pronte = null, quali = '', prima = 0, visibile = true;
let pedana = null, tempo = 0;

/* L'animazione «fermo» si guarda intorno e gira il bacino fino a 80 gradi: in partita va bene, qui i giocatori
   finivano di lato o di spalle (foto di Alex, 13/12). Si misura quanto il bacino è girato rispetto alla posa di
   partenza e si gira il corpo al contrario: resta rivolto a chi guarda, la testa si guarda ancora intorno. */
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

/* La pedana su cui stanno i giocatori: un disco basso schiacciato in profondità, col piano viola che si schiarisce
   al centro, il bordo d'oro e un bagliore sotto. È larga 1: inquadra() la allarga quanto il gruppo. */
function creaPedana() {
  const P = V.pedana, g = new T.Group();
  // il piano: un disco col colore che sfuma dal centro al bordo, disegnato su una tela
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const x = c.getContext('2d'), sfuma = x.createRadialGradient(128, 128, 10, 128, 128, 128);
  sfuma.addColorStop(0, P.centro); sfuma.addColorStop(1, P.piano);
  x.fillStyle = sfuma; x.fillRect(0, 0, 256, 256);
  const piano = new T.CanvasTexture(c); piano.colorSpace = T.SRGBColorSpace;
  const disco = new T.Mesh(new T.CylinderGeometry(0.5, 0.5, P.alta, 64),
    [new T.MeshStandardMaterial({ color: P.piano, roughness: 0.6 }), new T.MeshStandardMaterial({ map: piano, roughness: 0.7 }), new T.MeshStandardMaterial({ color: P.piano })]);
  disco.position.y = -P.alta / 2; disco.receiveShadow = true;
  const bordo = new T.Mesh(new T.TorusGeometry(0.5, 0.012, 8, 96), new T.MeshStandardMaterial({ color: P.bordo, metalness: 0.6, roughness: 0.3, emissive: P.bordo, emissiveIntensity: 0.25 }));
  bordo.rotation.x = -Math.PI / 2;
  // il bagliore sotto la pedana: un disco più largo che sfuma, acceso, senza luce propria
  const b = document.createElement('canvas'); b.width = b.height = 128;
  const y = b.getContext('2d'), alone = y.createRadialGradient(64, 64, 0, 64, 64, 64);
  alone.addColorStop(0, P.bagliore); alone.addColorStop(1, 'rgba(0,0,0,0)');
  y.fillStyle = alone; y.fillRect(0, 0, 128, 128);
  const luce = new T.Mesh(new T.PlaneGeometry(1.6, 1.6), new T.MeshBasicMaterial({ map: new T.CanvasTexture(b), transparent: true, opacity: 0.55, depthWrite: false, blending: T.AdditiveBlending }));
  luce.rotation.x = -Math.PI / 2; luce.position.y = -P.alta - 0.01;
  // l'ombra dei giocatori sul piano
  const ombra = new T.Mesh(new T.CircleGeometry(0.5, 64), new T.ShadowMaterial({ opacity: 0.35 }));
  ombra.rotation.x = -Math.PI / 2; ombra.position.y = 0.002; ombra.receiveShadow = true;
  g.add(luce, disco, bordo, ombra);
  return g;
}

// La scena una volta sola: luci, un'ombra a terra e la telecamera davanti, un po' dall'alto.
function prepara(el) {
  dentro = el;
  tela = document.createElement('canvas'); tela.className = 'tela3d'; tela.setAttribute('aria-hidden', 'true');
  motore = new T.WebGLRenderer({ canvas: tela, alpha: true, antialias: true });
  el.appendChild(tela);
  motore.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
  motore.outputColorSpace = T.SRGBColorSpace;
  motore.shadowMap.enabled = true;
  scena = new T.Scene();
  scena.add(new T.HemisphereLight('#ffffff', '#3a2a80', 1.6));
  const sole = new T.DirectionalLight('#ffffff', 2.2);
  sole.position.set(3, 8, 6); sole.castShadow = true; sole.shadow.mapSize.set(1024, 1024);
  Object.assign(sole.shadow.camera, { left: -5, right: 5, top: 5, bottom: -5 });
  scena.add(sole);
  camera = new T.PerspectiveCamera(V.telecamera.ampiezza, 1, 0.1, 100);
  pedana = creaPedana(); scena.add(pedana);
  gruppo = new T.Group(); scena.add(gruppo);
  // si disegna solo quando la vetrina si vede: con un'altra sezione aperta il telefono riposa
  new IntersectionObserver((v) => { visibile = v[0].isIntersecting; }).observe(el);
  requestAnimationFrame(giro);
}

// Le misure si prendono dalla vetrina a ogni fotogramma: girando l'iPhone l'evento «resize» arriva con quelle vecchie.
let largo = 0, alto = 0;
function misure() {
  const w = dentro.clientWidth, h = dentro.clientHeight;
  if (w === largo && h === alto) return;
  largo = w; alto = h;
  motore.setSize(w, h, false);
  camera.aspect = w / Math.max(1, h); camera.updateProjectionMatrix();
  inquadra();
}
/* La telecamera guarda il gruppo intero, un po' dall'alto, con i piedi in fondo alla vetrina: un giocatore ne occupa
   in altezza la parte detta in V.telecamera.riempie, salvo allontanarsi quando il gruppo non sta in larghezza. */
function inquadra() {
  const C = V.telecamera, P = V.pedana, n = Math.max(1, figure.length);
  const largoGruppo = (n - 1) * V.spazio + V.statura * 0.6, largo = largoGruppo + 2 * P.sporge;
  // la pedana: larga quanto il gruppo più quel che sporge, schiacciata in profondità
  pedana.scale.set(largo, 1, largo * P.profonda);
  const meta = Math.tan(T.MathUtils.degToRad(C.ampiezza) / 2);
  // distanza per l'altezza e per la larghezza: vince la maggiore
  const perAlto = V.statura / C.riempie / (2 * meta), perLargo = largoGruppo * (1 + 2 * C.margine) / (2 * meta * camera.aspect);
  const lontano = Math.max(perAlto, perLargo), mezzo = lontano * meta;
  // il centro dell'inquadratura: il fondo della vetrina cade appena sotto il davanti della pedana
  const fondo = -P.alta - 0.12, centro = fondo + mezzo, giu = T.MathUtils.degToRad(C.guarda);
  camera.position.set(0, centro + Math.sin(giu) * lontano, Math.cos(giu) * lontano);
  camera.lookAt(0, centro, 0);
}

function giro() {
  requestAnimationFrame(giro);
  // il tempo tra due fotogrammi, in secondi; dopo una pausa lunga si riparte piano
  const adesso = performance.now(), dt = Math.min(0.05, (adesso - (prima || adesso)) / 1000);
  prima = adesso;
  if (!visibile || document.hidden) return;
  misure();
  tempo += dt;
  for (const f of figure) {
    anima(f, 0, dt);
    // durante l'esultanza il corpo segue il gesto, senza correzione
    if (f.gesto > 0) f.corpo.rotation.y = 0; else dritto(f);
    // Tito vola appena sopra la pedana e dondola piano
    if (f.titoSu) f.radice.position.y = f.titoSu + Math.sin(tempo * 2) * V.titoDondola;
  }
  motore.render(scena, camera);
}

// Mette in vetrina queste carte (chiavi), al posto di quelle di prima.
async function monta(el, carte) {
  // senza WebGL (telefono vecchio, risparmio energetico) resta il Tito disegnato
  if (!tela) { try { prepara(el); } catch (e) { console.warn('vetrina 3D non disponibile', e); window.__vetrina.quanti = () => -1; return; } }
  if (!motore) return;
  const chiave = carte.join(',');
  if (chiave === quali) return;
  quali = chiave;
  if (!pronte) pronte = Promise.all([caricaAnimazioni(BASE), caricaOggetti(BASE)]);
  await pronte;
  await Promise.all(carte.map((k) => caricaModello(CARTE[k].modello, BASE)));
  // nel frattempo il mazzo può essere cambiato di nuovo: vale solo l'ultima richiesta
  if (chiave !== quali) return;
  for (const f of figure) gruppo.remove(f.radice);
  figure = carte.map((k) => ({ k, f: creaFigura(k, V.colore, false, false) })).filter(({ f }) => f.tipo === 'modello').map(({ k, f }) => { f.carta = k; return f; });
  // in fila, il primo al centro e un po' avanti, gli altri ai lati e un passo indietro, tutti girati verso chi guarda
  const ordine = [0, -1, 1];
  figure.forEach((f, i) => {
    const x = figure.length === 1 ? 0 : figure.length === 2 ? (i ? 0.5 : -0.5) * V.spazio : ordine[i] * V.spazio;
    f.titoSu = CARTE[f.carta].classe === 'mascotte' ? V.titoSu : 0;
    f.radice.position.set(x, f.titoSu, x ? -V.indietro : V.indietro * 0.3);
    f.radice.rotation.y = -x * 0.1;
    // in partita le unità sono più grandi: qui restano alla misura della vetrina
    f.radice.scale.setScalar(V.statura / VISTA.statura);
    gruppo.add(f.radice);
    // il bacino e quanto è girato nella posa di partenza, prima di ogni animazione: è la direzione da tenere
    f.modello.traverse((o) => { if (!f.bacino && o.isBone && /hips/i.test(o.name)) f.bacino = o; });
    if (f.bacino) f.dritto = giroBacino(f);
  });
  el.classList.toggle('con3d', figure.length > 0);
  inquadra();
}

// Tutti esultano; torna false se non c'è nessuno che possa farlo (così la home non aspetta per niente).
function esulta() {
  let fatto = false;
  for (const f of figure) if (f.mixer && f.azioni.esultanza) { gesto(f, 'esultanza'); fatto = true; }
  return fatto;
}

window.__vetrina = { monta, esulta, quanti: () => figure.length };

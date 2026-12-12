/* La vetrina 3D della home di Tre Torri: 1-3 giocatori del mazzo in uso, sopra l'arena, fermi con l'animazione «fermo»;
   quando si tocca GIOCA esultano. È uno script a parte (public/nuova/vetrina.js) che la home carica dopo essersi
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
  const terra = new T.Mesh(new T.PlaneGeometry(14, 8), new T.ShadowMaterial({ opacity: 0.35 }));
  terra.rotation.x = -Math.PI / 2; terra.receiveShadow = true; scena.add(terra);
  camera = new T.PerspectiveCamera(V.telecamera.ampiezza, 1, 0.1, 100);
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
// La telecamera guarda il gruppo intero: più è stretta la vetrina, più si allontana.
function inquadra() {
  const n = Math.max(1, figure.length), largoGruppo = (n - 1) * V.spazio + V.statura;
  const lontano = Math.max(V.telecamera.lontano, largoGruppo / (2 * Math.tan(T.MathUtils.degToRad(V.telecamera.ampiezza) / 2) * camera.aspect) * 1.25);
  camera.position.set(0, V.telecamera.alto, lontano);
  camera.lookAt(0, V.statura * 0.55, 0);
}

function giro() {
  requestAnimationFrame(giro);
  // il tempo tra due fotogrammi, in secondi; dopo una pausa lunga si riparte piano
  const adesso = performance.now(), dt = Math.min(0.05, (adesso - (prima || adesso)) / 1000);
  prima = adesso;
  if (!visibile || document.hidden) return;
  misure();
  for (const f of figure) anima(f, 0, dt);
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
  figure = carte.map((k) => ({ k, f: creaFigura(k, V.colore) })).filter(({ f }) => f.tipo === 'modello').map(({ k, f }) => { f.carta = k; return f; });
  // in fila, il primo al centro e gli altri ai lati; Tito, che vola, sta più in alto
  const ordine = [0, -1, 1];
  figure.forEach((f, i) => {
    const x = figure.length === 1 ? 0 : figure.length === 2 ? (i ? 0.5 : -0.5) * V.spazio : ordine[i] * V.spazio;
    f.radice.position.set(x, CARTE[f.carta].classe === 'mascotte' ? V.titoSu : 0, Math.abs(x) * -0.25);
    f.radice.rotation.y = -x * 0.12;
    // in partita le unità sono più grandi: qui restano alla misura della vetrina
    f.radice.scale.setScalar(V.statura / VISTA.statura);
    gruppo.add(f.radice);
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

/* I calciatori 3D del progetto, riusati nell'arena: stesso modello, stesse divise e stesse animazioni del gioco 3D
   (src/game.js: loadModel e makeSkinned). Qui c'è solo quello che serve a una telecamera fissa e lontana: niente
   numeri, stemmi, sponsor, piedi piantati e rilievo della stoffa.
   Il modello e le animazioni arrivano da public/modello.js, anim.js e anim-gf.js, caricati dalla pagina. */
import * as T from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import * as SkeletonUtils from 'three/examples/jsm/utils/SkeletonUtils.js';
import { creaDivisa, creaZone, TONI } from '../divisa.js';
import { pesi, ritmoClip } from '../fisica/corpo.js';
import { FORME_CORPO, CORPORATURA } from '../config.js';
import { VISTA } from './valori.js';

const CORPO = 'MI_Superhero_Male', OCCHI = 'MI_Eyes';
const CAPELLI = [0x1c1410, 0x2e2018, 0x5a3a20, 0x8a6a3a, 0x111111, 0xc9a25a, 0xd8bd7a, 0x8e3b1c];
const ACCONCIATURE = [null, 'Hair_Corti', 'Hair_Folti', 'Hair_Ciuffo', 'Hair_Cresta', 'Hair_Ricci', 'Hair_Riga', 'Hair_Sfumati', 'Hair_Spettinati'];
const SCARPINI = [['#16161a', '#F3F3F3'], ['#F3F3F3', '#16161a'], ['#16161a', '#D9F51F'], ['#C9CDD6', '#16161a']];

const b64 = (t) => Uint8Array.from(atob(t), (c) => c.charCodeAt(0)).buffer;
const immagine = (src) => new Promise((ok) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = src; });
function pixel(im) {
  const c = document.createElement('canvas'); c.width = im.naturalWidth; c.height = im.naturalHeight;
  const x = c.getContext('2d'); x.drawImage(im, 0, 0);
  return x.getImageData(0, 0, c.width, c.height);
}
const lineare = (c) => Math.pow(c, 2.2);

let M = null;

// Carica modello, capelli, texture della divisa e animazioni. Restituisce false se manca qualcosa: l'arena resta in 2D.
export async function caricaCalciatori(cartella = '../img/') {
  if (M) return true;
  try {
    const L = new GLTFLoader(); L.setMeshoptDecoder(MeshoptDecoder);
    const [g, h, im, ip, io] = await Promise.all([L.parseAsync(b64(window.MODEL_B64), ''), L.parseAsync(b64(window.HAIR_B64), ''),
      immagine(cartella + 'divisa-maschera.png'), immagine(cartella + 'pelle.webp'), immagine(cartella + 'occhi.webp')]);
    if (!im || !ip) throw new Error('mancano le texture della divisa');
    const scene = g.scene; scene.updateMatrixWorld(true);
    let testa = null;
    scene.traverse((o) => { if (o.isBone && o.name === 'Head') testa = o; });
    const box = new T.Box3().setFromObject(scene), k = 1 / (box.max.y - box.min.y);
    // Capelli portati nello spazio dell'osso della testa, così basta appenderli.
    const capelli = {}, inv = new T.Matrix4().copy(testa.matrixWorld).invert(); h.scene.updateMatrixWorld(true);
    h.scene.traverse((o) => {
      if (!o.isMesh) return;
      const geo = o.geometry.clone(), p0 = geo.attributes.position, a = new Float32Array(p0.count * 3);
      for (let i = 0; i < p0.count; i++) { a[i * 3] = p0.getX(i); a[i * 3 + 1] = p0.getY(i); a[i * 3 + 2] = p0.getZ(i); }
      geo.setAttribute('position', new T.BufferAttribute(a, 3)); geo.deleteAttribute('normal');
      geo.applyMatrix4(o.matrixWorld).applyMatrix4(inv); geo.computeVertexNormals(); capelli[o.name] = geo;
    });
    const zone = creaZone(pixel(im)), tz = new T.DataTexture(zone.data, zone.size, zone.size);
    tz.flipY = false; tz.magFilter = tz.minFilter = T.LinearFilter; tz.needsUpdate = true;
    M = { scene, k, capelli, maschera: pixel(im), pelle: pixel(ip), zone: tz, divise: new Map(), clip: {},
      occhi: io ? new T.MeshLambertMaterial({ map: Object.assign(new T.Texture(io), { flipY: false, colorSpace: T.SRGBColorSpace, needsUpdate: true }) }) : new T.MeshLambertMaterial({ color: 0xffffff }) };
    const A = window.ANIMS; if (!A) throw new Error('mancano le animazioni');
    const GF = window.ANIMS_GF && window.ANIMS_GF.ossa.join() === A.ossa.join() ? window.ANIMS_GF.clip : {};
    for (const [nome, c] of Object.entries({ ...A.clip, ...GF })) {
      const B = A.ossa.length, tempi = new Float32Array(c.n), pos = new Float32Array(c.n * 3);
      for (let i = 0; i < c.n; i++) { tempi[i] = i / A.fps; for (let j = 0; j < 3; j++) pos[i * 3 + j] = c.p[i * 3 + j] / 10000; }
      const tracce = [new T.VectorKeyframeTrack(`${A.bacino}.position`, tempi, pos)];
      A.ossa.forEach((b, n) => { const v = new Float32Array(c.n * 4); for (let i = 0; i < c.n; i++) for (let j = 0; j < 4; j++) v[i * 4 + j] = c.q[(i * B + n) * 4 + j] / 10000; tracce.push(new T.QuaternionKeyframeTrack(`${b}.quaternion`, tempi, v)); });
      M.clip[nome] = new T.AnimationClip(nome, (c.n - 1) / A.fps, tracce);
    }
    M.info = (window.ANIMS_GF && window.ANIMS_GF.info) || {};
    return true;
  } catch (e) { console.warn('calciatori 3D non caricati', e); M = null; return false; }
}

function divisa(kit) {
  const chiave = JSON.stringify(kit);
  let t = M.divise.get(chiave);
  if (!t) { t = new T.CanvasTexture(creaDivisa(M.maschera, M.pelle, kit)); t.flipY = false; t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; M.divise.set(chiave, t); }
  return t;
}

// Il materiale del corpo: la divisa più tono di pelle, scarpini e capelli dipinti, dallo shader del gioco 3D (ridotto).
function materiale(kit, u) {
  const m = new T.MeshStandardMaterial({ map: divisa(kit), roughness: 0.8, metalness: 0 });
  m.customProgramCacheKey = () => 'calciatore-arena';
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, u, { uZone: { value: M.zone } });
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D uZone; uniform vec3 uTono, uScarpe, uSuola, uCapelli; uniform float uGuanti, uBarba;')
      .replace('#include <map_fragment>', `#include <map_fragment>
{
  vec4 zz = texture2D(uZone, vMapUv);
  float pel = uGuanti > 0.5 ? clamp(zz.r * 2.0 - 1.0, 0.0, 1.0) : clamp(zz.r * 2.0, 0.0, 1.0);
  diffuseColor.rgb *= mix(vec3(1.0), uTono, pel);
  float sc = clamp(zz.g * 2.0, 0.0, 1.0), suola = 1.0 - clamp(zz.g * 2.0 - 1.0, 0.0, 1.0);
  diffuseColor.rgb = mix(diffuseColor.rgb, mix(uScarpe, uSuola, suola) * clamp(diffuseColor.g / 0.55, 0.7, 1.25), sc);
  float pelo = smoothstep(0.30, 0.42, zz.a) * (1.0 - smoothstep(0.52, 0.60, zz.a)), barba = smoothstep(0.12, 0.20, zz.a) * (1.0 - smoothstep(0.27, 0.33, zz.a)) * uBarba;
  diffuseColor.rgb = mix(diffuseColor.rgb, uCapelli, max(pelo * 0.94, barba * 0.6));
}`);
  };
  return m;
}

/* Un calciatore: «seme» decide pelle, capelli, barba, scarpini e corporatura, sempre uguali; «ruolo» è P, D, C o A.
   Restituisce la figura da mettere in scena (figura.radice) e da muovere con posa() e gesto(). */
export function creaCalciatore(kit, seme, ruolo, statura = VISTA.statura) {
  const radice = new T.Group(), obj = SkeletonUtils.clone(M.scene);
  obj.scale.multiplyScalar(M.k * statura);
  radice.add(obj);
  const tono = seme % TONI.length, capelli = new T.MeshLambertMaterial({ color: CAPELLI[(seme >>> 4) % CAPELLI.length] });
  const sc = SCARPINI[(seme >>> 24) % SCARPINI.length];
  const u = { uTono: { value: new T.Vector3(...TONI[tono].map(lineare)) }, uScarpe: { value: new T.Color(sc[0]) }, uSuola: { value: new T.Color(sc[1]) },
    uGuanti: { value: kit.gloves ? 1 : 0 }, uCapelli: { value: capelli.color.clone() }, uBarba: { value: (seme >>> 12) % 4 === 0 ? 1 : 0 } };
  const corpo = materiale(kit, u), ossa = {};
  const [a, b] = CORPORATURA[ruolo] || [0, FORME_CORPO.length - 1], forma = FORME_CORPO[a + (seme >>> 27) % (b - a + 1)];
  obj.traverse((o) => {
    if (o.isBone) ossa[o.name] = o;
    if (!o.isSkinnedMesh) return;
    // Da lontano basta il secondo livello di dettaglio del corpo.
    const liv = { SuperHero_Male: 0, Lod1: 1, Lod2: 2 }[o.name];
    if (liv !== undefined) o.visible = liv === 1;
    if (o.morphTargetInfluences) { o.morphTargetInfluences[0] = forma[0]; o.morphTargetInfluences[1] = forma[1]; }
    o.frustumCulled = false;
    if (o.material.name === CORPO) { o.material = corpo; o.castShadow = true; } else o.material = o.material.name === OCCHI ? M.occhi : capelli;
  });
  const stile = ACCONCIATURE[(seme >>> 8) % ACCONCIATURE.length];
  if (stile && M.capelli[stile] && ossa.Head) ossa.Head.add(new T.Mesh(M.capelli[stile], capelli));
  const mixer = new T.AnimationMixer(obj), A = {};
  for (const n of ['idle', 'walk', 'jog', 'run', ...(kit.gloves ? ['gkIdle'] : [])]) {
    const az = mixer.clipAction(M.clip[n]); az.play();
    // Da dove parte ogni andatura dipende solo dal seme: la stessa figura si muove sempre uguale.
    az.time = ((seme * (n.length + 7)) % 997) / 997 * M.clip[n].duration;
    az.setEffectiveWeight(n === 'idle' ? 1 : 0); A[n] = az;
  }
  return { radice, mixer, A, w: { idle: 1, walk: 0, jog: 0, run: 0, gkIdle: 0 }, fermo: kit.gloves ? 'gkIdle' : 'idle', gesto: null, gestoW: 0, statura };
}

// Fa partire un gesto (tiro, contrasto, parata, caduta) dall'inizio, oppure dal punto «da» in secondi.
export function gesto(f, nome, da = 0, ritmo = 1) {
  const c = M.clip[nome]; if (!c) return;
  if (f.gesto && f.gesto.getClip() !== c) f.gesto.stop();
  const az = f.mixer.clipAction(c);
  az.reset(); az.setLoop(T.LoopOnce, 1); az.clampWhenFinished = true; az.timeScale = ritmo; az.time = da; az.play();
  f.gesto = az; f.gestoFine = (c.duration - da) / ritmo;
}

// Quando arriva il tocco del pallone in un gesto, in secondi dall'inizio della clip.
export const tocco = (nome) => (M && M.info[nome] && M.info[nome].tocco) || 0.2;

/* Avanza le animazioni di dt secondi; v è la velocità in caselle al secondo. Le andature si mescolano secondo la
   velocità come nel gioco 3D; un gesto in corso copre le andature e poi sfuma. */
export function posa(f, v, dt) {
  const vv = v * VISTA.passoAnimazione;
  const p = pesi(vv), mosso = p.walk + p.jog + p.run;
  // Il gesto finito resta fermo sull'ultimo fotogramma mentre sfuma, così il corpo non passa mai dalla posa a riposo.
  let attivo = false;
  if (f.gesto) { f.gestoFine -= dt; attivo = f.gestoFine > 0; }
  const g = Math.min(1, dt * (attivo ? 20 : 8));
  f.gestoW += ((attivo ? 1 : 0) - f.gestoW) * g;
  if (f.gesto) { f.gesto.setEffectiveWeight(f.gestoW); if (!attivo && f.gestoW < 0.02) { f.gesto.stop(); f.gesto = null; f.gestoW = 0; } }
  const meta = { walk: p.walk, jog: p.jog, run: p.run, idle: f.fermo === 'idle' ? 1 - mosso : 0, gkIdle: f.fermo === 'gkIdle' ? 1 - mosso : 0 };
  const k = Math.min(1, dt * 12);
  for (const n in f.A) {
    f.w[n] += ((meta[n] || 0) - f.w[n]) * k;
    f.A[n].setEffectiveWeight(f.w[n] * (1 - f.gestoW));
    if (n === 'walk' || n === 'jog' || n === 'run') f.A[n].timeScale = ritmoClip(n, Math.max(0.3, vv));
  }
  f.mixer.update(dt);
}

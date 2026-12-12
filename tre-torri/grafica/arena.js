/* L'arena 3D di Tre Torri: prato, al centro il fossato con i due ponti sulle corsie (Ponte San Francesco e Ponte
   della Fratta), ai lati le rocce del Monte Titano, torri Guaita, Cesta e Montale, bordo campo e spalti. Torri e
   rocce vengono dai modelli 3D (arena/<nome>.glb); se un file manca si usano le forme semplici.
   Alex, 12/12: in mezzo niente struttura da attraversare; si passa su un ponte che si vede, le strutture ai lati.
   Per le regole non cambia niente: la fascia del fossato è quella di sempre (CAMPO.crestaDa–crestaA) e i ponti sono
   i due varchi. Una casella = un'unità del mondo; il centro del campo è l'origine e il giocatore 0 sta verso la
   telecamera. */
import * as T from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { CAMPO, TORRI, VISTA, PERSONAGGI } from '../sim/config.js';

const L = CAMPO.largo / 1000, H = CAMPO.lungo / 1000;
export const X = (x) => x / 1000 - L / 2;
export const Z = (y) => y / 1000 - H / 2;

/* I modelli dell'arena, letti una volta. Di ognuno si tengono la scena, la scatola che lo contiene e la punta più
   alta (l'asta della bandiera, sulle torri). */
const arena = new Map();
export async function caricaArena(base = '') {
  const caricatore = new GLTFLoader();
  await Promise.all(['guaita', 'cesta', 'montale', 'cresta'].map(async (nome) => {
    try {
      const g = await caricatore.loadAsync(base + PERSONAGGI.arena + nome + '.glb');
      g.scene.updateMatrixWorld(true);
      const box = new T.Box3().setFromObject(g.scene), punta = new T.Vector3(0, -1e9, 0), v = new T.Vector3(), basse = [];
      g.scene.traverse((o) => {
        if (!o.isMesh) return;
        o.castShadow = true; o.receiveShadow = true;
        const p = o.geometry.attributes.position;
        for (let i = 0; i < p.count; i++) {
          v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld);
          if (v.y > punta.y) punta.copy(v);
          basse.push(v.x, v.y);
        }
      });
      arena.set(nome, { scena: g.scene, box, punta, basse });
    } catch (e) { console.warn('arena: modello non caricato', nome, e); }
  }));
}

/* Dove sono gli archi della cresta, in coordinate del modello: si guardano i punti nel terzo basso e si cercano i due
   tratti più lunghi senza punti, lontani dalle estremità. Restituisce i due centri e l'altezza della luce. */
function archi(m) {
  const { box, basse } = m, N = 80, w = box.max.x - box.min.x, soglia = box.min.y + (box.max.y - box.min.y) / 3;
  const pieni = new Array(N).fill(0);
  for (let i = 0; i < basse.length; i += 2) if (basse[i + 1] < soglia) pieni[Math.min(N - 1, Math.floor((basse[i] - box.min.x) / w * N))]++;
  const vuoti = [];
  for (let k = 2, da = -1; k < N - 2; k++) {
    if (pieni[k] === 0 && da < 0) da = k;
    if ((pieni[k] !== 0 || k === N - 3) && da >= 0) { vuoti.push([da, pieni[k] === 0 ? k + 1 : k]); da = -1; }
  }
  vuoti.sort((a, b) => (b[1] - b[0]) - (a[1] - a[0]));
  if (vuoti.length < 2) return null;
  const centri = vuoti.slice(0, 2).map(([a, b]) => box.min.x + ((a + b) / 2 / N) * w).sort((a, b) => a - b);
  // La luce: il punto più basso dell'arco sopra il centro di ciascun varco.
  let luce = box.max.y;
  for (let i = 0; i < basse.length; i += 2) for (const c of centri) if (Math.abs(basse[i] - c) < w / N && basse[i + 1] > soglia) luce = Math.min(luce, basse[i + 1]);
  return { centri, luce: luce - box.min.y };
}

// Numeri sempre uguali per le decorazioni (rocce, pubblico, macerie): non toccano la partita.
export function semi(s) { return () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; }

// Il prato dipinto su una tela: strisce, quadretti, il fossato, linee del campo, sentieri dai ponti alle torri.
function prato() {
  const P = 40, W = (L + 2) * P, Hh = (H + 2) * P;
  const c = document.createElement('canvas'); c.width = W; c.height = Hh;
  const g = c.getContext('2d');
  const px = (x) => (x + 1) * P, py = (y) => (y + 1) * P;
  g.fillStyle = '#3E8A34'; g.fillRect(0, 0, W, Hh);
  for (let y = 0; y < H; y++) for (let x = 0; x < L; x++) {
    const striscia = Math.floor(y / 2) % 2, quadro = (x + y) % 2;
    g.fillStyle = striscia ? (quadro ? '#5AB246' : '#56AD43') : (quadro ? '#4FA33E' : '#4C9E3B');
    g.fillRect(px(x), py(y), P + 1, P + 1);
  }
  const tg = TORRI.guaita, metaCresta = (CAMPO.crestaDa + CAMPO.crestaA) / 2000;
  g.strokeStyle = 'rgba(226,214,170,.42)'; g.lineCap = 'round'; g.lineJoin = 'round'; g.lineWidth = P * 1.2;
  for (const lato of [0, 1]) {
    const yy = (y) => (lato ? H - y : y);
    for (const v of CAMPO.varchi) {
      g.beginPath();
      g.moveTo(px(v.x / 1000), py(metaCresta));
      g.lineTo(px(v.x / 1000), py(yy(tg.y / 1000)));
      g.lineTo(px(tg.x / 1000), py(yy(tg.y / 1000)));
      g.stroke();
    }
  }
  g.strokeStyle = 'rgba(255,255,255,.8)'; g.lineWidth = P * 0.08; g.lineCap = 'butt';
  g.strokeRect(px(0.3), py(0.3), (L - 0.6) * P, (H - 0.6) * P);
  for (const [y0, v] of [[0.3, 1], [H - 0.3, -1]]) {
    g.strokeRect(px(3.5), py(y0), 11 * P, v * 4.6 * P);
    for (const x0 of [0.3, L - 0.3]) { g.beginPath(); g.arc(px(x0), py(y0), P * 0.6, 0, Math.PI * 2); g.stroke(); }
  }
  /* Il fossato, dipinto per ultimo così taglia le linee del campo e i sentieri: la telecamera guarda verso l'alto del campo, quindi si vede la parete della sponda lontana (pietra
     che scurisce scendendo), poi l'acqua, e della sponda vicina solo il bordo. */
  const F = VISTA.fossato, f0 = CAMPO.crestaDa / 1000, f1 = CAMPO.crestaA / 1000, acqua0 = f0 + F.parete, acqua1 = f1 - F.bordo;
  let sfuma = g.createLinearGradient(0, py(f0), 0, py(acqua0));
  sfuma.addColorStop(0, '#9A917F'); sfuma.addColorStop(1, '#4F493F');
  g.fillStyle = sfuma; g.fillRect(0, py(f0), W, (acqua0 - f0) * P);
  const caso = semi(4107);
  g.strokeStyle = 'rgba(0,0,0,.22)'; g.lineWidth = 1.5;
  for (let x = 0; x < W; x += P * (0.5 + caso() * 0.5)) { g.beginPath(); g.moveTo(x, py(f0)); g.lineTo(x, py(acqua0)); g.stroke(); }
  sfuma = g.createLinearGradient(0, py(acqua0), 0, py(acqua1));
  sfuma.addColorStop(0, '#12566E'); sfuma.addColorStop(0.35, '#1E86A3'); sfuma.addColorStop(1, '#37B3C9');
  g.fillStyle = sfuma; g.fillRect(0, py(acqua0), W, (acqua1 - acqua0) * P);
  g.strokeStyle = 'rgba(255,255,255,.3)'; g.lineWidth = 2; g.lineCap = 'round';
  for (let i = 0; i < 46; i++) {
    const x = caso() * W, y = py(acqua0 + 0.2 + caso() * (acqua1 - acqua0 - 0.3)), l = P * (0.25 + caso() * 0.5);
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + l, y); g.stroke();
  }
  g.fillStyle = '#B9B09A'; g.fillRect(0, py(acqua1), W, F.bordo * P);
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8;
  return t;
}

const pietra = new T.MeshStandardMaterial({ color: '#D8D0BE', roughness: 0.92 });
const pietraScura = new T.MeshStandardMaterial({ color: '#B0A690', roughness: 0.95 });

/* Il centro del campo: le sponde di pietra lungo il fossato, i due ponti sulle corsie e le rocce ai lati. */
function fossato(scena) {
  const F = VISTA.fossato, da = Z(CAMPO.crestaDa), a = Z(CAMPO.crestaA), mezzo = (da + a) / 2, largoPonte = (CAMPO.varcoMezzo / 1000) * 2;
  // Le sponde: un cordolo basso sui due bordi, interrotto dove passano i ponti.
  const tratti = [], bordi = [-L / 2 - 1, ...CAMPO.varchi.flatMap((v) => [X(v.x) - largoPonte / 2 - F.ponte.spalla, X(v.x) + largoPonte / 2 + F.ponte.spalla]), L / 2 + 1];
  for (let i = 0; i < bordi.length; i += 2) tratti.push([bordi[i], bordi[i + 1]]);
  for (const [x0, x1] of tratti) for (const z of [da, a]) {
    const c = new T.Mesh(new T.BoxGeometry(x1 - x0, F.sponda, F.spondaLarga), pietraScura);
    c.position.set((x0 + x1) / 2, F.sponda / 2, z); c.castShadow = true; c.receiveShadow = true; scena.add(c);
  }
  for (const v of CAMPO.varchi) scena.add(ponte(X(v.x), mezzo, largoPonte, a - da));
  rocceAiLati(scena);
}

// Le assi del ponte dipinte su una tela: tavole di traverso rispetto a chi lo attraversa.
function assi() {
  const c = document.createElement('canvas'); c.width = 128; c.height = 256;
  const g = c.getContext('2d'), caso = semi(911);
  for (let y = 0; y < 256; y += 16) {
    const t = 150 + Math.floor(caso() * 26);
    g.fillStyle = `rgb(${t + 46},${t + 18},${t - 38})`; g.fillRect(0, y, 128, 16);
    g.fillStyle = 'rgba(60,36,14,.55)'; g.fillRect(0, y, 128, 2);
  }
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace;
  return t;
}

/* Un ponte: il piano di assi (più basso dell'anello delle unità, che deve vedersi sopra), due parapetti di pietra ai
   lati e quattro pilastri in testa. È largo quanto il varco e sporge un po' sulle due sponde. */
function ponte(x, z, largo, fascia) {
  const P = VISTA.fossato.ponte, g = new T.Group(), lungo = fascia + P.oltre * 2;
  const piano = new T.Mesh(new T.BoxGeometry(largo, P.piano, lungo), new T.MeshStandardMaterial({ map: assi(), roughness: 0.9 }));
  piano.position.y = P.piano / 2; piano.receiveShadow = true; g.add(piano);
  for (const s of [-1, 1]) {
    const par = new T.Mesh(new T.BoxGeometry(P.spalla, P.parapetto, lungo), pietra);
    par.position.set(s * (largo / 2 + P.spalla / 2), P.parapetto / 2, 0); par.castShadow = true; par.receiveShadow = true; g.add(par);
    for (const t of [-1, 1]) {
      const pil = new T.Mesh(new T.BoxGeometry(P.spalla * 1.9, P.pilastro, P.spalla * 1.9), pietraScura);
      pil.position.set(s * (largo / 2 + P.spalla / 2), P.pilastro / 2, t * lungo / 2); pil.castShadow = true; g.add(pil);
      const punta = new T.Mesh(new T.ConeGeometry(P.spalla * 1.5, P.spalla * 1.4, 4), pietra);
      punta.rotation.y = Math.PI / 4; punta.position.set(pil.position.x, P.pilastro + P.spalla * 0.7, pil.position.z); punta.castShadow = true; g.add(punta);
    }
  }
  g.position.set(x, 0, z);
  return g;
}

/* Le rocce del Titano ai due lati del fossato, fuori dal campo: sono i due capi del modello della cresta (in mezzo
   non c'è più niente da attraversare). Il modello si allarga come prima, finché i suoi due archi cadrebbero sui due
   ponti, e se ne tiene solo quello che sta oltre il bordo del campo; un torrione di pietra copre il taglio. */
function rocceAiLati(scena) {
  const F = VISTA.fossato, m = arena.get('cresta'), a = m && archi(m);
  const da = Z(CAMPO.crestaDa), fino = Z(CAMPO.crestaA), mezzo = (da + fino) / 2;
  if (a) {
    const [c1, c2] = a.centri, g1 = X(CAMPO.varchi[0].x), g2 = X(CAMPO.varchi[1].x);
    const sx = (g2 - g1) / (c2 - c1), sz = ((fino - da) * F.rocce.profonde) / (m.box.max.z - m.box.min.z), sy = VISTA.crestaLuce / a.luce;
    for (const lato of [-1, 1]) {
      const c = m.scena.clone(true);
      // si tiene la fetta tra «da» e «a» caselle oltre il bordo del campo, da questo lato
      const taglio = [new T.Plane(new T.Vector3(lato, 0, 0), -(L / 2 + F.rocce.da)), new T.Plane(new T.Vector3(-lato, 0, 0), L / 2 + F.rocce.a)];
      c.traverse((o) => { if (o.isMesh) { o.material = o.material.clone(); o.material.clippingPlanes = taglio; o.material.clipShadows = true; } });
      const g = new T.Group(); g.add(c);
      g.scale.set(sx, sy, sz);
      g.position.set(g1 - sx * c1, -m.box.min.y * sy, mezzo - sz * (m.box.min.z + m.box.max.z) / 2);
      scena.add(g);
    }
  }
  // I due torrioni in testa al fossato: coprono il taglio delle rocce e chiudono l'acqua ai lati.
  for (const lato of [-1, 1]) {
    const T0 = F.torrione, g = new T.Group();
    const corpo = new T.Mesh(new T.BoxGeometry(T0.largo, T0.alto, (fino - da) + T0.oltre * 2), pietraScura);
    corpo.position.y = T0.alto / 2; corpo.castShadow = true; corpo.receiveShadow = true; g.add(corpo);
    const m2 = T0.largo / 2, p2 = ((fino - da) + T0.oltre * 2) / 2;
    merli(g, [[-m2, -p2], [-m2, p2], [m2, p2], [m2, -p2]], T0.alto, 0.22, 3);
    g.position.set(lato * (L / 2 + F.rocce.da + T0.largo / 2 - 0.05), 0, mezzo);
    scena.add(g);
  }
}

// I merli lungo il bordo di un poligono (vertici a quota y), «quanti» per lato.
function merli(gruppo, vertici, y, dimensione, quanti) {
  for (let i = 0; i < vertici.length; i++) {
    const [ax, az] = vertici[i], [bx, bz] = vertici[(i + 1) % vertici.length];
    const verso = Math.atan2(bx - ax, bz - az);
    for (let j = 0; j < quanti; j++) {
      const k = (j + 0.5) / quanti;
      const m = new T.Mesh(new T.BoxGeometry(dimensione, dimensione * 1.1, dimensione * 0.8), pietra);
      m.position.set(ax + (bx - ax) * k, y + dimensione * 0.55, az + (bz - az) * k);
      m.rotation.y = verso + Math.PI / 2; m.castShadow = true; gruppo.add(m);
    }
  }
}
const poligono = (lati, r) => Array.from({ length: lati }, (_, i) => [Math.sin((i / lati) * Math.PI * 2) * r, Math.cos((i / lati) * Math.PI * 2) * r]);
const quadrato = (m) => [[-m, -m], [-m, m], [m, m], [m, -m]];

// Una bandierina nel colore della squadra in cima alla torre.
function bandiera(gruppo, y, colore) {
  const asta = new T.Mesh(new T.CylinderGeometry(0.035, 0.035, 1.1, 6), new T.MeshStandardMaterial({ color: '#2B2B30' }));
  asta.position.y = y + 0.55; gruppo.add(asta);
  const telo = new T.Mesh(new T.PlaneGeometry(0.6, 0.38), new T.MeshStandardMaterial({ color: colore, side: T.DoubleSide, emissive: colore, emissiveIntensity: 0.25 }));
  telo.position.set(0.32, y + 0.88, 0); telo.castShadow = true; gruppo.add(telo);
}

/* Una torre in forme semplici: la Guaita è un mastio quadrato su una base, la Cesta ha otto lati, il Montale cinque.
   Restituisce il gruppo e la quota della cima (da dove partono i palloni). */
export function creaTorre(nome, colore) {
  const vera = torreVera(nome, colore);
  if (vera) return vera;
  const g = new T.Group();
  const fascia = new T.MeshStandardMaterial({ color: colore, roughness: 0.5, emissive: colore, emissiveIntensity: 0.2 });
  let cima;
  if (nome === 'guaita') {
    const base = new T.Mesh(new T.BoxGeometry(3, 0.7, 3), pietraScura); base.position.y = 0.35; base.castShadow = base.receiveShadow = true; g.add(base);
    merli(g, quadrato(1.38), 0.7, 0.28, 4);
    const mastio = new T.Mesh(new T.BoxGeometry(2.1, 1.9, 2.1), pietra); mastio.position.y = 1.65; mastio.castShadow = mastio.receiveShadow = true; g.add(mastio);
    const banda = new T.Mesh(new T.BoxGeometry(2.16, 0.22, 2.16), fascia); banda.position.y = 2.35; g.add(banda);
    cima = 2.6;
    merli(g, quadrato(0.95), cima - 0.05, 0.27, 3);
  } else {
    const lati = nome === 'cesta' ? 8 : 5, r = 1.0, alta = nome === 'cesta' ? 1.9 : 2.2;
    const base = new T.Mesh(new T.CylinderGeometry(r + 0.15, r + 0.25, 0.45, lati), pietraScura); base.position.y = 0.22; base.castShadow = base.receiveShadow = true; g.add(base);
    const fusto = new T.Mesh(new T.CylinderGeometry(r, r + 0.06, alta, lati), pietra); fusto.position.y = 0.45 + alta / 2; fusto.castShadow = fusto.receiveShadow = true; g.add(fusto);
    const banda = new T.Mesh(new T.CylinderGeometry(r + 0.04, r + 0.04, 0.2, lati), fascia); banda.position.y = 0.45 + alta - 0.25; g.add(banda);
    cima = 0.45 + alta;
    merli(g, poligono(lati, r - 0.08), cima - 0.05, 0.24, 2);
  }
  const porta = new T.Mesh(new T.BoxGeometry(0.5, 0.75, 0.05), new T.MeshStandardMaterial({ color: '#3A2A1C' }));
  porta.position.set(0, 0.8, nome === 'guaita' ? 1.07 : 1.0); g.add(porta);
  bandiera(g, cima, colore);
  return { gruppo: g, cima };
}

/* Una torre dal modello: alta quanto dice VISTA.torri, poggiata sul prato e centrata sul suo posto, con il disco
   nel colore della squadra sotto e la bandierina in cima all'asta. */
function torreVera(nome, colore) {
  const m = arena.get(nome);
  if (!m) return null;
  const alta = VISTA.torri[nome], k = alta / (m.box.max.y - m.box.min.y);
  const cx = (m.box.min.x + m.box.max.x) / 2, cz = (m.box.min.z + m.box.max.z) / 2;
  const g = new T.Group(), c = m.scena.clone(true);
  c.scale.setScalar(k); c.position.set(-cx * k, -m.box.min.y * k, -cz * k);
  g.add(c);
  const r = TORRI[nome].raggio / 1000 * VISTA.discoTorre;
  const disco = new T.Mesh(new T.CircleGeometry(r, 40), new T.MeshBasicMaterial({ color: colore, transparent: true, opacity: VISTA.discoVisto, depthWrite: false }));
  disco.rotation.x = -Math.PI / 2; disco.position.y = 0.025; g.add(disco);
  const bordo = new T.Mesh(new T.RingGeometry(r * 0.93, r, 48), new T.MeshBasicMaterial({ color: colore, transparent: true, opacity: 0.9, depthWrite: false }));
  bordo.rotation.x = -Math.PI / 2; bordo.position.y = 0.03; g.add(bordo);
  // La bandierina appesa alla punta dell'asta, che sta più in alto di tutto.
  const telo = new T.Mesh(new T.PlaneGeometry(0.62, 0.4), new T.MeshStandardMaterial({ color: colore, side: T.DoubleSide, emissive: colore, emissiveIntensity: 0.3 }));
  telo.position.set((m.punta.x - cx) * k + 0.33, alta - 0.25, (m.punta.z - cz) * k); telo.castShadow = true; g.add(telo);
  return { gruppo: g, cima: alta * VISTA.torri.cima };
}

// Le macerie di una torre caduta: blocchi di pietra sparsi, sempre uguali per la stessa torre.
export function macerie(raggio, seme) {
  const g = new T.Group(), r = semi(seme);
  for (let i = 0; i < 14; i++) {
    const d = 0.25 + r() * 0.45, m = new T.Mesh(new T.BoxGeometry(d, d * 0.7, d), r() < 0.5 ? pietra : pietraScura);
    const a = r() * Math.PI * 2, q = r() * raggio;
    m.position.set(Math.cos(a) * q, d * 0.3, Math.sin(a) * q); m.rotation.set(r(), r() * 3, r()); m.castShadow = true; g.add(m);
  }
  return g;
}

// Bordo campo e spalti con il pubblico: gradoni scuri e figurine colorate (una sola geometria per tutte).
function spalti(scena, colori) {
  const r = semi(97), gradone = new T.MeshStandardMaterial({ color: '#23232B', roughness: 0.9 });
  const tinte = [...colori, '#FFFFFF', '#2A2A33', '#4B06FC'].map((c) => new T.Color(c));
  const posti = [];
  const fila = (x0, z0, lungo, verso, asse) => {
    for (let k = 0; k < 4; k++) {
      const largo = asse === 'z' ? 1 : lungo, prof = asse === 'z' ? lungo : 1, alto = 0.5 + k * 0.55;
      const m = new T.Mesh(new T.BoxGeometry(largo, alto, prof), gradone);
      const d = k * verso;
      m.position.set(asse === 'z' ? x0 + d : x0, alto / 2, asse === 'z' ? z0 : z0 + d); m.receiveShadow = true; scena.add(m);
      for (let i = 0; i < lungo / 0.55; i++) if (r() < 0.8) {
        const t = -lungo / 2 + 0.3 + i * 0.55;
        posti.push([asse === 'z' ? x0 + d : x0 + t, alto, asse === 'z' ? z0 + t : z0 + d]);
      }
    }
  };
  fila(-L / 2 - 2.2, 0, H + 4, -1, 'z');
  fila(L / 2 + 2.2, 0, H + 4, 1, 'z');
  fila(0, -H / 2 - 2.4, L + 3, -1, 'x');
  fila(0, H / 2 + 2.4, L + 3, 1, 'x');
  const folla = new T.InstancedMesh(new T.CapsuleGeometry(0.13, 0.22, 2, 6), new T.MeshLambertMaterial(), posti.length), m4 = new T.Matrix4();
  posti.forEach((p, i) => { m4.makeTranslation(p[0] + (r() - 0.5) * 0.15, p[1] + 0.25, p[2] + (r() - 0.5) * 0.15); folla.setMatrixAt(i, m4); folla.setColorAt(i, tinte[Math.floor(r() * tinte.length)]); });
  scena.add(folla);
  // I cartelloni attorno al campo, senza scritte.
  const cartellone = (largo) => {
    const g = new T.Group();
    const corpo = new T.Mesh(new T.BoxGeometry(largo, 0.45, 0.12), new T.MeshStandardMaterial({ color: '#4B06FC', emissive: '#4B06FC', emissiveIntensity: 0.25 }));
    corpo.position.y = 0.225; corpo.castShadow = true; g.add(corpo);
    return g;
  };
  for (const s of [-1, 1]) {
    const a = cartellone(H + 2.2); a.rotation.y = Math.PI / 2; a.position.set(s * (L / 2 + 1.05), 0, 0); scena.add(a);
    const b = cartellone(L + 2.2); b.position.set(0, 0, s * (H / 2 + 1.05)); scena.add(b);
  }
}

// Monta tutta l'arena nella scena. I colori sono quello mio e quello suo.
export function montaArena(scena, colori) {
  const terreno = new T.Mesh(new T.PlaneGeometry(100, 100), new T.MeshStandardMaterial({ color: '#17171D', roughness: 1 }));
  terreno.rotation.x = -Math.PI / 2; terreno.position.y = -0.02; scena.add(terreno);
  const campo = new T.Mesh(new T.PlaneGeometry(L + 2, H + 2), new T.MeshStandardMaterial({ map: prato(), roughness: 0.95 }));
  campo.rotation.x = -Math.PI / 2; campo.receiveShadow = true; scena.add(campo);
  fossato(scena);
  spalti(scena, colori);
}

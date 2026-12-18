/* L'arena 3D di Tre Torri: prato, al centro il fossato con i due ponti sulle corsie (Ponte San Francesco e Ponte
   della Fratta), ai lati le rocce del Monte Titano, torri Guaita, Cesta e Montale, la cornice di pietra attorno al
   campo e la piazza in festa davanti (festoni, stemma, casse e barili, niente pubblico come nel video). Torri e rocce vengono dai modelli 3D (arena/<nome>.glb), prato, lastre, acqua e muro da
   quattro immagini dipinte (arena/<nome>.webp); se un file manca si usano forme semplici e colori pieni.
   Alex, 12/12: in mezzo niente struttura da attraversare; si passa su un ponte che si vede, le strutture ai lati.
   Per le regole non cambia niente: la fascia del fossato è quella di sempre (CAMPO.crestaDa–crestaA) e i ponti sono
   i due varchi. Una casella = un'unità del mondo; il centro del campo è l'origine e il giocatore 0 sta verso la
   telecamera. */
import * as T from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { CAMPO, TORRI, VISTA, PERSONAGGI } from '../sim/config.js';

const L = CAMPO.largo / 1000, H = CAMPO.lungo / 1000;
export const X = (x) => x / 1000 - L / 2;
export const Z = (y) => y / 1000 - H / 2;

/* I modelli dell'arena, letti una volta. Di ognuno si tengono la scena, la scatola che lo contiene e la punta più
   alta (l'asta della bandiera, sulle torri). */
const arena = new Map();
/* Le immagini dipinte del terreno, lette una volta: il colore accanto è quello che si usa se l'immagine manca. */
const TINTE = { erba: '#55AA40', lastre: '#CDB48C', acqua: '#1E9DB3', muro: '#B9B09A' };
const dipinti = new Map();
// conPaesaggio: anche i pezzi del paesaggio attorno al campo (solo la partita li usa)
export async function caricaArena(base = '', conPaesaggio = false) {
  // torri e cresta sono compresse con Meshopt (scripts/personaggi-leggeri.mjs, lato 1024)
  const caricatore = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  const immagini = Object.keys(TINTE).map(async (nome) => {
    try {
      const im = new Image();
      im.src = base + PERSONAGGI.arena + nome + '.webp';
      await im.decode();
      dipinti.set(nome, im);
    } catch (e) { console.warn('arena: immagine non caricata', nome, e); }
  });
  // i pezzi del paesaggio (albero, cespuglio, massi, porta) servono solo nella partita: se mancano restano le forme semplici
  // la cresta serve solo per le rocce ai lati del fossato, che nella partita possono mancare (VISTA.fossato.rocce.partita)
  const cresta = conPaesaggio && !VISTA.fossato.rocce.partita ? [] : ['cresta'];
  await Promise.all([...immagini, ...['guaita', 'cesta', ...cresta, ...(conPaesaggio ? VISTA.paesaggio.modelli : [])].map(async (nome) => {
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
  })]);
}

// Con cosa riempire un pezzo di tela: l'immagine dipinta ripetuta ogni tante caselle (P punti per casella), o il suo colore.
function motivo(g, nome, P) {
  const im = dipinti.get(nome);
  if (!im) return TINTE[nome];
  const m = g.createPattern(im, 'repeat');
  m.setTransform(new DOMMatrix().scale((VISTA.campo.passo[nome] * P) / im.width));
  return m;
}

/* Il materiale di un pezzo 3D largo e lungo tante caselle: la stessa immagine dipinta, ripetuta al suo passo.
   tinta la scurisce o la colora (bianco: com'è). */
function dipinto(nome, largo, lungo, tinta = '#FFFFFF') {
  const im = dipinti.get(nome), passo = VISTA.campo.passo[nome];
  if (!im) return new T.MeshStandardMaterial({ color: new T.Color(TINTE[nome]).multiply(new T.Color(tinta)), roughness: 0.92 });
  const t = new T.Texture(im);
  t.colorSpace = T.SRGBColorSpace; t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 4;
  t.repeat.set(Math.max(0.2, largo / passo), Math.max(0.2, lungo / passo)); t.needsUpdate = true;
  return new T.MeshStandardMaterial({ map: t, color: tinta, roughness: 0.92 });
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

/* Una lastra dipinta come nella foto del genere: il suo tono, una fascia di luce sul bordo alto e una più
   sottile a sinistra, una d'ombra sul bordo basso e una più sottile a destra. luce e ombra sono [larghezza in
   caselle, forza]; P sono i punti di tela per casella. */
function lastra(g, x, y, w, h, tono, luce, ombra, P) {
  if (tono) { g.fillStyle = tono; g.fillRect(x, y, w, h); }
  const l = P * luce[0], o = P * ombra[0];
  g.fillStyle = `rgba(255,255,255,${luce[1]})`; g.fillRect(x, y, w, l); g.fillRect(x, y + l, l * 0.6, h - l);
  g.fillStyle = `rgba(0,0,0,${ombra[1]})`; g.fillRect(x, y + h - o, w, o); g.fillRect(x + w - o * 0.6, y, o * 0.6, h - o);
}

/* Un piano di lastre di pietra largo w e lungo h caselle, una lastra per casella in due toni a turno, con un
   giunto scuro attorno a ognuna; con «filo» un bordo nel colore della squadra. Serve ai basamenti e ai ponti. */
function telaLastre(w, h, toni, giunto, filo = null) {
  const P = 64, S = VISTA.campo.tessera, c = document.createElement('canvas'); c.width = Math.round(w * P); c.height = Math.round(h * P);
  const g = c.getContext('2d'), sp = P * VISTA.campo.sentiero.spazio;
  g.fillStyle = giunto; g.fillRect(0, 0, c.width, c.height);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    lastra(g, x * P + sp, y * P + sp, Math.min(P, (w - x) * P) - sp * 2, Math.min(P, (h - y) * P) - sp * 2, toni[(x + y) % 2], S.luce, S.ombra, P);
  }
  if (filo) {
    const B = VISTA.campo.basamenti, f = B.filo * P;
    g.globalAlpha = B.filoVisto; g.strokeStyle = filo; g.lineWidth = f;
    g.strokeRect(f * 1.5, f * 1.5, c.width - f * 3, c.height - f * 3); g.globalAlpha = 1;
  }
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4;
  return t;
}

/* Il pallone inciso su una lastra del prato, al centro della casella x, y: un cerchio scavato (ombra in alto,
   luce in basso) e il pentagono in mezzo. */
function inciso(g, cx, cy, P) {
  const r = P * 0.27;
  g.lineWidth = P * 0.045;
  g.strokeStyle = 'rgba(255,255,255,.16)'; g.beginPath(); g.arc(cx, cy + P * 0.025, r, 0, Math.PI * 2); g.stroke();
  g.strokeStyle = 'rgba(16,48,20,.26)'; g.beginPath(); g.arc(cx, cy, r, 0, Math.PI * 2); g.stroke();
  g.fillStyle = 'rgba(16,48,20,.2)'; g.beginPath();
  for (let k = 0; k < 5; k++) { const a = -Math.PI / 2 + (k * Math.PI * 2) / 5; g[k ? 'lineTo' : 'moveTo'](cx + Math.cos(a) * r * 0.42, cy + Math.sin(a) * r * 0.42); }
  g.closePath(); g.fill();
}

/* Il terreno dipinto su una tela, come il pavimento della foto del genere ma a prato: tutto attorno l'anello di
   blocchi di pietra; dentro il prato fatto di tessere di una casella, ognuna di un tono appena diverso, con i giunti,
   la luce in alto e l'ombra in basso; qualche pallone inciso; le linee del campo; i sentieri di lastre chiare dai
   ponti alle torri e il letto del fossato. L'acqua non è qui: scorre su un piano suo. */
function prato() {
  const C = VISTA.campo, P = C.punti, W = (L + 2) * P, Hh = (H + 2) * P, S = C.tessera, caso = semi(S.seme);
  const c = document.createElement('canvas'); c.width = W; c.height = Hh;
  const g = c.getContext('2d');
  const px = (x) => (x + 1) * P, py = (y) => (y + 1) * P;
  // L'anello di pietra: un blocco per casella fuori dal campo.
  g.fillStyle = C.bordo.giunto; g.fillRect(0, 0, W, Hh);
  const sp = P * C.sentiero.spazio;
  for (let y = 0; y < H + 2; y++) for (let x = 0; x < L + 2; x++) {
    if (x > 0 && x < L + 1 && y > 0 && y < H + 1) continue;
    lastra(g, x * P + sp, y * P + sp, P - sp * 2, P - sp * 2, C.bordo.toni[(x + y) % 2], S.luce, S.ombra, P);
  }
  // Il prato: il colore medio e sopra, leggera, l'erba dipinta.
  g.fillStyle = C.erba; g.fillRect(px(0), py(0), L * P, H * P);
  const erba = motivo(g, 'erba', P);
  if (typeof erba !== 'string') { g.globalAlpha = C.grana; g.fillStyle = erba; g.fillRect(px(0), py(0), L * P, H * P); g.globalAlpha = 1; }
  /* Le tessere: ognuna appena più chiara o più scura, con luce e ombra leggere sui bordi, e le strisce di taglio
     larghe due caselle (una sì e una no più scure). */
  const luce = [S.luce[0], S.luce[1] * S.prato], ombra = [S.ombra[0], S.ombra[1] * S.prato];
  for (let y = 0; y < H; y++) for (let x = 0; x < L; x++) {
    const v = (caso() * 2 - 1) * S.varia;
    g.fillStyle = v > 0 ? `rgba(255,255,225,${v})` : `rgba(0,24,0,${-v})`; g.fillRect(px(x), py(y), P, P);
    if (Math.floor(y / 2) % 2) { g.fillStyle = `rgba(6,70,24,${C.strisce})`; g.fillRect(px(x), py(y), P, P); }
    lastra(g, px(x), py(y), P, P, null, luce, ombra, P);
  }
  g.strokeStyle = S.giunto; g.lineWidth = S.giuntoLargo * P;
  g.beginPath();
  for (let x = 0; x <= L; x++) { g.moveTo(px(x), py(0)); g.lineTo(px(x), py(H)); }
  for (let y = 0; y <= H; y++) { g.moveTo(px(0), py(y)); g.lineTo(px(L), py(y)); }
  g.stroke();
  for (const [x, y] of C.incise) for (const yy of [y, H - 1 - y]) inciso(g, px(x + 0.5), py(yy + 0.5), P);
  // L'ombra della cornice: il prato scurisce appena verso i quattro bordi.
  for (const [x0, y0, x1, y1] of [[0, 0, 0, 0.6], [0, H, 0, H - 0.6], [0, 0, 0.6, 0], [L, 0, L - 0.6, 0]]) {
    const sf = g.createLinearGradient(px(x0), py(y0), px(x1), py(y1));
    sf.addColorStop(0, 'rgba(10,40,16,.22)'); sf.addColorStop(1, 'rgba(10,40,16,0)');
    g.fillStyle = sf; g.fillRect(px(0), py(0), L * P, H * P);
  }
  // Le linee del campo, come dipinte sulle tessere.
  g.globalAlpha = C.linee; g.strokeStyle = '#FFFFFF'; g.lineWidth = P * 0.08; g.lineCap = 'butt';
  g.strokeRect(px(0.45), py(0.45), (L - 0.9) * P, (H - 0.9) * P);
  for (const [y0, v] of [[0.45, 1], [H - 0.45, -1]]) {
    g.strokeRect(px(3.5), py(y0), 11 * P, v * 4.45 * P);
    for (const x0 of [0.45, L - 0.45]) { g.beginPath(); g.arc(px(x0), py(y0), P * 0.6, 0, Math.PI * 2); g.stroke(); }
  }
  g.globalAlpha = 1;
  /* I sentieri: dal ponte giù fino all'altezza della Guaita, poi di lato fino a lei. Una lastra per casella, sulle
     caselle il cui centro sta sul percorso. */
  const tg = TORRI.guaita, D = C.sentiero, caselle = new Set();
  for (const lato of [0, 1]) {
    const yy = (y) => (lato ? H - y : y), riga = Math.floor(yy(tg.y / 1000)), fiume = lato ? CAMPO.crestaDa / 1000 : CAMPO.crestaA / 1000;
    for (const v of CAMPO.varchi) {
      const colonna = Math.floor(v.x / 1000), y0 = Math.min(fiume, yy(tg.y / 1000)), y1 = Math.max(fiume, yy(tg.y / 1000));
      for (let r = 0; r < H; r++) if (r + 0.5 >= y0 && r + 0.5 <= y1) caselle.add(colonna + ',' + r);
      const x0 = Math.min(v.x, tg.x) / 1000, x1 = Math.max(v.x, tg.x) / 1000;
      for (let k = 0; k < L; k++) if (k + 0.5 >= x0 && k + 0.5 <= x1) caselle.add(k + ',' + riga);
    }
  }
  for (const chiave of caselle) {
    const [x, y] = chiave.split(',').map(Number), m = (1 - D.largo) / 2;
    g.fillStyle = D.giunto; g.fillRect(px(x + m), py(y + m), D.largo * P, D.largo * P);
    lastra(g, px(x + m) + sp, py(y + m) + sp, D.largo * P - sp * 2, D.largo * P - sp * 2, D.toni[(x + y) % 2], S.luce, S.ombra, P);
  }
  /* Il fossato, dipinto per ultimo così taglia le linee del campo e i sentieri: la telecamera guarda verso l'alto del
     campo, quindi si vede la parete della sponda lontana (muro che scurisce scendendo), poi il fondo sotto l'acqua. */
  const F = VISTA.fossato, f0 = CAMPO.crestaDa / 1000, f1 = CAMPO.crestaA / 1000, acqua0 = f0 + F.parete;
  g.fillStyle = motivo(g, 'muro', P); g.fillRect(0, py(f0), W, (acqua0 - f0) * P);
  const sfuma = g.createLinearGradient(0, py(f0), 0, py(acqua0));
  sfuma.addColorStop(0, 'rgba(30,24,16,.15)'); sfuma.addColorStop(1, 'rgba(20,30,34,.75)');
  g.fillStyle = sfuma; g.fillRect(0, py(f0), W, (acqua0 - f0) * P);
  g.fillStyle = '#12566E'; g.fillRect(0, py(acqua0), W, (f1 - acqua0) * P);
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8;
  return t;
}

/* I basamenti di pietra sotto le torri, come nella foto del genere: una lastra quadrata appena rialzata, divisa in
   lastre di una casella, col filo nel colore di chi la difende. Restano anche quando la torre cade. */
function basamenti(scena, colori) {
  const B = VISTA.campo.basamenti, lato = new T.MeshStandardMaterial({ color: B.lato, roughness: 0.9 });
  for (const chi of [0, 1]) for (const [nome, t] of Object.entries(TORRI)) {
    const n = (t.base * 2) / 1000, sopra = new T.MeshStandardMaterial({ map: telaLastre(n, n, B.toni, VISTA.campo.sentiero.giunto, colori[chi]), roughness: 0.9 });
    const m = new T.Mesh(new T.BoxGeometry(n, B.alto, n), [lato, lato, sopra, lato, lato, lato]);
    m.position.set(X(t.x), B.alto / 2, Z(chi ? CAMPO.lungo - t.y : t.y)); m.receiveShadow = true;
    scena.add(m);
  }
}

const pietra = new T.MeshStandardMaterial({ color: '#D8D0BE', roughness: 0.92 });
const pietraScura = new T.MeshStandardMaterial({ color: '#B0A690', roughness: 0.95 });

/* Il centro del campo: le sponde di pietra lungo il fossato, i due ponti sulle corsie e le rocce ai lati. */
function fossato(scena, partita = false) {
  const F = VISTA.fossato, da = Z(CAMPO.crestaDa), a = Z(CAMPO.crestaA), mezzo = (da + a) / 2, largoPonte = (CAMPO.varcoMezzo / 1000) * 2;
  /* L'acqua: un piano tra la parete lontana e la sponda vicina, più scuro verso la parete, con l'immagine dipinta
     che scorre piano di lato (la muove «anima»). */
  const fonda = (a - da) - F.parete - F.bordo, piano = new T.PlaneGeometry(L + 2, fonda);
  const scuro = new T.Color(VISTA.campo.acqua.fondo), chiaro = new T.Color('#FFFFFF');
  piano.setAttribute('color', new T.Float32BufferAttribute([scuro, scuro, chiaro, chiaro].flatMap((c) => [c.r, c.g, c.b]), 3));
  const mAcqua = dipinto('acqua', L + 2, fonda, VISTA.campo.acqua.tinta);
  mAcqua.vertexColors = true; mAcqua.roughness = 0.35;
  const acqua = new T.Mesh(piano, mAcqua);
  acqua.rotation.x = -Math.PI / 2; acqua.position.set(0, 0.012, da + F.parete + fonda / 2); acqua.receiveShadow = true; scena.add(acqua);
  // Le sponde: un cordolo basso sui due bordi, interrotto dove passano i ponti.
  const tratti = [], bordi = [-L / 2 - 1, ...CAMPO.varchi.flatMap((v) => [X(v.x) - largoPonte / 2 - F.ponte.spalla, X(v.x) + largoPonte / 2 + F.ponte.spalla]), L / 2 + 1];
  for (let i = 0; i < bordi.length; i += 2) tratti.push([bordi[i], bordi[i + 1]]);
  for (const [x0, x1] of tratti) for (const z of [da, a]) {
    const c = new T.Mesh(new T.BoxGeometry(x1 - x0, F.sponda, F.spondaLarga), dipinto('muro', x1 - x0, F.spondaLarga * 2));
    c.position.set((x0 + x1) / 2, F.sponda / 2, z); c.castShadow = true; c.receiveShadow = true; scena.add(c);
  }
  for (const v of CAMPO.varchi) scena.add(ponte(X(v.x), mezzo, largoPonte, a - da));
  ninfee(scena, da + F.parete + 0.1, a - F.bordo - 0.1, largoPonte);
  rocceAiLati(scena, partita);
  return (ora) => { if (mAcqua.map) mAcqua.map.offset.x = ora * VISTA.campo.acqua.scorre; };
}

// Le assi di legno dipinte su una tela (casse e paletti della piazza): tavole di traverso.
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

/* Le ninfee sull'acqua, tra z0 e z1 e lontane dai ponti: foglie tonde con lo spicchio tagliato, girate a caso, e
   su alcune un fiore rosa. Foglie e fiori sono due soli pezzi ripetuti. */
function ninfee(scena, z0, z1, largoPonte) {
  const N = VISTA.fossato.ninfee, r = semi(N.seme), posti = [];
  for (let k = 0; k < N.quante * 20 && posti.length < N.quante; k++) {
    const x = (r() * 2 - 1) * (L / 2 + 0.6), z = z0 + r() * (z1 - z0), raggio = N.grande[0] + r() * (N.grande[1] - N.grande[0]);
    if (CAMPO.varchi.some((v) => Math.abs(x - X(v.x)) < largoPonte / 2 + N.ponti + raggio)) continue;
    if (posti.some((p) => Math.hypot(p.x - x, p.z - z) < p.raggio + raggio + 0.1)) continue;
    posti.push({ x, z, raggio, giro: r() * Math.PI * 2, fiore: r() < N.fiori });
  }
  const pezzo = new T.Object3D();
  const foglie = new T.InstancedMesh(new T.CircleGeometry(1, 18, 0.35, Math.PI * 2 - 0.7).rotateX(-Math.PI / 2), new T.MeshStandardMaterial({ color: N.foglia, roughness: 0.6 }), posti.length);
  posti.forEach((p, i) => { pezzo.position.set(p.x, 0.03, p.z); pezzo.rotation.set(0, p.giro, 0); pezzo.scale.setScalar(p.raggio); pezzo.updateMatrix(); foglie.setMatrixAt(i, pezzo.matrix); });
  foglie.receiveShadow = true; scena.add(foglie);
  const conFiore = posti.filter((p) => p.fiore);
  const fiori = new T.InstancedMesh(new T.ConeGeometry(0.5, 0.6, 6).translate(0, 0.3, 0), new T.MeshStandardMaterial({ color: N.fiore, roughness: 0.5, flatShading: true }), Math.max(1, conFiore.length));
  conFiore.forEach((p, i) => { pezzo.position.set(p.x, 0.03, p.z); pezzo.rotation.set(0, p.giro, 0); pezzo.scale.setScalar(p.raggio * 0.55); pezzo.updateMatrix(); fiori.setMatrixAt(i, pezzo.matrix); });
  fiori.count = conFiore.length; fiori.castShadow = true; scena.add(fiori);
}

/* Un ponte di pietra chiara come quelli della foto del genere: il piano di lastre (più basso dell'anello delle
   unità, che deve vedersi sopra), due parapetti ai lati e quattro pilastri in testa. È largo quanto il varco e
   sporge un po' sulle due sponde. */
function ponte(x, z, largo, fascia) {
  const P = VISTA.fossato.ponte, g = new T.Group(), lungo = fascia + P.oltre * 2;
  const D = VISTA.campo.sentiero, piano = new T.Mesh(new T.BoxGeometry(largo, P.piano, lungo), new T.MeshStandardMaterial({ map: telaLastre(largo, lungo, D.toni, D.giunto), roughness: 0.9 }));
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
   ponti, e se ne tiene solo quello che sta oltre il bordo del campo; un torrione di pietra copre il taglio.
   Nella partita (VISTA.fossato.rocce.partita) le rocce non ci sono: così allungate, sul bordo dello schermo del
   telefono si vedevano come una macchia sfocata (Alex, 16/12). Il plastico della home le tiene. */
function rocceAiLati(scena, partita) {
  const F = VISTA.fossato, m = (!partita || F.rocce.partita) && arena.get('cresta'), a = m && archi(m);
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
  // questa torre di riserva usa i materiali di tutte: non si accende da sola quando è colpita, trema soltanto
  return { gruppo: g, cima, materiali: [] };
}

/* Le crepe sulla facciata di una torre messa male: righe scure spezzate che scendono dall'alto e si ramificano, con
   un filo chiaro accanto che le fa sembrare incise. Una sola tela per tutte le torri, sempre uguale (seme). */
let telaCrepe = null;
export function crepe() {
  if (telaCrepe) return telaCrepe;
  const C = VISTA.torreColpita, c = document.createElement('canvas'); c.width = c.height = 128;
  const g = c.getContext('2d'), caso = semi(C.seme);
  const riga = (x, y, lungo, giro, spessore) => {
    const punti = [[x, y]];
    for (let i = 0; i < 5 && lungo > 4; i++) {
      giro += (caso() - 0.5) * 1.1; lungo *= 0.8;
      x += Math.sin(giro) * lungo; y += Math.cos(giro) * lungo; punti.push([x, y]);
      // a metà strada, a volte, un ramo più sottile
      if (i === 1 && caso() < 0.6) riga(x, y, lungo * 0.7, giro + (caso() < 0.5 ? -0.9 : 0.9), spessore * 0.6);
    }
    for (const [colore, sposta, largo] of [['rgba(255,240,220,.35)', 1.2, spessore], ['rgba(38,26,18,.9)', 0, spessore]]) {
      g.strokeStyle = colore; g.lineWidth = largo; g.lineJoin = g.lineCap = 'round';
      g.beginPath(); punti.forEach(([px, py], i) => (i ? g.lineTo(px + sposta, py + sposta) : g.moveTo(px + sposta, py + sposta))); g.stroke();
    }
  };
  for (let i = 0; i < C.righe; i++) riga(14 + caso() * 100, caso() * 30, 28 + caso() * 14, (caso() - 0.5) * 0.8, 5);
  telaCrepe = new T.CanvasTexture(c); telaCrepe.colorSpace = T.SRGBColorSpace;
  return telaCrepe;
}

/* Il materiale di una torre con gli stendardi bianchi nel colore della squadra (VISTA.stendardi): uno per materiale e
   colore, così le sei torri ne usano pochi. */
const tinte = new Map();
function tinti(mat, colore) {
  const chiave = mat.uuid + colore;
  if (tinte.has(chiave)) return tinte.get(chiave);
  const t = mat.clone(), S = VISTA.stendardi, tinta = new T.Color(colore);
  t.onBeforeCompile = (sh) => {
    sh.uniforms.tinta = { value: tinta };
    sh.fragmentShader = 'uniform vec3 tinta;\n' + sh.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
      vec3 chiara = pow(max(diffuseColor.rgb, vec3(0.0)), vec3(1.0 / 2.2));
      float basso = min(min(chiara.r, chiara.g), chiara.b), alto = max(max(chiara.r, chiara.g), chiara.b);
      float bianco = smoothstep(${S.chiaro.toFixed(3)} - ${S.sfuma.toFixed(3)}, ${S.chiaro.toFixed(3)}, basso)
        * (1.0 - smoothstep(${S.grigio.toFixed(3)}, ${(S.grigio + S.sfuma).toFixed(3)}, alto - basso));
      diffuseColor.rgb = mix(diffuseColor.rgb, tinta * (0.35 + 0.75 * dot(diffuseColor.rgb, vec3(0.3333))), bianco);`);
  };
  t.customProgramCacheKey = () => 'stendardi';
  tinte.set(chiave, t);
  return t;
}

/* Una torre dal modello: alta e larga al massimo quanto dice VISTA.torri, poggiata sul suo basamento e centrata sul
   suo posto, con la bandierina in cima all'asta. */
function torreVera(nome, colore) {
  // Cesta e Montale sono la stessa torre laterale (arena/cesta.glb)
  const m = arena.get(nome === 'montale' ? 'cesta' : nome);
  if (!m) return null;
  const { max, min } = m.box, largo = Math.max(max.x - min.x, max.z - min.z);
  const k = Math.min(VISTA.torri[nome] / (max.y - min.y), VISTA.torri.larghe[nome] / largo), alta = (max.y - min.y) * k;
  const cx = (m.box.min.x + m.box.max.x) / 2, cz = (m.box.min.z + m.box.max.z) / 2;
  const g = new T.Group(), c = m.scena.clone(true);
  /* Ogni torre ha i suoi materiali (copie di quelli tinti, con lo stesso disegno): così quando è colpita si accende
     solo lei. */
  const propri = new Map();
  c.traverse((o) => {
    if (!o.isMesh) return;
    const base = tinti(o.material, colore);
    if (!propri.has(base)) {
      const m2 = base.clone();
      m2.onBeforeCompile = base.onBeforeCompile; m2.customProgramCacheKey = base.customProgramCacheKey;
      propri.set(base, m2);
    }
    o.material = propri.get(base);
  });
  c.scale.setScalar(k); c.position.set(-cx * k, -m.box.min.y * k, -cz * k);
  // il modello ha la porta verso chi lo guarda: girato, ogni torre guarda l'avversario e di quelle nemiche si vede la porta
  const girata = new T.Group(); girata.rotation.y = Math.PI; girata.add(c);
  girata.position.y = VISTA.campo.basamenti.alto;
  g.add(girata);
  // La bandierina appesa alla punta dell'asta, che sta più in alto di tutto.
  const telo = new T.Mesh(new T.PlaneGeometry(0.62, 0.4), new T.MeshStandardMaterial({ color: colore, side: T.DoubleSide, emissive: colore, emissiveIntensity: 0.3 }));
  telo.position.set((cx - m.punta.x) * k + 0.33, alta - 0.25 + VISTA.campo.basamenti.alto, (cz - m.punta.z) * k); telo.castShadow = true; g.add(telo);
  return { gruppo: g, cima: alta * VISTA.torri.cima, materiali: [...propri.values()].filter((x) => x.emissive) };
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

/* La cornice attorno al campo: un muretto di pietra sui quattro lati, interrotto dove il fossato esce dai fianchi,
   con sopra, sui due lati corti, una fascia nel colore di chi difende quella metà, e quattro pilastri d'angolo con
   la bandierina. Sta fuori dal campo: non copre le caselle del bordo. */
function cornice(scena, colori) {
  const K = VISTA.campo.cornice, lx = L / 2 + K.fuori, lz = H / 2 + K.fuori;
  const da = Z(CAMPO.crestaDa) - VISTA.fossato.torrione.oltre, a = Z(CAMPO.crestaA) + VISTA.fossato.torrione.oltre;
  // senza colore, un muretto di sola pietra (i lati lunghi)
  const muretto = (x, z, largo, lungo, colore) => {
    const m = new T.Mesh(new T.BoxGeometry(largo, K.alta, lungo), dipinto('muro', Math.max(largo, lungo), K.larga * 2));
    m.position.set(x, K.alta / 2, z); m.castShadow = true; m.receiveShadow = true; scena.add(m);
    if (!colore) return;
    const f = new T.Mesh(new T.BoxGeometry(largo > lungo ? largo : K.fascia, K.fasciaAlta, largo > lungo ? K.fascia : lungo),
      new T.MeshStandardMaterial({ color: colore, roughness: 0.55, emissive: colore, emissiveIntensity: 0.22 }));
    f.position.set(x, K.alta + K.fasciaAlta / 2, z); scena.add(f);
  };
  // Il giocatore 0 sta verso la telecamera: la sua metà è quella con z positivo.
  for (const [lato, z0, z1] of [[1, -lz, da], [0, a, lz]]) {
    for (const s of [-1, 1]) muretto(s * lx, (z0 + z1) / 2, K.larga, z1 - z0, null);
    muretto(0, lato ? -lz : lz, lx * 2, K.larga, colori[lato]);
    for (const s of [-1, 1]) {
      const g = new T.Group(), p = new T.Mesh(new T.BoxGeometry(K.pilastro, K.pilastroAlto, K.pilastro), dipinto('muro', K.pilastro, K.pilastroAlto));
      p.position.y = K.pilastroAlto / 2; p.castShadow = true; p.receiveShadow = true; g.add(p);
      merli(g, quadrato(K.pilastro / 2 - 0.08), K.pilastroAlto, 0.2, 2);
      bandiera(g, K.pilastroAlto, colori[lato]);
      g.position.set(s * lx, 0, lato ? -lz : lz); scena.add(g);
    }
  }
}

// La quota di un filo teso tra a e b che cala di «cala» a metà, a una frazione t del percorso.
function filo(a, b, cala, t) {
  return new T.Vector3(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - cala * 4 * t * (1 - t), H / 2 + a[2] + (b[2] - a[2]) * t);
}

/* I festoni della piazza: fili di bandierine triangolari tesi tra due punti (VISTA.contorno.festoni.fili), anche
   fuori dallo schermo. Tutte le bandierine sono una sola geometria. Restituisce la funzione che le fa ondeggiare,
   da chiamare con l'orologio in secondi. */
function festoni(scena) {
  const F = VISTA.contorno.festoni, posti = [], corda = new T.LineBasicMaterial({ color: '#3A2A1A' });
  F.fili.forEach(([a, b], n) => {
    const punti = [];
    for (let k = 0; k <= 30; k++) punti.push(filo(a, b, F.cala, k / 30));
    scena.add(new T.Line(new T.BufferGeometry().setFromPoints(punti), corda));
    const lungo = punti[0].distanceTo(punti[30]), quante = Math.floor(lungo / F.passo);
    const verso = Math.atan2(-(b[2] - a[2]), b[0] - a[0]), piano = Math.hypot(b[0] - a[0], b[2] - a[2]);
    for (let k = 1; k < quante; k++) {
      const t = k / quante, p = filo(a, b, F.cala, t), q = filo(a, b, F.cala, t + 0.01);
      posti.push({ p, verso, pendenza: Math.atan2(q.y - p.y, piano * 0.01), colore: F.colori[(k + n) % F.colori.length] });
    }
  });
  const forma = new T.BufferGeometry().setFromPoints([new T.Vector3(-F.largo / 2, 0, 0), new T.Vector3(F.largo / 2, 0, 0), new T.Vector3(0, -F.lungo, 0)]);
  forma.computeVertexNormals();
  const bandierine = new T.InstancedMesh(forma, new T.MeshLambertMaterial({ side: T.DoubleSide }), posti.length);
  posti.forEach((p, i) => bandierine.setColorAt(i, new T.Color(p.colore)));
  scena.add(bandierine);
  // Ogni bandierina gira prima attorno al filo (ondeggia), poi segue la pendenza e la direzione del filo.
  const pezzo = new T.Object3D();
  pezzo.rotation.order = 'YZX';
  return (ora) => {
    posti.forEach((p, i) => {
      pezzo.position.copy(p.p);
      pezzo.rotation.set(Math.sin(ora * F.svelto * Math.PI * 2 + i * 0.7) * F.ondeggia, p.verso, p.pendenza);
      pezzo.updateMatrix(); bandierine.setMatrixAt(i, pezzo.matrix);
    });
    bandierine.instanceMatrix.needsUpdate = true;
  };
}

// Lo scudo dello stemma, dipinto su una tela: il fondo del colore di Fantatitano col bordo d'oro e sopra le tre torri.
function scudo() {
  const S = VISTA.contorno.stemma, c = document.createElement('canvas'); c.width = 256; c.height = 300;
  const g = c.getContext('2d');
  const forma = () => { g.beginPath(); g.moveTo(14, 14); g.lineTo(242, 14); g.lineTo(242, 150); g.quadraticCurveTo(242, 250, 128, 290); g.quadraticCurveTo(14, 250, 14, 150); g.closePath(); };
  forma(); g.fillStyle = S.scudo; g.fill(); g.lineWidth = 16; g.strokeStyle = S.torri; g.stroke();
  g.fillStyle = S.torri;
  // Tre torri merlate su un colle: quella in mezzo più alta.
  for (const [x, cima] of [[64, 120], [128, 80], [192, 120]]) {
    g.fillRect(x - 20, cima, 40, 200 - cima);
    for (let m = 0; m < 3; m++) g.fillRect(x - 20 + m * 15, cima - 14, 10, 14);
  }
  g.beginPath(); g.ellipse(128, 222, 100, 34, 0, Math.PI, 0); g.fill();
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace;
  return t;
}

/* La piazza davanti al campo, dalla parte della telecamera: due paletti di legno uniti da una corda, al centro il palo
   con lo stemma delle tre torri e i nastri, casse a sinistra e barili a destra. Nella partita (conPaesaggio) casse e
   barili non ci sono: lì stanno le decorazioni di VISTA.paesaggio.decori. Restituisce la funzione che muove i nastri,
   da chiamare con l'orologio in secondi. */
function piazza(scena, conPaesaggio) {
  const C = VISTA.contorno, P = C.paletti, S = C.stemma, r = semi(313);
  const legno = new T.MeshStandardMaterial({ map: assi(), roughness: 0.85 }), oro = new T.MeshStandardMaterial({ color: '#E8A23A', roughness: 0.4, metalness: 0.3 });
  const palo = (x, z, alto, grosso) => {
    const m = new T.Mesh(new T.CylinderGeometry(grosso * 0.8, grosso, alto, 8), legno);
    m.position.set(x, alto / 2, z); m.castShadow = true; scena.add(m);
  };
  for (const s of [-1, 1]) {
    palo(s * P.x, H / 2 + P.z, P.alto, 0.09);
    const punta = new T.Mesh(new T.ConeGeometry(0.13, 0.34, 8), oro);
    punta.position.set(s * P.x, P.alto + 0.17, H / 2 + P.z); scena.add(punta);
  }
  const corda = new T.CatmullRomCurve3([0, 0.25, 0.5, 0.75, 1].map((t) => filo([-P.x, P.alto - 0.15, P.z], [P.x, P.alto - 0.15, P.z], P.cala, t)));
  scena.add(new T.Mesh(new T.TubeGeometry(corda, 40, 0.035, 6), new T.MeshStandardMaterial({ color: '#C9A66B', roughness: 0.9 })));
  // Lo stemma: palo, scudo un po' rivolto verso l'alto (verso la telecamera) e i nastri che pendono sotto.
  palo(0, H / 2 + S.z, S.alto, 0.08);
  const alto = S.largo * 1.17, stemma = new T.Mesh(new T.PlaneGeometry(S.largo, alto), new T.MeshStandardMaterial({ map: scudo(), transparent: true, alphaTest: 0.5, side: T.DoubleSide, roughness: 0.5 }));
  stemma.position.set(0, S.alto + alto * 0.35, H / 2 + S.z + 0.1); stemma.rotation.x = -S.piega; stemma.castShadow = true; scena.add(stemma);
  const nastri = S.nastri.map((colore, i) => {
    const n = new T.Mesh(new T.PlaneGeometry(0.12, 1.1), new T.MeshLambertMaterial({ color: colore, side: T.DoubleSide }));
    n.geometry.translate(0, -0.55, 0);
    n.position.set((i - 1) * 0.16, S.alto - alto * 0.12, H / 2 + S.z + 0.1 + Math.sin(S.piega) * alto * 0.5 + 0.06); scena.add(n);
    return n;
  });
  const cassa = (x, z) => {
    const lato = C.cassa * (0.8 + r() * 0.4), m = new T.Mesh(new T.BoxGeometry(lato, lato, lato), legno);
    m.position.set(x, lato / 2, H / 2 + z); m.rotation.y = r() * 0.8; m.castShadow = true; m.receiveShadow = true; scena.add(m);
  };
  const doga = new T.MeshStandardMaterial({ color: '#8A5A2B', roughness: 0.8 }), cerchio = new T.MeshStandardMaterial({ color: '#3B3B42', roughness: 0.5, metalness: 0.4 });
  const barile = (x, z) => {
    const [raggio, alto] = C.barile, g = new T.Group();
    g.add(new T.Mesh(new T.CylinderGeometry(raggio, raggio * 0.9, alto, 12), doga));
    for (const y of [-0.3, 0.3]) {
      const c = new T.Mesh(new T.CylinderGeometry(raggio * 1.03, raggio * 1.03, 0.05, 12), cerchio);
      c.position.y = y * alto; g.add(c);
    }
    g.position.set(x, alto / 2, H / 2 + z); g.traverse((o) => { o.castShadow = true; }); scena.add(g);
  };
  if (!conPaesaggio) {
    C.casse.forEach(([x, z]) => cassa(x, z));
    C.barili.forEach(([x, z]) => barile(x, z));
  }
  return (ora) => nastri.forEach((n, i) => { n.rotation.x = Math.sin(ora * 2.1 + i * 1.3) * 0.25; n.rotation.z = Math.sin(ora * 1.4 + i) * 0.08; });
}

/* Un modello del paesaggio pronto da ripetere: la sua prima figura con la forma portata ad altezza 1, poggiata a
   terra e centrata, e il suo materiale. Se il modello manca, niente. */
const pezzi = new Map();
function modello(nome) {
  if (pezzi.has(nome)) return pezzi.get(nome);
  const m = arena.get(nome);
  let p = null;
  if (m) {
    let figura = null;
    m.scena.traverse((o) => { if (o.isMesh && !figura) figura = o; });
    if (figura) {
      // i modelli compressi tengono posizioni e normali in interi piccoli: prima di spostarli si riportano a numeri veri
      const geo = figura.geometry.clone();
      for (const nome of ['position', 'normal']) {
        const at = geo.attributes[nome];
        if (!at || at.array instanceof Float32Array) continue;
        const v = new Float32Array(at.count * 3);
        for (let i = 0; i < at.count; i++) { v[i * 3] = at.getX(i); v[i * 3 + 1] = at.getY(i); v[i * 3 + 2] = at.getZ(i); }
        geo.setAttribute(nome, new T.BufferAttribute(v, 3));
      }
      geo.applyMatrix4(figura.matrixWorld);
      geo.computeBoundingBox();
      const b = geo.boundingBox, k = 1 / (b.max.y - b.min.y);
      geo.translate(-(b.min.x + b.max.x) / 2, -b.min.y, -(b.min.z + b.max.z) / 2).scale(k, k, k);
      geo.computeBoundingBox();
      p = { geo, mat: figura.material, largo: Math.max(geo.boundingBox.max.x - geo.boundingBox.min.x, geo.boundingBox.max.z - geo.boundingBox.min.z) };
    }
  }
  pezzi.set(nome, p);
  return p;
}

/* Il paesaggio del Monte Titano attorno al campo (VISTA.paesaggio), solo nella partita: prato con una fascia di lastre
   attorno alla cornice, cipressi, alberi tondi, cespugli e massi sparsi, e oltre la Guaita lontana un tratto di mura.
   Alberi, cespugli e massi sono pochi pezzi ripetuti (InstancedMesh), così il telefono non fatica. */
function paesaggio(scena) {
  const P = VISTA.paesaggio, r = semi(P.seme), K = VISTA.campo.cornice;
  const tra = ([a, b]) => a + r() * (b - a);
  // il bordo esterno della fascia di lastre attorno al campo
  const fx = L / 2 + K.fuori + K.larga / 2 + P.prato.bordo, dietro = -(H / 2 + K.fuori + K.larga / 2 + P.prato.bordo), davanti = H / 2 + P.prato.davanti;
  // il prato: un piano grande col buco della fascia di lastre e della piazza davanti
  const lato = VISTA.campo.piazza / 2, forma = new T.Shape([new T.Vector2(-lato, -lato), new T.Vector2(lato, -lato), new T.Vector2(lato, lato), new T.Vector2(-lato, lato)]);
  forma.holes.push(new T.Path([new T.Vector2(-fx, -dietro), new T.Vector2(-fx, -davanti), new T.Vector2(fx, -davanti), new T.Vector2(fx, -dietro)]));
  const g = new T.ShapeGeometry(forma), uv = g.attributes.uv, pos = g.attributes.position;
  // le coordinate dell'immagine dipinta seguono le caselle, come per il resto del terreno
  for (let i = 0; i < pos.count; i++) uv.setXY(i, pos.getX(i) / VISTA.campo.passo.erba, pos.getY(i) / VISTA.campo.passo.erba);
  const prato = new T.Mesh(g, dipinto('erba', 1, 1, P.prato.tinta));
  prato.material.map && prato.material.map.repeat.set(1, 1);
  prato.rotation.x = -Math.PI / 2; prato.position.y = -0.01; prato.receiveShadow = true; scena.add(prato);

  // Un posto libero nel prato: fuori dalla fascia e dalla piazza, lontano dalle rocce del fossato, entro «lontano».
  const fossatoZ = (Z(CAMPO.crestaDa) + Z(CAMPO.crestaA)) / 2, rocceX = L / 2 + VISTA.fossato.rocce.a;
  const posto = (vicino, lontano) => {
    for (let k = 0; k < 40; k++) {
      const x = (r() * 2 - 1) * (fx + lontano), z = dietro - lontano + r() * (davanti - dietro + lontano);
      const fuori = Math.abs(x) > fx + vicino || z < dietro - vicino;
      const vicinoRocce = Math.abs(x) < rocceX + P.alberi.rocce && Math.abs(z - fossatoZ) < VISTA.fossato.rocce.profonde + P.alberi.rocce;
      if (fuori && !vicinoRocce && z < davanti) return [x, z];
    }
    return null;
  };
  const pezzo = new T.Object3D();
  // un pezzo ripetuto, «metti» lo sistema per la copia numero i e dice false se non trova posto; i colori sono uno a caso per copia
  const ripeti = (geo, mat, quanti, metti, colori = null, ombra = true) => {
    const m = new T.InstancedMesh(geo, mat, Math.max(1, quanti));
    let n = 0;
    for (let i = 0; i < quanti; i++) {
      if (!metti(pezzo, i)) continue;
      pezzo.updateMatrix(); m.setMatrixAt(n, pezzo.matrix);
      if (colori) m.setColorAt(n, new T.Color(colori[Math.floor(r() * colori.length)]));
      n++;
    }
    m.count = n; m.castShadow = ombra; m.receiveShadow = true; scena.add(m);
    return m;
  };
  // alberi: prima si sceglie dove e di che tipo, poi tronchi e chiome in due gruppi ripetuti
  const A = P.alberi, alberi = [];
  for (let i = 0; i < A.quanti; i++) {
    const p = posto(A.vicino, A.lontano);
    if (p) alberi.push({ p, cipresso: r() < A.cipressi, alto: 0, giro: r() * Math.PI * 2 });
  }
  for (const a of alberi) a.alto = tra(a.cipresso ? A.cipresso : A.tondo);
  const legno = new T.MeshStandardMaterial({ color: A.tronco, roughness: 0.9 });
  const chioma = () => new T.MeshStandardMaterial({ color: '#FFFFFF', roughness: 0.85, flatShading: true });
  // i tronchi: quelli degli alberi dal modello ce li hanno già
  const tronchi = modello('albero') ? alberi.filter((a) => a.cipresso) : alberi;
  ripeti(new T.CylinderGeometry(0.08, 0.12, 1, 6).translate(0, 0.5, 0), legno, tronchi.length, (o, i) => {
    const a = tronchi[i]; o.position.set(a.p[0], 0, a.p[1]); o.rotation.set(0, a.giro, 0); o.scale.set(1, a.alto * (a.cipresso ? 0.2 : 0.4), 1); return true;
  });
  const cipressi = alberi.filter((a) => a.cipresso), tondi = alberi.filter((a) => !a.cipresso);
  ripeti(new T.ConeGeometry(0.42, 1, 7).translate(0, 0.5, 0), chioma(), cipressi.length, (o, i) => {
    const a = cipressi[i]; o.position.set(a.p[0], a.alto * 0.12, a.p[1]); o.rotation.set(0, a.giro, 0); o.scale.set(1, a.alto * 0.88, 1); return true;
  }, A.chiome);
  // gli alberi tondi: il modello dipinto (Alex, 13/12: alberi come quelli folti della foto del genere), se no una palla
  const albero = modello('albero');
  if (albero) ripeti(albero.geo, albero.mat, tondi.length, (o, i) => {
    const a = tondi[i]; o.position.set(a.p[0], 0, a.p[1]); o.rotation.set(0, a.giro, 0); o.scale.setScalar(a.alto * A.modello); return true;
  });
  else ripeti(new T.IcosahedronGeometry(0.6, 0), chioma(), tondi.length, (o, i) => {
    const a = tondi[i], s = a.alto * 0.5; o.position.set(a.p[0], a.alto * 0.62, a.p[1]); o.rotation.set(0, a.giro, 0); o.scale.set(s, s * 0.85, s); return true;
  }, A.chiome);
  // cespugli e massi, più vicini al bordo
  const C = P.cespugli, cespuglio = modello('cespuglio');
  if (cespuglio) ripeti(cespuglio.geo, cespuglio.mat, C.quanti, (o) => {
    const p = posto(0.2, A.lontano * 0.6); if (!p) return false;
    const s = tra(C.grande) * C.modello; o.position.set(p[0], 0, p[1]); o.rotation.set(0, r() * 6, 0); o.scale.setScalar(s); return true;
  }, null, false);
  else ripeti(new T.IcosahedronGeometry(1, 0), new T.MeshStandardMaterial({ color: C.colore, roughness: 0.9, flatShading: true }), C.quanti, (o) => {
    const p = posto(0.2, A.lontano * 0.6); if (!p) return false;
    const s = tra(C.grande); o.position.set(p[0], s * 0.4, p[1]); o.rotation.set(0, r() * 6, 0); o.scale.set(s, s * 0.7, s); return true;
  });
  const M = P.massi, massi = modello('massi');
  if (massi) ripeti(massi.geo, massi.mat, M.quanti, (o) => {
    const p = posto(0.15, A.lontano * 0.7); if (!p) return false;
    const s = tra(M.grande) * M.modello; o.position.set(p[0], 0, p[1]); o.rotation.set(0, r() * 6, 0); o.scale.setScalar(s); return true;
  }, null, false);
  else ripeti(new T.DodecahedronGeometry(1, 0), new T.MeshStandardMaterial({ color: M.colore, roughness: 0.95, flatShading: true }), M.quanti, (o) => {
    const p = posto(0.15, A.lontano * 0.7); if (!p) return false;
    const s = tra(M.grande); o.position.set(p[0], s * 0.3, p[1]); o.rotation.set(r() * 3, r() * 6, r() * 3); o.scale.set(s, s * 0.7, s * 0.9); return true;
  });
  /* Le decorazioni messe a mano (VISTA.paesaggio.decori): un gruppo ripetuto per modello, ognuna dove dice la sua
     riga e, con «specchio», anche dall'altra parte del campo. Se il modello manca non si mette niente. */
  const D = P.decori || [], perNome = new Map();
  for (const d of D) for (const s of d.specchio ? [1, -1] : [1]) {
    if (!perNome.has(d.nome)) perNome.set(d.nome, []);
    perNome.get(d.nome).push({ ...d, x: d.x * s, giro: s * (d.giro || 0) });
  }
  for (const [nome, righe] of perNome) {
    const m = modello(nome); if (!m) continue;
    ripeti(m.geo, m.mat, righe.length, (o, i) => {
      const d = righe[i]; o.position.set(d.x, 0, d.z); o.rotation.set(0, (d.giro * Math.PI) / 180, 0); o.scale.setScalar(d.alto); return true;
    }, null, true);
  }
  // le mura oltre la Guaita lontana, con le torrette merlate
  const W = P.mura, zm = dietro - W.dietro, largo = (fx + W.oltre) * 2;
  const muro = new T.Mesh(new T.BoxGeometry(largo, W.alto, W.spesso), dipinto('muro', largo, W.alto * 2));
  muro.position.set(0, W.alto / 2, zm); muro.castShadow = true; muro.receiveShadow = true; scena.add(muro);
  // i merli sul muro, uno ogni 0,9 caselle
  const quantiMerli = Math.round(largo / 0.9);
  ripeti(new T.BoxGeometry(0.3, 0.33, 0.5), pietra, quantiMerli, (o, i) => { o.position.set(-largo / 2 + (i + 0.5) * (largo / quantiMerli), W.alto + 0.165, zm); o.rotation.set(0, 0, 0); o.scale.set(1, 1, 1); return true; });
  // la porta del Titano in mezzo alle mura, davanti al muro
  const porta = arena.get('porta');
  if (porta) {
    const b = porta.box, k = W.porta.largo / (b.max.x - b.min.x), c = porta.scena.clone(true);
    c.scale.setScalar(k); c.position.set(-(b.min.x + b.max.x) / 2 * k, -b.min.y * k, zm + W.porta.avanti - (b.min.z + b.max.z) / 2 * k);
    scena.add(c);
  }
  for (let x = -largo / 2 + W.passo / 2; x < largo / 2; x += W.passo) {
    if (porta && Math.abs(x) < W.porta.largo / 2 + 0.6) continue;
    const t = new T.Group(), lato2 = W.spesso * 1.6, corpo = new T.Mesh(new T.BoxGeometry(lato2, W.torretta, lato2), dipinto('muro', lato2, W.torretta));
    corpo.position.y = W.torretta / 2; corpo.castShadow = true; corpo.receiveShadow = true; t.add(corpo);
    merli(t, quadrato(lato2 / 2 - 0.06), W.torretta, 0.22, 2);
    t.position.set(x, 0, zm); scena.add(t);
  }
}

/* Monta tutta l'arena nella scena. I colori sono quello mio e quello suo; con «paesaggio» anche il Monte Titano
   attorno (solo nella partita). Restituisce «anima», da chiamare a ogni fotogramma con l'orologio in secondi: muove
   l'acqua, i festoni e i nastri dello stemma. */
export function montaArena(scena, colori, { conPaesaggio = false } = {}) {
  const C = VISTA.campo, terreno = new T.Mesh(new T.PlaneGeometry(C.piazza, C.piazza), dipinto('lastre', C.piazza, C.piazza, C.piazzaTinta));
  terreno.rotation.x = -Math.PI / 2; terreno.position.y = -0.02; terreno.receiveShadow = true; scena.add(terreno);
  const campo = new T.Mesh(new T.PlaneGeometry(L + 2, H + 2), new T.MeshStandardMaterial({ map: prato(), roughness: 0.95 }));
  campo.rotation.x = -Math.PI / 2; campo.receiveShadow = true; scena.add(campo);
  const scorre = fossato(scena, conPaesaggio);
  basamenti(scena, colori);
  cornice(scena, colori);
  if (conPaesaggio && VISTA.paesaggio) paesaggio(scena);
  const nastri = piazza(scena, conPaesaggio && VISTA.paesaggio);
  const sventola = festoni(scena);
  return { anima: (ora) => { scorre(ora); sventola(ora); nastri(ora); } };
}

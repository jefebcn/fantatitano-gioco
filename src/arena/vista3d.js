/* La vista 3D dell'arena: campo da calcio, centrocampo con i due varchi, torri del Monte Titano, spalti, calciatori
   3D animati e palloni in volo, visti da una telecamera fissa dall'alto e un po' di lato (come nelle schermate di
   riferimento di Alex). Le regole restano in 2D: qui si legge lo stato e lo si mostra, senza mai cambiarlo.
   Una casella del campo è un'unità del mondo; il centro del campo è l'origine, il lato 0 sta verso la telecamera. */
import * as T from 'three';
import { CAMPO, TORRI, CARTE, VISTA, DIVISE, GESTI } from './valori.js';
import { caricaCalciatori, creaCalciatore, posa, gesto, tocco } from './figure.js';

const X = (x) => x - CAMPO.largo / 2, Z = (y) => y - CAMPO.lungo / 2;
const LIME = '#D9F51F', VIOLA = '#4B06FC', INCHIOSTRO = '#0A0A0C';

// Generatore di numeri sempre uguali per le decorazioni (spalti, macerie): non tocca la partita.
function semi(s) { return () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; }

/* Il prato dipinto su una tela: strisce, quadretti appena accennati, corsie consumate dai ponti alle torri, linee del
   campo e la fascia del centrocampo. P pixel per casella, un bordo di una casella tutto attorno. */
function prato() {
  const P = 40, W = (CAMPO.largo + 2) * P, H = (CAMPO.lungo + 2) * P;
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d');
  const px = (x) => (x + 1) * P, py = (y) => (y + 1) * P;
  g.fillStyle = '#3E8A34'; g.fillRect(0, 0, W, H);
  for (let y = 0; y < CAMPO.lungo; y++) for (let x = 0; x < CAMPO.largo; x++) {
    const striscia = Math.floor(y / 2) % 2, quadro = (x + y) % 2;
    g.fillStyle = striscia ? (quadro ? '#55AE42' : '#52A940') : (quadro ? '#4DA13C' : '#4A9C3A');
    g.fillRect(px(x), py(y), P + 1, P + 1);
  }
  // Corsie: dal ponte alla torre laterale, poi verso la Guaita, in tutte e due le metà.
  g.strokeStyle = 'rgba(214,236,150,.33)'; g.lineCap = 'round'; g.lineJoin = 'round'; g.lineWidth = P * 1.3;
  for (const metà of [0, 1]) {
    const yy = (y) => (metà ? CAMPO.lungo - y : y);
    for (const xp of CAMPO.ponti) {
      g.beginPath();
      g.moveTo(px(xp), py(yy(CAMPO.fiumeA)));
      g.lineTo(px(xp), py(yy(TORRI.guaita.y)));
      g.lineTo(px(TORRI.guaita.x), py(yy(TORRI.guaita.y)));
      g.stroke();
    }
  }
  // Linee del campo: bordo, aree di rigore e piccole davanti alle Guaite, dischetti, cerchio, lunette d'angolo.
  g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineWidth = P * 0.09; g.lineCap = 'butt';
  g.strokeRect(px(0.3), py(0.3), (CAMPO.largo - 0.6) * P, (CAMPO.lungo - 0.6) * P);
  for (const [y0, v] of [[0.3, 1], [CAMPO.lungo - 0.3, -1]]) {
    g.strokeRect(px(3), py(y0), 12 * P, v * 5.5 * P);
    g.strokeRect(px(6), py(y0), 6 * P, v * 2.2 * P);
    g.beginPath(); g.arc(px(9), py(y0 + v * 4.2), P * 0.12, 0, Math.PI * 2); g.fillStyle = 'rgba(255,255,255,.85)'; g.fill();
    g.beginPath(); g.arc(px(9), py(y0 + v * 4.2), P * 2.2, v > 0 ? 0.25 * Math.PI : 1.25 * Math.PI, v > 0 ? 0.75 * Math.PI : 1.75 * Math.PI); g.stroke();
    for (const x0 of [0.3, CAMPO.largo - 0.3]) { g.beginPath(); g.arc(px(x0), py(y0), P * 0.6, 0, Math.PI * 2); g.stroke(); }
  }
  g.beginPath(); g.arc(px(9), py(15), P * 3, 0, Math.PI * 2); g.stroke();
  // La fascia del centrocampo: fondo scuro tra le due file di cartelloni, erba nei varchi.
  g.fillStyle = '#1E0A5C';
  g.fillRect(0, py(CAMPO.fiumeDa), W, (CAMPO.fiumeA - CAMPO.fiumeDa) * P);
  for (const xp of CAMPO.ponti) {
    g.fillStyle = '#4FA53D';
    g.fillRect(px(xp - CAMPO.ponte), py(CAMPO.fiumeDa), CAMPO.ponte * 2 * P, (CAMPO.fiumeA - CAMPO.fiumeDa) * P);
    g.fillStyle = 'rgba(214,236,150,.33)';
    g.fillRect(px(xp - 0.65), py(CAMPO.fiumeDa), 1.3 * P, (CAMPO.fiumeA - CAMPO.fiumeDa) * P);
  }
  g.fillStyle = 'rgba(217,245,31,.5)';
  for (let x = 0; x < CAMPO.largo; x += 0.8) if (!CAMPO.ponti.some((p) => Math.abs(x + 0.2 - p) < CAMPO.ponte + 0.2)) g.fillRect(px(x), py(15) - 2, P * 0.4, 4);
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8;
  return t;
}

// Un cartellone a bordo campo: viola con una riga lime che si accende, senza scritte né marchi.
function cartellone(largo, alto = 0.45, spesso = 0.12) {
  const m = new T.Group();
  const corpo = new T.Mesh(new T.BoxGeometry(largo, alto, spesso), new T.MeshStandardMaterial({ color: VIOLA, roughness: 0.5, emissive: VIOLA, emissiveIntensity: 0.25 }));
  corpo.position.y = alto / 2; corpo.castShadow = true; m.add(corpo);
  const riga = new T.Mesh(new T.BoxGeometry(largo, alto * 0.16, spesso + 0.01), new T.MeshBasicMaterial({ color: LIME }));
  riga.position.y = alto * 0.72; m.add(riga);
  return m;
}

const pietra = new T.MeshStandardMaterial({ color: '#D9D1BF', roughness: 0.92 });
const pietraScura = new T.MeshStandardMaterial({ color: '#B3A993', roughness: 0.95 });
const legnoPorta = new T.MeshStandardMaterial({ color: '#3A2A1C', roughness: 0.9 });

// I merli lungo il bordo di un poligono (vertici in «vertici», a quota y), «quanti» per lato, girati verso fuori.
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
// I vertici di un poligono regolare come quelli dei cilindri di three.js, appena rientrati dal bordo.
const poligono = (lati, r) => Array.from({ length: lati }, (_, i) => [Math.sin((i / lati) * Math.PI * 2) * r, Math.cos((i / lati) * Math.PI * 2) * r]);
const quadrato = (m) => [[-m, -m], [-m, m], [m, m], [m, -m]];

// La «penna» in cima alle torri del Titano: un'asta con una banderuola a forma di piuma, nel colore della squadra.
function penna(gruppo, y, colore, alta = 1.1) {
  const asta = new T.Mesh(new T.CylinderGeometry(0.035, 0.035, alta, 6), new T.MeshStandardMaterial({ color: '#2B2B30', metalness: 0.4, roughness: 0.5 }));
  asta.position.y = y + alta / 2; gruppo.add(asta);
  const forma = new T.Shape();
  forma.moveTo(0, 0); forma.quadraticCurveTo(0.55, 0.12, 0.62, 0.32); forma.quadraticCurveTo(0.3, 0.3, 0, 0.42); forma.lineTo(0, 0);
  const piuma = new T.Mesh(new T.ShapeGeometry(forma), new T.MeshStandardMaterial({ color: colore, side: T.DoubleSide, emissive: colore, emissiveIntensity: 0.25 }));
  piuma.position.set(0.03, y + alta - 0.45, 0); piuma.castShadow = true; gruppo.add(piuma);
}

/* Una torre del Titano. La Guaita: mastio quadrato su una cinta merlata. La Cesta: torre a otto lati. Il Montale:
   torre a cinque lati, più alta e stretta. In cima c'è il piano dove sta il calciatore che difende la torre. */
function creaTorre(nome, colore) {
  const g = new T.Group();
  let cima;
  const fascia = new T.MeshStandardMaterial({ color: colore, roughness: 0.5, emissive: colore, emissiveIntensity: 0.2 });
  if (nome === 'guaita') {
    const base = new T.Mesh(new T.BoxGeometry(3.3, 0.8, 3.3), pietraScura); base.position.y = 0.4; base.castShadow = base.receiveShadow = true; g.add(base);
    merli(g, quadrato(1.5), 0.8, 0.3, 4);
    const mastio = new T.Mesh(new T.BoxGeometry(2.3, 1.9, 2.3), pietra); mastio.position.y = 0.8 + 0.95; mastio.castShadow = mastio.receiveShadow = true; g.add(mastio);
    const banda = new T.Mesh(new T.BoxGeometry(2.36, 0.22, 2.36), fascia); banda.position.y = 2.45; g.add(banda);
    cima = 2.7;
    merli(g, quadrato(1.03), cima - 0.05, 0.28, 3);
    const porta = new T.Mesh(new T.BoxGeometry(0.6, 0.85, 0.05), legnoPorta); porta.position.set(0, 1.2, 1.16); g.add(porta);
    penna(g, cima, colore, 1.3);
  } else {
    const lati = nome === 'cesta' ? 8 : 5, r = nome === 'cesta' ? 1.2 : 1.1, alta = nome === 'cesta' ? 1.9 : 2.2;
    const base = new T.Mesh(new T.CylinderGeometry(r + 0.18, r + 0.3, 0.5, lati), pietraScura); base.position.y = 0.25; base.castShadow = base.receiveShadow = true; g.add(base);
    const fusto = new T.Mesh(new T.CylinderGeometry(r, r + 0.08, alta, lati), pietra); fusto.position.y = 0.5 + alta / 2; fusto.castShadow = fusto.receiveShadow = true; g.add(fusto);
    const banda = new T.Mesh(new T.CylinderGeometry(r + 0.04, r + 0.04, 0.2, lati), fascia); banda.position.y = 0.5 + alta - 0.25; g.add(banda);
    cima = 0.5 + alta;
    merli(g, poligono(lati, r - 0.1), cima - 0.05, 0.26, 2);
    const porta = new T.Mesh(new T.BoxGeometry(0.5, 0.75, 0.05), legnoPorta); porta.position.set(0, 0.85, r * Math.cos(Math.PI / lati) + 0.02); g.add(porta);
    penna(g, cima, colore);
  }
  return { gruppo: g, cima };
}

// Le macerie di una torre abbattuta: blocchi di pietra sparsi, sempre uguali per la stessa torre.
function macerie(raggio, seme) {
  const g = new T.Group(), r = semi(seme);
  for (let i = 0; i < 14; i++) {
    const d = 0.25 + r() * 0.45, m = new T.Mesh(new T.BoxGeometry(d, d * 0.7, d), r() < 0.5 ? pietra : pietraScura);
    const a = r() * Math.PI * 2, q = r() * raggio;
    m.position.set(Math.cos(a) * q, d * 0.3, Math.sin(a) * q); m.rotation.set(r(), r() * 3, r()); m.castShadow = true; g.add(m);
  }
  const fondo = new T.Mesh(new T.CylinderGeometry(raggio * 0.9, raggio, 0.25, 10), pietraScura); fondo.position.y = 0.12; fondo.receiveShadow = true; g.add(fondo);
  return g;
}

// Spalti attorno al campo: gradoni scuri con il pubblico fatto di piccole figure colorate (una sola geometria).
function spalti(scena) {
  const r = semi(97), colori = [new T.Color(LIME), new T.Color(VIOLA), new T.Color('#FFFFFF'), new T.Color('#8F6BFF'), new T.Color('#2A2A33')];
  const gradone = new T.MeshStandardMaterial({ color: '#23232B', roughness: 0.9 });
  const posti = [];
  const fila = (x0, z0, lungo, verso, asse) => {
    for (let k = 0; k < 4; k++) {
      const largo = asse === 'z' ? 1 : lungo, prof = asse === 'z' ? lungo : 1;
      const m = new T.Mesh(new T.BoxGeometry(largo, 0.5 + k * 0.55, prof), gradone);
      const d = k * 1.0 * verso;
      m.position.set(asse === 'z' ? x0 + d : x0, (0.5 + k * 0.55) / 2, asse === 'z' ? z0 : z0 + d); m.receiveShadow = true; scena.add(m);
      for (let i = 0; i < lungo / 0.55; i++) if (r() < 0.8) {
        const t = -lungo / 2 + 0.3 + i * 0.55;
        posti.push([asse === 'z' ? x0 + d : x0 + t, 0.5 + k * 0.55, asse === 'z' ? z0 + t : z0 + d]);
      }
    }
  };
  fila(-CAMPO.largo / 2 - 2.2, 0, CAMPO.lungo + 4, -1, 'z');
  fila(CAMPO.largo / 2 + 2.2, 0, CAMPO.lungo + 4, 1, 'z');
  fila(0, -CAMPO.lungo / 2 - 2.4, CAMPO.largo + 3, -1, 'x');
  fila(0, CAMPO.lungo / 2 + 2.4, CAMPO.largo + 3, 1, 'x');
  const geo = new T.CapsuleGeometry(0.13, 0.22, 2, 6), mat = new T.MeshLambertMaterial();
  const folla = new T.InstancedMesh(geo, mat, posti.length), m4 = new T.Matrix4();
  posti.forEach((p, i) => { m4.makeTranslation(p[0] + (r() - 0.5) * 0.15, p[1] + 0.25, p[2] + (r() - 0.5) * 0.15); folla.setMatrixAt(i, m4); folla.setColorAt(i, colori[Math.floor(r() * colori.length)]); });
  scena.add(folla);
  return folla;
}

// Un pallone: bianco con spicchi scuri dipinti, piccolo come si vede da lontano.
function creaPallone() {
  const c = document.createElement('canvas'); c.width = 64; c.height = 32;
  const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, 64, 32); g.fillStyle = '#1b1b22';
  for (let i = 0; i < 6; i++) { g.beginPath(); g.arc(i * 11 + 5, i % 2 ? 9 : 23, 4.5, 0, Math.PI * 2); g.fill(); }
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace;
  const m = new T.Mesh(new T.SphereGeometry(0.17, 14, 10), new T.MeshStandardMaterial({ map: t, roughness: 0.5 }));
  m.castShadow = true;
  return m;
}

export async function creaVista(tela, io = 0) {
  const tre = await caricaCalciatori();
  // Senza calciatori 3D l'arena resta in 2D.
  if (!tre) return null;
  const renderer = new T.WebGLRenderer({ canvas: tela, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
  renderer.outputColorSpace = T.SRGBColorSpace;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFShadowMap;
  const scena = new T.Scene();
  scena.background = new T.Color('#101016');
  const camera = new T.PerspectiveCamera(VISTA.apertura, 1, 1, 200);

  scena.add(new T.HemisphereLight('#E8EEFF', '#3A4A2A', 1.4));
  const sole = new T.DirectionalLight('#FFF6E6', 2.4);
  sole.position.set(-9, 22, 10); sole.target.position.set(0, 0, 0);
  sole.castShadow = true; sole.shadow.mapSize.set(VISTA.ombre, VISTA.ombre);
  Object.assign(sole.shadow.camera, { left: -16, right: 16, top: 20, bottom: -20, near: 1, far: 60 });
  sole.shadow.bias = -0.0004; sole.shadow.normalBias = 0.03; sole.shadow.radius = 2;
  scena.add(sole, sole.target);

  const terreno = new T.Mesh(new T.PlaneGeometry(90, 90), new T.MeshStandardMaterial({ color: '#17171D', roughness: 1 }));
  terreno.rotation.x = -Math.PI / 2; terreno.position.y = -0.02; scena.add(terreno);
  const campo = new T.Mesh(new T.PlaneGeometry(CAMPO.largo + 2, CAMPO.lungo + 2), new T.MeshStandardMaterial({ map: prato(), roughness: 0.95 }));
  campo.rotation.x = -Math.PI / 2; campo.receiveShadow = true; scena.add(campo);
  // Cartelloni attorno al campo, un po' fuori dalle linee.
  const bx = CAMPO.largo / 2 + 1.05, bz = CAMPO.lungo / 2 + 1.05;
  for (const s of [-1, 1]) {
    const a = cartellone(CAMPO.lungo + 2.2); a.rotation.y = Math.PI / 2; a.position.set(s * bx, 0, 0); scena.add(a);
    const b = cartellone(CAMPO.largo + 2.2); b.position.set(0, 0, s * bz); scena.add(b);
  }
  // Il centrocampo: due file di cartelloni bassi che lasciano libero solo il passaggio dei due varchi.
  const varchi = [...CAMPO.ponti].sort((a, b) => a - b), tratti = [];
  let da = 0;
  for (const p of varchi) { tratti.push([da, p - CAMPO.ponte]); da = p + CAMPO.ponte; }
  tratti.push([da, CAMPO.largo]);
  for (const [a, b] of tratti) for (const y of [CAMPO.fiumeDa + 0.1, CAMPO.fiumeA - 0.1]) {
    const c = cartellone(b - a, 0.4, 0.14); c.position.set(X((a + b) / 2), 0, Z(y)); scena.add(c);
  }
  // Paletti lime ai lati dei varchi.
  const paletto = new T.CylinderGeometry(0.09, 0.09, 0.7, 8), palettoMat = new T.MeshStandardMaterial({ color: LIME, emissive: LIME, emissiveIntensity: 0.4 });
  for (const p of varchi) for (const s of [-1, 1]) for (const y of [CAMPO.fiumeDa + 0.1, CAMPO.fiumeA - 0.1]) {
    const m = new T.Mesh(paletto, palettoMat); m.position.set(X(p + s * CAMPO.ponte), 0.35, Z(y)); m.castShadow = true; scena.add(m);
  }
  spalti(scena);

  // Le torri, ognuna col suo calciatore in cima vestito coi colori della sua squadra.
  const torri = new Map();
  const vistaTorri = (s) => {
    for (const t of s.torri) {
      if (torri.has(t.id)) continue;
      const { gruppo, cima } = creaTorre(t.nome, t.lato === io ? LIME : VIOLA);
      gruppo.position.set(X(t.x), 0, Z(t.y));
      scena.add(gruppo);
      let fig = null;
      if (tre) {
        fig = creaCalciatore(DIVISE[t.lato], 7919 * t.id + 13, 'D', VISTA.staturaTorre);
        fig.radice.position.set(X(t.x), cima, Z(t.y));
        fig.radice.rotation.y = t.lato === 0 ? Math.PI : 0;
        scena.add(fig.radice);
      }
      torri.set(t.id, { gruppo, cima, fig, viva: true, carica: 0, partito: false });
    }
  };

  const figure = new Map(), cadute = [], palloni = [], effetti = [];
  const deposito = [];
  const pallone = () => deposito.pop() || (() => { const p = creaPallone(); scena.add(p); return p; })();

  // Segni nel campo: il cerchio dove nasce un calciatore, l'area di un'azione, la metà dove si può giocare.
  const anello = (colore, r, durata, x, z) => {
    const m = new T.Mesh(new T.RingGeometry(r * 0.82, r, 40), new T.MeshBasicMaterial({ color: colore, transparent: true, opacity: 0.8, depthWrite: false }));
    m.rotation.x = -Math.PI / 2; m.position.set(x, 0.04, z); scena.add(m);
    effetti.push({ m, da: performance.now() / 1000, durata, cresce: true });
  };
  const meta = new T.Mesh(new T.PlaneGeometry(CAMPO.largo, CAMPO.lungo - CAMPO.metaDa), new T.MeshBasicMaterial({ color: LIME, transparent: true, opacity: 0.14, depthWrite: false }));
  meta.rotation.x = -Math.PI / 2; meta.position.set(0, 0.03, Z((CAMPO.metaDa + CAMPO.lungo) / 2)); meta.visible = false; scena.add(meta);
  const altra = new T.Mesh(new T.PlaneGeometry(CAMPO.largo + 2, CAMPO.metaDa + 1), new T.MeshBasicMaterial({ color: '#000', transparent: true, opacity: 0.3, depthWrite: false }));
  altra.rotation.x = -Math.PI / 2; altra.position.set(0, 0.035, Z((CAMPO.metaDa - 1) / 2)); altra.visible = false; scena.add(altra);
  const mirino = new T.Mesh(new T.RingGeometry(0.9, 1, 48), new T.MeshBasicMaterial({ color: LIME, transparent: true, opacity: 0.9, depthWrite: false }));
  mirino.rotation.x = -Math.PI / 2; mirino.visible = false; scena.add(mirino);

  let larghezza = 1, altezza = 1;
  /* Inquadra il campo nella fascia tra la barra in alto (alto pixel) e il pannello delle carte (basso pixel):
     distanza e punto mirato si cercano finché campo e torri in fondo ci stanno, larghi quanto lo schermo. */
  function inquadra(w, h, alto = 0, basso = 0) {
    larghezza = w; altezza = h;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    const a = (VISTA.angolo * Math.PI) / 180, dir = new T.Vector3(0, Math.sin(a), Math.cos(a));
    const sopra = 1 - (2 * alto) / h, sotto = -1 + (2 * basso) / h;
    const m = VISTA.margine, punti = [];
    for (const x of [-CAMPO.largo / 2 - m, CAMPO.largo / 2 + m]) for (const z of [-CAMPO.lungo / 2 - m, CAMPO.lungo / 2 + m]) punti.push(new T.Vector3(x, 0, z));
    // La cima della Guaita in fondo, col suo calciatore: deve vedersi tutta.
    punti.push(new T.Vector3(0, 2.7 + VISTA.sopraTorre + 1.1, Z(CAMPO.lungo - TORRI.guaita.y)));
    const centro = new T.Vector3();
    const prova = (dist) => {
      camera.position.copy(centro).addScaledVector(dir, dist); camera.lookAt(centro); camera.updateMatrixWorld(); camera.updateProjectionMatrix();
      let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
      for (const p of punti) { const q = p.clone().project(camera); x0 = Math.min(x0, q.x); x1 = Math.max(x1, q.x); y0 = Math.min(y0, q.y); y1 = Math.max(y1, q.y); }
      return { x0, x1, y0, y1 };
    };
    let d = 40;
    for (let giro = 0; giro < 8; giro++) {
      let lo = 5, hi = 200;
      for (let i = 0; i < 30; i++) {
        const mid = (lo + hi) / 2, b = prova(mid);
        if (b.x0 < -1 || b.x1 > 1 || b.y1 - b.y0 > sopra - sotto) lo = mid; else hi = mid;
      }
      d = hi;
      const b = prova(d);
      // Si sposta il punto mirato finché il campo sta al centro della fascia.
      centro.z -= ((b.y0 + b.y1) / 2 - (sopra + sotto) / 2) * (CAMPO.lungo / Math.max(0.1, b.y1 - b.y0));
    }
    prova(d);
  }

  const proietta = (x, y, h = 0) => {
    const v = new T.Vector3(X(x), h, Z(y)).project(camera);
    return [(v.x + 1) / 2 * larghezza, (1 - v.y) / 2 * altezza];
  };
  const raggio = new T.Raycaster(), piano = new T.Plane(new T.Vector3(0, 1, 0), 0), punto = new T.Vector3();
  // Dal punto (px, py) della tela alla casella del campo sotto il dito.
  const suCampo = (px, py) => {
    raggio.setFromCamera(new T.Vector2((px / larghezza) * 2 - 1, -(py / altezza) * 2 + 1), camera);
    if (!raggio.ray.intersectPlane(piano, punto)) return null;
    return [punto.x + CAMPO.largo / 2, punto.z + CAMPO.lungo / 2];
  };

  // Un pallone che vola da (x0, y0) a (x1, y1) caselle, dalla quota h0 alla h1.
  function calcia(x0, y0, h0, x1, y1, h1, ora, durata) {
    const p = pallone(); p.visible = true;
    palloni.push({ p, a: new T.Vector3(X(x0), h0, Z(y0)), b: new T.Vector3(X(x1), h1, Z(y1)), da: ora, durata, alto: Math.hypot(x1 - x0, y1 - y0) * VISTA.arco });
  }

  const guarda = (fig, dx, dz, k) => {
    if (dx * dx + dz * dz < 1e-6) return;
    const voluto = Math.atan2(dx, dz);
    let d = voluto - fig.radice.rotation.y;
    d = Math.atan2(Math.sin(d), Math.cos(d));
    fig.radice.rotation.y += d * k;
  };

  let azioniViste = new Set(), ultimoPasso = -1;
  /* Aggiorna la scena allo stato s. «pos» dà dove disegnare ogni calciatore tra un passo e l'altro, «ora» è
     l'orologio della pagina in secondi, dt il tempo dal fotogramma prima. */
  function aggiorna(s, pos, ora, dt, scelta, mira) {
    vistaTorri(s);
    const nuovoPasso = s.passo !== ultimoPasso;
    ultimoPasso = s.passo;
    // Calciatori: si crea la figura quando compare, la si muove e la si gira verso dove va o verso chi colpisce.
    const visti = new Set();
    for (const u of s.unita) {
      visti.add(u.id);
      const c = CARTE[u.carta];
      let f = figure.get(u.id);
      const [x, y] = pos.get(u.id) || [u.x, u.y];
      if (!f) {
        const kit = c.ruolo === 'P' ? DIVISE['portiere' + u.lato] : DIVISE[u.lato];
        f = { fig: tre ? creaCalciatore(kit, 104729 * u.id + 7, c.ruolo) : null, x, y, partito: false, ultimaCarica: 0 };
        if (f.fig) { f.fig.radice.rotation.y = u.lato === 0 ? Math.PI : 0; scena.add(f.fig.radice); }
        anello(u.lato === io ? LIME : VIOLA, 0.9, 0.6, X(x), Z(y));
        figure.set(u.id, f);
      }
      if (!f.fig) continue;
      const v = dt > 0 ? Math.hypot(x - f.x, y - f.y) / dt : 0;
      const dx = x - f.x, dy = y - f.y;
      f.x = x; f.y = y;
      // Appena messo cade dall'alto, come una carta calata sul campo.
      const cade = Math.max(0, (u.compare - s.t)) * 3.5;
      f.fig.radice.position.set(X(x), cade * cade * 0.5, Z(y));
      const b = s.unita.find((w) => w.id === u.bersaglio) || s.torri.find((t) => t.id === u.bersaglio);
      const fermo = v < 0.15 || s.t < u.fermoFino;
      if (!fermo) guarda(f.fig, dx, dy, Math.min(1, dt * 10));
      else if (b) guarda(f.fig, b.x - x, b.y - y, Math.min(1, dt * 8));
      // Il gesto parte prima del colpo, così il piede tocca il pallone quando le regole tolgono la vita.
      const nome = GESTI[u.carta];
      if (nome && b && s.t >= u.compare) {
        const manca = c.cadenza - u.carica;
        if (u.carica < f.ultimaCarica) f.partito = false;
        f.ultimaCarica = u.carica;
        if (!f.partito && fermo && manca <= tocco(nome) + 0.05 && manca > 0) { gesto(f.fig, nome, Math.max(0, tocco(nome) - manca)); f.partito = true; }
      }
      posa(f.fig, s.t < u.fermoFino ? 0 : v, dt);
    }
    // Chi è uscito dal campo cade e sparisce.
    for (const [id, f] of figure) {
      if (visti.has(id)) continue;
      figure.delete(id);
      if (f.fig) { gesto(f.fig, 'cade'); cadute.push({ f, da: ora }); }
    }
    for (let i = cadute.length - 1; i >= 0; i--) {
      const c = cadute[i], t = ora - c.da;
      posa(c.f.fig, 0, dt);
      if (t > 0.9) c.f.fig.radice.position.y -= dt * 1.5;
      if (t > 1.6) { scena.remove(c.f.fig.radice); cadute.splice(i, 1); }
    }
    // Torri: il calciatore in cima calcia verso chi attacca; quella abbattuta diventa un mucchio di pietre.
    for (const t of s.torri) {
      const v = torri.get(t.id); if (!v) continue;
      if (v.viva && !t.viva) {
        v.viva = false; scena.remove(v.gruppo);
        const m = macerie(TORRI[t.nome].raggio, t.id * 31 + 7); m.position.copy(v.gruppo.position); scena.add(m);
        if (v.fig) scena.remove(v.fig.radice);
        anello('#FFFFFF', TORRI[t.nome].raggio * 1.6, 0.8, v.gruppo.position.x, v.gruppo.position.z);
      }
      if (!v.viva || !v.fig) continue;
      const b = s.unita.find((u) => u.id === t.bersaglio);
      if (b) {
        guarda(v.fig, b.x - t.x, b.y - t.y, Math.min(1, dt * 8));
        const manca = t.cadenza - t.carica;
        if (t.carica < v.carica) v.partito = false;
        v.carica = t.carica;
        if (!v.partito && manca <= tocco(GESTI.torre) + 0.05) { gesto(v.fig, GESTI.torre, Math.max(0, tocco(GESTI.torre) - manca)); v.partito = true; }
      }
      posa(v.fig, 0, dt);
    }
    // Palloni: un colpo da lontano (centrocampista, torri) parte dal piede e arriva sul bersaglio.
    if (nuovoPasso) {
      for (const e of s.eventi) {
        if (e.tipo === 'colpo' && e.lontano) {
          const dalla = s.torri.find((t) => Math.abs(t.x - e.da[0]) < 0.01 && Math.abs(t.y - e.da[1]) < 0.01);
          const h0 = dalla ? torri.get(dalla.id).cima + 0.25 : 0.25;
          const contro = s.torri.find((t) => Math.abs(t.x - e.a[0]) < 0.01 && Math.abs(t.y - e.a[1]) < 0.01);
          const h1 = contro ? torri.get(contro.id).cima * 0.6 : 0.9;
          calcia(e.da[0], e.da[1], h0, e.a[0], e.a[1], h1, ora, Math.max(0.15, Math.hypot(e.a[0] - e.da[0], e.a[1] - e.da[1]) * VISTA.volo));
        } else if (e.tipo === 'tiro') anello('#FFFFFF', e.area, 0.6, X(e.x), Z(e.y));
        else if (e.tipo === 'fuorigioco') anello('#3FC6FF', e.area, 0.9, X(e.x), Z(e.y));
      }
      // Il tiro da fuori: il pallone parte dalla Guaita di chi lo gioca e cade nel punto scelto.
      for (const a of s.azioni) {
        if (azioniViste.has(a.id)) continue;
        azioniViste.add(a.id);
        if (a.carta === 'tiro') {
          const g = s.torri.find((t) => t.lato === a.lato && t.re);
          calcia(g.x, g.y, 3, a.x, a.y, 0.1, ora, a.scatta - s.t);
        }
      }
    }
    for (let i = palloni.length - 1; i >= 0; i--) {
      const b = palloni[i], k = (ora - b.da) / b.durata;
      if (k >= 1) { b.p.visible = false; deposito.push(b.p); palloni.splice(i, 1); continue; }
      b.p.position.lerpVectors(b.a, b.b, k); b.p.position.y += Math.sin(k * Math.PI) * b.alto;
      b.p.rotation.x += dt * 14;
    }
    for (let i = effetti.length - 1; i >= 0; i--) {
      const e = effetti[i], k = (ora - e.da) / e.durata;
      if (k >= 1) { scena.remove(e.m); e.m.geometry.dispose(); effetti.splice(i, 1); continue; }
      e.m.material.opacity = 0.8 * (1 - k);
      if (e.cresce) e.m.scale.setScalar(0.6 + k * 0.6);
    }
    // Mentre si trascina una carta: la metà giusta si illumina e un anello mostra dove cade.
    const c = scelta ? CARTE[scelta] : null;
    meta.visible = altra.visible = !!c && c.tipo === 'unita';
    mirino.visible = !!(c && mira);
    if (mirino.visible) {
      const r = c.area || c.raggio * 1.6;
      mirino.scale.setScalar(r); mirino.position.set(X(mira[0]), 0.05, Z(mira[1]));
      mirino.material.color.set(mira[2] ? LIME : '#FF4D5E');
    }
    renderer.render(scena, camera);
  }

  return { inquadra, aggiorna, proietta, suCampo, tre, cimaTorre: (id) => torri.get(id)?.cima || 2.5 };
}

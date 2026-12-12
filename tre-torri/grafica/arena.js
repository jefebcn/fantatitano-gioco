/* L'arena 3D di Tre Torri, con forme semplici in attesa dei modelli veri: prato, cresta del Monte Titano con i due
   varchi (Porta San Francesco e Porta della Fratta), torri Guaita, Cesta e Montale, bordo campo e spalti.
   Una casella = un'unità del mondo; il centro del campo è l'origine e il giocatore 0 sta verso la telecamera. */
import * as T from 'three';
import { CAMPO, TORRI } from '../sim/config.js';

const L = CAMPO.largo / 1000, H = CAMPO.lungo / 1000;
export const X = (x) => x / 1000 - L / 2;
export const Z = (y) => y / 1000 - H / 2;

// Numeri sempre uguali per le decorazioni (rocce, pubblico, macerie): non toccano la partita.
export function semi(s) { return () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; }

// Il prato dipinto su una tela: strisce, quadretti, linee del campo, sentieri dai varchi alle torri.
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
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8;
  return t;
}

const pietra = new T.MeshStandardMaterial({ color: '#D8D0BE', roughness: 0.92 });
const pietraScura = new T.MeshStandardMaterial({ color: '#B0A690', roughness: 0.95 });
const roccia = new T.MeshStandardMaterial({ color: '#8E8678', roughness: 1, flatShading: true });
const rocciaChiara = new T.MeshStandardMaterial({ color: '#A79F8F', roughness: 1, flatShading: true });
const bosco = new T.MeshStandardMaterial({ color: '#2F6B34', roughness: 1, flatShading: true });

/* La cresta del Titano: un crinale di rocce tra le due metà, interrotto dai due varchi, con qualche albero. Ai varchi
   due pilastri e un arco basso, le porte. */
function cresta(scena) {
  const r = semi(4242);
  const da = CAMPO.crestaDa / 1000, a = CAMPO.crestaA / 1000, mezzo = (da + a) / 2;
  const varchi = CAMPO.varchi.map((v) => [v.x / 1000 - CAMPO.varcoMezzo / 1000, v.x / 1000 + CAMPO.varcoMezzo / 1000]);
  const libero = (x) => varchi.some(([x0, x1]) => x > x0 - 0.15 && x < x1 + 0.15);
  // Il terreno della cresta, una fascia scura sotto le rocce.
  const fondo = new T.Mesh(new T.BoxGeometry(L + 2, 0.12, a - da), new T.MeshStandardMaterial({ color: '#5E5A4E', roughness: 1 }));
  fondo.position.set(0, 0.06, Z(mezzo * 1000)); fondo.receiveShadow = true;
  scena.add(fondo);
  for (let x = -1; x <= L + 1; x += 0.55) {
    if (libero(x)) continue;
    for (let k = 0; k < 2; k++) {
      const d = 0.55 + r() * 0.55, m = new T.Mesh(new T.DodecahedronGeometry(d, 0), r() < 0.5 ? roccia : rocciaChiara);
      m.position.set(X(x * 1000) + (r() - 0.5) * 0.3, d * 0.55 + r() * 0.3, Z((da + 0.5 + r() * (a - da - 1)) * 1000));
      m.rotation.set(r() * 3, r() * 3, r() * 3); m.scale.y = 0.8 + r() * 0.6; m.castShadow = true; m.receiveShadow = true;
      scena.add(m);
    }
    if (r() < 0.35) {
      const h = 0.9 + r() * 0.6, albero = new T.Mesh(new T.ConeGeometry(0.4, h, 6), bosco);
      albero.position.set(X(x * 1000) + (r() - 0.5) * 0.4, 1.1 + h / 2, Z((mezzo + (r() - 0.5)) * 1000)); albero.castShadow = true;
      scena.add(albero);
    }
  }
  // I varchi: selciato chiaro e le porte con due pilastri e un arco.
  for (const v of CAMPO.varchi) {
    const xv = X(v.x), w = (CAMPO.varcoMezzo / 1000) * 2;
    const selciato = new T.Mesh(new T.BoxGeometry(w, 0.14, a - da + 0.4), new T.MeshStandardMaterial({ color: '#CFC6AE', roughness: 0.95 }));
    selciato.position.set(xv, 0.07, Z(mezzo * 1000)); selciato.receiveShadow = true; scena.add(selciato);
    for (const s of [-1, 1]) {
      const p = new T.Mesh(new T.BoxGeometry(0.45, 2.1, 0.7), pietra);
      p.position.set(xv + s * (w / 2 + 0.2), 1.05, Z(mezzo * 1000)); p.castShadow = true; scena.add(p);
    }
    const arco = new T.Mesh(new T.BoxGeometry(w + 0.85, 0.4, 0.72), pietraScura);
    arco.position.set(xv, 2.25, Z(mezzo * 1000)); arco.castShadow = true; scena.add(arco);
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
  cresta(scena);
  spalti(scena, colori);
}

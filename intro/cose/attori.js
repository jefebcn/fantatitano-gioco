/* Le persone del video: il calciatore CC0 del vecchio gioco (MakeHuman) con la divisa disegnata al momento, e lo stesso corpo
   vestito con felpa, cappuccio e pantaloni per il ragazzo. Nessuna persona vera. I movimenti vengono da clip.json o si
   scrivono dicendo verso dove punta ogni braccio e ogni gamba (dirigi). */
import * as T from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'three/examples/jsm/utils/SkeletonUtils.js';
import { INTRO } from '../config.js';
import { chiudi, liscio, mix, nube, rumore, creste } from '../numeri.js';

const Z = { PELLE: 0, MAGLIA: 1, CORTI: 2, CALZE: 3, SCARPE: 4, AVAMBRACCIO: 5, MANO: 6, COLLETTO: 7, BORDO: 8 };
const LATO = 2048;
const D = {};
const rgb = (n) => [(n >> 16) & 255, (n >> 8) & 255, n & 255];

const pixel = async (url) => { const im = await createImageBitmap(await (await fetch(url)).blob(), { colorSpaceConversion: 'none' }), c = new OffscreenCanvas(im.width, im.height), x = c.getContext('2d'); x.drawImage(im, 0, 0); return x.getImageData(0, 0, im.width, im.height); };

export async function caricaAttori(base) {
  const L = new GLTFLoader(), B = base + INTRO.file;
  const [g, h, clip, maschera, pelle] = await Promise.all([L.loadAsync(B + 'calciatore.glb'), L.loadAsync(B + 'capelli.glb'), (await fetch(B + 'clip.json')).json(), pixel(B + 'maschera.png'), pixel(B + 'pelle.webp')]);
  Object.assign(D, { scena: g.scene, clip, maschera, pelle, capelli: {} });
  h.scene.updateMatrixWorld(true); h.scene.traverse((o) => { if (o.isMesh) D.capelli[o.name.replace('Hair_', '')] = o.geometry.clone().applyMatrix4(o.matrixWorld); });
  g.scene.updateMatrixWorld(true);
  D.corpo = null; g.scene.traverse((o) => { if (o.isSkinnedMesh) { if (/Lod/.test(o.name)) (D.lod ||= {})[o.name] = o; else D.corpo = o; } });
  D.posti = posizioni(D.corpo.geometry);
  D.rilievoDivisa = rilievo(false);
}

/** Per ogni punto della texture, dove sta sul corpo a riposo (metri): si disegnano i triangoli nello spazio della texture. */
function posizioni(geo) {
  const N = LATO, P = new Float32Array(N * N * 3).fill(NaN), p = geo.attributes.position, q = geo.attributes.uv, ix = geo.index.array;
  for (let t = 0; t < ix.length; t += 3) {
    const [a, b, c] = [ix[t], ix[t + 1], ix[t + 2]], ax = q.getX(a) * N, ay = q.getY(a) * N, bx = q.getX(b) * N, by = q.getY(b) * N, cx = q.getX(c) * N, cy = q.getY(c) * N;
    const area = (bx - ax) * (cy - ay) - (cx - ax) * (by - ay); if (Math.abs(area) < 1e-9) continue;
    const x0 = Math.max(0, Math.floor(Math.min(ax, bx, cx)) - 2), x1 = Math.min(N - 1, Math.ceil(Math.max(ax, bx, cx)) + 2), y0 = Math.max(0, Math.floor(Math.min(ay, by, cy)) - 2), y1 = Math.min(N - 1, Math.ceil(Math.max(ay, by, cy)) + 2), e = 2.2 * Math.max(Math.hypot(bx - ax, by - ay), Math.hypot(cx - ax, cy - ay)) / Math.abs(area);
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const w1 = ((x + .5 - ax) * (cy - ay) - (cx - ax) * (y + .5 - ay)) / area, w2 = ((bx - ax) * (y + .5 - ay) - (x + .5 - ax) * (by - ay)) / area, w0 = 1 - w1 - w2, m = Math.min(w0, w1, w2);
      if (m < -e) continue; const i = (y * N + x) * 3; if (m < 0 && P[i] === P[i]) continue;
      for (let k = 0; k < 3; k++) P[i + k] = p.getComponent(a, k) * w0 + p.getComponent(b, k) * w1 + p.getComponent(c, k) * w2;
    }
  }
  return P;
}
const zonaDi = (x, y) => { const m = D.maschera, i = (((y * m.height / LATO) | 0) * m.width + ((x * m.width / LATO) | 0)) * 4; return m.data[i]; };

const pieghe = (z, x, y, w) => {
  if (z === Z.MAGLIA) return 0.0040 * creste(x * 7 + y * 2, y * 9 - Math.abs(x) * 6, w * 6, 3) * (0.5 + 0.7 * liscio(1.25, 0.98, y)) + 0.0012 * rumore(x * 30, y * 34, w * 30);
  if (z === Z.CORTI) return 0.0048 * creste(x * 9, y * 5 + Math.abs(x) * 5, w * 9, 3) + 0.0012 * rumore(x * 34, y * 26, w * 34);
  return 0;
};
const pieghePanni = (z, x, y, w) => {
  if (z === Z.MAGLIA || z === Z.AVAMBRACCIO || z === Z.COLLETTO || z === Z.BORDO) { const ax = Math.abs(x); return ax > 0.2 ? 0.0065 * creste(ax * 15 + 0.5 * Math.sin(y * 20), y * 5, w * 5, 3) : 0.006 * creste(x * 5 + y * 2, y * 8 - ax * 5, w * 6, 3); }
  return 0.007 * creste(x * 5, y * 9 + w * 5, w * 6, 3) * (0.6 + 0.6 * liscio(0.35, 0.05, y) + 0.4 * liscio(0.14, 0, Math.abs(y - 0.5)));
};

/** Normal map e ruvidezza della stoffa, dalle pieghe scritte in metri. */
function rilievo(panni) {
  const N = LATO, P = D.posti, H = new Float32Array(N * N), n = new Uint8Array(N * N * 4), r = new Uint8Array(N * N * 4);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const i = y * N + x, a = P[i * 3], b = P[i * 3 + 1], c = P[i * 3 + 2]; let z = Math.floor(zonaDi(x, y) / 28), h = 0, ru = 0.55;
    if (a === a) {
      const trama = ((x & 3) < 2) === ((y & 3) < 2) ? 0.00016 : 0;
      if (panni && z !== Z.SCARPE && z !== Z.MANO) { h = pieghePanni(z, a, b, c) + trama; ru = 0.88; }
      else if (z === Z.MAGLIA || z === Z.CORTI) { h = pieghe(z, a, b, c) + trama; ru = 0.74; if (z === Z.MAGLIA && (Math.abs(Math.abs(a) - 0.185) < 0.0022 || Math.abs(b - 0.965) < 0.0018)) h -= 0.0012; if (z === Z.CORTI && Math.abs(b - 0.705) < 0.0018) h -= 0.0012; }
      else if (z === Z.CALZE) { h = 0.0005 * Math.sin(Math.atan2(c, Math.abs(a) - 0.1) * 60) + 0.0012 * creste(a * 10, b * 26, c * 10, 2); ru = 0.85; }
      else if (z === Z.COLLETTO || z === Z.BORDO) { h = 0.0006 * Math.sin((a + b) * 700); ru = 0.8; }
      else if (z === Z.SCARPE) { ru = 0.34; h = 0.0005 * rumore(a * 60, b * 60, c * 60); } else { h = 0.00025 * rumore(a * 300, b * 300, c * 300); ru = 0.5; }
    }
    H[i] = h; r[i * 4] = 255; r[i * 4 + 1] = ru * 255; r[i * 4 + 2] = 0; r[i * 4 + 3] = 255;
  }
  const passo = 0.00043;
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const i = y * N + x, d = (p, q) => { const a = P[p * 3], b = P[q * 3]; if (!(a === a) || !(b === b)) return 0; const l = Math.hypot(a - b, P[p * 3 + 1] - P[q * 3 + 1], P[p * 3 + 2] - P[q * 3 + 2]); return l > 0.012 ? 0 : (H[p] - H[q]) / Math.max(l, passo); };
    let a = x > 0 && x < N - 1 ? -d(i + 1, i - 1) : 0, b = y > 0 && y < N - 1 ? -d(i + N, i - N) : 0; const l = Math.hypot(a, b, 1);
    n[i * 4] = (a / l * .5 + .5) * 255; n[i * 4 + 1] = (b / l * .5 + .5) * 255; n[i * 4 + 2] = (1 / l * .5 + .5) * 255; n[i * 4 + 3] = 255;
  }
  return { normali: tele(n), ruvido: tele(r) };
}
const tele = (d, srgb = false) => { const t = new T.DataTexture(d, LATO, LATO); t.flipY = false; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 2; if (srgb) t.colorSpace = T.SRGBColorSpace; t.needsUpdate = true; return t; };

/** I colori della divisa (o dei panni), con numero e nome sulla schiena. */
function vernice(k) {
  const N = LATO, P = D.posti, o = new Uint8Array(N * N * 4), s = D.pelle, dietro = tavola(k.numero, k.nome), due = rgb(k.due);
  const m1 = rgb(k.maglia), c1 = rgb(k.corti), z1 = rgb(k.calze), sc = rgb(k.scarpe), cap = rgb(k.capelliColore || 0x1b120c), tono = k.tono || [1, .95, .91];
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const i = (y * N + x) * 4, q = i / 4 * 3, a = P[q], b = P[q + 1], c = P[q + 2], v = zonaDi(x, y), z = Math.floor(v / 28), ax = Math.abs(a);
    const j = (((y * s.height / N) | 0) * s.width + ((x * s.width / N) | 0)) * 4; let r = [s.data[j], s.data[j + 1], s.data[j + 2]], stoffa = 0;
    if (k.panni && z !== Z.SCARPE && z !== Z.MANO && !(z === Z.PELLE && b > 1.5)) {
      const sopra = z === Z.MAGLIA || z === Z.AVAMBRACCIO || z === Z.COLLETTO || z === Z.BORDO || b > 1; stoffa = 1; r = sopra ? m1 : c1;
      if (sopra && ax < 0.24 && b < 1.0) r = Math.floor(b * 130) % 4 === 1 ? due : m1.map((w) => w * .8);
      if (sopra && ax > 0.655 && ax < 0.72) r = Math.floor(ax * 130) % 4 === 1 ? due : m1.map((w) => w * .8);
      if (!sopra && ax > 0.155 && Math.abs(c + 0.005) < 0.012) r = due; if (!sopra && b < 0.1) r = c1.map((w) => w * .7);
    } else if (z === Z.MAGLIA) {
      stoffa = 1; r = m1; if (b < 0.965 && ax < 0.19) r = due; if (ax > 0.15 && ax < 0.19 && c < 0.03 && c > -0.03 && b < 1.3) r = due.map((w, n) => m1[n] * .45 + w * .55);
      if (c < 0.01 && ax < 0.17 && dietro) { const u = Math.round((0.5 - a / 0.36) * 511), w = Math.round((1.47 - b) / 0.42 * 599); if (u >= 0 && u < 512 && w >= 0 && w < 600) { const t = dietro[(w * 512 + u) * 4] / 255; r = r.map((g, n) => g * (1 - t) + due[n] * t); } }
      if (k.righe && Math.floor((a + .5) / .055) & 1) r = r.map((g) => g * .82);
    } else if (z === Z.COLLETTO || z === Z.BORDO) { r = due; stoffa = 1; } else if (z === Z.CORTI) { r = b < 0.712 || (ax > 0.172 && Math.abs(c) < 0.03) ? due : c1; stoffa = 1; } else if (z === Z.CALZE) { r = b > 0.38 && b < 0.405 ? due : b > 0.355 && b < 0.37 ? due : z1; stoffa = 1; } else if (z === Z.SCARPE) { r = b < 0.02 ? [225, 225, 220] : sc; } else if (z === Z.AVAMBRACCIO && k.guanti) { r = m1; stoffa = 1; } else if (z === Z.MANO && k.guanti) r = rgb(k.guanti);
    else { const sotto = z === Z.PELLE ? v : 0; r = r.map((g, n) => Math.min(255, g * tono[n])); const f = sotto === 2 ? .92 : sotto === 4 ? .42 : sotto === 5 && k.barba ? .3 * liscio(1.625, 1.59, b) * (.75 + .5 * rumore(a * 900, b * 900, c * 900)) : 0; if (f > 0) r = r.map((g, n) => g * (1 - f) + cap[n] * f); }
    if (stoffa) { const g = 0.93 + 0.1 * nube(a * 9, b * 9, c * 9, 2) + (((x ^ y) & 1) ? 0.015 : 0); r = r.map((w) => w * g); }
    o[i] = chiudi(r[0], 0, 255); o[i + 1] = chiudi(r[1], 0, 255); o[i + 2] = chiudi(r[2], 0, 255); o[i + 3] = 255;
  }
  return tele(o, true);
}
function tavola(numero, nome) {
  if (!numero) return null; const c = new OffscreenCanvas(512, 600), x = c.getContext('2d'); x.fillStyle = '#000'; x.fillRect(0, 0, 512, 600); x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'alphabetic';
  if (nome) { x.font = '84px Anton'; x.letterSpacing = '6px'; x.fillText(nome, 256, 150); } x.font = '360px Anton'; x.letterSpacing = '0px'; x.fillText(String(numero), 256, 520); return x.getImageData(0, 0, 512, 600).data;
}

/** Il corpo gonfiato in felpa e pantaloni: ogni punto esce lungo la sua normale, di quanto dice la zona, con le pieghe grosse. */
function vesti(geo) {
  const g = geo.clone(), p = g.attributes.position, n = g.attributes.normal, q = g.attributes.uv, N = p.count, off = new Float32Array(N), ix = g.index.array, chi = new Map(), gruppo = new Int32Array(N);
  for (let i = 0; i < N; i++) { const k = [p.getX(i), p.getY(i), p.getZ(i)].map((v) => Math.round(v * 2e4)).join(); if (!chi.has(k)) chi.set(k, chi.size); gruppo[i] = chi.get(k); }
  const G = chi.size, o = new Float32Array(G), nn = new Float32Array(G * 3), vic = Array.from({ length: G }, () => new Set());
  for (let i = 0; i < N; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), ax = Math.abs(x), v = zonaDi(chiudi(Math.floor(q.getX(i) * LATO), 0, LATO - 1), chiudi(Math.floor(q.getY(i) * LATO), 0, LATO - 1)), t = Math.floor(v / 28); let d = 0;
    if (t === Z.SCARPE || t === Z.MANO || (t === Z.PELLE && y > 1.5)) d = 0;
    else if (ax > 0.2 && y > 1.2) d = 0.024 + 0.016 * liscio(0.42, 0.62, ax) - 0.026 * liscio(0.645, 0.69, ax) + 0.006 * Math.sin(ax * 62 + Math.sin(y * 30) + z * 9);
    else if (y > 0.93) d = 0.03 + 0.022 * liscio(1.2, 1.02, y) - 0.03 * liscio(1.0, 0.95, y) + 0.005 * Math.sin(y * 48 + x * 17 + z * 9);
    else d = 0.024 + 0.014 * liscio(0.5, 0.2, y) + 0.006 * Math.sin(y * 40 + z * 14 + x * 8) + 0.008 * liscio(0.3, 0.1, y) * Math.sin(y * 90 + z * 10) - 0.02 * liscio(0.12, 0.07, y);
    const a = gruppo[i]; o[a] = Math.max(o[a], d); nn[a * 3] += n.getX(i); nn[a * 3 + 1] += n.getY(i); nn[a * 3 + 2] += n.getZ(i);
  }
  for (let t = 0; t < ix.length; t += 3) for (let k = 0; k < 3; k++) { const a = gruppo[ix[t + k]], b = gruppo[ix[t + (k + 1) % 3]]; vic[a].add(b); vic[b].add(a); }
  // sotto i panni il corpo ha già orli di manica, pantaloncini e calzettoni: si spianano (senza spostare i punti lungo l'arto,
  // così le righe dorate restano dritte), poi maniche e gambe si allargano fino al giro della stoffa
  let P = new Float32Array(G * 3); for (let i = 0; i < N; i++) for (let k = 0; k < 3; k++) P[gruppo[i] * 3 + k] = p.getComponent(i, k);
  const lungo = new Uint8Array(G); for (let i = 0; i < G; i++) lungo[i] = Math.abs(P[i * 3]) > 0.2 && P[i * 3 + 1] > 1.2 ? 0 : 1;
  for (let r = 0; r < 26; r++) { const S = P.slice(); for (let i = 0; i < G; i++) { if (o[i] < 0.004) continue; const n = vic[i].size; for (let k = 0; k < 3; k++) { if (k === lungo[i]) continue; let m = 0; for (const j of vic[i]) m += P[j * 3 + k]; S[i * 3 + k] = P[i * 3 + k] + (m / n - P[i * 3 + k]) * (r & 1 ? -.5 : .56); } } P = S; }
  const fasce = new Map(), fascia = (i) => { const x = P[i * 3], y = P[i * 3 + 1]; return lungo[i] ? (y < 0.84 ? 'g' + Math.sign(x) + Math.round(y / .035) : null) : 'b' + Math.sign(x) + Math.round(Math.abs(x) / .035); };
  for (let i = 0; i < G; i++) { const f = fascia(i); if (!f || o[i] < .004) continue; const c = fasce.get(f) || [0, 0, 0, 0]; for (let k = 0; k < 3; k++) c[k] += P[i * 3 + k]; c[3]++; fasce.set(f, c); }
  for (let i = 0; i < G; i++) {
    const f = fascia(i); if (!f || o[i] < .004) continue; const c = fasce.get(f), a = lungo[i] ? 0 : 1, h = lungo[i] ? P[i * 3 + 1] : Math.abs(P[i * 3]), A = P[i * 3 + a] - c[a] / c[3], B = P[i * 3 + 2] - c[2] / c[3], r = Math.hypot(A, B) || 1, ang = Math.atan2(B, A);
    let R; if (lungo[i]) R = (0.098 + 0.012 * liscio(.55, .75, h) + 0.012 * liscio(.42, .2, h) - 0.044 * liscio(.115, .075, h)) * (1 + .07 * Math.cos(ang * 2 + h * 9) + .055 * Math.sin(h * 34 + ang * 1.5) + .06 * Math.sin(h * 75 + ang) * liscio(.36, .16, h) + .05 * Math.sin(h * 58 - ang * 2) * liscio(.14, 0, Math.abs(h - .5)));
    else R = (0.082 - .006 * liscio(.25, .5, h) + .01 * liscio(.5, .62, h) - .044 * liscio(.645, .69, h)) * (1 + .07 * Math.sin(h * 46 + ang * 1.4) + .06 * Math.cos(ang * 2 + h * 14) + .06 * Math.sin(h * 95 - ang) * liscio(.12, 0, Math.abs(h - .44)));
    const forza = lungo[i] ? liscio(.84, .72, h) * liscio(.05, .08, h) : liscio(.2, .27, h) * liscio(.70, .67, h), n = mix(r, Math.max(r * .4 + R * .75, r + .008), forza) / r;
    P[i * 3 + a] = c[a] / c[3] + A * n; P[i * 3 + 2] = c[2] / c[3] + B * n; o[i] *= 1 - forza * .8;
  }
  for (let i = 0; i < N; i++) for (let k = 0; k < 3; k++) p.setComponent(i, k, P[gruppo[i] * 3 + k]);
  let ora = o; for (let r = 0; r < 2; r++) { const s = new Float32Array(G); for (let i = 0; i < G; i++) { if (!ora[i]) continue; let m = ora[i], c = 1; for (const j of vic[i]) { m += ora[j]; c++; } s[i] = m / c; } ora = s; }
  for (let i = 0; i < N; i++) { const a = gruppo[i], l = Math.hypot(nn[a * 3], nn[a * 3 + 1], nn[a * 3 + 2]) || 1; for (let k = 0; k < 3; k++) p.setComponent(i, k, p.getComponent(i, k) + nn[a * 3 + k] / l * ora[a]); }
  const N2 = new Float32Array(G * 3), va = new T.Vector3(), vb = new T.Vector3(), vc = new T.Vector3();
  for (let t = 0; t < ix.length; t += 3) { va.fromBufferAttribute(p, ix[t]); vb.fromBufferAttribute(p, ix[t + 1]).sub(va); vc.fromBufferAttribute(p, ix[t + 2]).sub(va); vb.cross(vc); for (let k = 0; k < 3; k++) { const a = gruppo[ix[t + k]] * 3; N2[a] += vb.x; N2[a + 1] += vb.y; N2[a + 2] += vb.z; } }
  for (let i = 0; i < N; i++) { va.fromArray(N2, gruppo[i] * 3).normalize(); n.setXYZ(i, va.x, va.y, va.z); }
  return g;
}

/** Il cappuccio alzato: anelli che vanno dal bordo intorno al viso fin dietro la nuca, attaccati a testa, collo e schiena. */
function cappuccio(ossa) {
  const A = [[0.128, .078, 1.555, 1.752], [0.122, .092, 1.535, 1.776], [0.095, .108, 1.50, 1.796], [0.05, .122, 1.465, 1.812], [0, .130, 1.435, 1.818], [-.05, .132, 1.41, 1.806], [-.092, .122, 1.392, 1.775], [-.125, .1, 1.385, 1.725], [-.150, .066, 1.39, 1.655], [-.160, .03, 1.42, 1.58], [-.163, .002, 1.48, 1.5]];
  const giro = 56, fine = 4, anelli = (A.length - 1) * fine + 1, pos = [], uv = [], ind = [], pesi = [], chi = [], T0 = ossa.indexOf('Head'), T1 = ossa.indexOf('neck_01'), T2 = ossa.indexOf('spine_03');
  for (let r = 0; r < anelli; r++) {
    const f = r / fine, i = Math.min(A.length - 2, Math.floor(f)), t = f - i, P = (k) => A[chiudi(k, 0, A.length - 1)], c = [0, 1, 2, 3].map((k) => { const [a, b, d, e] = [P(i - 1)[k], P(i)[k], P(i + 1)[k], P(i + 2)[k]]; return b + .5 * t * (d - a + t * (2 * a - 5 * b + 4 * d - e + t * (3 * (b - d) + e - a))); });
    for (let j = 0; j <= giro; j++) {
      const a = j / giro * 6.28318, s = Math.sin(a), k = Math.cos(a), my = (c[2] + c[3]) / 2, ry = (c[3] - c[2]) / 2, x = c[1] * Math.sign(s) * Math.pow(Math.abs(s), .85), y = my - ry * k, basso = liscio(1.56, 1.42, y);
      const w = 0.006 * nube(x * 9, y * 11, c[0] * 12 + 4, 3) * liscio(0, 5, r) + .004 * Math.sin(y * 70 + Math.abs(x) * 40) * basso;
      const X = x * (1 + basso * .22) + w * s, Y = y + w, W = c[0] + (basso * -.012) + (r < 3 ? .006 * Math.cos(a * 2) : 0); pos.push(X, Y, W); uv.push(j / giro * 3, f * .35);
      const testa = liscio(1.50, 1.60, Y), collo = (1 - testa) * liscio(1.38, 1.47, Y); chi.push(T0, T1, T2, 0); pesi.push(testa, collo, 1 - testa - collo, 0);
    }
  }
  for (let r = 0; r < anelli - 1; r++) for (let j = 0; j < giro; j++) { const a = r * (giro + 1) + j, b = a + giro + 1; ind.push(a, a + 1, b, b, a + 1, b + 1); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setAttribute('skinIndex', new T.Uint16BufferAttribute(chi, 4)); g.setAttribute('skinWeight', new T.Float32BufferAttribute(pesi, 4)); g.setIndex(ind); g.computeVertexNormals(); return g;
}

const PRONTI = new Map();
const CORPI = {};
const v1 = new T.Vector3(), v2 = new T.Vector3(), v3 = new T.Vector3(), v4 = new T.Vector3(), q1 = new T.Quaternion(), q2 = new T.Quaternion(), q3 = new T.Quaternion();
const BACINO = 0.94;

export class Attore {
  /** k: { panni, maglia, corti, calze, scarpe, due, numero, nome, capelli, capelliColore, tono, barba } */
  constructor(k, lod = 0) {
    this.k = k; this.g = new T.Group(); this.perno = new T.Group(); this.perno.position.y = BACINO; this.g.add(this.perno);
    const s = SkeletonUtils.clone(D.scena); s.position.y = -BACINO; this.perno.add(s); this.ossa = {}; let corpo = null; const via = [];
    s.traverse((o) => { if (o.isBone) this.ossa[o.name] = o; if (o.isSkinnedMesh) { const l = /Lod(\d)/.exec(o.name); if ((l ? +l[1] : 0) === lod) corpo = o; else via.push(o); } }); via.forEach((o) => o.parent.remove(o));
    const key = JSON.stringify(k); if (!PRONTI.has(key)) PRONTI.set(key, vernice(k));
    if (k.panni) D.rilievoPanni ||= rilievo(true); const ri = k.panni ? D.rilievoPanni : D.rilievoDivisa;
    this.mat = new T.MeshPhysicalMaterial({ map: PRONTI.get(key), normalMap: ri.normali, roughnessMap: ri.ruvido, roughness: 1, metalness: 0, normalScale: new T.Vector2(1, 1), sheen: k.panni ? 0.5 : 0.25, sheenRoughness: .6, sheenColor: new T.Color(k.panni ? 0x33363f : k.maglia) });
    if (k.panni) corpo.geometry = (CORPI.vestito ||= vesti(D.corpo.geometry)); corpo.material = this.mat; corpo.castShadow = corpo.receiveShadow = true; corpo.frustumCulled = false; this.corpo = corpo;
    s.updateMatrixWorld(true); this.riposo = {}; for (const n in this.ossa) this.riposo[n] = this.ossa[n].quaternion.clone(); this.riposoP = this.ossa.pelvis.position.clone();
    if (k.panni) {
      const c = new T.SkinnedMesh((CORPI.cappuccio ||= cappuccio(corpo.skeleton.bones.map((b) => b.name))), new T.MeshPhysicalMaterial({ color: k.maglia, roughness: .9, side: T.DoubleSide, sheen: .5, sheenRoughness: .6, sheenColor: new T.Color(0x33363f) }));
      c.bind(corpo.skeleton, corpo.bindMatrix); c.castShadow = c.receiveShadow = true; c.frustumCulled = false; corpo.parent.add(c); this.cappuccio = c;
    } else if (k.capelli && D.capelli[k.capelli] && lod < 2) {
      const t = this.ossa.Head; s.parent.updateWorldMatrix(true, false); const inv = t.matrixWorld.clone().invert().multiply(s.matrixWorld);
      const c = new T.Mesh(D.capelli[k.capelli].clone().applyMatrix4(inv), new T.MeshStandardMaterial({ color: k.capelliColore || 0x1b120c, roughness: .62 })); c.castShadow = true; t.add(c); this.chioma = c;
    }
  }

  /** Mette la posa di un movimento al secondo t; con peso < 1 si mescola con la posa che c'è già. */
  clip(nome, t, { peso = 1, ciclo = false, solo = null } = {}) {
    const c = D.clip.clip[nome], n = c.n, B = D.clip.ossa.length; let f = t * (c.fps || D.clip.fps); f = ciclo ? ((f % (n - 1)) + (n - 1)) % (n - 1) : chiudi(f, 0, n - 1); const a = Math.floor(f), b = Math.min(n - 1, a + 1), u = f - a;
    if (!solo) { const p = (i) => v1.set(c.p[i * 3], c.p[i * 3 + 1], c.p[i * 3 + 2]).multiplyScalar(1e-4); v2.copy(p(a)); v2.lerp(p(b), u); if (peso >= 1) this.ossa.pelvis.position.copy(v2); else this.ossa.pelvis.position.lerp(v2, peso); }
    D.clip.ossa.forEach((o, k) => { if (solo && !solo.includes(o)) return; const i = (a * B + k) * 4, j = (b * B + k) * 4; q1.set(c.q[i], c.q[i + 1], c.q[i + 2], c.q[i + 3]).normalize(); q2.set(c.q[j], c.q[j + 1], c.q[j + 2], c.q[j + 3]).normalize(); q1.slerp(q2, u); if (peso >= 1) this.ossa[o].quaternion.copy(q1); else this.ossa[o].quaternion.slerp(q1, peso); });
    return this;
  }
  aggiorna() { this.g.updateMatrixWorld(true); return this; }
  /** Direzione dal corpo (x sinistra, y alto, z avanti) al mondo. */
  verso(d, out) { return out.set(d[0], d[1], d[2]).normalize().applyQuaternion(this.perno.getWorldQuaternion(q3)); }
  ruotaMondo(osso, q) { const b = this.ossa[osso], p = b.parent.getWorldQuaternion(q2), w = b.getWorldQuaternion(q3); w.premultiply(q); b.quaternion.copy(p.invert().multiply(w)); b.updateMatrixWorld(true); }
  /** Gira un osso di «ang» intorno a un asse scritto nel verso del corpo. */
  gira(osso, asse, ang) { this.verso(asse, v1); this.ruotaMondo(osso, q1.setFromAxisAngle(v1, ang)); return this; }
  punta(osso, figlio, mondo) { const a = this.ossa[osso].getWorldPosition(v2), b = this.ossa[figlio].getWorldPosition(v3).sub(a).normalize(); q1.setFromUnitVectors(b, v4.copy(mondo).normalize()); this.ruotaMondo(osso, q1); }
  /** Posa scritta per direzioni: { coscia_l, gamba_l, piede_l, braccio_l, avambraccio_l, ... , schiena:[x,y,z] in radianti, testa:[...] }. */
  dirigi(P, base = 'idle', t0 = 0) {
    for (const n in this.riposo) this.ossa[n].quaternion.copy(this.riposo[n]); this.clip(base, t0); this.aggiorna();
    if (P.schiena) for (const o of ['spine_01', 'spine_02', 'spine_03']) P.schiena.forEach((a, i) => a && this.gira(o, [+(i === 0), +(i === 1), +(i === 2)], a / 3));
    if (P.testa) for (const o of ['neck_01', 'Head']) P.testa.forEach((a, i) => a && this.gira(o, [+(i === 0), +(i === 1), +(i === 2)], a / 2));
    const M = [['braccio', 'upperarm', 'lowerarm'], ['avambraccio', 'lowerarm', 'hand'], ['coscia', 'thigh', 'calf'], ['gamba', 'calf', 'foot'], ['piede', 'foot', 'ball']], w = new T.Vector3();
    for (const l of ['l', 'r']) for (const [n, o, f] of M) if (P[n + '_' + l]) this.punta(o + '_' + l, f + '_' + l, this.verso(P[n + '_' + l], w));
    return this;
  }
  /** Piega braccio o gamba perché mano o piede arrivino nel punto (mondo); «polo» dice da che parte va gomito o ginocchio. */
  arriva(cosa, punto, polo) {
    const [a, b, c] = cosa.startsWith('mano') ? ['upperarm', 'lowerarm', 'hand'] : ['thigh', 'calf', 'foot'], l = cosa.slice(-2), A = this.ossa[a + l].getWorldPosition(new T.Vector3()), B = this.ossa[b + l].getWorldPosition(new T.Vector3()), C = this.ossa[c + l].getWorldPosition(new T.Vector3());
    const l1 = A.distanceTo(B), l2 = B.distanceTo(C), d = new T.Vector3().copy(punto).sub(A), k = Math.min(d.length(), (l1 + l2) * .999), e = d.clone().normalize(), x = (l1 * l1 - l2 * l2 + k * k) / (2 * k), y = Math.sqrt(Math.max(0, l1 * l1 - x * x)), p = this.verso(polo, new T.Vector3()); p.addScaledVector(e, -p.dot(e)).normalize();
    const G = A.clone().addScaledVector(e, x).addScaledVector(p, y); this.punta(a + l, b + l, G.clone().sub(A)); this.punta(b + l, c + l, A.clone().addScaledVector(e, k).sub(G)); return this;
  }
  dove(osso, out = new T.Vector3()) { return this.ossa[osso].getWorldPosition(out); }
}
/** Mescola due pose scritte per direzioni. */
export function mescola(chiaviPosa, t, f) {
  const nomi = new Set(chiaviPosa.flatMap(([, p]) => Object.keys(p))), out = {};
  for (const n of nomi) out[n] = f(chiaviPosa.filter(([, p]) => p[n]).map(([k, p]) => [k, p[n]]), t);
  return out;
}
export const DIVISE = {
  ragazzo: { panni: true, maglia: 0x2c303c, corti: 0x252935, calze: 0x252935, scarpe: 0x8d867a, due: 0xc98f2a },
  nove: { maglia: 0x16307c, corti: 0x142a6c, calze: 0x16307c, scarpe: 0x14161c, due: 0xf0b93a, numero: 9, nome: 'TITANO', capelli: 'Ciuffo', capelliColore: 0x2a1a10 },
  sette: { maglia: 0x16307c, corti: 0x142a6c, calze: 0x16307c, scarpe: 0xe8e8e8, due: 0xf0b93a, numero: 7, nome: 'GUAITA', capelli: 'Corti', capelliColore: 0x120c08, tono: [.86, .74, .62], barba: true },
  dieci: { maglia: 0x16307c, corti: 0x142a6c, calze: 0x16307c, scarpe: 0xc9402a, due: 0xf0b93a, numero: 10, nome: 'CESTA', capelli: 'Ricci', capelliColore: 0x1b110a, tono: [.72, .58, .48] },
  quattro: { maglia: 0x16307c, corti: 0x142a6c, calze: 0x16307c, scarpe: 0x2a2c33, due: 0xf0b93a, numero: 4, nome: 'MONTALE', capelli: 'Sfumati', capelliColore: 0x3a2414, barba: true },
  portiere: { maglia: 0xc8621a, corti: 0x23180f, calze: 0xc8621a, scarpe: 0x18181c, due: 0xffe2a8, numero: 1, nome: 'PORTA', guanti: 0xf2f2ee, capelli: 'Riga', capelliColore: 0x3c2716 },
  avversario: { maglia: 0xe9e6de, corti: 0xe9e6de, calze: 0xe9e6de, scarpe: 0x222222, due: 0x9c1f2b, numero: 5, nome: 'FERRO', capelli: 'Corti', capelliColore: 0x100b08, tono: [.96, .86, .76] },
  avversario2: { maglia: 0xe9e6de, corti: 0xe9e6de, calze: 0xe9e6de, scarpe: 0x222222, due: 0x9c1f2b, numero: 3, nome: 'ROCCO', capelli: 'Spettinati', capelliColore: 0x4a2f18 },
  portiereAvv: { maglia: 0x2f8f5a, corti: 0x14241b, calze: 0x2f8f5a, scarpe: 0x18181c, due: 0xf0f0e8, numero: 1, nome: 'MURO', guanti: 0xf2f2ee, capelli: 'Corti', capelliColore: 0x20140c },
};

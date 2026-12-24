/* Lettere in rilievo dai contorni di Anton (public/intro/lettere.json): testi d'oro, scritte sul tetto, logo. */
import * as T from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
function forme(l) {
  const p = new T.ShapePath(); for (const [op, ...v] of l.p) {
    if (op === 'm') p.moveTo(v[0], v[1]); else if (op === 'l') p.lineTo(v[0], v[1]); else if (op === 'c') p.currentPath.closePath();
    // curve in stile TrueType: fra due punti di controllo c'è un punto sottinteso a metà
    else if (op === 'q') { const n = v.length / 2; for (let i = 0; i < n - 1; i++) { const x = v[i * 2], y = v[i * 2 + 1], ult = i === n - 2, X = ult ? v[(i + 1) * 2] : (x + v[(i + 1) * 2]) / 2, Y = ult ? v[(i + 1) * 2 + 1] : (y + v[(i + 1) * 2 + 1]) / 2; p.quadraticCurveTo(x, y, X, Y); } }
  }
  return p.toShapes(false);
}
/** Le geometrie delle lettere, una per una: { g, x, w } in unità di «corpo», già centrate. */
export function lettere(L, testo, { corpo = 1, spesso = .2, smusso = .02, passi = 3, spazio = .02, curve = 8 } = {}) {
  let x = 0; const o = []; for (const c of testo) { const l = L[c]; if (!l || c === ' ') { x += (l ? l.w : .22) * corpo + spazio * corpo; continue; } const g = new T.ExtrudeGeometry(forme(l), { depth: spesso / corpo, bevelEnabled: smusso > 0, bevelSize: smusso / corpo, bevelThickness: smusso * 1.2 / corpo, bevelSegments: passi, curveSegments: curve }); g.scale(corpo, corpo, corpo); g.translate(-l.w * corpo / 2, 0, -spesso / 2); o.push({ g, x: x + l.w * corpo / 2, w: l.w * corpo, c }); x += l.w * corpo + spazio * corpo; }
  const tot = x - spazio * corpo; o.forEach((q) => { q.x -= tot / 2; }); o.largo = tot; return o;
}
/** Una parola in un pezzo solo: gruppo 0 le facce, gruppo 1 i fianchi, così possono avere due materiali. */
export function parola(L, testo, k) {
  const l = lettere(L, testo, k), parti = [[], []];
  for (const q of l) { q.g.translate(q.x, 0, 0); for (const w of q.g.groups) { const g = new T.BufferGeometry(); for (const n of ['position', 'normal', 'uv']) { const a = q.g.attributes[n]; g.setAttribute(n, new T.BufferAttribute(a.array.slice(w.start * a.itemSize, (w.start + w.count) * a.itemSize), a.itemSize)); } parti[w.materialIndex].push(g); } }
  const g = mergeGeometries(parti.map((p) => mergeGeometries(p)), true); g.userData.largo = l.largo; return g;
}

/* Pietre, muri, gradini, merli, fiaccole: ogni blocco è una pietra vera, con gli spigoli rovinati, messa giù una per una. */
import * as T from 'three';
import { caso, nube } from '../numeri.js';
import { pietra, fiamma } from './materia.js';

/** Un blocco lungo 1, con gli spigoli smussati e la faccia irregolare. */
function sasso(seme, n = 5, smusso = .05, gobba = .018) {
  const g = new T.BoxGeometry(1, 1, 1, n, n, n), p = g.attributes.position, v = new T.Vector3();
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const a = [v.x, v.y, v.z], bordo = a.map((q) => Math.abs(q) > .499), k = bordo.filter(Boolean).length; if (k >= 2) for (let j = 0; j < 3; j++) if (bordo[j]) a[j] *= 1 - smusso * (k - 1) * (.6 + .8 * (nube(a[0] * 3 + seme, a[1] * 3, a[2] * 3, 2) + .5)); const w = 1 + gobba * nube(v.x * 2.3 + seme * 7, v.y * 2.3, v.z * 2.3, 3) * 2; p.setXYZ(i, a[0] * w, a[1] * w, a[2] * w); }
  g.computeVertexNormals(); return g;
}
/** Raccoglie i blocchi e alla fine li mette in poche maglie ripetute. */
export class Mucchio {
  constructor(mat, forme = 3, dettaglio = 5, smusso, gobba) { this.mat = mat; this.liste = Array.from({ length: forme }, () => []); this.det = [dettaglio, smusso, gobba]; this.r = caso(forme * 31 + dettaglio); this.o = new T.Object3D(); this.base = new T.Matrix4(); }
  metti(x, y, z, sx, sy, sz, ry = 0, storto = .012) { const o = this.o, r = this.r; o.position.set(x, y, z); o.rotation.set((r() - .5) * storto * 2, ry + (r() - .5) * storto * 2, (r() - .5) * storto * 2); o.scale.set(sx, sy, sz); o.updateMatrix(); this.liste[Math.floor(r() * this.liste.length)].push(new T.Matrix4().multiplyMatrices(this.base, o.matrix)); return this; }
  /** Muro dritto da (x, z), nella direzione «ang», pieno di file sfalsate. buco(s, y) dice dove non mettere pietre. */
  muro(x, y, z, ang, lungo, alto, spesso, { fila = .42, pezzo = .85, buco = null, sporge = .05 } = {}) {
    const r = this.r, c = Math.cos(ang), s = Math.sin(ang), n = Math.max(1, Math.round(alto / fila)), h = alto / n;
    for (let i = 0; i < n; i++) { let a = -(r() * pezzo * .6) * (i & 1); while (a < lungo) { let l = pezzo * (.6 + r() * .8), da = Math.max(0, a), fino = Math.min(lungo, a + l); if (lungo - fino < pezzo * .25) fino = lungo; a = a + l; if (fino === lungo) a = lungo; const m = (da + fino) / 2, hh = y + h * (i + .5); if (fino - da < .05 || (buco && buco(m, hh - y, fino - da))) continue; const f = (r() - .5) * sporge; this.metti(x + c * m - s * f, hh, z - s * m - c * f, (fino - da) * .985, h * .97, spesso * (1 + (r() - .5) * .06), ang); } }
    return this;
  }
  /** Il cuore pieno dietro le pietre: chiude le fessure da cui passerebbe la luce. */
  pieno(x, y, z, l, a, s, ang = 0) { const g = new T.BoxGeometry(l, a, s); g.rotateY(ang); g.translate(x, y, z); (this.cuori ||= []).push(g); return this; }
  /** Un merlo: tre file di pietre e la lastra sopra. */
  merlo(x, y, z, ang, l = 1.1, h = 1.1, s = .5) { const c = Math.cos(ang), q = Math.sin(ang); this.muro(x - c * l / 2, y, z + q * l / 2, ang, l, h, s, { fila: .36, pezzo: .55, sporge: .03 }); this.pieno(x, y + h / 2, z, l * .9, h, s * .8, ang); this.metti(x, y + h + .06, z, l * 1.1, .13, s * 1.2, ang); return this; }
  fine() { const g = new T.Group(); this.liste.forEach((l, i) => { if (!l.length) return; const m = new T.InstancedMesh(sasso(i * 3.7 + 1, ...this.det), this.mat, l.length); l.forEach((q, j) => m.setMatrixAt(j, q)); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; g.add(m); }); for (const q of this.cuori || []) { const m = new T.Mesh(q, this.mat); m.castShadow = m.receiveShadow = true; g.add(m); } return g; }
}
/** Fiaccola al muro (o braciere) col suo lume che trema. */
export function fuoco(x, y, z, { alta = .8, larga = .55, forza = 14, raggio = 9, colore = 0xffa25c, seme = 1, ombre = false, manico = true } = {}) {
  const g = new T.Group(); g.position.set(x, y, z); const f = [0, 1].map((i) => { const q = fiamma(1, seme * .37 + i * .43); q.scale.set(larga * (1.25 - i * .4), alta * (1 - i * .22), 1); g.add(q); return q; });
  if (manico) { const ferro = new T.MeshStandardMaterial({ color: 0x15110e, roughness: .55, metalness: .8 }), a = new T.Mesh(new T.CylinderGeometry(.09, .05, .22, 10), ferro), b = new T.Mesh(new T.CylinderGeometry(.028, .028, .75, 8), ferro); a.position.y = -.06; b.position.y = -.5; a.castShadow = b.castShadow = true; g.add(a, b); }
  const l = new T.PointLight(colore, forza, raggio, 1.7); l.position.set(0, alta * .45, 0); if (ombre) { l.castShadow = true; l.shadow.mapSize.set(1024, 1024); l.shadow.bias = -.004; l.shadow.radius = 3; } g.add(l);
  g.userData.tempo = (t) => { f.forEach((q) => { q.material.uniforms.t.value = t + seme * 3.1; }); const k = 1 + .13 * Math.sin(t * 17 + seme * 5) + .1 * Math.sin(t * 29.3 + seme) + .07 * Math.sin(t * 43 + seme * 2); l.intensity = forza * k; l.position.x = .03 * Math.sin(t * 21 + seme); }; return g;
}
/** Scintille e polvere: punti la cui posizione dipende solo dal tempo. */
export function pulviscolo(n, { box, colore = 0xffb070, misura = .02, sale = .3, vento = [.2, 0], seme = 1, forza = 2, vita = 5 }) {
  const r = caso(seme), a = [], b = []; for (let i = 0; i < n; i++) { a.push(r() * box[3] + box[0], r() * box[4] + box[1], r() * box[5] + box[2]); b.push(r(), r(), r()); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(a, 3)); g.setAttribute('caso', new T.Float32BufferAttribute(b, 3));
  const m = new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { t: { value: 0 }, c: { value: new T.Color(colore).multiplyScalar(forza) }, mis: { value: misura }, sale: { value: sale }, vento: { value: new T.Vector2(...vento) }, vita: { value: vita }, alto: { value: 888 } },
    vertexShader: `attribute vec3 caso; uniform float t, mis, sale, vita, alto; uniform vec2 vento; varying float a; void main(){ float k = fract(t / vita * (.7 + caso.x * .6) + caso.y); vec3 p = position + vec3(vento.x * k * vita, sale * k * vita, vento.y * k * vita); p += .18 * vec3(sin(t * 1.7 + caso.z * 40.), sin(t * 1.3 + caso.x * 31.), cos(t * 1.9 + caso.y * 23.)); a = smoothstep(0., .15, k) * smoothstep(1., .6, k) * (.4 + .6 * caso.z); vec4 q = modelViewMatrix * vec4(p, 1.); gl_Position = projectionMatrix * q; float s = mis * (.5 + caso.z) * alto * projectionMatrix[1][1] / -q.z * .5; gl_PointSize = clamp(s, 1., 40.); a *= min(1., s); }`,
    fragmentShader: 'varying float a; uniform vec3 c; void main(){ float d = length(gl_PointCoord - .5) * 2.; gl_FragColor = vec4(c * a * smoothstep(1., .2, d), 1.); }' });
  const p = new T.Points(g, m); p.frustumCulled = false; p.userData.tempo = (t) => { m.uniforms.t.value = t; }; return p;
}
/** Foglie secche per terra, sparse da «dove(r)», che dice posto e altezza. */
export function foglie(n, dove, seme = 5) {
  const g = new T.PlaneGeometry(.09, .055, 3, 1), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, .35 * Math.abs(p.getX(i)) + .1 * p.getY(i)); g.computeVertexNormals();
  const m = new T.InstancedMesh(g, new T.MeshStandardMaterial({ side: T.DoubleSide, roughness: .8 }), n), r = caso(seme), o = new T.Object3D(), c = new T.Color(), T3 = [0x8a4a1c, 0xb06a22, 0x6a3216, 0x9a7a2c, 0x54301a];
  for (let i = 0; i < n; i++) { const q = dove(r); o.position.set(q[0], q[1] + .012, q[2]); o.rotation.set(-Math.PI / 2 + (r() - .5) * .7, (r() - .5) * .7, r() * 6.3); o.scale.setScalar(.6 + r()); o.updateMatrix(); m.setMatrixAt(i, o.matrix); m.setColorAt(i, c.set(T3[Math.floor(r() * 5)])); } m.castShadow = m.receiveShadow = true; m.frustumCulled = false; return m;
}
/** Ciuffi d'erba e piante: lame piegate. */
export function erba(n, dove, { alta = .3, colore = 0x3a4a1c, seme = 8 } = {}) {
  const g = new T.PlaneGeometry(.018, 1, 1, 4); g.translate(0, .5, 0); const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i); p.setX(i, p.getX(i) * (1 - y * .85)); p.setZ(i, y * y * .35); } g.computeVertexNormals();
  const m = new T.InstancedMesh(g, new T.MeshStandardMaterial({ side: T.DoubleSide, roughness: .75 }), n), r = caso(seme), o = new T.Object3D(), c = new T.Color(), b = new T.Color(colore); for (let i = 0; i < n; i++) { const q = dove(r); o.position.set(...q); o.rotation.set((r() - .5) * .7, r() * 6.3, (r() - .5) * .7); o.scale.set(1 + r(), alta * (.4 + r()), alta * (.5 + r())); o.updateMatrix(); m.setMatrixAt(i, o.matrix); m.setColorAt(i, c.copy(b).multiplyScalar(.6 + r() * .9)); } m.castShadow = m.receiveShadow = true; m.frustumCulled = false; return m;
}
export const PIETRE = { muro: () => pietra({ scala: 1.7, tinta: 0xe0c6a4, rilievo: 1.1, verde: .5 }), gradino: () => pietra({ scala: 1.9, tinta: new T.Color(0xf0dcc4).multiplyScalar(1.7), rilievo: .8, umido: .12, varia: .25, alzata: .5 }), lastra: () => pietra({ scala: 2.2, tinta: 0xd8bf9f, rilievo: .8, umido: .35 }) };

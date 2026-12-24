/* Il Monte Titano: la rupe con le tre cime, i boschi sopra e le tre torri accese. Forma nostra, ispirata al profilo vero.
   Misure in metri veri; la cresta corre lungo x, la parete guarda verso +z. */
import * as T from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { nube, creste, liscio, caso, mix, chiudi } from '../numeri.js';
import { pietra, bandiera } from './materia.js';

export const CIME = [[-150, 150, 'montale'], [0, 196, 'guaita'], [128, 158, 'cesta']];
// la cresta: un crinale lungo e alto, con le cime appena staccate, ripide da una parte e dolci dall'altra
const cresta = (x) => {
  let h = 112 + 13 * nube(x * .011, 3, 1, 3) - 26 * liscio(150, 330, Math.abs(x - 10)) - 95 * liscio(300, 380, Math.abs(x));
  for (const [c, a, n] of CIME) { const d = (x - c) / (n === 'guaita' ? 92 : 62), u = d < 0 ? -d * .80 : d * 1.25, f = Math.exp(-Math.pow(u, 1.55) * 2.1); h = Math.max(h, 0) + (a - 112) * f * (1 - .0); }
  const vicino = Math.min(...CIME.map(([c]) => Math.abs(x - c))); return h + liscio(8, 34, vicino) * (9 * nube(x * .05, 9, 2, 4) + 6 * creste(x * .021, 4, 4, 3));
};
const filo = (x) => 14 * nube(x * .011, 7, 7, 3) + 10 * nube(x * .03, 1, 8, 2);

export class Titano {
  constructor({ nx = 620, ny = 230, alberi = 5200, bandiere = true } = {}) {
    this.g = new T.Group(); const pos = [], verde = [], ind = [], L = 380;
    for (let i = 0; i <= nx; i++) {
      const x = (i / nx * 2 - 1) * L, H = cresta(x), f = filo(x);
      for (let j = 0; j <= ny; j++) {
        const v = j / ny; let y, z, forte;
        // dal piede davanti: ghiaione, parete quasi dritta, ciglio, poi il pendio boscoso dietro
        if (v < .2) { const t = v / .2; z = mix(190, 34, t); y = mix(-60, H * .22, Math.pow(t, 1.5)); forte = t * .7; } else if (v < .72) { const t = (v - .2) / .52; z = 34 - 34 * Math.pow(t, .8); y = mix(H * .22, H, t); forte = 1; } else { const t = (v - .72) / .28; z = -Math.pow(t, 1.2) * 330; y = H - (H + 60) * Math.pow(t, 1.35); forte = .45 * (1 - t) * liscio(0, .12, t); }
        z += f; const b = creste(x * .022, y * .006 + 4, z * .01, 5), g = creste(x * .06 + 9, y * .022, z * .04, 4), s = nube(x * .16, y * .16, z * .16, 3), rip = forte * (1 - .55 * liscio(.64, .72, v)), torre = Math.min(...CIME.map(([c]) => Math.abs(x - c))), piatto = liscio(8, 24, torre + Math.abs(z - f) * .5);
        z += rip * (b * 26 + g * 11 + s * 2); y += rip * (s * 2.4 + g * 3.2) * piatto + forte * piatto * nube(x * .05, z * .05, 3, 3) * 4; if (v < .72 && v > .2) { const gr = Math.sin(y * .16 + nube(x * .02, 0, 0, 2) * 5); z += gr * 2.2 * rip; }
        pos.push(x, y, z); verde.push(0);
      }
    }
    for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) { const a = i * (ny + 1) + j, b = a + ny + 1; ind.push(a, b, a + 1, b, b + 1, a + 1); }
    const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); geo.setIndex(ind); geo.computeVertexNormals();
    const rupe = new T.Mesh(geo, pietra({ quale: 'roccia', scala: 38, tinta: 0xe9e6e0, rilievo: 1.2, verde: .95 })); rupe.castShadow = rupe.receiveShadow = true; rupe.frustumCulled = false; this.g.add(rupe); this.rupe = rupe;
    this.piante(geo, alberi); this.torri = {}; for (const [x, , n] of CIME) this.torre(x, cresta(x) - 3, filo(x) - 7, n, bandiere);
  }
  piante(geo, quanti) {
    const p = geo.attributes.position, n = geo.attributes.normal, r = caso(77), o = new T.Object3D(), c = new T.Color(), chioma = new T.IcosahedronGeometry(1, 1), q = chioma.attributes.position; for (let i = 0; i < q.count; i++) { const k = 1 + .5 * nube(q.getX(i) * 2.1, q.getY(i) * 2.1, q.getZ(i) * 2.1, 3); q.setXYZ(i, q.getX(i) * k, q.getY(i) * k * .85, q.getZ(i) * k); } chioma.computeVertexNormals();
    const cip = new T.ConeGeometry(.42, 3.4, 7, 5), w = cip.attributes.position; for (let i = 0; i < w.count; i++) { const k = 1 + .25 * nube(w.getX(i) * 5, w.getY(i) * 2, w.getZ(i) * 5, 2); w.setX(i, w.getX(i) * k); w.setZ(i, w.getZ(i) * k); } cip.computeVertexNormals();
    const mat = new T.MeshStandardMaterial({ roughness: .95 }), A = new T.InstancedMesh(chioma, mat, quanti), B = new T.InstancedMesh(cip, mat, 260); let a = 0, b = 0, giri = 0;
    while ((a < quanti || b < 260) && giri++ < quanti * 40) { const i = Math.floor(r() * p.count), su = n.getY(i), x = p.getX(i), y = p.getY(i), z = p.getZ(i); if (su < .42 + r() * .25) { if (!(su > .12 && r() < .03)) continue; } const vicino = Math.min(...CIME.map(([c]) => Math.hypot(x - c, (z - filo(c) + 7)))); if (vicino < 17) continue;
      if (b < 260 && y > 95 && vicino < 70 && z < 30 && r() < .3) { o.position.set(x, y + 3.4, z); o.rotation.set(0, r() * 6, 0); o.scale.setScalar(1.5 + r() * 1.3); o.updateMatrix(); B.setMatrixAt(b, o.matrix); B.setColorAt(b++, c.setHSL(.27, .3, .045 + r() * .03)); continue; }
      if (a < quanti) { const s = (su > .4 ? 1.5 : .8) + r() * 1.9; o.position.set(x, y + s * .35, z); o.rotation.set(r(), r() * 6, r()); o.scale.setScalar(s); o.updateMatrix(); A.setMatrixAt(a, o.matrix); A.setColorAt(a++, c.setHSL(.2 + r() * .08, .36, .05 + r() * .06)); } }
    A.count = a; B.count = b; for (const m of [A, B]) { m.castShadow = m.receiveShadow = true; m.frustumCulled = false; this.g.add(m); }
  }
  torre(x, y, z, nome, conBandiera) {
    const G = new T.Group(); G.position.set(x, y, z); this.g.add(G); this.torri[nome] = G; const pezzi = [], luci = [], buio = [], tetti = [], S = nome === 'guaita' ? 1.12 : .82;
    const box = (l, a, p, X, Y, Z, ry = 0) => { const q = new T.BoxGeometry(l, a, p); q.rotateY(ry); q.translate(X, Y, Z); return q; };
    const cinta = (raggio, alto, sotto, lati, merli, rx = 1, sx = 0, sz = 0, gira = .2) => { for (let i = 0; i < lati; i++) { const a0 = i / lati * 6.2832 + gira, a1 = (i + 1) / lati * 6.2832 + gira, p0 = [Math.cos(a0) * raggio * rx + sx, Math.sin(a0) * raggio + sz], p1 = [Math.cos(a1) * raggio * rx + sx, Math.sin(a1) * raggio + sz], l = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]), an = -Math.atan2(p1[1] - p0[1], p1[0] - p0[0]), mx = (p0[0] + p1[0]) / 2, mz = (p0[1] + p1[1]) / 2; pezzi.push(box(l + 1, alto + sotto, 1.2, mx, (alto - sotto) / 2, mz, an)); pezzi.push(box(l + 1.6, .5, 1.7, mx, alto - .2, mz, an)); const n = Math.max(2, Math.round(l / 2.1)); if (merli) for (let k = 0; k < n; k++) { const t = (k + .5) / n; pezzi.push(box(1.15, 1.35, 1.05, mix(p0[0], p1[0], t), alto + .6, mix(p0[1], p1[1], t), an)); } for (let k = 0; k < Math.round(l / 4); k++) { const t = (k + .5) / Math.round(l / 4), nx = Math.sin(-an + Math.PI / 2) * 0, qx = mix(p0[0], p1[0], t), qz = mix(p0[1], p1[1], t), d = Math.hypot(qx - sx, qz - sz) || 1; luci.push(box(.55, 1.15, .3, qx + (qx - sx) / d * .6 + nx, alto * (.45 + .25 * ((k * 7) % 3 - 1)), qz + (qz - sz) / d * .6, an)); } } };
    cinta(13 * S, 6 * S, 16, 9, true, 1.25); cinta(8.4 * S, 11 * S, 8, 7, true, 1.15, -1, -1, .5); const lt = nome === 'guaita' ? 6 : 5, rt = 3.5 * S, ht = (nome === 'guaita' ? 24 : 20) * S; cinta(rt, ht, 10, lt, false, 1, 1.5, -1, .3); cinta(rt * 1.28, ht + 2.6, -(ht - .6), lt, true, 1, 1.5, -1, .3);
    if (nome !== 'montale') { const t = new T.ConeGeometry(rt * 1.02, 3.6 * S, lt); t.rotateY(.3); t.translate(1.5, ht + 4.6 * S, -1); tetti.push(t); } const casa = box(7 * S, 6 * S, 5.5 * S, -5.5 * S, 11 * S, 1); pezzi.push(casa); const te = new T.CylinderGeometry(.05, 4.4 * S, 2.6 * S, 4); te.rotateY(.785); te.scale(1.15, 1, .95); te.translate(-5.5 * S, 15.3 * S, 1); tetti.push(te); for (const [a, b] of [[-7.4, 11.5], [-3.6, 11.5], [-5.5, 13]]) luci.push(box(.9, 1.4, .3, a * S, b * S, 1 + 2.85 * S)); for (let k = 0; k < 5; k++) { const a = .3 + (k + .5) / lt * 6.2832; luci.push(box(.55, 1.5, .4, 1.5 + Math.cos(a) * rt * .93, ht * (.45 + .13 * k), -1 + Math.sin(a) * rt * .93, -a + 1.57)); } void buio;
    const M = (l) => mergeGeometries(l.map((q) => { const w = q.toNonIndexed(); w.deleteAttribute('uv'); return w; })); const muri = new T.Mesh(M(pezzi), pietra({ quale: 'conci', scala: 5.2, tinta: 0xffdcae, rilievo: 1 })), acc = new T.Mesh(M(luci), new T.MeshBasicMaterial({ color: new T.Color(0xffa648).multiplyScalar(2.6) })), tet = tetti.length && new T.Mesh(M(tetti), pietra({ quale: 'conci', scala: 2.4, tinta: 0x9a5238, rilievo: .8 })); for (const m of [muri, tet]) if (m) { m.castShadow = m.receiveShadow = true; G.add(m); } G.add(acc);
    // fari in basso che scaldano le mura, come di notte su quelle vere
    for (const [a, b, c] of [[-15, 1, 13], [15, 1, 13], [0, 13, 9]]) { const l = new T.PointLight(0xffa552, 420 * S, 46 * S, 1.6); l.position.set(a * S, b * S, c * S); G.add(l); } this.altaTorre = ht;
    if (conBandiera) { const f = bandiera(5.4, 3.4, 24), as = new T.Mesh(new T.CylinderGeometry(.11, .14, 9, 6), new T.MeshStandardMaterial({ color: 0x2a221c })); as.position.set(9.5 * S, 12 * S, 1.5); f.position.set(9.5 * S, 16.4 * S, 1.5); G.add(as, f); (this.bandiere ||= []).push(f); }
  }
  /** Le ombre del monte si calcolano solo dove si vedono. */
  ombre(si) { this.g.traverse((o) => { if (o.isMesh) o.castShadow = si && !o.material.isMeshBasicMaterial; }); }
  tempo(t) { for (const b of this.bandiere || []) b.userData.tempo(t); }
}
/** Colline lontane, una dietro l'altra, che si perdono nella foschia. */
export function colline(z, alto, colore, seme, largo = 6000, piede = alto * .5) {
  const s = new T.Shape(), n = 260; s.moveTo(-largo / 2, -900); for (let i = 0; i <= n; i++) { const x = (i / n - .5) * largo; s.lineTo(x, alto * (.45 + .55 * creste(x * .0016 + seme, seme, 0, 5)) * (1 - .3 * Math.abs(x / largo))); } s.lineTo(largo / 2, -900); const m = new T.Mesh(new T.ShapeGeometry(s), new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { c: { value: new T.Color(colore) }, piede: { value: piede } }, vertexShader: 'varying vec3 p; void main(){ p = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'varying vec3 p; uniform vec3 c; uniform float piede; void main(){ float y = p.y + 34. * sin(p.x * .0041 + p.y * .003) + 22. * sin(p.x * .0113 + 2.); float a = smoothstep(piede * .1, piede, y); gl_FragColor = vec4(c * (1.35 - .35 * a), a); }' })); m.renderOrder = -5; m.position.z = z; return m;
}
/** Uno sbuffo di nuvola: carte morbide sovrapposte, illuminate da un lato. */
export function sbuffi(lista, { luce = 0xffc79a, ombra = 0x8a5a68, tR, forza = 1 }) {
  const g = new T.PlaneGeometry(1, 1), n = lista.length, m = new T.InstancedBufferGeometry(); m.index = g.index; m.setAttribute('position', g.attributes.position); m.setAttribute('uv', g.attributes.uv); m.setAttribute('dove', new T.InstancedBufferAttribute(new Float32Array(lista.flatMap((l) => [l[0], l[1], l[2], l[3]])), 4)); m.setAttribute('caso', new T.InstancedBufferAttribute(new Float32Array(lista.flatMap((l, i) => [(i * .618) % 1, l[4] ?? .5, (i * .377) % 1])), 3)); m.instanceCount = n;
  const u = { tR: { value: tR }, t: { value: 0 }, luce: { value: new T.Color(luce) }, ombra: { value: new T.Color(ombra) }, verso: { value: new T.Vector2(.7, .5) }, forza: { value: forza }, vel: { value: new T.Vector2(1, 0) } };
  const q = new T.Mesh(m, new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: u, vertexShader: 'attribute vec4 dove; attribute vec3 caso; varying vec2 v; varying vec3 k; varying float dist; uniform float t; uniform vec2 vel; void main(){ v = uv; k = caso; vec4 p = modelViewMatrix * vec4(dove.xyz + vec3(vel.x, 0., vel.y) * t, 1.); dist = -p.z; p.xy += position.xy * dove.w * vec2(1.7, 1.); gl_Position = projectionMatrix * p; }',
    fragmentShader: 'varying vec2 v; varying vec3 k; varying float dist; uniform sampler2D tR; uniform float t, forza; uniform vec3 luce, ombra; uniform vec2 verso; float d(vec2 p){ vec2 q = p - .5; float r = 1. - length(q) * 2.; float n = texture2D(tR, p * .42 + k.xz + t * .006).r * .6 + texture2D(tR, p * 1.1 - k.zx + t * .01).g * .4; return smoothstep(.02, .75, r * 1.25 + (n - .55) * 1.5); } void main(){ float a = d(v), b = d(v + verso * .09); vec3 c = mix(ombra, luce, clamp(.55 + (a - b) * 1.9, 0., 1.)); gl_FragColor = vec4(c * forza, a * k.y * smoothstep(2., 14., dist)); }' }));
  q.frustumCulled = false; q.renderOrder = 3; q.userData.tempo = (t) => { u.t.value = t; }; q.userData.u = u; return q;
}

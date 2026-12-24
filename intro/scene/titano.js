/* Scena 3: il Monte Titano dall'alto al tramonto, con le nuvole ai fianchi; il pallone arriva alla torre più alta. */
import * as T from 'three';
import { CIELI, sole } from '../cose/cielo.js';
import { colline, sbuffi } from '../cose/titano.js';
import { creaPallone } from '../cose/pallone.js';
import { materie } from '../cose/materia.js';
import { caso, mix } from '../numeri.js';
import { camera, gira, palco, monte, rgb } from './comune.js';

export async function crea(regia) {
  const { scena, C, L } = palco(regia, { ...CIELI.fuoco, verso: [-.90, .155, -.18], gradi: [.20, .10, .5], copre: .50 }, { ambiente: .85, mare: true }), cam = camera(1, 20000); C.u.tettoMare.value = -24;
  const M = monte(regia), casa = new T.Group(); scena.add(casa); const luce = sole([-.74, .36, .60], 0xffd4aa, 7.4, { centro: [10, 60, 0], raggio: 330, mappa: 4096, lontano: 1200 }); luce.userData.luce.shadow.bias = -.0006; luce.userData.luce.shadow.normalBias = .9; scena.add(luce); const contro = new T.DirectionalLight(0x6f86d8, .7); contro.position.set(.8, .4, .5); scena.add(contro);
  for (const [z, h, c, s] of [[-5200, 520, 0x5a5478, 2], [-4000, 380, 0x4b4a6c, 5], [-3000, 240, 0x3d4263, 9]]) { const q = colline(z, h, c, s, 14000); q.position.y = -90; scena.add(q); }
  const r = caso(12), nubi = []; for (const [x, y, z, n, l] of [[-150, 98, 66, 22, 60], [96, 88, 62, 26, 58], [205, 60, 40, 24, 70], [-250, 60, 80, 20, 80], [40, 30, 110, 24, 80]]) for (let i = 0; i < n; i++) nubi.push([x + (r() - .5) * l * 2, y + (r() - .5) * l * .26, z + (r() - .5) * 26, l * (.35 + r() * .45),   .07 + r() * .13]);
  const N = sbuffi(nubi, { tR: materie().rumore, luce: 0xffb98c, ombra: 0x7d5a72, forza: .82 }); N.userData.u.verso.value.set(-.8, .5); N.userData.u.vel.value.set(4.5, 0); scena.add(N);
  // uno stormo lontano
  const ug = new T.BufferGeometry(); ug.setAttribute('position', new T.Float32BufferAttribute([0, 0, .5, -2, .5, -.2, 0, 0, -.5, 0, 0, .5, 0, 0, -.5, 2, .5, -.2], 3)); const ucc = Array.from({ length: 13 }, (_, i) => { const m = new T.Mesh(ug, new T.MeshBasicMaterial({ color: 0x1a1622, side: T.DoubleSide })); m.userData = { a: r() * 6.3, d: 26 + r() * 30, h: 214 + r() * 26, v: .25 + r() * .12, i }; scena.add(m); return m; });
  const palla = creaPallone(1.15); scena.add(palla); Object.assign(L, { nebbia: rgb(0xb0686c, .62), nebbiaSole: rgb(0xff9c5c, 1.0), densita: .00042, calo: .006, base: 0, sole: C.sole, esposto: 1.02, alone: .11, soglia: 1.2, raggi: .22, ombra: [.004, .004, .022], luce: [.02, .008, -.012], satura: .98, contrasto: 1.08, ombre: .7, raggioOmbre: 6, vigna: .3 });
  const posa = (f) => {
    const t = f / 24; if (M.g.parent !== casa) casa.add(M.g); M.ombre(true); M.tempo(t); C.tempo(t); N.userData.tempo(t); C.u.corsa.value.set(t * 9, t * 3);
    for (const m of ucc) { const d = m.userData, a = d.a + t * d.v; m.position.set(16 + Math.cos(a) * d.d, d.h + Math.sin(a * 2) * 3, -10 + Math.sin(a) * d.d); m.rotation.y = -a; m.scale.set(.9, .9 + 1.7 * Math.sin(t * 13 + d.i * 2), .9); }
    // il pallone sale dal basso e scende sulla torre: arriva alla fine della scena
    const u = f / 93; palla.position.set(mix(-190, -2, u), mix(96, 217, u) + 4 * 92 * u * (1 - u) * .62, mix(190, 6, u)); palla.scale.setScalar(mix(2.6, 1.7, u)); palla.rotation.set(t * 5, 0, -t * 7);
    gira(cam, [[0, [-92, 176, 432, 26, 118, 0, 34]], [93, [10, 206, 352, 22, 146, 0, 33]]], f, .0025, 5); L.apre = 0;
    return { scena, cam, L, ombreFerme: true };
  };
  return { scena, posa };
}

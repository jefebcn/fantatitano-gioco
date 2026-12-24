/* Scena 4: sulla cima della torre, in controluce: petto, coscia, collo del piede e poi la rovesciata verso il sole. */
import * as T from 'three';
import { CIELI, sole } from '../cose/cielo.js';
import { Mucchio, PIETRE, pulviscolo } from '../cose/castello.js';
import { bandiera, pietra } from '../cose/materia.js';
import { colline } from '../cose/titano.js';
import { Attore, DIVISE } from '../cose/attori.js';
import { creaPallone, volo } from '../cose/pallone.js';
import { posaFra, rovesciata } from '../cose/pose.js';
import { caso, chiavi, liscio, mix } from '../numeri.js';
import { camera, gira, palco, rgb } from './comune.js';

// i fotogrammi dei tocchi
const PETTO = 15, COSCIA = 32, COLLO = 48, COLLO2 = 66, ROV = 94;
export async function crea(regia) {
  const { scena, C, L } = palco(regia, { ...CIELI.viola, basso: 0xff9a58, verso: [.34, .10, -.93], gradi: [.34, .22, .8], copre: .49 }, { ambiente: .42 }), cam = camera(), r = caso(8);
  const g = new Mucchio(PIETRE.lastra(), 4, 4, .02, .006); for (let z = 6; z > -5; z -= 1.1) { let x = -8 - r(); while (x < 8) { const l = 1 + r() * 1.2; g.metti(x + l / 2, -.1, z, l * .985, .2, 1.08, 0, .004); x += l; } } scena.add(g.fine());
  const m = new Mucchio(PIETRE.muro(), 5, 6, .05, .02); for (const [x, z, a, l] of [[-7.6, -4.3, 0, 15.2], [-7.4, 6, Math.PI / 2, 10.3], [7.4, 6, Math.PI / 2, 10.3]]) { m.muro(x, 0, z, a, l, .62, .72, { fila: .31, pezzo: .85, sporge: .03 }); const c = Math.cos(a), s = Math.sin(a); m.pieno(x + c * l / 2, .3, z - s * l / 2, l, .62, .6, a); for (let q = .8; q < l; q += 1.95) { const X = x + c * q, Z = z - s * q; for (const d of [-.38, .38]) { m.muro(X + c * (d - .27), .62, Z - s * (d - .27), a, .54, 1.0, .62, { fila: .34, pezzo: .5, sporge: .02 }); m.pieno(X + c * d, 1.12, Z - s * d, .46, .98, .5, a); } m.metti(X, .62 + .13, Z, .36, .26, .6, a); m.metti(X, .62 + .9, Z, .36, .26, .6, a); m.metti(X, .62 + 1.07, Z, 1.42, .15, .8, a); } } scena.add(m.fine());
  const palo = new T.Mesh(new T.CylinderGeometry(.05, .065, 8, 12), new T.MeshStandardMaterial({ color: 0x2a2320, roughness: .5, metalness: .5 })); palo.position.set(2.05, 4, -2.9); palo.castShadow = true; const b = bandiera(2.7, 1.75); b.position.set(2.1, 4.35, -2.9); b.rotation.y = -.35; scena.add(palo, b); const base = new T.Mesh(new T.CylinderGeometry(.26, .32, .5, 12), pietra({ tinta: 0xbfa385 })); base.position.set(2.05, .25, -2.9); scena.add(base);
  for (const [z, h, c, s] of [[-3200, 300, 0x6a4a6e, 3], [-2400, 190, 0x553c60, 7]]) { const q = colline(z, h, c, s, 9000); q.position.y = -120; scena.add(q); }
  scena.add(sole([.40, .22, -.88], 0xffa868, 6.2, { centro: [0, 1.4, 0], raggio: 7.5, lontano: 50 })); const vivo = new T.DirectionalLight(0x9a7cd0, .75); vivo.position.set(-3, 2.5, 5); scena.add(vivo);
  const a = new Attore(DIVISE.ragazzo), palla = creaPallone(.115); scena.add(a.g, palla); const polvere = pulviscolo(150, { box: [-6, 0, -4, 12, 5, 8], colore: 0xffb070, misura: .011, sale: .25, vento: [.5, .1], forza: 2.2 }); scena.add(polvere);
  Object.assign(L, { nebbia: rgb(0xb06a62, .8), nebbiaSole: rgb(0xffa868, 1.35), densita: .0009, calo: .004, base: -20, sole: C.sole, esposto: 1.08, alone: .11, soglia: 1.0, raggi: .36, ombra: [.012, .0, .02], luce: [.02, .008, -.01], satura: 1.08, contrasto: 1.06, apre: 7, sfocaMax: 8, vigna: .34, ombre: .95 });
  const NERO = [[0, 'attesa'], [6, 'attesa'], [PETTO - 1, 'petto'], [PETTO + 4, 'petto'], [COSCIA - 1, 'coscia'], [COSCIA + 2, 'coscia'], [COSCIA + 9, 'attesa'], [COLLO, 'collo'], [COLLO + 2, 'collo'], [COLLO + 9, 'attesa'], [COLLO2, 'collo'], [COLLO2 + 3, 'collo'], [76, 'attesa']];
  const S = new T.Vector3();
  const corpo = (f) => {
    a.g.rotation.y = mix(.62, 1.18, liscio(68, 84, f));
    if (f >= 76) { const u = (f - ROV) / 24; rovesciata(a, u); return; }
    a.dirigi(posaFra(NERO, f)); a.perno.rotation.set(chiavi([[6, 0], [PETTO, -.16], [PETTO + 5, -.12], [COSCIA, .02]], f), .05 * Math.sin(f * .1), .02 * Math.sin(f * .17)); a.perno.position.set(0, .92, 0); a.aggiorna(); const basso = Math.min(a.dove('ball_l', S).y - .02, a.dove('foot_l').y - .085); a.perno.position.y -= basso; a.aggiorna();
  };
  // dove tocca il pallone: si misura sul corpo in posa a quel fotogramma
  const tocca = (f, osso, d) => { corpo(f); return a.dove(osso).add(new T.Vector3(...d).applyQuaternion(a.g.quaternion)); };
  const T1 = [[-9, new T.Vector3(1.7, 7.2, 3.0)], [PETTO, tocca(PETTO, 'spine_03', [0, .10, .30])], [COSCIA, tocca(COSCIA, 'calf_r', [.02, .20, -.06])], [COLLO, tocca(COLLO, 'ball_r', [0, .15, .02])], [COLLO2, tocca(COLLO2, 'ball_r', [0, .15, .02])], [ROV, tocca(ROV, 'foot_r', [0, .10, .16])]];
  const verso = new T.Vector3(-15, 7.5, -24);
  const posa = (f) => {
    const t = f / 24; C.tempo(t + 20); polvere.userData.tempo(t); b.userData.tempo(t); corpo(f);
    if (f >= ROV) volo(T1[5][1], verso, ROV / 24, (ROV + 34) / 24, t, palla.position); else { let i = 0; while (f > T1[i + 1][0]) i++; volo(T1[i][1], T1[i + 1][1], T1[i][0] / 24, T1[i + 1][0] / 24, t, palla.position); } palla.rotation.set(t * 5.2, .4, t * 2.1);
    gira(cam, [[0, [-1.0, .62, 3.0, .10, 1.78, 0, 36]], [24, [-.75, .56, 3.2, .06, 1.50, 0, 36]], [50, [-.2, .48, 3.7, .05, 1.25, 0, 38]], [78, [.35, .46, 4.3, .02, 1.60, 0, 39]], [ROV, [.55, .48, 4.5, -.15, 1.78, 0, 40]], [108, [.6, .5, 4.6, -.75, 2.0, -1, 40]]], f, .010, 7); L.fuoco = 4.6; void liscio;
    return { scena, cam, L };
  };
  return { scena, posa };
}

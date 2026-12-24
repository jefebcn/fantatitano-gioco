/* Scena 5: il pallone vola sopra il mare di nuvole, verso il sole, e si tuffa dentro. */
import * as T from 'three';
import { CIELI, sole } from '../cose/cielo.js';
import { colline } from '../cose/titano.js';
import { creaPallone } from '../cose/pallone.js';
import { chiavi, liscio, mix } from '../numeri.js';
import { camera, gira, palco, rgb } from './comune.js';
export async function crea(regia) {
  const { scena, C, L } = palco(regia, { ...CIELI.fuoco, verso: [.16, .085, -.98], gradi: [.20, .10, .5], copre: .47, medio: 0x5a4678 }, { ambiente: 1.0, mare: true }), cam = camera(.1, 20000); C.u.tettoMare.value = 0;
  for (const [z, h, c, s] of [[-7600, 620, 0x66507e, 2], [-6000, 430, 0x4e4674, 5], [-4700, 250, 0x3c3e68, 11]]) { const q = colline(z, h, c, s, 17000); q.position.y = -40; scena.add(q); }
  scena.add(sole([.3, .30, -.9], 0xffa860, 5)); const d = new T.DirectionalLight(0xffb894, 1.3); d.position.set(-.5, .3, 1); scena.add(d); const palla = creaPallone(.5); scena.add(palla);
  Object.assign(L, { nebbia: rgb(0xb87068, .8), nebbiaSole: rgb(0xffa464, .9), densita: .00007, calo: .001, base: 0, sole: C.sole, esposto: .98, alone: .10, soglia: 1.2, raggi: .3, ombra: [.004, .0, .022], luce: [.02, .008, -.01], satura: 1.12, contrasto: 1.08, ombre: .4, vigna: .32 });
  const posa = (f) => {
    const t = f / 24, h = chiavi([[0, 66], [16, 58], [30, 26], [40, -16]], f), z = -f * 5.2; C.tempo(t); C.u.corsa.value.set(400, 900); palla.position.set(mix(-1.1, .5, liscio(0, 30, f)), h, z); palla.rotation.set(-t * 9, .3, t * 3);
    const g = chiavi([[0, 67.6], [16, 60.2], [30, 29], [40, -12]], f); gira(cam, [[0, [0, g, z + 8.4, .3, g - .1, z - 10, 38]], [40, [0, g, z + 7.2, .2, g - 3.2, z - 10, 40]]].map(([k, v]) => [k, v]), f, .008, 9); cam.position.set(.2, g, z + mix(8.6, 7.0, f / 40)); cam.lookAt(.35, g + mix(-.9, -3.4, liscio(8, 36, f)), z - 10); cam.updateMatrixWorld(true);
    // dentro la nuvola: tutto diventa chiaro e poi bianco, e di là c'è lo stadio
    L.tettoAria = 1; L.densita = mix(.00007, .16, Math.pow(liscio(24, 39, f), 3)); L.calo = mix(.001, .0, liscio(24, 30, f)); L.lampo = Math.pow(liscio(34, 40, f), 2) * .92; L.apre = 0;
    return { scena, cam, L };
  };
  return { scena, posa };
}

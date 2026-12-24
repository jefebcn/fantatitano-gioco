/* Aiuti per montare una scena: telecamera a punti chiave, cielo con la sua luce, il monte in comune fra più scene. */
import * as T from 'three';
import { chiavi, nube } from '../numeri.js';
import { Cielo } from '../cose/cielo.js';
import { Titano } from '../cose/titano.js';
import { LOOK } from '../motore.js';

export const camera = (vicino = .1, lontano = 9000) => new T.PerspectiveCamera(35, 1920 / 888, vicino, lontano);
/** punti: [[fotogramma, [px, py, pz, mx, my, mz, campo, (rollio)]], ...]; tremito: mano dell'operatore. */
export function gira(cam, punti, f, tremito = 0, seme = 1) {
  const p = chiavi(punti, f), t = f / 24; cam.position.set(p[0], p[1], p[2]); cam.up.set(0, 1, 0); cam.lookAt(p[3], p[4], p[5]); cam.fov = p[6];
  if (tremito) { cam.rotateX(tremito * nube(t * .9, seme, 0, 3)); cam.rotateY(tremito * nube(t * .8, seme, 9, 3)); cam.rotateZ(tremito * .6 * nube(t * .7, seme, 19, 2)); } if (p[7]) cam.rotateZ(p[7]);
  cam.updateMatrixWorld(true); return cam;
}
export function palco(regia, cielo, { luce = 1, ambiente = 1, mare = false } = {}) {
  const scena = new T.Scene(), C = new Cielo(cielo, { mare }); scena.add(C.cupola); if (mare) C.u.tettoMare.value = -9999; scena.environment = C.ambiente(regia.motore.r, luce); scena.environmentIntensity = ambiente; return { scena, C, L: LOOK() };
}
export const monte = (regia) => (regia.comune.monte ||= new Titano());
export const rgb = (h, k = 1) => new T.Color(h).multiplyScalar(k);

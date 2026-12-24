/* Scena 2: dalla terrazza fra i bracieri il ragazzo calcia il pallone verso il Monte Titano. */
import * as T from 'three';
import { CIELI, sole } from '../cose/cielo.js';
import { Mucchio, PIETRE, fuoco, pulviscolo, foglie } from '../cose/castello.js';
import { Attore, DIVISE } from '../cose/attori.js';
import { creaPallone, volo } from '../cose/pallone.js';
import { caso, liscio, nube } from '../numeri.js';
import { camera, gira, palco, monte, rgb } from './comune.js';

const CALCIO = 25;
export async function crea(regia) {
  const { scena, C, L } = palco(regia, { ...CIELI.viola, verso: [-.86, .20, .42], gradi: [.30, .18, .7], disco: 0 }, { ambiente: .5 }), cam = camera(), r = caso(44);
  const g = new Mucchio(PIETRE.lastra(), 4, 4, .02, .006); for (let z = 5; z > -7; z -= 1.25) { let x = -13 - r(); while (x < 13) { const l = 1.1 + r() * 1.5; g.metti(x + l / 2, -.1 + (r() - .5) * .012, z, l * .985, .2, 1.23, 0, .004); x += l; } } scena.add(g.fine());
  const m = new Mucchio(PIETRE.muro(), 5, 5, .05, .02); m.muro(-14, 0, -6.6, 0, 28, .55, .7, { fila: .28, pezzo: .9, sporge: .02 }); for (let x = -13; x < 14; x += 1.75) m.merlo(x, .55, -6.6, 0, 1.05, .62, .62);
  for (const x of [-3.5, 4.6]) { m.muro(x - .5, 0, -5.4, 0, 1, 1.15, 1.0, { fila: .38, pezzo: .5, sporge: .015 }); m.metti(x, 1.2, -5.4, 1.2, .14, 1.2); } scena.add(m.fine());
  const fuochi = [-3.5, 4.6].map((x, i) => fuoco(x, 1.36, -5.4, { alta: 1.15, larga: 1.0, forza: 46, raggio: 13, seme: 2 + i * 3, manico: false, ombre: false })); fuochi.forEach((q) => scena.add(q)); const ferro = new T.MeshStandardMaterial({ color: 0x17120f, roughness: .6, metalness: .7 }); for (const x of [-3.5, 4.6]) { const b = new T.Mesh(new T.CylinderGeometry(.42, .3, .2, 14, 1, true), ferro); b.material.side = T.DoubleSide; b.position.set(x, 1.36, -5.4); b.castShadow = true; scena.add(b); }
  // la fioriera in primo piano a destra, fuori fuoco
  const f = new Mucchio(PIETRE.muro(), 3, 4, .04, .02); f.muro(2.75, 0, 2.55, 0, 2.2, .8, .9, { fila: .4, pezzo: .8, sporge: .02 }); f.metti(3.8, .87, 2.55, 2.5, .13, 1.1); scena.add(f.fine());
  const siepe = foglie(1500, (q) => { const a = q() * 6.3, h = q(), w = Math.sqrt(q()); return [3.7 + Math.cos(a) * w * .95, .92 + h * .55 + nube(a, h * 3, 0, 2) * .1, 2.55 + Math.sin(a) * w * .42]; }, 9); siepe.instanceColor.array.forEach((_, i, a) => { a[i] = [.02, .05, .014][i % 3] * (.5 + (i * .37 % 1)); }); siepe.scale.setScalar(1); scena.add(siepe);
  scena.add(foglie(130, (q) => [(q() - .5) * 20, .005, -6 + q() * 9]));
  const luce = sole([-.80, .40, .42], 0xffae7c, 3.0, { centro: [0, 1, -2], raggio: 9.5, lontano: 60 }); scena.add(luce);
  const vivo = new T.DirectionalLight(0xa88ad8, 1.0); vivo.position.set(2, 3, 6); scena.add(vivo);
  const M = monte(regia), casa = new T.Group(); casa.position.set(34, -104, -455); casa.rotation.y = .04; scena.add(casa);
  const a = new Attore(DIVISE.ragazzo), palla = creaPallone(.115); scena.add(a.g, palla); const polvere = pulviscolo(120, { box: [-7, 0, -6, 14, 5, 9], colore: 0xff9a50, misura: .012, sale: .6, vento: [.35, 0], forza: 2.4 }); scena.add(polvere);
  Object.assign(L, { nebbia: rgb(0x9a5a72, .62), nebbiaSole: rgb(0xff9a60, .9), densita: .0006, calo: .003, base: -40, sole: C.sole, esposto: 1.12, alone: .13, soglia: 1.0, ombra: [.014, .0, .022], luce: [.02, .008, -.01], satura: 1.1, contrasto: 1.06, apre: 8, fuoco: 7, sfocaMax: 8, ombre: .95, vigna: .36 });
  const p = new T.Vector3(), q = new T.Vector3(), via = new T.Vector3(), TC = .43;
  const posa = (f) => {
    const t = f / 24; [C, ...fuochi, polvere].forEach((x) => (x.tempo || x.userData.tempo).call(x, t)); if (M.g.parent !== casa) { casa.add(M.g); M.ombre(false); } M.tempo(t);
    // tre passi di rincorsa e poi il calcio, tutto alla velocità vera
    const u = (f - CALCIO) / 24, corsa = u + TC, k = liscio(-.50, -.30, u), v = 3.6; a.g.rotation.y = Math.PI / 2 - .12; const avanti = corsa < 0 ? v * corsa : corsa < .9 ? v * (corsa - corsa * corsa / 1.8) : v * .45; a.g.position.set(-2.55 + v * TC * .76 + avanti - v * TC * .76, 0, -1.1);
    a.perno.position.y = .94; a.clip('run', .18 + u + 2, { ciclo: true }); if (k > 0) a.clip('lancia', corsa < .56 ? Math.max(0, corsa) : .56 + (corsa - .56) * .3, { peso: k }); a.aggiorna();
    p.set(-1.02, .115, -1.28); via.set(-1.02 + 34, 15, -1.28 - 40); if (u < 0) { const s = Math.max(0, -u); palla.position.copy(p); palla.position.x -= .55 * s; palla.rotation.set(0, 0, 5 * s); } else { volo(p, via, 0, 1.9, u, palla.position, 9.8); palla.rotation.set(0, 0, 9 * u); }
    gira(cam, [[0, [-.75, 1.12, 5.6, -.35, 1.62, -6, 33]], [CALCIO, [-.35, 1.12, 5.35, .1, 1.72, -6, 33]], [36, [-.2, 1.14, 5.3, .7, 2.1, -6, 33]]], f, .007, 3); L.fuoco = 6.5; void q;
    return { scena, cam, L };
  };
  return { scena, posa };
}

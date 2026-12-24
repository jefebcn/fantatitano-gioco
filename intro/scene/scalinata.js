/* Scena 1: il ragazzo col cappuccio sale la scalinata al tramonto, verso l'arco e il monte. */
import * as T from 'three';
import { CIELI, sole } from '../cose/cielo.js';
import { Mucchio, PIETRE, fuoco, pulviscolo, foglie, erba } from '../cose/castello.js';
import { Attore, DIVISE } from '../cose/attori.js';
import { creaPallone } from '../cose/pallone.js';
import { caso, liscio, mix, nube } from '../numeri.js';
import { camera, gira, palco, monte, rgb } from './comune.js';

const ALZATA = .135, PEDATA = .43, FONDO = -23, ARCO = -9, SPESSO = 2.6, LUCE = 2.75;
const suolo = (z) => (z < FONDO ? 0 : 0) + Math.floor(-Math.max(z, FONDO) / PEDATA) * ALZATA;
const piano = (z) => -Math.max(z, FONDO) / PEDATA * ALZATA;

export async function crea(regia) {
  const k = { ...CIELI.viola, verso: [-.80, .16, -.62], gradi: [.52, .34, .95] }, { scena, C, L } = palco(regia, k, { ambiente: .8 }), cam = camera(), r = caso(21);
  // gradini: lastre una accanto all'altra, più larghe davanti all'arco
  const g = new Mucchio(PIETRE.gradino(), 4, 4, .05, .012);
  for (let i = -30; i * PEDATA < -FONDO; i++) { const z = -i * PEDATA - PEDATA / 2, w = z > ARCO + .2 ? 5.4 : z > ARCO - SPESSO ? LUCE : 3.6; let x = -w - r() * .5; while (x < w) { const l = .9 + r() * 1.2; g.metti(x + l / 2, i * ALZATA - .13 + (r() - .5) * .012, z + .03, l * .992, .27, PEDATA + .1, 0, .006); x += l; } }
  for (let x = -8; x < 8; x += 1.4) for (let z = 0; z < 6; z++) g.metti(x, suolo(FONDO) - .12, FONDO - .7 - z * 1.3, 1.38, .27, 1.28);
  scena.add(g.fine());
  const m = new Mucchio(PIETRE.muro(), 5, 5, .06, .024), y0 = piano(ARCO) - 1.2;
  // il muro dell'arco: due spalle, l'arco di cunei, il muro sopra
  const imposta = piano(ARCO) + 3.0, dentro = (s, y, l) => { const x = Math.max(0, Math.abs(s - 13) - l * .32); return Math.hypot(x, y) < LUCE + .6; };
  for (const z of [ARCO - .45, ARCO - SPESSO + .45]) { const b = imposta - y0, w = 13 - LUCE - .72; for (const s of [-13, LUCE + .72]) m.muro(s, y0, z, 0, w, b, .9, { fila: .46, pezzo: 1.05, sporge: .09 }); m.muro(-13, imposta, z, 0, 26, 9.6 - b, .9, { fila: .46, pezzo: 1.0, buco: dentro, sporge: .09 }); }
  // il cuore del muro, dietro le pietre: chiude ogni fessura
  const cuore = new T.Shape(); cuore.moveTo(-13, y0); cuore.lineTo(-LUCE - .1, y0); cuore.lineTo(-LUCE - .1, imposta); cuore.absarc(0, imposta, LUCE + .1, Math.PI, 0, true); cuore.lineTo(LUCE + .1, y0); cuore.lineTo(13, y0); cuore.lineTo(13, y0 + 9.4); cuore.lineTo(-13, y0 + 9.4); const cg = new T.Mesh(new T.ExtrudeGeometry(cuore, { depth: SPESSO - .6, bevelEnabled: false, curveSegments: 24 }), PIETRE.muro()); cg.position.z = ARCO - SPESSO + .3; cg.castShadow = cg.receiveShadow = true; scena.add(cg);
  for (const s of [-1, 1]) for (let q = 0; q < 10; q++) { const y = y0 + .25 + q * .46; if (y > imposta) break; m.metti(s * (LUCE + .34 + (q & 1) * .04), y, ARCO - SPESSO / 2, .72 + (q & 1) * .16, .45, SPESSO + .22); }
  for (let q = 0; q < 17; q++) { const a = (q + .5) / 17 * Math.PI, o = m.o; o.position.set(Math.cos(a) * (LUCE + .34), imposta + Math.sin(a) * (LUCE + .34), ARCO - SPESSO / 2); o.rotation.set(0, 0, a); o.scale.set(.78 + (q === 8 ? .22 : (q & 1) * .1), .60, SPESSO + .3 + (q & 1) * .08); o.updateMatrix(); m.liste[q % 5].push(o.matrix.clone()); }
  // parapetti a scalare con la lastra sopra, ai lati della salita e oltre l'arco
  for (const s of [-1, 1]) {
    for (let q = 0; q < 9; q++) { const z = 9 - q * 2, h = piano(z - 1) + 1.15; m.muro(s * 5.85, h - 2.6, z, Math.PI / 2, 2, 2.6, .55, { fila: .42, pezzo: .8 }); m.metti(s * 5.85, h + .07, z - 1, .82, .15, 2.06); if (q % 2 === 0) { m.muro(s * 5.85 - .42, h - 2.6, z, 0, .84, 3.15, .84, { fila: .42, pezzo: .84, sporge: .02 }); m.metti(s * 5.85, h + .63, z, 1.06, .16, 1.06); } }
    for (let q = 0; q < 9; q++) { const z = ARCO - SPESSO - .3 - q * 1.55; m.muro(s * 3.9, piano(z) - .6, z, Math.PI / 2, 1.5, 1.35, .5, { fila: .4, pezzo: .75 }); if (q & 1) m.merlo(s * 3.9, piano(z) + .7, z - .75, Math.PI / 2, 1.0, .72, .5); }
    m.muro(s * 13 - 1.5, y0 + 9, ARCO - .45, 0, 3, 1.2, .8); }
  for (let q = -6; q <= 6; q++) m.merlo(q * 2.05, y0 + 9.6, ARCO - .5, 0, 1.15, 1.0, .6);
  scena.add(m.fine());
  // la grata alzata nell'arco e due gonfaloni scuri
  const ferro = new T.MeshStandardMaterial({ color: 0x17120f, roughness: .6, metalness: .7 }), punte = new T.InstancedMesh(new T.CylinderGeometry(.035, .012, 1.1, 6), ferro, 11), o = new T.Object3D(); for (let q = 0; q < 11; q++) { const x = (q - 5) * .46; o.position.set(x, imposta + Math.sqrt(LUCE * LUCE - x * x) - .15, ARCO - SPESSO / 2); o.updateMatrix(); punte.setMatrixAt(q, o.matrix); } scena.add(punte);
  const erbe = erba(5200, (q) => { const s = q() < .5 ? -1 : 1, z = 9 - q() * 17, d = Math.pow(q(), 2.2); return [s * (5.5 - d * .8), suolo(z) - .02, z]; }, { alta: .3, colore: 0x31401a }); scena.add(erbe);
  scena.add(foglie(217, (q) => { const z = 6 - q() * 28, w = z > ARCO ? 5.3 : z > ARCO - SPESSO ? 2.5 : 3.4, x = (q() * 2 - 1); return [Math.sign(x) * Math.pow(Math.abs(x), .6) * w, suolo(z - .05) + .008, z]; }));
  // edera sulla spalla destra
  const ed = foglie(909, (q) => { const x = 7.2 + q() * 4.6, y = piano(ARCO) + 1.2 + q() * 6.2; return [x + nube(y, x, 0, 2) * .4, y, ARCO + .04 + q() * .28]; }, 14); ed.instanceColor.array.forEach((_, i, a) => { a[i] = [.018, .045, .012][i % 3] * (.6 + (i * .37 % 1)); }); scena.add(ed);
  const fuochi = [-1, 1].flatMap((s) => [fuoco(s * (LUCE + 1.12), imposta + .1, ARCO + .42, { alta: 1.05, larga: .7, forza: 38, raggio: 15, seme: s + 3, ombre: true }), fuoco(s * 5.85, piano(4) + 2.0, 5, { alta: .95, larga: .65, forza: 42, raggio: 13, seme: s + 7 })]); fuochi.forEach((q) => scena.add(q));
  const luce = sole(C.sole, 0xff9c62, 2.1, { centro: [0, piano(-13), -13], raggio: 15, lontano: 70, mappa: 2048 }); scena.add(luce);
  const M = monte(regia), casa = new T.Group(); casa.position.set(-88, 38, -700); casa.rotation.y = -.12; casa.scale.setScalar(1.25);
  const solM = new T.DirectionalLight(0xff9a66, 1.0); solM.position.set(-.5, .35, .75); solM.layers.set(0); scena.add(casa);
  // un riflesso freddo del cielo alle spalle, per leggere le pieghe del ragazzo
  const cielo = new T.DirectionalLight(0xe2c4dc, 3.0); cielo.position.set(1, 12, -5); cielo.target.position.set(0, 0, 0); scena.add(cielo, cielo.target);
  const a = new Attore(DIVISE.ragazzo), palla = creaPallone(.118); scena.add(a.g, palla);
  const polvere = pulviscolo(130, { box: [-5, -1, -12, 10, 7, 20], colore: 0xff9a50, misura: .009, sale: .35, vento: [.25, -.1], forza: 2.6 }); scena.add(polvere);
  Object.assign(L, { nebbia: rgb(0x7a4a6a, .55), nebbiaSole: rgb(0xff9a60, .9), densita: .0011, calo: .004, base: 0, sole: C.sole, esposto: 1.18, alone: .13, soglia: 1.0, raggi: .25, ombra: [.012, .0, .022], luce: [.02, .008, -.01], satura: 1.1, contrasto: 1.05, apre: 9, sfocaMax: 7, raggioOmbre: .5, ombre: .95, vigna: .38 });

  // il passo: due gradini per volta, un appoggio ogni 9 fotogrammi
  const PASSO = 9, CORSA = PEDATA * 2, Z0 = 1.6; const p = new T.Vector3(), q = new T.Vector3();
  const piede = (f, s) => { const u = f / (PASSO * 2) + s * .5 + 1, n = Math.floor(u), t = u - n, c = (k) => { const i = 2 * (2 * k + (s ? -1 : 0)) - 4 + 1; return [Z0 - (i + .5) * PEDATA + .04, 0]; }, a0 = c(n)[0], a1 = c(n + 1)[0]; if (t < .52) return [a0, suolo(a0), 0, 0]; const v = (t - .52) / .48, e = v * v * (3 - 2 * v), y = mix(suolo(a0), suolo(a1), liscio(0, .7, v)) + Math.sin(v * Math.PI) * .20; return [mix(a0, a1, e), y, Math.sin(v * Math.PI), v]; };
  const posa = (f) => {
    const t = f / 24; [C, ...fuochi, polvere].forEach((x) => (x.tempo || x.userData.tempo).call(x, t)); if (M.g.parent !== casa) { casa.add(M.g); casa.add(solM, solM.target); M.ombre(false); } M.tempo(t);
    const z = Z0 - f / PASSO * CORSA - .12, fase = f / PASSO * Math.PI, x = .55 + .10 * Math.sin(f * .02); a.g.position.set(x, 0, z); a.g.rotation.y = Math.PI + .03 * Math.sin(fase * .5); a.perno.position.y = piano(z) + .80 + .035 * Math.cos(fase * 2 + .9); a.perno.rotation.set(.20, .10 * Math.sin(fase), .045 * Math.sin(fase));
    a.dirigi({ schiena: [.14, -.22 * Math.sin(fase), 0], testa: [-.26, .05 * Math.sin(t * 1.3), 0], braccio_l: [.42, -.9, .1 + .62 * Math.sin(fase)], avambraccio_l: [.12, -.55 + .3 * Math.max(0, Math.sin(fase)), .75 + .3 * Math.sin(fase)], braccio_r: [-.5, -.85, -.15], avambraccio_r: [-.1, -.45, .7] }); a.aggiorna();
    for (const [s, l] of [[0, '_l'], [1, '_r']]) { const [fz, fy, su, v] = piede(f, s); p.set(x + (s ? .115 : -.115), fy + .085 + su * .015, fz + .1); a.arriva('piede' + l, p, [s ? -.12 : .12, .1, 1]); const punta = su ? mix(-1.1, .1, liscio(.1, .85, v)) * liscio(0, .12, v) : 0; a.punta('foot' + l, 'ball' + l, q.set(s ? .1 : -.1, -.33 + punta * .8, -1)); }
    // il pallone sotto il braccio destro
    a.aggiorna(); palla.position.set(-.285, 1.02, .02).sub(p.set(0, .94, 0)).applyMatrix4(a.perno.matrixWorld); p.set(-.33, 1.02 - .94 - .03, .19).applyMatrix4(a.perno.matrixWorld); a.arriva('mano_r', p, [-.8, -.1, -.6]); a.punta('hand_r', 'middle_01_r', a.verso([.35, -.35, .8], q)); palla.quaternion.setFromEuler(new T.Euler(.4, 1.1, .3)).premultiply(a.perno.getWorldQuaternion(new T.Quaternion()));
    gira(cam, [[0, [-1.1, piano(6.6) + 1.65, 6.2, -.3, piano(-4) + 2.5, -6, 35]], [60, [-.8, piano(1.9) + 1.75, 1.7, -.1, piano(-7) + 2.35, -9, 34]], [136, [-.35, piano(-7.3) + 1.65, -7.1, .05, piano(-15) + 2.1, -17, 34]]], f, .006); L.fuoco = cam.position.distanceTo(a.g.position.clone().setY(cam.position.y));
    return { scena, cam, L };
  };
  return { scena, posa };
}

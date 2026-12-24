/* Scene 6, 7 e 8: il pallone entra nello stadio, il cross del 7, la rovesciata del 9, il gol e la festa. */
import * as T from 'three';
import { INTRO } from '../config.js';
import { Stadio, coriandoli } from '../cose/stadio.js';
import { Attore, DIVISE } from '../cose/attori.js';
import { creaPallone, volo } from '../cose/pallone.js';
import { parola } from '../cose/lettere3d.js';
import { sbuffi } from '../cose/titano.js';
import { materie } from '../cose/materia.js';
import { rovesciata } from '../cose/pose.js';
import { caso, chiavi, liscio, mix } from '../numeri.js';
import { LOOK } from '../motore.js';
import { camera, gira, rgb } from './comune.js';

/** La luce che riempie: gradinate blu, luci in alto, prato in basso. */
function ambiente(r) {
  const s = new T.Scene(), m = new T.Mesh(new T.SphereGeometry(10, 32, 24), new T.ShaderMaterial({ side: T.BackSide, vertexShader: 'varying vec3 d; void main(){ d = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'varying vec3 d; void main(){ vec3 v = normalize(d); float y = v.y; vec3 c = mix(vec3(.16, .20, .34), vec3(.02, .03, .07), smoothstep(.45, .8, y)); c = mix(vec3(.05, .13, .05), c, smoothstep(-.05, .06, y)); float a = atan(v.z, v.x); c += vec3(1., .96, .88) * 7. * smoothstep(.50, .53, y) * smoothstep(.60, .57, y); for (int i = 0; i < 4; i++) { vec3 f = normalize(vec3(i < 2 ? 1. : -1., .72, i % 2 == 0 ? .8 : -.8)); c += vec3(1., .97, .92) * 46. * smoothstep(.985, .993, dot(v, f)); } gl_FragColor = vec4(c, 1.); }' })); s.add(m);
  const p = new T.PMREMGenerator(r), t = p.fromScene(s, .01, .1, 50).texture; p.dispose(); return t;
}
const COLPO = 96, CROSS = 27;
export async function crea(regia) {
  const scena = new T.Scene(), cam = camera(.1, 1500), L = LOOK(), tl = new T.TextureLoader(), base = regia.base + INTRO.file, erba = await tl.loadAsync(base + 'grass_albedo.webp'); erba.wrapS = erba.wrapT = T.RepeatWrapping; erba.anisotropy = 8;
  scena.background = new T.Color(0x0b1430).multiplyScalar(.8); scena.environment = ambiente(regia.motore.r); scena.environmentIntensity = .5;
  const S = new Stadio(regia, { erba }); scena.add(S.g);
  // la scritta gigante sul tetto, dalla parte da cui arriva il pallone
  const gt = parola(regia.lettere, 'FANTATITANO', { corpo: 21, spesso: 1.3, smusso: .12, passi: 2, spazio: .05, curve: 5 }), tetto = new T.Mesh(gt, [new T.MeshStandardMaterial({ color: 0xffd98a, emissive: 0xffc066, emissiveIntensity: .75, roughness: .4, metalness: .3 }), new T.MeshStandardMaterial({ color: 0xc98f2a, emissive: 0xc27a1c, emissiveIntensity: .35, roughness: .35, metalness: .7 })]); tetto.rotation.x = -Math.PI / 2 - .125; tetto.position.set(0, 50.3, 82.5); const sc = 98 / gt.userData.largo; tetto.scale.set(sc, 1, 1); scena.add(tetto);
  const chiave = new T.DirectionalLight(0xfff4e2, 3.1); chiave.castShadow = true; chiave.shadow.mapSize.set(2048, 2048); chiave.shadow.radius = 3; chiave.shadow.bias = -.0004; chiave.shadow.normalBias = .03; scena.add(chiave, chiave.target);
  for (const [x, y, z, c, f] of [[.75, .62, -.7, 0xe6eeff, 1.25], [-.8, .55, -.6, 0xdfe8ff, 1.0], [.7, .6, .75, 0xfff0dc, .7]]) { const l = new T.DirectionalLight(c, f); l.position.set(x, y, z); scena.add(l); }
  const illumina = (x, z, r, v = [-.55, .78, .5]) => { chiave.target.position.set(x, 0, z); chiave.position.set(x + v[0] * 50, v[1] * 50, z + v[2] * 50); Object.assign(chiave.shadow.camera, { left: -r, right: r, top: r, bottom: -r, near: 1, far: 110 }); chiave.shadow.camera.updateProjectionMatrix(); };
  const stelle = new T.Points(new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(Array.from({ length: 500 }, (_, i) => { const r = caso(i + 5), a = r() * 6.3, h = .12 + r() * .9; return [Math.cos(a) * Math.cos(h) * 900, Math.sin(h) * 900, Math.sin(a) * Math.cos(h) * 900]; }).flat(), 3)), new T.PointsMaterial({ color: 0x8fa4d8, size: 1.6, sizeAttenuation: false })); scena.add(stelle);
  const A = {}; for (const [n, d] of [['nove', 'nove'], ['sette', 'sette'], ['dieci', 'dieci'], ['quattro', 'quattro'], ['muro', 'portiereAvv'], ['ferro', 'avversario'], ['rocco', 'avversario2']]) { A[n] = new Attore(DIVISE[d]); scena.add(A[n].g); }
  const r = caso(31), comparse = []; for (let i = 0; i < 14; i++) { const a = new Attore({ ...DIVISE[i & 1 ? 'avversario' : ['quattro', 'dieci', 'sette'][i % 3]], numero: [6, 5, 8, 5, 11, 5][i % 6], nome: '' }, 1); a.fase = r() * 5; scena.add(a.g); comparse.push(a); }
  const palla = creaPallone(.112); scena.add(palla); const pezzi = coriandoli(5200, [18, 0, 12, 40, 15, 30]); scena.add(pezzi);
  const rf = caso(6), fum = []; for (const [x, y, z, n, l] of [[31, 3.2, 41.6, 26, 3.4], [22, 4.0, 42.6, 24, 3.8], [12, 4.5, 43, 22, 4.4]]) for (let i = 0; i < n; i++) { const k = i / n; fum.push([x + (rf() - .5) * l * (.5 + k * 2), y + k * l * 1.7 + rf(), z + (rf() - .5) * 2.5, l * (.35 + k * .9), .30 * (1 - k * .55)]); } const fumo = sbuffi(fum, { tR: materie().rumore, luce: 0x7cc4ee, ombra: 0x2a6fae, forza: .95 }); fumo.userData.u.vel.value.set(-.5, -.25); scena.add(fumo);
  Object.assign(L, { nebbia: rgb(0x6f86bc, .34), nebbiaSole: rgb(0x6f86bc, .34), densita: .0021, calo: .0, base: 0, esposto: 1.06, alone: .085, soglia: 1.3, ombra: [.0, .006, .026], luce: [.014, .008, -.004], satura: 1.08, contrasto: 1.12, vigna: .32, ombre: .9, raggioOmbre: .45 });
  const nasconde = (vivi) => { for (const n in A) A[n].g.visible = vivi.includes(n); };
  const mettiComparse = (t, posti) => comparse.forEach((a, i) => { const p = posti[i]; a.g.visible = !!p; if (!p) return; const [x, z, ry, cl, v] = p; a.g.position.set(x + Math.sin(ry) * v * t, 0, z + Math.cos(ry) * v * t); a.g.rotation.y = ry; a.clip(cl, t + a.fase, { ciclo: true }); });
  const LARGO = [[-20, -12, 1.4, 'jog', 2.6], [-14, 8, 1.7, 'idle', 0], [-6, -20, 1.5, 'jog', 2.6], [-4, 22, 1.6, 'jog', 2.6], [20, -24, 1.4, 'run', 5], [22, -6, 1.9, 'jog', 2.6], [33, 16, 1.7, 'run', 5], [34, 2, -1.4, 'idle', 0], [38, -8, 1.6, 'jog', 2.6], [40, 6, -1.3, 'idle', 0], [-30, 2, 1.6, 'idle', 0], [-34, -16, 1.6, 'idle', 0], [8, -28, 1.5, 'run', 5], [-10, 24, 1.6, 'jog', 2.6]];
  const lontane = LARGO.map(([x, z, ...q]) => (Math.hypot(x - 40, z - 4) < 9 ? null : [x, z, ...q]));

  // ---- entrata
  const arrivo = (f) => {
    const t = f / 24; nasconde(['dieci', 'ferro']); mettiComparse(t, LARGO); S.inquadra(0, 0, 0); S.tempo(t, .1); pezzi.visible = fumo.visible = false; S.prato.visible = f > 84; S.prato.userData.segui(15, 14); illumina(12, 6, 16);
    A.dieci.g.position.set(13.5 + t * .5, 0, 4.2); A.dieci.g.rotation.y = .4; A.dieci.clip('jog', t, { ciclo: true }); A.ferro.g.position.set(18, 0, -1 + t); A.ferro.g.rotation.y = -.4; A.ferro.clip('jog', t + .4, { ciclo: true });
    const b = chiavi([[0, [-27, 92, 106]], [40, [-3, 66, 74]], [68, [9, 41, 46]], [96, [13.5, 14, 22]], [117, [13.2, 1.0, 8.4]]], f); palla.position.set(...b); palla.scale.setScalar(chiavi([[0, 5.2], [68, 5.0], [100, 2.2], [117, 1.15]], f)); palla.rotation.set(-t * 8, 0, t * 2);
    gira(cam, [[0, [-37, 103, 122, -6, 48, 66, 40]], [40, [-13, 76, 91, 6, 22, 22, 41]], [68, [3, 50, 60, 12, 9, 4, 42]], [96, [11.5, 18, 32, 13.6, 4, 2, 42]], [117, [11.6, 2.0, 16.5, 13.6, 1.35, 3, 38]]], f, .006, 11); L.lampo = .92 * Math.exp(-f / 2.4) * (f < 11 ? 1 : 0); L.apre = 0; L.densita = .0016; return { scena, cam, L };
  };

  // ---- azione
  const AREA = new T.Vector3(40.2, 0, 2.6), impatto = new T.Vector3(); A.nove.g.rotation.y = -Math.PI / 2 - .10; A.nove.g.position.copy(AREA); rovesciata(A.nove, 0); A.nove.dove('foot_r', impatto); impatto.x += .03; impatto.y += .16;
  const PORTA = new T.Vector3(52.6, 1.92, -2.25), piede7 = new T.Vector3(35.4, .115, 27.6);
  const azione = (f) => {
    const t = f / 24; pezzi.visible = fumo.visible = false; L.lampo = 0; L.densita = .0021; palla.scale.setScalar(1); S.prato.visible = true;
    if (f < 50) {
      nasconde(['sette', 'rocco']); mettiComparse(t, lontane); S.inquadra(33, 16, 48, 0, 1); S.tempo(t + 5, .25); const u = (f - CROSS) / 24, v = 5.6, a = A.sette, TC = .44, corsa = u + TC;
      a.g.rotation.y = Math.PI / 2 + .10; const s = corsa < 0 ? v * corsa : v * (corsa - .28 * corsa * corsa); a.g.position.set(piede7.x - .52 - v * TC * .86 + s, 0, piede7.z - .20); a.clip('run', 4 + u * .98, { ciclo: true }); const k = liscio(-.46, -.30, u); if (k > 0) a.clip('lancia', corsa < .6 ? Math.max(0, corsa) : .6 + (corsa - .6) * .25, { peso: k });
      if (u < 0) { const tocco = -u; palla.position.set(piede7.x - 5.0 * tocco - .22 * Math.sin(tocco * 9), .112, piede7.z - .02 * tocco); palla.rotation.set(0, 0, 45 * tocco); } else { volo(piede7, impatto, 0, 1.65, u, palla.position); palla.rotation.set(u * 14, 0, u * 6); }
      const m = A.rocco; m.g.position.set(a.g.position.x + 2.5 - liscio(0, .5, u) * .3, 0, piede7.z - 1.7); m.g.rotation.y = .5; m.clip('jog', t + .2, { ciclo: true }); if (u > -.25) m.clip('tuffoS', 0, { peso: 0 });
      gira(cam, [[0, [31.4, .95, 20.4, 30.6, 1.15, 28, 38]], [CROSS, [33.8, .92, 20.8, 34.6, 1.10, 28, 38]], [49, [34.5, .98, 20.6, 36.2, 1.7, 28, 39]]], f, .012, 13); S.prato.userData.segui(33.5, 24.2); illumina(34, 26, 9); L.apre = 7; L.sfocaMax = 7; L.fuoco = Math.hypot(cam.position.x - a.g.position.x, cam.position.z - a.g.position.z);
    } else if (f < 133) {
      // il tempo si stende intorno al colpo: mai più veloce del vero
      const u = chiavi([[50, -1.10], [70, -.52], [COLPO, 0], [114, .26], [133, .74]], f); nasconde(['nove', 'ferro', 'quattro']); mettiComparse(t * .5, lontane); S.inquadra(40, -10, 34, 0, -1); S.tempo(t * .6 + 9, .35); rovesciata(A.nove, u); A.ferro.g.position.set(44.6, 0, -2.4); A.ferro.g.rotation.y = -1.0; A.ferro.clip('gkIdle', t * .5, { ciclo: true }); A.quattro.g.position.set(33.8, 0, -5.2); A.quattro.g.rotation.y = 1.2; A.quattro.clip('jog', t * .5, { ciclo: true });
      if (u < 0) volo(piede7, impatto, -1.65, 0, u, palla.position); else volo(impatto, PORTA, 0, .52, Math.min(u, .7), palla.position); palla.rotation.set(u * 12, 0, u * 9);
      gira(cam, [[50, [38.1, .60, 8.3, 40.1, 1.45, 0, 38]], [COLPO, [38.7, .48, 7.2, 40.5, 1.62, 0, 38]], [133, [39.0, .46, 6.9, 40.9, 1.15, 0, 38]]], f, .008, 17); S.prato.userData.segui(40, 3.4); illumina(40.5, 2, 7.5); L.apre = 6; L.sfocaMax = 6; L.fuoco = 5.0;
    } else {
      const u = .16 + (f - 133) / 24 * .8, g = u - .52; nasconde(['nove', 'muro', 'ferro', 'quattro']); mettiComparse(t * .5, lontane); S.inquadra(40, 0, 42, -1, 0); S.tempo(t + 9, .3 + .7 * liscio(0, .5, g)); rovesciata(A.nove, u); A.ferro.g.position.set(44.6, 0, -2.4); A.ferro.g.rotation.y = 1.0; A.ferro.clip('gkIdle', t, { ciclo: true }); A.quattro.g.position.set(36, 0, -7); A.quattro.g.rotation.y = 1.2; A.quattro.clip(g > .1 ? 'pugno' : 'jog', g > .1 ? 1 + g : t, { ciclo: true });
      const m = A.muro; m.g.rotation.y = -Math.PI / 2 - 1.35 * liscio(.05, .3, u); m.g.position.set(51.5, 0, 1.2 - 2.0 * liscio(.08, .62, u)); m.clip('tuffoS', chiavi([[.1, 0], [.55, .42], [1.4, 1.25]], u));
      if (g < 0) volo(impatto, PORTA, 0, .52, u, palla.position); else { const e = 1 - Math.exp(-g * 14); palla.position.set(PORTA.x + 1.95 * e + .28 * Math.sin(Math.min(g, .3) * 9), Math.max(.112, PORTA.y + .1 * e - 4.9 * Math.max(0, g - .12) ** 2), PORTA.z - .28 * e); } palla.rotation.set(u * 12, 0, -u * 16); const sg = Math.max(0, g - .06); S.gonfia(1, palla.position.y, palla.position.z, g > .05 ? .62 * Math.exp(-sg * 2.4) * Math.sin(Math.min(1.571, sg * 16)) + .05 : 0);
      gira(cam, [[133, [56.75, 1.52, -1.55, 46, 2.0, -.9, 47]], [167, [56.6, 1.42, -1.85, 46, 1.7, -1.5, 46]]], f, .014 + .02 * Math.exp(-Math.max(0, g) * 9) * (g > 0 ? 1 : 0), 23); S.prato.userData.segui(51, -2.2); illumina(49, -1, 9); L.apre = 3; L.sfocaMax = 4; L.fuoco = 4.4;
    }
    return { scena, cam, L };
  };

  // ---- festa
  const festa = (f) => {
    const t = f / 24; nasconde(['nove', 'sette', 'dieci', 'quattro']); mettiComparse(t, lontane.map((p) => (p && p[1] < 5 ? [p[0] - 14, p[1], 1.0, 'run', 4.2] : null))); S.inquadra(38, 30, 44, -1, .5); S.tempo(t + 14, 1); pezzi.visible = fumo.visible = true; pezzi.userData.tempo(t + 3); fumo.userData.tempo(t); S.gonfia(1, 0, 0, 0); S.prato.visible = true;
    const corre = (a, x0, z0, ry, v, cl, fa) => { a.perno.rotation.set(0, 0, 0); a.perno.position.set(0, .94, 0); a.g.rotation.y = ry; a.g.position.set(x0 + Math.sin(ry) * v * t, 0, z0 + Math.cos(ry) * v * t); a.clip(cl, t + fa, { ciclo: true }); };
    corre(A.nove, 34.2, 27.4, 1.42, 3.5, 'aereo', .2); corre(A.sette, 31.0, 25.2, 1.40, 3.5, 'run', .5); A.sette.clip('vittoria', t + 1.6, { ciclo: true, solo: ['spine_02', 'spine_03', 'clavicle_l', 'clavicle_r', 'upperarm_l', 'upperarm_r', 'lowerarm_l', 'lowerarm_r', 'hand_l', 'hand_r'] }); corre(A.dieci, 30.4, 29.0, 1.50, 3.6, 'run', .1); corre(A.quattro, 27.5, 26.6, 1.42, 3.7, 'aereo', 1.3);
    palla.position.set(60, -5, 0); gira(cam, [[0, [42.2, .80, 24.4, 35.3, 1.45, 28.0, 36]], [72, [49.0, 1.0, 24.6, 42.6, 1.45, 28.4, 36]]], f, .014, 29); S.prato.userData.segui(cam.position.x - 5, 26.6); illumina(39, 27, 9.5, [.5, .75, -.55]); L.apre = 6; L.sfocaMax = 6; L.fuoco = Math.hypot(cam.position.x - A.nove.g.position.x, cam.position.z - A.nove.g.position.z); L.lampo = 0; L.densita = .0026; return { scena, cam, L };
  };
  return { scena, stacchi: { azione: [50, 133] }, posa: (f, nome) => (nome === 'arrivo' ? arrivo(f) : nome === 'azione' ? azione(f) : festa(f)) };
}

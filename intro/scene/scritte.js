/* Le scritte fra una scena e l'altra e il finale: lettere d'oro in rilievo, con un riflesso che le attraversa. */
import * as T from 'three';
import { INTRO } from '../config.js';
import { lettere } from '../cose/lettere3d.js';
import { pulviscolo } from '../cose/castello.js';
import { materie } from '../cose/materia.js';
import { LOOK } from '../motore.js';
import { esce, liscio, mix } from '../numeri.js';
import { camera, rgb } from './comune.js';

/** Lo studio che si specchia nell'oro: pannelli chiari e bui, con una lama di luce che si può girare. */
export function studio(r) {
  const s = new T.Scene(); s.add(new T.Mesh(new T.SphereGeometry(10, 32, 24), new T.ShaderMaterial({ side: T.BackSide, vertexShader: 'varying vec3 d; void main(){ d = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'varying vec3 d; void main(){ vec3 v = normalize(d); vec3 c = mix(vec3(.05, .035, .05), vec3(.30, .20, .16), smoothstep(-.3, .9, v.y)); c += vec3(.62, .46, .34) * smoothstep(.1, 1., v.z); c += vec3(1., .86, .66) * 5. * smoothstep(.10, .0, abs(v.y - .62 + v.x * .12)) * smoothstep(.95, .3, abs(v.x)); c += vec3(1., .55, .30) * 3. * smoothstep(.14, 0., abs(v.x + .82)) ; c += vec3(.45, .55, 1.) * 2.4 * smoothstep(.12, 0., abs(v.x - .86)); c += vec3(1., .9, .75) * 2.2 * smoothstep(.06, 0., abs(v.y + .30)) * step(0., v.z); gl_FragColor = vec4(c, 1.); }' })));
  const p = new T.PMREMGenerator(r), t = p.fromScene(s, .012, .1, 50).texture; p.dispose(); return t;
}
export const oro = (o = {}) => new T.MeshPhysicalMaterial({ color: 0xf0b84a, metalness: 1, roughness: .24, clearcoat: .5, clearcoatRoughness: .2, normalMap: materie().pietra.normali, normalScale: new T.Vector2(.10, .10), ...o });

export async function crea(regia) {
  const scena = new T.Scene(), cam = camera(.1, 200), L = LOOK(), G = {}; scena.environment = studio(regia.motore.r);
  const mat = [oro(), oro({ color: 0xa86f1c, roughness: .34 })];
  const fondo = new T.Mesh(new T.PlaneGeometry(60, 30), new T.ShaderMaterial({ depthWrite: false, uniforms: { tR: { value: materie().rumore }, t: { value: 0 }, tinta: { value: new T.Color(0x2a1230) }, caldo: { value: new T.Color(0x7a3420) } }, vertexShader: 'varying vec2 v; void main(){ v = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'varying vec2 v; uniform sampler2D tR; uniform float t; uniform vec3 tinta, caldo; void main(){ vec2 q = v - .5; float n = texture2D(tR, v * vec2(.8, .45) + vec2(t * .012, -t * .02)).r, m = texture2D(tR, v * vec2(1.7, .9) + vec2(-t * .02, -t * .035) + n * .12).g; float f = smoothstep(.35, .8, n * .6 + m * .5); float r = 1. - smoothstep(.0, .33, length(q * vec2(.62, 1.3))); vec3 c = tinta * .10 + mix(tinta, caldo, f) * r * (.16 + .42 * f); gl_FragColor = vec4(c, 1.); }' })); fondo.position.z = -8; scena.add(fondo);
  const k = new T.DirectionalLight(0xffd9a4, 2.4); k.position.set(-2, 3, 4); scena.add(k); const lama = new T.PointLight(0xfff0d0, 13, 14, 1.4); scena.add(lama); const polvere = pulviscolo(170, { box: [-9, -4, -4, 18, 8, 8], colore: 0xffb866, misura: .018, sale: .35, vento: [.2, 0], forza: 2.2 }); scena.add(polvere);
  for (const [n, testo] of Object.entries(INTRO.testi)) { if (!/^(scritta|finale)/.test(n)) continue; const l = lettere(regia.lettere, testo, { corpo: 1.5, spesso: .30, smusso: .028, passi: 4, spazio: .055, curve: 12 }), g = new T.Group(); l.forEach((q) => { const m = new T.Mesh(q.g, mat); m.position.x = q.x; m.userData.x = q.x; g.add(m); }); g.userData.largo = l.largo; g.position.y = -.64; scena.add(g); G[n] = g; }
  Object.assign(L, { ombre: .5, raggioOmbre: .25, densita: 0, alone: .15, soglia: 1.0, esposto: 1.0, satura: 1.08, contrasto: 1.12, vigna: .42, nebbia: rgb(0) });
  const posa = (f, nome) => {
    const t = f / 24, n = nome === 'finale' ? 44 : 31, g = G[nome], fin = nome === 'finale'; for (const q in G) G[q].visible = q === nome; const c = fondo.material.uniforms; c.t.value = t + ({ scritta1: 0, scritta2: 9, scritta3: 21, finale: 33 })[nome]; c.tinta.value.set(fin || nome === 'scritta3' ? 0x101c4a : 0x32163a); c.caldo.value.set(fin || nome === 'scritta3' ? 0x3a5ab8 : 0xa8583a); polvere.userData.tempo(t + 4);
    g.children.forEach((m, i) => { const u = esce((f - i * .32) / 8, 4); m.position.set(m.userData.x * mix(1.10, 1, u), mix(-.12, 0, u), mix(1.6, 0, u)); m.rotation.y = mix(-.55, 0, u) + .05 * Math.sin(i * 1.3) * (1 - u); m.scale.setScalar(Math.max(.001, mix(.9, 1, u))); });
    lama.position.set(mix(-g.userData.largo * .75, g.userData.largo * .75, liscio(3, n - 3, f)), 1.15, 2.1); const d = Math.max(7.2, g.userData.largo * .82); cam.fov = 38; cam.position.set(mix(-.18, .18, f / n), .06, d * mix(1.05, .965, f / n)); cam.up.set(0, 1, 0); cam.lookAt(0, 0, 0); cam.updateMatrixWorld(true);
    L.nero = Math.max(1 - liscio(0, 3, f), fin ? liscio(33, 43, f) : liscio(n - 3.5, n - .5, f)); L.lampo = 0; return { scena, cam, L };
  };
  return { scena, posa };
}

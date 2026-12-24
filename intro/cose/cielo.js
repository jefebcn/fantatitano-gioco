/* Il cielo del tramonto e il mare di nuvole. Una cupola con colori, sole e cirri; sotto, se serve, uno strato di nuvole vero,
   attraversato dal raggio passo per passo. */
import * as T from 'three';
import { materie } from './materia.js';

const V = (h) => { const c = new T.Color(h); return new T.Vector3(c.r, c.g, c.b); };
export const CIELI = {
  viola: { alto: 0x3a2b5c, medio: 0x8a5270, basso: 0xf09a66, sole: 0xffb066, luceNubi: 0xf0a488, ombraNubi: 0x6a4668, copre: .47, vento: .004, disco: 1, verso: [-.86, .13, -.5] },
  fuoco: { alto: 0x122a58, medio: 0x3d4a7a, basso: 0xff7a30, sole: 0xffa040, luceNubi: 0xffb070, ombraNubi: 0x3a3a60, copre: .46, vento: .004, disco: 1, verso: [.62, .10, -.78] },
};

export class Cielo {
  constructor(k, { mare = false } = {}) {
    const R = materie().rumore, u = this.u = { tR: { value: R }, alto: { value: V(k.alto) }, medio: { value: V(k.medio) }, basso: { value: V(k.basso) }, cSole: { value: V(k.sole) }, luceN: { value: V(k.luceNubi) }, ombraN: { value: V(k.ombraNubi) }, copre: { value: k.copre }, t: { value: 0 }, vento: { value: k.vento }, verso: { value: new T.Vector3(...k.verso).normalize() }, disco: { value: k.disco }, gradi: { value: new T.Vector3(...(k.gradi || [.22, .14, .62])) }, forza: { value: 1 }, tettoMare: { value: 0 }, fitto: { value: 1 }, corsa: { value: new T.Vector2() }, luceMare: { value: V(0xffb287).multiplyScalar(.95) }, ombraMare: { value: V(0x59486c).multiplyScalar(.8) } };
    this.sole = u.verso.value;
    const m = new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, depthTest: true, fog: false, toneMapped: false, uniforms: u, defines: mare ? { MARE: 1 } : {},
      vertexShader: 'varying vec3 d; void main(){ d = position; vec4 p = projectionMatrix * mat4(mat3(viewMatrix)) * vec4(position, 1.); gl_Position = p.xyww; }',
      fragmentShader: `varying vec3 d; uniform sampler2D tR; uniform vec3 alto, medio, basso, cSole, luceN, ombraN, verso, luceMare, ombraMare; uniform float copre, t, vento, disco, forza, tettoMare, fitto; uniform vec2 corsa; uniform vec3 gradi;
        float nubi(vec2 p){ float a = texture2D(tR, p * vec2(.05, .16)).r * .55 + texture2D(tR, p * vec2(.13, .37) + .37).g * .28 + texture2D(tR, p * vec2(.31, .83) + .11).r * .17; return a; }
        vec3 aria(vec3 v){ float y = max(v.y, 0.); vec3 c = mix(basso, medio, smoothstep(0., gradi.x, y)); c = mix(c, alto, smoothstep(gradi.y, gradi.z, y)); float s = max(dot(v, verso), 0.);
          vec2 hz = normalize(v.xz + 1e-5), sz = normalize(verso.xz); float lato = pow(max(dot(hz, sz) * .5 + .5, 0.), 3.); c = mix(c, c * vec3(.62, .60, .92), (1. - lato) * smoothstep(.35, 0., y) * .8); c += cSole * (pow(s, 9.) * .20 + pow(s, 80.) * .5) ; return c; }
        ${mare ? `float dens(vec3 p){ vec2 q = p.xz + corsa; float h = texture2D(tR, q * .00105).r * 1.1 + texture2D(tR, q * .0037 + .3).g * .5 + texture2D(tR, q * .013 + p.y * .004).r * .22; float cima = tettoMare - 45. + (h - .91) * 270.; float f = texture2D(tR, q * .034 + p.y * vec2(.011, .017)).b * .5 + texture2D(tR, q * .09 + p.y * vec2(.03, .021)).g * .5; return clamp((cima - p.y) * .05 - (f - .35) * 1.6, 0., 1.); }` : ''}
        float dado(vec2 p){ return fract(52.9829189 * fract(dot(p, vec2(.06711056, .00583715)))); }
        void main(){ vec3 v = normalize(d); vec3 c = aria(v); float s = max(dot(v, verso), 0.); c += cSole * disco * (smoothstep(.99955, .9998, s) * 22. + pow(s, 900.) * 2.);
          if (v.y > .005) { vec2 p = v.xz / (v.y + .10) * 2.6 + vec2(t * vento * 8., 0.); p = mat2(.95, -.31, .31, .95) * p; float w = texture2D(tR, p * .021).g; p += (w - .5) * 2.4; float n = nubi(p), l = nubi(p + normalize(verso.xz) * .5 + vec2(.0, .16)); float a = smoothstep(copre, copre + .17, n) * smoothstep(.005, .10, v.y);
            float luce = clamp(.55 + (n - l) * 4.5, 0., 1.); vec3 k = mix(ombraN, luceN, luce); k = mix(k, cSole * 1.7, pow(s, 6.) * .6); k = mix(k, aria(vec3(v.x, v.y * .4, v.z)), .18 + .5 * smoothstep(.2, 0., v.y)); c = mix(c, k, a * .82); }
          ${mare ? `
          vec3 o = cameraPosition; float su = tettoMare + 20.; float t0 = o.y > su ? (v.y < -.0005 ? (su - o.y) / v.y : -1.) : 0.;
          if (t0 >= 0. && t0 < 14000.) { float tr = 1.; vec3 r = vec3(0.); float giu = tettoMare - 110.; float t1 = v.y < 0. ? (giu - o.y) / v.y : (su - o.y) / max(v.y, .001); t1 = min(t1, t0 + 5200.); float passi = 40.; float dt = (t1 - t0) / passi; float tt = t0 + dt * dado(gl_FragCoord.xy + t * 60.); float cres = 1.;
            // passi corti vicino all'occhio e lunghi lontano
            for (int i = 0; i < 40; i++) { float q0 = (float(i) + dado(gl_FragCoord.xy + t * 60.)) / passi; float q = t0 + (t1 - t0) * q0 * q0; float st = (t1 - t0) * 2. * q0 / passi; vec3 p = o + v * q; float dn = dens(p) * fitto; if (dn > .002) { float om = dens(p + verso * 26. + vec3(0., 7., 0.)) + dens(p + verso * 85. + vec3(0., 14., 0.)); float lu = exp(-om * 1.7); vec3 k = mix(ombraMare, luceMare, lu) * (1. + pow(s, 8.) * 1.1); k = mix(k, aria(vec3(v.x, .02, v.z)), 1. - exp(-q * .00028)); float a = 1. - exp(-dn * st * .045); r += k * a * tr; tr *= 1. - a; if (tr < .02) break; } }
            vec3 fondo = aria(vec3(v.x, .015, v.z)) * .8; if (v.y < 0.) c = fondo; c = c * tr + r; }` : 'if (v.y < 0.) c = aria(vec3(v.x, 0., v.z)) * mix(1., .35, smoothstep(0., -.25, v.y));'}
          gl_FragColor = vec4(c * forza, 1.); }` });
    this.cupola = new T.Mesh(new T.SphereGeometry(1, 48, 32), m); this.cupola.frustumCulled = false; this.cupola.renderOrder = -10;
  }
  tempo(t) { this.u.t.value = t; }
  /** La luce che il cielo manda sulle cose (senza il disco del sole, che ha la sua luce). */
  ambiente(r, forza = 1) {
    const p = new T.PMREMGenerator(r), s = new T.Scene(), casa = this.cupola.parent, d = this.u.disco.value, f = this.u.forza.value; this.u.disco.value = 0; this.u.forza.value = forza; s.add(this.cupola); const t = p.fromScene(s, 0.02, .1, 10).texture; this.u.disco.value = d; this.u.forza.value = f; s.remove(this.cupola); casa?.add(this.cupola); p.dispose(); return t;
  }
}
/** Il sole con le ombre, centrato su un punto. */
export function sole(verso, colore, forza, { centro = [0, 0, 0], raggio = 12, mappa = 2048, lontano = 80 } = {}) {
  const l = new T.DirectionalLight(colore, forza), v = new T.Vector3().copy(verso).normalize(); l.target.position.set(...centro); l.position.copy(l.target.position).addScaledVector(v, lontano / 2); l.castShadow = true; l.shadow.mapSize.set(mappa, mappa);
  Object.assign(l.shadow.camera, { left: -raggio, right: raggio, top: raggio, bottom: -raggio, near: .5, far: lontano }); l.shadow.bias = -.0004; l.shadow.normalBias = .03; l.shadow.radius = 2.5; const g = new T.Group(); g.add(l, l.target); g.userData.luce = l; return g;
}

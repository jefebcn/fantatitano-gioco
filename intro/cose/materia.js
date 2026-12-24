/* Le superfici, tutte calcolate da noi al momento: pietra viva, muro di conci, roccia, e un rumore che si ripete per nuvole
   e fuoco. La pietra si stende dai tre lati (triplanare), così nessun blocco ha la trama stirata. */
import * as T from 'three';
import { mix, chiudi, liscio } from '../numeri.js';

const h2 = (x, y, s) => { let h = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(s, 1274126177); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const mod = (a, n) => ((a % n) + n) % n;
const f5 = (t) => t * t * t * (t * (t * 6 - 15) + 10);
/** Rumore che si ripete ogni «per» caselle. */
export const giro = (x, y, per, s = 0) => { const X = Math.floor(x), Y = Math.floor(y), u = f5(x - X), v = f5(y - Y), g = (a, b) => h2(mod(X + a, per), mod(Y + b, per), s); return mix(mix(g(0, 0), g(1, 0), u), mix(g(0, 1), g(1, 1), u), v) * 2 - 1; };
export const giroNube = (x, y, per, ott, s = 0) => { let r = 0, a = 1, n = 0; for (let i = 0; i < ott; i++) { r += a * giro(x, y, per, s + i * 7); n += a; a *= .5; x *= 2; y *= 2; per *= 2; } return r / n; };
const celle = (x, y, per, s) => { const X = Math.floor(x), Y = Math.floor(y); let a = 9, b = 9; for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { const cx = X + i, cy = Y + j, mx = mod(cx, per), my = mod(cy, per), d = Math.hypot(cx + h2(mx, my, s) - x, cy + h2(mx, my, s + 1) - y); if (d < a) { b = a; a = d; } else if (d < b) b = d; } return [a, b]; };

/** Da altezza e colore (funzioni di u, v in 0..1) a due texture: colore + ruvidezza, normali + altezza. */
function impasta(N, fn, forza) {
  const H = new Float32Array(N * N), c = new Uint8Array(N * N * 4), n = new Uint8Array(N * N * 4);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const i = y * N + x, r = fn(x / N, y / N); H[i] = r[0]; for (let k = 0; k < 3; k++) c[i * 4 + k] = chiudi(r[1][k]) * 255; c[i * 4 + 3] = chiudi(r[2]) * 255; }
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const i = y * N + x, a = (H[y * N + (x + 1) % N] - H[y * N + (x + N - 1) % N]) * forza, b = (H[((y + 1) % N) * N + x] - H[((y + N - 1) % N) * N + x]) * forza, l = Math.hypot(a, b, 1); n[i * 4] = (-a / l * .5 + .5) * 255; n[i * 4 + 1] = (-b / l * .5 + .5) * 255; n[i * 4 + 2] = (1 / l * .5 + .5) * 255; n[i * 4 + 3] = chiudi(H[i]) * 255; }
  const t = (d) => { const q = new T.DataTexture(d, N, N); q.wrapS = q.wrapT = T.RepeatWrapping; q.magFilter = T.LinearFilter; q.minFilter = T.LinearMipmapLinearFilter; q.generateMipmaps = true; q.anisotropy = 2; q.needsUpdate = true; return q; };
  return { colore: t(c), normali: t(n) };
}

let pronte = null;
export function materie() {
  if (pronte) return pronte; const N = 1024;
  // pietra viva: grana, buchi, crepe, macchie di licheni e di umido
  const pietra = impasta(N, (u, v) => {
    const g = giroNube(u * 6, v * 6, 6, 7), fine = giroNube(u * 40, v * 40, 40, 4, 50), [a, b] = celle(u * 9 + g * .5, v * 9 + g * .4, 9, 3), crepa = 1 - liscio(0, .05, b - a), [k] = celle(u * 46, v * 46, 46, 9), buco = (1 - liscio(.06, .3, k)) * liscio(-.1, .4, giroNube(u * 5, v * 5, 5, 3, 20));
    const h = .5 + g * .32 + fine * .10 - crepa * .16 * liscio(-.1, .3, g) - buco * .12, m = giroNube(u * 3, v * 3, 3, 5, 90), li = liscio(.18, .45, giroNube(u * 8, v * 8, 8, 5, 120)) * .5, t = .54 + g * .22 + fine * .13 - crepa * .14 - buco * .14;
    return [h, [mix(t * 1.0 + m * .05, .46, li), mix(t * .92, .43, li), mix(t * .80 - m * .04, .30, li)], .78 + fine * .14 - m * .1];
  }, 9);
  // muro di conci visto da lontano: file di pietre squadrate, sfalsate, con la malta scavata
  const conci = impasta(N, (u, v) => {
    const file = 12, r = Math.floor(v * file), fuori = h2(r, 1, 5) * .8, q = 7, x = mod(u * q + fuori, q), c = Math.floor(x), fx = x - c, fy = v * file - r, taglio = .3 * (h2(c, r, 7) - .5), bx = Math.min(fx, 1 - fx) * 1.6, by = Math.min(fy, 1 - fy), g = giroNube(u * 24, v * 24, 24, 5, 30), e = Math.min(bx, by) + g * .06, s = liscio(.03, .13, e), t = .50 + (h2(c, r, 11) - .5) * .26 + g * .18;
    return [.25 + s * (.45 + taglio * .5) + g * .16, [t * mix(.55, 1, s), t * mix(.5, .92, s), t * mix(.44, .79, s)], .86];
  }, 7);
  // roccia della rupe: strati, spaccature verticali, detriti
  const roccia = impasta(N, (u, v) => {
    const g = giroNube(u * 4, v * 4, 4, 7, 60), w = u * 10 + g * 1.3, [a, b] = celle(w, v * 5 + g, 10, 33), taglio = liscio(0, .22, b - a), str = giroNube(u * 2, v * 22, 2, 1, 70) * .5 + giroNube(u * 5, v * 30, 5, 3, 80) * .5, fine = giroNube(u * 50, v * 50, 50, 4, 44), h = .42 + g * .3 + taglio * .2 + str * .16 + fine * .08, t = .70 + g * .2 + str * .16 + fine * .1 - (1 - taglio) * .22;
    return [h, [t * 1.0, t * .93, t * .83], .9];
  }, 11);
  // rumore a quattro canali per nuvole, fumo e fuoco
  const M = 256, d = new Uint8Array(M * M * 4); for (let y = 0; y < M; y++) for (let x = 0; x < M; x++) { const u = x / M, v = y / M, i = (y * M + x) * 4; d[i] = (giroNube(u * 8, v * 8, 8, 5, 1) * .5 + .5) * 255; d[i + 1] = (giroNube(u * 8, v * 8, 8, 5, 200) * .5 + .5) * 255; d[i + 2] = (1 - celle(u * 10, v * 10, 10, 77)[0]) * 255; d[i + 3] = h2(x, y, 9) * 255; }
  const rumore = new T.DataTexture(d, M, M); rumore.wrapS = rumore.wrapT = T.RepeatWrapping; rumore.magFilter = T.LinearFilter; rumore.minFilter = T.LinearMipmapLinearFilter; rumore.generateMipmaps = true; rumore.needsUpdate = true;
  return (pronte = { pietra, conci, roccia, rumore });
}

/** Un materiale di pietra steso dai tre lati. scala: metri coperti da una ripetizione. */
export function pietra({ quale = 'pietra', scala = 1.6, tinta = 0xffffff, rilievo = 1, ruvido = 1, verde = 0, umido = 0, varia = .56, alzata = 1, altro = {} } = {}) {
  const M = materie(), t = M[quale], m = new T.MeshStandardMaterial({ color: tinta, roughness: ruvido, metalness: 0, ...altro });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { tCol3: { value: t.colore }, tNor3: { value: t.normali }, tRum3: { value: M.rumore }, scala3: { value: 1 / scala }, rilievo3: { value: rilievo }, verde3: { value: verde }, umido3: { value: umido }, varia3: { value: varia }, alzata3: { value: alzata } });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vP3; varying vec3 vN3; varying float vS3; varying vec3 vM3;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        #ifdef USE_INSTANCING
          vec3 sc3 = vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz)); vS3 = fract(sin(dot(instanceMatrix[3].xyz, vec3(12.98, 78.23, 37.71))) * 4375.85);
          vP3 = position * sc3 + vS3 * vec3(17.3, 9.1, 5.7); vN3 = normalize(normal / sc3); vM3 = (modelMatrix * instanceMatrix * vec4(position, 1.)).xyz;
        #else
          vS3 = .5; vP3 = position; vN3 = normal; vM3 = (modelMatrix * vec4(position, 1.)).xyz;
        #endif`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
        varying vec3 vP3, vN3, vM3; varying float vS3; uniform sampler2D tCol3, tNor3, tRum3; uniform float scala3, rilievo3, verde3, umido3, varia3, alzata3;
        vec3 pesi3; vec4 leggi3(sampler2D t, vec3 p){ return texture2D(t, p.zy) * pesi3.x + texture2D(t, p.xz) * pesi3.y + texture2D(t, p.xy) * pesi3.z; } vec4 col3;`)
      .replace('#include <map_fragment>', `pesi3 = pow(abs(normalize(vN3)), vec3(5.)); pesi3 /= pesi3.x + pesi3.y + pesi3.z; col3 = leggi3(tCol3, vP3 * scala3);
        vec3 c3 = pow(col3.rgb, vec3(2.2)); c3 *= 1. + varia3 * (vS3 - .5); if (alzata3 < 1.) { float h3 = fract((vM3.y - .012) / .135); c3 *= mix(alzata3 * mix(.35, 1.25, smoothstep(.0, .75, h3)) + .9 * smoothstep(.72, .92, h3), 1.25, smoothstep(.3, .8, normalize(vN3).y)); } float mac3 = texture2D(tRum3, vM3.xz * .021 + vM3.y * .017).r; c3 *= .65 + .7 * mac3;
        float su3 = smoothstep(.45, .8, normalize(vN3).y) * smoothstep(.42, .62, texture2D(tRum3, vM3.xz * .11).g + .1 * mac3); c3 = mix(c3, vec3(.022, .032, .010) * (.6 + col3.g), verde3 * su3); diffuseColor.rgb *= c3;`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = clamp(roughness * col3.a * 1.1, .12, 1.); roughnessFactor = mix(roughnessFactor, .28, umido3 * smoothstep(.5, .7, texture2D(tRum3, vM3.xz * .13).r));')
      .replace('#include <normal_fragment_maps>', `{ vec3 n = normalize(vN3); vec3 a = texture2D(tNor3, vP3.zy * scala3).xyz * 2. - 1., b = texture2D(tNor3, vP3.xz * scala3).xyz * 2. - 1., c = texture2D(tNor3, vP3.xy * scala3).xyz * 2. - 1.;
        vec3 d3 = (vec3(0., a.y, a.x) * pesi3.x + vec3(b.x, 0., b.y) * pesi3.y + vec3(c.x, c.y, 0.) * pesi3.z) * rilievo3; d3 -= n * dot(d3, n);
        vec3 q0 = dFdx(vP3), q1 = dFdy(vP3), w0 = dFdx(-vViewPosition), w1 = dFdy(-vViewPosition); vec3 nv = normalize(cross(q0, q1)); 
        // dal verso del blocco a quello della vista: si usano le derivate, così vale anche per i blocchi girati
        vec3 r1 = cross(q1, nv), r2 = cross(nv, q0); float dt = dot(q0, r1); if (abs(dt) > 1e-12) { float x = dot(d3, r1) / dt, y = dot(d3, r2) / dt; vec3 g3 = w0 * x + w1 * y; if (dot(g3, g3) < 9.) normal = normalize(normal + g3); } }`);
  };
  m.customProgramCacheKey = () => 'pietra3';
  return m;
}

/** Fuoco: una carta che guarda la telecamera, con la fiamma scritta nello shader. */
export function fiamma(alta = 1, seme = 0) {
  const m = new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide, uniforms: { t: { value: 0 }, seme: { value: seme }, tR: { value: materie().rumore }, forza: { value: 1 } },
    vertexShader: 'varying vec2 v; void main(){ v = uv; vec4 p = modelViewMatrix * vec4(0., position.y, 0., 1.); p.x += position.x * length(modelMatrix[0].xyz); gl_Position = projectionMatrix * p; }',
    fragmentShader: `varying vec2 v; uniform float t, seme, forza; uniform sampler2D tR; void main(){ vec2 q = vec2(v.x - .5, v.y); float n = texture2D(tR, vec2(q.x * .33 + seme, q.y * .32 - t * .95)).r - .5, m = texture2D(tR, vec2(q.x * .8 - seme, q.y * .7 - t * 1.7)).g - .5; q.x += (n * .55 + m * .22) * smoothstep(.05, .9, v.y);
      float w = .34 * pow(max(1. - v.y, 0.), .7) * smoothstep(-.06, .14, v.y); float f = 1. - smoothstep(w * .35, w, abs(q.x)); f *= smoothstep(1., .55, v.y + n * .5); float c = 1. - smoothstep(0., w * .55, abs(q.x) + v.y * .08);
      vec3 k = mix(vec3(1., .22, .03), vec3(1., .5, .13), f) + vec3(.9, .75, .4) * c * smoothstep(.75, .1, v.y); gl_FragColor = vec4(k * f * 4.2 * forza, 1.); }` });
  const g = new T.PlaneGeometry(1, alta, 1, 1); g.translate(0, alta / 2, 0); const q = new T.Mesh(g, m); q.renderOrder = 5; q.frustumCulled = false; return q;
}

/** Bandiera bianca e azzurra (senza stemma) che sbatte: si muove nello shader, con luce e ombra vere. */
export function bandiera(l = 2, h = 1.3, segmenti = 48) {
  const g = new T.PlaneGeometry(l, h, segmenti, 16); g.translate(l / 2, -h / 2, 0); const c = []; for (let i = 0; i < g.attributes.position.count; i++) { const su = g.attributes.uv.getY(i) > .5; c.push(...(su ? [.86, .86, .84] : [.13, .42, .68])); } g.setAttribute('color', new T.Float32BufferAttribute(c, 3));
  const m = new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide, roughness: .8 }), u = { tempo: { value: 0 }, lungo: { value: l } };
  m.onBeforeCompile = (s) => { Object.assign(s.uniforms, u); s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
    uniform float tempo, lungo; float onda(vec2 p){ float a = p.x / lungo; return a * lungo * (.10 * sin(p.x * 3.4 / lungo * 2. - tempo * 7.) + .055 * sin(p.x * 7.6 / lungo * 2. + p.y * 1.7 - tempo * 11.3) + .02 * sin(p.y * 6. + p.x * 9. - tempo * 15.)); }`)
    .replace('#include <beginnormal_vertex>', 'float o0 = onda(position.xy); vec3 objectNormal = normalize(vec3(-(onda(position.xy + vec2(.01, 0.)) - o0) / .01, -(onda(position.xy + vec2(0., .01)) - o0) / .01, 1.));')
    .replace('#include <begin_vertex>', 'vec3 transformed = vec3(position.x - .12 * position.x * position.x / lungo, position.y - .10 * position.x * position.x / lungo, o0);'); };
  const q = new T.Mesh(g, m); q.castShadow = true; q.userData.tempo = (t) => { u.tempo.value = t; }; return q;
}

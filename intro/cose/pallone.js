/* Il pallone classico, pentagoni neri ed esagoni bianchi: il disegno è calcolato sulla sfera, quindi è nitido a ogni distanza. */
import * as T from 'three';
const F = (1 + Math.sqrt(5)) / 2, P = [], E = [];
for (const a of [-1, 1]) for (const b of [-F, F]) { P.push([0, a, b], [a, b, 0], [b, 0, a]); }
const lon = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
for (let i = 0; i < 12; i++) for (let j = i + 1; j < 12; j++) for (let k = j + 1; k < 12; k++) if (lon(P[i], P[j]) < 2.01 && lon(P[j], P[k]) < 2.01 && lon(P[i], P[k]) < 2.01) E.push([0, 1, 2].map((q) => P[i][q] + P[j][q] + P[k][q]));
const glsl = (l) => l.map((p) => { const n = Math.hypot(...p); return `vec3(${p.map((v) => (v / n).toFixed(6)).join(',')})`; }).join(',');
export function creaPallone(raggio = 0.112) {
  const m = new T.MeshPhysicalMaterial({ color: 0xffffff, roughness: .42, clearcoat: .35, clearcoatRoughness: .3 });
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vB;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvB = position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vB; const vec3 PE[12] = vec3[12](${glsl(P)}); const vec3 ES[20] = vec3[20](${glsl(E)});
      // distanza dal bordo più vicino e tipo di pezza: x = bordo (radianti circa), y = 1 se pentagono
      vec2 pezza(vec3 n){ float a = -1., b = -1., t = 0.; for (int i = 0; i < 12; i++) { float d = dot(n, PE[i]) - .0135; if (d > a) { b = a; a = d; t = 1.; } else b = max(b, d); } for (int i = 0; i < 20; i++) { float d = dot(n, ES[i]); if (d > a) { b = a; a = d; t = 0.; } else b = max(b, d); } return vec2((a - b) * 1.5, t); }`)
      .replace('#include <map_fragment>', 'vec3 nB = normalize(vB); vec2 pz = pezza(nB); float fil = smoothstep(.004, .022, pz.x); diffuseColor.rgb = mix(vec3(.82, .81, .78), vec3(.018, .018, .022), pz.y) * mix(.28, 1., fil);')
      .replace('#include <normal_fragment_maps>', '{ vec3 qx = dFdx(-vViewPosition), qy = dFdy(-vViewPosition); float h = smoothstep(0., .035, pz.x) * .0016; vec3 r1 = cross(qy, normal), r2 = cross(normal, qx); float dt = dot(qx, r1); vec3 g = sign(dt) * (dFdx(h) * r1 + dFdy(h) * r2); normal = normalize(abs(dt) * normal - g * .7); }');
  };
  const b = new T.Mesh(new T.SphereGeometry(raggio, 48, 32), m); b.castShadow = b.receiveShadow = true; return b;
}
/** Volo da a (al tempo t0) a b (al tempo t1) con la gravità; dopo t1 continua. */
export function volo(a, b, t0, t1, t, out, g = 9.8) { const u = (t - t0) / (t1 - t0); out.lerpVectors(a, b, u); out.y += .5 * g * (t - t0) * (t1 - t); return out; }

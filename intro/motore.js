/* Il motore del video: rende la scena in luce lineare, poi in post fa ombre di contatto, aria (foschia col colore del
   sole), profondità di campo, alone delle luci, raggi, colore da cinema, vignettatura e grana.
   Per il file video ogni fotogramma è la media di più istanti (sfocatura di movimento e bordi lisci). */
import * as T from 'three';

const VS = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }';
const passo = (fs, uniforms, altro = {}) => new T.ShaderMaterial({ vertexShader: VS, fragmentShader: fs, uniforms, depthTest: false, depthWrite: false, toneMapped: false, ...altro });
const u = (value) => ({ value });
const DISTANZA = `
uniform sampler2D tProf; uniform mat4 invProj; uniform mat4 mondoCam; uniform vec2 px;
vec3 vista(vec2 q){ float d = texture2D(tProf, q).r; vec4 p = invProj * vec4(vec3(q, d) * 2. - 1., 1.); return p.xyz / p.w; }
float dado(vec2 p){ return fract(52.9829189 * fract(dot(p, vec2(.06711056, .00583715)))); }`;

export class Motore {
  constructor(tela, { largo, alto, campioni = 4 }) {
    this.r = new T.WebGLRenderer({ canvas: tela, antialias: false, powerPreference: 'high-performance', preserveDrawingBuffer: true });
    this.r.shadowMap.enabled = true; this.r.shadowMap.type = T.PCFShadowMap;
    this.r.toneMapping = T.NoToneMapping; this.r.outputColorSpace = T.LinearSRGBColorSpace; this.r.setPixelRatio(1);
    this.campioni = campioni;
    this.quadro = new T.Mesh(new T.PlaneGeometry(2, 2)); this.quadro.frustumCulled = false;
    this.camQ = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1); this.scQ = new T.Scene(); this.scQ.add(this.quadro);
    this.mat = {
      ombre: passo(DISTANZA + `varying vec2 vUv; uniform float raggio, tremo; uniform mat4 proj;
        void main(){ vec3 p = vista(vUv); if (-p.z > 400.) { gl_FragColor = vec4(1.); return; }
          vec3 dx1 = vista(vUv + vec2(px.x, 0.)) - p, dx2 = p - vista(vUv - vec2(px.x, 0.)), dy1 = vista(vUv + vec2(0., px.y)) - p, dy2 = p - vista(vUv - vec2(0., px.y));
          vec3 n = normalize(cross(abs(dx1.z) < abs(dx2.z) ? dx1 : dx2, abs(dy1.z) < abs(dy2.z) ? dy1 : dy2));
          float a = dado(gl_FragCoord.xy + tremo) * 6.283, buio = 0., R = raggio;
          for (int i = 0; i < 12; i++) { float f = (float(i) + .5) / 12.; float r = R * f; a += 2.39996;
            vec3 q = p + vec3(cos(a), sin(a), 0.) * r; q += n * (r * .55);
            vec4 c = proj * vec4(q, 1.); vec2 w = c.xy / c.w * .5 + .5; if (w.x < 0. || w.x > 1. || w.y < 0. || w.y > 1.) continue;
            float z = vista(w).z; float d = z - q.z; buio += step(.02 * R, d) * smoothstep(R * 2.5, R * .4, d); }
          gl_FragColor = vec4(vec3(1. - buio / 12.), 1.); }`, { tProf: u(null), invProj: u(new T.Matrix4()), mondoCam: u(new T.Matrix4()), proj: u(new T.Matrix4()), px: u(new T.Vector2()), raggio: u(0.6), tremo: u(0) }),
      aria: passo(DISTANZA + `varying vec2 vUv; uniform sampler2D tCol, tOmbre; uniform vec3 nebbia, nebbiaSole, versoSole; uniform float densita, calo, base, forzaOmbre, tettoAria;
        void main(){ vec4 c = texture2D(tCol, vUv); float d = texture2D(tProf, vUv).r;
          float o = 0., t = 0.; for (int i = -1; i <= 1; i++) for (int j = -1; j <= 1; j++) { o += texture2D(tOmbre, vUv + vec2(float(i), float(j)) * px * 2.).r; }
          o = mix(1., o / 9., forzaOmbre);
          if (d < 1.) { vec3 p = vista(vUv); float l = length(p); vec3 v = p / l; vec3 m = mat3(mondoCam) * v; float y0 = mondoCam[3].y - base;
            c.rgb *= mix(o, 1., smoothstep(40., 300., l));
            float k = calo * m.y; float q = densita * exp(-calo * max(y0, -20.)) * (abs(k) < 1e-5 ? l : (1. - exp(-k * l)) / k);
            float f = min(1. - exp(-max(q, 0.)), tettoAria); float s = pow(max(dot(m, versoSole), 0.), 6.);
            c.rgb = mix(c.rgb, mix(nebbia, nebbiaSole, s), f); }
          gl_FragColor = vec4(min(c.rgb, vec3(60.)), 1.); }`, { tCol: u(null), tOmbre: u(null), tProf: u(null), invProj: u(new T.Matrix4()), mondoCam: u(new T.Matrix4()), px: u(new T.Vector2()), nebbia: u(new T.Color()), nebbiaSole: u(new T.Color()), versoSole: u(new T.Vector3(0, 0, -1)), densita: u(0), calo: u(0), base: u(0), forzaOmbre: u(1), tettoAria: u(1) }),
      fuoco: passo(DISTANZA + `varying vec2 vUv; uniform sampler2D tCol; uniform float fuoco, apre, massimo, tremo;
        float cerchio(vec2 q){ float z = -vista(q).z; return clamp(apre * abs(z - fuoco) / max(z, .01), 0., massimo); }
        void main(){ float c0 = cerchio(vUv), z0 = -vista(vUv).z; vec3 s = texture2D(tCol, vUv).rgb; float n = 1.; float a = dado(gl_FragCoord.xy + tremo) * 6.283;
          for (int i = 0; i < 28; i++) { float r = sqrt((float(i) + .5) / 28.) * massimo; a += 2.39996; vec2 q = vUv + vec2(cos(a), sin(a)) * r * px; float c = cerchio(q), z = -vista(q).z;
            if (z > z0) c = min(c, c0 * 1.6); float w = smoothstep(r - 1.2, r + 1.2, c); s += texture2D(tCol, q).rgb * w; n += w; }
          gl_FragColor = vec4(s / n, 1.); }`, { tCol: u(null), tProf: u(null), invProj: u(new T.Matrix4()), mondoCam: u(new T.Matrix4()), px: u(new T.Vector2()), fuoco: u(5), apre: u(0), massimo: u(14), tremo: u(0) }),
      somma: passo('varying vec2 vUv; uniform sampler2D tCol; uniform float peso; void main(){ gl_FragColor = vec4(texture2D(tCol, vUv).rgb * peso, 1.); }', { tCol: u(null), peso: u(1) }, { blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneFactor, transparent: true }),
      giu: passo(`varying vec2 vUv; uniform sampler2D tCol; uniform vec2 px; uniform float soglia;
        vec3 l(vec2 o){ vec3 c = texture2D(tCol, vUv + o * px).rgb; if (soglia > 0.) { float m = max(c.r, max(c.g, c.b)); c *= smoothstep(soglia * .6, soglia * 1.6, m); c = min(c, vec3(12.)); } return c; }
        void main(){ gl_FragColor = vec4(l(vec2(0.)) * .25 + (l(vec2(1.,1.)) + l(vec2(-1.,1.)) + l(vec2(1.,-1.)) + l(vec2(-1.,-1.))) * .125 + (l(vec2(2.,0.)) + l(vec2(-2.,0.)) + l(vec2(0.,2.)) + l(vec2(0.,-2.))) * .0625, 1.); }`, { tCol: u(null), px: u(new T.Vector2()), soglia: u(0) }),
      su: passo(`varying vec2 vUv; uniform sampler2D tCol; uniform vec2 px; uniform float peso; void main(){ vec3 s = vec3(0.);
        s += texture2D(tCol, vUv).rgb * 4.; s += (texture2D(tCol, vUv + vec2(px.x, 0.)).rgb + texture2D(tCol, vUv - vec2(px.x, 0.)).rgb + texture2D(tCol, vUv + vec2(0., px.y)).rgb + texture2D(tCol, vUv - vec2(0., px.y)).rgb) * 2.;
        s += texture2D(tCol, vUv + px).rgb + texture2D(tCol, vUv - px).rgb + texture2D(tCol, vUv + vec2(px.x, -px.y)).rgb + texture2D(tCol, vUv + vec2(-px.x, px.y)).rgb; gl_FragColor = vec4(s / 16. * peso, 1.); }`, { tCol: u(null), px: u(new T.Vector2()), peso: u(1) }, { blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneFactor, transparent: true }),
      raggi: passo(`varying vec2 vUv; uniform sampler2D tCol; uniform vec2 sole; uniform float forza; void main(){ vec2 d = (sole - vUv) / 32. * .85, q = vUv; vec3 s = vec3(0.); float p = 1.;
        for (int i = 0; i < 32; i++) { q += d; s += texture2D(tCol, clamp(q, 0., 1.)).rgb * p; p *= .955; } gl_FragColor = vec4(s / 32. * forza, 1.); }`, { tCol: u(null), sole: u(new T.Vector2()), forza: u(0) }),
      colore: passo(`varying vec2 vUv; uniform sampler2D tCol, tAlone, tRaggi; uniform float esposto, alone, satura, contrasto, vigna, grana, seme, nero, lampo, sbava; uniform vec3 ombra, luce, tinta; uniform vec2 px;
        vec3 aces(vec3 v){ v = mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777) * v; vec3 a = v * (v + .0245786) - .000090537, b = v * (.983729 * v + .4329510) + .238081; v = a / b; return clamp(mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602) * v, 0., 1.); }
        float d(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
        void main(){ vec2 c = vUv - .5; vec2 s = c * dot(c, c) * sbava; vec3 v = vec3(texture2D(tCol, vUv + s).r, texture2D(tCol, vUv).g, texture2D(tCol, vUv - s).b);
          v += texture2D(tAlone, vUv).rgb * alone + texture2D(tRaggi, vUv).rgb; v *= esposto * tinta; v = aces(v * 1.7);
          v = pow(v, vec3(1. / 2.2)); v = mix(vec3(.5), v, contrasto); float g = dot(v, vec3(.2126, .7152, .0722)); v = mix(vec3(g), v, satura);
          v += ombra * (1. - g) * (1. - g) + luce * g * g; v *= 1. - vigna * smoothstep(.25, 1.05, length(c * vec2(1.25, 1.05)) * 1.25);
          float r = d(gl_FragCoord.xy + seme * 7.13) + d(gl_FragCoord.yx + seme * 3.71 + 91.) - 1.; v += r * grana * (1. - .6 * g); v = mix(v, vec3(1., .97, .9), lampo); v *= 1. - nero;
          gl_FragColor = vec4(clamp(v, 0., 1.), 1.); }`, { tCol: u(null), tAlone: u(null), tRaggi: u(null), esposto: u(1), alone: u(.1), satura: u(1), contrasto: u(1), vigna: u(.26), grana: u(.045), seme: u(0), nero: u(0), lampo: u(0), sbava: u(.006), ombra: u(new T.Color(0, 0, 0)), luce: u(new T.Color(0, 0, 0)), tinta: u(new T.Color(1, 1, 1)), px: u(new T.Vector2()) }),
    };
    this.misura(largo, alto);
  }

  misura(w, h) {
    if (this.w === w && this.h === h) return;
    this.w = w; this.h = h; this.r.setSize(w, h, false);
    for (const t of this.tele || []) t.dispose();
    const HF = T.HalfFloatType, t = (a, b, o = {}) => { const q = new T.WebGLRenderTarget(Math.max(1, a | 0), Math.max(1, b | 0), { type: HF, depthBuffer: false, ...o }); q.texture.generateMipmaps = false; return q; };
    this.scena = t(w, h, { depthBuffer: true, samples: this.campioni }); this.scena.depthTexture = new T.DepthTexture(w, h, T.FloatType);
    this.ombre = t(w / 2, h / 2, { type: T.UnsignedByteType }); this.a = t(w, h); this.b = t(w, h); this.tot = t(w, h, { type: T.FloatType, minFilter: T.NearestFilter, magFilter: T.LinearFilter });
    this.scale = []; for (let i = 1; i <= 7; i++) this.scale.push(t(w / 2 ** i, h / 2 ** i));
    this.raggiT = t(w / 4, h / 4); this.tele = [this.scena, this.ombre, this.a, this.b, this.tot, this.raggiT, ...this.scale];
    for (const m of [this.mat.ombre, this.mat.aria, this.mat.fuoco, this.mat.colore]) m.uniforms.px.value.set(1 / w, 1 / h);
  }

  stendi(m, dove, pulisci = true) { this.quadro.material = m; this.r.setRenderTarget(dove); const p = this.r.autoClear; this.r.autoClear = pulisci; this.r.render(this.scQ, this.camQ); this.r.autoClear = p; }

  /** Un istante della scena, sommato nel totale con il suo peso. */
  istante(sc, cam, L, peso, k) {
    const M = this.mat, r = this.r; r.setRenderTarget(this.scena); r.autoClear = true; r.render(sc, cam);
    for (const m of [M.ombre, M.aria, M.fuoco]) { m.uniforms.tProf.value = this.scena.depthTexture; m.uniforms.invProj.value.copy(cam.projectionMatrixInverse); m.uniforms.mondoCam.value.copy(cam.matrixWorld); if (m.uniforms.tremo) m.uniforms.tremo.value = k * 5.588; }
    if (L.ombre) { M.ombre.uniforms.proj.value.copy(cam.projectionMatrix); M.ombre.uniforms.raggio.value = L.raggioOmbre; this.stendi(M.ombre, this.ombre); }
    const A = M.aria.uniforms; A.tCol.value = this.scena.texture; A.tOmbre.value = this.ombre.texture; A.forzaOmbre.value = L.ombre;
    A.nebbia.value.copy(L.nebbia); A.nebbiaSole.value.copy(L.nebbiaSole); A.versoSole.value.copy(L.sole).normalize(); A.densita.value = L.densita; A.calo.value = L.calo; A.base.value = L.base; A.tettoAria.value = L.tettoAria;
    this.stendi(M.aria, this.a); let esce = this.a;
    if (L.apre > 0) { const F = M.fuoco.uniforms; F.tCol.value = this.a.texture; F.fuoco.value = L.fuoco; F.apre.value = L.apre * this.h / 888; F.massimo.value = L.sfocaMax * this.h / 888; this.stendi(M.fuoco, this.b); esce = this.b; }
    M.somma.uniforms.tCol.value = esce.texture; M.somma.uniforms.peso.value = peso; this.stendi(M.somma, this.tot, k === 0);
  }

  /** Dopo gli istanti: alone, raggi e colore, sullo schermo (o in «dove»). */
  sviluppa(L, cam, seme, dove = null) {
    const M = this.mat, S = this.scale, G = M.giu.uniforms;
    let da = this.tot; S.forEach((t, i) => { G.tCol.value = da.texture; G.px.value.set(1 / da.width, 1 / da.height); G.soglia.value = i === 0 ? L.soglia : 0; this.stendi(M.giu, t); da = t; });
    for (let i = S.length - 1; i > 0; i--) { const U = M.su.uniforms; U.tCol.value = S[i].texture; U.px.value.set(1 / S[i].width, 1 / S[i].height); U.peso.value = 0.85; this.stendi(M.su, S[i - 1], false); }
    const s = new T.Vector3().copy(cam.position).addScaledVector(new T.Vector3().copy(L.sole).normalize(), 1000).project(cam), dietro = s.z > 1;
    M.raggi.uniforms.tCol.value = S[1].texture; M.raggi.uniforms.sole.value.set(s.x * .5 + .5, s.y * .5 + .5);
    M.raggi.uniforms.forza.value = dietro ? 0 : L.raggi * Math.max(0, 1 - Math.max(Math.abs(s.x), Math.abs(s.y)) / 2.2); this.stendi(M.raggi, this.raggiT);
    const C = M.colore.uniforms; C.tCol.value = this.tot.texture; C.tAlone.value = S[0].texture; C.tRaggi.value = this.raggiT.texture; C.seme.value = seme % 97;
    for (const n of ['esposto', 'alone', 'satura', 'contrasto', 'vigna', 'grana', 'nero', 'lampo', 'sbava']) C[n].value = L[n];
    C.ombra.value.setRGB(...L.ombra); C.luce.value.setRGB(...L.luce); C.tinta.value.setRGB(...L.tinta);
    this.stendi(M.colore, dove);
  }
}

/** Il look di partenza; ogni scena ne cambia qualche voce. */
export const LOOK = () => ({
  ombre: 0.85, raggioOmbre: 0.5, nebbia: new T.Color(0x000000), nebbiaSole: new T.Color(0x000000), sole: new T.Vector3(0, 0.2, -1), densita: 0, calo: 0.01, base: 0, tettoAria: 1,
  apre: 0, fuoco: 6, sfocaMax: 14, soglia: 1.1, raggi: 0, esposto: 1, alone: 0.09, satura: 1.06, contrasto: 1.06, vigna: 0.3, grana: 0.04, nero: 0, lampo: 0, sbava: 0.008,
  ombra: [0, 0, 0], luce: [0, 0, 0], tinta: [1, 1, 1],
});

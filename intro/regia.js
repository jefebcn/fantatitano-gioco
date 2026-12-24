/* La regia: sa quale scena va a ogni fotogramma, la costruisce quando serve e la fa rendere al motore. */
import { INTRO, TAGLI, TOTALE } from './config.js';
import { SCENE } from './scene/elenco.js';
import { Motore } from './motore.js';
import { caricaAttori } from './cose/attori.js';
import { chiudi } from './numeri.js';

export class Regia {
  constructor(tela, { largo = INTRO.largo, alto = INTRO.alto, campioni = 4, base = '../' } = {}) { this.motore = new Motore(tela, { largo, alto, campioni }); this.motore.r.shadowMap.autoUpdate = false; this.base = base; this.pronte = {}; this.comune = {}; }
  async carica() { await document.fonts.load('40px Anton'); const [, l] = await Promise.all([caricaAttori(this.base), (await fetch(this.base + INTRO.file + 'lettere.json')).json()]); this.lettere = l; }
  taglio(f) { return TAGLI.find((t) => f < t.da + t.n) || TAGLI[TAGLI.length - 1]; }
  async scena(nome) { const n = SCENE[nome].come || nome; if (!this.pronte[n]) { const S = await SCENE[n].crea(); this.pronte[n] = await S(this); } return this.pronte[n]; }
  /** Butta via le scene che non servono più: lo stadio e la rupe insieme pesano. */
  libera(tieni = []) { for (const n in this.pronte) if (!tieni.includes(n)) { this.pronte[n].scena?.traverse((o) => { if (o.geometry && !o.userData.comune) o.geometry.dispose(); }); delete this.pronte[n]; } }
  /** Rende il fotogramma f del video, facendo la media di «istanti» momenti dentro il tempo di posa. */
  async disegna(f, { istanti = 1, posa = 0.5 } = {}) {
    f = chiudi(f, 0, TOTALE - 1); const t = this.taglio(f), s = await this.scena(t.nome), M = this.motore; let L, cam;
    const n = istanti;
    for (let k = 0; k < n; k++) {
      let q = f - t.da + (n > 1 ? ((k + .5) / n - .5) * posa : 0);
      // la scia di un fotogramma non passa mai da un'inquadratura all'altra
      for (const c of s.stacchi?.[t.nome] || []) q = f - t.da >= c ? Math.max(q, c) : Math.min(q, c - .01);
      const r = s.posa(chiudi(q, 0, t.n - 1 + .49), t.nome); ({ L, cam } = r); cam.aspect = M.w / M.h;
      if (n > 1) { const a = [[.125, .375], [-.375, .125], [.375, -.125], [-.125, -.375], [.45, .45], [-.45, -.45], [.02, .02], [-.3, .45]][k % 8]; cam.setViewOffset(M.w, M.h, a[0], a[1], M.w, M.h); } else cam.clearViewOffset();
      cam.updateProjectionMatrix(); cam.updateMatrixWorld(true); M.r.shadowMap.needsUpdate = k === 0 && !(r.ombreFerme && this.ombreDi === t.nome); this.ombreDi = t.nome; M.istante(r.scena, cam, L, 1 / n, k);
    }
    M.sviluppa(L, cam, Math.floor(f));
  }
}

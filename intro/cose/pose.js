/* Le pose scritte a mano: versi di braccia e gambe nel riferimento del corpo (x = la sua sinistra, y = alto, z = avanti). */
import { chiavi, chiudi } from '../numeri.js';
export const POSE = {
  attesa: { coscia_l: [.16, -1, .16], gamba_l: [.06, -1, -.16], coscia_r: [-.16, -1, .1], gamba_r: [-.08, -1, -.14], piede_l: [.15, -.35, 1], piede_r: [-.15, -.35, 1], braccio_l: [.55, -.9, -.05], avambraccio_l: [.3, -.75, .55], braccio_r: [-.55, -.9, -.05], avambraccio_r: [-.3, -.75, .55], schiena: [.08, 0, 0], testa: [-.35, 0, 0] },
  petto: { coscia_l: [.2, -1, .42], gamba_l: [.06, -1, -.42], coscia_r: [-.2, -1, .26], gamba_r: [-.08, -1, -.5], piede_l: [.15, -.35, 1], piede_r: [-.15, -.5, 1], braccio_l: [1, -.35, -.45], avambraccio_l: [.75, -.25, .5], braccio_r: [-1, -.35, -.45], avambraccio_r: [-.75, -.25, .5], schiena: [-.42, 0, 0], testa: [.1, 0, 0] },
  coscia: { coscia_l: [.12, -1, .1], gamba_l: [.02, -1, -.14], coscia_r: [-.12, -.12, 1], gamba_r: [-.05, -1, .02], piede_l: [.15, -.35, 1], piede_r: [-.05, -.75, 1], braccio_l: [.95, -.5, .1], avambraccio_l: [.5, -.1, .8], braccio_r: [-.95, -.55, -.35], avambraccio_r: [-.6, -.5, .4], schiena: [.06, -.1, 0], testa: [.38, 0, 0] },
  collo: { coscia_l: [.12, -1, .14], gamba_l: [.02, -1, -.22], coscia_r: [-.1, -.72, .75], gamba_r: [-.02, -.78, .62], piede_l: [.15, -.35, 1], piede_r: [0, .12, 1], braccio_l: [1, -.35, .15], avambraccio_l: [.7, .1, .6], braccio_r: [-.9, -.6, -.4], avambraccio_r: [-.65, -.6, .1], schiena: [.16, -.18, 0], testa: [.42, 0, 0] },
  carica: { coscia_l: [.16, -.8, .62], gamba_l: [.05, -.78, -.62], coscia_r: [-.16, -.86, .5], gamba_r: [-.06, -.8, -.6], piede_l: [.15, -.35, 1], piede_r: [-.15, -.35, 1], braccio_l: [.6, -.7, -.6], avambraccio_l: [.35, -.8, .1], braccio_r: [-.6, -.7, -.6], avambraccio_r: [-.35, -.8, .1], schiena: [.32, 0, 0], testa: [-.55, 0, 0] },
  stacco: { coscia_l: [.1, .25, 1], gamba_l: [.05, -.9, .15], coscia_r: [-.1, -1, -.2], gamba_r: [-.06, -.9, -.6], piede_l: [.05, -.6, 1], piede_r: [-.05, -1, .3], braccio_l: [.9, .5, .3], avambraccio_l: [.7, .8, .2], braccio_r: [-.9, .4, .3], avambraccio_r: [-.7, .8, .2], schiena: [-.15, 0, 0], testa: [.2, 0, 0] },
  forbice: { coscia_l: [.1, .3, 1], gamba_l: [.05, .2, 1], coscia_r: [-.12, -1, .1], gamba_r: [-.06, -.45, -.9], piede_l: [.05, .6, 1], piede_r: [-.05, -1, -.2], braccio_l: [1, .05, -.25], avambraccio_l: [.9, -.1, .3], braccio_r: [-1, -.2, -.4], avambraccio_r: [-.8, -.6, -.2], schiena: [0, .15, 0], testa: [.45, 0, 0] },
  colpo: { coscia_l: [.14, -1, .28], gamba_l: [.04, -.8, -.7], coscia_r: [-.06, .22, 1], gamba_r: [-.02, .3, 1], piede_l: [.05, -.9, .5], piede_r: [0, .75, .9], braccio_l: [1, -.15, -.35], avambraccio_l: [.8, -.6, -.3], braccio_r: [-1, -.3, -.4], avambraccio_r: [-.7, -.75, -.3], schiena: [.22, -.12, 0], testa: [.55, 0, 0] },
  caduta: { coscia_l: [.2, -.6, .8], gamba_l: [.08, -.9, -.2], coscia_r: [-.16, -.35, 1], gamba_r: [-.05, -.75, .5], piede_l: [.05, -.6, .8], piede_r: [0, -.1, 1], braccio_l: [.75, -.6, -.75], avambraccio_l: [.4, -.55, -.85], braccio_r: [-.75, -.6, -.75], avambraccio_r: [-.4, -.55, -.85], schiena: [.4, 0, 0], testa: [.6, 0, 0] },
  atterra: { coscia_l: [.24, .1, 1], gamba_l: [.1, -1, .25], coscia_r: [-.2, .2, 1], gamba_r: [-.06, -.9, .45], piede_l: [.1, -.6, .8], piede_r: [-.1, -.4, 1], braccio_l: [.9, -.65, -.4], avambraccio_l: [.6, -.7, -.3], braccio_r: [-.9, -.65, -.4], avambraccio_r: [-.6, -.7, -.3], schiena: [.45, 0, 0], testa: [.6, 0, 0] },
};
const NOMI = Object.keys(POSE.attesa);
/** Posa al tempo t fra i punti [[t, nome], ...]. */
export function posaFra(punti, t) { const o = {}; for (const n of NOMI) o[n] = chiavi(punti.map(([k, p]) => [k, POSE[p][n]]), t); return o; }

/** La rovesciata: u = secondi dal colpo (0 = il piede tocca il pallone). «suolo» è l'altezza del terreno sotto di lui. */
export const ROVESCIATA = [[-.75, 'attesa'], [-.5, 'carica'], [-.3, 'stacco'], [-.12, 'forbice'], [0, 'colpo'], [.16, 'colpo'], [.36, 'caduta'], [.52, 'atterra'], [2, 'atterra']];
export function rovesciata(a, u, suolo = 0) {
  a.dirigi(posaFra(ROVESCIATA, u));
  const giu = chiavi([[-.75, .02], [-.5, .10], [-.3, -.42], [-.12, -1.12], [0, -1.62], [.16, -1.86], [.36, -1.62], [.52, -1.36], [.8, -1.2]], u), y = chiavi([[-.75, .92], [-.5, .74], [-.3, 1.08], [-.12, 1.32], [0, 1.36], [.16, 1.2], [.36, .66], [.52, .2], [.6, .16], [.8, .17]], u), z = chiavi([[-.5, 0], [0, -.28], [.52, -.62], [.7, -.66]], u);
  a.perno.rotation.x = giu; a.perno.position.set(0, suolo + y, z); a.aggiorna(); return a;
}
/** Quanto manca al colpo, tenendo ferma l'aria per un attimo: rallenta senza mai accelerare. */
export const attimo = (f, colpo, fps) => chiudi((f - colpo) / fps, -9, 9);

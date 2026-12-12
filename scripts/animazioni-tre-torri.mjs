// Prepara public/tre-torri/animazioni/colpi.json: i colpi e le esultanze dei personaggi di Tre Torri, presi dalla libreria della
// partita di calcio (public/anim.js e public/anim-gf.js, già sullo scheletro di modelli/calciatore.glb) e portati
// sullo scheletro da 24 ossa dei personaggi di Tre Torri.
// Uso: node scripts/animazioni-tre-torri.mjs
//
// Come in scripts/animazioni.mjs, le tracce non si copiano: i due scheletri hanno nomi, assi e pose di riposo
// diversi. Per ogni fotogramma si legge di quanto ogni osso del calciatore è ruotato NEL MONDO rispetto alla sua
// posa a T e si applica la stessa rotazione all'osso corrispondente di Tre Torri, partendo dalla posa di riferimento
// che sta nei file delle sue clip (public/tre-torri/animazioni/fermo.glb, braccia basse). Braccia, gambe e piedi
// hanno pose di riferimento diverse nei due scheletri: per loro si corregge prima la differenza di direzione.
import * as T from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { readFileSync, writeFileSync } from 'node:fs';

// nome in Tre Torri: [clip della libreria, secondi dall'inizio al contatto se la libreria non lo dice]
const CLIP = {
  destro: ['calcia_fermo'],
  sinistro: ['calcia_fermo_sx'],
  piatto: ['passa_fermo'],
  lancio: ['lancia_fermo'],
  testa: ['testa_fermo'],
  testa_salto: ['testa_salto'],
  contrasto: ['contrasto_fermo'],
  rimessa: ['rimessa'],
  rinvio: ['rinvio', 0.73],
};
// Le esultanze di chi vince la partita: nome in Tre Torri -> [clip della libreria, quanti secondi tenerne]. Non hanno
// un contatto. Si tagliano perché la festa dura poco, e si tiene un fotogramma ogni `FESTA_OGNI`, visto che il gioco
// riempie i passaggi: le clip lunghe peserebbero sul file. Pugno e tifo della libreria nei primi tre secondi stanno quasi
// fermi e dall'alto non si legge la festa: per questo non ci sono.
const FESTA_OGNI = 2;
const ESULTANZE = {
  vittoria: ['vittoria', 4],
  ginocchio: ['ginocchio', 2.8],
  applauso: ['applauso', 1.2],
  saltello: ['esulta', 1.03],
};
// osso del calciatore -> osso di Tre Torri (lì la schiena si conta dall'alto: Spine02 è il pezzo più basso)
const OSSA = { pelvis: 'Hips', spine_01: 'Spine02', spine_02: 'Spine01', spine_03: 'Spine', neck_01: 'neck', Head: 'Head',
  clavicle_l: 'LeftShoulder', upperarm_l: 'LeftArm', lowerarm_l: 'LeftForeArm', hand_l: 'LeftHand',
  clavicle_r: 'RightShoulder', upperarm_r: 'RightArm', lowerarm_r: 'RightForeArm', hand_r: 'RightHand',
  thigh_l: 'LeftUpLeg', calf_l: 'LeftLeg', foot_l: 'LeftFoot', ball_l: 'LeftToeBase',
  thigh_r: 'RightUpLeg', calf_r: 'RightLeg', foot_r: 'RightFoot', ball_r: 'RightToeBase' };
// ossa lunghe: l'osso figlio dice dove puntano, e la differenza tra le due pose di riferimento si corregge
const FIGLIO = { upperarm: 'lowerarm', lowerarm: 'hand', thigh: 'calf', calf: 'foot', foot: 'ball' };
// mani e punte dei piedi non hanno un figlio: prendono la correzione dell'osso che le porta
const COME = { hand: 'lowerarm', ball: 'foot' };

const ab = (f) => { const b = readFileSync(f); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength); };
const leggi = (f, nome) => { const w = {}; new Function('window', readFileSync(f, 'utf8'))(w); return w[nome]; };
const mondoQ = (o) => o.getWorldQuaternion(new T.Quaternion()), mondoP = (o) => o.getWorldPosition(new T.Vector3());

const A = leggi('public/anim.js', 'ANIMS'), GF = leggi('public/anim-gf.js', 'ANIMS_GF');
if (GF.ossa.join() !== A.ossa.join()) throw new Error('le due librerie non hanno le stesse ossa');
const SRC = A.ossa, B = SRC.length;

// il calciatore, nella sua posa a T
const src = (await new GLTFLoader().parseAsync(ab('modelli/calciatore.glb'), '')).scene; src.updateMatrixWorld(true);
const sb = {}; src.traverse((o) => { if (o.isBone) sb[o.name] = o; });
// lo scheletro di Tre Torri: nei file delle clip non ci sono ossa vere, solo i nodi con gli stessi nomi
const tgt = (await new GLTFLoader().parseAsync(ab('public/tre-torri/animazioni/fermo.glb'), '')).scene; tgt.updateMatrixWorld(true);
const tb = {}; tgt.traverse((o) => { if (o.name && !tb[o.name]) tb[o.name] = o; });
for (const s of SRC) { if (!sb[s]) throw new Error(`nel calciatore manca ${s}`); if (!tb[OSSA[s]]) throw new Error(`in Tre Torri manca ${OSSA[s]}`); }

const lato = (s) => (/_[lr]$/.test(s) ? s.slice(-2) : ''), base = (s) => s.replace(/_[lr]$/, '');
const sRiposo = SRC.map((s) => mondoQ(sb[s]).invert()), tRiposo = SRC.map((s) => mondoQ(tb[OSSA[s]]));
const tPadre = SRC.map((s) => { const p = tb[OSSA[s]].parent, k = SRC.findIndex((x) => OSSA[x] === p.name); return k >= 0 ? k : mondoQ(p); });
const corr = SRC.map((s) => {
  const chi = COME[base(s)] ? COME[base(s)] + lato(s) : s, figlio = FIGLIO[base(chi)];
  if (!figlio) return new T.Quaternion();
  const f = figlio + lato(chi);
  const vs = mondoP(sb[f]).sub(mondoP(sb[chi])).normalize(), vt = mondoP(tb[OSSA[f]]).sub(mondoP(tb[OSSA[chi]])).normalize();
  return new T.Quaternion().setFromUnitVectors(vt, vs);
});
// i padri prima dei figli
const ordine = SRC.map((_, k) => k).sort((a, b) => { const prof = (k) => { let n = 0; while (typeof tPadre[k] === 'number') { k = tPadre[k]; n++; } return n; }; return prof(a) - prof(b); });

/* L'altezza del bacino: la parte che dipende dalle gambe (quanto sono piegate) si riporta in proporzione alla
   lunghezza delle gambe di Tre Torri, più corte; caviglia e distanza tra bacino e anca sono quelle dello scheletro. */
const misura = (o, anca, ginocchio, caviglia) => ({ caviglia: mondoP(o[caviglia]).y, gamba: mondoP(o[anca]).distanceTo(mondoP(o[ginocchio])) + mondoP(o[ginocchio]).distanceTo(mondoP(o[caviglia])) });
const ms = misura(sb, 'thigh_l', 'calf_l', 'foot_l'), mt = misura(tb, 'LeftUpLeg', 'LeftLeg', 'LeftFoot');
const sAnca = mondoP(sb.pelvis).y - mondoP(sb.thigh_l).y, tAnca = mondoP(tb.Hips).y - mondoP(tb.LeftUpLeg).y;
const tBacino = mondoP(tb.Hips), tRadice = tb.Hips.parent;

const out = { fps: A.fps, ossa: SRC.map((s) => OSSA[s]), clip: {} };
const tutte = [...Object.entries(CLIP).map(([nome, [da, tocco]]) => [nome, da, tocco, false, 0]),
  ...Object.entries(ESULTANZE).map(([nome, [da, secondi]]) => [nome, da, null, true, secondi])];
for (const [nome, da, tocco, festa, secondi] of tutte) {
  // le esultanze si prendono dalla libreria Mixamo, i colpi prima da quella di GameplayFootball
  const c = festa ? A.clip[da] : GF.clip[da] || A.clip[da], info = (!festa && GF.info && GF.info[da]) || {};
  if (!c) throw new Error(`clip non trovata: ${da}`);
  const passo = festa ? FESTA_OGNI : 1, n = festa ? Math.floor((Math.min(c.n, Math.round(secondi * A.fps)) - 1) / passo) + 1 : c.n;
  const p = [], q = [], prima = SRC.map(() => null);
  for (let j = 0; j < n; j++) {
    const i = j * passo;
    sb[A.bacino].position.set(c.p[i * 3] / 10000, c.p[i * 3 + 1] / 10000, c.p[i * 3 + 2] / 10000);
    SRC.forEach((s, n) => sb[s].quaternion.set(c.q[(i * B + n) * 4] / 10000, c.q[(i * B + n) * 4 + 1] / 10000, c.q[(i * B + n) * 4 + 2] / 10000, c.q[(i * B + n) * 4 + 3] / 10000).normalize());
    src.updateMatrixWorld(true);
    // rotazione nel mondo dell'osso di Tre Torri: quella del calciatore rispetto alla posa a T, sopra la posa di riferimento corretta
    const W = SRC.map((s, k) => mondoQ(sb[s]).multiply(sRiposo[k]).multiply(corr[k]).multiply(tRiposo[k]));
    const locali = [];
    for (const k of ordine) {
      const padre = typeof tPadre[k] === 'number' ? W[tPadre[k]] : tPadre[k], l = padre.clone().invert().multiply(W[k]).normalize();
      let v = [l.x, l.y, l.z, l.w];
      // stesso emisfero del fotogramma prima, se no tra un fotogramma e l'altro l'osso fa il giro lungo
      if (prima[k] && prima[k][0] * v[0] + prima[k][1] * v[1] + prima[k][2] * v[2] + prima[k][3] * v[3] < 0) v = v.map((x) => -x);
      prima[k] = v; locali[k] = v;
    }
    for (const v of locali) for (const x of v) { if (!Number.isFinite(x)) throw new Error(`${da}: rotazione non valida`); q.push(Math.round(x * 10000)); }
    const y = mt.caviglia + (mondoP(sb[A.bacino]).y - ms.caviglia - sAnca) * (mt.gamba / ms.gamba) + tAnca;
    const loc = tRadice.worldToLocal(new T.Vector3(tBacino.x, y, tBacino.z));
    p.push(Math.round(loc.x * 100), Math.round(loc.y * 100), Math.round(loc.z * 100));
  }
  const contatto = festa ? null : info.tocco != null ? info.tocco : tocco;
  if (contatto == null && !festa) throw new Error(`${nome}: manca il momento del contatto`);
  out.clip[nome] = { n, tocco: contatto, p, q, ...(passo > 1 ? { fps: A.fps / passo } : {}) };
  console.log(nome.padEnd(12), da.padEnd(18), n, 'fotogrammi,', festa ? 'esultanza' : `contatto a ${contatto} s`);
}
const testo = JSON.stringify(out);
writeFileSync('public/tre-torri/animazioni/colpi.json', testo);
console.log('public/tre-torri/animazioni/colpi.json', Math.round(testo.length / 1024), 'KB');

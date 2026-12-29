/* La vista 3D di Tre Torri. Legge lo stato della simulazione e non lo cambia mai: le posizioni arrivano già mediate fra
   due passi (pos), gli eventi dei passi appena fatti fanno partire animazioni ed effetti.
   Il giocatore che guarda è sempre il lato 0, in basso. */
import * as T from 'three';
import { CAMPO, TORRI, VISTA, CARTE, AZIONI, FIGURINE, PASSI_SECONDO, ENTRATA } from '../sim/config.js';
import { montaArena, creaTorre, macerie, semi, crepe, X, Z } from './arena.js';
import { creaFigura, anima, gesto, haGesto, colpito, posaDi, anticipo, festeggia, atterra, lascia } from './personaggi.js';
import { tondoSfumato, svanisciFigurina, apriPorta, natoFigurina, inseguiPosto } from './figurine.js';

const COLORI = [VISTA.mio, VISTA.suo];

// Un pallone bianco con macchie scure.
function creaPallone() {
  const c = document.createElement('canvas'); c.width = 64; c.height = 32;
  const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, 64, 32); g.fillStyle = '#1b1b22';
  for (let i = 0; i < 6; i++) { g.beginPath(); g.arc(i * 11 + 5, i % 2 ? 9 : 23, 4.5, 0, Math.PI * 2); g.fill(); }
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace;
  const m = new T.Mesh(new T.SphereGeometry(0.2, 14, 10), new T.MeshStandardMaterial({ map: t, roughness: 0.5 }));
  m.castShadow = true;
  return m;
}

export function creaVista(tela) {
  const renderer = new T.WebGLRenderer({ canvas: tela, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
  renderer.outputColorSpace = T.SRGBColorSpace;
  // Serve per tenere, delle rocce ai lati del fossato, solo la fetta fuori dal campo.
  renderer.localClippingEnabled = true;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFSoftShadowMap;
  const scena = new T.Scene();
  scena.background = new T.Color('#101016');
  const camera = new T.PerspectiveCamera(VISTA.apertura, 1, 1, 220);
  const LU = VISTA.luci;
  scena.add(new T.HemisphereLight(LU.cielo, LU.terra, LU.forza));
  const sole = new T.DirectionalLight(LU.sole, LU.soleForza);
  sole.position.set(...LU.da);
  sole.castShadow = true; sole.shadow.mapSize.set(VISTA.ombre, VISTA.ombre);
  Object.assign(sole.shadow.camera, { left: -16, right: 16, top: 21, bottom: -21, near: 1, far: 70 });
  sole.shadow.bias = -0.0004; sole.shadow.normalBias = 0.03;
  scena.add(sole, sole.target);
  // nella partita c'è anche il paesaggio del Monte Titano attorno al campo
  const arenaViva = montaArena(scena, COLORI, { conPaesaggio: true });

  // Segni sul prato: la zona dove si può schierare, il mirino, gli anelli degli effetti.
  const piatto = (w, h, colore, opacita) => {
    const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: colore, transparent: true, opacity: opacita, depthWrite: false }));
    m.rotation.x = -Math.PI / 2; m.visible = false; scena.add(m); return m;
  };
  /* La parte vietata, una metà per lato: un velo rosso lungo un'unità e un bordo, stirati e spostati a ogni
     fotogramma fin dove arriva il divieto in quella metà. */
  const V = VISTA.vietata, sacca = CAMPO.avanzaDopoTorre + CAMPO.crestaA - CAMPO.crestaDa;
  const vietata = CAMPO.varchi.map(() => ({ velo: piatto(CAMPO.largo / 2000, 1, V.colore, V.velo), bordo: piatto(CAMPO.largo / 2000, V.bordo, V.colore, V.bordoVelo) }));
  const mirino = new T.Mesh(new T.RingGeometry(0.9, 1, 48), new T.MeshBasicMaterial({ color: '#fff', transparent: true, opacity: 0.9, depthWrite: false }));
  mirino.rotation.x = -Math.PI / 2; mirino.visible = false; scena.add(mirino);

  const effetti = [];
  let fantasma = null;
  const anello = (colore, r, durata, x, z, ora) => {
    const m = new T.Mesh(new T.RingGeometry(r * 0.8, r, 40), new T.MeshBasicMaterial({ color: colore, transparent: true, opacity: 0.85, depthWrite: false }));
    m.rotation.x = -Math.PI / 2; m.position.set(x, 0.06, z); scena.add(m);
    effetti.push({ m, da: ora, durata });
  };

  /* L'area di una carta azione (VISTA.aree): disco pieno e bordo acceso, grande quanto l'area vera. «resta» si può dare
     a parte (il punto della Rovesciata resta finché il pallone non arriva). */
  const AR = VISTA.aree, aree = [];
  const area = (A, colore, r, x, z, ora, resta = A.resta) => {
    const g = new T.Group();
    const vedi = (o) => new T.MeshBasicMaterial({ color: colore, transparent: true, opacity: o, depthWrite: false });
    const disco = new T.Mesh(new T.CircleGeometry(r, 48), vedi(A.disco)), bordo = new T.Mesh(new T.RingGeometry(r * (1 - AR.bordoLargo), r, 48), vedi(A.bordo));
    g.add(disco, bordo); g.rotation.x = -Math.PI / 2; g.position.set(x, 0.07, z); scena.add(g);
    aree.push({ g, disco, bordo, A, da: ora, resta });
  };

  /* Le scintille dell'impatto: pochi pezzetti chiari che schizzano dal punto colpito e ricadono. Sono sempre gli
     stessi, rimessi in giro a ogni colpo; le direzioni vengono da un generatore suo, che non tocca la partita. */
  const SC = VISTA.scintille, scintille = [], ferme = [], casoScintille = semi(5519);
  const formaScintilla = new T.OctahedronGeometry(SC.grande), coloreScintilla = new T.MeshBasicMaterial({ color: SC.colore });
  function schizza(x, y, z, ora) {
    for (let i = 0; i < SC.quante; i++) {
      const m = ferme.pop() || (() => { const n = new T.Mesh(formaScintilla, coloreScintilla); scena.add(n); return n; })();
      const giro = casoScintille() * Math.PI * 2, su = 0.4 + casoScintille() * 0.6, v = SC.veloci * (0.6 + casoScintille() * 0.4);
      m.visible = true;
      scintille.push({ m, da: ora, x, y, z, vx: Math.cos(giro) * v, vy: su * v, vz: Math.sin(giro) * v });
    }
  }

  /* I coriandoli della festa: rettangolini del colore di chi vince e dei colori della festa, che scendono ondeggiando e
     girando su sé stessi. Si fanno una volta sola, alla prima festa, e poi si rimettono in alto. */
  const CO = VISTA.festa.coriandoli, coriandoli = [], casoCoriandoli = semi(7741);
  let festaDa = null, festaColore = null;
  function lanciaCoriandoli(ora) {
    const colori = [festaColore, ...CO.colori];
    if (!coriandoli.length) {
      const forma = new T.PlaneGeometry(CO.grande, CO.grande * 0.6);
      for (let i = 0; i < CO.quanti; i++) {
        const m = new T.Mesh(forma, new T.MeshBasicMaterial({ side: T.DoubleSide }));
        scena.add(m); coriandoli.push({ m });
      }
    }
    for (const c of coriandoli) {
      const caso = casoCoriandoli;
      c.m.material.color.set(colori[Math.floor(caso() * colori.length)]);
      Object.assign(c, { da: ora + caso() * CO.entro, x: X(caso() * CAMPO.largo), z: Z(caso() * CAMPO.lungo), y: CO.alto * (0.8 + caso() * 0.4),
        fase: caso() * Math.PI * 2, giro: 2 + caso() * 4 });
      c.m.visible = false;
    }
  }

  /* La torre che cade (VISTA.momenti.crollo): un lampo, blocchi di pietra che saltano e ricadono, nuvole di polvere che si
     allargano, e lo schermo che trema. I pezzi si fanno al primo crollo e poi si riusano. */
  const CR = VISTA.momenti.crollo, crolli = [], casoCrollo = semi(9127), blocco = new T.BoxGeometry(1, 1, 1);
  const pietre = ['#D8C5A6', '#B99C74', '#8D7F6A'].map((c) => new T.MeshStandardMaterial({ color: c, roughness: 0.9 }));
  const daCrollo = { pezzi: [], nuvole: [] }, tinte = {};
  let polvere = null, tremaDa = -9;
  const tra2 = ([a, b]) => a + casoCrollo() * (b - a);
  function crolla(x, z, largo, colore, ora) {
    polvere ||= tondoSfumato(false);
    const squadra = (tinte[colore] ||= new T.MeshStandardMaterial({ color: colore, roughness: 0.8 })), P = CR.pezzi, F = CR.fumo;
    for (let i = 0; i < P.quanti; i++) {
      const m = daCrollo.pezzi.pop() || (() => { const n = new T.Mesh(blocco, pietre[0]); n.castShadow = true; scena.add(n); return n; })();
      m.material = i % 5 === 0 ? squadra : pietre[i % pietre.length]; m.visible = true;
      const giro = casoCrollo() * Math.PI * 2, v = P.veloci * (0.35 + casoCrollo() * 0.65), r = casoCrollo() * largo * 0.4;
      crolli.push({ m, tipo: 'pezzi', da: ora, dura: P.dura * (0.7 + casoCrollo() * 0.3), g: tra2(P.grandi), x: x + Math.cos(giro) * r, y: 0.4 + casoCrollo() * 3, z: z + Math.sin(giro) * r,
        vx: Math.cos(giro) * v, vy: P.su * (0.45 + casoCrollo() * 0.55), vz: Math.sin(giro) * v, rx: casoCrollo() * 9 - 4.5, ry: casoCrollo() * 9 - 4.5 });
    }
    for (let i = 0; i < F.quanti + 1; i++) {
      const m = daCrollo.nuvole.pop() || (() => { const n = new T.Sprite(new T.SpriteMaterial({ map: polvere, transparent: true, depthWrite: false })); scena.add(n); return n; })();
      const lampo = i === F.quanti, giro = (i / F.quanti) * Math.PI * 2 + casoCrollo(), r = lampo ? 0 : largo * (0.2 + casoCrollo() * 0.35);
      m.visible = true; m.material.color.set(lampo ? '#FFFFFF' : F.colore);
      crolli.push({ m, tipo: 'nuvole', lampo, da: ora, dura: lampo ? CR.lampo : F.dura * (0.7 + casoCrollo() * 0.3), g: lampo ? largo * 2.4 : F.grande * (0.8 + casoCrollo() * 0.5),
        x: x + Math.cos(giro) * r, y: lampo ? 1.8 : 0.5 + casoCrollo() * 1.8, z: z + Math.sin(giro) * r, vx: Math.cos(giro) * 1.3, vy: 0.8, vz: Math.sin(giro) * 1.3 });
    }
    tremaDa = ora;
  }
  function muoviCrolli(ora) {
    const P = CR.pezzi, F = CR.fumo;
    for (let i = crolli.length - 1; i >= 0; i--) {
      const c = crolli[i], t = ora - c.da, k = t / c.dura;
      if (k >= 1) { c.m.visible = false; daCrollo[c.tipo].push(c.m); crolli.splice(i, 1); continue; }
      if (c.tipo === 'pezzi') {
        c.m.position.set(c.x + c.vx * t, Math.max(c.g * 0.4, c.y + c.vy * t - P.peso * t * t / 2), c.z + c.vz * t);
        c.m.rotation.set(c.rx * t, c.ry * t, 0); c.m.scale.setScalar(c.g * Math.min(1, (1 - k) * 3));
      } else {
        const fr = 1 - (1 - k) ** 2;
        c.m.position.set(c.x + c.vx * fr, c.y + c.vy * fr, c.z + c.vz * fr);
        c.m.scale.setScalar(c.lampo ? c.g : c.g * (1 + (F.cresce - 1) * fr)); c.m.material.opacity = 0.95 * (1 - k);
      }
    }
    // il tremito sposta l'inquadratura: barre e scritte, che la seguono, tremano insieme al campo
    const k = 1 - (ora - tremaDa) / CR.trema.dura;
    if (k > 0 && k <= 1) {
      const f = CR.trema.forza * k * larghezza / 18;
      camera.setViewOffset(larghezza, altezza, Math.sin(ora * 97) * f, Math.cos(ora * 83) * f, larghezza, altezza);
    } else if (camera.view && camera.view.enabled) camera.clearViewOffset();
  }

  const torri = new Map(), figure = new Map(), uscite = [], palloni = [], deposito = [], cadute = new Map(), lampi = [];
  const pallone = () => deposito.pop() || (() => { const p = creaPallone(); scena.add(p); return p; })();
  function calcia(a, b, ora, durata, alto) {
    const p = pallone(); p.visible = true;
    palloni.push({ p, a, b, da: ora, durata, alto });
  }

  let larghezza = 1, altezza = 1;
  /* Inquadra il campo nella fascia tra la barra in alto (alto pixel) e il pannello delle carte (basso pixel). */
  function inquadra(w, h, alto = 0, basso = 0) {
    larghezza = w; altezza = h;
    camera.clearViewOffset();
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    const a = (VISTA.angolo * Math.PI) / 180, dir = new T.Vector3(0, Math.sin(a), Math.cos(a));
    const sopra = 1 - (2 * alto) / h, sotto = -1 + (2 * basso) / h;
    const m = VISTA.margine, l = CAMPO.largo / 2000, lu = CAMPO.lungo / 2000, punti = [];
    for (const x of [-l - m, l + m]) for (const z of [-lu - m, lu + m]) punti.push(new T.Vector3(x, 0, z));
    // La barra della Guaita lontana deve restare sotto la fascia in alto.
    punti.push(new T.Vector3(0, VISTA.torri.guaita * VISTA.torri.cima + VISTA.sopraTorre + 1, Z(CAMPO.lungo - TORRI.guaita.y)));
    const centro = new T.Vector3();
    const prova = (dist) => {
      camera.position.copy(centro).addScaledVector(dir, dist); camera.lookAt(centro); camera.updateMatrixWorld(); camera.updateProjectionMatrix();
      let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
      for (const p of punti) { const q = p.clone().project(camera); x0 = Math.min(x0, q.x); x1 = Math.max(x1, q.x); y0 = Math.min(y0, q.y); y1 = Math.max(y1, q.y); }
      return { x0, x1, y0, y1 };
    };
    let d = 40;
    for (let giro = 0; giro < 8; giro++) {
      let lo = 5, hi = 2000;
      for (let i = 0; i < 30; i++) {
        const mid = (lo + hi) / 2, b = prova(mid);
        if (b.x0 < -1 || b.x1 > 1 || b.y1 - b.y0 > sopra - sotto) lo = mid; else hi = mid;
      }
      d = hi;
      const b = prova(d);
      // Lo spazio che avanza va sotto il campo, dove sta la piazza in festa, per la parte detta in VISTA.contorno.sotto.
      const meta = (sopra + sotto) / 2 + (VISTA.contorno.sotto * (sopra - sotto - (b.y1 - b.y0))) / 2;
      centro.z -= ((b.y0 + b.y1) / 2 - meta) * (CAMPO.lungo / 1000 / Math.max(0.1, b.y1 - b.y0));
    }
    /* Le misure prese dalla foto del genere (VISTA.inquadratura): il campo largo una parte fissa dello schermo e il
       centro del fiume a una quota fissa. Si usano solo se tutto il campo, con la barra della Guaita lontana, sta
       ancora tra la barra in alto e le carte; se no (schermo largo, tablet) resta l'inquadratura di prima. */
    const I = VISTA.inquadratura, fiume = new T.Vector3(0, 0, 0), bordoL = new T.Vector3(l, 0, 0);
    const salvo = { centro: centro.clone(), d };
    const larga = (dist) => { prova(dist); return bordoL.clone().project(camera).x; };
    centro.set(0, 0, 0);
    let dI = d;
    for (let giro = 0; giro < 4; giro++) {
      let lo = 5, hi = 2000;
      for (let i = 0; i < 30; i++) { const mid = (lo + hi) / 2; if (larga(mid) > I.largo) lo = mid; else hi = mid; }
      dI = hi; prova(dI);
      // si sposta il punto guardato finché il centro del fiume cade alla quota della foto
      const y = fiume.clone().project(camera).y, voluto = 1 - 2 * I.fiume;
      const bv = prova(dI);
      centro.z -= (y - voluto) * (CAMPO.lungo / 1000 / Math.max(0.1, bv.y1 - bv.y0));
    }
    const b = prova(dI), campo = [];
    for (const x of [-l, l]) for (const z of [-lu, lu]) campo.push(new T.Vector3(x, 0, z));
    const sta = punti.every((p) => { const q = p.clone().project(camera); return q.y <= sopra && q.y >= sotto; }) && b.y1 <= sopra;
    if (sta && campo.every((p) => p.clone().project(camera).y >= sotto)) d = dI;
    else { centro.copy(salvo.centro); d = salvo.d; }
    // con l'apertura stretta la telecamera sta lontana: si vede fino a VISTA.profondita caselle oltre il centro del campo
    camera.far = d + VISTA.profondita;
    prova(d);
  }

  // Da un punto del campo (millesimi) e una quota (caselle) ai pixel dello schermo.
  const proietta = (x, y, h = 0) => {
    const v = new T.Vector3(X(x), h, Z(y)).project(camera);
    return [(v.x + 1) / 2 * larghezza, (1 - v.y) / 2 * altezza];
  };
  /* Sopra la testa di una figurina a terra, in pixel dello schermo: dai piedi si sale lungo il verso «in su» della
     telecamera, come sta dritta l'immagine. null per chi non è una figurina a terra. */
  const suSchermo = new T.Vector3(), punta = new T.Vector3();
  const testa = (id) => {
    const f = figure.get(id);
    if (!f || f.tipo !== 'figurina' || f.vola) return null;
    suSchermo.setFromMatrixColumn(camera.matrixWorld, 1);
    punta.copy(f.radice.position).addScaledVector(suSchermo, f.statura * (f.porta != null ? FIGURINE.porta.barra : VISTA.sopraTesta)).project(camera);
    return [(punta.x + 1) / 2 * larghezza, (1 - punta.y) / 2 * altezza];
  };
  const raggio = new T.Raycaster(), piano = new T.Plane(new T.Vector3(0, 1, 0), 0), punto = new T.Vector3();
  // Dal punto dello schermo al punto del campo sotto il dito, in millesimi di casella.
  const suCampo = (px, py) => {
    raggio.setFromCamera(new T.Vector2((px / larghezza) * 2 - 1, -(py / altezza) * 2 + 1), camera);
    if (!raggio.ray.intersectPlane(piano, punto)) return null;
    return [Math.round((punto.x + CAMPO.largo / 2000) * 1000), Math.round((punto.z + CAMPO.lungo / 2000) * 1000)];
  };

  const guarda = (o, dx, dz, k) => {
    if (dx * dx + dz * dz < 1e-8) return;
    let d = Math.atan2(dx, dz) - o.rotation.y;
    d = Math.atan2(Math.sin(d), Math.cos(d));
    o.rotation.y += d * k;
  };

  /* Una torre: il suo gruppo, la cima, i materiali che si accendono quando è colpita (con la loro luce di prima) e
     le crepe sulla facciata verso la telecamera, che si vedono quando la vita scende sotto VISTA.torreColpita.crepe. */
  function nuovaTorre(t) {
    const { gruppo, cima, materiali } = creaTorre(t.nome, COLORI[t.lato]);
    gruppo.position.set(X(t.x), 0, Z(t.y));
    if (t.lato === 1) gruppo.rotation.y = Math.PI;
    scena.add(gruppo);
    const C = VISTA.torreColpita, largo = VISTA.torri.larghe[t.nome];
    const crepa = new T.Sprite(new T.SpriteMaterial({ map: crepe(), transparent: true, depthWrite: false }));
    // girata la torre (quelle dell'avversario), la facciata verso chi guarda sta dall'altra parte del gruppo
    crepa.scale.set(largo * C.larghe * (t.id % 2 ? 1 : -1), cima * C.alte, 1);
    crepa.position.set(0, cima * 0.5, (t.lato === 1 ? -1 : 1) * largo * 0.58);
    crepa.visible = false; gruppo.add(crepa);
    torri.set(t.id, { gruppo, cima, viva: true, crepa, casa: gruppo.position.clone(), colpita: -1,
      materiali: materiali.map((m) => ({ m, luce: m.emissive.clone(), forza: m.emissiveIntensity })) });
  }

  // La torre colpita adesso: lampo bianco e tremito, che si spengono da soli in VISTA.torreColpita.lampo secondi.
  function scuotiTorre(v, ora) {
    const C = VISTA.torreColpita, k = Math.max(0, 1 - (ora - v.colpita) / C.lampo);
    for (const x of v.materiali) {
      if (k > 0) { x.m.emissive.set('#FFFFFF'); x.m.emissiveIntensity = k * C.forza; } else { x.m.emissive.copy(x.luce); x.m.emissiveIntensity = x.forza; }
    }
    v.gruppo.position.set(v.casa.x + Math.sin(ora * 140) * C.trema * k, 0, v.casa.z + Math.cos(ora * 110) * C.trema * k * 0.5);
  }

  /* Il gesto di un colpo sul punto x, y: chi ha la carica entra in scivolata al primo colpo; il portiere si tuffa
     su chi gli arriva addosso, ma solo al primo colpo che gli dà (poi respinge di piede: un corpo disteso a ogni
     colpo non si capisce); per il resto ognuno alterna i suoi colpi (VISTA.colpi), e chi non ne ha tira. colpi:
     quanti ne ha dati in tutto, suQuesto: quanti a questo bersaglio, contando quello che sta per dare. */
  function sceltaGesto(f, x, y, colpi, suQuesto) {
    const c = CARTE[f.carta];
    // Chi vola ha il suo colpo, fatto con la posa di volo.
    if (haGesto(f, 'volo')) return 'volo';
    if (c.tratto === 'carica' && colpi === 1 && haGesto(f, 'scivolata')) return 'scivolata';
    const vicino = Math.hypot(X(x) - f.radice.position.x, Z(y) - f.radice.position.z) < VISTA.tuffoEntro;
    if (c.classe === 'portiere' && vicino && suQuesto === 1 && haGesto(f, 'tuffo')) return 'tuffo';
    const lista = VISTA.colpi.diCarta[f.carta] || VISTA.colpi.diClasse[c.classe], nome = lista && lista[(colpi - 1) % lista.length];
    return nome && haGesto(f, nome) ? nome : 'tiro';
  }

  function nuovaFigura(u) {
    const fisso = u.tipo === 'struttura';
    const f = creaFigura(u.carta, COLORI[u.lato], u.tipo === 'aria', true, fisso, u.lato === 1);
    f.radice.rotation.y = u.lato === 0 ? Math.PI : 0;
    // L'anello sotto l'unità, del colore della squadra.
    const r = u.raggio / 1000;
    // Bordo netto e dentro un disco pieno più leggero: di chi è l'unità si capisce anche quando il corpo copre il bordo.
    const a = new T.Group();
    a.add(new T.Mesh(new T.RingGeometry(r * 0.8, r * 1.05, 32), new T.MeshBasicMaterial({ color: COLORI[u.lato], transparent: true, opacity: 0.95, depthWrite: false })));
    if (VISTA.anelloPieno > 0) a.add(new T.Mesh(new T.CircleGeometry(r * 0.8, 32), new T.MeshBasicMaterial({ color: COLORI[u.lato], transparent: true, opacity: VISTA.anelloPieno, depthWrite: false })));
    a.rotation.x = -Math.PI / 2; a.position.y = 0.05; scena.add(a);
    f.anello = a;
    if (u.tipo === 'aria') {
      // Chi vola ha a terra una macchia scura e morbida, dritta sotto di lui: più è lontana dal corpo, più si capisce che è in alto.
      const O = VISTA.ombraVolo, S = VISTA.statura * (CARTE[u.carta].classe === 'mascotte' ? VISTA.mascotte : 1);
      const ombra = new T.Mesh(new T.PlaneGeometry(S * O.larga, S * O.fonda), new T.MeshBasicMaterial({ map: tondoSfumato(), transparent: true, opacity: O.scura, depthWrite: false }));
      ombra.rotation.x = -Math.PI / 2; ombra.position.y = 0.04; scena.add(ombra); f.ombra = ombra;
    }
    /* La struttura si posa subito al suo posto, su un piccolo piedistallo di pietra, e si schiaccia un attimo come
       chi tocca terra: niente caduta dal cielo (Alex, 15/12). */
    // il pullman sta sulle sue ruote, niente piedistallo
    if (fisso && f.porta != null) { f.posato = true; atterra(f); } else if (fisso) {
      const P = VISTA.piedistallo, pietra = new T.MeshStandardMaterial({ color: P.colore, roughness: 0.85 });
      const lato = new T.MeshStandardMaterial({ color: P.lato, roughness: 0.9 });
      const base = new T.Mesh(new T.CylinderGeometry(r * P.parte, r * P.parte * 1.06, P.alto, 32), [lato, pietra, pietra]);
      base.receiveShadow = true; scena.add(base); f.piedistallo = base;
      atterra(f);
    }
    scena.add(f.radice);
    f.x = u.x; f.y = u.y; f.carta = u.carta; f.raggio = u.raggio; f.colpi = 0; f.mira = 0; f.suMira = 0; f.preparato = false;
    return f;
  }

  // Chi esce dal campo cade (se ha l'animazione) e poi si rimpicciolisce fino a sparire.
  function togliFigura(f, ora) {
    scena.remove(f.anello); if (f.ombra) scena.remove(f.ombra); if (f.piedistallo) scena.remove(f.piedistallo);
    lascia(f);
    const cade = haGesto(f, 'caduta');
    if (cade) gesto(f, 'caduta');
    uscite.push({ f, da: ora + (cade ? VISTA.caduta : 0) });
  }

  /* Aggiorna la scena: s è lo stato, pos le posizioni mediate (id → [x, y]), eventi quelli dei passi appena fatti,
   ora l'orologio della pagina in secondi, dt il tempo dal fotogramma prima. mira: [x, y, valida] o null mentre si
   trascina una carta (scelta). */
  function aggiorna(s, pos, eventi, ora, dt, scelta, mira) {
    for (const t of s.torri) {
      if (!torri.has(t.id)) nuovaTorre(t);
      const v = torri.get(t.id);
      if (!v.viva) continue;
      scuotiTorre(v, ora);
      v.crepa.visible = t.vita < t.vitaMax * VISTA.torreColpita.crepe;
    }
    const visti = new Set();
    for (const u of s.unita) {
      visti.add(u.id);
      let f = figure.get(u.id);
      // chi scende dal pullman (entra e parte subito): di quale, per farlo uscire dalla sua porta
      const bus = !f && u.entraA < s.passo ? s.unita.filter((w) => w.prossimaDiscesa && w.lato === u.lato).sort((a, b) => Math.hypot(a.x - u.x, a.y - u.y) - Math.hypot(b.x - u.x, b.y - u.y))[0] : null;
      if (!f) { f = nuovaFigura(u); 
        // i passi delle gambe partono sfalsati, se no tifosi uguali sembrano cloni
        if (f.tipo === 'figurina') f.fase = (u.id * 2.3) % 6;
        if (bus && f.tipo === 'figurina') { const su = u.lato === 0, [px, pz] = FIGURINE.porta.esce[su ? 'su' : 'giu']; const [fx, fz] = FIGURINE.porta.fila[su ? 'su' : 'giu'], n = u.x > bus.x ? 1 : 0; natoFigurina(f, X(bus.x) + px + n * fx, Z(bus.y) + pz + n * fz, su ? Z(bus.y) - FIGURINE.scende.oltre : null, bus.id); } figure.set(u.id, f); anello(COLORI[u.lato], 1.2, 0.5, X(u.x), Z(u.y), ora); }
      const [x, y] = pos.get(u.id) || [u.x, u.y];
      const dx = (x - f.x) / 1000, dy = (y - f.y) / 1000;
      const v = dt > 0 ? Math.hypot(dx, dy) / dt : 0;
      f.x = x; f.y = y;
      /* Mentre entra in gioco cade dall'alto, da 4 caselle, per tutto il tempo d'entrata (ENTRATA); la struttura no,
         sta già sul suo piedistallo. */
      const entra = f.piedistallo || f.posato ? 0 : Math.max(0, (u.entraA - s.passo) / ENTRATA);
      const quota = (u.tipo === 'aria' ? posaDi(u.carta).quota : 0) + (f.piedistallo ? VISTA.piedistallo.alto : entra * entra * 4);
      const prima = f.esce ? [f.esce.x, f.esce.z] : null;
      const corre = f.esce ? inseguiPosto(f, X(x), Z(y), v, dt, [...s.unita.filter((w) => w.tipo === 'struttura'), ...s.torri.filter((t) => t.viva)].map((w) => [X(w.x), Z(w.y), ((w.base || w.raggio) + u.raggio) / 1000, w.id]), (u.fermoFino - s.passo) / PASSI_SECONDO) : v;
      const via = f.via || [0, f.porta != null ? FIGURINE.porta.giu : 0];
      f.radice.position.set(X(x) + via[0], quota, Z(y) + via[1]);
      if (f.piedistallo) f.piedistallo.position.set(X(x), VISTA.piedistallo.alto / 2, Z(y));
      // Quando tocca terra dopo la caduta d'entrata si schiaccia un attimo.
      if (f.cade && entra === 0) atterra(f);
      f.cade = entra > 0;
      f.anello.position.set(X(x) + (f.via ? via[0] : 0), 0.05, Z(y) + (f.via ? via[1] : 0));
      if (f.ombra) f.ombra.position.set(X(x) + (f.via ? via[0] : 0), 0.04, Z(y) + (f.via ? via[1] : 0));
      const b = u.bersaglio ? (s.unita.find((w) => w.id === u.bersaglio) || s.torri.find((t) => t.id === u.bersaglio)) : null;
      // guarda dove si muove il disegno: chi esce dal pullman gli gira attorno, l'unità intanto va da un'altra parte
      const [gx, gz] = prima ? [f.radice.position.x - prima[0], f.radice.position.z - prima[1]] : [dx, dy];
      if (corre > 0.2) guarda(f.radice, gx, gz, Math.min(1, dt * 10));
      else if (b) guarda(f.radice, (b.x - x) / 1000, (b.y - y) / 1000, Math.min(1, dt * 8));
      /* La preparazione: chi è a tiro e sta per colpire comincia il suo gesto un attimo prima, quanto gli serve per
         arrivare al contatto insieme al colpo. Scivolata e tuffo partono sul colpo, come prima. */
      if (f.mira !== u.bersaglio) { f.mira = u.bersaglio; f.suMira = 0; f.preparato = false; }
      if (b && u.ingaggio && !f.preparato) {
        const nome = sceltaGesto(f, b.x, b.y, f.colpi + 1, f.suMira + 1), prima = anticipo(nome, f);
        if (prima > 0 && (u.colpoOgni * 100 - u.carica) / 100 / PASSI_SECONDO <= prima) { gesto(f, nome); f.preparato = true; }
      }
      anima(f, s.passo < u.fermoFino && !f.esce ? 0 : corre, dt);
    }
    for (const [id, f] of figure) if (!visti.has(id)) { figure.delete(id); togliFigura(f, ora); }
    // Chi esce si rimpicciolisce e sparisce, la figurina caduta colpita invece svanisce dov'è.
    for (let i = uscite.length - 1; i >= 0; i--) {
      const c = uscite[i], t = ora - c.da, k = 1 - Math.max(0, t) * 1.4;
      if (c.f.tipo === 'figurina' && c.f.ko != null) svanisciFigurina(c.f, k);
      else c.f.radice.scale.setScalar(Math.max(0.01, k));
      if (c.f.mixer) c.f.mixer.update(dt);
      // la figurina che cade colpita (secondo foglio) continua la sua riga del KO
      if (c.f.tipo === 'figurina') anima(c.f, 0, dt);
      if (t > 0.75) { scena.remove(c.f.radice); uscite.splice(i, 1); }
    }
    for (const e of eventi) {
      if (e.t === 'colpo') {
        const f = figure.get(e.da), t = torri.get(e.da);
        if (f) {
          f.colpi++; f.suMira++;
          // Chi aveva già cominciato il tiro in anticipo non lo ricomincia.
          if (f.preparato) f.preparato = false;
          else gesto(f, sceltaGesto(f, e.x, e.y, f.colpi, f.suMira));
        }
        // Chi ha tirato può essere uscito dal campo nello stesso passo: senza figura e senza torre non c'è da dove
        // far partire il pallone.
        /* Chi è colpito si accende: subito se il colpo è da vicino, quando arriva il pallone se è da lontano. Da
           vicino ma con spazio tra i due corpi (VISTA.passaggio) il pallone si vede partire e arrivare. */
        let arriva = ora;
        const chi = s.unita.find((w) => w.id === e.da), bersaglio = s.unita.find((w) => w.id === e.a) || s.torri.find((w) => w.id === e.a);
        const spazio = f && bersaglio ? Math.hypot((chi ? chi.x : f.x) - e.x, (chi ? chi.y : f.y) - e.y) - f.raggio - bersaglio.raggio : 0;
        if ((e.lontano || t || spazio > VISTA.passaggio * 1000) && (f || t)) {
          const da = f ? new T.Vector3(f.radice.position.x, f.radice.position.y + 0.4, f.radice.position.z) : new T.Vector3(t.casa.x, t.cima + 0.3, t.casa.z);
          const contro = torri.get(e.a), colpita = figure.get(e.a), quota = contro ? contro.cima * 0.6 : colpita ? colpita.radice.position.y + 0.9 : 0.9;
          const b = new T.Vector3(X(e.x), quota, Z(e.y)), durata = Math.max(0.12, da.distanceTo(b) * VISTA.pallone);
          calcia(da, b, ora, durata, da.distanceTo(b) * VISTA.arco);
          arriva = ora + durata;
        }
        lampi.push({ id: e.a, quando: arriva });
      } else if (e.t === 'torre') {
        butta(e.id, e.nome, e.lato, ora);
      } else if (e.t === 'scende') { const f = figure.get(e.id); if (f && f.tipo === 'figurina') apriPorta(f); } else if (e.t === 'rovesciata') area(AR.rovesciata, AR.rovesciata.colore, AZIONI.rovesciata.area / 1000, X(e.x), Z(e.y), ora);
      else if (e.t === 'fallo') area(AR.fallo, AR.fallo.colore, AZIONI.fallo.area / 1000, X(e.x), Z(e.y), ora);
      else if (e.t === 'contropiede') area(AR.contropiede, COLORI[e.lato], AZIONI.contropiede.raggio / 1000, X(e.x), Z(e.y), ora);
      else if (e.t === 'cura') { const f = figure.get(e.id); if (f) anello('#5BE37A', 1.4, 0.5, f.radice.position.x, f.radice.position.z, ora); }
    }
    for (let i = lampi.length - 1; i >= 0; i--) {
      if (lampi[i].quando > ora) continue;
      const f = figure.get(lampi[i].id), t = torri.get(lampi[i].id);
      if (f) { colpito(f); schizza(f.radice.position.x, f.radice.position.y + VISTA.statura * 0.5, f.radice.position.z, ora); }
      else if (t && t.viva) { t.colpita = ora; schizza(t.casa.x, t.cima * 0.6, t.casa.z + 0.6, ora); }
      lampi.splice(i, 1);
    }
    if (festaDa === -1) { festaDa = ora; lanciaCoriandoli(ora); }
    for (const c of coriandoli) {
      const t = ora - c.da, y = c.y - CO.cade * t;
      c.m.visible = festaDa !== null && t > 0 && y > 0;
      if (!c.m.visible) continue;
      c.m.position.set(c.x + Math.sin(t * 3 + c.fase) * CO.ondeggia, y, c.z);
      c.m.rotation.set(t * c.giro, t * c.giro * 0.7 + c.fase, 0);
    }
    for (let i = scintille.length - 1; i >= 0; i--) {
      const c = scintille[i], t = ora - c.da;
      if (t >= SC.dura) { c.m.visible = false; ferme.push(c.m); scintille.splice(i, 1); continue; }
      c.m.position.set(c.x + c.vx * t, Math.max(0.05, c.y + c.vy * t - SC.peso * t * t / 2), c.z + c.vz * t);
      c.m.scale.setScalar(1 - t / SC.dura * 0.7);
    }
    // La Rovesciata in arrivo: il pallone scende dal cielo sul punto scelto.
    for (const a of s.attese) {
      if (a.azione !== 'rovesciata' || cadute.has(a.id)) continue;
      const resta = (a.scatta - s.passo) / PASSI_SECONDO;
      const b = new T.Vector3(X(a.x), 0.2, Z(a.y)), da = b.clone().add(new T.Vector3(0, 9, 3));
      calcia(da, b, ora, Math.max(0.1, resta), 0);
      // il punto dove cadrà, grande quanto l'area, finché il pallone non arriva
      area(AR.attesa, AR.attesa.colore, AZIONI.rovesciata.area / 1000, b.x, b.z, ora, Math.max(0, resta - AR.attesa.cresce));
      cadute.set(a.id, true);
    }
    for (let i = palloni.length - 1; i >= 0; i--) {
      const b = palloni[i], k = (ora - b.da) / b.durata;
      if (k >= 1) { b.p.visible = false; deposito.push(b.p); palloni.splice(i, 1); continue; }
      b.p.position.lerpVectors(b.a, b.b, k); b.p.position.y += Math.sin(k * Math.PI) * b.alto;
      b.p.rotation.x += dt * 14;
    }
    for (let i = aree.length - 1; i >= 0; i--) {
      const a = aree[i], A = a.A, t = ora - a.da, fine = A.cresce + a.resta + A.svanisce;
      if (t >= fine) { scena.remove(a.g); for (const m of [a.disco, a.bordo]) { m.geometry.dispose(); m.material.dispose(); } aree.splice(i, 1); continue; }
      // si allarga rallentando verso la fine, poi resta, poi sparisce
      const k = A.cresce > 0 ? Math.min(1, t / A.cresce) : 1, via = t > A.cresce + a.resta ? 1 - (t - A.cresce - a.resta) / A.svanisce : 1;
      const pulsa = A.pulsa ? 0.7 + 0.3 * Math.sin(t * A.pulsa * Math.PI * 2) : 1;
      a.g.scale.setScalar(Math.max(0.01, 1 - (1 - k) * (1 - k)));
      a.disco.material.opacity = A.disco * via; a.bordo.material.opacity = A.bordo * via * pulsa;
    }
    for (let i = effetti.length - 1; i >= 0; i--) {
      const e = effetti[i], k = (ora - e.da) / e.durata;
      if (k >= 1) { scena.remove(e.m); e.m.geometry.dispose(); effetti.splice(i, 1); continue; }
      e.m.material.opacity = 0.85 * (1 - k);
      e.m.scale.setScalar(0.6 + k * 0.6);
    }
    // Mentre si trascina una carta: la zona dove si può schierare e il punto dove cade.
    const c = scelta ? CARTE[scelta] : null;
    const unita = !!c && !c.azione;
    CAMPO.varchi.forEach((v, i) => {
      const { velo, bordo } = vietata[i], x = X(i ? CAMPO.largo * 0.75 : CAMPO.largo * 0.25);
      // caduta la torre avversaria di questa metà, la sacca davanti a lei si apre
      const aperta = !s.torri.some((t) => t.lato === 1 && t.viva && t.nome === (i ? 'montale' : 'cesta'));
      const fin = CAMPO.crestaA - (aperta ? sacca : 0);
      velo.visible = bordo.visible = unita;
      velo.scale.y = fin / 1000; velo.position.set(x, V.alto, Z(fin / 2));
      bordo.position.set(x, V.alto + 0.01, Z(fin) - V.bordo / 2);
    });
    /* L'anteprima di chi sta per entrare (Alex, 18/12, come nel genere): la sua figura, trasparente, nel punto dove
       cadrà davvero (già agganciato alla linea dal telefono). Si rifà solo quando cambia la carta. */
    const vuole = unita && mira && mira[2] ? scelta : null;
    if (fantasma && fantasma.carta !== vuole) { scena.remove(fantasma.f.radice); lascia(fantasma.f); fantasma = null; }
    if (vuole && !fantasma) {
      const k = CARTE[vuole], f = creaFigura(vuole, VISTA.mio, k.classe === 'mascotte' || k.tratto === 'vola', false);
      f.radice.rotation.y = Math.PI;
      f.radice.traverse((o) => { for (const m of [].concat(o.material || [])) { m.transparent = true; m.opacity = VISTA.anteprima.vede; m.depthWrite = false; } });
      scena.add(f.radice); fantasma = { carta: vuole, f };
    }
    if (fantasma) { fantasma.f.radice.position.set(X(mira[0]), 0, Z(mira[1])); anima(fantasma.f, 0, dt); }
    mirino.visible = !!(c && mira);
    if (mirino.visible) {
      const r = c.azione ? (AZIONI[c.azione].area || AZIONI[c.azione].raggio) / 1000 : 0.9;
      mirino.scale.setScalar(r); mirino.position.set(X(mira[0]), 0.08, Z(mira[1]));
      mirino.material.color.set(mira[2] ? VISTA.mio : '#FF4D5E');
    }
    muoviCrolli(ora);
    arenaViva.anima(ora);
    renderer.render(scena, camera);
  }

  /* A fine partita chi ha vinto fa festa: ognuno la sua esultanza, a turno nell'ordine in cui è entrato in campo,
     e piovono i coriandoli. Chi deve fare festa e quando lo decide chi chiama (VISTA.festa.motivi). */
  function esulta(s, lato) {
    const E = VISTA.festa.esultanze;
    let k = 0;
    for (const u of s.unita) {
      if (u.lato !== lato) continue;
      const f = figure.get(u.id);
      if (f) festeggia(f, E[k++ % E.length]);
    }
    festaColore = COLORI[lato]; festaDa = -1;
  }

  // Ripulisce la scena per una partita nuova.
  function azzera() {
    for (const f of figure.values()) { scena.remove(f.radice); scena.remove(f.anello); if (f.ombra) scena.remove(f.ombra); if (f.piedistallo) scena.remove(f.piedistallo); }
    figure.clear();
    if (fantasma) { scena.remove(fantasma.f.radice); lascia(fantasma.f); fantasma = null; }
    for (const a of aree) scena.remove(a.g);
    aree.length = 0;
    for (const c of uscite) scena.remove(c.f.radice);
    uscite.length = 0;
    for (const t of torri.values()) scena.remove(t.gruppo);
    torri.clear();
    scena.children.filter((o) => o.userData.macerie).forEach((o) => scena.remove(o));
    cadute.clear(); lampi.length = 0;
    for (const c of scintille) { c.m.visible = false; ferme.push(c.m); }
    scintille.length = 0;
    for (const c of crolli) { c.m.visible = false; daCrollo[c.tipo].push(c.m); }
    crolli.length = 0; tremaDa = -9; camera.clearViewOffset();
    festaDa = null;
    for (const c of coriandoli) c.m.visible = false;
  }

  // la torre crolla e al suo posto restano le macerie: per una torre caduta in partita e per quelle che saltano alla fine
  function butta(id, nome, lato, ora) {
    const v = torri.get(id);
    if (!v || !v.viva) return;
    v.viva = false; scena.remove(v.gruppo);
    const m = macerie(TORRI[nome].raggio / 1000, id * 31 + 7); m.position.copy(v.casa); m.userData.macerie = true; scena.add(m);
    crolla(v.casa.x, v.casa.z, VISTA.torri.larghe[nome], COLORI[lato], ora);
  }
  const inPiedi = (id) => !torri.has(id) || torri.get(id).viva;
  const cimaTorre = (id) => (torri.get(id) ? torri.get(id).cima : 2.5);
  /* La foto della scena com'è adesso, rimpicciolita a `largo` punti: si disegna e si copia subito, prima che il
     browser svuoti la tela. */
  function foto(largo, qualita) {
    renderer.render(scena, camera);
    const c = document.createElement('canvas'), k = Math.min(1, largo / tela.width);
    c.width = Math.round(tela.width * k); c.height = Math.round(tela.height * k);
    c.getContext('2d').drawImage(tela, 0, 0, c.width, c.height);
    return c.toDataURL('image/jpeg', qualita);
  }

  return { inquadra, aggiorna, proietta, testa, suCampo, esulta, azzera, cimaTorre, butta, inPiedi, foto };
}

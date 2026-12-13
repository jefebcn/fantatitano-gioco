/* La vista 3D di Tre Torri. Legge lo stato della simulazione e non lo cambia mai: le posizioni arrivano già mediate fra
   due passi (pos), gli eventi dei passi appena fatti fanno partire animazioni ed effetti.
   Il giocatore che guarda è sempre il lato 0, in basso. */
import * as T from 'three';
import { CAMPO, TORRI, VISTA, CARTE, AZIONI, PASSI_SECONDO } from '../sim/config.js';
import { montaArena, creaTorre, macerie, semi, X, Z } from './arena.js';
import { creaFigura, anima, gesto, haGesto, colpito, posaDi, anticipo, festeggia } from './personaggi.js';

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

// La macchia dell'ombra di chi vola: nera al centro, sfumata verso il bordo. Una sola tela per tutti.
let telaMacchia = null;
function macchia() {
  if (telaMacchia) return telaMacchia;
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const g = c.getContext('2d'), s = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  s.addColorStop(0, 'rgba(0,0,0,1)'); s.addColorStop(0.55, 'rgba(0,0,0,.85)'); s.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = s; g.fillRect(0, 0, 64, 64);
  telaMacchia = new T.CanvasTexture(c);
  return telaMacchia;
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
  const anello = (colore, r, durata, x, z, ora) => {
    const m = new T.Mesh(new T.RingGeometry(r * 0.8, r, 40), new T.MeshBasicMaterial({ color: colore, transparent: true, opacity: 0.85, depthWrite: false }));
    m.rotation.x = -Math.PI / 2; m.position.set(x, 0.06, z); scena.add(m);
    effetti.push({ m, da: ora, durata });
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
    // con l'apertura stretta la telecamera sta lontana: si vede fino a VISTA.profondita caselle oltre il centro del campo
    camera.far = d + VISTA.profondita;
    prova(d);
  }

  // Da un punto del campo (millesimi) e una quota (caselle) ai pixel dello schermo.
  const proietta = (x, y, h = 0) => {
    const v = new T.Vector3(X(x), h, Z(y)).project(camera);
    return [(v.x + 1) / 2 * larghezza, (1 - v.y) / 2 * altezza];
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

  function nuovaTorre(t) {
    const { gruppo, cima } = creaTorre(t.nome, COLORI[t.lato]);
    gruppo.position.set(X(t.x), 0, Z(t.y));
    if (t.lato === 1) gruppo.rotation.y = Math.PI;
    scena.add(gruppo);
    torri.set(t.id, { gruppo, cima, viva: true });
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
    const f = creaFigura(u.carta, COLORI[u.lato], u.tipo === 'aria');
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
      const ombra = new T.Mesh(new T.PlaneGeometry(S * O.larga, S * O.fonda), new T.MeshBasicMaterial({ map: macchia(), transparent: true, opacity: O.scura, depthWrite: false }));
      ombra.rotation.x = -Math.PI / 2; ombra.position.y = 0.04; scena.add(ombra); f.ombra = ombra;
    }
    scena.add(f.radice);
    f.x = u.x; f.y = u.y; f.carta = u.carta; f.colpi = 0; f.mira = 0; f.suMira = 0; f.preparato = false;
    return f;
  }

  // Chi esce dal campo cade (se ha l'animazione) e poi si rimpicciolisce fino a sparire.
  function togliFigura(f, ora) {
    scena.remove(f.anello); if (f.ombra) scena.remove(f.ombra);
    const cade = haGesto(f, 'caduta');
    if (cade) gesto(f, 'caduta');
    uscite.push({ f, da: ora + (cade ? VISTA.caduta : 0) });
  }

  /* Aggiorna la scena: s è lo stato, pos le posizioni mediate (id → [x, y]), eventi quelli dei passi appena fatti,
   ora l'orologio della pagina in secondi, dt il tempo dal fotogramma prima. mira: [x, y, valida] o null mentre si
   trascina una carta (scelta). */
  function aggiorna(s, pos, eventi, ora, dt, scelta, mira) {
    for (const t of s.torri) if (!torri.has(t.id)) nuovaTorre(t);
    const visti = new Set();
    for (const u of s.unita) {
      visti.add(u.id);
      let f = figure.get(u.id);
      if (!f) { f = nuovaFigura(u); figure.set(u.id, f); anello(COLORI[u.lato], 1.2, 0.5, X(u.x), Z(u.y), ora); }
      const [x, y] = pos.get(u.id) || [u.x, u.y];
      const dx = (x - f.x) / 1000, dy = (y - f.y) / 1000;
      const v = dt > 0 ? Math.hypot(dx, dy) / dt : 0;
      f.x = x; f.y = y;
      // Mentre entra in gioco cade dall'alto ed è un po' trasparente.
      const entra = Math.max(0, (u.entraA - s.passo) / PASSI_SECONDO);
      const quota = (u.tipo === 'aria' ? posaDi(u.carta).quota : 0) + entra * entra * 4;
      f.radice.position.set(X(x), quota, Z(y));
      f.anello.position.set(X(x), 0.05, Z(y));
      if (f.ombra) f.ombra.position.set(X(x), 0.04, Z(y));
      const b = u.bersaglio ? (s.unita.find((w) => w.id === u.bersaglio) || s.torri.find((t) => t.id === u.bersaglio)) : null;
      if (v > 0.2) guarda(f.radice, dx, dy, Math.min(1, dt * 10));
      else if (b) guarda(f.radice, (b.x - x) / 1000, (b.y - y) / 1000, Math.min(1, dt * 8));
      /* La preparazione: chi è a tiro e sta per colpire comincia il suo gesto un attimo prima, quanto gli serve per
         arrivare al contatto insieme al colpo. Scivolata e tuffo partono sul colpo, come prima. */
      if (f.mira !== u.bersaglio) { f.mira = u.bersaglio; f.suMira = 0; f.preparato = false; }
      if (b && u.ingaggio && !f.preparato) {
        const nome = sceltaGesto(f, b.x, b.y, f.colpi + 1, f.suMira + 1), prima = anticipo(nome, f);
        if (prima > 0 && (u.colpoOgni * 100 - u.carica) / 100 / PASSI_SECONDO <= prima) { gesto(f, nome); f.preparato = true; }
      }
      anima(f, s.passo < u.fermoFino ? 0 : v, dt);
    }
    for (const [id, f] of figure) if (!visti.has(id)) { figure.delete(id); togliFigura(f, ora); }
    // Chi esce: si rimpicciolisce e sparisce.
    for (let i = uscite.length - 1; i >= 0; i--) {
      const c = uscite[i], t = ora - c.da;
      c.f.radice.scale.setScalar(Math.max(0.01, 1 - Math.max(0, t) * 1.4));
      if (c.f.mixer) c.f.mixer.update(dt);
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
        // Chi è colpito si accende: subito se il colpo è da vicino, quando arriva il pallone se è da lontano.
        let arriva = ora;
        if ((e.lontano || t) && (f || t)) {
          const da = f ? new T.Vector3(f.radice.position.x, f.radice.position.y + 0.4, f.radice.position.z) : new T.Vector3(t.gruppo.position.x, t.cima + 0.3, t.gruppo.position.z);
          const contro = torri.get(e.a), colpita = figure.get(e.a), quota = contro ? contro.cima * 0.6 : colpita ? colpita.radice.position.y + 0.9 : 0.9;
          const b = new T.Vector3(X(e.x), quota, Z(e.y)), durata = Math.max(0.12, da.distanceTo(b) * VISTA.pallone);
          calcia(da, b, ora, durata, da.distanceTo(b) * VISTA.arco);
          arriva = ora + durata;
        }
        lampi.push({ id: e.a, quando: arriva });
      } else if (e.t === 'torre') {
        const v = torri.get(e.id);
        if (v && v.viva) {
          v.viva = false; scena.remove(v.gruppo);
          const m = macerie(TORRI[e.nome].raggio / 1000, e.id * 31 + 7); m.position.copy(v.gruppo.position); m.userData.macerie = true; scena.add(m);
          anello('#FFFFFF', TORRI[e.nome].raggio / 600, 0.8, v.gruppo.position.x, v.gruppo.position.z, ora);
        }
      } else if (e.t === 'rovesciata') anello('#FFFFFF', AZIONI.rovesciata.area / 1000, 0.6, X(e.x), Z(e.y), ora);
      else if (e.t === 'fallo') anello('#FFD23F', AZIONI.fallo.area / 1000, 0.6, X(e.x), Z(e.y), ora);
      else if (e.t === 'contropiede') anello(COLORI[e.lato], AZIONI.contropiede.raggio / 1000, 0.9, X(e.x), Z(e.y), ora);
      else if (e.t === 'cura') { const f = figure.get(e.id); if (f) anello('#5BE37A', 1.4, 0.5, f.radice.position.x, f.radice.position.z, ora); }
    }
    for (let i = lampi.length - 1; i >= 0; i--) {
      if (lampi[i].quando > ora) continue;
      const f = figure.get(lampi[i].id), t = torri.get(lampi[i].id);
      if (f) { colpito(f); schizza(f.radice.position.x, f.radice.position.y + VISTA.statura * 0.5, f.radice.position.z, ora); }
      else if (t && t.viva) schizza(t.gruppo.position.x, t.cima * 0.6, t.gruppo.position.z + 0.6, ora);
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
      cadute.set(a.id, true);
    }
    for (let i = palloni.length - 1; i >= 0; i--) {
      const b = palloni[i], k = (ora - b.da) / b.durata;
      if (k >= 1) { b.p.visible = false; deposito.push(b.p); palloni.splice(i, 1); continue; }
      b.p.position.lerpVectors(b.a, b.b, k); b.p.position.y += Math.sin(k * Math.PI) * b.alto;
      b.p.rotation.x += dt * 14;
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
    mirino.visible = !!(c && mira);
    if (mirino.visible) {
      const r = c.azione ? (AZIONI[c.azione].area || AZIONI[c.azione].raggio) / 1000 : 0.9;
      mirino.scale.setScalar(r); mirino.position.set(X(mira[0]), 0.08, Z(mira[1]));
      mirino.material.color.set(mira[2] ? VISTA.mio : '#FF4D5E');
    }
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
    for (const f of figure.values()) { scena.remove(f.radice); scena.remove(f.anello); if (f.ombra) scena.remove(f.ombra); }
    figure.clear();
    for (const c of uscite) scena.remove(c.f.radice);
    uscite.length = 0;
    for (const t of torri.values()) scena.remove(t.gruppo);
    torri.clear();
    scena.children.filter((o) => o.userData.macerie).forEach((o) => scena.remove(o));
    cadute.clear(); lampi.length = 0;
    for (const c of scintille) { c.m.visible = false; ferme.push(c.m); }
    scintille.length = 0;
    festaDa = null;
    for (const c of coriandoli) c.m.visible = false;
  }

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

  return { inquadra, aggiorna, proietta, suCampo, esulta, azzera, cimaTorre, foto };
}

/* Il bot di Tre Torri (documento di Alex, §7). Usa le stesse regole e lo stesso fiato del giocatore, non bara e non
   vede le carte in mano all'avversario. Tre livelli: facile, medio, difficile. Ha un suo generatore con seed, così
   due partite con lo stesso seed e lo stesso avversario sono uguali.
   Ordine delle priorità: difesa, contrattacco, azioni, attacco. */
import { CAMPO, BOT, CARTE, CLASSI, AZIONI } from './config.js';
import { generatore } from './casuale.js';
import { giocata, fiato, costo, zonaValida, specchio, corsia, statistiche, radice } from './partita.js';

export function nuovoBot(lato, livello, seme) {
  return { lato, livello, P: BOT[livello], g: generatore(seme), reagisciA: -1, minaccia: 0, difesoA: -1000, risposte: new Set() };
}

// Il mazzo del bot per questa partita: uno dei tre del suo livello, scelto col seed.
export function mazzoBot(livello, seme) {
  const m = BOT.mazzi[livello];
  return m[generatore(seme ^ 0x3c1f).intero(m.length)].slice();
}

const classe = (idCard) => CARTE[idCard].classe;
const dist = (ax, ay, bx, by) => radice((ax - bx) * (ax - bx) + (ay - by) * (ay - by));

// Prova un punto e, se non va, qualche punto vicino verso la propria Guaita: restituisce la giocata fatta o null.
function posa(s, bot, idCard, x, y) {
  const P = bot.P, g = bot.g;
  const e = P.errore;
  x += g.tra(-e, e); y += g.tra(-e, e);
  const verso = bot.lato === 0 ? 1 : -1;
  for (let k = 0; k < 12; k++) {
    const xx = Math.max(CAMPO.bordo, Math.min(CAMPO.largo - CAMPO.bordo, x)), yy = Math.max(CAMPO.bordo, Math.min(CAMPO.lungo - CAMPO.bordo, y + verso * k * 700));
    if (CARTE[idCard].azione || zonaValida(s, bot.lato, xx, yy)) {
      const fatta = giocata(s, bot.lato, idCard, xx, yy);
      if (fatta) return fatta;
    }
  }
  return null;
}

// Le carte in mano che può pagare adesso.
const pagabili = (s, bot) => s.giocatori[bot.lato].mano.filter((c) => costo(c) <= fiato(s, bot.lato));

// Le unità nemiche nella propria metà, la più pericolosa per prima (più vicina alle torri, poi più vita).
function minacce(s, bot) {
  return s.unita.filter((u) => u.lato !== bot.lato && u.vita > 0 && specchio(bot.lato, u.y) > CAMPO.crestaDa)
    .sort((a, b) => specchio(bot.lato, b.y) - specchio(bot.lato, a.y) || b.vita - a.vita || a.id - b.id);
}

// La torre nemica messa peggio (laterali vive per prime), per scegliere la corsia d'attacco.
function torreDebole(s, bot) {
  const sue = s.torri.filter((t) => t.lato !== bot.lato && t.viva && !t.principale);
  const lista = sue.length ? sue : s.torri.filter((t) => t.lato !== bot.lato && t.viva);
  return lista.sort((a, b) => a.vita - b.vita || a.id - b.id)[0];
}

/* La difesa: una risposta dalla tabella (con la probabilità del livello), posata tra la minaccia e la torre e
   spostata di lato, così la torre la aiuta. */
function difendi(s, bot, m) {
  const P = bot.P, g = bot.g, mano = pagabili(s, bot);
  if (!mano.length) return null;
  const cl = classe(m.carta) || 'difensore';
  const giuste = (BOT.risposte[cl] || []).filter((c) => mano.includes(c));
  let scelta = null;
  if (giuste.length && g.intero(100) < P.risposte) scelta = giuste[0];
  else {
    const unita = mano.filter((c) => !CARTE[c].azione);
    if (unita.length) scelta = unita[g.intero(unita.length)];
  }
  if (!scelta) return null;
  if (CARTE[scelta].azione === 'fallo' || CARTE[scelta].azione === 'rovesciata') return posa(s, bot, scelta, m.x, m.y);
  if (CARTE[scelta].azione) return null;
  // Tra la minaccia e la torre, 2-3 caselle di lato verso il centro.
  const verso = bot.lato === 0 ? 1 : -1;
  const lato = m.x < CAMPO.largo / 2 ? 1 : -1;
  const x = m.x + lato * g.tra(BOT.spostamento[0], BOT.spostamento[1]);
  const y = statistiche(scelta).tipo === 'struttura' ? m.y + verso * 3000 : m.y + verso * 2000;
  return posa(s, bot, scelta, x, y);
}

// Le azioni: Rovesciata su un gruppo o per finire una torre, Fallo tattico contro tante unità piccole.
function azioni(s, bot) {
  const mano = pagabili(s, bot), g = bot.g;
  const nemici = s.unita.filter((u) => u.lato !== bot.lato && u.vita > 0);
  if (mano.includes('rovesciata')) {
    const R = AZIONI.rovesciata;
    for (const u of nemici) {
      const vicini = nemici.filter((v) => dist(u.x, u.y, v.x, v.y) <= R.area);
      if (vicini.length >= BOT.rovesciataUnita && vicini.reduce((a, v) => a + v.vita, 0) >= BOT.rovesciataVita) return posa(s, bot, 'rovesciata', u.x, u.y);
    }
    const t = s.torri.find((t) => t.lato !== bot.lato && t.viva && t.vita <= Math.trunc(R.danno * R.torri / 100));
    if (t) return posa(s, bot, 'rovesciata', t.x, t.y);
  }
  if (mano.includes('fallo')) {
    const piccoli = nemici.filter((u) => u.vitaMax <= CLASSI.curva.vita * 2);
    for (const u of piccoli) if (piccoli.filter((v) => dist(u.x, u.y, v.x, v.y) <= AZIONI.fallo.area).length >= 3) return posa(s, bot, 'fallo', u.x, u.y);
  }
  if (mano.includes('contropiede')) {
    const miei = s.unita.filter((u) => u.lato === bot.lato && u.vita > 0 && specchio(bot.lato, u.y) < CAMPO.crestaDa);
    for (const u of miei) if (miei.filter((v) => dist(u.x, u.y, v.x, v.y) <= AZIONI.contropiede.raggio).length >= 2 && g.intero(4) === 0) return posa(s, bot, 'contropiede', u.x, u.y);
  }
  return null;
}

/* L'attacco: davanti chi regge i colpi, dietro chi fa danno, nella corsia della torre più debole. Il livello facile
   gioca appena può; gli altri aspettano il fiato giusto. */
function attacca(s, bot) {
  const P = bot.P, g = bot.g, f = fiato(s, bot.lato);
  const soglia = Math.max(P.attesa, P.accumula);
  if (f < soglia && f < 10) return null;
  const mano = pagabili(s, bot).filter((c) => !CARTE[c].azione && statistiche(c).tipo !== 'struttura');
  if (!mano.length) return null;
  const t = torreDebole(s, bot);
  if (!t) return null;
  const xCorsia = CAMPO.varchi[corsia(t.x)].x;
  const verso = bot.lato === 0 ? 1 : -1;
  // Chi è già in campo nella corsia: se c'è un compagno davanti, si mette dietro di lui.
  const davanti = s.unita.filter((u) => u.lato === bot.lato && u.vita > 0 && corsia(u.x) === corsia(xCorsia) && u.tipo !== 'struttura')
    .sort((a, b) => specchio(bot.lato, a.y) - specchio(bot.lato, b.y))[0];
  // Davanti va chi regge i colpi: i difensori e chi ha la corazza. Tutti gli altri stanno dietro.
  const robusto = (c) => CARTE[c].classe === 'difensore' || CARTE[c].tratto === 'corazza';
  let scelta = davanti ? mano.find((c) => !robusto(c)) : mano.find(robusto);
  if (!scelta) scelta = mano[g.intero(mano.length)];
  if (davanti) return posa(s, bot, scelta, davanti.x, davanti.y + verso * 2500);
  // Senza nessuno davanti: i robusti al varco, gli altri un po' più indietro.
  const y = specchio(bot.lato, CAMPO.crestaA + (robusto(scelta) ? 1500 : 6000));
  return posa(s, bot, scelta, xCorsia, y);
}

/* Un passo del bot: restituisce la giocata fatta (per il replay) oppure null. Reagisce alle minacce con il suo
   tempo di reazione. */
export function pensa(s, bot) {
  if (s.fase === 'fine') return null;
  const P = bot.P, g = bot.g;
  const m = minacce(s, bot);
  const nuova = m.find((u) => !bot.risposte.has(u.id));
  if (nuova && bot.reagisciA < 0) bot.reagisciA = s.passo + g.tra(P.reazione[0], P.reazione[1]);
  if (bot.reagisciA >= 0 && s.passo >= bot.reagisciA) {
    bot.reagisciA = -1;
    const bersaglio = m.find((u) => !bot.risposte.has(u.id));
    if (bersaglio) {
      // Risponde alla prima minaccia nuova e segna come già viste quelle vicine, così non manda due carte sullo stesso gruppo.
      const fatta = difendi(s, bot, bersaglio);
      for (const u of m) if (Math.abs(u.x - bersaglio.x) < 4000) bot.risposte.add(u.id);
      if (fatta) { bot.difesoA = s.passo; return fatta; }
    }
  }
  if (s.passo % 5 !== bot.lato) return null;
  const a = azioni(s, bot);
  if (a) return a;
  // Contrattacco: poco dopo una difesa riuscita si aggiunge una carta dietro a chi è rimasto vivo.
  if (s.passo - bot.difesoA < 100 && !m.length) {
    const miei = s.unita.filter((u) => u.lato === bot.lato && u.vita > 0 && u.tipo !== 'struttura');
    const mano = pagabili(s, bot).filter((c) => !CARTE[c].azione && statistiche(c).tipo !== 'struttura');
    if (miei.length && mano.length && g.intero(3) === 0) {
      const u = miei[0];
      bot.difesoA = -1000;
      return posa(s, bot, mano[g.intero(mano.length)], u.x, u.y + (bot.lato === 0 ? 1 : -1) * 1500);
    }
  }
  if (m.length) return null;
  return attacca(s, bot);
}

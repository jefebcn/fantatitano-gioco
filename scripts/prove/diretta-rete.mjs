/* Prova della partita in diretta con la rete vera: due telefoni finti (node, col bot che gioca) si collegano alla
   stessa stanza del server e giocano in tempo reale. Alla fine le due partite e quella del server devono avere la
   stessa impronta. Non entra nella CI (dura come una partita vera e vuole il server acceso).
   Uso: node scripts/prove/diretta-rete.mjs [indirizzo, per esempio ws://127.0.0.1:8787] [secondi dopo cui il lato 1
   si arrende, 0 = partita intera] */
import { segui, turno, avanzaFino } from '../../tre-torri/sim/segui.js';
import { nuovoBot, pensa } from '../../tre-torri/sim/bot.js';
import { improntaStato } from '../../tre-torri/sim/partita.js';
import { DIRETTA, MAZZO_INIZIALE, PASSO_MS } from '../../tre-torri/sim/config.js';

const base = process.argv[2] || 'ws://127.0.0.1:8787', resa = Number(process.argv[3] || 0) * 1000;
const codice = 'prova-' + Math.random().toString(36).slice(2, 8);
const mazzi = [MAZZO_INIZIALE, ['fusco', 'ulizio', 'nanni', 'pasolini', 'azzurro', 'bernardi', 'contropiede', 'rovesciata']];

function telefono(lato) {
  return new Promise((fatto) => {
    const ws = new WebSocket(`${base}/stanza/${codice}`), bot = nuovoBot(lato, 'medio', 100 + lato);
    let f = null, numero = 0, inizio = 0, ritardi = [], timer = null;
    ws.onopen = () => ws.send(JSON.stringify({ t: 'entra', v: DIRETTA.versione, nome: `Prova ${lato}`, mazzo: mazzi[lato] }));
    ws.onmessage = (e) => {
      const m = JSON.parse(e.data);
      if (m.t === 'errore') { console.log(`lato ${lato}: errore ${m.perche}`); ws.close(); fatto(null); }
      if (m.t === 'via') {
        f = segui(m); inizio = Date.now();
        // il telefono va avanti a ogni passo fin dove il turno permette; il bot pensa su una copia
        timer = setInterval(() => {
          avanzaFino(f, Infinity);
          ritardi.push(Math.floor((Date.now() - inizio) / PASSO_MS) - f.s.passo);
          if (f.s.fase === 'fine') return;
          if (resa && lato === 1 && Date.now() - inizio > resa) { ws.send(JSON.stringify({ t: 'resa' })); return; }
          const g = pensa(structuredClone(f.s), bot);
          if (g) ws.send(JSON.stringify({ t: 'gioca', n: numero++, carta: g.idCard, x: g.x, y: g.y }));
        }, PASSO_MS);
      }
      if (m.t === 'turno' && f) turno(f, m);
      if (m.t === 'fine') {
        clearInterval(timer);
        avanzaFino(f, Infinity);
        ritardi.sort((a, b) => a - b);
        fatto({ lato, uguale: improntaStato(f.s) === m.impronta, esito: m.esito, giocate: numero, dietro: ritardi[Math.floor(ritardi.length / 2)], peggio: ritardi[ritardi.length - 1] });
        ws.close();
      }
    };
  });
}

const t0 = telefono(0);
await new Promise((r) => setTimeout(r, 500));
const [a, b] = await Promise.all([t0, telefono(1)]);
console.log(JSON.stringify({ codice, a, b }));
if (!a || !b || !a.uguale || !b.uguale) { console.log('diretta in rete: le partite non sono uguali'); process.exit(1); }
console.log(`diretta in rete: a posto (esito ${JSON.stringify(a.esito)}; telefoni indietro di ${a.dietro}/${b.dietro} passi di solito, al peggio ${a.peggio}/${b.peggio})`);

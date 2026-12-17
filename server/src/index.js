/* Server delle partite in diretta (fase 4, Alex 15/12). Una «stanza» (Durable Object) per ogni sfida, col suo codice:
   i due telefoni ci si collegano con un WebSocket e la stanza fa girare la partita con le regole di stanza.js, che
   usa la stessa simulazione del gioco (tre-torri/sim). Qui ci sono solo i collegamenti e l'orologio.
   La stanza resta sveglia finché ci sono telefoni collegati (niente letargo: la partita sta in memoria). */
import { DurableObject } from 'cloudflare:workers';
import { nuovaStanza, entra, ricevi, avanza, esce, risultati, livelliArrivati, daChiedere } from './stanza.js';
import * as S from './sala.js';
import { DIRETTA, PASSO_MS } from '../../tre-torri/sim/config.js';

export class Stanza extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.st = null;
    // il WebSocket di ogni lato (0 e 1), e l'orologio della partita
    this.prese = [null, null];
    this.orologio = null;
  }

  async fetch(req) {
    // /dove: in che centro dati di Cloudflare sta girando la stanza (sigla tipo FRA = Francoforte)
    if (new URL(req.url).pathname.endsWith('/dove')) {
      const t = await (await fetch('https://cloudflare.com/cdn-cgi/trace')).text();
      return new Response((t.match(/colo=(\w+)/) || [])[1] || '?');
    }
    const [telefono, presa] = Object.values(new WebSocketPair());
    presa.accept();
    let lato = null;
    presa.addEventListener('message', (e) => {
      const testo = typeof e.data === 'string' ? e.data : '';
      let msg = null;
      try { msg = testo.length <= DIRETTA.messaggio ? JSON.parse(testo) : null; } catch { msg = null; }
      if (!msg || typeof msg !== 'object') return;
      const ora = Date.now();
      if (lato === null) {
        if (msg.t !== 'entra') return;
        lato = this.entra(presa, msg, ora);
        return;
      }
      // una presa vecchia, sostituita da un rientro, non gioca più
      if (this.prese[lato] === presa) this.manda(ricevi(this.st, lato, msg, ora), presa);
    });
    const via = () => {
      if (lato === null || this.prese[lato] !== presa) return;
      this.prese[lato] = null;
      this.manda(esce(this.st, lato, Date.now()), presa);
    };
    presa.addEventListener('close', via);
    presa.addEventListener('error', via);
    return new Response(null, { status: 101, webSocket: telefono });
  }

  // chi entra: torna il suo lato, o null se non è entrato (e la presa si chiude)
  entra(presa, msg, ora) {
    // una stanza finita o chiusa, senza nessuno collegato, ricomincia da capo
    if (!this.st || ((this.st.finita || this.st.chiusa) && !this.prese.some(Boolean))) this.st = nuovaStanza(ora);
    const st = this.st, prima = st.giocatori.length;
    const gia = typeof msg.chiave === 'string' ? st.giocatori.findIndex((g) => g.chiave === msg.chiave) : -1;
    const out = entra(st, msg, ora);
    const lato = gia >= 0 ? gia : st.giocatori.length > prima ? prima : null;
    if (lato === null) {
      this.manda(out, presa);
      presa.close(1008, 'non entrato');
      return null;
    }
    // chi rientra da un'altra presa: la vecchia si chiude
    const vecchia = this.prese[lato];
    this.prese[lato] = presa;
    if (vecchia && vecchia !== presa) try { vecchia.close(1000, 'rientrato altrove'); } catch { /* già chiusa */ }
    this.manda(out, presa);
    this.chiediLivelli();
    if (!this.orologio) this.orologio = setInterval(() => this.batti(), PASSO_MS);
    return lato;
  }

  /* I livelli delle carte di chi gioca una partita ufficiale (PR 2b): la stanza li chiede al server delle coppe con la
     chiave segreta, una volta per giocatore, e parte quando ci sono (o dopo DIRETTA.livelli, vedi stanza.js). Senza
     chiave o indirizzo, o se la risposta non arriva, quel giocatore gioca al primo livello. */
  chiediLivelli() {
    const st = this.st;
    for (const lato of daChiedere(st)) {
      const g = st.giocatori[lato];
      g.chiesto = true;
      if (!this.env.COPPE_URL || !this.env.COPPE_SEGRETO) { this.manda(livelliArrivati(st, lato, null, Date.now()), null); continue; }
      const chiesta = fetch(this.env.COPPE_URL, {
        method: 'POST', headers: { 'Content-Type': 'application/json', 'x-segreto': this.env.COPPE_SEGRETO },
        body: JSON.stringify({ azione: 'livelli', ids: [g.partita] }),
      }).then((r) => (r.ok ? r.json() : null)).then((j) => (j && Array.isArray(j.livelli) ? j.livelli[0] : null)).catch(() => null)
        // la stanza può essere ricominciata nel frattempo: i livelli valgono solo per quella che li ha chiesti
        .then((livelli) => { if (this.st === st) this.manda(livelliArrivati(st, lato, livelli, Date.now()), null); });
      this.ctx.waitUntil(chiesta);
    }
  }

  // l'orologio: la partita va avanti, e quando è finita (o la stanza chiusa) l'orologio si ferma
  batti() {
    const st = this.st;
    this.manda(avanza(st, Date.now()), null);
    if (st.chiusa || st.finita) {
      clearInterval(this.orologio);
      this.orologio = null;
      if (st.chiusa) for (const p of this.prese) if (p) try { p.close(1000, 'stanza chiusa'); } catch { /* già chiusa */ }
    }
  }

  // manda i messaggi: a un lato, o (lato null) a chi ha appena scritto
  manda(out, presa) {
    for (const { lato, m } of out) {
      const p = lato === null ? presa : this.prese[lato];
      if (p) try { p.send(JSON.stringify(m)); } catch { /* il telefono se n'è andato: lo dirà la chiusura */ }
    }
    this.riferisci();
  }
  /* A partita finita, il risultato va al server delle coppe (classifica generale) con la chiave segreta, che sta solo
     nei segreti di Cloudflare (COPPE_SEGRETO) e della funzione. Senza chiave o indirizzo non si manda niente. */
  riferisci() {
    const righe = this.st ? risultati(this.st) : [];
    if (!righe.length || !this.env.COPPE_URL || !this.env.COPPE_SEGRETO) return;
    const manda = () => fetch(this.env.COPPE_URL, {
      method: 'POST', headers: { 'Content-Type': 'application/json', 'x-segreto': this.env.COPPE_SEGRETO },
      body: JSON.stringify({ azione: 'diretta', risultati: righe }),
    }).then((r) => { if (!r.ok && r.status >= 500) throw new Error(String(r.status)); });
    // due tentativi. Se non va, la partita resta aperta e conta persa alla prossima. Lo stesso risultato mandato due
    // volte il server non lo conta, perché la partita è già chiusa
    this.ctx.waitUntil(manda().catch(() => new Promise((ok) => setTimeout(ok, 2000)).then(manda)).catch(() => {}));
  }
}

/* La sala (una sola per tutto il gioco): chi cerca un avversario si collega a /cerca e aspetta. Le regole stanno in
   sala.js; qui ogni telefono ha un numero, e un orologio gira finché c'è qualcuno in coda. */
export class Sala extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.sala = S.nuovaSala();
    // il WebSocket di ogni telefono in sala, per numero
    this.prese = new Map();
    this.prossimo = 1;
    this.orologio = null;
  }

  async fetch() {
    const [telefono, presa] = Object.values(new WebSocketPair());
    presa.accept();
    const id = this.prossimo++;
    this.prese.set(id, presa);
    presa.addEventListener('message', (e) => {
      const testo = typeof e.data === 'string' ? e.data : '';
      let msg = null;
      try { msg = testo.length <= DIRETTA.messaggio ? JSON.parse(testo) : null; } catch { msg = null; }
      if (!msg || msg.t !== 'cerca') return;
      this.manda(S.cerca(this.sala, id, msg, Date.now()));
      if (!this.orologio && this.sala.coda.length) this.orologio = setInterval(() => this.batti(), PASSO_MS * 4);
    });
    const via = () => { this.prese.delete(id); S.esce(this.sala, id); };
    presa.addEventListener('close', via);
    presa.addEventListener('error', via);
    return new Response(null, { status: 101, webSocket: telefono });
  }

  // chi aspetta da troppo riceve «nessuno»; senza nessuno in coda l'orologio si ferma
  batti() {
    this.manda(S.avanza(this.sala, Date.now()));
    if (!this.sala.coda.length) { clearInterval(this.orologio); this.orologio = null; }
  }

  // ogni risposta chiude il discorso con quel telefono: la sala non gli deve più niente
  manda(out) {
    for (const { id, m } of out) {
      const p = this.prese.get(id);
      if (!p) continue;
      try { p.send(JSON.stringify(m)); p.close(1000, m.t); } catch { /* il telefono se n'è andato */ }
      this.prese.delete(id);
    }
  }
}

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    // Indirizzo di una stanza: /stanza/<codice>, sempre con WebSocket.
    const m = url.pathname.match(/^\/stanza\/([a-z0-9-]{1,40})(\/dove)?$/);
    if (m) {
      // Le stanze nascono in Europa occidentale, vicino ai giocatori, anche se la prima richiesta arriva da lontano.
      const stanza = env.STANZE.get(env.STANZE.idFromName(m[1]), { locationHint: 'weur' });
      if (m[2]) return stanza.fetch(req);
      if (req.headers.get('Upgrade') !== 'websocket') return new Response('serve un WebSocket', { status: 426 });
      return stanza.fetch(req);
    }
    // La sala dove si cerca un avversario: /cerca, sempre con WebSocket, una sola per tutti, in Europa occidentale.
    if (url.pathname === '/cerca') {
      if (req.headers.get('Upgrade') !== 'websocket') return new Response('serve un WebSocket', { status: 426 });
      return env.SALE.get(env.SALE.idFromName('sala'), { locationHint: 'weur' }).fetch(req);
    }
    if (url.pathname === '/') return new Response('server delle partite: acceso', { headers: { 'content-type': 'text/plain; charset=utf-8' } });
    return new Response('non trovato', { status: 404 });
  },
};

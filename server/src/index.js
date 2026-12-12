/* Server delle partite, prima prova (12/12). Per ora la stanza fa solo da eco: riceve un messaggio,
   lo conta nel suo SQLite e risponde. Serve a provare che la strada telefono → Cloudflare → stanza funziona.
   Le regole della partita arriveranno nel modulo condiviso con il gioco e il computer avversario. */
import { DurableObject } from 'cloudflare:workers';

export class Stanza extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    // Una tabella sola: quanti messaggi ha ricevuto la stanza da quando esiste.
    ctx.storage.sql.exec('CREATE TABLE IF NOT EXISTS conta (id INTEGER PRIMARY KEY, n INTEGER)');
  }

  async fetch(req) {
    // /dove: in che centro dati di Cloudflare sta girando la stanza (sigla tipo FRA = Francoforte).
    if (new URL(req.url).pathname.endsWith('/dove')) {
      const t = await (await fetch('https://cloudflare.com/cdn-cgi/trace')).text();
      return new Response((t.match(/colo=(\w+)/) || [])[1] || '?');
    }
    const [telefono, stanza] = Object.values(new WebSocketPair());
    // acceptWebSocket lascia dormire la stanza tra un messaggio e l'altro, così non consuma tempo.
    this.ctx.acceptWebSocket(stanza);
    return new Response(null, { status: 101, webSocket: telefono });
  }

  async webSocketMessage(ws, msg) {
    const sql = this.ctx.storage.sql;
    sql.exec('INSERT INTO conta (id, n) VALUES (1, 1) ON CONFLICT(id) DO UPDATE SET n = n + 1');
    const n = sql.exec('SELECT n FROM conta WHERE id = 1').one().n;
    ws.send(JSON.stringify({ eco: String(msg).slice(0, 200), n, ora: Date.now() }));
  }

  async webSocketClose(ws, code) {
    ws.close(code, 'ciao');
  }
}

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    // Indirizzo di una stanza: /stanza/<nome>, sempre con WebSocket.
    const m = url.pathname.match(/^\/stanza\/([a-z0-9-]{1,40})(\/dove)?$/);
    if (m) {
      // Le stanze nascono in Europa occidentale, vicino ai giocatori, anche se la prima richiesta arriva da lontano.
      const stanza = env.STANZE.get(env.STANZE.idFromName(m[1]), { locationHint: 'weur' });
      if (m[2]) return stanza.fetch(req);
      if (req.headers.get('Upgrade') !== 'websocket') return new Response('serve un WebSocket', { status: 426 });
      return stanza.fetch(req);
    }
    if (url.pathname === '/') return new Response('server delle partite: acceso', { headers: { 'content-type': 'text/plain; charset=utf-8' } });
    return new Response('non trovato', { status: 404 });
  },
};

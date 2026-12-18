/* Il ponte con Google Play nell'app Android (PR 3c, Alex 18/12). L'app è una TWA fatta con PWABuilder, con Google
   Play Billing attivo: lì la pagina ha la Digital Goods API (prezzi, acquisti fatti, consumo) e la Payment Request
   col metodo di Google Play (il pagamento). Se c'è, mette window.__negozio come lo vuole la home (avvio.js, «Il
   negozio»): prezzi, compra, finisci, sospesi. Fuori dall'app Android (browser, iPhone) la Digital Goods API non c'è
   o non risponde: niente ponte, quindi niente tasto «Compra».
   La ricevuta per il server è { prodotto, token }: il server la controlla con Google e solo allora apre la cassa;
   dopo la consegna il server consuma l'acquisto con Google, così la stessa cassa si può ricomprare. finisci() lo
   consuma dal telefono, solo se il server non ci è riuscito. */
import { HOME_NUOVA as H } from '../../config.js';

const G = H.negozio.google;

// il prezzo come lo dice Google, nella valuta e nella lingua di chi compra
function prezzoDa(p, lingua) {
  if (!p || p.value == null || !p.currency) return null;
  try { return new Intl.NumberFormat(lingua || 'it-IT', { style: 'currency', currency: p.currency }).format(Number(p.value)); } catch { return null; }
}

/** Prepara il ponte con Google Play; true se c'è (dentro l'app Android con Google Play Billing), se no false. */
export async function ponteGoogle(win = window) {
  // un ponte messo da un'altra app (l'app iOS con la 3b) resta il suo
  if (win.__negozio) return false;
  if (typeof win.getDigitalGoodsService !== 'function' || typeof win.PaymentRequest !== 'function') return false;
  let servizio = null;
  try { servizio = await win.getDigitalGoodsService(G.metodo); } catch { servizio = null; }
  if (!servizio) return false;
  win.__negozio = {
    /* I prezzi di Google, nella valuta e con le tasse di chi compra. Se Google non risponde (nella build 3 la prima
       volta dava «clientAppError») si richiede qualche volta, poco dopo; alla fine l'errore passa alla home. */
    async prezzi(prodotti) {
      const P = H.negozio.prezzi, lingua = win.navigator && win.navigator.language;
      for (let i = 1; ; i++) {
        try {
          const dettagli = await servizio.getDetails(prodotti);
          return Object.fromEntries((dettagli || []).map((d) => [d.itemId, prezzoDa(d.price, lingua)]).filter(([, p]) => p));
        } catch (e) {
          if (i >= P.tentativi) throw e;
          await new Promise((si) => setTimeout(si, P.attesa));
        }
      }
    },
    async compra(prodotto) {
      // il totale lo decide Google: qui serve solo perché la Payment Request lo chiede
      const richiesta = new win.PaymentRequest([{ supportedMethods: G.metodo, data: { sku: prodotto } }], { total: { label: 'Totale', amount: { currency: 'EUR', value: '0' } } });
      let r;
      try { r = await richiesta.show(); } catch (e) {
        // chi chiude la finestra di Google non compra niente
        if (e && e.name === 'AbortError') return null;
        throw e;
      }
      const token = r.details && (r.details.purchaseToken || r.details.token);
      try { await r.complete('success'); } catch { /* la finestra di Google si chiude comunque */ }
      return token ? { piattaforma: 'google', ricevuta: { prodotto, token } } : null;
    },
    // consumato, l'acquisto esce dai sospesi e la stessa cassa si può ricomprare
    async finisci(ricevuta) { if (ricevuta && ricevuta.token) await servizio.consume(ricevuta.token); },
    // pagati ma non ancora consumati (rete caduta subito dopo il pagamento): la home li manda al server entrando
    async sospesi() {
      const fatti = (await servizio.listPurchases()) || [];
      return fatti.filter((a) => a && a.itemId && a.purchaseToken).map((a) => ({ piattaforma: 'google', ricevuta: { prodotto: a.itemId, token: a.purchaseToken } }));
    },
  };
  return true;
}

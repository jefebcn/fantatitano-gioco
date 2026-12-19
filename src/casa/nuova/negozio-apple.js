/* Il ponte con l'App Store nell'app iOS (Alex 18/12, versione 1.3). L'app è il sito aperto nel guscio nativo
   (Capacitor): il guscio ha il plugin AcquistiApple (StoreKit 2, nel repository dell'app), che qui si usa per mettere
   window.__negozio come lo vuole la home (avvio.js, «Il negozio»): prezzi, compra, finisci, sospesi.
   Su iPhone e iPad si compra solo con l'App Store: niente Google Play e nessun link a pagamenti fuori (regola 3.1.1).
   La ricevuta per il server è { prodotto, transazione }, con l'ID della transazione di Apple: il server la controlla
   con l'App Store Server API e solo allora apre la cassa; poi finisci() chiude la transazione (finish), così la stessa
   cassa si può ricomprare. Un acquisto in attesa (per esempio «Chiedi di acquistare») arriva più tardi: StoreKit lo
   avvisa e la home lo manda al server con gli altri sospesi. */

/** Prepara il ponte con l'App Store; true se c'è (dentro l'app iOS con il plugin), se no false. */
export async function ponteApple(win = window) {
  if (win.__negozio) return false;
  const C = win.Capacitor, P = C && C.Plugins && C.Plugins.AcquistiApple;
  if (!P || !C.getPlatform || C.getPlatform() !== 'ios') return false;
  win.__negozio = {
    // i prezzi dell'App Store (displayPrice), nella valuta e con le tasse di chi compra
    async prezzi(prodotti) {
      const r = await P.prodotti({ ids: prodotti });
      // il negozio (paese) e la valuta dell'App Store per questi prezzi: li legge la home per il proprietario
      win.__negozio.ultimo = { paese: (r && r.paese) || '', valuta: (r && r.valuta) || '', lingua: (r && r.lingua) || '', dettagli: (r && r.dettagli) || null, grezzi: (r && r.prezzi) || {} };
      return Object.fromEntries(Object.entries((r && r.prezzi) || {}).filter(([, p]) => typeof p === 'string' && p));
    },
    /* L'acquisto: { piattaforma, ricevuta } se è pagato, null se chi compra ha annullato, { stato: 'attesa' } se aspetta
       un'approvazione. Un acquisto fallito arriva come errore. */
    async compra(prodotto) {
      const r = await P.compra({ prodotto });
      if (!r || r.stato === 'annullato') return null;
      if (r.stato === 'attesa') return { stato: 'attesa' };
      if (r.stato !== 'fatto' || !r.transazione) throw new Error('acquisto senza transazione');
      return { piattaforma: 'apple', ricevuta: { prodotto: r.prodotto || prodotto, transazione: String(r.transazione) } };
    },
    // consegnata la cassa, la transazione si chiude e la stessa cassa si può ricomprare
    async finisci(ricevuta) {
      const r = await P.finisci({ transazione: ricevuta.transazione });
      if (!r || !r.finita) throw new Error('transazione non trovata');
    },
    // pagate e non ancora chiuse (rete caduta, approvate più tardi): la home le manda al server entrando
    async sospesi() {
      const r = await P.sospesi();
      return ((r && r.acquisti) || []).filter((a) => a && a.prodotto && a.transazione).map((a) => ({ piattaforma: 'apple', ricevuta: { prodotto: a.prodotto, transazione: String(a.transazione) } }));
    },
  };
  // una transazione che arriva mentre si gioca (approvata dopo l'attesa): la home riguarda i sospesi
  try { await P.addListener('transazione', () => win.dispatchEvent(new win.Event('negozio:sospesi'))); } catch { /* resta il controllo all'ingresso */ }
  // è cambiato il negozio dell'App Store (account o paese): la home richiede i prezzi
  try { await P.addListener('negozio', () => win.dispatchEvent(new win.Event('negozio:prezzi'))); } catch { /* restano quelli dell'ingresso */ }
  return true;
}

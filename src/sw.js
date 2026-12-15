/* Il service worker che chiude quello del vecchio calcio 3D. I telefoni che avevano aperto il gioco vecchio hanno in
   memoria la sua pagina: quando il browser controlla se sw.js è cambiato prende questo, che cancella tutta la memoria
   del gioco vecchio (nomi che cominciano con «ft-»), si toglie da solo e ricarica le pagine aperte, che così arrivano
   dalla rete e portano alla home nuova. Non intercetta nessuna richiesta. scripts/pubblica.mjs lo copia in public/. */
self.addEventListener('install', () => self.skipWaiting());

self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys()
    .then((ks) => Promise.all(ks.filter((k) => k.startsWith('ft-')).map((k) => caches.delete(k))))
    .then(() => self.registration.unregister())
    .then(() => self.clients.matchAll({ type: 'window' }))
    .then((pagine) => pagine.forEach((p) => p.navigate(p.url))));
});

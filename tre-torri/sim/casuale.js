/* Il caso della partita: un generatore con seed (mulberry32). Lo stato del generatore è un numero intero salvato
   dove serve, così la stessa partita rigiocata dà sempre gli stessi numeri. */

// Un passo del generatore: dallo stato (intero a 32 bit) restituisce [numero tra 0 e 2^32-1, stato nuovo].
export function avanti(stato) {
  const s = (stato + 0x6d2b79f5) | 0;
  let t = Math.imul(s ^ (s >>> 15), 1 | s);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return [(t ^ (t >>> 14)) >>> 0, s];
}

// Un generatore comodo per chi non deve salvare lo stato (il bot, il simulatore): intero tra 0 e n-1.
export function generatore(seme) {
  let s = seme | 0;
  const intero = (n) => { const [v, nuovo] = avanti(s); s = nuovo; return v % n; };
  return { intero, tra: (a, b) => a + intero(b - a + 1), stato: () => s };
}

// Mescola una lista con il seed con il metodo di Fisher e Yates e restituisce una lista nuova.
export function mescola(lista, seme) {
  const g = generatore(seme), a = lista.slice();
  for (let i = a.length - 1; i > 0; i--) { const j = g.intero(i + 1); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

// Impronta di un testo (FNV-1a a 32 bit) in esadecimale: serve a confrontare due stati finali.
export function impronta(testo) {
  let h = 0x811c9dc5;
  for (let i = 0; i < testo.length; i++) { h ^= testo.charCodeAt(i); h = Math.imul(h, 0x01000193); }
  return (h >>> 0).toString(16).padStart(8, '0');
}

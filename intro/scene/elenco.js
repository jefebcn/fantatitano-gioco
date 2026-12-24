/* Le scene del video, caricate solo quando servono. */
export const SCENE = {
  scalinata: { crea: async () => (await import('./scalinata.js')).crea }, terrazza: { crea: async () => (await import('./terrazza.js')).crea }, titano: { crea: async () => (await import('./titano.js')).crea },
  torre: { crea: async () => (await import('./torre.js')).crea }, volo: { crea: async () => (await import('./volo.js')).crea },
  arrivo: { crea: async () => (await import('./stadio.js')).crea }, azione: { come: 'arrivo' }, festa: { come: 'arrivo' },
  carte: { crea: async () => (await import('./carte.js')).crea }, fermo: { come: 'carte' }, finale: { come: 'scritta1' },
  scritta1: { crea: async () => (await import('./scritte.js')).crea }, scritta2: { come: 'scritta1' }, scritta3: { come: 'scritta1' },
};

// Impacchetta la funzione del server della classifica generale (supabase/funzioni/tretorri-partita) in un file solo,
// con dentro la partita e le regole delle coppe, pronto da pubblicare su Supabase (docs/RICETTE.md).
// Uso: node scripts/funzione.mjs   → supabase/funzioni/tretorri-partita/dist/index.js
import { build } from 'esbuild';

await build({
  entryPoints: ['supabase/funzioni/tretorri-partita/index.js'],
  bundle: true, format: 'esm', platform: 'neutral', target: 'es2022', minify: true, legalComments: 'none',
  outfile: 'supabase/funzioni/tretorri-partita/dist/index.js', logLevel: 'warning',
});
console.log('funzione impacchettata in supabase/funzioni/tretorri-partita/dist/index.js');

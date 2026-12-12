/* Carica nel bucket «personaggi» (cartella 3d/) i personaggi alleggeriti da scripts/personaggi-leggeri.mjs.
   Solo con l'ok di Alex («ok carica»): non sovrascrive e non cancella niente, aggiunge file con un nome nuovo
   (<id><versione>.glb, per esempio cailungo_1_v2.glb) e li fa tenere al telefono un anno (cacheControl).
   Poi si mette la stessa versione in PERSONAGGI.versione (tre-torri/sim/config.js).
   I file restano sul computer di chi lancia lo script: mai nel repo, che è pubblico.
   Uso: SUPABASE_CHIAVE=<chiave di servizio> node scripts/carica-personaggi.mjs <cartella dei .glb leggeri> <versione> */
import fs from 'node:fs';
import path from 'node:path';
import { createClient } from '@supabase/supabase-js';

const INDIRIZZO = 'https://nskgzpbcssnpfuxmbepa.supabase.co';
// un anno, in secondi: il nome cambia a ogni versione, quindi il telefono non vede mai un file vecchio
const TIENI = '31536000';

const [cartella, versione] = process.argv.slice(2);
const chiave = process.env.SUPABASE_CHIAVE;
if (!cartella || !/^_v\d+$/.test(versione || '') || !chiave) {
  console.log('Uso: SUPABASE_CHIAVE=<chiave di servizio> node scripts/carica-personaggi.mjs <cartella dei .glb leggeri> <versione, per esempio _v2>');
  process.exit(1);
}
const sb = createClient(INDIRIZZO, chiave, { auth: { persistSession: false } });
let guai = 0;
for (const nome of fs.readdirSync(cartella).filter((f) => f.endsWith('.glb')).sort()) {
  const dove = `3d/${path.basename(nome, '.glb')}${versione}.glb`;
  const { error } = await sb.storage.from('personaggi').upload(dove, fs.readFileSync(path.join(cartella, nome)), {
    contentType: 'model/gltf-binary', cacheControl: TIENI, upsert: false,
  });
  if (error) guai++;
  console.log(error ? `✗ ${dove}: ${error.message}` : `✓ ${dove}`);
}
console.log(guai ? `${guai} file non caricati` : `fatto: ora PERSONAGGI.versione = '${versione}' in tre-torri/sim/config.js`);
process.exitCode = guai ? 1 : 0;

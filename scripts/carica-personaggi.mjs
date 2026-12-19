/* Carica nel bucket «personaggi» (cartella 3d/) i personaggi alleggeriti da scripts/personaggi-leggeri.mjs.
   Solo con l'ok di Alex («ok carica»): non sovrascrive e non cancella niente, aggiunge file con un nome nuovo
   (<id><versione>.glb, per esempio cailungo_1_v2.glb) e li fa tenere al telefono un anno (cacheControl).
   Poi si mette la stessa versione in PERSONAGGI.versione (tre-torri/sim/config.js).
   I file restano sul computer di chi lancia lo script: mai nel repo, che è pubblico.
   Uso: SUPABASE_CHIAVE=<chiave di servizio> node scripts/carica-personaggi.mjs <cartella dei .glb leggeri> <versione>
   (in una sessione cloud con la chiave tra i segreti di rete: NODE_USE_ENV_PROXY=1 SUPABASE_CHIAVE=proxy-injected) */
import fs from 'node:fs';
import path from 'node:path';

const INDIRIZZO = 'https://nskgzpbcssnpfuxmbepa.supabase.co';
// un anno, in secondi: il nome cambia a ogni versione, quindi il telefono non vede mai un file vecchio
const TIENI = '31536000';

const [cartella, versione] = process.argv.slice(2);
const chiave = process.env.SUPABASE_CHIAVE;
if (!cartella || !/^_v\d+$/.test(versione || '') || !chiave) {
  console.log('Uso: SUPABASE_CHIAVE=<chiave di servizio> node scripts/carica-personaggi.mjs <cartella dei .glb leggeri> <versione, per esempio _v2>');
  process.exit(1);
}
/* La chiave va nell'intestazione «apikey»: così valgono sia le chiavi segrete nuove (sb_secret_…) sia la service_role
   vecchia, e in una sessione cloud la mette il proxy al posto del segnaposto. La vecchia, che è un JWT, va anche
   in Authorization; una chiave segreta nuova lì viene rifiutata. */
const intestazioni = { apikey: chiave, 'content-type': 'model/gltf-binary', 'cache-control': `max-age=${TIENI}`, 'x-upsert': 'false' };
if (chiave.startsWith('eyJ')) intestazioni.authorization = `Bearer ${chiave}`;
let guai = 0;
for (const nome of fs.readdirSync(cartella).filter((f) => f.endsWith('.glb')).sort()) {
  const dove = `3d/${path.basename(nome, '.glb')}${versione}.glb`;
  const r = await fetch(`${INDIRIZZO}/storage/v1/object/personaggi/${dove}`, {
    method: 'POST', headers: intestazioni, body: fs.readFileSync(path.join(cartella, nome)),
  });
  const testo = r.ok ? '' : await r.text();
  // già caricato in un giro prima: con upsert spento non si tocca, va bene così
  const gia = /Duplicate|already exists/i.test(testo);
  if (!r.ok && !gia) guai++;
  console.log(r.ok ? `✓ ${dove}` : gia ? `= ${dove} c'era già` : `✗ ${dove}: ${r.status} ${testo}`);
}
console.log(guai ? `${guai} file non caricati` : `fatto: ora PERSONAGGI.versione = '${versione}' in tre-torri/sim/config.js`);
process.exitCode = guai ? 1 : 0;

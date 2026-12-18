/* I numeri della Squadra stanno in due posti: HOME_NUOVA.squadra (src/config.js), che la home usa per i moduli, e il
   database (supabase/013-tretorri-squadre.sql), che li fa rispettare. Questa prova controlla che siano gli stessi.
   Uso: node scripts/prove/squadra-numeri.mjs */
import { readFileSync } from 'node:fs';
import { HOME_NUOVA } from '../../src/config.js';

const Q = HOME_NUOVA.squadra, sql = readFileSync(new URL('../../supabase/013-tretorri-squadre.sql', import.meta.url), 'utf8');
const guai = [];
const ok = (c, cosa) => { if (!c) guai.push(cosa); };
const conta = (re) => (sql.match(re) || []).length;

ok(conta(new RegExp(`forma between 0 and ${Q.forme.length - 1}\\b`, 'g')) >= 1 && conta(new RegExp(`p_forma not between 0 and ${Q.forme.length - 1}\\b`, 'g')) === 2, `forme: ${Q.forme.length} qui, altre nel database`);
ok(conta(new RegExp(`colore between 0 and ${Q.colori.length - 1}\\b`, 'g')) >= 1 && conta(new RegExp(`p_colore not between 0 and ${Q.colori.length - 1}\\b`, 'g')) === 2, `colori: ${Q.colori.length} qui, altri nel database`);
ok(conta(new RegExp(`>= ${Q.massimo} then return 'piena'`, 'g')) === 2 && conta(new RegExp(`::int < ${Q.massimo}\\b`, 'g')) === 1, `massimo ${Q.massimo} non uguale nel database`);
ok(sql.includes(`char_length(nome) between ${Q.nome[0]} and ${Q.nome[1]}`) && sql.includes(`tretorri_testo_squadra(p_nome, ${Q.nome[1]})`) && sql.includes(`char_length(n) < ${Q.nome[0]}`), `nome da ${Q.nome[0]} a ${Q.nome[1]} non uguale nel database`);
ok(sql.includes(`char_length(frase) <= ${Q.frase}`) && conta(new RegExp(`tretorri_testo_squadra\\(p_frase, ${Q.frase}\\)`, 'g')) === 2, `frase fino a ${Q.frase} non uguale nel database`);
const tetto = Number((sql.match(/coppe_min between 0 and (\d+)/) || [])[1]);
ok(Q.coppe[0] === 0 && Q.coppe.every((c, i) => Number.isInteger(c) && (i === 0 || c > Q.coppe[i - 1])) && Q.coppe.at(-1) <= tetto, `coppe per entrare ${Q.coppe} oltre ${tetto}`);
ok(Q.colori.every((c) => /^#[0-9A-F]{6}$/i.test(c)), 'colori non nella forma #RRGGBB');

if (guai.length) { console.error(`Squadra: numeri diversi\n- ${guai.join('\n- ')}`); process.exit(1); }
console.log('Squadra: i numeri della home e del database sono gli stessi');

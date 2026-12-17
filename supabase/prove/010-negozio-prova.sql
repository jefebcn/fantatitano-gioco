-- Prova di supabase/010-tretorri-negozio.sql su un Postgres locale (dopo le prove della 007 e della 008 e la 009,
-- nello stesso database): le carte vendibili solo con l'ultima adesione col consenso commerciale; un acquisto
-- consegnato una volta sola; un profilo cancellato lascia i suoi acquisti senza nome; niente accesso da fuori.
-- Uso: psql -v ON_ERROR_STOP=1 -d <database di prova> -f supabase/prove/007-coppe-prova.sql -f supabase/prove/008-progressi-prova.sql -f supabase/009-tretorri-livelli-partita.sql -f supabase/prove/010-negozio-prova.sql
\set ON_ERROR_STOP 1
create table if not exists public.adesioni_giocatori (id bigserial primary key, player_id text, scelta text, sponsor boolean,
  maggiorenne boolean, stato text, verificato_at timestamptz, ritirato_at timestamptz, created_at timestamptz default now());
\i supabase/010-tretorri-negozio.sql
\i supabase/010-tretorri-negozio.sql
create or replace function pg_temp.vero(cond boolean, cosa text) returns void language plpgsql as $$ begin if cond is not true then raise exception 'PROVA FALLITA: %', cosa; end if; end $$;

-- le adesioni: a col consenso; b col consenso prima e poi senza (vale l'ultima); c ritirato; d minorenne; e in attesa
insert into public.adesioni_giocatori (player_id, scelta, sponsor, maggiorenne, stato, verificato_at, ritirato_at, created_at) values
  ('a_1', 'aderisco', true, true, 'verificato', now(), null, now() - interval '1 day'),
  ('b_2', 'aderisco', true, true, 'verificato', now(), null, now() - interval '3 day'),
  ('b_2', 'aderisco', false, true, 'verificato', now(), null, now() - interval '1 day'),
  ('c_3', 'aderisco', true, true, 'verificato', now(), now(), now()),
  ('d_4', 'aderisco', true, false, 'verificato', now(), null, now()),
  ('e_5', 'aderisco', true, true, 'attesa', null, null, now());
select pg_temp.vero((select tretorri_srv_negozio('t1')->'vendibili') = '["a_1"]'::jsonb, 'carte vendibili: ' || (select tretorri_srv_negozio('t1')->>'vendibili'));

-- un acquisto: scritto insieme al progresso, la seconda volta «gia»
insert into public.tretorri_coppe (user_id) values ('n1') on conflict do nothing;
select pg_temp.vero((select tretorri_srv_compra('n1', (select versione from tretorri_coppe where user_id = 'n1'), '{"v":2}', '{"piattaforma":"prova","transazione":"tx1","prodotto":"tretorri.cassa.piccola","contenuto":{"cassa":"piccola"}}')) ? 'versione', 'il primo acquisto non si scrive');
select pg_temp.vero((select tretorri_srv_compra('n1', (select versione from tretorri_coppe where user_id = 'n1'), '{"v":2}', '{"piattaforma":"prova","transazione":"tx1","prodotto":"tretorri.cassa.piccola"}'))->>'gia' = 'true', 'lo stesso acquisto si scrive due volte');
select pg_temp.vero((select count(*) from tretorri_acquisti where transazione = 'tx1') = 1, 'due righe per lo stesso acquisto');
select pg_temp.vero((select tretorri_srv_negozio('n1')->>'oggi') = '1', 'le casse di oggi');
-- versione vecchia: niente
select pg_temp.vero((select tretorri_srv_compra('n1', -5, '{"v":2}', '{"piattaforma":"prova","transazione":"tx2","prodotto":"tretorri.cassa.piccola"}')) is null, 'si scrive su una versione vecchia');
select pg_temp.vero((select count(*) from tretorri_acquisti where transazione = 'tx2') = 0, 'l''acquisto rifiutato resta scritto');

-- il profilo cancellato: l'acquisto resta, senza nome
insert into public.profiles (id) values ('n1') on conflict do nothing;
delete from public.profiles where id = 'n1';
select pg_temp.vero((select user_id from tretorri_acquisti where transazione = 'tx1') is null, 'l''acquisto resta col nome');
select pg_temp.vero((select count(*) from tretorri_acquisti where transazione = 'tx1') = 1, 'l''acquisto sparisce: si potrebbe consegnare due volte');

-- niente accesso da fuori
select pg_temp.vero(not has_table_privilege('anon', 'public.tretorri_acquisti', 'select') and not has_table_privilege('authenticated', 'public.tretorri_acquisti', 'select'), 'acquisti leggibili da fuori');
select pg_temp.vero(not has_function_privilege('authenticated', 'public.tretorri_srv_compra(text, integer, jsonb, jsonb)', 'execute') and not has_function_privilege('anon', 'public.tretorri_srv_negozio(text)', 'execute'), 'funzioni del negozio per tutti');
select 'negozio sul server: tutto a posto';

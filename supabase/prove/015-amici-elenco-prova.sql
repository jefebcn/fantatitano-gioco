-- Prova di supabase/015-tretorri-amici-elenco.sql su un Postgres locale, dopo le prove della 006 e della 012 nello
-- stesso database. Controlla: le righe di prima con in più coppe, esperienza, il mazzo in uso e l'ultimo passaggio;
-- l'ultimo passaggio solo per chi è amico; un progresso storto non rompe l'elenco; niente accesso per anon.
-- Uso: psql -v ON_ERROR_STOP=1 -d <database di prova> -f supabase/prove/006-beta-prova.sql
--        -f supabase/prove/012-amici-prova.sql -f supabase/prove/015-amici-elenco-prova.sql
\set ON_ERROR_STOP 1
create table if not exists public.tretorri_coppe (user_id text primary key, coppe integer not null default 0);
alter table public.tretorri_coppe add column if not exists dati jsonb;
\i supabase/015-tretorri-amici-elenco.sql
\i supabase/015-tretorri-amici-elenco.sql
create or replace function pg_temp.vero(cond boolean, cosa text) returns void language plpgsql as $$ begin if cond is not true then raise exception 'PROVA FALLITA: %', cosa; end if; end $$;

-- alex è amico di t2 e ha chiesto l'amicizia a x
delete from public.tretorri_amici where 'alex' in (da, a);
insert into public.tretorri_amici (da, a, stato) values ('alex', 't2', 'amici'), ('alex', 'x', 'chiesta');
insert into public.tretorri_eventi (user_id, evento, piattaforma) values ('x', 'partita_fine', 'web');
set prova.utente = 'alex';
create temp table amico as select x->>'id' as id from jsonb_array_elements(public.tretorri_amici()) x where x->>'stato' = 'amici' limit 1;
select pg_temp.vero((select count(*) from amico) = 1, 'alex senza amici: ' || public.tretorri_amici()::text);
-- l'amico ha un progresso e è passato nel gioco poco fa
insert into public.tretorri_coppe (user_id, coppe, dati) select id, 1240, '{"esperienza": 900, "attivo": 1, "mazzi": [["a"], ["tordella", "fallo"]]}' from amico
  on conflict (user_id) do update set coppe = excluded.coppe, dati = excluded.dati;
insert into public.tretorri_eventi (user_id, evento, piattaforma, creato_at) select id, 'partita_fine', 'web', now() - interval '2 minutes' from amico;
select pg_temp.vero((select x->>'coppe' = '1240' and x->>'esperienza' = '900' and x->'mazzo' = '["tordella", "fallo"]'::jsonb and x->>'visto' is not null
  from jsonb_array_elements(public.tretorri_amici()) x where x->>'id' = (select id from amico)), 'coppe, livello e mazzo: ' || public.tretorri_amici()::text);
-- chi non è ancora amico: niente ultimo passaggio
select pg_temp.vero(not exists (select 1 from jsonb_array_elements(public.tretorri_amici()) x where x->>'stato' <> 'amici' and x->>'visto' is not null), 'ultimo passaggio a chi non è amico');
-- un progresso storto: zero e mazzo vuoto, l'elenco resta
update public.tretorri_coppe set dati = '{"esperienza": "tanta", "attivo": "x", "mazzi": 5}' where user_id = (select id from amico);
select pg_temp.vero((select x->>'esperienza' = '0' and x->'mazzo' = '[]'::jsonb from jsonb_array_elements(public.tretorri_amici()) x where x->>'id' = (select id from amico)), 'progresso storto: ' || public.tretorri_amici()::text);
select pg_temp.vero(not has_function_privilege('anon', 'public.tretorri_amici()', 'execute'), 'elenco aperto ad anon');
select 'elenco degli amici: tutto a posto';

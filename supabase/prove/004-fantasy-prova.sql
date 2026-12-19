-- Prova di supabase/004-tretorri-fantasy.sql su un Postgres locale vuoto (mai sul database dell'app).
-- Uso: psql -v ON_ERROR_STOP=1 -d <database di prova> -f supabase/prove/004-fantasy-prova.sql
-- Crea i ruoli, current_user_id() e le tabelle dell'app che la funzione legge (solo le colonne che usa), carica il
-- file due volte e controlla: si vede solo chi ha fatto l'accesso, formazione fatta o da fare, nessuna scrittura.
\set ON_ERROR_STOP 1
do $$ begin
  if not exists (select 1 from pg_roles where rolname = 'anon') then create role anon; end if;
  if not exists (select 1 from pg_roles where rolname = 'authenticated') then create role authenticated; end if;
end $$;
-- al posto dell'accesso vero: l'utente è quello scritto in prova.utente
create or replace function public.current_user_id() returns text language sql stable as $$ select nullif(current_setting('prova.utente', true), '') $$;
create table public.leagues (id uuid primary key, name text, short_name text, started boolean, created_at timestamptz default now());
create table public.league_members (id uuid primary key, league_id uuid, user_id text);
create table public.lineups (league_id uuid, member_id uuid, matchday integer, lineup jsonb);
create table public.matchday_locks (matchday integer primary key, lock_at timestamptz);
insert into public.leagues values
  ('00000000-0000-0000-0000-00000000000a', 'Lega del Titano', 'Titano', true, now() - interval '2 day'),
  ('00000000-0000-0000-0000-00000000000b', 'Amici del Borgo', '', true, now() - interval '1 day'),
  ('00000000-0000-0000-0000-00000000000c', 'Lega di altri', null, true, now());
insert into public.league_members values
  ('00000000-0000-0000-0000-0000000000a1', '00000000-0000-0000-0000-00000000000a', 'u1'),
  ('00000000-0000-0000-0000-0000000000b1', '00000000-0000-0000-0000-00000000000b', 'u1'),
  ('00000000-0000-0000-0000-0000000000c2', '00000000-0000-0000-0000-00000000000c', 'u2');
insert into public.matchday_locks values (13, now() - interval '3 day'), (14, now() + interval '5 hour'), (15, now() + interval '8 day');
-- u1 ha consegnato la 14 nella prima lega, non nella seconda (e una vecchia, che non conta)
insert into public.lineups values
  ('00000000-0000-0000-0000-00000000000a', '00000000-0000-0000-0000-0000000000a1', 14, '{}'),
  ('00000000-0000-0000-0000-00000000000b', '00000000-0000-0000-0000-0000000000b1', 13, '{}');
\i supabase/004-tretorri-fantasy.sql
\i supabase/004-tretorri-fantasy.sql

create or replace function pg_temp.vero(cond boolean, cosa text) returns void language plpgsql as $$ begin if cond is not true then raise exception 'PROVA FALLITA: %', cosa; end if; end $$;

-- la funzione non prende parametri: l'utente lo dice solo il token
select pg_temp.vero((select pronargs = 0 from pg_proc where proname = 'tretorri_mio_fantasy'), 'la funzione accetta parametri');
select pg_temp.vero(not has_function_privilege('anon', 'public.tretorri_mio_fantasy()', 'execute'), 'anon può chiamarla');
select pg_temp.vero(has_function_privilege('authenticated', 'public.tretorri_mio_fantasy()', 'execute'), 'chi ha fatto l''accesso non può chiamarla');
select pg_temp.vero(provolatile = 's', 'la funzione non è di sola lettura') from pg_proc where proname = 'tretorri_mio_fantasy';

set prova.utente = 'u1';
select pg_temp.vero((select count(*) from public.tretorri_mio_fantasy()) = 2, 'u1 non vede esattamente le sue due leghe');
select pg_temp.vero((select bool_and(giornata = 14) from public.tretorri_mio_fantasy()), 'la prossima giornata non è la 14');
select pg_temp.vero((select fatta from public.tretorri_mio_fantasy() where lega = 'Titano'), 'la formazione consegnata non risulta fatta');
select pg_temp.vero((select not fatta from public.tretorri_mio_fantasy() where lega = 'Amici del Borgo'), 'nome corto vuoto: non usa il nome intero, o la formazione risulta fatta');
select pg_temp.vero(not exists (select 1 from public.tretorri_mio_fantasy() where lega = 'Lega di altri'), 'u1 vede la lega di un altro');

-- senza accesso: niente
reset prova.utente;
select pg_temp.vero((select count(*) from public.tretorri_mio_fantasy()) = 0, 'senza accesso si vede qualcosa');

-- senza giornate future: le leghe ci sono, ma niente scadenza e niente «fatta»
set prova.utente = 'u1';
delete from public.matchday_locks where lock_at > now();
select pg_temp.vero((select bool_and(giornata is null and scade_at is null and not fatta) from public.tretorri_mio_fantasy()), 'senza giornate future c''è una scadenza');

-- le tabelle dell'app non sono cambiate
select pg_temp.vero((select count(*) from public.lineups) = 2 and (select count(*) from public.leagues) = 3, 'tabelle dell''app cambiate');
\echo 'fantasy: tutto a posto'

-- Prova di supabase/005-tretorri-classifica.sql su un Postgres locale vuoto (mai sul database dell'app).
-- Uso: psql -v ON_ERROR_STOP=1 -d <database di prova> -f supabase/prove/005-classifica-prova.sql
-- Crea i ruoli, current_user_id() e le tabelle che la funzione legge (solo le colonne che usa), carica il file due
-- volte e controlla: solo le proprie leghe, solo chi gioca più chi chiede, solo coppe e record, niente sospesi,
-- coppe strane ignorate, nessuna scrittura.
\set ON_ERROR_STOP 1
do $$ begin
  if not exists (select 1 from pg_roles where rolname = 'anon') then create role anon; end if;
  if not exists (select 1 from pg_roles where rolname = 'authenticated') then create role authenticated; end if;
end $$;
-- al posto dell'accesso vero: l'utente è quello scritto in prova.utente
create or replace function public.current_user_id() returns text language sql stable as $$ select nullif(current_setting('prova.utente', true), '') $$;
create table public.leagues (id uuid primary key, name text, short_name text, created_at timestamptz default now());
create table public.league_members (id uuid primary key, league_id uuid, user_id text, team_name text, owner_name text,
  color text, initials text, crest_url text);
create table public.profiles (id text primary key, sospeso boolean);
create table public.tretorri_progressi (user_id text primary key, dati jsonb, aggiornato_at timestamptz default now());
insert into public.leagues values
  ('00000000-0000-0000-0000-00000000000a', 'Lega del Titano', 'Titano', now() - interval '2 day'),
  ('00000000-0000-0000-0000-00000000000b', 'Amici del Borgo', '', now() - interval '1 day'),
  ('00000000-0000-0000-0000-00000000000c', 'Lega di altri', null, now());
-- u1 è in a e b; in a ci sono anche u2 (gioca), u3 (non gioca), u4 (sospeso, gioca), u5 (coppe strane)
insert into public.league_members values
  ('00000000-0000-0000-0000-0000000000a1', '00000000-0000-0000-0000-00000000000a', 'u1', 'Lupi', 'Alex', '#7B4DFF', 'LU', 'https://x/1.png'),
  ('00000000-0000-0000-0000-0000000000a2', '00000000-0000-0000-0000-00000000000a', 'u2', 'Falchi', 'Bea', '#FF4D4D', 'FA', null),
  ('00000000-0000-0000-0000-0000000000a3', '00000000-0000-0000-0000-00000000000a', 'u3', 'Orsi', 'Ciro', null, 'OR', null),
  ('00000000-0000-0000-0000-0000000000a4', '00000000-0000-0000-0000-00000000000a', 'u4', 'Volpi', 'Dino', null, 'VO', null),
  ('00000000-0000-0000-0000-0000000000a5', '00000000-0000-0000-0000-00000000000a', 'u5', 'Gufi', 'Eva', null, 'GU', null),
  ('00000000-0000-0000-0000-0000000000b1', '00000000-0000-0000-0000-00000000000b', 'u1', 'Lupi B', 'Alex', null, 'LB', null),
  ('00000000-0000-0000-0000-0000000000c2', '00000000-0000-0000-0000-00000000000c', 'u2', 'Falchi C', 'Bea', null, 'FC', null),
  ('00000000-0000-0000-0000-0000000000c6', '00000000-0000-0000-0000-00000000000c', 'u6', 'Lontani', 'Fede', null, 'LO', null);
insert into public.profiles values ('u1', false), ('u2', null), ('u4', true);
insert into public.tretorri_progressi (user_id, dati) values
  ('u2', '{"coppe": 340, "record": 400, "nome": "segreto", "monete": 999}'),
  ('u4', '{"coppe": 900, "record": 900}'),
  ('u5', '{"coppe": "tante", "record": -5}'),
  ('u6', '{"coppe": 50, "record": 50}');
\i supabase/005-tretorri-classifica.sql
\i supabase/005-tretorri-classifica.sql

create or replace function pg_temp.vero(cond boolean, cosa text) returns void language plpgsql as $$ begin if cond is not true then raise exception 'PROVA FALLITA: %', cosa; end if; end $$;

select pg_temp.vero((select pronargs = 0 from pg_proc where proname = 'tretorri_classifica_lega'), 'la funzione accetta parametri');
select pg_temp.vero(not has_function_privilege('anon', 'public.tretorri_classifica_lega()', 'execute'), 'anon può chiamarla');
select pg_temp.vero(has_function_privilege('authenticated', 'public.tretorri_classifica_lega()', 'execute'), 'chi ha fatto l''accesso non può chiamarla');
select pg_temp.vero(provolatile = 's', 'la funzione non è di sola lettura') from pg_proc where proname = 'tretorri_classifica_lega';
-- dal salvataggio escono solo coppe e record: nessuna colonna col nome o i dati del gioco
select pg_temp.vero(not exists (select 1 from unnest((select proargnames from pg_proc where proname = 'tretorri_classifica_lega')) a where a in ('dati', 'nome', 'monete')), 'escono altri dati del salvataggio');

-- u1 ha ancora nessun salvataggio: in a vede sé stesso (coppe vuote) e u2; non u3 (non gioca), u4 (sospeso), u5 (coppe strane)
set prova.utente = 'u1';
select pg_temp.vero((select count(distinct lega_id) from public.tretorri_classifica_lega()) = 2, 'u1 non vede esattamente le sue due leghe');
select pg_temp.vero(not exists (select 1 from public.tretorri_classifica_lega() where lega = 'Lega di altri' or squadra = 'Lontani'), 'u1 vede la lega di un altro');
select pg_temp.vero((select count(*) from public.tretorri_classifica_lega() where lega = 'Titano') = 2, 'in Titano non ci sono esattamente u1 e u2');
select pg_temp.vero((select iscritti from public.tretorri_classifica_lega() where lega = 'Titano' limit 1) = 5, 'gli iscritti di Titano non sono 5');
select pg_temp.vero((select io and coppe is null from public.tretorri_classifica_lega() where squadra = 'Lupi'), 'la riga di u1 senza salvataggio è sbagliata');
select pg_temp.vero((select not io and coppe = 340 and record = 400 and allenatore = 'Bea' from public.tretorri_classifica_lega() where squadra = 'Falchi'), 'la riga di u2 è sbagliata');
select pg_temp.vero(not exists (select 1 from public.tretorri_classifica_lega() where squadra in ('Volpi', 'Gufi', 'Orsi')), 'c''è un sospeso, uno con coppe strane o uno che non gioca');
select pg_temp.vero((select count(*) from public.tretorri_classifica_lega() where lega = 'Amici del Borgo') = 1, 'nome corto vuoto: non usa il nome intero, o in Borgo non c''è solo u1');

-- u2 ha due leghe e un salvataggio: si vede in tutte e due
set prova.utente = 'u2';
select pg_temp.vero((select count(*) from public.tretorri_classifica_lega() where io) = 2, 'u2 non si vede nelle sue due leghe');
select pg_temp.vero((select coppe from public.tretorri_classifica_lega() where lega = 'Lega di altri' and squadra = 'Lontani') = 50, 'u2 non vede u6 nella sua lega');

-- senza accesso: niente
reset prova.utente;
select pg_temp.vero((select count(*) from public.tretorri_classifica_lega()) = 0, 'senza accesso si vede qualcosa');

-- le tabelle non sono cambiate
select pg_temp.vero((select count(*) from public.tretorri_progressi) = 4 and (select count(*) from public.league_members) = 8, 'tabelle cambiate');
\echo 'classifica: tutto a posto'

-- Prova di supabase/006-tretorri-beta.sql su un Postgres locale vuoto (mai sul database dell'app).
-- Uso: psql -v ON_ERROR_STOP=1 -d <database di prova> -f supabase/prove/006-beta-prova.sql
-- Controlla: chi entra (proprietario sempre, tester solo con la beta aperta, gli altri mai), eventi solo dai tester
-- e solo quelli della lista, dati piccoli, segnalazioni, riassunto solo per il proprietario, niente accesso diretto.
\set ON_ERROR_STOP 1
do $$ begin
  if not exists (select 1 from pg_roles where rolname = 'anon') then create role anon; end if;
  if not exists (select 1 from pg_roles where rolname = 'authenticated') then create role authenticated; end if;
end $$;
create or replace function public.current_user_id() returns text language sql stable as $$ select nullif(current_setting('prova.utente', true), '') $$;
create table public.profiles (id text primary key, is_owner boolean);
create or replace function public.is_owner() returns boolean language sql stable security definer set search_path = public as $$
  select coalesce((select is_owner from public.profiles where id = public.current_user_id()), false) $$;
create table public.league_members (id uuid primary key default gen_random_uuid(), league_id uuid, user_id text, team_name text, created_at timestamptz default now());
insert into public.profiles values ('alex', true), ('t1', false), ('x', false);
insert into public.league_members (user_id, team_name) values ('t1', 'Falchi');
\i supabase/006-tretorri-beta.sql
\i supabase/006-tretorri-beta.sql
insert into public.tretorri_beta (user_id) values ('t1');

create or replace function pg_temp.vero(cond boolean, cosa text) returns void language plpgsql as $$ begin if cond is not true then raise exception 'PROVA FALLITA: %', cosa; end if; end $$;

-- nessuno legge o scrive le tabelle da fuori
select pg_temp.vero(not has_table_privilege('authenticated', 'public.tretorri_eventi', 'select') and not has_table_privilege('authenticated', 'public.tretorri_beta', 'insert')
  and not has_table_privilege('anon', 'public.tretorri_segnalazioni', 'select') and not has_table_privilege('authenticated', 'public.tretorri_interruttore', 'update'), 'tabelle aperte da fuori');
select pg_temp.vero(not has_function_privilege('anon', 'public.tretorri_ammesso()', 'execute') and not has_function_privilege('anon', 'public.tretorri_segna(text, jsonb, text)', 'execute'), 'anon chiama le funzioni');

-- chi entra
set prova.utente = 'alex'; select pg_temp.vero(public.tretorri_ammesso(), 'il proprietario non entra');
set prova.utente = 't1'; select pg_temp.vero(public.tretorri_ammesso(), 'il tester non entra');
set prova.utente = 'x'; select pg_temp.vero(not public.tretorri_ammesso(), 'uno qualunque entra');
reset prova.utente; select pg_temp.vero(not public.tretorri_ammesso(), 'senza accesso si entra');

-- eventi: il tester sì (solo della lista, dati piccoli), gli altri no, il proprietario non conta nelle misure
set prova.utente = 't1';
select pg_temp.vero(public.tretorri_segna('partita_fine', '{"esito":"vinta","durata":150,"livello":"facile","tipo":"bot"}', 'android'), 'il tester non segna');
select pg_temp.vero(public.tretorri_segna('partita_fine', '{"esito":"persa","durata":170,"livello":"facile","tipo":"bot"}', 'piattaforma-strana'), 'piattaforma strana rifiutata');
select pg_temp.vero(not public.tretorri_segna('nome_utente', '{}', 'android'), 'un evento fuori lista passa');
select pg_temp.vero(public.tretorri_segna('cassa_errore', '{"cassa":"piccola"}', 'android') and public.tretorri_segna('negozio_prezzi', '{"dallo_store":3}', 'android'), 'gli eventi del negozio non passano');
delete from public.tretorri_eventi where evento in ('cassa_errore', 'negozio_prezzi');
select pg_temp.vero(not public.tretorri_segna('home', '{"a":{"b":1}}', 'android'), 'un oggetto dentro i dati passa');
select pg_temp.vero(not public.tretorri_segna('home', jsonb_build_object('x', repeat('a', 600)), 'android'), 'dati troppo grandi passano');
select pg_temp.vero((select count(*) from public.tretorri_eventi) = 2 and (select piattaforma from public.tretorri_eventi order by id desc limit 1) = 'altro', 'eventi sbagliati');
set prova.utente = 'x'; select pg_temp.vero(not public.tretorri_segna('home', '{}', 'web_ios'), 'uno qualunque segna');
set prova.utente = 'alex'; select pg_temp.vero(not public.tretorri_segna('home', '{}', 'web_ios'), 'il proprietario finisce nelle misure');

-- segnalazioni
set prova.utente = 't1';
select pg_temp.vero(public.tretorri_segnala('Il ponte sparisce', '{"telefono":"Pixel","schermo":"412x915","versione":"1","sezione":"gioca"}'), 'la segnalazione non va');
select pg_temp.vero(not public.tretorri_segnala('ok'), 'una segnalazione troppo corta passa');
select pg_temp.vero(not public.tretorri_segnala(repeat('a', 501)), 'una segnalazione troppo lunga passa');
set prova.utente = 'x'; select pg_temp.vero(not public.tretorri_segnala('ciao a tutti'), 'uno qualunque segnala');

-- riassunto: solo il proprietario
set prova.utente = 't1'; select pg_temp.vero(public.tretorri_misure() is null, 'il tester vede le misure');
set prova.utente = 'alex';
select pg_temp.vero((public.tretorri_misure()->>'finiscono')::int = 1 and (public.tretorri_misure()->>'rigiocano')::int = 1 and (public.tretorri_misure()->>'durata_media')::int = 160, 'misure sbagliate');
select pg_temp.vero(public.tretorri_misure()->'per_livello'->'facile'->>'vinte' = '1' and public.tretorri_misure()->'segnalazioni'->0->>'squadra' = 'Falchi', 'per livello o segnalazioni sbagliati');

-- l'interruttore chiude la beta ai tester, non al proprietario
update public.tretorri_interruttore set aperta = false;
set prova.utente = 't1'; select pg_temp.vero(not public.tretorri_ammesso() and not public.tretorri_segna('home', '{}', 'android'), 'con la beta chiusa il tester entra');
set prova.utente = 'alex'; select pg_temp.vero(public.tretorri_ammesso(), 'con la beta chiusa il proprietario non entra');
\echo 'beta: tutto a posto'

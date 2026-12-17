-- Prova di supabase/007-tretorri-coppe.sql su un Postgres locale vuoto (mai sul database dell'app).
-- Uso: psql -v ON_ERROR_STOP=1 -d <database di prova> -f supabase/prove/007-coppe-prova.sql
-- Controlla: niente accesso diretto, le funzioni del server solo per service_role, la prima riga presa dal
-- salvataggio, la scrittura tutta insieme e rifiutata se nel frattempo qualcuno ha scritto, la classifica (primi N,
-- la mia riga anche se sono fuori, i sospesi no, solo per chi è ammesso, niente id).
\set ON_ERROR_STOP 1
do $$ begin
  if not exists (select 1 from pg_roles where rolname = 'anon') then create role anon; end if;
  if not exists (select 1 from pg_roles where rolname = 'authenticated') then create role authenticated; end if;
  if not exists (select 1 from pg_roles where rolname = 'service_role') then create role service_role; end if;
end $$;
create schema if not exists extensions;
create extension if not exists pgcrypto with schema extensions;
create or replace function public.current_user_id() returns text language sql stable as $$ select nullif(current_setting('prova.utente', true), '') $$;
create table public.profiles (id text primary key, display_name text, sospeso boolean default false);
create or replace function public.tretorri_ammesso() returns boolean language sql stable as $$ select public.current_user_id() in ('alex', 't1', 't2', 't3') $$;
create table public.tretorri_progressi (user_id text primary key, dati jsonb not null, aggiornato_at timestamptz default now());
insert into public.profiles values ('alex', 'Alex', false), ('t1', 'Tester Uno', false), ('t2', 'Furbo', true), ('t3', 'Tre', false), ('x', 'Fuori', false);
insert into public.tretorri_progressi values ('t1', '{"coppe": 430, "record": 470, "arenaMax": 1, "partite": {"vittorie": 20, "sconfitte": 7, "pareggi": 1}}'),
  ('t3', '{"coppe": "tante", "record": -5}');
\i supabase/007-tretorri-coppe.sql
\i supabase/007-tretorri-coppe.sql

create or replace function pg_temp.vero(cond boolean, cosa text) returns void language plpgsql as $$ begin if cond is not true then raise exception 'PROVA FALLITA: %', cosa; end if; end $$;

-- nessuno legge o scrive da fuori; le funzioni del server solo service_role
select pg_temp.vero(not has_table_privilege('authenticated', 'public.tretorri_coppe', 'select') and not has_table_privilege('authenticated', 'public.tretorri_partite', 'insert')
  and not has_table_privilege('anon', 'public.tretorri_coppe', 'update'), 'tabelle aperte da fuori');
select pg_temp.vero(not has_function_privilege('authenticated', 'public.tretorri_srv_scrivi(text, integer, jsonb, jsonb, jsonb)', 'execute')
  and not has_function_privilege('authenticated', 'public.tretorri_srv_stato(text)', 'execute')
  and not has_function_privilege('authenticated', 'public.tretorri_srv_partita(uuid)', 'execute')
  and has_function_privilege('service_role', 'public.tretorri_srv_scrivi(text, integer, jsonb, jsonb, jsonb)', 'execute'), 'le funzioni del server sono aperte');
select pg_temp.vero(not has_function_privilege('anon', 'public.tretorri_classifica_generale(integer)', 'execute') and not has_function_privilege('anon', 'public.tretorri_chi_sono()', 'execute'), 'anon chiama le funzioni');

-- chi sono: solo chi è ammesso
set prova.utente = 't1'; select pg_temp.vero(public.tretorri_chi_sono() = 't1', 'il tester non è riconosciuto');
set prova.utente = 'x'; select pg_temp.vero(public.tretorri_chi_sono() is null, 'uno qualunque è riconosciuto');
reset prova.utente;

-- la prima volta le coppe vengono dal salvataggio; numeri strani diventano zero
select pg_temp.vero((public.tretorri_srv_stato('t1')->>'coppe')::int = 430 and (public.tretorri_srv_stato('t1')->>'record')::int = 470
  and (public.tretorri_srv_stato('t1')#>>'{partite,vittorie}')::int = 20 and (public.tretorri_srv_stato('t1')->>'arenaMax')::int = 1, 'coppe dal salvataggio');
select pg_temp.vero((public.tretorri_srv_stato('t3')->>'coppe')::int = 0 and (public.tretorri_srv_stato('t3')->>'record')::int = 0, 'numeri strani nel salvataggio');
select pg_temp.vero((public.tretorri_srv_stato('alex')->>'coppe')::int = 0 and jsonb_array_length(public.tretorri_srv_stato('alex')->'aperte') = 0, 'chi non ha salvataggio');

-- apro una partita, poi la chiudo vinta e ne apro un'altra
select pg_temp.vero(public.tretorri_srv_scrivi('t1', 0, '{"coppe":430,"record":470,"arenaMax":1,"partite":{"vittorie":20,"sconfitte":7,"pareggi":1}}', '[]',
  '{"tipo":"bot","seme":12345,"livello":"medio","mazzo":["a","b"]}')->>'id' is not null, 'la partita non si apre');
select pg_temp.vero(jsonb_array_length(public.tretorri_srv_stato('t1')->'aperte') = 1 and (public.tretorri_srv_stato('t1')#>>'{aperte,0,seme}')::int = 12345, 'la partita aperta non si vede');
-- versione vecchia: non scrive niente
select pg_temp.vero(public.tretorri_srv_scrivi('t1', 0, '{"coppe":9999,"record":9999,"arenaMax":2,"partite":{"vittorie":0,"sconfitte":0,"pareggi":0}}', '[]', null) is null
  and (public.tretorri_srv_stato('t1')->>'coppe')::int = 430, 'una scrittura con la versione vecchia passa');
do $$ declare id text := public.tretorri_srv_stato('t1')#>>'{aperte,0,id}'; begin
  perform pg_temp.vero(public.tretorri_srv_scrivi('t1', 1, '{"coppe":460,"record":470,"arenaMax":1,"partite":{"vittorie":21,"sconfitte":7,"pareggi":1}}',
    jsonb_build_array(jsonb_build_object('id', id, 'stato', 'chiusa', 'esito', 'vittoria', 'coppe', 30, 'motivo', 'guaita')), null) is not null, 'la chiusura non va');
  -- la stessa partita non si chiude due volte, e uno non chiude la partita di un altro
  perform public.tretorri_srv_scrivi('alex', 0, '{"coppe":0,"record":0,"arenaMax":0,"partite":{"vittorie":0,"sconfitte":0,"pareggi":0}}',
    jsonb_build_array(jsonb_build_object('id', id, 'stato', 'chiusa', 'esito', 'sconfitta', 'coppe', -25, 'motivo', 'x')), null);
end $$;
select pg_temp.vero((select esito from public.tretorri_partite where user_id = 't1') = 'vittoria' and (select coppe from public.tretorri_partite where user_id = 't1') = 30
  and jsonb_array_length(public.tretorri_srv_stato('t1')->'aperte') = 0 and (public.tretorri_srv_stato('t1')->>'coppe')::int = 460, 'la chiusura non è giusta');
select pg_temp.vero((public.tretorri_srv_stato('t1')->>'oggi')::int = 1, 'il conto delle partite di oggi');
select pg_temp.vero((select public.tretorri_srv_partita(id)->>'stato' from public.tretorri_partite where user_id = 't1') = 'chiusa'
  and (select public.tretorri_srv_partita(id)->>'user' from public.tretorri_partite where user_id = 't1') = 't1', 'di chi è la partita');

-- la classifica: t2 sospeso non c'è, x non ammesso non la vede, la mia riga c'è anche fuori dai primi N
select public.tretorri_srv_stato('t2');
update public.tretorri_coppe set coppe = 5000 where user_id = 't2';
select public.tretorri_srv_scrivi('alex', 1, '{"coppe":40,"record":40,"arenaMax":0,"partite":{"vittorie":2,"sconfitte":1,"pareggi":0}}', '[]', null);
set prova.utente = 'x'; select pg_temp.vero((select count(*) from public.tretorri_classifica_generale()) = 0, 'chi non è ammesso vede la classifica');
set prova.utente = 'alex';
select pg_temp.vero((select string_agg(nome || ':' || coppe || ':' || posto, ',' order by posto) from public.tretorri_classifica_generale()) = 'Tester Uno:460:1,Alex:40:2', 'classifica sbagliata');
select pg_temp.vero((select count(*) from public.tretorri_classifica_generale(1)) = 2 and (select io from public.tretorri_classifica_generale(1) where nome = 'Alex'), 'la mia riga fuori dai primi N');
set prova.utente = 't3'; select pg_temp.vero((select count(*) from public.tretorri_classifica_generale()) = 2, 'chi non ha partite e zero coppe compare');
-- la chiave del server della diretta: solo l'impronta nel database, quella giusta sì, le altre no
insert into public.tretorri_chiavi values ('diretta', encode(extensions.digest('una-chiave-lunga-di-prova-0123456789', 'sha256'), 'hex'));
select pg_temp.vero(public.tretorri_srv_chiave_ok('diretta', 'una-chiave-lunga-di-prova-0123456789'), 'la chiave giusta non va');
select pg_temp.vero(not public.tretorri_srv_chiave_ok('diretta', 'una-chiave-lunga-di-prova-012345678X') and not public.tretorri_srv_chiave_ok('diretta', '')
  and not public.tretorri_srv_chiave_ok('altra', 'una-chiave-lunga-di-prova-0123456789'), 'una chiave sbagliata passa');
select pg_temp.vero(not has_table_privilege('authenticated', 'public.tretorri_chiavi', 'select') and not has_function_privilege('authenticated', 'public.tretorri_srv_chiave_ok(text, text)', 'execute'), 'le chiavi sono aperte');
select 'coppe e classifica generale: tutto a posto' as esito;

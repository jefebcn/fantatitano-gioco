-- Prova di supabase/014-tretorri-admin.sql su un Postgres locale, nello stesso database dopo le prove della 007 e
-- della 008, la 009 e la prova della 010. Delle tabelle di 006, 012 e 013 qui bastano le colonne lette. Controlla: il riassunto solo per il proprietario; le prove degli store
-- fuori dagli incassi; la parte dei giocatori al 10% arrotondata acquisto per acquisto, con la percentuale scritta
-- sull'acquisto; le uscite dei giocatori veri solo nelle casse vere; nessun accesso per anon.
-- Uso: psql -v ON_ERROR_STOP=1 -d <database di prova> -f supabase/prove/007-coppe-prova.sql -f supabase/prove/008-progressi-prova.sql
--        -f supabase/009-tretorri-livelli-partita.sql -f supabase/prove/010-negozio-prova.sql
--        -f supabase/prove/014-admin-prova.sql
\set ON_ERROR_STOP 1
alter table public.profiles add column if not exists is_owner boolean;
create or replace function public.is_owner() returns boolean language sql stable security definer set search_path = public as $$
  select coalesce((select is_owner from public.profiles where id = public.current_user_id()), false) $$;
create table if not exists public.tretorri_beta (user_id text primary key);
create table if not exists public.tretorri_eventi (user_id text, evento text, dati jsonb, creato_at timestamptz default now());
create table if not exists public.tretorri_sfide (id uuid primary key default gen_random_uuid());
create table if not exists public.tretorri_squadre (id uuid primary key default gen_random_uuid());
create table if not exists public.tretorri_squadra_membri (user_id text primary key);
create table if not exists public.league_members (user_id text, team_name text, created_at timestamptz default now());
create table if not exists public.adesioni_giocatori (player_id text, nome text, created_at timestamptz default now());
alter table public.adesioni_giocatori add column if not exists nome text;
insert into public.tretorri_eventi (user_id, evento, dati) values ('t1', 'partita_fine', '{"tipo":"bot"}'), ('t2', 'partita_fine', '{"tipo":"amico"}');
\i supabase/014-tretorri-admin.sql
\i supabase/014-tretorri-admin.sql
create or replace function pg_temp.vero(cond boolean, cosa text) returns void language plpgsql as $$ begin if cond is not true then raise exception 'PROVA FALLITA: %', cosa; end if; end $$;
delete from public.tretorri_acquisti;
insert into public.profiles (id, is_owner) values ('alex', true) on conflict (id) do update set is_owner = true;

-- tre acquisti veri, uno di prova, uno vero senza prezzo e uno rimborsato
insert into public.tretorri_acquisti (user_id, piattaforma, transazione, prodotto, contenuto, prova, prezzo, valuta, paese, quota, creato_at) values
  ('t1', 'apple', 'a1', 'tretorri.cassa.piccola', '{"cassa":"piccola","buste":[{"carte":{"a_1":2,"tito":5}},{"carte":{"h_8":1}}]}', false, 239, 'EUR', 'ITA', 10, now()),
  ('t1', 'google', 'g1', 'tretorri.cassa.grande', '{"cassa":"grande","buste":[{"carte":{"a_1":3}}]}', false, 1199, 'EUR', 'IT', 10, now()),
  ('t1', 'google', 'g2', 'tretorri.cassa.piccola', '{"cassa":"piccola","buste":[]}', false, 199, 'EUR', 'SM', 10, now()),
  ('t1', 'google', 'g3', 'tretorri.cassa.media', '{"cassa":"media","buste":[{"carte":{"a_1":9}}]}', true, 599, 'EUR', 'IT', 10, now()),
  ('t1', 'google', 'g4', 'tretorri.cassa.media', '{"cassa":"media"}', false, null, null, 'US', 10, now()),
  ('t1', 'apple', 'a2', 'tretorri.cassa.grande', '{"cassa":"grande"}', false, 1199, 'EUR', 'ITA', 10, now());
update public.tretorri_acquisti set stato = 'rimborsato' where transazione = 'a2';

set prova.utente = 't1';
select pg_temp.vero(public.tretorri_admin() is null, 'un tester vede il riassunto');
set prova.utente = 'alex';
-- 239 + 1199 + 199 = 1637; giocatori 24 + 120 + 20 = 164, arrotondati uno per uno
select pg_temp.vero((select x->>'incassato' from jsonb_array_elements(public.tretorri_admin()->'totali') x where x->>'valuta' = 'EUR') = '1637', 'incassato: ' || (public.tretorri_admin()->>'totali'));
select pg_temp.vero((select x->>'giocatori' from jsonb_array_elements(public.tretorri_admin()->'totali') x where x->>'valuta' = 'EUR') = '164', 'parte dei giocatori: ' || (public.tretorri_admin()->>'totali'));
select pg_temp.vero((select x->>'alex' from jsonb_array_elements(public.tretorri_admin()->'totali') x where x->>'valuta' = 'EUR') = '1473', 'parte di Alex');
select pg_temp.vero((select x->>'senza_prezzo' from jsonb_array_elements(public.tretorri_admin()->'totali') x where x->>'valuta' = '?') = '1', 'acquisto senza prezzo');
select pg_temp.vero(public.tretorri_admin()->>'prove' = '1', 'le prove contate fra gli incassi');
select pg_temp.vero(jsonb_array_length(public.tretorri_admin()->'acquisti') = 6, 'elenco degli acquisti');
-- a_1: 2 + 3 copie in due casse vere, la prova da 9 non conta; h_8 una copia; tito non è un giocatore vero
select pg_temp.vero((select x->>'copie' from jsonb_array_elements(public.tretorri_admin()->'per_giocatore') x where x->>'player_id' = 'a_1') = '5', 'copie di a_1: ' || (public.tretorri_admin()->>'per_giocatore'));
select pg_temp.vero((select x->>'casse' from jsonb_array_elements(public.tretorri_admin()->'per_giocatore') x where x->>'player_id' = 'a_1') = '2', 'casse di a_1');
select pg_temp.vero(jsonb_array_length(public.tretorri_admin()->'per_giocatore') = 2, 'giocatori usciti');

-- la compra scrive prova, prezzo, valuta, paese e quota; una quota storta si ferma a 100, un prezzo storto resta vuoto
insert into public.tretorri_coppe (user_id) values ('n2') on conflict do nothing;
select tretorri_srv_compra('n2', (select versione from tretorri_coppe where user_id = 'n2'), '{"v":3}',
  '{"piattaforma":"prova","transazione":"q1","prodotto":"tretorri.cassa.piccola","prova":true,"prezzo":239,"valuta":"EUR","paese":"ITA","quota":10}');
select pg_temp.vero((select prova and prezzo = 239 and valuta = 'EUR' and paese = 'ITA' and quota = 10 from tretorri_acquisti where transazione = 'q1'), 'campi dell''acquisto');
select tretorri_srv_compra('n2', (select versione from tretorri_coppe where user_id = 'n2'), '{"v":4}',
  '{"piattaforma":"prova","transazione":"q2","prodotto":"tretorri.cassa.piccola","prova":"si","prezzo":"2,39","quota":500}');
select pg_temp.vero((select not prova and prezzo is null and quota = 100 from tretorri_acquisti where transazione = 'q2'), 'campi storti dell''acquisto');

select pg_temp.vero((public.tretorri_admin()->'giocatori'->>'oggi') = '2' and (public.tretorri_admin()->'partite'->'finite'->>'amico') = '1', 'giocatori e partite');
select pg_temp.vero(not has_function_privilege('anon', 'public.tretorri_admin()', 'execute'), 'riassunto aperto ad anon');
select 'riassunto per l''admin: tutto a posto';

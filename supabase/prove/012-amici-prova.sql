-- Prova di supabase/012-tretorri-amici.sql su un Postgres locale (dopo la prova della 006, nello stesso database).
-- Controlla: si cercano solo giocatori della beta, per nome; la richiesta diventa amicizia quando l'altro accetta (o
-- chiede anche lui); solo gli amici si sfidano; la sfida arriva solo a chi è sfidato, scade e si accetta una volta;
-- l'avviso della funzione esce una volta sola e solo a chi l'ha mandata; un profilo cancellato porta via tutto.
-- Uso: psql -v ON_ERROR_STOP=1 -d <database di prova> -f supabase/prove/006-beta-prova.sql -f supabase/prove/012-amici-prova.sql
\set ON_ERROR_STOP 1
alter table public.profiles add column if not exists display_name text;
alter table public.profiles add column if not exists sospeso boolean;
create table if not exists public.push_subscriptions (endpoint text primary key, user_id text, p256dh text, auth text, failed_at timestamptz);
\i supabase/012-tretorri-amici.sql
\i supabase/012-tretorri-amici.sql
create or replace function pg_temp.vero(cond boolean, cosa text) returns void language plpgsql as $$ begin if cond is not true then raise exception 'PROVA FALLITA: %', cosa; end if; end $$;
-- la prova della 006 finisce con la beta chiusa: qui la si riapre
update public.tretorri_interruttore set aperta = true;
update public.profiles set display_name = 'Alex' where id = 'alex';
update public.profiles set display_name = 'Tommaso' where id = 't1';
update public.profiles set display_name = 'Tobia fuori' where id = 'x';
insert into public.profiles (id, is_owner, display_name) values ('t2', false, 'Tonio'), ('t3', false, 'Tosca sospesa') on conflict do nothing;
update public.profiles set sospeso = true where id = 't3';
insert into public.tretorri_beta (user_id) values ('t2'), ('t3') on conflict do nothing;
insert into public.push_subscriptions values ('https://push/t2', 't2', 'k', 'a', null), ('apns:abc', 't2', 'apns', 'apns', null), ('https://push/morto', 't2', 'k', 'a', now()), ('https://push/alex', 'alex', 'k', 'a', null);

-- niente accesso da fuori
select pg_temp.vero(not has_table_privilege('authenticated', 'public.tretorri_amici', 'select') and not has_table_privilege('authenticated', 'public.tretorri_sfide', 'insert'), 'tabelle aperte da fuori');
select pg_temp.vero(not has_function_privilege('anon', 'public.tretorri_amici()', 'execute') and not has_function_privilege('authenticated', 'public.tretorri_srv_avvisa_sfida(bigint, text)', 'execute'), 'funzioni aperte da fuori');

-- chi non è nel gioco non cerca e non chiede
set prova.utente = 'x';
select pg_temp.vero(public.tretorri_cerca_amici('To') = '[]'::jsonb and public.tretorri_chiedi_amico('t1') = 'accesso' and public.tretorri_amici() is null, 'chi è fuori dalla beta usa gli amici');
-- la ricerca: solo la beta, non sé stessi, non i sospesi, almeno 2 lettere
set prova.utente = 'alex';
select pg_temp.vero(jsonb_array_length(public.tretorri_cerca_amici('to')) = 2, 'ricerca «to»: ' || public.tretorri_cerca_amici('to')::text);
select pg_temp.vero(public.tretorri_cerca_amici('t') = '[]'::jsonb and public.tretorri_cerca_amici('%') = '[]'::jsonb and public.tretorri_cerca_amici('Alex') = '[]'::jsonb, 'ricerca troppo corta, con segni o di sé stessi');
-- la richiesta e la risposta
select pg_temp.vero(public.tretorri_chiedi_amico('x') = 'no' and public.tretorri_chiedi_amico('t3') = 'no' and public.tretorri_chiedi_amico('alex') = 'no', 'richiesta a chi non può');
select pg_temp.vero(public.tretorri_chiedi_amico('t1') = 'chiesta', 'richiesta a t1');
select pg_temp.vero(public.tretorri_chiedi_amico('t1') = 'gia', 'richiesta doppia');
select pg_temp.vero((public.tretorri_cerca_amici('Tomm')->0->>'stato') = 'mandata', 'la ricerca non dice «mandata»');
select pg_temp.vero(public.tretorri_sfida_amico('t1', 'abc123') is null, 'si sfida chi non ha ancora accettato');
set prova.utente = 't1';
select pg_temp.vero((public.tretorri_amici()->0->>'stato') = 'ricevuta' and (public.tretorri_amici()->0->>'nome') = 'Alex', 'richiesta ricevuta: ' || public.tretorri_amici()::text);
select pg_temp.vero(public.tretorri_rispondi_amico('alex', true), 'accetta');
select pg_temp.vero((public.tretorri_amici()->0->>'stato') = 'amici', 'non sono amici');
-- chiedere a chi aveva già chiesto: amici subito
set prova.utente = 't2';
select pg_temp.vero(public.tretorri_chiedi_amico('alex') = 'chiesta', 'richiesta di t2');
set prova.utente = 'alex';
select pg_temp.vero(public.tretorri_chiedi_amico('t2') = 'amici', 'richieste incrociate');
select pg_temp.vero(jsonb_array_length(public.tretorri_amici()) = 2, 'gli amici di alex: ' || public.tretorri_amici()::text);
-- un rifiuto
set prova.utente = 't1';
select pg_temp.vero(public.tretorri_chiedi_amico('t2') = 'chiesta', 'richiesta di t1 a t2');
set prova.utente = 't2';
-- due istruzioni: dentro la stessa, una funzione stable vedrebbe il database di prima del rifiuto
select pg_temp.vero(public.tretorri_rispondi_amico('t1', false), 'rifiuto');
select pg_temp.vero(public.tretorri_rapporto('t2', 't1') is null, 'dopo il rifiuto resta la richiesta');

-- la sfida
set prova.utente = 'alex';
select pg_temp.vero(public.tretorri_sfida_amico('t2', 'NO SPAZI') is null and public.tretorri_sfida_amico('x', 'abc') is null, 'sfida con codice sbagliato o a chi non è amico');
select public.tretorri_sfida_amico('t2', 'a1b2c3') as s1 \gset
select public.tretorri_sfida_amico('t2', 'a9b8c7') as s2 \gset
select pg_temp.vero(:s2 > :s1, 'sfida non creata');
set prova.utente = 't1';
select pg_temp.vero(public.tretorri_sfide_per_me() = '[]'::jsonb and public.tretorri_rispondi_sfida(:s2, true) is null, 'la sfida arriva a un altro');
set prova.utente = 't2';
-- la seconda sfida ha chiuso la prima: ne arriva una
select pg_temp.vero(jsonb_array_length(public.tretorri_sfide_per_me()) = 1 and (public.tretorri_sfide_per_me()->0->>'codice') = 'a9b8c7' and (public.tretorri_sfide_per_me()->0->>'nome') = 'Alex', 'sfide di t2: ' || public.tretorri_sfide_per_me()::text);
-- l'avviso: solo a chi l'ha mandata, una volta, ai telefoni vivi di t2
reset prova.utente;
select pg_temp.vero((select count(*) from public.tretorri_srv_avvisa_sfida(:s2, 't1')) = 0, 'avviso di una sfida non sua');
select pg_temp.vero((select count(*) from public.tretorri_srv_avvisa_sfida(:s2, 'alex')) = 2, 'avviso ai telefoni di t2');
select pg_temp.vero((select count(*) from public.tretorri_srv_avvisa_sfida(:s2, 'alex')) = 0, 'avviso doppio');
set prova.utente = 't2';
select pg_temp.vero(public.tretorri_rispondi_sfida(:s2, true) = 'a9b8c7', 'accetta la sfida');
select pg_temp.vero(public.tretorri_rispondi_sfida(:s2, true) is null, 'sfida accettata due volte');
select pg_temp.vero(public.tretorri_sfide_per_me() = '[]'::jsonb, 'la sfida accettata resta aperta');
-- una sfida scaduta non arriva
set prova.utente = 'alex';
select public.tretorri_sfida_amico('t2', 'zz11') as s3 \gset
update public.tretorri_sfide set scade_at = now() - interval '1 second' where id = :s3;
set prova.utente = 't2';
select pg_temp.vero(public.tretorri_sfide_per_me() = '[]'::jsonb and public.tretorri_rispondi_sfida(:s3, true) is null, 'sfida scaduta');
-- tolto l'amico, niente più sfide
set prova.utente = 'alex';
select pg_temp.vero(public.tretorri_togli_amico('t2'), 'togli l''amico');
select pg_temp.vero(public.tretorri_sfida_amico('t2', 'zz22') is null, 'sfida dopo aver tolto l''amico');
-- un profilo cancellato porta via amicizie e sfide
delete from public.tretorri_beta where user_id = 't1';
delete from public.profiles where id = 't1';
select pg_temp.vero(not exists (select 1 from public.tretorri_amici where da = 't1' or a = 't1'), 'amicizie di un profilo cancellato');
select 'amici: tutto a posto';

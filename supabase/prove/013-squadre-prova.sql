-- Prova di supabase/013-tretorri-squadre.sql su un Postgres locale (dopo le prove della 006 e della 012, nello stesso
-- database). Controlla: niente accesso diretto; si crea una squadra sola e col nome libero; si entra nelle aperte,
-- si chiede nelle «su richiesta», non nelle chiuse né senza coppe né se piena; capitano e vice accettano; i ruoli
-- (solo il capitano nomina e passa la fascia, il vice allontana solo i giocatori); il capitano che esce lascia la
-- fascia, l'ultimo chiude la squadra; i compagni si sfidano anche senza essere amici; un profilo cancellato esce.
-- Uso: psql -v ON_ERROR_STOP=1 -d <database di prova> -f supabase/prove/006-beta-prova.sql
--        -f supabase/prove/012-amici-prova.sql -f supabase/prove/013-squadre-prova.sql
\set ON_ERROR_STOP 1
-- le coppe ufficiali (007): qui basta la tabella
create table if not exists public.tretorri_coppe (user_id text primary key, coppe integer not null default 0);
\i supabase/013-tretorri-squadre.sql
\i supabase/013-tretorri-squadre.sql
create or replace function pg_temp.vero(cond boolean, cosa text) returns void language plpgsql as $$ begin if cond is not true then raise exception 'PROVA FALLITA: %', cosa; end if; end $$;
update public.tretorri_interruttore set aperta = true;
insert into public.profiles (id, is_owner, display_name) values ('s1', false, 'Sara'), ('s2', false, 'Sandro'), ('s3', false, 'Silvia')
  on conflict (id) do update set display_name = excluded.display_name;
insert into public.tretorri_beta (user_id) values ('s1'), ('s2'), ('s3') on conflict do nothing;
insert into public.tretorri_coppe values ('alex', 500), ('s1', 50), ('s2', 300) on conflict (user_id) do update set coppe = excluded.coppe;

-- niente accesso da fuori
select pg_temp.vero(not has_table_privilege('authenticated', 'public.tretorri_squadre', 'select')
  and not has_table_privilege('authenticated', 'public.tretorri_squadra_membri', 'insert')
  and not has_table_privilege('authenticated', 'public.tretorri_squadra_richieste', 'select'), 'tabelle aperte da fuori');
select pg_temp.vero(not has_function_privilege('anon', 'public.tretorri_mia_squadra()', 'execute')
  and not has_function_privilege('authenticated', 'public.tretorri_squadra_lascia(text)', 'execute'), 'funzioni aperte da fuori');

-- chi è fuori dalla beta non usa le squadre
set prova.utente = 'x';
select pg_temp.vero(public.tretorri_mia_squadra() is null and public.tretorri_crea_squadra('Fuori', '', 0, 0, 'aperta', 0) = 'accesso', 'chi è fuori crea');

-- la creazione
set prova.utente = 'alex';
select pg_temp.vero((public.tretorri_mia_squadra()->'squadra') = 'null'::jsonb, 'alex ha già una squadra');
select pg_temp.vero(public.tretorri_crea_squadra('  a ', '', 0, 0, 'aperta', 0) = 'nome', 'nome troppo corto');
select pg_temp.vero(public.tretorri_crea_squadra('Titani', '', 9, 0, 'aperta', 0) = 'no' and public.tretorri_crea_squadra('Titani', '', 0, 0, 'boh', 0) = 'no', 'stemma o tipo sbagliati');
select pg_temp.vero(public.tretorri_crea_squadra('I  <Titani>', 'Forza   ragazzi', 1, 2, 'aperta', 100) = 'fatta', 'creazione');
select pg_temp.vero(public.tretorri_crea_squadra('Altri', '', 0, 0, 'aperta', 0) = 'gia', 'due squadre');
select pg_temp.vero((public.tretorri_mia_squadra()->'squadra'->>'nome') = 'I Titani' and (public.tretorri_mia_squadra()->'squadra'->>'frase') = 'Forza ragazzi'
  and (public.tretorri_mia_squadra()->>'ruolo') = 'capitano', 'la squadra creata: ' || public.tretorri_mia_squadra()::text);
set prova.utente = 's3';
select pg_temp.vero(public.tretorri_crea_squadra('i titani', '', 0, 0, 'aperta', 0) = 'usato', 'nome già usato');
select pg_temp.vero(public.tretorri_crea_squadra('Chiusi', '', 0, 0, 'chiusa', 0) = 'fatta', 'squadra chiusa');

-- la ricerca
set prova.utente = 's1';
select pg_temp.vero(jsonb_array_length(public.tretorri_cerca_squadre('')) = 1 and (public.tretorri_cerca_squadre('')->0->>'nome') = 'I Titani', 'consigliate: ' || public.tretorri_cerca_squadre('')::text);
select pg_temp.vero(jsonb_array_length(public.tretorri_cerca_squadre('chi')) = 1 and public.tretorri_cerca_squadre('%') = '[]'::jsonb, 'ricerca per nome');
select pg_temp.vero((public.tretorri_cerca_squadre('tit')->0->>'coppe')::int = 500, 'coppe della squadra');

-- entrare: coppe, chiusa
select pg_temp.vero(public.tretorri_entra_squadra((select id from public.tretorri_squadre where nome = 'I Titani')) = 'coppe', 's1 senza coppe');
select pg_temp.vero(public.tretorri_entra_squadra((select id from public.tretorri_squadre where nome = 'Chiusi')) = 'chiusa', 'nella chiusa');
set prova.utente = 's2';
select pg_temp.vero(public.tretorri_entra_squadra((select id from public.tretorri_squadre where nome = 'I Titani')) = 'entrato', 's2 entra');
select pg_temp.vero(jsonb_array_length(public.tretorri_mia_squadra()->'compagni') = 2 and (public.tretorri_mia_squadra()->>'ruolo') = 'giocatore', 'i compagni di s2');
select pg_temp.vero(jsonb_array_length(public.tretorri_mia_squadra()->'richieste') = 0, 'un giocatore vede le richieste');

-- i compagni si sfidano anche senza essere amici
select pg_temp.vero(public.tretorri_sfida_amico('alex', 'sq1') is not null, 'sfida tra compagni');
select pg_temp.vero(public.tretorri_sfida_amico('s3', 'sq2') is null, 'sfida a chi non è né amico né compagno');

-- su richiesta: si chiede, il capitano accetta
set prova.utente = 'alex';
select pg_temp.vero(public.tretorri_modifica_squadra('Nuova frase', 3, 4, 'richiesta', 0), 'modifica del capitano');
set prova.utente = 's1';
select pg_temp.vero(public.tretorri_entra_squadra((select id from public.tretorri_squadre where nome = 'I Titani')) = 'chiesta', 's1 chiede');
select pg_temp.vero(public.tretorri_entra_squadra((select id from public.tretorri_squadre where nome = 'I Titani')) = 'gia', 's1 chiede due volte');
select pg_temp.vero((public.tretorri_mia_squadra()->'chieste'->0->>'nome') = 'I Titani', 'le mie richieste');
set prova.utente = 's2';
select pg_temp.vero(public.tretorri_rispondi_richiesta('s1', true) = 'no', 'un giocatore accetta');
select pg_temp.vero(public.tretorri_modifica_squadra('x', 0, 0, 'aperta', 0) = false, 'un giocatore modifica');
set prova.utente = 'alex';
select pg_temp.vero((public.tretorri_mia_squadra()->'richieste'->0->>'nome') = 'Sara', 'il capitano vede la richiesta');
select pg_temp.vero(public.tretorri_rispondi_richiesta('s1', true) = 'entrato', 'il capitano accetta');
select pg_temp.vero(jsonb_array_length(public.tretorri_mia_squadra()->'compagni') = 3, 'tre compagni');

-- i ruoli
set prova.utente = 's2';
select pg_temp.vero(public.tretorri_ruolo_squadra('s1', 'fuori') = false and public.tretorri_ruolo_squadra('s1', 'vice') = false, 'un giocatore allontana o nomina');
set prova.utente = 'alex';
select pg_temp.vero(public.tretorri_ruolo_squadra('s2', 'vice'), 'alex nomina s2 vice');
set prova.utente = 's2';
select pg_temp.vero(public.tretorri_ruolo_squadra('s1', 'vice') = false and public.tretorri_ruolo_squadra('alex', 'fuori') = false, 'il vice nomina o allontana il capitano');
select pg_temp.vero(public.tretorri_ruolo_squadra('s1', 'fuori'), 'il vice allontana un giocatore');
select pg_temp.vero(jsonb_array_length(public.tretorri_mia_squadra()->'compagni') = 2, 's1 è ancora dentro');
set prova.utente = 'alex';
select pg_temp.vero(public.tretorri_ruolo_squadra('s2', 'capitano'), 'alex passa la fascia');
select pg_temp.vero((public.tretorri_mia_squadra()->>'ruolo') = 'vice', 'alex non è vice dopo la fascia');

-- il capitano esce: la fascia passa; l'ultimo chiude
set prova.utente = 's2';
select pg_temp.vero(public.tretorri_esci_squadra(), 's2 esce');
set prova.utente = 'alex';
select pg_temp.vero((public.tretorri_mia_squadra()->>'ruolo') = 'capitano', 'la fascia non è passata ad alex');
select pg_temp.vero(public.tretorri_esci_squadra(), 'alex esce');
select pg_temp.vero(not exists (select 1 from public.tretorri_squadre where nome = 'I Titani'), 'la squadra vuota resta');

-- un profilo cancellato esce dalla sua squadra (e la squadra vuota si chiude)
delete from public.profiles where id = 's3';
select pg_temp.vero(not exists (select 1 from public.tretorri_squadre where nome = 'Chiusi') and not exists (select 1 from public.tretorri_squadra_membri where user_id = 's3'), 'il profilo cancellato resta');

select 'squadre: tutto a posto';

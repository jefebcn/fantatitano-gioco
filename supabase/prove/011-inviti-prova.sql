-- Prova di supabase/011-tretorri-inviti.sql su un Postgres locale (dopo la prova della 006, nello stesso database).
-- Controlla: solo il proprietario crea e vede gli inviti; un invito mette nella beta chi lo usa, una volta sola; chi
-- è già dentro non lo consuma; codici sbagliati o scaduti no; un profilo cancellato lascia l'invito usato e senza nome.
-- Uso: psql -v ON_ERROR_STOP=1 -d <database di prova> -f supabase/prove/006-beta-prova.sql -f supabase/prove/011-inviti-prova.sql
\set ON_ERROR_STOP 1
\i supabase/011-tretorri-inviti.sql
\i supabase/011-tretorri-inviti.sql
create or replace function pg_temp.vero(cond boolean, cosa text) returns void language plpgsql as $$ begin if cond is not true then raise exception 'PROVA FALLITA: %', cosa; end if; end $$;
insert into public.profiles values ('amico', false), ('altro', false) on conflict do nothing;
-- la prova della 006 finisce con la beta chiusa: qui la si riapre
update public.tretorri_interruttore set aperta = true;

-- solo il proprietario crea gli inviti
set prova.utente = 'x';
do $$ begin perform public.tretorri_crea_invito('furbo'); raise exception 'PROVA FALLITA: un tester crea un invito'; exception when others then if sqlerrm like 'PROVA FALLITA%' then raise; end if; end $$;
select pg_temp.vero(public.tretorri_inviti() is null, 'chi non è il proprietario vede gli inviti');
set prova.utente = 'alex';
select public.tretorri_crea_invito('  Marco  ') as c1 \gset
select public.tretorri_crea_invito(null) as c2 \gset
select pg_temp.vero(:'c1' ~ '^[0-9a-f]{12}$' and :'c1' <> :'c2', 'codice dell''invito: ' || :'c1');
select pg_temp.vero(jsonb_array_length(public.tretorri_inviti()) = 2 and (public.tretorri_inviti()->1->>'nota') = 'Marco', 'elenco degli inviti: ' || public.tretorri_inviti()::text);

-- chi è già nella beta non consuma l'invito
set prova.utente = 't1';
select pg_temp.vero(public.tretorri_usa_invito(:'c1') = 'gia', 'il tester consuma un invito');
-- l'amico entra, una volta sola
set prova.utente = 'amico';
select pg_temp.vero(public.tretorri_usa_invito('zzzzzzzzzzzz') = 'no' and public.tretorri_usa_invito('000000000000') = 'no', 'un codice sbagliato vale');
select pg_temp.vero(not public.tretorri_ammesso(), 'l''amico entra prima dell''invito');
-- due istruzioni: dentro la stessa, tretorri_ammesso() vedrebbe il database di prima dell'invito
select pg_temp.vero(public.tretorri_usa_invito(:'c1') = 'ok', 'l''invito non vale');
select pg_temp.vero(public.tretorri_ammesso(), 'l''invito non fa entrare');
select pg_temp.vero(public.tretorri_usa_invito(:'c1') = 'gia', 'l''amico usa due volte l''invito');
set prova.utente = 'altro';
select pg_temp.vero(public.tretorri_usa_invito(:'c1') = 'usato' and not public.tretorri_ammesso(), 'lo stesso invito fa entrare due persone');
-- scaduto
update public.tretorri_inviti set scade_at = now() - interval '1 day' where codice = :'c2';
select pg_temp.vero(public.tretorri_usa_invito(:'c2') = 'scaduto', 'un invito scaduto vale');
-- senza accesso
reset prova.utente;
select pg_temp.vero(public.tretorri_usa_invito(:'c1') = 'accesso', 'senza accesso');
-- il profilo cancellato: l'invito resta usato e senza nome
delete from public.tretorri_beta where user_id = 'amico';
delete from public.profiles where id = 'amico';
select pg_temp.vero((select usato_da is null and usato_at is not null from public.tretorri_inviti where codice = :'c1'), 'l''invito resta col nome');
set prova.utente = 'altro';
select pg_temp.vero(public.tretorri_usa_invito(:'c1') = 'usato', 'un invito torna libero quando il profilo si cancella');
-- niente accesso da fuori
select pg_temp.vero(not has_table_privilege('authenticated', 'public.tretorri_inviti', 'select') and not has_function_privilege('anon', 'public.tretorri_usa_invito(text)', 'execute'), 'inviti aperti da fuori');
select 'inviti: tutto a posto';

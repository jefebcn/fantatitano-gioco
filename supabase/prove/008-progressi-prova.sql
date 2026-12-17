-- Prova di supabase/008-tretorri-progressi-server.sql su un Postgres locale (dopo la prova della 007, nello stesso
-- database): il progresso preso dal salvataggio la prima volta, anche per chi aveva già le coppe ufficiali; la scrittura
-- col progresso; un progresso troppo grande o non oggetto rifiutato; i livelli della partita; niente accesso da fuori.
-- Uso: psql -v ON_ERROR_STOP=1 -d <database di prova> -f supabase/prove/007-coppe-prova.sql -f supabase/prove/008-progressi-prova.sql
\set ON_ERROR_STOP 1
\i supabase/008-tretorri-progressi-server.sql
\i supabase/008-tretorri-progressi-server.sql
create or replace function pg_temp.vero(cond boolean, cosa text) returns void language plpgsql as $$ begin if cond is not true then raise exception 'PROVA FALLITA: %', cosa; end if; end $$;

-- t1 aveva già la riga delle coppe (007) senza progresso: lo prende dal salvataggio
select pg_temp.vero((public.tretorri_srv_stato('t1')->'dati'->>'coppe')::int = 430, 'il progresso di chi aveva già le coppe non arriva dal salvataggio');
-- uno nuovo con salvataggio: riga e progresso insieme
insert into public.tretorri_progressi values ('t4', '{"v": 2, "coppe": 120, "monete": 777, "collezione": {"nanni": {"livello": 3, "copie": 5}}}');
select pg_temp.vero((public.tretorri_srv_stato('t4')->>'coppe')::int = 120 and (public.tretorri_srv_stato('t4')->'dati'->>'monete')::int = 777, 'progresso nuovo dal salvataggio');
-- la scrittura col progresso; senza progresso resta quello di prima
do $$ declare v int := (public.tretorri_srv_stato('t4')->>'versione')::int; begin
  perform pg_temp.vero(public.tretorri_srv_scrivi('t4', v, '{"coppe":150,"record":150,"arenaMax":0,"partite":{"vittorie":1,"sconfitte":0,"pareggi":0}}', '[]',
    '{"tipo":"bot","seme":9,"livello":"facile","mazzo":["nanni"],"livelli":{"mio":{"nanni":3}}}', '{"v":2,"monete":800}') is not null, 'scrittura col progresso');
  perform pg_temp.vero(public.tretorri_srv_scrivi('t4', v + 1, '{"coppe":150,"record":150,"arenaMax":0,"partite":{"vittorie":1,"sconfitte":0,"pareggi":0}}', '[]', null) is not null, 'scrittura senza progresso');
  perform pg_temp.vero(public.tretorri_srv_scrivi('t4', v + 2, '{"coppe":150,"record":150,"arenaMax":0,"partite":{"vittorie":1,"sconfitte":0,"pareggi":0}}', '[]', null, '[1,2]') is null, 'un progresso che non è un oggetto passa');
  perform pg_temp.vero(public.tretorri_srv_scrivi('t4', v + 2, '{"coppe":150,"record":150,"arenaMax":0,"partite":{"vittorie":1,"sconfitte":0,"pareggi":0}}', '[]', null,
    jsonb_build_object('x', repeat('a', 70000))) is null, 'un progresso troppo grande passa');
end $$;
select pg_temp.vero((public.tretorri_srv_stato('t4')->'dati'->>'monete')::int = 800 and (public.tretorri_srv_stato('t4')->>'coppe')::int = 150, 'il progresso scritto non resta');
select pg_temp.vero((public.tretorri_srv_stato('t4')#>>'{aperte,0,livelli,mio,nanni}')::int = 3, 'i livelli della partita non restano');
-- niente accesso da fuori; la vecchia scrittura a cinque parametri non c'è più
select pg_temp.vero(not has_function_privilege('authenticated', 'public.tretorri_srv_scrivi(text, integer, jsonb, jsonb, jsonb, jsonb)', 'execute')
  and has_function_privilege('service_role', 'public.tretorri_srv_scrivi(text, integer, jsonb, jsonb, jsonb, jsonb)', 'execute')
  and to_regprocedure('public.tretorri_srv_scrivi(text, integer, jsonb, jsonb, jsonb)') is null, 'permessi della scrittura');
select 'progresso sul server: tutto a posto' as esito;

-- Prova di supabase/016-tretorri-rimborsi.sql su un Postgres locale, dopo la prova della 010 nello stesso database: il
-- turno a una sola chiamata ogni tante ore; solo gli acquisti dell'App Store da controllare, prima i più vecchi; il
-- rimborso scritto insieme al progresso, una volta sola, mai su una versione vecchia; un profilo cancellato; la home
-- sa quali casse sono state rimborsate; niente accesso da fuori.
-- Uso: come la 010, poi -f supabase/prove/016-rimborsi-prova.sql
\set ON_ERROR_STOP 1
\i supabase/016-tretorri-rimborsi.sql
\i supabase/016-tretorri-rimborsi.sql
create or replace function pg_temp.vero(cond boolean, cosa text) returns void language plpgsql as $$ begin if cond is not true then raise exception 'PROVA FALLITA: %', cosa; end if; end $$;

-- solo gli acquisti di questa prova: quelli delle prove di prima prenderebbero il turno
delete from public.tretorri_acquisti;
insert into public.tretorri_coppe (user_id, dati) values ('r1', '{"v":2,"monete":50}') on conflict do nothing;
insert into public.tretorri_acquisti (user_id, piattaforma, transazione, prodotto, contenuto, creato_at, controllato_at) values
  ('r1', 'apple', '101', 'tretorri.cassa.grande', '{"cassa":"grande"}', now() - interval '2 day', now() - interval '1 day'),
  ('r1', 'apple', '102', 'tretorri.cassa.piccola', '{"cassa":"piccola"}', now() - interval '1 day', null),
  ('r1', 'apple', '103', 'tretorri.cassa.piccola', '{"cassa":"piccola"}', now() - interval '40 day', null),
  ('r1', 'apple', '104', 'tretorri.cassa.piccola', '{"cassa":"piccola"}', now() - interval '200 day', null),
  ('r1', 'google', 'GPA.1', 'tretorri.cassa.media', '{"cassa":"media"}', now(), null),
  (null, 'google', 'GPA.2', 'tretorri.cassa.media', '{"cassa":"media"}', now(), null);

-- il turno: la prima chiamata sì, la seconda no, dopo le ore di nuovo; al massimo due per volta, prima i mai controllati
select pg_temp.vero((select tretorri_srv_rimborsi_turno(3, now() - interval '300 day', 120, 2)->'apple') @> '["102", "103"]', 'il primo turno');
select pg_temp.vero((select tretorri_srv_rimborsi_turno(3, now() - interval '300 day', 120, 2)) is null, 'due turni di fila');
update public.tretorri_controlli set ultimo_at = now() - interval '4 hours' where nome = 'rimborsi';
select pg_temp.vero((select tretorri_srv_rimborsi_turno(3, now() - interval '300 day', 120, 1)->'apple') = '["101"]', 'il turno dopo: tocca a quello controllato da più tempo');
update public.tretorri_controlli set ultimo_at = now() - interval '4 hours' where nome = 'rimborsi';
select pg_temp.vero((select tretorri_srv_rimborsi_turno(3, now() + interval '1 day', 120, 9)->'apple') = '[]', 'gli acquisti di prima della data');

-- gli acquisti di quei numeri
select pg_temp.vero(jsonb_array_length((select tretorri_srv_rimborsi_di('google', array['GPA.1', 'GPA.2', '101', 'x'], now() - interval '9 day'))) = 2, 'gli acquisti di Google');

-- il rimborso: su una versione vecchia niente, poi sì, poi già fatto
select pg_temp.vero((select tretorri_srv_rimborsa((select id from tretorri_acquisti where transazione = 'GPA.1'), -5, '{"v":2}')) is null, 'rimborso su una versione vecchia');
select pg_temp.vero((select stato from tretorri_acquisti where transazione = 'GPA.1') = 'consegnato', 'segnato senza scrivere il progresso');
select pg_temp.vero((select tretorri_srv_rimborsa((select id from tretorri_acquisti where transazione = 'GPA.1'), (select versione from tretorri_coppe where user_id = 'r1'), '{"v":2,"monete":0}')) ? 'rimborsato', 'il rimborso non si scrive');
select pg_temp.vero((select dati->>'monete' from tretorri_coppe where user_id = 'r1') = '0', 'il progresso resta com''era');
select pg_temp.vero((select tretorri_srv_rimborsa((select id from tretorri_acquisti where transazione = 'GPA.1'), (select versione from tretorri_coppe where user_id = 'r1'), '{"v":2,"monete":9}'))->>'gia' = 'true', 'lo stesso rimborso due volte');
select pg_temp.vero((select dati->>'monete' from tretorri_coppe where user_id = 'r1') = '0', 'il secondo rimborso scrive');
select pg_temp.vero((select tretorri_srv_rimborsa((select id from tretorri_acquisti where transazione = 'GPA.2'), null, null)) ? 'rimborsato', 'il rimborso di un profilo cancellato');

-- la home lo sa, e solo di quella cassa; l'esito del giro
select pg_temp.vero((select tretorri_srv_negozio('r1')->'rimborsi'->0->>'cassa') = 'media' and jsonb_array_length((select tretorri_srv_negozio('r1')->'rimborsi')) = 1, 'le casse rimborsate per la home');
select pg_temp.vero((select tretorri_srv_negozio('t1')->'rimborsi') = '[]', 'i rimborsi di un altro');
select pg_temp.vero((select tretorri_srv_rimborsi_esito('{"google":{"tolti":1}}')), 'l''esito non si scrive');
select pg_temp.vero((select esito->'google'->>'tolti' from tretorri_controlli where nome = 'rimborsi') = '1', 'l''esito del giro');

-- niente accesso da fuori
select pg_temp.vero(not has_table_privilege('authenticated', 'public.tretorri_controlli', 'select') and not has_table_privilege('anon', 'public.tretorri_controlli', 'select'), 'controlli leggibili da fuori');
select pg_temp.vero(not has_function_privilege('authenticated', 'public.tretorri_srv_rimborsa(uuid, integer, jsonb)', 'execute') and not has_function_privilege('anon', 'public.tretorri_srv_rimborsi_turno(integer, timestamptz, integer, integer)', 'execute')
  and not has_function_privilege('authenticated', 'public.tretorri_srv_rimborsi_di(text, text[], timestamptz)', 'execute') and not has_function_privilege('authenticated', 'public.tretorri_srv_rimborsi_esito(jsonb)', 'execute'), 'funzioni dei rimborsi per tutti');
select 'rimborsi: tutto a posto';

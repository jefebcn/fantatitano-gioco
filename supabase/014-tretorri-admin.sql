-- =====================================================================
-- Titan Deck — il riassunto per l'admin dell'app: giocatori, partite, squadre e incassi (Alex, 19/12)
--
-- Si può rieseguire. Va sul progetto Supabase dell'app (nskgzpbcssnpfuxmbepa), dopo la 006, la 007, la 010 (con le
-- colonne prova, prezzo, valuta, paese e quota di tretorri_acquisti) e la 013.
--
-- PERCHÉ: Alex vuole nell'admin dell'app una linguetta «Titan Deck» con i numeri del gioco e soprattutto gli acquisti.
-- Di ogni acquisto vero una parte va ai giocatori e all'Associazione Sammarinese Calciatori: per ora il 10% del
-- prezzo pagato da chi compra (HOME_NUOVA.negozio.incassi.quota, src/config.js). La percentuale si scrive su ogni
-- acquisto quando si consegna, così il conto resta quello anche se un giorno cambia. Le prove degli store, cioè
-- TestFlight, sandbox e tester delle licenze Google, si contano a parte e non sono incassi.
--  - tretorri_admin(): solo per il proprietario, per gli altri null.
--    giocatori: quanti nella beta, quanti hanno un progresso, attivi oggi, in 7 e in 30 giorni.
--    partite: quelle col server per tipo, bot o diretta, chiuse in tutto, in 7 giorni e oggi; tutte le partite
--      finite per tipo, dai momenti del gioco; le sfide fra amici.
--    squadre: quante e quanti giocatori ci sono dentro.
--    totali: per valuta, solo acquisti veri e consegnati: quanti, incassato, parte dei giocatori, parte di Alex,
--      e quanti senza prezzo conosciuto. In centesimi. La parte dei giocatori è arrotondata acquisto per acquisto.
--    prove: quanti acquisti di prova.
--    acquisti: gli ultimi 200, veri e di prova, con la squadra di chi ha comprato.
--    per_giocatore: nei soli acquisti veri, quante volte ogni giocatore vero è uscito nelle casse, in quante casse
--      e quante copie: serve se un domani la parte dei giocatori si divide fra loro.
--  Gli acquisti fatti prima di questa migrazione erano tutti prove: il tester di Alex su Google e TestFlight.
-- =====================================================================

update public.tretorri_acquisti set prova = true where creato_at < '2026-12-19 12:00:00+00' and not prova;

create or replace function public.tretorri_admin()
returns jsonb
language sql stable security definer set search_path = public as $$
  with e as (select user_id, evento, dati, creato_at from public.tretorri_eventi),
  veri as (select * from public.tretorri_acquisti where not prova and stato = 'consegnato'),
  uscite as (
    select c.key as player_id, v.id, sum(case when jsonb_typeof(c.value) = 'number' then (c.value)::text::integer else 1 end) as copie
      from veri v, jsonb_array_elements(case when jsonb_typeof(v.contenuto->'buste') = 'array' then v.contenuto->'buste' else '[]'::jsonb end) b,
           jsonb_each(case when jsonb_typeof(b->'carte') = 'object' then b->'carte' else '{}'::jsonb end) c
     where exists (select 1 from public.adesioni_giocatori g where g.player_id = c.key)
     group by 1, 2)
  select case when not public.is_owner() then null else jsonb_build_object(
    'giocatori', jsonb_build_object(
      'beta', (select count(*) from public.tretorri_beta),
      'progresso', (select count(*) from public.tretorri_coppe),
      'oggi', (select count(distinct user_id) from e where creato_at > now() - interval '1 day'),
      'sette', (select count(distinct user_id) from e where creato_at > now() - interval '7 days'),
      'trenta', (select count(distinct user_id) from e where creato_at > now() - interval '30 days')),
    'partite', jsonb_build_object(
      'server', (select coalesce(jsonb_object_agg(tipo, jsonb_build_object('tutte', n, 'sette', s, 'oggi', o)), '{}'::jsonb) from (
          select tipo, count(*) n, count(*) filter (where creata_at > now() - interval '7 days') s,
                 count(*) filter (where creata_at > now() - interval '1 day') o
            from public.tretorri_partite where stato = 'chiusa' group by tipo) x),
      'finite', (select coalesce(jsonb_object_agg(t, n), '{}'::jsonb) from (
          select coalesce(dati->>'tipo', '?') t, count(*) n from e where evento = 'partita_fine' group by 1) x),
      'sfide', (select count(*) from public.tretorri_sfide)),
    'squadre', jsonb_build_object(
      'squadre', (select count(*) from public.tretorri_squadre),
      'membri', (select count(*) from public.tretorri_squadra_membri)),
    'totali', (select coalesce(jsonb_agg(jsonb_build_object('valuta', valuta, 'acquisti', n, 'incassato', inc,
        'giocatori', gio, 'alex', inc - gio, 'senza_prezzo', sp) order by valuta), '[]'::jsonb) from (
        select coalesce(valuta, '?') valuta, count(*) n, coalesce(sum(prezzo), 0) inc,
               coalesce(sum(round(prezzo * coalesce(quota, 0) / 100.0)), 0)::integer gio,
               count(*) filter (where prezzo is null) sp
          from veri group by 1) x),
    'prove', (select count(*) from public.tretorri_acquisti where prova),
    'acquisti', (select coalesce(jsonb_agg(jsonb_build_object('quando', a.creato_at, 'piattaforma', a.piattaforma,
        'cassa', coalesce(a.contenuto->>'cassa', a.prodotto), 'prova', a.prova, 'stato', a.stato, 'prezzo', a.prezzo,
        'valuta', a.valuta, 'paese', a.paese, 'quota', a.quota,
        'squadra', (select m.team_name from public.league_members m where m.user_id = a.user_id order by m.created_at limit 1))
        order by a.creato_at desc), '[]'::jsonb)
        from (select * from public.tretorri_acquisti order by creato_at desc limit 200) a),
    'per_giocatore', (select coalesce(jsonb_agg(jsonb_build_object('player_id', player_id, 'nome', nome, 'casse', casse,
        'copie', copie) order by copie desc, nome), '[]'::jsonb) from (
        select u.player_id, count(*) casse, sum(u.copie) copie,
               (select g.nome from public.adesioni_giocatori g where g.player_id = u.player_id order by g.created_at desc limit 1) nome
          from uscite u group by u.player_id) x)
  ) end;
$$;

revoke all on function public.tretorri_admin() from public, anon;
grant execute on function public.tretorri_admin() to authenticated;

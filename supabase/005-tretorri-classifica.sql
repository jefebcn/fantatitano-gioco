-- =====================================================================
-- Tre Torri — la classifica della lega (passo 4.3)
--
-- Si può rieseguire. Va sul progetto Supabase dell'app (fantasyfootball,
-- nskgzpbcssnpfuxmbepa), come 003 e 004.
--
-- PERCHÉ (Alex, 16/12): il tasto Classifica della home mostra, per ogni
-- lega di chi chiede, chi dei compagni gioca a Tre Torri e con quante coppe.
-- Come 004:
--  - il gioco LEGGE e basta; non scrive mai nelle tabelle del fantasy;
--  - chi chiede è sempre e solo chi ha fatto l'accesso (current_user_id(),
--    il «sub» del token, cioè auth.uid() come testo). Nessun parametro:
--    si vedono solo le leghe di cui si è membri in league_members.
--
-- tretorri_classifica_lega(): per ogni lega di chi chiede, una riga per
--   ogni membro che ha un salvataggio di Tre Torri, più sempre la riga di
--   chi chiede (io = true, coppe vuote se non ha ancora un salvataggio).
--   Colonne: lega_id, lega (nome corto, se c'è), iscritti (i membri della
--   lega), io, squadra e allenatore (team_name e owner_name della lega,
--   quelli che i compagni vedono già nell'app), colore, iniziali, stemma,
--   coppe e record (le coppe più alte mai fatte).
--   Del salvataggio si leggono solo coppe e record, e solo se sono numeri:
--   nome, mazzi, monete e il resto non escono. I membri sospesi non ci sono.
--   L'ordine e il taglio (i primi N) li fa la home.
-- =====================================================================

create or replace function public.tretorri_classifica_lega()
returns table (lega_id uuid, lega text, iscritti integer, io boolean, squadra text, allenatore text, colore text,
               iniziali text, stemma text, coppe integer, record integer)
language sql stable security definer set search_path = public as $$
  with chi as (select public.current_user_id() as id),
  mie as (
    select l.id, coalesce(nullif(l.short_name, ''), l.name) as nome, l.created_at
      from public.league_members m join public.leagues l on l.id = m.league_id, chi
     where chi.id is not null and m.user_id = chi.id
  ),
  numeri as (
    select p.user_id,
           case when p.dati->>'coppe' ~ '^[0-9]{1,9}$' then (p.dati->>'coppe')::integer end as coppe,
           case when p.dati->>'record' ~ '^[0-9]{1,9}$' then (p.dati->>'record')::integer end as record
      from public.tretorri_progressi p
  )
  select mie.id, mie.nome,
         (select count(*)::integer from public.league_members t where t.league_id = mie.id),
         m.user_id = chi.id, m.team_name, m.owner_name, m.color, m.initials, m.crest_url, n.coppe, n.record
    from mie
    join public.league_members m on m.league_id = mie.id
    cross join chi
    left join numeri n on n.user_id = m.user_id
    left join public.profiles f on f.id = m.user_id
   where (m.user_id = chi.id or (n.coppe is not null and coalesce(f.sospeso, false) = false))
   order by mie.created_at, n.coppe desc nulls last;
$$;

revoke all on function public.tretorri_classifica_lega() from public, anon;
grant execute on function public.tretorri_classifica_lega() to authenticated;

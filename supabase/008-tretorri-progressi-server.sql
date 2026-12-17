-- =====================================================================
-- Tre Torri — tutto il progresso del gioco sul server (collezione, livelli, buste)
--
-- Si può rieseguire. Va sul progetto Supabase dell'app (nskgzpbcssnpfuxmbepa), dopo la 007.
--
-- PERCHÉ (Alex, 17/12): livelli delle carte, buste con le carte e poi le casse a pagamento. Monete, diamanti, buste,
-- carte e livelli non possono più stare solo sul telefono: chi smanetta potrebbe darsi carte e livelli. Il server
-- tiene il progresso intero accanto alle coppe ufficiali (stessa riga, stessa versione, scritto tutto insieme) e la
-- funzione del server (supabase/funzioni/tretorri-partita) ci applica le stesse regole della home
-- (src/casa/nuova/stato.js) con l'ora e il caso del server. Il telefono ne tiene una copia per mostrarla.
--
--  1. tretorri_coppe.dati: il progresso (monete, diamanti, buste, collezione, mazzi, premi del cammino...). La prima
--     volta viene dal salvataggio dell'account (tretorri_progressi), come le coppe: i tester tengono quello che hanno.
--  2. tretorri_srv_stato(user): come prima, più «dati».
--  3. tretorri_srv_scrivi(..., p_dati): come prima, più il progresso nuovo (null: resta com'è).
--  4. tretorri_partite.livelli: i livelli delle carte con cui si gioca la partita (del giocatore e del bot), letti
--     dal server all'inizio e usati per rigiocarla. Mai quelli mandati dal telefono.
-- =====================================================================

alter table public.tretorri_coppe add column if not exists dati jsonb check (dati is null or jsonb_typeof(dati) = 'object');
alter table public.tretorri_partite add column if not exists livelli jsonb;

create or replace function public.tretorri_srv_stato(p_user text)
returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  d jsonb;
  num constant text := '^[0-9]{1,7}$';
begin
  if p_user is null then return null; end if;
  select p.dati into d from public.tretorri_progressi p where p.user_id = p_user;
  if not exists (select 1 from public.tretorri_coppe where user_id = p_user) then
    insert into public.tretorri_coppe (user_id, coppe, record, arena_max, vittorie, sconfitte, pareggi, dati)
    values (p_user,
      case when d->>'coppe' ~ num then (d->>'coppe')::integer else 0 end,
      greatest(case when d->>'record' ~ num then (d->>'record')::integer else 0 end, case when d->>'coppe' ~ num then (d->>'coppe')::integer else 0 end),
      case when d->>'arenaMax' ~ '^[0-9]{1,2}$' then (d->>'arenaMax')::integer else 0 end,
      case when d#>>'{partite,vittorie}' ~ num then (d#>>'{partite,vittorie}')::integer else 0 end,
      case when d#>>'{partite,sconfitte}' ~ num then (d#>>'{partite,sconfitte}')::integer else 0 end,
      case when d#>>'{partite,pareggi}' ~ num then (d#>>'{partite,pareggi}')::integer else 0 end,
      d)
    on conflict (user_id) do nothing;
  else
    -- chi aveva già le coppe ufficiali (007) ma non ancora il progresso: lo prende dal salvataggio, una volta
    update public.tretorri_coppe set dati = d where user_id = p_user and dati is null and d is not null;
  end if;
  return (select jsonb_build_object(
    'coppe', c.coppe, 'record', c.record, 'arenaMax', c.arena_max, 'versione', c.versione, 'dati', c.dati,
    'partite', jsonb_build_object('vittorie', c.vittorie, 'sconfitte', c.sconfitte, 'pareggi', c.pareggi),
    'aperte', coalesce((select jsonb_agg(jsonb_build_object('id', p.id, 'tipo', p.tipo, 'seme', p.seme, 'livello', p.livello,
                                                            'mazzo', p.mazzo, 'livelli', p.livelli, 'creata', p.creata_at) order by p.creata_at)
                          from public.tretorri_partite p where p.user_id = p_user and p.stato = 'aperta'), '[]'::jsonb),
    'oggi', (select count(*) from public.tretorri_partite p where p.user_id = p_user and p.creata_at > now() - interval '24 hours'))
    from public.tretorri_coppe c where c.user_id = p_user);
end $$;

drop function if exists public.tretorri_srv_scrivi(text, integer, jsonb, jsonb, jsonb);
create or replace function public.tretorri_srv_scrivi(p_user text, p_versione integer, p_valori jsonb, p_chiudi jsonb, p_apri jsonb, p_dati jsonb default null)
returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  nuova uuid;
  x jsonb;
begin
  if p_dati is not null and (jsonb_typeof(p_dati) <> 'object' or pg_column_size(p_dati) > 65536) then return null; end if;
  update public.tretorri_coppe set
    coppe = (p_valori->>'coppe')::integer, record = (p_valori->>'record')::integer, arena_max = (p_valori->>'arenaMax')::integer,
    vittorie = (p_valori#>>'{partite,vittorie}')::integer, sconfitte = (p_valori#>>'{partite,sconfitte}')::integer,
    pareggi = (p_valori#>>'{partite,pareggi}')::integer, dati = coalesce(p_dati, dati),
    versione = versione + 1, aggiornato_at = now()
  where user_id = p_user and versione = p_versione;
  if not found then return null; end if;
  for x in select * from jsonb_array_elements(coalesce(p_chiudi, '[]'::jsonb)) loop
    update public.tretorri_partite set stato = x->>'stato', esito = x->>'esito', coppe = (x->>'coppe')::integer,
           motivo = left(x->>'motivo', 40), chiusa_at = now()
     where id = (x->>'id')::uuid and user_id = p_user and stato = 'aperta';
  end loop;
  if p_apri is not null then
    insert into public.tretorri_partite (user_id, tipo, seme, livello, mazzo, livelli)
    values (p_user, p_apri->>'tipo', (p_apri->>'seme')::integer, p_apri->>'livello', p_apri->'mazzo', p_apri->'livelli')
    returning id into nuova;
  end if;
  -- ogni tanto, la pulizia delle partite chiuse da più di 30 giorni
  if random() < 0.05 then
    delete from public.tretorri_partite where stato <> 'aperta' and creata_at < now() - interval '30 days';
  end if;
  return jsonb_build_object('versione', p_versione + 1, 'id', nuova);
end $$;

revoke all on function public.tretorri_srv_stato(text) from public, anon, authenticated;
revoke all on function public.tretorri_srv_scrivi(text, integer, jsonb, jsonb, jsonb, jsonb) from public, anon, authenticated;
grant execute on function public.tretorri_srv_stato(text) to service_role;
grant execute on function public.tretorri_srv_scrivi(text, integer, jsonb, jsonb, jsonb, jsonb) to service_role;

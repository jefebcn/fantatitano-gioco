-- =====================================================================
-- Titan Deck — i rimborsi delle casse (Alex, 28/12)
--
-- Si può rieseguire. Va sul progetto Supabase dell'app (nskgzpbcssnpfuxmbepa), dopo la 010 rilanciata con le colonne
-- rimborsato_at e controllato_at.
--
-- PERCHÉ: chi compra una cassa può chiedere il rimborso ad Apple o a Google. Finora i soldi tornavano indietro e le
-- carte restavano, e l'acquisto contava ancora negli incassi e nella parte dei giocatori. Adesso la funzione del server
-- (giroRimborsi in supabase/funzioni/tretorri-partita/index.js) chiede ogni tanto agli store quali acquisti sono stati
-- rimborsati, toglie dal progresso quello che la cassa aveva dato e segna l'acquisto «rimborsato».
--
--  1. tretorri_controlli: quando è stato fatto l'ultimo giro e com'è finito. Nessun dato di persone.
--  2. tretorri_srv_rimborsi_turno(ore, dal, giorni, massimo): dà il turno a una sola chiamata ogni «ore» (null alle
--     altre) e, per l'App Store, i numeri degli acquisti consegnati da controllare, prima quelli guardati da più tempo.
--  3. tretorri_srv_rimborsi_di(piattaforma, transazioni, dal): di questi numeri, gli acquisti nostri ancora consegnati.
--  4. tretorri_srv_rimborsa(id, versione, dati): scrive insieme il progresso senza la cassa e l'acquisto rimborsato. Se
--     il progresso è cambiato nel frattempo non scrive niente (null: si riprova); se era già rimborsato lo dice.
--  5. tretorri_srv_rimborsi_esito(esito): com'è finito il giro, da guardare se qualcosa non torna.
-- Tutto solo per service_role.
-- =====================================================================

create table if not exists public.tretorri_controlli (
  nome text primary key check (length(nome) between 1 and 40),
  ultimo_at timestamptz not null default now(),
  esito jsonb
);
alter table public.tretorri_controlli enable row level security;
revoke all on public.tretorri_controlli from public, anon, authenticated;

create or replace function public.tretorri_srv_rimborsi_turno(p_ore integer, p_dal timestamptz, p_giorni integer, p_massimo integer)
returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  da_chiedere jsonb;
begin
  insert into public.tretorri_controlli as c (nome, ultimo_at) values ('rimborsi', now())
    on conflict (nome) do update set ultimo_at = now() where c.ultimo_at < now() - make_interval(hours => p_ore);
  if not found then return null; end if;
  with scelti as (
    select a.id from public.tretorri_acquisti a
     where a.piattaforma = 'apple' and a.stato = 'consegnato' and a.creato_at >= p_dal
       and a.creato_at > now() - make_interval(days => p_giorni)
     order by a.controllato_at nulls first, a.creato_at limit greatest(p_massimo, 0)),
  segnati as (
    update public.tretorri_acquisti a set controllato_at = now() from scelti s where a.id = s.id returning a.transazione)
  select coalesce(jsonb_agg(transazione), '[]'::jsonb) into da_chiedere from segnati;
  return jsonb_build_object('apple', da_chiedere);
end $$;

create or replace function public.tretorri_srv_rimborsi_di(p_piattaforma text, p_transazioni text[], p_dal timestamptz)
returns jsonb
language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', a.id, 'user', a.user_id, 'contenuto', a.contenuto) order by a.creato_at), '[]'::jsonb)
    from public.tretorri_acquisti a
   where a.piattaforma = p_piattaforma and a.transazione = any(p_transazioni) and a.stato = 'consegnato' and a.creato_at >= p_dal;
$$;

create or replace function public.tretorri_srv_rimborsa(p_id uuid, p_versione integer, p_dati jsonb)
returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  a public.tretorri_acquisti;
begin
  select * into a from public.tretorri_acquisti where id = p_id for update;
  if not found then return null; end if;
  if a.stato <> 'consegnato' then return jsonb_build_object('gia', true); end if;
  if a.user_id is not null then
    if p_dati is null or jsonb_typeof(p_dati) <> 'object' or pg_column_size(p_dati) > 65536 then return null; end if;
    update public.tretorri_coppe set dati = p_dati, versione = versione + 1, aggiornato_at = now()
     where user_id = a.user_id and versione = p_versione;
    if not found then return null; end if;
  end if;
  update public.tretorri_acquisti set stato = 'rimborsato', rimborsato_at = now() where id = p_id;
  return jsonb_build_object('rimborsato', true);
end $$;

create or replace function public.tretorri_srv_rimborsi_esito(p_esito jsonb)
returns boolean
language sql security definer set search_path = public as $$
  update public.tretorri_controlli set esito = p_esito where nome = 'rimborsi' returning true;
$$;

revoke all on function public.tretorri_srv_rimborsi_turno(integer, timestamptz, integer, integer) from public, anon, authenticated;
revoke all on function public.tretorri_srv_rimborsi_di(text, text[], timestamptz) from public, anon, authenticated;
revoke all on function public.tretorri_srv_rimborsa(uuid, integer, jsonb) from public, anon, authenticated;
revoke all on function public.tretorri_srv_rimborsi_esito(jsonb) from public, anon, authenticated;
grant execute on function public.tretorri_srv_rimborsi_turno(integer, timestamptz, integer, integer) to service_role;
grant execute on function public.tretorri_srv_rimborsi_di(text, text[], timestamptz) to service_role;
grant execute on function public.tretorri_srv_rimborsa(uuid, integer, jsonb) to service_role;
grant execute on function public.tretorri_srv_rimborsi_esito(jsonb) to service_role;

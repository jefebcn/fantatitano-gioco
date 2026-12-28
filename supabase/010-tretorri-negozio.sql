-- =====================================================================
-- Tre Torri — il negozio: casse a pagamento con Apple e Google (PR 3a)
--
-- Si può rieseguire. Va sul progetto Supabase dell'app (nskgzpbcssnpfuxmbepa), dopo la 009.
--
-- PERCHÉ (Alex, 17/12): le casse da 0,99 / 1,99 / 2,99 € si comprano nelle app (App Store e Google Play). Lo store
-- prende i soldi; la funzione del server (supabase/funzioni/tretorri-partita) controlla l'acquisto con lo store e
-- solo allora apre la cassa e la mette nel progresso. Ogni acquisto ha il suo numero dello store (transazione) e si
-- consegna una volta sola, anche se il telefono lo manda due volte o la rete cade a metà.
--
--  1. tretorri_acquisti: un acquisto consegnato (piattaforma, transazione, prodotto, cosa c'era dentro). Il numero
--     della transazione è unico per piattaforma. stato: 'consegnato' o 'rimborsato' (dalla 016).
--     Quando un profilo si cancella, i suoi acquisti restano senza nome (user_id null): il numero resta per non
--     consegnare due volte, nessun dato della persona (trigger su profiles, vedi sotto).
--  2. tretorri_srv_negozio(user): le carte vendibili (player_id dei giocatori veri con l'ultima adesione «aderisco»,
--     consenso commerciale, maggiorenni, verificati, non ritirati), quante casse ha preso nelle ultime 24 ore e quelle
--     che gli sono state rimborsate negli ultimi 30 giorni.
--     Il consenso commerciale vale solo dal testo p3 in poi (Alex, 19/12): la casella `sponsor` c'era già sulle
--     adesioni v1 di ottobre, ma lì voleva dire sponsor e premi, non casse a pagamento (app, migrazione 111).
--  3. tretorri_srv_compra(...): scrive insieme il progresso nuovo e l'acquisto; se quella transazione c'è già non
--     scrive niente e dice cosa era stato consegnato. Solo service_role.
-- Niente accesso diretto: RLS accesa senza regole, solo la chiave del server.
-- =====================================================================

create table if not exists public.tretorri_acquisti (
  id uuid primary key default gen_random_uuid(),
  user_id text,
  piattaforma text not null check (piattaforma in ('apple', 'google', 'prova')),
  transazione text not null check (length(transazione) between 1 and 200),
  prodotto text not null check (length(prodotto) between 1 and 100),
  stato text not null default 'consegnato' check (stato in ('consegnato', 'rimborsato')),
  contenuto jsonb,
  creato_at timestamptz not null default now(),
  unique (piattaforma, transazione)
);
create index if not exists tretorri_acquisti_utente on public.tretorri_acquisti (user_id, creato_at);
-- per gli incassi (Alex, 19/12, vedi la 014): se era una prova degli store, quanto ha pagato in centesimi, valuta,
-- paese e la parte per i giocatori in percentuale, scritta al momento dell'acquisto
alter table public.tretorri_acquisti add column if not exists prova boolean not null default false;
alter table public.tretorri_acquisti add column if not exists prezzo integer check (prezzo >= 0);
alter table public.tretorri_acquisti add column if not exists valuta text check (length(valuta) <= 3);
alter table public.tretorri_acquisti add column if not exists paese text check (length(paese) <= 3);
alter table public.tretorri_acquisti add column if not exists quota integer check (quota between 0 and 100);
-- per i rimborsi (Alex, 28/12, vedi la 016): quando è stato rimborsato e quando si è chiesto l'ultima volta allo store
alter table public.tretorri_acquisti add column if not exists rimborsato_at timestamptz;
alter table public.tretorri_acquisti add column if not exists controllato_at timestamptz;
alter table public.tretorri_acquisti enable row level security;
revoke all on public.tretorri_acquisti from public, anon, authenticated;

create or replace function public.tretorri_srv_negozio(p_user text)
returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'vendibili', coalesce((select jsonb_agg(a.player_id) from (
        select distinct on (g.player_id) g.player_id, g.scelta, g.sponsor, g.maggiorenne, g.stato, g.verificato_at, g.ritirato_at,
               g.versione
          from public.adesioni_giocatori g where g.player_id is not null order by g.player_id, g.created_at desc) a
      where a.scelta = 'aderisco' and a.sponsor is true and a.maggiorenne is true and a.stato = 'verificato'
        and a.verificato_at is not null and a.ritirato_at is null
        -- testo p3, p4 o successivo, e registrato fra i testi dei consensi
        and a.versione ~ '^p([3-9]|[1-9][0-9]+) · '
        and exists (select 1 from public.consensi_testi t where t.versione = a.versione)), '[]'::jsonb),
    'oggi', (select count(*) from public.tretorri_acquisti c where c.user_id = p_user and c.creato_at > now() - interval '24 hours'),
    -- le casse rimborsate negli ultimi 30 giorni, che la home dice una volta a chi le aveva comprate
    'rimborsi', coalesce((select jsonb_agg(jsonb_build_object('id', c.id, 'cassa', c.contenuto->>'cassa') order by c.rimborsato_at)
        from public.tretorri_acquisti c where c.user_id = p_user and c.stato = 'rimborsato' and c.rimborsato_at > now() - interval '30 days'), '[]'::jsonb));
$$;

create or replace function public.tretorri_srv_compra(p_user text, p_versione integer, p_dati jsonb, p_acquisto jsonb)
returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  gia public.tretorri_acquisti;
begin
  if p_dati is null or jsonb_typeof(p_dati) <> 'object' or pg_column_size(p_dati) > 65536 then return null; end if;
  select * into gia from public.tretorri_acquisti
   where piattaforma = p_acquisto->>'piattaforma' and transazione = p_acquisto->>'transazione';
  if found then
    return jsonb_build_object('gia', true, 'mio', gia.user_id = p_user, 'contenuto', gia.contenuto);
  end if;
  update public.tretorri_coppe set dati = p_dati, versione = versione + 1, aggiornato_at = now()
   where user_id = p_user and versione = p_versione;
  if not found then return null; end if;
  -- due richieste insieme con la stessa transazione: la seconda si ferma qui (unique) e non scrive niente
  insert into public.tretorri_acquisti (user_id, piattaforma, transazione, prodotto, contenuto, prova, prezzo, valuta, paese, quota)
  values (p_user, p_acquisto->>'piattaforma', p_acquisto->>'transazione', p_acquisto->>'prodotto', p_acquisto->'contenuto',
    coalesce(p_acquisto->'prova' = 'true'::jsonb, false),
    case when p_acquisto->>'prezzo' ~ '^[0-9]{1,7}$' then (p_acquisto->>'prezzo')::integer end,
    left(p_acquisto->>'valuta', 3), left(p_acquisto->>'paese', 3),
    case when p_acquisto->>'quota' ~ '^[0-9]{1,3}$' then least((p_acquisto->>'quota')::integer, 100) end);
  return jsonb_build_object('versione', p_versione + 1);
end $$;

-- un profilo cancellato (elimina_profilo() dell'app, o a mano): i suoi acquisti restano solo come numeri
create or replace function public.tretorri_acquisti_anonimi()
returns trigger
language plpgsql security definer set search_path = public as $$
begin
  update public.tretorri_acquisti set user_id = null where user_id = old.id::text;
  return old;
end $$;
drop trigger if exists tretorri_acquisti_anonimi on public.profiles;
create trigger tretorri_acquisti_anonimi after delete on public.profiles for each row execute function public.tretorri_acquisti_anonimi();

revoke all on function public.tretorri_srv_negozio(text) from public, anon, authenticated;
revoke all on function public.tretorri_srv_compra(text, integer, jsonb, jsonb) from public, anon, authenticated;
revoke all on function public.tretorri_acquisti_anonimi() from public, anon, authenticated;
grant execute on function public.tretorri_srv_negozio(text) to service_role;
grant execute on function public.tretorri_srv_compra(text, integer, jsonb, jsonb) to service_role;

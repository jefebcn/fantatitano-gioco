-- =====================================================================
-- Tre Torri — le coppe ufficiali e la classifica generale
--
-- Si può rieseguire. Va sul progetto Supabase dell'app (fantasyfootball,
-- nskgzpbcssnpfuxmbepa), come 003-006.
--
-- PERCHÉ (Alex, 17/12): una classifica generale di tutti quelli che
-- giocano. Le coppe del salvataggio le scrive il telefono e chi smanetta
-- può gonfiarle: quelle della classifica le scrive solo il server. Il
-- server dà il seme a inizio partita e a fine partita la rigioca dalle
-- giocate (tre-torri/sim/verifica.js, deterministica), col bot che gioca
-- da sé. Le regole (coppe per vittoria e sconfitta, arene, bot) stanno nel
-- codice del gioco (src/config.js) e le applica la funzione del server
-- (supabase/funzioni/tretorri-partita): qui ci sono solo i dati, scritti
-- tutti insieme.
--
--  1. tretorri_coppe: una riga per giocatore (coppe, record, arena
--     raggiunta, partite vinte, perse, pari). versione cresce a ogni
--     scrittura: due scritture insieme non si pestano i piedi.
--  2. tretorri_partite: le partite date dal server (seme, bot, mazzo). Una
--     partita aperta e mai chiusa conta come persa quando se ne apre
--     un'altra (chi chiude l'app per non perdere, perde lo stesso). Le
--     partite chiuse si cancellano da sole dopo 30 giorni (ogni tanto, a
--     una scrittura): servono solo a contare quelle del giorno.
--  3. tretorri_chi_sono(): chi chiama, se è ammesso al gioco (proprietario
--     o tester). La funzione del server la chiede col token di chi gioca.
--  4. tretorri_srv_stato(user) e tretorri_srv_scrivi(...): solo per la
--     funzione del server (service_role). La prima volta che un giocatore
--     arriva, le sue coppe partono da quelle del salvataggio (i tester
--     tengono i progressi della beta, Alex 16/12).
--     tretorri_srv_partita(id): di chi è una partita, di che tipo e se è
--     ancora aperta (per i risultati delle partite in diretta, che manda
--     il server della diretta con la sua chiave).
--     tretorri_srv_chiave_ok(nome, valore): la chiave del server della
--     diretta è giusta? Nel database c'è solo la sua impronta (sha256, in
--     tretorri_chiavi); la chiave vera sta solo nei segreti di Cloudflare.
--  5. tretorri_classifica_generale(quanti): i primi «quanti» (massimo 200)
--     per coppe, col nome del profilo Fantatitano (quello che gli
--     avversari vedono già), più la riga di chi chiede. Niente id né altri
--     dati. I profili sospesi non ci sono. Solo per chi è ammesso.
-- =====================================================================

create table if not exists public.tretorri_coppe (
  user_id       text primary key,
  coppe         integer not null default 0 check (coppe >= 0),
  record        integer not null default 0 check (record >= 0),
  arena_max     integer not null default 0 check (arena_max >= 0),
  vittorie      integer not null default 0 check (vittorie >= 0),
  sconfitte     integer not null default 0 check (sconfitte >= 0),
  pareggi       integer not null default 0 check (pareggi >= 0),
  versione      integer not null default 0,
  aggiornato_at timestamptz not null default now()
);
create index if not exists tretorri_coppe_ordine on public.tretorri_coppe (coppe desc, aggiornato_at);

create table if not exists public.tretorri_partite (
  id        uuid primary key default gen_random_uuid(),
  user_id   text not null,
  tipo      text not null check (tipo in ('bot', 'diretta')),
  seme      integer not null,
  livello   text,
  mazzo     jsonb,
  stato     text not null default 'aperta' check (stato in ('aperta', 'chiusa', 'abbandonata', 'rifiutata')),
  esito     text check (esito in ('vittoria', 'sconfitta', 'pareggio')),
  coppe     integer,
  motivo    text,
  creata_at timestamptz not null default now(),
  chiusa_at timestamptz
);
create index if not exists tretorri_partite_aperte on public.tretorri_partite (user_id) where stato = 'aperta';
create index if not exists tretorri_partite_giorno on public.tretorri_partite (user_id, creata_at);

create table if not exists public.tretorri_chiavi (
  nome     text primary key,
  impronta text not null
);

alter table public.tretorri_chiavi enable row level security;
alter table public.tretorri_coppe enable row level security;
alter table public.tretorri_partite enable row level security;
revoke all on table public.tretorri_coppe from public, anon, authenticated;
revoke all on table public.tretorri_partite from public, anon, authenticated;
revoke all on table public.tretorri_chiavi from public, anon, authenticated;

create or replace function public.tretorri_chi_sono()
returns text
language sql stable security definer set search_path = public as $$
  select case when public.tretorri_ammesso() then public.current_user_id() end;
$$;

-- Lo stato di un giocatore per la funzione del server: la sua riga (creata la prima volta dalle coppe del
-- salvataggio), le partite aperte e quante ne ha aperte nelle ultime 24 ore.
create or replace function public.tretorri_srv_stato(p_user text)
returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  d jsonb;
  num constant text := '^[0-9]{1,7}$';
begin
  if p_user is null then return null; end if;
  if not exists (select 1 from public.tretorri_coppe where user_id = p_user) then
    select p.dati into d from public.tretorri_progressi p where p.user_id = p_user;
    insert into public.tretorri_coppe (user_id, coppe, record, arena_max, vittorie, sconfitte, pareggi)
    values (p_user,
      case when d->>'coppe' ~ num then (d->>'coppe')::integer else 0 end,
      greatest(case when d->>'record' ~ num then (d->>'record')::integer else 0 end, case when d->>'coppe' ~ num then (d->>'coppe')::integer else 0 end),
      case when d->>'arenaMax' ~ '^[0-9]{1,2}$' then (d->>'arenaMax')::integer else 0 end,
      case when d#>>'{partite,vittorie}' ~ num then (d#>>'{partite,vittorie}')::integer else 0 end,
      case when d#>>'{partite,sconfitte}' ~ num then (d#>>'{partite,sconfitte}')::integer else 0 end,
      case when d#>>'{partite,pareggi}' ~ num then (d#>>'{partite,pareggi}')::integer else 0 end)
    on conflict (user_id) do nothing;
  end if;
  return (select jsonb_build_object(
    'coppe', c.coppe, 'record', c.record, 'arenaMax', c.arena_max, 'versione', c.versione,
    'partite', jsonb_build_object('vittorie', c.vittorie, 'sconfitte', c.sconfitte, 'pareggi', c.pareggi),
    'aperte', coalesce((select jsonb_agg(jsonb_build_object('id', p.id, 'tipo', p.tipo, 'seme', p.seme, 'livello', p.livello,
                                                            'mazzo', p.mazzo, 'creata', p.creata_at) order by p.creata_at)
                          from public.tretorri_partite p where p.user_id = p_user and p.stato = 'aperta'), '[]'::jsonb),
    'oggi', (select count(*) from public.tretorri_partite p where p.user_id = p_user and p.creata_at > now() - interval '24 hours'))
    from public.tretorri_coppe c where c.user_id = p_user);
end $$;

-- Scrive tutto insieme: i nuovi numeri del giocatore, le partite che si chiudono e quella che si apre. Se nel
-- frattempo qualcun altro ha scritto (versione diversa) non tocca niente e torna null: la funzione riprova.
-- p_valori: { coppe, record, arenaMax, partite: { vittorie, sconfitte, pareggi } }
-- p_chiudi: [{ id, stato, esito, coppe, motivo }]   p_apri: { tipo, seme, livello, mazzo } oppure null
create or replace function public.tretorri_srv_scrivi(p_user text, p_versione integer, p_valori jsonb, p_chiudi jsonb, p_apri jsonb)
returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  nuova uuid;
  x jsonb;
begin
  update public.tretorri_coppe set
    coppe = (p_valori->>'coppe')::integer, record = (p_valori->>'record')::integer, arena_max = (p_valori->>'arenaMax')::integer,
    vittorie = (p_valori#>>'{partite,vittorie}')::integer, sconfitte = (p_valori#>>'{partite,sconfitte}')::integer,
    pareggi = (p_valori#>>'{partite,pareggi}')::integer, versione = versione + 1, aggiornato_at = now()
  where user_id = p_user and versione = p_versione;
  if not found then return null; end if;
  for x in select * from jsonb_array_elements(coalesce(p_chiudi, '[]'::jsonb)) loop
    update public.tretorri_partite set stato = x->>'stato', esito = x->>'esito', coppe = (x->>'coppe')::integer,
           motivo = left(x->>'motivo', 40), chiusa_at = now()
     where id = (x->>'id')::uuid and user_id = p_user and stato = 'aperta';
  end loop;
  if p_apri is not null then
    insert into public.tretorri_partite (user_id, tipo, seme, livello, mazzo)
    values (p_user, p_apri->>'tipo', (p_apri->>'seme')::integer, p_apri->>'livello', p_apri->'mazzo')
    returning id into nuova;
  end if;
  -- ogni tanto, la pulizia delle partite chiuse da più di 30 giorni
  if random() < 0.05 then
    delete from public.tretorri_partite where stato <> 'aperta' and creata_at < now() - interval '30 days';
  end if;
  return jsonb_build_object('versione', p_versione + 1, 'id', nuova);
end $$;

create or replace function public.tretorri_srv_partita(p_id uuid)
returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object('user', p.user_id, 'tipo', p.tipo, 'stato', p.stato) from public.tretorri_partite p where p.id = p_id;
$$;

create or replace function public.tretorri_srv_chiave_ok(p_nome text, p_valore text)
returns boolean
language sql stable security definer set search_path = public, extensions as $$
  select coalesce(length(p_valore) >= 32 and exists (select 1 from public.tretorri_chiavi k
    where k.nome = p_nome and k.impronta = encode(digest(p_valore, 'sha256'), 'hex')), false);
$$;

create or replace function public.tretorri_classifica_generale(p_quanti integer default 100)
returns table (posto bigint, nome text, coppe integer, io boolean)
language sql stable security definer set search_path = public as $$
  with chi as (select public.current_user_id() as id where public.tretorri_ammesso()),
  tutti as (
    select c.user_id, c.coppe, f.display_name,
           rank() over (order by c.coppe desc) as posto,
           row_number() over (order by c.coppe desc, c.aggiornato_at) as fila
      from public.tretorri_coppe c
      left join public.profiles f on f.id = c.user_id
     where coalesce(f.sospeso, false) = false and (c.coppe > 0 or c.vittorie + c.sconfitte + c.pareggi > 0)
  )
  select t.posto, t.display_name, t.coppe, t.user_id = chi.id
    from tutti t cross join chi
   where t.fila <= least(greatest(coalesce(p_quanti, 100), 1), 200) or t.user_id = chi.id
   order by t.fila;
$$;

revoke all on function public.tretorri_chi_sono() from public, anon;
revoke all on function public.tretorri_srv_stato(text) from public, anon, authenticated;
revoke all on function public.tretorri_srv_scrivi(text, integer, jsonb, jsonb, jsonb) from public, anon, authenticated;
revoke all on function public.tretorri_srv_partita(uuid) from public, anon, authenticated;
revoke all on function public.tretorri_srv_chiave_ok(text, text) from public, anon, authenticated;
revoke all on function public.tretorri_classifica_generale(integer) from public, anon;
grant execute on function public.tretorri_chi_sono() to authenticated;
grant execute on function public.tretorri_srv_stato(text) to service_role;
grant execute on function public.tretorri_srv_scrivi(text, integer, jsonb, jsonb, jsonb) to service_role;
grant execute on function public.tretorri_srv_partita(uuid) to service_role;
grant execute on function public.tretorri_srv_chiave_ok(text, text) to service_role;
grant execute on function public.tretorri_classifica_generale(integer) to authenticated;

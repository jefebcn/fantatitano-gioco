-- =====================================================================
-- Tre Torri — la beta chiusa (fase 5): chi entra, le misure, le segnalazioni
--
-- Si può rieseguire. Va sul progetto Supabase dell'app (fantasyfootball,
-- nskgzpbcssnpfuxmbepa), come 003, 004 e 005.
--
-- PERCHÉ (Alex, 16/12): la beta la provano 10-20 persone scelte da Alex.
--  - tretorri_beta: la lista dei tester. Dal telefono nessuno la legge né la
--    scrive: la compila il proprietario dal pannello di Supabase.
--  - tretorri_interruttore: un interruttore generale. Spento, la beta si
--    chiude subito per tutti i tester (il proprietario entra sempre), senza
--    pubblicare niente: update tretorri_interruttore set aperta = false.
--  - tretorri_ammesso(): chi ha fatto l'accesso può giocare? Proprietario
--    sempre, tester solo con l'interruttore acceso. Lo usano il gioco sotto
--    fantatitano.site/gioco/ e il pulsante THE GAME dell'app.
--  - tretorri_eventi e tretorri_segna(): le misure della beta, solo dai
--    tester. Chi è viene dal token; niente nomi, posizioni, indirizzi o
--    testi scritti: un evento di una lista fissa, pochi dati piccoli e la
--    piattaforma. Le righe più vecchie di 90 giorni si cancellano da sole.
--  - tretorri_segnalazioni e tretorri_segnala(): il tasto «Segnala» dei
--    tester, una riga di testo e i dati tecnici (telefono, schermo,
--    versione, sezione).
--  - tretorri_misure(): il riassunto, solo per il proprietario: totali e
--    percentuali, più le ultime segnalazioni.
-- =====================================================================

create table if not exists public.tretorri_beta (
  user_id    text primary key,
  nota       text,
  aggiunto_at timestamptz not null default now()
);
alter table public.tretorri_beta enable row level security;
revoke all on table public.tretorri_beta from public, anon, authenticated;

create table if not exists public.tretorri_interruttore (
  id     boolean primary key default true check (id),
  aperta boolean not null default true,
  cambiato_at timestamptz not null default now()
);
insert into public.tretorri_interruttore (id) values (true) on conflict (id) do nothing;
alter table public.tretorri_interruttore enable row level security;
revoke all on table public.tretorri_interruttore from public, anon, authenticated;

create table if not exists public.tretorri_eventi (
  id          bigint generated always as identity primary key,
  user_id     text not null,
  evento      text not null,
  dati        jsonb not null default '{}'::jsonb,
  piattaforma text not null,
  creato_at   timestamptz not null default now()
);
create index if not exists tretorri_eventi_quando on public.tretorri_eventi (creato_at);
create index if not exists tretorri_eventi_chi on public.tretorri_eventi (user_id, creato_at);
alter table public.tretorri_eventi enable row level security;
revoke all on table public.tretorri_eventi from public, anon, authenticated;

create table if not exists public.tretorri_segnalazioni (
  id        bigint generated always as identity primary key,
  user_id   text not null,
  testo     text not null,
  tecnici   jsonb not null default '{}'::jsonb,
  creato_at timestamptz not null default now()
);
create index if not exists tretorri_segnalazioni_chi on public.tretorri_segnalazioni (user_id, creato_at);
alter table public.tretorri_segnalazioni enable row level security;
revoke all on table public.tretorri_segnalazioni from public, anon, authenticated;

-- è un tester (in lista e con la beta aperta)? senza il proprietario
create or replace function public.tretorri_tester()
returns boolean
language sql stable security definer set search_path = public as $$
  select public.current_user_id() is not null
     and exists (select 1 from public.tretorri_beta b where b.user_id = public.current_user_id())
     and coalesce((select i.aperta from public.tretorri_interruttore i where i.id), false);
$$;

create or replace function public.tretorri_ammesso()
returns boolean
language sql stable security definer set search_path = public as $$
  select public.is_owner() or public.tretorri_tester();
$$;

/* Un evento della beta. Solo dai tester, solo eventi della lista, dati piccoli (al massimo 512 byte, al massimo
   8 chiavi in cima, nessun oggetto dentro), al massimo 600 eventi al giorno a testa. Ogni tanto si portano via le
   righe più vecchie di 90 giorni. Torna true se l'ha segnato. */
create or replace function public.tretorri_segna(p_evento text, p_dati jsonb default '{}'::jsonb, p_piattaforma text default 'altro')
returns boolean
language plpgsql security definer set search_path = public as $$
declare
  chi text := public.current_user_id();
begin
  if chi is null or not public.tretorri_tester() then return false; end if;
  if p_evento is null or p_evento not in ('home', 'partita_inizio', 'partita_fine', 'tutorial', 'sfida_mandata',
     'sfida_aperta', 'busta_aperta', 'errore', 'disconnesso', 'cassa_comprata', 'cassa_errore', 'negozio_prezzi',
     'prezzi_errore') then return false; end if;
  if p_piattaforma is null or p_piattaforma not in ('app_ios', 'web_ios', 'android', 'altro') then p_piattaforma := 'altro'; end if;
  p_dati := coalesce(p_dati, '{}'::jsonb);
  if jsonb_typeof(p_dati) <> 'object' or pg_column_size(p_dati) > 512
     or (select count(*) from jsonb_each(p_dati)) > 8
     or exists (select 1 from jsonb_each(p_dati) e where jsonb_typeof(e.value) in ('object', 'array')) then return false; end if;
  if (select count(*) from public.tretorri_eventi e where e.user_id = chi and e.creato_at > now() - interval '1 day') >= 600 then return false; end if;
  insert into public.tretorri_eventi (user_id, evento, dati, piattaforma) values (chi, p_evento, p_dati, p_piattaforma);
  -- la pulizia dei 90 giorni, a pezzi piccoli, una volta ogni tanto
  if random() < 0.05 then
    delete from public.tretorri_eventi where id in (select id from public.tretorri_eventi where creato_at < now() - interval '90 days' limit 500);
  end if;
  return true;
end $$;

/* Una segnalazione del tasto «Segnala»: solo dai tester e dal proprietario, testo da 3 a 500 lettere, dati tecnici
   piccoli (come gli eventi), al massimo 20 al giorno a testa. */
create or replace function public.tretorri_segnala(p_testo text, p_tecnici jsonb default '{}'::jsonb)
returns boolean
language plpgsql security definer set search_path = public as $$
declare
  chi text := public.current_user_id();
  t text := btrim(coalesce(p_testo, ''));
begin
  if chi is null or not public.tretorri_ammesso() then return false; end if;
  if char_length(t) < 3 or char_length(t) > 500 then return false; end if;
  p_tecnici := coalesce(p_tecnici, '{}'::jsonb);
  if jsonb_typeof(p_tecnici) <> 'object' or pg_column_size(p_tecnici) > 512
     or exists (select 1 from jsonb_each(p_tecnici) e where jsonb_typeof(e.value) in ('object', 'array')) then return false; end if;
  if (select count(*) from public.tretorri_segnalazioni s where s.user_id = chi and s.creato_at > now() - interval '1 day') >= 20 then return false; end if;
  insert into public.tretorri_segnalazioni (user_id, testo, tecnici) values (chi, t, p_tecnici);
  return true;
end $$;

/* Il riassunto della beta, solo per il proprietario (per gli altri null). Le misure del piano: chi comincia e chi
   finisce la prima partita, chi rigioca, chi invita, dove lascia (l'ultimo evento di chi non torna da 3 giorni),
   la durata media, le vittorie per livello, le piattaforme, errori e disconnessioni; poi le ultime 30 segnalazioni
   col nome della squadra di chi le ha mandate, che il proprietario vede già nell'app. */
create or replace function public.tretorri_misure()
returns jsonb
language sql stable security definer set search_path = public as $$
  with e as (select * from public.tretorri_eventi),
  fine as (select user_id, dati, creato_at from e where evento = 'partita_fine'),
  ultimi as (select distinct on (user_id) user_id, evento, creato_at from e order by user_id, creato_at desc)
  select case when not public.is_owner() then null else jsonb_build_object(
    'tester', (select count(*) from public.tretorri_beta),
    'aperta', (select aperta from public.tretorri_interruttore where id),
    'attivi', (select count(distinct user_id) from e),
    'attivi7', (select count(distinct user_id) from e where creato_at > now() - interval '7 days'),
    'iniziano', (select count(distinct user_id) from e where evento = 'partita_inizio'),
    'finiscono', (select count(distinct user_id) from fine),
    'rigiocano', (select count(*) from (select user_id from fine group by user_id having count(*) >= 2) x),
    'tornano', (select count(*) from (select user_id from e group by user_id having count(distinct creato_at::date) >= 2) x),
    'invitano', (select count(distinct user_id) from e where evento = 'sfida_mandata'),
    'partite', (select count(*) from fine),
    'durata_media', (select round(avg((dati->>'durata')::numeric)) from fine where dati->>'durata' ~ '^[0-9]{1,6}$'),
    'per_livello', (select coalesce(jsonb_object_agg(l, jsonb_build_object('partite', n, 'vinte', v)), '{}'::jsonb) from (
        select coalesce(dati->>'livello', '?') l, count(*) n, count(*) filter (where dati->>'esito' = 'vinta') v from fine group by 1) x),
    'per_tipo', (select coalesce(jsonb_object_agg(t, n), '{}'::jsonb) from (select coalesce(dati->>'tipo', '?') t, count(*) n from fine group by 1) x),
    'piattaforme', (select coalesce(jsonb_object_agg(piattaforma, n), '{}'::jsonb) from (select piattaforma, count(distinct user_id) n from e group by 1) x),
    'errori', (select coalesce(jsonb_object_agg(piattaforma, n), '{}'::jsonb) from (select piattaforma, count(*) n from e where evento = 'errore' group by 1) x),
    'disconnessioni', (select coalesce(jsonb_object_agg(piattaforma, n), '{}'::jsonb) from (select piattaforma, count(*) n from e where evento = 'disconnesso' group by 1) x),
    'lasciano', (select coalesce(jsonb_object_agg(evento, n), '{}'::jsonb) from (select evento, count(*) n from ultimi where creato_at < now() - interval '3 days' group by 1) x),
    'segnalazioni', (select coalesce(jsonb_agg(jsonb_build_object('quando', s.creato_at, 'testo', s.testo, 'tecnici', s.tecnici,
        'squadra', (select m.team_name from public.league_members m where m.user_id = s.user_id order by m.created_at limit 1)) order by s.creato_at desc), '[]'::jsonb)
        from (select * from public.tretorri_segnalazioni order by creato_at desc limit 30) s)
  ) end;
$$;

revoke all on function public.tretorri_tester() from public, anon;
revoke all on function public.tretorri_ammesso() from public, anon;
revoke all on function public.tretorri_segna(text, jsonb, text) from public, anon;
revoke all on function public.tretorri_segnala(text, jsonb) from public, anon;
revoke all on function public.tretorri_misure() from public, anon;
grant execute on function public.tretorri_tester() to authenticated;
grant execute on function public.tretorri_ammesso() to authenticated;
grant execute on function public.tretorri_segna(text, jsonb, text) to authenticated;
grant execute on function public.tretorri_segnala(text, jsonb) to authenticated;
grant execute on function public.tretorri_misure() to authenticated;

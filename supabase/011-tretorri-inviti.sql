-- =====================================================================
-- Tre Torri (Titan Deck) — gli inviti alla beta con un link (Alex, 17/12)
--
-- Si può rieseguire. Va sul progetto Supabase dell'app (nskgzpbcssnpfuxmbepa), dopo la 006 (beta).
--
-- PERCHÉ: Alex vuole invitare i suoi amici alla beta con un link, senza mandare le loro email. Il proprietario crea
-- un invito (un codice di 12 cifre esadecimali, casuale, valido una volta sola e per 30 giorni); l'amico apre il link
-- fantatitano.site/gioco/?invito=<codice> col suo account di Fantatitano e il database lo mette in tretorri_beta.
--  - tretorri_inviti: i codici, con una nota del proprietario (il nome dell'amico) e chi l'ha usato. Nessun accesso
--    diretto. Quando un profilo si cancella, l'invito che aveva usato resta senza nome.
--  - tretorri_crea_invito(nota): solo il proprietario; torna il codice.
--  - tretorri_usa_invito(codice): chi ha fatto l'accesso entra nella beta. Torna 'ok', 'gia' (era già dentro: il
--    codice resta libero), 'usato', 'scaduto', 'no' (non esiste), 'accesso' (senza accesso).
--  - tretorri_inviti(): solo il proprietario; gli ultimi 50 inviti con nota, scadenza e se sono stati usati.
-- =====================================================================

create table if not exists public.tretorri_inviti (
  codice text primary key check (codice ~ '^[0-9a-f]{12}$'),
  nota text check (nota is null or length(nota) <= 60),
  creato_at timestamptz not null default now(),
  scade_at timestamptz not null default now() + interval '30 days',
  usato_da text,
  usato_at timestamptz
);
alter table public.tretorri_inviti enable row level security;
revoke all on public.tretorri_inviti from public, anon, authenticated;

create or replace function public.tretorri_crea_invito(p_nota text)
returns text
language plpgsql security definer set search_path = public as $$
declare
  c text;
begin
  if not public.is_owner() then raise exception 'solo il proprietario crea gli inviti'; end if;
  -- 48 bit casuali dal generatore sicuro (gen_random_uuid): un codice non si indovina
  c := substr(replace(gen_random_uuid()::text, '-', ''), 1, 12);
  insert into public.tretorri_inviti (codice, nota) values (c, nullif(left(trim(coalesce(p_nota, '')), 60), ''));
  return c;
end $$;

create or replace function public.tretorri_usa_invito(p_codice text)
returns text
language plpgsql security definer set search_path = public as $$
declare
  io text := public.current_user_id();
  i public.tretorri_inviti;
begin
  if io is null then return 'accesso'; end if;
  if exists (select 1 from public.tretorri_beta where user_id = io) then return 'gia'; end if;
  if p_codice is null or p_codice !~ '^[0-9a-f]{12}$' then return 'no'; end if;
  select * into i from public.tretorri_inviti where codice = p_codice for update;
  if not found then return 'no'; end if;
  -- usato si guarda dalla data: chi l'ha usato può non esserci più (profilo cancellato), il codice resta usato
  if i.usato_at is not null then return 'usato'; end if;
  if i.scade_at < now() then return 'scaduto'; end if;
  insert into public.tretorri_beta (user_id, nota) values (io, left('invito ' || coalesce(i.nota, i.codice), 80)) on conflict (user_id) do nothing;
  update public.tretorri_inviti set usato_da = io, usato_at = now() where codice = p_codice;
  return 'ok';
end $$;

create or replace function public.tretorri_inviti()
returns jsonb
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.is_owner() then return null; end if;
  return coalesce((select jsonb_agg(jsonb_build_object('codice', x.codice, 'nota', x.nota, 'creato', x.creato_at, 'scade', x.scade_at,
      'usato', x.usato_at is not null, 'usatoAt', x.usato_at) order by x.creato_at desc)
    from (select * from public.tretorri_inviti order by creato_at desc limit 50) x), '[]'::jsonb);
end $$;

-- un profilo cancellato: l'invito che aveva usato resta, senza nome
create or replace function public.tretorri_inviti_anonimi()
returns trigger
language plpgsql security definer set search_path = public as $$
begin
  update public.tretorri_inviti set usato_da = null where usato_da = old.id::text;
  return old;
end $$;
drop trigger if exists tretorri_inviti_anonimi on public.profiles;
create trigger tretorri_inviti_anonimi after delete on public.profiles for each row execute function public.tretorri_inviti_anonimi();

revoke all on function public.tretorri_crea_invito(text) from public, anon;
revoke all on function public.tretorri_usa_invito(text) from public, anon;
revoke all on function public.tretorri_inviti() from public, anon;
revoke all on function public.tretorri_inviti_anonimi() from public, anon, authenticated;
grant execute on function public.tretorri_crea_invito(text) to authenticated;
grant execute on function public.tretorri_usa_invito(text) to authenticated;
grant execute on function public.tretorri_inviti() to authenticated;

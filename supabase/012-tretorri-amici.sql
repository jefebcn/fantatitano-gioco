-- =====================================================================
-- Tre Torri (Titan Deck) — gli amici e le sfide dal gioco (Alex, 17/12)
--
-- Si può rieseguire. Va sul progetto Supabase dell'app (nskgzpbcssnpfuxmbepa), dopo la 006 (beta).
--
-- PERCHÉ: Alex vuole sfidare un amico direttamente dal gioco, senza mandare il link su WhatsApp. Gli amici si
-- aggiungono per nome, come nel genere: si cerca un giocatore della beta, gli si manda la richiesta e quando l'accetta
-- si è amici. Poi dall'elenco «Sfida»: la home crea la stanza (il codice, come per il link) e la scrive qui; l'amico
-- la vede nel gioco (la home chiede ogni pochi secondi) e gli arriva anche la notifica dell'app (funzione
-- tretorri-avvisa), che apre lo stesso link della sfida.
--  - tretorri_amici: una riga per coppia, da chi ha chiesto a chi riceve; stato 'chiesta' o 'amici'.
--  - tretorri_sfide: le sfide mandate, valide 5 minuti (quanto la stanza aspetta l'amico, DIRETTA.attesa).
--  Nessun accesso diretto alle tabelle; solo funzioni, solo per chi è ammesso al gioco (proprietario o tester), e
--  solo verso altri ammessi. I nomi sono quelli del profilo di Fantatitano (display_name), come nella classifica.
--  - tretorri_cerca_amici(testo): fino a 8 giocatori della beta col nome che contiene il testo (almeno 2 lettere),
--    con com'è il rapporto ('amici', 'mandata', 'ricevuta' o null).
--  - tretorri_chiedi_amico(id): manda la richiesta; se l'altro l'aveva già mandata, si diventa amici. Torna 'chiesta',
--    'amici', 'gia', 'troppi' (al massimo 50 amici e 20 richieste in sospeso), 'no' o 'accesso'.
--  - tretorri_rispondi_amico(id, si): accetta o rifiuta una richiesta ricevuta. tretorri_togli_amico(id): toglie un
--    amico o annulla una richiesta.
--  - tretorri_amici(): l'elenco (id, nome, stato) e le richieste, ricevute prima.
--  - tretorri_sfida_amico(id, codice): sfida un amico nella stanza «codice». Torna l'id della sfida, o null (non è un
--    amico, codice sbagliato, troppe sfide: al massimo 20 l'ora). Una sfida nuova chiude quelle aperte verso lo stesso.
--  - tretorri_sfide_per_me(): le sfide aperte e non scadute arrivate a me, con chi sfida e il codice.
--  - tretorri_rispondi_sfida(id, si): accetta (torna il codice della stanza) o rifiuta.
--  - tretorri_srv_avvisa_sfida(id, da): solo per la funzione tretorri-avvisa (service_role): una volta sola per
--    sfida, i telefoni iscritti alle notifiche di chi è sfidato, col nome di chi sfida e il codice.
--  Un profilo cancellato: spariscono le sue amicizie e le sue sfide.
-- =====================================================================

create table if not exists public.tretorri_amici (
  da text not null,
  a text not null,
  stato text not null default 'chiesta' check (stato in ('chiesta', 'amici')),
  creato_at timestamptz not null default now(),
  primary key (da, a),
  check (da <> a)
);
create index if not exists tretorri_amici_a on public.tretorri_amici (a);
alter table public.tretorri_amici enable row level security;
revoke all on public.tretorri_amici from public, anon, authenticated;

create table if not exists public.tretorri_sfide (
  id bigint generated always as identity primary key,
  da text not null,
  a text not null,
  codice text not null check (codice ~ '^[a-z0-9-]{1,40}$'),
  stato text not null default 'aperta' check (stato in ('aperta', 'accettata', 'rifiutata', 'chiusa')),
  creata_at timestamptz not null default now(),
  scade_at timestamptz not null default now() + interval '5 minutes',
  avvisata_at timestamptz
);
create index if not exists tretorri_sfide_a on public.tretorri_sfide (a, stato, scade_at);
create index if not exists tretorri_sfide_da on public.tretorri_sfide (da, creata_at);
alter table public.tretorri_sfide enable row level security;
revoke all on public.tretorri_sfide from public, anon, authenticated;

-- è un giocatore del gioco (proprietario o nella beta) e non sospeso? Per chi si cerca e chi si sfida
create or replace function public.tretorri_giocatore(p_id text)
returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles f where f.id = p_id and not coalesce(f.sospeso, false)
     and (coalesce(f.is_owner, false) or exists (select 1 from public.tretorri_beta b where b.user_id = p_id)));
$$;

-- com'è il rapporto tra me e l'altro: 'amici', 'mandata' (ho chiesto io), 'ricevuta' (ha chiesto lui) o null
create or replace function public.tretorri_rapporto(p_io text, p_altro text)
returns text
language sql stable security definer set search_path = public as $$
  select case when x.stato = 'amici' then 'amici' when x.da = p_io then 'mandata' else 'ricevuta' end
    from public.tretorri_amici x
   where (x.da = p_io and x.a = p_altro) or (x.da = p_altro and x.a = p_io)
   limit 1;
$$;

create or replace function public.tretorri_cerca_amici(p_testo text)
returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare
  io text := public.current_user_id();
  t text := trim(coalesce(p_testo, ''));
begin
  if io is null or not public.tretorri_ammesso() or length(t) < 2 or length(t) > 40 then return '[]'::jsonb; end if;
  -- i segni speciali della ricerca (% e _) valgono come lettere
  t := replace(replace(replace(t, '\', '\\'), '%', '\%'), '_', '\_');
  return coalesce((select jsonb_agg(jsonb_build_object('id', g.id, 'nome', g.display_name, 'stato', public.tretorri_rapporto(io, g.id)) order by g.display_name)
    from (select f.id, f.display_name from public.profiles f
           where f.id <> io and f.display_name ilike '%' || t || '%' and public.tretorri_giocatore(f.id)
           order by f.display_name limit 8) g), '[]'::jsonb);
end $$;

create or replace function public.tretorri_chiedi_amico(p_id text)
returns text
language plpgsql security definer set search_path = public as $$
declare
  io text := public.current_user_id();
  r text;
begin
  if io is null or not public.tretorri_ammesso() then return 'accesso'; end if;
  if p_id is null or p_id = io or not public.tretorri_giocatore(p_id) then return 'no'; end if;
  r := public.tretorri_rapporto(io, p_id);
  if r in ('amici', 'mandata') then return 'gia'; end if;
  if (select count(*) from public.tretorri_amici x where (x.da = io or x.a = io) and x.stato = 'amici') >= 50 then return 'troppi'; end if;
  -- l'altro aveva già chiesto: si diventa amici
  if r = 'ricevuta' then
    update public.tretorri_amici set stato = 'amici' where da = p_id and a = io;
    return 'amici';
  end if;
  if (select count(*) from public.tretorri_amici x where x.da = io and x.stato = 'chiesta') >= 20 then return 'troppi'; end if;
  insert into public.tretorri_amici (da, a) values (io, p_id) on conflict do nothing;
  return 'chiesta';
end $$;

create or replace function public.tretorri_rispondi_amico(p_id text, p_si boolean)
returns boolean
language plpgsql security definer set search_path = public as $$
declare
  io text := public.current_user_id();
begin
  if io is null or not public.tretorri_ammesso() then return false; end if;
  if coalesce(p_si, false) then
    if (select count(*) from public.tretorri_amici x where (x.da = io or x.a = io) and x.stato = 'amici') >= 50 then return false; end if;
    update public.tretorri_amici set stato = 'amici' where da = p_id and a = io and stato = 'chiesta';
  else
    delete from public.tretorri_amici where da = p_id and a = io and stato = 'chiesta';
  end if;
  return found;
end $$;

create or replace function public.tretorri_togli_amico(p_id text)
returns boolean
language plpgsql security definer set search_path = public as $$
declare
  io text := public.current_user_id();
begin
  if io is null or not public.tretorri_ammesso() then return false; end if;
  delete from public.tretorri_amici where (da = io and a = p_id) or (da = p_id and a = io);
  return found;
end $$;

create or replace function public.tretorri_amici()
returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare
  io text := public.current_user_id();
begin
  if io is null or not public.tretorri_ammesso() then return null; end if;
  return coalesce((select jsonb_agg(jsonb_build_object('id', y.altro, 'nome', y.nome, 'stato', y.stato)
      order by case y.stato when 'ricevuta' then 0 when 'amici' then 1 else 2 end, y.nome)
    from (select case when x.da = io then x.a else x.da end as altro, f.display_name as nome,
                 case when x.stato = 'amici' then 'amici' when x.da = io then 'mandata' else 'ricevuta' end as stato
            from public.tretorri_amici x
            join public.profiles f on f.id = case when x.da = io then x.a else x.da end
           where (x.da = io or x.a = io) and not coalesce(f.sospeso, false)) y), '[]'::jsonb);
end $$;

create or replace function public.tretorri_sfida_amico(p_id text, p_codice text)
returns bigint
language plpgsql security definer set search_path = public as $$
declare
  io text := public.current_user_id();
  n bigint;
begin
  if io is null or not public.tretorri_ammesso() then return null; end if;
  if p_codice is null or p_codice !~ '^[a-z0-9-]{1,40}$' then return null; end if;
  if public.tretorri_rapporto(io, p_id) is distinct from 'amici' or not public.tretorri_giocatore(p_id) then return null; end if;
  if (select count(*) from public.tretorri_sfide s where s.da = io and s.creata_at > now() - interval '1 hour') >= 20 then return null; end if;
  -- una sfida nuova prende il posto di quelle ancora aperte verso lo stesso amico
  update public.tretorri_sfide set stato = 'chiusa' where da = io and a = p_id and stato = 'aperta';
  insert into public.tretorri_sfide (da, a, codice) values (io, p_id, p_codice) returning id into n;
  return n;
end $$;

create or replace function public.tretorri_sfide_per_me()
returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare
  io text := public.current_user_id();
begin
  if io is null or not public.tretorri_ammesso() then return '[]'::jsonb; end if;
  return coalesce((select jsonb_agg(jsonb_build_object('id', s.id, 'da', s.da, 'nome', f.display_name, 'codice', s.codice) order by s.creata_at desc)
    from public.tretorri_sfide s join public.profiles f on f.id = s.da
   where s.a = io and s.stato = 'aperta' and s.scade_at > now() and not coalesce(f.sospeso, false)), '[]'::jsonb);
end $$;

create or replace function public.tretorri_rispondi_sfida(p_id bigint, p_si boolean)
returns text
language plpgsql security definer set search_path = public as $$
declare
  io text := public.current_user_id();
  c text;
begin
  if io is null or not public.tretorri_ammesso() then return null; end if;
  update public.tretorri_sfide set stato = case when coalesce(p_si, false) then 'accettata' else 'rifiutata' end
   where id = p_id and a = io and stato = 'aperta' and scade_at > now()
  returning codice into c;
  return case when coalesce(p_si, false) then c end;
end $$;

-- solo per la funzione tretorri-avvisa: i telefoni di chi è sfidato, una volta sola per sfida
create or replace function public.tretorri_srv_avvisa_sfida(p_id bigint, p_da text)
returns table (endpoint text, p256dh text, auth text, nome text, codice text)
language plpgsql security definer set search_path = public as $$
declare
  s public.tretorri_sfide;
begin
  update public.tretorri_sfide x set avvisata_at = now()
   where x.id = p_id and x.da = p_da and x.stato = 'aperta' and x.scade_at > now() and x.avvisata_at is null
  returning * into s;
  if not found then return; end if;
  return query
    select p.endpoint, p.p256dh, p.auth, coalesce(f.display_name, ''), s.codice
      from public.push_subscriptions p
      left join public.profiles f on f.id = s.da
     where p.user_id = s.a and p.failed_at is null;
end $$;

-- un profilo cancellato: via le sue amicizie e le sue sfide
create or replace function public.tretorri_amici_via()
returns trigger
language plpgsql security definer set search_path = public as $$
begin
  delete from public.tretorri_amici where da = old.id::text or a = old.id::text;
  delete from public.tretorri_sfide where da = old.id::text or a = old.id::text;
  return old;
end $$;
drop trigger if exists tretorri_amici_via on public.profiles;
create trigger tretorri_amici_via after delete on public.profiles for each row execute function public.tretorri_amici_via();

revoke all on function public.tretorri_giocatore(text) from public, anon, authenticated;
revoke all on function public.tretorri_rapporto(text, text) from public, anon, authenticated;
revoke all on function public.tretorri_cerca_amici(text) from public, anon;
revoke all on function public.tretorri_chiedi_amico(text) from public, anon;
revoke all on function public.tretorri_rispondi_amico(text, boolean) from public, anon;
revoke all on function public.tretorri_togli_amico(text) from public, anon;
revoke all on function public.tretorri_amici() from public, anon;
revoke all on function public.tretorri_sfida_amico(text, text) from public, anon;
revoke all on function public.tretorri_sfide_per_me() from public, anon;
revoke all on function public.tretorri_rispondi_sfida(bigint, boolean) from public, anon;
revoke all on function public.tretorri_srv_avvisa_sfida(bigint, text) from public, anon, authenticated;
revoke all on function public.tretorri_amici_via() from public, anon, authenticated;
grant execute on function public.tretorri_cerca_amici(text) to authenticated;
grant execute on function public.tretorri_chiedi_amico(text) to authenticated;
grant execute on function public.tretorri_rispondi_amico(text, boolean) to authenticated;
grant execute on function public.tretorri_togli_amico(text) to authenticated;
grant execute on function public.tretorri_amici() to authenticated;
grant execute on function public.tretorri_sfida_amico(text, text) to authenticated;
grant execute on function public.tretorri_sfide_per_me() to authenticated;
grant execute on function public.tretorri_rispondi_sfida(bigint, boolean) to authenticated;

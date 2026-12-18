-- =====================================================================
-- Tre Torri (Titan Deck) — le squadre: i gruppi di giocatori del genere, col nome «Squadra» (Alex, 18/12)
--
-- Si può rieseguire. Va sul progetto Supabase dell'app (nskgzpbcssnpfuxmbepa), dopo la 006 (beta), la 007 (coppe)
-- e la 012 (amici: qui si cambia tretorri_sfida_amico perché si possano sfidare anche i compagni di squadra).
--
-- PERCHÉ: Alex vuole la scheda Squadra come i gruppi del genere. Passo 1: si crea una squadra (nome, frase, stemma
-- fatto di forma e colore, aperta / su richiesta / chiusa, coppe per entrare), la si cerca per nome, si entra o si
-- chiede di entrare, si vedono i compagni con le coppe e quando sono passati, ci si sfida. Ruoli: capitano (uno),
-- vice e giocatori. Il capitano nomina e toglie i vice, passa la fascia, allontana; il vice accetta le richieste e
-- allontana i giocatori; capitano e vice cambiano frase, stemma e regole. Chat e carte regalate arrivano coi passi 2 e 3.
--  - tretorri_squadre: la squadra. Il nome è unico senza guardare maiuscole e spazi doppi.
--  - tretorri_squadra_membri: una riga per giocatore (si sta in una squadra sola), col ruolo e l'ultima volta che
--    ha guardato la squadra.
--  - tretorri_squadra_richieste: chi ha chiesto di entrare in una squadra «su richiesta».
-- I numeri qui sotto valgono anche in HOME_NUOVA.squadra (src/config.js): al massimo 30 giocatori per squadra,
-- 5 richieste in sospeso per giocatore, nome da 3 a 20 lettere, frase fino a 80, 6 forme e 8 colori dello stemma,
-- coppe per entrare da 0 a 10000. La prova scripts/prove/squadra-numeri.mjs controlla che siano gli stessi.
-- Nessun accesso diretto alle tabelle; solo funzioni, solo per chi è ammesso al gioco. Nomi e frasi arrivano dai
-- giocatori: qui si tolgono i segni che servono a scrivere codice, la home li mostra comunque solo come testo.
--  - tretorri_mia_squadra(): la mia squadra coi compagni (e, per capitano e vice, le richieste), o le mie richieste
--    se non sono in una squadra. Segna anche che sono passato.
--  - tretorri_cerca_squadre(testo): fino a 20 squadre col nome che contiene il testo; senza testo quelle consigliate
--    (non chiuse, con posto, prima le più forti).
--  - tretorri_vedi_squadra(id): una squadra da fuori: frase, regole e giocatori con ruolo e coppe.
--  - tretorri_crea_squadra(...), tretorri_entra_squadra(id), tretorri_annulla_richiesta(id),
--    tretorri_rispondi_richiesta(chi, si), tretorri_ruolo_squadra(chi, azione), tretorri_modifica_squadra(...),
--    tretorri_esci_squadra(): tornano un esito breve che la home traduce.
-- Il capitano che esce lascia la fascia al vice entrato prima (o al giocatore entrato prima); l'ultimo che esce
-- chiude la squadra. Un profilo cancellato esce dalla sua squadra.
-- =====================================================================

create table if not exists public.tretorri_squadre (
  id        bigint generated always as identity primary key,
  nome      text not null check (char_length(nome) between 3 and 20),
  frase     text not null default '' check (char_length(frase) <= 80),
  forma     smallint not null default 0 check (forma between 0 and 5),
  colore    smallint not null default 0 check (colore between 0 and 7),
  tipo      text not null default 'aperta' check (tipo in ('aperta', 'richiesta', 'chiusa')),
  coppe_min integer not null default 0 check (coppe_min between 0 and 10000),
  creata_da text not null,
  creata_at timestamptz not null default now()
);
create unique index if not exists tretorri_squadre_nome on public.tretorri_squadre (lower(nome));
alter table public.tretorri_squadre enable row level security;
revoke all on public.tretorri_squadre from public, anon, authenticated;

create table if not exists public.tretorri_squadra_membri (
  user_id    text primary key,
  squadra    bigint not null references public.tretorri_squadre (id) on delete cascade,
  ruolo      text not null default 'giocatore' check (ruolo in ('capitano', 'vice', 'giocatore')),
  entrato_at timestamptz not null default now(),
  visto_at   timestamptz not null default now()
);
create index if not exists tretorri_squadra_membri_squadra on public.tretorri_squadra_membri (squadra);
-- un capitano solo per squadra
create unique index if not exists tretorri_squadra_capitano on public.tretorri_squadra_membri (squadra) where ruolo = 'capitano';
alter table public.tretorri_squadra_membri enable row level security;
revoke all on public.tretorri_squadra_membri from public, anon, authenticated;

create table if not exists public.tretorri_squadra_richieste (
  user_id   text not null,
  squadra   bigint not null references public.tretorri_squadre (id) on delete cascade,
  creata_at timestamptz not null default now(),
  primary key (user_id, squadra)
);
create index if not exists tretorri_squadra_richieste_squadra on public.tretorri_squadra_richieste (squadra, creata_at);
alter table public.tretorri_squadra_richieste enable row level security;
revoke all on public.tretorri_squadra_richieste from public, anon, authenticated;

-- un testo scritto da un giocatore: senza segni di controllo né quelli del codice, spazi doppi tolti, tagliato
create or replace function public.tretorri_testo_squadra(p_testo text, p_massimo integer)
returns text
language sql immutable set search_path = public as $$
  select left(btrim(regexp_replace(regexp_replace(coalesce(p_testo, ''), '[[:cntrl:]<>&"`\\]', '', 'g'), '\s+', ' ', 'g')), p_massimo);
$$;

-- le coppe ufficiali di un giocatore (0 se non ha ancora giocato una partita ufficiale)
create or replace function public.tretorri_coppe_di(p_id text)
returns integer
language sql stable security definer set search_path = public as $$
  select coalesce((select c.coppe from public.tretorri_coppe c where c.user_id = p_id), 0);
$$;

-- due giocatori nella stessa squadra?
create or replace function public.tretorri_compagni(p_a text, p_b text)
returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.tretorri_squadra_membri x join public.tretorri_squadra_membri y on y.squadra = x.squadra
                  where x.user_id = p_a and y.user_id = p_b);
$$;

-- una squadra vista da fuori: dati, quanti sono e le coppe di tutti insieme
create or replace function public.tretorri_squadra_json(p_id bigint, p_io text)
returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object('id', q.id, 'nome', q.nome, 'frase', q.frase, 'forma', q.forma, 'colore', q.colore, 'tipo', q.tipo,
           'coppe_min', q.coppe_min, 'membri', (select count(*) from public.tretorri_squadra_membri m where m.squadra = q.id),
           'coppe', (select coalesce(sum(public.tretorri_coppe_di(m.user_id)), 0) from public.tretorri_squadra_membri m where m.squadra = q.id),
           'chiesta', exists (select 1 from public.tretorri_squadra_richieste r where r.squadra = q.id and r.user_id = p_io))
    from public.tretorri_squadre q where q.id = p_id;
$$;

-- esce dalla squadra: il capitano lascia la fascia (al vice entrato prima, se no al giocatore entrato prima),
-- l'ultimo chiude la squadra
create or replace function public.tretorri_squadra_lascia(p_id text)
returns boolean
language plpgsql security definer set search_path = public as $$
declare
  m public.tretorri_squadra_membri;
  erede text;
begin
  delete from public.tretorri_squadra_membri where user_id = p_id returning * into m;
  if not found then return false; end if;
  if not exists (select 1 from public.tretorri_squadra_membri x where x.squadra = m.squadra) then
    delete from public.tretorri_squadre where id = m.squadra;
  elsif m.ruolo = 'capitano' then
    select x.user_id into erede from public.tretorri_squadra_membri x where x.squadra = m.squadra
     order by (x.ruolo = 'vice') desc, x.entrato_at, x.user_id limit 1;
    update public.tretorri_squadra_membri set ruolo = 'capitano' where user_id = erede;
  end if;
  return true;
end $$;

create or replace function public.tretorri_mia_squadra()
returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  io text := public.current_user_id();
  m public.tretorri_squadra_membri;
begin
  if io is null or not public.tretorri_ammesso() then return null; end if;
  update public.tretorri_squadra_membri set visto_at = now() where user_id = io returning * into m;
  if not found then
    return jsonb_build_object('squadra', null, 'chieste', coalesce((select jsonb_agg(jsonb_build_object('id', q.id, 'nome', q.nome) order by r.creata_at)
      from public.tretorri_squadra_richieste r join public.tretorri_squadre q on q.id = r.squadra where r.user_id = io), '[]'::jsonb));
  end if;
  return jsonb_build_object('squadra', public.tretorri_squadra_json(m.squadra, io), 'ruolo', m.ruolo,
    -- i compagni: quando sono passati è il più recente tra la squadra guardata e l'ultimo evento del gioco
    'compagni', coalesce((select jsonb_agg(jsonb_build_object('id', x.user_id, 'nome', coalesce(f.display_name, ''), 'ruolo', x.ruolo,
        'coppe', public.tretorri_coppe_di(x.user_id), 'io', x.user_id = io,
        'visto', greatest(x.visto_at, (select max(e.creato_at) from public.tretorri_eventi e where e.user_id = x.user_id))))
      from public.tretorri_squadra_membri x join public.profiles f on f.id = x.user_id
     where x.squadra = m.squadra and not coalesce(f.sospeso, false)), '[]'::jsonb),
    'richieste', case when m.ruolo in ('capitano', 'vice') then coalesce((select jsonb_agg(jsonb_build_object('id', r.user_id, 'nome', coalesce(f.display_name, ''),
        'coppe', public.tretorri_coppe_di(r.user_id)) order by r.creata_at)
      from public.tretorri_squadra_richieste r join public.profiles f on f.id = r.user_id
     where r.squadra = m.squadra and not coalesce(f.sospeso, false)), '[]'::jsonb) else '[]'::jsonb end);
end $$;

create or replace function public.tretorri_cerca_squadre(p_testo text)
returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare
  io text := public.current_user_id();
  t text := btrim(coalesce(p_testo, ''));
begin
  if io is null or not public.tretorri_ammesso() or length(t) > 20 or length(t) = 1 then return '[]'::jsonb; end if;
  if t = '' then
    -- le consigliate: non chiuse, con posto, prima quelle con più coppe
    return coalesce((select jsonb_agg(s.j order by (s.j->>'coppe')::int desc, s.j->>'nome') from (
      select t.j from (select public.tretorri_squadra_json(q.id, io) j from public.tretorri_squadre q where q.tipo <> 'chiusa') t
       where (t.j->>'membri')::int < 30 order by (t.j->>'coppe')::int desc, t.j->>'nome' limit 20) s), '[]'::jsonb);
  end if;
  -- i segni speciali della ricerca (% e _) valgono come lettere
  t := replace(replace(replace(t, '\', '\\'), '%', '\%'), '_', '\_');
  return coalesce((select jsonb_agg(public.tretorri_squadra_json(q.id, io) order by q.nome)
    from (select id, nome from public.tretorri_squadre where nome ilike '%' || t || '%' order by nome limit 20) q), '[]'::jsonb);
end $$;

create or replace function public.tretorri_vedi_squadra(p_id bigint)
returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare
  io text := public.current_user_id();
  j jsonb;
begin
  if io is null or not public.tretorri_ammesso() then return null; end if;
  j := public.tretorri_squadra_json(p_id, io);
  if j is null then return null; end if;
  return j || jsonb_build_object('compagni', coalesce((select jsonb_agg(jsonb_build_object('nome', coalesce(f.display_name, ''), 'ruolo', x.ruolo,
      'coppe', public.tretorri_coppe_di(x.user_id)))
    from public.tretorri_squadra_membri x join public.profiles f on f.id = x.user_id
   where x.squadra = p_id and not coalesce(f.sospeso, false)), '[]'::jsonb));
end $$;

create or replace function public.tretorri_crea_squadra(p_nome text, p_frase text, p_forma integer, p_colore integer, p_tipo text, p_coppe_min integer)
returns text
language plpgsql security definer set search_path = public as $$
declare
  io text := public.current_user_id();
  n text := public.tretorri_testo_squadra(p_nome, 20);
  q bigint;
begin
  if io is null or not public.tretorri_ammesso() then return 'accesso'; end if;
  if exists (select 1 from public.tretorri_squadra_membri where user_id = io) then return 'gia'; end if;
  if char_length(n) < 3 then return 'nome'; end if;
  if p_forma is null or p_forma not between 0 and 5 or p_colore is null or p_colore not between 0 and 7
     or p_tipo is null or p_tipo not in ('aperta', 'richiesta', 'chiusa') or p_coppe_min is null or p_coppe_min not between 0 and 10000 then return 'no'; end if;
  if exists (select 1 from public.tretorri_squadre where lower(nome) = lower(n)) then return 'usato'; end if;
  begin
    insert into public.tretorri_squadre (nome, frase, forma, colore, tipo, coppe_min, creata_da)
      values (n, public.tretorri_testo_squadra(p_frase, 80), p_forma, p_colore, p_tipo, p_coppe_min, io) returning id into q;
  exception when unique_violation then return 'usato';
  end;
  insert into public.tretorri_squadra_membri (user_id, squadra, ruolo) values (io, q, 'capitano');
  delete from public.tretorri_squadra_richieste where user_id = io;
  return 'fatta';
end $$;

create or replace function public.tretorri_entra_squadra(p_id bigint)
returns text
language plpgsql security definer set search_path = public as $$
declare
  io text := public.current_user_id();
  q public.tretorri_squadre;
begin
  if io is null or not public.tretorri_ammesso() then return 'accesso'; end if;
  if exists (select 1 from public.tretorri_squadra_membri where user_id = io) then return 'gia'; end if;
  -- la riga della squadra resta ferma finché non si è finito: due che entrano insieme non superano il massimo
  select * into q from public.tretorri_squadre where id = p_id for update;
  if not found then return 'no'; end if;
  if q.tipo = 'chiusa' then return 'chiusa'; end if;
  if public.tretorri_coppe_di(io) < q.coppe_min then return 'coppe'; end if;
  if (select count(*) from public.tretorri_squadra_membri where squadra = q.id) >= 30 then return 'piena'; end if;
  if q.tipo = 'richiesta' then
    if exists (select 1 from public.tretorri_squadra_richieste where user_id = io and squadra = q.id) then return 'gia'; end if;
    if (select count(*) from public.tretorri_squadra_richieste where user_id = io) >= 5 then return 'troppe'; end if;
    insert into public.tretorri_squadra_richieste (user_id, squadra) values (io, q.id);
    return 'chiesta';
  end if;
  insert into public.tretorri_squadra_membri (user_id, squadra) values (io, q.id);
  delete from public.tretorri_squadra_richieste where user_id = io;
  return 'entrato';
end $$;

create or replace function public.tretorri_annulla_richiesta(p_id bigint)
returns boolean
language plpgsql security definer set search_path = public as $$
declare
  io text := public.current_user_id();
begin
  if io is null or not public.tretorri_ammesso() then return false; end if;
  delete from public.tretorri_squadra_richieste where user_id = io and squadra = p_id;
  return found;
end $$;

create or replace function public.tretorri_rispondi_richiesta(p_chi text, p_si boolean)
returns text
language plpgsql security definer set search_path = public as $$
declare
  io text := public.current_user_id();
  m public.tretorri_squadra_membri;
begin
  if io is null or not public.tretorri_ammesso() then return 'accesso'; end if;
  select * into m from public.tretorri_squadra_membri where user_id = io and ruolo in ('capitano', 'vice');
  if not found then return 'no'; end if;
  perform 1 from public.tretorri_squadre where id = m.squadra for update;
  if not exists (select 1 from public.tretorri_squadra_richieste where user_id = p_chi and squadra = m.squadra) then return 'no'; end if;
  if not coalesce(p_si, false) then
    delete from public.tretorri_squadra_richieste where user_id = p_chi and squadra = m.squadra;
    return 'rifiutata';
  end if;
  -- nel frattempo è entrato in un'altra squadra o non gioca più: la richiesta non vale più
  if exists (select 1 from public.tretorri_squadra_membri where user_id = p_chi) or not public.tretorri_giocatore(p_chi) then
    delete from public.tretorri_squadra_richieste where user_id = p_chi and squadra = m.squadra;
    return 'gia';
  end if;
  if (select count(*) from public.tretorri_squadra_membri where squadra = m.squadra) >= 30 then return 'piena'; end if;
  insert into public.tretorri_squadra_membri (user_id, squadra) values (p_chi, m.squadra);
  delete from public.tretorri_squadra_richieste where user_id = p_chi;
  return 'entrato';
end $$;

-- azione: 'vice' (nomina), 'giocatore' (toglie il vice), 'capitano' (passa la fascia), 'fuori' (allontana)
create or replace function public.tretorri_ruolo_squadra(p_chi text, p_azione text)
returns boolean
language plpgsql security definer set search_path = public as $$
declare
  io text := public.current_user_id();
  mio public.tretorri_squadra_membri;
  suo public.tretorri_squadra_membri;
begin
  if io is null or not public.tretorri_ammesso() or p_chi is null or p_chi = io then return false; end if;
  select * into mio from public.tretorri_squadra_membri where user_id = io;
  if not found then return false; end if;
  select * into suo from public.tretorri_squadra_membri where user_id = p_chi and squadra = mio.squadra;
  if not found then return false; end if;
  if p_azione = 'fuori' and (mio.ruolo = 'capitano' or (mio.ruolo = 'vice' and suo.ruolo = 'giocatore')) then
    delete from public.tretorri_squadra_membri where user_id = p_chi;
    return true;
  end if;
  if mio.ruolo <> 'capitano' then return false; end if;
  if p_azione in ('vice', 'giocatore') then
    update public.tretorri_squadra_membri set ruolo = p_azione where user_id = p_chi;
    return true;
  end if;
  if p_azione = 'capitano' then
    -- prima si toglie la fascia a me, poi la si dà all'altro: un capitano solo per squadra
    update public.tretorri_squadra_membri set ruolo = 'vice' where user_id = io;
    update public.tretorri_squadra_membri set ruolo = 'capitano' where user_id = p_chi;
    return true;
  end if;
  return false;
end $$;

create or replace function public.tretorri_modifica_squadra(p_frase text, p_forma integer, p_colore integer, p_tipo text, p_coppe_min integer)
returns boolean
language plpgsql security definer set search_path = public as $$
declare
  io text := public.current_user_id();
  m public.tretorri_squadra_membri;
begin
  if io is null or not public.tretorri_ammesso() then return false; end if;
  select * into m from public.tretorri_squadra_membri where user_id = io and ruolo in ('capitano', 'vice');
  if not found then return false; end if;
  if p_forma is null or p_forma not between 0 and 5 or p_colore is null or p_colore not between 0 and 7
     or p_tipo is null or p_tipo not in ('aperta', 'richiesta', 'chiusa') or p_coppe_min is null or p_coppe_min not between 0 and 10000 then return false; end if;
  update public.tretorri_squadre set frase = public.tretorri_testo_squadra(p_frase, 80), forma = p_forma, colore = p_colore, tipo = p_tipo, coppe_min = p_coppe_min
   where id = m.squadra;
  -- una squadra che non è più su richiesta non ha più richieste da guardare
  if p_tipo <> 'richiesta' then delete from public.tretorri_squadra_richieste where squadra = m.squadra; end if;
  return true;
end $$;

create or replace function public.tretorri_esci_squadra()
returns boolean
language plpgsql security definer set search_path = public as $$
declare
  io text := public.current_user_id();
begin
  if io is null or not public.tretorri_ammesso() then return false; end if;
  return public.tretorri_squadra_lascia(io);
end $$;

-- la sfida dal gioco (012): ora anche ai compagni di squadra, non solo agli amici
create or replace function public.tretorri_sfida_amico(p_id text, p_codice text)
returns bigint
language plpgsql security definer set search_path = public as $$
declare
  io text := public.current_user_id();
  n bigint;
begin
  if io is null or not public.tretorri_ammesso() then return null; end if;
  if p_codice is null or p_codice !~ '^[a-z0-9-]{1,40}$' then return null; end if;
  if (public.tretorri_rapporto(io, p_id) is distinct from 'amici' and not public.tretorri_compagni(io, p_id)) or not public.tretorri_giocatore(p_id) then return null; end if;
  if (select count(*) from public.tretorri_sfide s where s.da = io and s.creata_at > now() - interval '1 hour') >= 20 then return null; end if;
  -- una sfida nuova prende il posto di quelle ancora aperte verso lo stesso giocatore
  update public.tretorri_sfide set stato = 'chiusa' where da = io and a = p_id and stato = 'aperta';
  insert into public.tretorri_sfide (da, a, codice) values (io, p_id, p_codice) returning id into n;
  return n;
end $$;

-- un profilo cancellato: esce dalla sua squadra e le sue richieste spariscono
create or replace function public.tretorri_squadre_via()
returns trigger
language plpgsql security definer set search_path = public as $$
begin
  perform public.tretorri_squadra_lascia(old.id::text);
  delete from public.tretorri_squadra_richieste where user_id = old.id::text;
  return old;
end $$;
drop trigger if exists tretorri_squadre_via on public.profiles;
create trigger tretorri_squadre_via after delete on public.profiles for each row execute function public.tretorri_squadre_via();

revoke all on function public.tretorri_testo_squadra(text, integer) from public, anon, authenticated;
revoke all on function public.tretorri_coppe_di(text) from public, anon, authenticated;
revoke all on function public.tretorri_compagni(text, text) from public, anon, authenticated;
revoke all on function public.tretorri_squadra_json(bigint, text) from public, anon, authenticated;
revoke all on function public.tretorri_squadra_lascia(text) from public, anon, authenticated;
revoke all on function public.tretorri_squadre_via() from public, anon, authenticated;
revoke all on function public.tretorri_mia_squadra() from public, anon;
revoke all on function public.tretorri_cerca_squadre(text) from public, anon;
revoke all on function public.tretorri_vedi_squadra(bigint) from public, anon;
revoke all on function public.tretorri_crea_squadra(text, text, integer, integer, text, integer) from public, anon;
revoke all on function public.tretorri_entra_squadra(bigint) from public, anon;
revoke all on function public.tretorri_annulla_richiesta(bigint) from public, anon;
revoke all on function public.tretorri_rispondi_richiesta(text, boolean) from public, anon;
revoke all on function public.tretorri_ruolo_squadra(text, text) from public, anon;
revoke all on function public.tretorri_modifica_squadra(text, integer, integer, text, integer) from public, anon;
revoke all on function public.tretorri_esci_squadra() from public, anon;
revoke all on function public.tretorri_sfida_amico(text, text) from public, anon;
grant execute on function public.tretorri_mia_squadra() to authenticated;
grant execute on function public.tretorri_cerca_squadre(text) to authenticated;
grant execute on function public.tretorri_vedi_squadra(bigint) to authenticated;
grant execute on function public.tretorri_crea_squadra(text, text, integer, integer, text, integer) to authenticated;
grant execute on function public.tretorri_entra_squadra(bigint) to authenticated;
grant execute on function public.tretorri_annulla_richiesta(bigint) to authenticated;
grant execute on function public.tretorri_rispondi_richiesta(text, boolean) to authenticated;
grant execute on function public.tretorri_ruolo_squadra(text, text) to authenticated;
grant execute on function public.tretorri_modifica_squadra(text, integer, integer, text, integer) to authenticated;
grant execute on function public.tretorri_esci_squadra() to authenticated;
grant execute on function public.tretorri_sfida_amico(text, text) to authenticated;

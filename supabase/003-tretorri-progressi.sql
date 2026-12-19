-- =====================================================================
-- Tre Torri — il progresso salvato sull'account Fantatitano
--
-- Si può rieseguire. Va sul progetto Supabase dell'app (fantasyfootball,
-- nskgzpbcssnpfuxmbepa): stessi account, stessa current_user_id() (vedi
-- supabase/migrations/001-identita-esterna.sql nel repository dell'app).
--
-- PERCHÉ (Alex, 13/12, passo 1.6: «l'utente entrerà direttamente da
-- fantatitano, quindi è già dentro con quell'account e tutto sarà salvato
-- sullo stesso account»). La home tiene il progresso sul telefono; dentro
-- Fantatitano lo copia anche qui, così cambiare telefono o svuotare il
-- browser non lo perde. Stesso schema di 001-lapartita-carriere.sql.
--
--  1. tretorri_progressi: una riga per persona. Nessuno la legge o la
--     scrive direttamente: passa tutto dalle tre funzioni qui sotto.
--  2. tretorri_carica(): il proprio progresso, se c'è.
--  3. tretorri_salva(dati, base): lo scrive chi gioca, solo per sé. «base»
--     è la data dell'ultima copia che il telefono conosce: se nel frattempo
--     un altro dispositivo ne ha salvata una più nuova, non sovrascrive e
--     risponde ok = false, così la home può scegliere quale tenere.
--  4. tretorri_cancella(): cancella la propria riga.
--
-- Il contenuto è quello che la home sa già (coppe, monete, diamanti,
-- buste, mazzi, statistiche, nome mostrato): niente altri dati personali
-- oltre all'identificativo dell'account.
-- =====================================================================

create table if not exists public.tretorri_progressi (
  user_id       text primary key,
  dati          jsonb not null check (jsonb_typeof(dati) = 'object'),
  aggiornato_at timestamptz not null default now()
);
alter table public.tretorri_progressi enable row level security;
revoke all on table public.tretorri_progressi from public, anon, authenticated;

create or replace function public.tretorri_carica()
returns table (dati jsonb, aggiornato_at timestamptz)
language sql stable security definer set search_path = public as $$
  select p.dati, p.aggiornato_at from public.tretorri_progressi p
   where p.user_id = public.current_user_id();
$$;

create or replace function public.tretorri_salva(p_dati jsonb, p_base timestamptz default null)
returns table (ok boolean, aggiornato_at timestamptz)
language plpgsql security definer set search_path = public as $$
declare
  chi text := public.current_user_id();
  ora timestamptz := now();
  attuale timestamptz;
begin
  if chi is null or p_dati is null or jsonb_typeof(p_dati) <> 'object' or pg_column_size(p_dati) > 65536 then
    return query select false, null::timestamptz;
    return;
  end if;
  select p.aggiornato_at into attuale from public.tretorri_progressi p where p.user_id = chi for update;
  -- un altro dispositivo ha salvato dopo la copia che questo telefono conosce: non si sovrascrive
  if attuale is not null and p_base is not null and attuale > p_base + interval '1 second' then
    return query select false, attuale;
    return;
  end if;
  insert into public.tretorri_progressi as p (user_id, dati, aggiornato_at) values (chi, p_dati, ora)
  on conflict (user_id) do update set dati = excluded.dati, aggiornato_at = excluded.aggiornato_at;
  return query select true, ora;
end $$;

create or replace function public.tretorri_cancella()
returns void
language sql security definer set search_path = public as $$
  delete from public.tretorri_progressi where user_id = public.current_user_id();
$$;

revoke all on function public.tretorri_carica() from public, anon;
revoke all on function public.tretorri_salva(jsonb, timestamptz) from public, anon;
revoke all on function public.tretorri_cancella() from public, anon;
grant execute on function public.tretorri_carica() to authenticated;
grant execute on function public.tretorri_salva(jsonb, timestamptz) to authenticated;
grant execute on function public.tretorri_cancella() to authenticated;

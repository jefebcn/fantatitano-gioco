-- =====================================================================
-- Tre Torri — i livelli delle carte in partita (PR 2b)
--
-- Si può rieseguire. Va sul progetto Supabase dell'app (nskgzpbcssnpfuxmbepa), dopo la 008.
--
-- PERCHÉ (Alex, 17/12): in partita le carte hanno il loro livello (+6% vita e danno a livello). I livelli li salva il
-- server all'inizio della partita (tretorri_partite.livelli, dalla 008). Nella partita in diretta la stanza del server
-- della diretta li chiede alla funzione con la sua chiave, prima del via: per questo tretorri_srv_partita(id) dà
-- anche i livelli. Cambia solo quello che la funzione restituisce; chi la chiama già oggi ignora il campo nuovo.
-- =====================================================================

create or replace function public.tretorri_srv_partita(p_id uuid)
returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object('user', p.user_id, 'tipo', p.tipo, 'stato', p.stato, 'livelli', p.livelli) from public.tretorri_partite p where p.id = p_id;
$$;

revoke all on function public.tretorri_srv_partita(uuid) from public, anon, authenticated;
grant execute on function public.tretorri_srv_partita(uuid) to service_role;

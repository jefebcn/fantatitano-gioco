-- =====================================================================
-- Titan Deck — l'elenco degli amici con coppe, livello, figurina e ultimo passaggio (Alex, 19/12)
--
-- Si può rieseguire. Va sul progetto Supabase dell'app (nskgzpbcssnpfuxmbepa), dopo la 012 (amici) e la 007
-- (progressi in tretorri_coppe). Cambia solo tretorri_amici(): stesse righe e stesso ordine di prima, con in più
-- per ogni riga:
--  - coppe ed esperienza dal progresso salvato, per mostrare coppe e livello;
--  - mazzo: le carte del mazzo in uso, la home ne prende il primo giocatore come figurina;
--  - visto: l'ultima volta che è passato nel gioco, dai momenti del gioco. Solo per chi è già amico: chi ha
--    soltanto mandato o ricevuto una richiesta non vede quando l'altro gioca.
-- PERCHÉ: Alex vuole la finestra degli amici più chiara: chi è in gioco adesso in cima, le richieste ben in vista.
-- =====================================================================

create or replace function public.tretorri_amici()
returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare
  io text := public.current_user_id();
begin
  if io is null or not public.tretorri_ammesso() then return null; end if;
  return coalesce((select jsonb_agg(jsonb_build_object('id', y.altro, 'nome', y.nome, 'stato', y.stato,
        'coppe', coalesce(c.coppe, 0),
        'esperienza', case when jsonb_typeof(c.dati->'esperienza') = 'number' then (c.dati->>'esperienza')::numeric::integer else 0 end,
        'mazzo', case when jsonb_typeof(c.dati->'mazzi') = 'array' and c.dati->>'attivo' ~ '^[0-9]{1,2}$'
                       and jsonb_typeof(c.dati->'mazzi'->((c.dati->>'attivo')::integer)) = 'array'
                      then c.dati->'mazzi'->((c.dati->>'attivo')::integer) else '[]'::jsonb end,
        'visto', case when y.stato = 'amici' then (select max(e.creato_at) from public.tretorri_eventi e where e.user_id = y.altro) end)
      order by case y.stato when 'ricevuta' then 0 when 'amici' then 1 else 2 end, y.nome)
    from (select case when x.da = io then x.a else x.da end as altro, f.display_name as nome,
                 case when x.stato = 'amici' then 'amici' when x.da = io then 'mandata' else 'ricevuta' end as stato
            from public.tretorri_amici x
            join public.profiles f on f.id = case when x.da = io then x.a else x.da end
           where (x.da = io or x.a = io) and not coalesce(f.sospeso, false)) y
    left join public.tretorri_coppe c on c.user_id = y.altro), '[]'::jsonb);
end $$;

revoke all on function public.tretorri_amici() from public, anon;
grant execute on function public.tretorri_amici() to authenticated;

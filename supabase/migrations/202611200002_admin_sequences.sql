begin;
-- Runs with the caller's privileges: server checks and existing RLS both apply.
create or replace function public.replace_route_stops(p_route_id uuid, p_stops jsonb)
returns void language plpgsql security invoker set search_path = '' as $$
begin
  if not public.is_admin() then raise exception 'Acceso denegado' using errcode='42501'; end if;
  if jsonb_typeof(p_stops) is distinct from 'array' then raise exception 'Se esperaba una lista de paradas'; end if;
  if jsonb_array_length(p_stops) < 2 or jsonb_array_length(p_stops) > 50 then raise exception 'Se requieren entre 2 y 50 paradas'; end if;
  -- Serialize edits to the same route, including concurrent sequence replacements.
  perform id from public.routes where id=p_route_id for update;
  if not found then raise exception 'Recorrido inexistente'; end if;
  delete from public.route_stops where route_id=p_route_id;
  insert into public.route_stops(route_id,stop_id,sequence,elapsed_seconds)
    select p_route_id,(item->>'stop_id')::uuid,(ordinal-1)::integer,(item->>'elapsed_seconds')::integer
    from jsonb_array_elements(p_stops) with ordinality as entries(item,ordinal);
  -- Existing deferred constraint trigger checks ordering and increasing durations at commit.
end;
$$;
revoke all on function public.replace_route_stops(uuid,jsonb) from public, anon;
grant execute on function public.replace_route_stops(uuid,jsonb) to authenticated;
commit;

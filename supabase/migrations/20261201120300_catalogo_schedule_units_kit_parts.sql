-- Carril B (catálogo). Spec 02 §5, migración 4 de 4.
-- Funciones que expone B como contrato (docs/arquitectura.md, "Carril B"). Las usa C en
-- create_request y search_availability. Todas son security invoker: respetan la RLS de quien llama.

-- ---------- is_schedule_allowed ----------
-- true si la franja se puede pedir para ese equipo:
--   RN-13: inicio y fin en bloques de 30 min (minuto 00 o 30, sin segundos), en America/Guayaquil.
--   RN-15: retiro y devolución entre 08:30 y 17:00 [PROVISIONAL P-09: fijo, no editable todavía].
--          Solo de lunes a viernes [PROVISIONAL P-35: fijo, no configurable todavía].
--   RN-16: los equipos con after_hours_allowed (computadoras) se saltan RN-15.
--   RN-07: sin duración mínima ni máxima; solo se exige fin > inicio.
-- p_product_id null (p. ej. un kit o un espacio) = horario laboral.
create or replace function public.is_schedule_allowed(
  p_product_id bigint,
  p_starts_at timestamptz,
  p_ends_at timestamptz
)
returns boolean
language sql
stable
security invoker
set search_path = ''
as $$
  with franja as (
    select
      (p_starts_at at time zone 'America/Guayaquil') as inicio,
      (p_ends_at at time zone 'America/Guayaquil') as fin,
      coalesce((select p.after_hours_allowed from public.products p where p.id = p_product_id), false) as fuera_de_horario
  )
  select coalesce(
    p_ends_at > p_starts_at
    and extract(second from inicio) = 0 and extract(minute from inicio)::integer % 30 = 0
    and extract(second from fin) = 0 and extract(minute from fin)::integer % 30 = 0
    and (
      fuera_de_horario
      or (
        inicio::time between time '08:30' and time '17:00'
        and fin::time between time '08:30' and time '17:00'
        and extract(isodow from inicio) between 1 and 5
        and extract(isodow from fin) between 1 and 5
      )
    ),
    false)
  from franja;
$$;

-- ---------- bookable_units ----------
-- Unidades numeradas que se pueden ofrecer al estudiante (RN-12): publicadas y available u occupied.
-- Excluye maintenance (RN-25) y damaged/lost (RN-24, RN-38). Si está libre EN UNA FRANJA lo dice C.
create or replace function public.bookable_units(p_product_id bigint)
returns setof public.assets
language sql
stable
security invoker
set search_path = ''
as $$
  select a.*
  from public.assets a
  where a.product_id = p_product_id
    and a.published_on_web
    and a.status in ('available', 'occupied')
  order by a.name, a.id;
$$;

-- ---------- kit_parts ----------
-- Piezas de un kit (P-18). asset_id es null cuando la pieza es "cualquier unidad" de ese equipo.
create or replace function public.kit_parts(p_kit_id bigint)
returns table (product_id bigint, asset_id bigint, quantity integer)
language sql
stable
security invoker
set search_path = ''
as $$
  select ki.product_id, ki.asset_id, ki.quantity
  from public.kit_items ki
  where ki.kit_id = p_kit_id
  order by ki.id;
$$;

grant execute on function public.is_schedule_allowed(bigint, timestamptz, timestamptz) to anon, authenticated;
grant execute on function public.bookable_units(bigint) to anon, authenticated;
grant execute on function public.kit_parts(bigint) to anon, authenticated;

comment on function public.is_schedule_allowed(bigint, timestamptz, timestamptz) is
  'Spec 02. RN-13, RN-15, RN-16. [PROVISIONAL P-09, P-35] 08:30–17:00, lunes a viernes, fijos.';
comment on function public.bookable_units(bigint) is 'Spec 02. RN-12, RN-24, RN-25. Unidades publicadas available u occupied.';
comment on function public.kit_parts(bigint) is 'Spec 02. P-18. Piezas de un kit.';

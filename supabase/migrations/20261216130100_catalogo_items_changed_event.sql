-- Carril B (catálogo). Spec 02c CA-9: igual que 20261215120000_catalogo_admin_update_reservation_items.sql, y
-- además, si algo cambió, deja un evento 'items_changed' en reservation_events para la campana del estudiante
-- (DT-B13). Necesita la columna kind de 20261216130000_reservas_event_kind.sql (C).
-- El administrador cambia los artículos de una reserva En espera o Aprobada (RN-21, D-45, DE-24). No crea
-- tablas: solo lee las funciones privadas de C y escribe reservation_items y reservation_events de una reserva
-- que bloquea con el mismo candado que la aprobación.
-- Errores: message = 'catalogo.<codigo>'; el frontend los traduce (catalogo:admin.editar.errores.<codigo>).

create or replace function public.admin_update_reservation_items(p_reservation_id bigint, p_items jsonb)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v          public.reservations;
  v_problems jsonb;
  v_filas    integer;
  v_cambios  integer := 0;
begin
  -- [PROVISIONAL PR-04] is_admin() la aplicó el carril A directo en la base (DE-16).
  if not coalesce(public.is_admin(), false) then
    raise exception using message = 'catalogo.not_allowed';
  end if;

  -- El mismo candado que change_request_status al aprobar: no se cruza con una aprobación en curso.
  perform pg_advisory_xact_lock(hashtextextended('reservation_approval', 0));
  select * into v from public.reservations r where r.id = p_reservation_id for update;
  if not found then raise exception using message = 'catalogo.not_found'; end if;
  if v.status not in ('pending', 'approved') then raise exception using message = 'catalogo.not_editable'; end if;

  if p_items is null or jsonb_typeof(p_items) <> 'array' then
    raise exception using message = 'catalogo.invalid_items';
  end if;
  -- DE-24: siempre queda al menos un artículo; para quitarlo todo se rechaza o se cancela.
  if jsonb_array_length(p_items) = 0 then raise exception using message = 'catalogo.empty_items'; end if;
  -- Misma validación que create_request (carril C), más: un artículo no puede repetirse en la lista.
  if exists (
    select 1 from jsonb_array_elements(p_items) i
    where jsonb_typeof(i) <> 'object'
      or coalesce(i ->> 'kind', '') not in ('asset', 'stock_item', 'kit')
      or coalesce(i ->> 'id', '') !~ '^[0-9]{1,18}$'
      or coalesce(i ->> 'quantity', '1') !~ '^[1-9][0-9]{0,5}$'
      or (i ->> 'kind' <> 'stock_item' and coalesce(i ->> 'quantity', '1') <> '1')
  ) or (
    select count(*) <> count(distinct (i ->> 'kind', i ->> 'id')) from jsonb_array_elements(p_items) i
  ) then
    raise exception using message = 'catalogo.invalid_items';
  end if;

  -- ---------- Problemas de la lista final ----------
  with lista as materialized (
    select i ->> 'kind' as kind, (i ->> 'id')::bigint as id, coalesce((i ->> 'quantity')::integer, 1) as quantity,
      case when i ->> 'kind' = 'asset' then (i ->> 'id')::bigint end as asset_id,
      case when i ->> 'kind' = 'stock_item' then (i ->> 'id')::bigint end as stock_item_id,
      case when i ->> 'kind' = 'kit' then (i ->> 'id')::bigint end as kit_id
    from jsonb_array_elements(p_items) i
  ), marcada as materialized (   -- nuevo = lo que la reserva todavía no tenía
    select l.*, not exists (
      select 1 from public.reservation_items ri
      where ri.reservation_id = v.id
        and ri.asset_id is not distinct from l.asset_id
        and ri.stock_item_id is not distinct from l.stock_item_id
        and ri.kit_id is not distinct from l.kit_id) as nuevo
    from lista l
  ), nuevos as (
    select * from marcada m where m.nuevo
  ), faltan as materialized (   -- choques con lo que ya ocupa la franja, sin contar esta reserva (RN-10)
    select s.* from reservation_private.shortages(
      (select jsonb_agg(jsonb_build_object('asset_id', l.asset_id, 'stock_item_id', l.stock_item_id,
         'kit_id', l.kit_id, 'quantity', l.quantity)) from lista l),
      v.starts_at, v.ends_at, p_exclude => v.id) s
  ), problemas as (
    -- 1. nuevo y no se puede pedir: sin publicar, o unidad en mantenimiento, dañada o extraviada (RN-24, RN-25)
    select n.kind, n.id, 'not_bookable' as reason from nuevos n
    where (n.kind = 'asset' and not exists (select 1 from public.assets a
             where a.id = n.id and a.published_on_web and a.status in ('available', 'occupied')))
       or (n.kind = 'stock_item' and not exists (select 1 from public.stock_items s
             where s.id = n.id and s.published_on_web))
       or (n.kind = 'kit' and not exists (select 1 from public.kits k
             where k.id = n.id and k.published_on_web))
    union all
    -- 2. ocupado o sin cantidad suficiente en la franja (igual que check_cart, de C). Una pieza fuera de servicio
    --    (not_bookable) solo cuenta en lo NUEVO: un kit nuevo con una pieza en mantenimiento no entra (RN-24, RN-25),
    --    pero lo que la reserva ya tenía no impide editarla.
    select l.kind, l.id, f.reason from marcada l
    cross join lateral reservation_private.expand_item(l.asset_id, l.stock_item_id, l.kit_id, l.quantity) e
    join faltan f on (f.asset_id is not null and f.asset_id = e.asset_id)
      or (f.kit_id is not null and f.kit_id = e.kit_id)
      or (f.stock_item_id is not null and f.stock_item_id = e.stock_item_id)
      or (f.asset_id is null and f.kit_id is null and f.stock_item_id is null and f.product_id = e.product_id)
    where f.reason <> 'not_bookable' or l.nuevo
    union all
    -- 3. horario del equipo en la franja (RN-13 a RN-16), para TODA la lista; un kit o un espacio sigue el horario
    --    laboral. Los feriados (touches_holiday) no se revisan: las fechas de la reserva no cambian (DE-24).
    select l.kind, l.id, 'schedule' from lista l
    where not public.is_schedule_allowed(
      coalesce((select a.product_id from public.assets a where a.id = l.asset_id),
               (select s.product_id from public.stock_items s where s.id = l.stock_item_id)),
      v.starts_at, v.ends_at)
  )
  select jsonb_agg(distinct jsonb_build_object('kind', p.kind, 'id', p.id, 'reason', p.reason))
    into v_problems from problemas p;

  if v_problems is not null then
    raise exception using message = 'catalogo.unavailable', detail = v_problems::text;
  end if;

  -- ---------- Aplicar las diferencias ----------
  -- Lo que ya no está en la lista se quita.
  delete from public.reservation_items ri
  where ri.reservation_id = v.id
    and not exists (
      select 1 from jsonb_array_elements(p_items) i
      where (i ->> 'kind' = 'asset' and ri.asset_id = (i ->> 'id')::bigint)
         or (i ->> 'kind' = 'stock_item' and ri.stock_item_id = (i ->> 'id')::bigint)
         or (i ->> 'kind' = 'kit' and ri.kit_id = (i ->> 'id')::bigint));
  get diagnostics v_filas = row_count;
  v_cambios := v_cambios + v_filas;

  -- Lo que sigue se queda; en un equipo sin número solo cambia la cantidad.
  update public.reservation_items ri
  set quantity = coalesce((i ->> 'quantity')::integer, 1)   -- sin quantity vale 1, como en create_request
  from jsonb_array_elements(p_items) i
  where ri.reservation_id = v.id
    and i ->> 'kind' = 'stock_item' and ri.stock_item_id = (i ->> 'id')::bigint
    and ri.quantity <> coalesce((i ->> 'quantity')::integer, 1);
  get diagnostics v_filas = row_count;
  v_cambios := v_cambios + v_filas;

  -- Lo nuevo se agrega con las fechas de la reserva.
  -- item_name y unit_label: COPIA de la lógica de public.create_request (carril C,
  -- 20261202090200_reservas_requests.sql). Si C la cambia, hay que cambiarla aquí (deuda técnica DT-B).
  insert into public.reservation_items
    (reservation_id, asset_id, stock_item_id, kit_id, quantity, starts_at, ends_at, item_name, unit_label)
  select v.id, a.id, s.id, k.id, coalesce((i.i ->> 'quantity')::integer, 1), v.starts_at, v.ends_at,
    coalesce(p.name, s.name, k.name),
    case when a.id is not null then coalesce(
      substring(btrim(a.name) from '#\s*(\d+)\s*$'),
      (select x.n::text from (
         select u.id, row_number() over (order by u.name, u.id) as n from public.assets u
         where u.product_id = a.product_id and u.published_on_web and u.status in ('available', 'occupied', 'maintenance')
       ) x where x.id = a.id)) end
  from jsonb_array_elements(p_items) with ordinality as i (i, n)
  left join public.assets a      on i.i ->> 'kind' = 'asset'      and a.id = (i.i ->> 'id')::bigint
  left join public.stock_items s on i.i ->> 'kind' = 'stock_item' and s.id = (i.i ->> 'id')::bigint
  left join public.kits k        on i.i ->> 'kind' = 'kit'        and k.id = (i.i ->> 'id')::bigint
  left join public.products p    on p.id = coalesce(a.product_id, s.product_id)
  where not exists (
    select 1 from public.reservation_items ri
    where ri.reservation_id = v.id
      and ri.asset_id is not distinct from a.id
      and ri.stock_item_id is not distinct from s.id
      and ri.kit_id is not distinct from k.id)
  order by i.n;
  get diagnostics v_filas = row_count;
  v_cambios := v_cambios + v_filas;

  -- Aviso para la campana del estudiante (spec 03 CA-10). Guardar la misma lista no avisa.
  if v_cambios > 0 then
    insert into public.reservation_events (reservation_id, from_status, to_status, changed_by, kind)
    values (v.id, v.status, v.status, auth.uid(), 'items_changed');
  end if;
end $$;

revoke execute on function public.admin_update_reservation_items(bigint, jsonb) from public, anon;
grant execute on function public.admin_update_reservation_items(bigint, jsonb) to authenticated;

comment on function public.admin_update_reservation_items(bigint, jsonb) is
  'Spec 02c (carril B). El admin reemplaza los artículos de una reserva pending o approved por la lista final p_items '
  '([{kind, id, quantity}], formato de create_request). Errores catalogo.*: not_allowed, not_found, not_editable, '
  'invalid_items, empty_items, unavailable (detail = [{kind, id, reason}]).';

-- Carril C (reservas). Spec 03 §5, migración 2 de 4: disponibilidad.
-- RN-10: pending y el carrito NO ocupan. P-31: approved, in_progress y overdue ocupan su franja.
-- Las funciones internas van en un esquema que la API no expone: leen reservas de otros estudiantes.

create schema if not exists reservation_private;
revoke all on schema reservation_private from public, anon, authenticated;

-- Convierte un artículo en los recursos que consume. Un kit ocupa el kit y cada una de sus piezas (P-18).
create or replace function reservation_private.expand_item(
  p_asset_id bigint, p_stock_item_id bigint, p_kit_id bigint, p_quantity integer
) returns table (product_id bigint, asset_id bigint, stock_item_id bigint, kit_id bigint, quantity integer)
language sql stable set search_path = ''
as $$
  select a.product_id, a.id, null::bigint, null::bigint, 1 from public.assets a where a.id = p_asset_id
  union all
  select s.product_id, null, s.id, null, p_quantity from public.stock_items s where s.id = p_stock_item_id
  union all
  select null, null, null, k.id, 1 from public.kits k where k.id = p_kit_id
  union all
  select kp.product_id, kp.asset_id, null, null, case when kp.asset_id is null then kp.quantity else 1 end
  from public.kit_parts(p_kit_id) kp where p_kit_id is not null
$$;

-- Recursos ocupados que tocan la franja. Cada intervalo es [inicio, fin + preparación).
-- Si no se ha devuelto y ya pasó su hora, sigue ocupado hasta ahora.
-- p_pending_before: además cuenta las solicitudes En espera enviadas antes que esa (RN-11, marca Conflicto).
create or replace function reservation_private.occupancy(
  p_starts_at timestamptz, p_ends_at timestamptz,
  p_exclude bigint default null, p_pending_before bigint default null
) returns table (
  reservation_id bigint, product_id bigint, asset_id bigint, stock_item_id bigint, kit_id bigint,
  quantity integer, starts_at timestamptz, ends_at timestamptz
)
language sql stable set search_path = ''
as $$
  with cfg as (
    select make_interval(mins => s.preparation_minutes) as prep from public.reservation_settings s
  ), base as (
    select r.id, i.asset_id, i.stock_item_id, i.kit_id, i.quantity, i.starts_at,
           (case when r.status in ('in_progress', 'overdue') then greatest(i.ends_at, now()) else i.ends_at end)
             + cfg.prep as ends_at
    from cfg, public.reservations r
    join public.reservation_items i on i.reservation_id = r.id
    where r.id is distinct from p_exclude
      and (r.status in ('approved', 'in_progress', 'overdue')
           or (r.status = 'pending' and exists (
                 select 1 from public.reservations me
                 where me.id = p_pending_before and (r.created_at, r.id) < (me.created_at, me.id))))
  )
  select b.id, e.product_id, e.asset_id, e.stock_item_id, e.kit_id, e.quantity, b.starts_at, b.ends_at
  from cfg, base b
  cross join lateral reservation_private.expand_item(b.asset_id, b.stock_item_id, b.kit_id, b.quantity) e
  where b.starts_at < p_ends_at + cfg.prep and b.ends_at > p_starts_at
$$;

-- Qué falta para poder dar TODOS los artículos juntos en la franja. Sin filas = se puede.
-- p_items: [{asset_id | stock_item_id | kit_id, quantity}]
create or replace function reservation_private.shortages(
  p_items jsonb, p_starts_at timestamptz, p_ends_at timestamptz,
  p_exclude bigint default null, p_pending_before bigint default null
) returns table (reason text, product_id bigint, asset_id bigint, stock_item_id bigint, kit_id bigint)
language sql stable set search_path = ''
as $$
  with req as materialized (
    select e.* from jsonb_to_recordset(p_items)
      as i (asset_id bigint, stock_item_id bigint, kit_id bigint, quantity integer)
    cross join lateral reservation_private.expand_item(i.asset_id, i.stock_item_id, i.kit_id, coalesce(i.quantity, 1)) e
  ), occ as materialized (
    select * from reservation_private.occupancy(p_starts_at, p_ends_at, p_exclude, p_pending_before)
  ), instants as (   -- el máximo simultáneo solo puede empezar en el inicio o cuando arranca otra reserva
    select p_starts_at as t union select o.starts_at from occ o where o.starts_at > p_starts_at
  ), usable as (
    select a.id, a.product_id from public.assets a where a.status in ('available', 'occupied')
  )
  -- 1. unidad en mantenimiento, dañada o extraviada (RN-24, RN-25)
  select 'not_bookable', r.product_id, r.asset_id, null::bigint, null::bigint
  from req r where r.asset_id is not null and not exists (select 1 from usable u where u.id = r.asset_id)
  union
  -- 2. unidad ocupada, o pedida dos veces (suelta y dentro de un kit)
  select 'occupied', r.product_id, r.asset_id, null, null
  from req r where r.asset_id is not null
    and (exists (select 1 from occ o where o.asset_id = r.asset_id)
         or (select count(*) from req r2 where r2.asset_id = r.asset_id) > 1)
  union
  -- 3. kit o espacio ocupado o repetido
  select 'occupied', null, null, null, r.kit_id
  from req r where r.kit_id is not null
    and (exists (select 1 from occ o where o.kit_id = r.kit_id)
         or (select count(*) from req r2 where r2.kit_id = r.kit_id) > 1)
  union
  -- 4. cantidad de un artículo sin número
  select 'insufficient', s.product_id, null, s.id, null
  from public.stock_items s
  join (select r.stock_item_id, sum(r.quantity) as q from req r where r.stock_item_id is not null group by 1) d
    on d.stock_item_id = s.id
  where d.q + coalesce((select max(x.q) from (
      select sum(o.quantity) as q from instants n
      join occ o on o.stock_item_id = s.id and o.starts_at <= n.t and o.ends_at > n.t group by n.t) x), 0) > s.quantity
  union
  -- 5. total del equipo: unidades concretas + piezas de kit "cualquier unidad" + cantidades
  select 'insufficient', d.product_id, null, null, null
  from (select r.product_id, sum(r.quantity) as q from req r where r.product_id is not null group by 1) d
  where d.q + coalesce((select max(x.q) from (
      select sum(o.quantity) as q from instants n
      join occ o on o.product_id = d.product_id and o.starts_at <= n.t and o.ends_at > n.t
        and (o.asset_id is null or exists (select 1 from usable u where u.id = o.asset_id))
      group by n.t) x), 0)
    > (select count(*) from usable u where u.product_id = d.product_id)
      + coalesce((select sum(s.quantity) from public.stock_items s where s.product_id = d.product_id), 0)
$$;

revoke execute on all functions in schema reservation_private from public, anon, authenticated;

-- ---------- search_availability: contrato con B (features/catalogo/disponibilidad.ts) ----------
-- Solo devuelve qué está libre; nunca quién lo reservó. Lo no publicado no sale (spec 02).
create or replace function public.search_availability(
  p_starts_at timestamptz, p_ends_at timestamptz, p_kind text default null, p_query text default null
) returns table (kind text, item_id bigint, name text, free_units integer, units jsonb)
language plpgsql stable security definer set search_path = ''
as $$
begin
  if p_starts_at is null or p_ends_at is null or p_ends_at <= p_starts_at then
    raise exception using message = 'reservas.invalid_dates';
  end if;

  return query
  with occ as materialized (
    select * from reservation_private.occupancy(p_starts_at, p_ends_at)
  ), instants as (
    select p_starts_at as t union select o.starts_at from occ o where o.starts_at > p_starts_at
  ), peak as (   -- máximo simultáneo por equipo
    select x.product_id, max(x.q) as q from (
      select n.t, o.product_id, sum(o.quantity) as q
      from instants n join occ o on o.starts_at <= n.t and o.ends_at > n.t
      left join public.assets a on a.id = o.asset_id
      where o.product_id is not null and (o.asset_id is null or a.status in ('available', 'occupied'))
      group by 1, 2) x
    group by 1
  ), stock as (
    select s.product_id, sum(greatest(0, s.quantity - coalesce((select max(x.q) from (
        select sum(o.quantity) as q from instants n
        join occ o on o.stock_item_id = s.id and o.starts_at <= n.t and o.ends_at > n.t group by n.t) x), 0))) as free
    from public.stock_items s where s.published_on_web group by 1
  ), prod as (
    select p.id, p.name,
      public.is_schedule_allowed(p.id, p_starts_at, p_ends_at)
        and not public.touches_holiday(p_starts_at, p_ends_at) as in_schedule,
      greatest(0, (select count(*) from public.assets a where a.product_id = p.id and a.status in ('available', 'occupied'))
        + coalesce((select sum(s.quantity) from public.stock_items s where s.product_id = p.id), 0)
        - coalesce((select k.q from peak k where k.product_id = p.id), 0)) as pool,
      coalesce((select st.free from stock st where st.product_id = p.id), 0) as stock_free
    from public.products p
    where (p_kind is null or p_kind = 'product')
      and (p_query is null or p.name ilike '%' || p_query || '%')
      and (exists (select 1 from public.assets a where a.product_id = p.id and a.published_on_web
                     and a.status in ('available', 'occupied', 'maintenance'))
           or exists (select 1 from public.stock_items s where s.product_id = p.id and s.published_on_web))
  ), unit as (
    select a.product_id, a.id, a.name,
      case when a.status = 'maintenance' then 'maintenance'
           when not d.in_schedule or d.pool = 0 or exists (select 1 from occ o where o.asset_id = a.id) then 'occupied'
           else 'available' end as st
    from public.assets a join prod d on d.id = a.product_id
    where a.published_on_web and a.status in ('available', 'occupied', 'maintenance')
  )
  select 'product'::text, d.id, d.name,
    (case when d.in_schedule then least(d.pool,
       (select count(*) from unit u where u.product_id = d.id and u.st = 'available') + d.stock_free) else 0 end)::integer,
    coalesce((select jsonb_agg(jsonb_build_object('asset_id', u.id, 'status', u.st) order by u.name, u.id)
              from unit u where u.product_id = d.id), '[]'::jsonb)
  from prod d
  union all
  select k.kind, k.id, k.name,
    (case when public.is_schedule_allowed(null, p_starts_at, p_ends_at)
       and not public.touches_holiday(p_starts_at, p_ends_at) and not exists (
       select 1 from reservation_private.shortages(
         jsonb_build_array(jsonb_build_object('kit_id', k.id, 'quantity', 1)), p_starts_at, p_ends_at))
     then 1 else 0 end),
    null::jsonb
  from public.kits k
  where k.published_on_web and (p_kind is null or p_kind = k.kind)
    and (p_query is null or k.name ilike '%' || p_query || '%');
end $$;

-- Comprueba un carrito completo: detecta también choques entre sus propios artículos (kit + pieza suelta).
-- Devuelve la posición (desde 0) de cada artículo con problema. Sin filas = todo libre.
create or replace function public.check_cart(p_items jsonb, p_starts_at timestamptz, p_ends_at timestamptz)
returns table (item_index integer, reason text)
language sql stable security definer set search_path = ''
as $$
  with cart as materialized (
    select (c.n - 1)::integer as idx,
      case when c.i ->> 'kind' = 'asset' then (c.i ->> 'id')::bigint end as asset_id,
      case when c.i ->> 'kind' = 'stock_item' then (c.i ->> 'id')::bigint end as stock_item_id,
      case when c.i ->> 'kind' = 'kit' then (c.i ->> 'id')::bigint end as kit_id,
      coalesce((c.i ->> 'quantity')::integer, 1) as quantity
    from jsonb_array_elements(p_items) with ordinality as c (i, n)
  ), missing as materialized (
    select * from reservation_private.shortages(
      (select coalesce(jsonb_agg(to_jsonb(c)), '[]'::jsonb) from cart c), p_starts_at, p_ends_at)
  ), problems as (
    select c.idx, m.reason from cart c
    cross join lateral reservation_private.expand_item(c.asset_id, c.stock_item_id, c.kit_id, c.quantity) e
    join missing m on (m.asset_id is not null and m.asset_id = e.asset_id)
      or (m.kit_id is not null and m.kit_id = e.kit_id)
      or (m.stock_item_id is not null and m.stock_item_id = e.stock_item_id)
      or (m.asset_id is null and m.kit_id is null and m.stock_item_id is null and m.product_id = e.product_id)
    union all
    select c.idx, 'not_bookable' from cart c   -- ya no existe o salió del catálogo (RN-24)
    where not exists (select 1 from public.assets a where a.id = c.asset_id and a.published_on_web)
      and not exists (select 1 from public.stock_items s where s.id = c.stock_item_id and s.published_on_web)
      and not exists (select 1 from public.kits k where k.id = c.kit_id and k.published_on_web)
    union all
    select c.idx, 'holiday' from cart c where public.touches_holiday(p_starts_at, p_ends_at)
    union all
    select c.idx, 'schedule' from cart c       -- RN-15, RN-16
    where not public.is_schedule_allowed(
      coalesce((select a.product_id from public.assets a where a.id = c.asset_id),
               (select s.product_id from public.stock_items s where s.id = c.stock_item_id)), p_starts_at, p_ends_at)
  )
  -- Un motivo por artículo, el más útil primero.
  select distinct on (p.idx) p.idx, p.reason from problems p
  order by p.idx, array_position(array['not_bookable', 'holiday', 'schedule', 'occupied', 'insufficient'], p.reason)
$$;

revoke execute on function public.search_availability(timestamptz, timestamptz, text, text),
  public.check_cart(jsonb, timestamptz, timestamptz) from public, anon;
grant execute on function public.search_availability(timestamptz, timestamptz, text, text),
  public.check_cart(jsonb, timestamptz, timestamptz) to authenticated;
-- El catálogo ya es de lectura pública y estas funciones no revelan quién reservó. Además, la sesión simulada
-- de desarrollo (PR-05) consulta como anon: sin este permiso, Explorar y el carrito mostrarían un error.
grant execute on function public.search_availability(timestamptz, timestamptz, text, text),
  public.check_cart(jsonb, timestamptz, timestamptz) to anon;

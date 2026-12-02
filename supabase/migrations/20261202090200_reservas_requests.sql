-- Carril C (reservas). Spec 03 §5, migración 3 de 4: crear solicitudes y cambiar su estado.
-- Son la ÚNICA forma de escribir en reservations (no hay grants de escritura para el cliente).
-- Errores: message = 'reservas.<codigo>'; el frontend los traduce (reservas:errores.<codigo>).

-- ---------- create_request ----------
-- Una transacción: o se crea la reserva con TODOS sus artículos y se vacía el carrito, o no pasa nada (RN-05, RN-08).
-- p_items: [{kind: 'asset' | 'stock_item' | 'kit', id, quantity}]. Sin máximo de artículos (P-06).
-- p_request_key: la misma clave devuelve la misma reserva (doble toque o reintento por mala conexión).
create or replace function public.create_request(
  p_items jsonb, p_starts_at timestamptz, p_ends_at timestamptz,
  p_student_note text default null, p_request_key uuid default null
) returns table (reservation_id bigint, code integer)
language plpgsql security definer set search_path = ''
as $$
declare
  v_uid  uuid := auth.uid();
  v_id   bigint;
  v_code integer;
  v_problems jsonb;
begin
  if v_uid is null then raise exception using message = 'reservas.not_allowed'; end if;
  -- Un envío a la vez por persona: el segundo toque espera y encuentra la reserva ya creada.
  perform pg_advisory_xact_lock(hashtextextended('create_request:' || v_uid::text, 0));

  if p_request_key is not null then
    select r.id, r.code into v_id, v_code from public.reservations r
    where r.profile_id = v_uid and r.request_key = p_request_key;
    if found then return query select v_id, v_code; return; end if;
  end if;

  if public.is_blocked(v_uid) then raise exception using message = 'reservas.account_blocked'; end if;  -- RN-04, RN-22, P-24
  if p_items is null or jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 then
    raise exception using message = 'reservas.empty_cart';
  end if;
  if exists (
    select 1 from jsonb_array_elements(p_items) i
    where coalesce(i ->> 'kind', '') not in ('asset', 'stock_item', 'kit')
      or coalesce(i ->> 'id', '') !~ '^[0-9]{1,18}$'
      or coalesce(i ->> 'quantity', '1') !~ '^[1-9][0-9]{0,5}$'
      or (i ->> 'kind' <> 'stock_item' and coalesce(i ->> 'quantity', '1') <> '1')
  ) then raise exception using message = 'reservas.invalid_items'; end if;
  if p_starts_at is null or p_ends_at is null or p_ends_at <= p_starts_at then
    raise exception using message = 'reservas.invalid_dates';
  end if;
  if p_starts_at < now() then raise exception using message = 'reservas.past_start'; end if;
  if length(p_student_note) > 280 then raise exception using message = 'reservas.note_too_long'; end if;

  -- Solo cuentan las reservas ya aprobadas: puede haber varias solicitudes para lo mismo (RN-10).
  select jsonb_agg(to_jsonb(c)) into v_problems from public.check_cart(p_items, p_starts_at, p_ends_at) c;
  if v_problems is not null then
    raise exception using message = 'reservas.unavailable', detail = v_problems::text;
  end if;

  insert into public.reservations as r (profile_id, starts_at, ends_at, student_note, request_key)
  values (v_uid, p_starts_at, p_ends_at, nullif(btrim(p_student_note), ''), p_request_key)
  returning r.id, r.code into v_id, v_code;

  insert into public.reservation_items
    (reservation_id, asset_id, stock_item_id, kit_id, quantity, starts_at, ends_at, item_name, unit_label)
  select v_id, a.id, s.id, k.id, coalesce((i.i ->> 'quantity')::integer, 1), p_starts_at, p_ends_at,
    coalesce(p.name, s.name, k.name),
    -- Mismo número que muestra el detalle de B: el "#N" final o la posición entre las unidades visibles.
    case when a.id is not null then coalesce(
      substring(btrim(a.name) from '#\s*(\d+)\s*$'),
      (select x.n::text from (
         select v.id, row_number() over (order by v.name, v.id) as n from public.assets v
         where v.product_id = a.product_id and v.published_on_web and v.status in ('available', 'occupied', 'maintenance')
       ) x where x.id = a.id)) end
  from jsonb_array_elements(p_items) with ordinality as i (i, n)
  left join public.assets a      on i.i ->> 'kind' = 'asset'      and a.id = (i.i ->> 'id')::bigint
  left join public.stock_items s on i.i ->> 'kind' = 'stock_item' and s.id = (i.i ->> 'id')::bigint
  left join public.kits k        on i.i ->> 'kind' = 'kit'        and k.id = (i.i ->> 'id')::bigint
  left join public.products p    on p.id = coalesce(a.product_id, s.product_id)
  order by i.n;

  update public.carts c set items = '[]'::jsonb, starts_at = null, ends_at = null, student_note = null, updated_at = now()
  where c.profile_id = v_uid;

  return query select v_id, v_code;
end $$;

-- ---------- Choques (RN-36) ----------
create or replace function reservation_private.items_of(p_reservation_id bigint)
returns jsonb language sql stable set search_path = ''
as $$
  select coalesce(jsonb_agg(jsonb_build_object('asset_id', i.asset_id, 'stock_item_id', i.stock_item_id,
    'kit_id', i.kit_id, 'quantity', i.quantity)), '[]'::jsonb)
  from public.reservation_items i where i.reservation_id = p_reservation_id
$$;

-- Primera reserva con la que choca: las que ya ocupan y, si se pide, las En espera enviadas antes (RN-11).
create or replace function reservation_private.first_conflict(p_reservation_id bigint, p_include_pending boolean)
returns bigint language sql stable set search_path = ''
as $$
  with me as (select * from public.reservations r where r.id = p_reservation_id),
  missing as materialized (
    select s.* from me, lateral reservation_private.shortages(reservation_private.items_of(me.id), me.starts_at, me.ends_at,
      me.id, case when p_include_pending then me.id end) s
    where s.reason <> 'not_bookable'
  )
  select o.reservation_id
  from me, lateral reservation_private.occupancy(me.starts_at, me.ends_at, me.id, case when p_include_pending then me.id end) o
  join public.reservations r on r.id = o.reservation_id
  where exists (select 1 from missing m where
      (m.asset_id is not null and m.asset_id = o.asset_id)
      or (m.kit_id is not null and m.kit_id = o.kit_id)
      or (m.stock_item_id is not null and m.stock_item_id = o.stock_item_id)
      or (m.asset_id is null and m.kit_id is null and m.stock_item_id is null and m.product_id = o.product_id))
  order by r.created_at, r.id limit 1
$$;

-- ---------- change_request_status ----------
-- Transiciones de RN-35 (espejo: app/src/lib/estados.ts). Estudiante: solo cancelar lo suyo, hasta 1 h antes (RN-19).
-- Al aprobar se toma un candado global: dos administradores no pueden aprobar a la vez reservas incompatibles.
-- Encargo de Ariana (2 dic): una aprobación incompatible con otra ya aprobada se IMPIDE (endurece P-32).
-- Aprobar antes que otra En espera más antigua sí se permite: la vista avisa con has_conflict (RN-11, P-32).
create or replace function public.change_request_status(
  p_reservation_id bigint, p_status public.reservation_status, p_admin_note text default null
) returns public.reservations
language plpgsql security definer set search_path = ''
as $$
declare
  v       public.reservations;
  v_admin boolean := coalesce(public.is_admin(), false);
  v_cfg   public.reservation_settings;
  v_late  boolean;
  v_other integer;
begin
  if auth.uid() is null then raise exception using message = 'reservas.not_allowed'; end if;
  select * into v_cfg from public.reservation_settings;

  if p_status = 'approved' then
    perform pg_advisory_xact_lock(hashtextextended('reservation_approval', 0));
  end if;
  select * into v from public.reservations r where r.id = p_reservation_id for update;
  -- Una reserva ajena responde igual que una que no existe.
  if not found or (not v_admin and v.profile_id <> auth.uid()) then
    raise exception using message = 'reservas.not_found';
  end if;
  if not v_admin and p_status is distinct from 'cancelled' then
    raise exception using message = 'reservas.not_allowed';
  end if;

  if not coalesce(case v.status
    when 'pending'     then p_status in ('approved', 'declined', 'cancelled')
    when 'approved'    then p_status in ('in_progress', 'cancelled', 'not_picked_up')
    when 'in_progress' then p_status in ('completed', 'overdue')
    when 'overdue'     then p_status = 'completed'
    else false end, false) then
    raise exception using message = 'reservas.invalid_transition';
  end if;

  if p_status = 'cancelled' and not v_admin
     and now() > v.starts_at - make_interval(mins => v_cfg.cancel_min_minutes) then
    raise exception using message = 'reservas.too_late_to_cancel';
  end if;

  if p_status = 'approved' then
    if now() > v.starts_at + make_interval(mins => v_cfg.pickup_tolerance_minutes) then
      raise exception using message = 'reservas.expired';
    end if;
    if exists (select 1 from reservation_private.shortages(
                 reservation_private.items_of(v.id), v.starts_at, v.ends_at, v.id)) then
      select r.code into v_other from public.reservations r where r.id = reservation_private.first_conflict(v.id, false);
      raise exception using message = 'reservas.conflict',
        detail = jsonb_build_object('conflicts_with_code', v_other)::text;   -- null = unidad fuera de servicio
    end if;
  end if;

  -- RN-22, P-36: sin margen; cualquier atraso cuenta, aunque el cron aún no la haya marcado Atrasada.
  v_late := p_status = 'completed' and (v.status = 'overdue' or now() > v.ends_at);

  update public.reservations r set
    status            = p_status,
    status_changed_at = now(),
    approved_at       = case when p_status = 'approved' then now() else r.approved_at end,
    approved_by       = case when p_status = 'approved' then auth.uid() else r.approved_by end,
    picked_up_at      = case when p_status = 'in_progress' then now() else r.picked_up_at end,
    returned_at       = case when p_status = 'completed' then now() else r.returned_at end,
    cancelled_by      = case when p_status = 'cancelled' then
                          case when v_admin and r.profile_id <> auth.uid() then 'admin' else 'student' end
                        else r.cancelled_by end
  where r.id = v.id returning * into v;

  if v_admin and nullif(btrim(p_admin_note), '') is not null then
    insert into public.reservation_admin_notes as n (reservation_id, note, updated_by)
    values (v.id, btrim(p_admin_note), auth.uid())
    on conflict (reservation_id) do update set note = excluded.note, updated_by = excluded.updated_by, updated_at = now();
  end if;

  if v_late then
    begin
      perform public.block_student(v.profile_id, 'late_return', v.id);   -- función de A
    exception when raise_exception then
      -- Cuenta dada de baja o de admin: no hay a quién bloquear, pero la devolución se registra igual.
      if sqlerrm <> 'acceso.not_found' then raise; end if;
    end;
  end if;
  return v;
end $$;

-- ---------- cancel_reservation ----------
-- Lo que usa el estudiante: cancela y guarda el motivo en la misma transacción (pedido por Ariana, 2 dic).
-- El plazo de 1 h (RN-19), el dueño y la transición los valida change_request_status.
create or replace function public.cancel_reservation(p_reservation_id bigint, p_reason text)
returns public.reservations
language plpgsql security definer set search_path = ''
as $$
declare
  v public.reservations;
begin
  if nullif(btrim(p_reason), '') is null then raise exception using message = 'reservas.reason_required'; end if;
  if length(btrim(p_reason)) > 280 then raise exception using message = 'reservas.note_too_long'; end if;
  perform public.change_request_status(p_reservation_id, 'cancelled');
  update public.reservations r set cancel_reason = btrim(p_reason) where r.id = p_reservation_id returning * into v;
  return v;
end $$;

revoke execute on all functions in schema reservation_private from public, anon, authenticated;
revoke execute on function public.cancel_reservation(bigint, text),
  public.create_request(jsonb, timestamptz, timestamptz, text, uuid),
  public.change_request_status(bigint, public.reservation_status, text) from public, anon;
grant execute on function public.cancel_reservation(bigint, text),
  public.create_request(jsonb, timestamptz, timestamptz, text, uuid),
  public.change_request_status(bigint, public.reservation_status, text) to authenticated;

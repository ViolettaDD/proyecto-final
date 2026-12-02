-- Carril C (reservas). Spec 03 §5, migración 4 de 4: vistas para B (Solicitudes, Hoy) y vencimientos.

-- Conflicto para el admin. Definer porque la vista es security_invoker y el esquema interno está cerrado.
create or replace function public.request_conflict(p_reservation_id bigint)
returns bigint language plpgsql stable security definer set search_path = ''
as $$
begin
  if not coalesce(public.is_admin(), false) then return null; end if;   -- el estudiante no ve la marca (RN-36)
  return reservation_private.first_conflict(p_reservation_id, true);
end $$;
revoke execute on function public.request_conflict(bigint) from public, anon;
grant execute on function public.request_conflict(bigint) to authenticated;

-- Las vistas no guardan datos: se rehacen para que tomen las columnas nuevas de reservations.
drop view if exists public.v_today_reservations;
drop view if exists public.v_admin_requests;

-- Artículos con foto. Respeta la RLS de reservation_items: cada quien ve los suyos, el admin todos.
create or replace view public.v_reservation_items with (security_invoker = true) as
select i.id, i.reservation_id,
  case when i.asset_id is not null then 'asset' when i.stock_item_id is not null then 'stock_item' else k.kind end as kind,
  i.asset_id, i.stock_item_id, i.kit_id, i.quantity, i.item_name as name, i.unit_label, i.starts_at, i.ends_at,
  coalesce(k.image_url, (select f.url from public.product_images f
    where f.product_id = coalesce(a.product_id, s.product_id)
    order by f.is_primary desc, f.sort_order, f.id limit 1)) as image_url
from public.reservation_items i
left join public.assets a on a.id = i.asset_id
left join public.stock_items s on s.id = i.stock_item_id
left join public.kits k on k.id = i.kit_id;

-- Solicitudes (B). Solo admin. Orden sugerido: created_at (RN-11).
create or replace view public.v_admin_requests with (security_invoker = true) as
select r.*, p.full_name, p.email, n.note as admin_note,
  c.conflict_id is not null as has_conflict, c.conflict_id as conflicts_with,
  (select o.code from public.reservations o where o.id = c.conflict_id) as conflicts_with_code,
  (select coalesce(sum(i.quantity), 0)::integer from public.reservation_items i where i.reservation_id = r.id) as items_count,
  (select coalesce(jsonb_agg(to_jsonb(v) order by v.id), '[]'::jsonb) from public.v_reservation_items v
    where v.reservation_id = r.id) as items
from public.reservations r
join public.profiles p on p.id = r.profile_id
left join public.reservation_admin_notes n on n.reservation_id = r.id
left join lateral (select case when r.status = 'pending' then public.request_conflict(r.id) end as conflict_id) c on true
where (select public.is_admin());

-- Hoy (B): lo que se retira o se devuelve hoy en Guayaquil, y todo lo atrasado.
create or replace view public.v_today_reservations with (security_invoker = true) as
select v.*,
  (v.starts_at at time zone 'America/Guayaquil')::date = (now() at time zone 'America/Guayaquil')::date as picks_up_today,
  (v.ends_at at time zone 'America/Guayaquil')::date = (now() at time zone 'America/Guayaquil')::date as returns_today
from public.v_admin_requests v
where v.status = 'overdue'
  or (v.status in ('approved', 'in_progress', 'completed', 'not_picked_up')
      and (now() at time zone 'America/Guayaquil')::date
          in ((v.starts_at at time zone 'America/Guayaquil')::date, (v.ends_at at time zone 'America/Guayaquil')::date));

revoke all on public.v_reservation_items, public.v_admin_requests, public.v_today_reservations from anon, authenticated;
grant select on public.v_reservation_items, public.v_admin_requests, public.v_today_reservations to authenticated;

-- ---------- Vencimientos (RN-20, RN-35) ----------
-- [PROVISIONAL] Una solicitud En espera cuyo inicio ya pasó se queda En espera: el PRD no dice qué hacer.
create or replace function public.mark_expired()
returns void language plpgsql security definer set search_path = ''
as $$
begin
  update public.reservations r set status = 'not_picked_up', status_changed_at = now()
  from public.reservation_settings s
  where r.status = 'approved' and now() > r.starts_at + make_interval(mins => s.pickup_tolerance_minutes);
  update public.reservations r set status = 'overdue', status_changed_at = now()
  where r.status = 'in_progress' and now() > r.ends_at;
end $$;
revoke execute on function public.mark_expired() from public, anon, authenticated;   -- solo pg_cron

do $$
begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    perform cron.schedule('reservas_mark_expired', '*/5 * * * *', 'select public.mark_expired()');
  else
    raise notice 'pg_cron no está activo: actívalo (Database > Extensions) y vuelve a correr este bloque.';
  end if;
end $$;

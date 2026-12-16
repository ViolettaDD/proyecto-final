-- Carril C (spec 03 §4, CA-10; P-44): reservation_events también guarda cuando el admin cambia los artículos
-- (kind = 'items_changed', lo escribe admin_update_reservation_items de B), y el estudiante lee los eventos de
-- SUS reservas para la campana. Nadie lee changed_by por la API: el estudiante no ve qué admin hizo el cambio.

alter table public.reservation_events
  add column if not exists kind text not null default 'status';
alter table public.reservation_events drop constraint if exists reservation_events_kind;
alter table public.reservation_events
  add constraint reservation_events_kind check (kind in ('status', 'items_changed'));

drop policy if exists reservation_events_select on public.reservation_events;
create policy reservation_events_select on public.reservation_events for select to authenticated
  using (
    (select public.is_admin())
    or exists (select 1 from public.reservations r
               where r.id = reservation_events.reservation_id and r.profile_id = (select auth.uid()))
  );

revoke select on public.reservation_events from authenticated;
grant select (id, reservation_id, from_status, to_status, kind, changed_at) on public.reservation_events to authenticated;

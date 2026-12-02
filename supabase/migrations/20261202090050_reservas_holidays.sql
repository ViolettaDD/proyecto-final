-- Carril C (reservas). Spec 03: feriados nacionales. Pedido por Ariana el 2 dic 2026 (P-35).
-- Va antes de 20261202090100 porque la disponibilidad los consulta.
-- En un feriado no se puede retirar ni devolver. Una reserva sí puede pasar por encima (P-35, RN-07).
-- También aplica a las computadoras [PROVISIONAL: RN-16 no habla de feriados].

create table if not exists public.holidays (
  day     date primary key,        -- el día que de verdad se descansa, ya con el traslado aplicado
  name_es text not null check (btrim(name_es) <> ''),
  name_en text not null check (btrim(name_en) <> '')
);
comment on table public.holidays is 'Carril C. Días sin retiro ni devolución. El admin puede agregar o quitar (feriados locales, recesos).';

alter table public.holidays enable row level security;
revoke all on public.holidays from anon, authenticated;
grant select on public.holidays to anon, authenticated;
grant insert, update, delete on public.holidays to authenticated;

drop policy if exists holidays_select on public.holidays;
create policy holidays_select on public.holidays for select to anon, authenticated using (true);
drop policy if exists holidays_write_admin on public.holidays;
create policy holidays_write_admin on public.holidays for all to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

-- Calendario 2026–2030 del Viceministerio de Turismo, según Expreso (1 sep 2025); 2027 contrastado con
-- Primicias y Vistazo (6 nov 2026). 2028 sale de una sola fuente: revisarlo contra el documento oficial.
-- Al llegar a 2029 hay que agregar sus feriados. Si se vuelve a correr, no pisa lo que el admin cambió,
-- pero sí repone un feriado de esta lista que se haya borrado.
insert into public.holidays (day, name_es, name_en) values
  ('2026-12-25', 'Navidad', 'Christmas Day'),
  ('2027-01-01', 'Año Nuevo', 'New Year''s Day'),
  ('2027-02-08', 'Carnaval', 'Carnival'),
  ('2027-02-09', 'Carnaval', 'Carnival'),
  ('2027-03-26', 'Viernes Santo', 'Good Friday'),
  ('2027-04-30', 'Día del Trabajo', 'Labor Day'),
  ('2027-05-24', 'Batalla de Pichincha', 'Battle of Pichincha'),
  ('2027-08-09', 'Primer Grito de Independencia', 'First Cry of Independence'),
  ('2027-10-08', 'Independencia de Guayaquil', 'Independence of Guayaquil'),
  ('2027-11-01', 'Día de los Difuntos', 'All Souls'' Day'),
  ('2027-11-02', 'Independencia de Cuenca', 'Independence of Cuenca'),
  ('2027-12-25', 'Navidad', 'Christmas Day'),
  ('2028-01-01', 'Año Nuevo', 'New Year''s Day'),
  ('2028-02-28', 'Carnaval', 'Carnival'),
  ('2028-02-29', 'Carnaval', 'Carnival'),
  ('2028-04-14', 'Viernes Santo', 'Good Friday'),
  ('2028-05-01', 'Día del Trabajo', 'Labor Day'),
  ('2028-05-26', 'Batalla de Pichincha', 'Battle of Pichincha'),
  ('2028-08-11', 'Primer Grito de Independencia', 'First Cry of Independence'),
  ('2028-10-09', 'Independencia de Guayaquil', 'Independence of Guayaquil'),
  ('2028-11-02', 'Día de los Difuntos', 'All Souls'' Day'),
  ('2028-11-03', 'Independencia de Cuenca', 'Independence of Cuenca'),
  ('2028-12-25', 'Navidad', 'Christmas Day')
on conflict (day) do nothing;

-- true si el retiro o la devolución caen en feriado (hora de Guayaquil).
create or replace function public.touches_holiday(p_starts_at timestamptz, p_ends_at timestamptz)
returns boolean language sql stable security invoker set search_path = ''
as $$
  select exists (
    select 1 from public.holidays h
    where h.day in ((p_starts_at at time zone 'America/Guayaquil')::date, (p_ends_at at time zone 'America/Guayaquil')::date)
  )
$$;
grant execute on function public.touches_holiday(timestamptz, timestamptz) to anon, authenticated;

-- Carril B (catálogo). Spec 02 §5, migración 2 de 4.
-- Espacios sin tabla nueva: un espacio es un kit con kind = 'space' y una capacidad (DESIGN.md §7:
-- "Los espacios muestran la capacidad en vez de las unidades"). Para C, un espacio se reserva como un kit.
-- Computadoras (RN-16): equipos que se pueden reservar fuera del horario laboral.
-- Qué filas se marcan lo dice supabase/seeds/02_catalogo.sql.

alter table public.kits add column if not exists kind text not null default 'kit';
alter table public.kits add column if not exists capacity integer;

alter table public.kits drop constraint if exists kits_kind_check;
alter table public.kits add constraint kits_kind_check check (kind in ('kit', 'space'));

alter table public.kits drop constraint if exists kits_capacity_check;
alter table public.kits add constraint kits_capacity_check check (capacity is null or capacity > 0);

alter table public.products add column if not exists after_hours_allowed boolean not null default false;

comment on column public.kits.kind is 'Spec 02: kit (grupo de piezas, P-18) o space (espacio: estudio de TV, podcast, H104).';
comment on column public.kits.capacity is 'Spec 02: personas que caben en un espacio. Null en los kits.';
comment on column public.products.after_hours_allowed is 'RN-16: true en computadoras; se pueden reservar fuera de 08:30–17:00 y fuera de días laborables.';

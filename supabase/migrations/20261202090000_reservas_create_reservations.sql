-- Carril C (reservas). Spec 03 §5, migración 1 de 4: tablas, RLS y auditoría.
-- Solo crea objetos nuevos: no modifica ni borra nada de los carriles A y B.
-- Requiere: 20261130000100 (enums), el contrato de A (profiles, is_admin, is_blocked, block_student)
-- y las migraciones 20261201120000–20261201120300 de B.

do $$
begin
  if to_regclass('public.profiles') is null or to_regprocedure('public.is_admin()') is null
     or to_regprocedure('public.is_blocked(uuid)') is null then
    raise exception 'Falta aplicar el contrato del carril A (specs/01-acceso-y-cuentas/borradores/01_acceso_contrato.sql).';
  end if;
  if to_regprocedure('public.is_schedule_allowed(bigint,timestamptz,timestamptz)') is null
     or to_regprocedure('public.kit_parts(bigint)') is null then
    raise exception 'Faltan las migraciones del carril B (20261201120000 a 20261201120300).';
  end if;
end $$;

-- ---------- Reglas configurables ----------
create table if not exists public.reservation_settings (
  id                       boolean primary key default true check (id),  -- una sola fila
  -- [PROVISIONAL] 30 min de preparación ENTRE dos reservas de la misma unidad: se suma al final de cada una.
  -- El PRD no lo recoge; hay que validarlo con el cliente. Con 0 se apaga.
  preparation_minutes      integer not null default 30 check (preparation_minutes between 0 and 1440),
  cancel_min_minutes       integer not null default 60 check (cancel_min_minutes >= 0),       -- RN-19
  pickup_tolerance_minutes integer not null default 30 check (pickup_tolerance_minutes >= 0)  -- RN-20, P-10
);
insert into public.reservation_settings (id) values (true) on conflict (id) do nothing;

-- ---------- Reservas ----------
create sequence if not exists public.reservation_code_seq as integer start with 10000 minvalue 10000;

create table if not exists public.reservations (
  id                bigint generated always as identity primary key,
  code              integer not null unique default nextval('public.reservation_code_seq'),  -- "#R-10458"
  profile_id        uuid not null references public.profiles (id),
  status            public.reservation_status not null default 'pending',
  starts_at         timestamptz not null,
  ends_at           timestamptz not null,
  student_note      varchar(280),                  -- nota externa (P-12)
  request_key       uuid,                          -- evita solicitudes dobles por doble toque
  created_at        timestamptz not null default now(),   -- prioridad: RN-11
  status_changed_at timestamptz not null default now(),
  approved_at       timestamptz,
  approved_by       uuid references auth.users (id) on delete set null,
  picked_up_at      timestamptz,
  returned_at       timestamptz,
  cancelled_by      text check (cancelled_by in ('student', 'admin')),
  constraint reservations_dates check (ends_at > starts_at),
  constraint reservations_request_key unique (profile_id, request_key)
);
-- Por qué canceló el estudiante. Aparte, por si la tabla se creó con una versión anterior de este archivo.
alter table public.reservations add column if not exists cancel_reason varchar(280);
alter sequence public.reservation_code_seq owned by public.reservations.code;
create index if not exists reservations_profile_idx on public.reservations (profile_id, starts_at desc);
create index if not exists reservations_status_idx  on public.reservations (status, starts_at, ends_at);

create table if not exists public.reservation_items (
  id             bigint generated always as identity primary key,
  reservation_id bigint not null references public.reservations (id) on delete cascade,
  asset_id       bigint references public.assets (id),
  stock_item_id  bigint references public.stock_items (id),
  kit_id         bigint references public.kits (id),        -- kit o espacio (kits.kind)
  quantity       integer not null default 1 check (quantity > 0),
  starts_at      timestamptz not null,
  ends_at        timestamptz not null,
  item_name      text not null,      -- foto del nombre al solicitar: el historial no cambia si se renombra
  unit_label     text,               -- "2" en "Unidad: 2"
  constraint reservation_items_one_target check (num_nonnulls(asset_id, stock_item_id, kit_id) = 1),
  constraint reservation_items_single_qty check (stock_item_id is not null or quantity = 1)
);
create index if not exists reservation_items_reservation_idx on public.reservation_items (reservation_id);

-- Nota interna (P-12) en tabla aparte: RLS filtra filas, no columnas. Así el estudiante no la puede leer.
create table if not exists public.reservation_admin_notes (
  reservation_id bigint primary key references public.reservations (id) on delete cascade,
  note           text not null,
  updated_by     uuid references auth.users (id) on delete set null,
  updated_at     timestamptz not null default now()
);

create table if not exists public.reservation_events (
  id             bigint generated always as identity primary key,
  reservation_id bigint not null references public.reservations (id) on delete cascade,
  from_status    public.reservation_status,
  to_status      public.reservation_status not null,
  changed_by     uuid,
  changed_at     timestamptz not null default now()
);
create index if not exists reservation_events_reservation_idx on public.reservation_events (reservation_id);

-- El carrito no aparta inventario (P-07) y nunca se vacía solo (RN-08).
create table if not exists public.carts (
  profile_id   uuid primary key references public.profiles (id) on delete cascade,
  items        jsonb not null default '[]'::jsonb check (jsonb_typeof(items) = 'array'),
  starts_at    timestamptz,
  ends_at      timestamptz,
  student_note varchar(280),
  updated_at   timestamptz not null default now()
);

-- ---------- Historial de estados ----------
create or replace function public.log_reservation_status()
returns trigger language plpgsql security definer set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    insert into public.reservation_events (reservation_id, from_status, to_status, changed_by)
    values (new.id, null, new.status, auth.uid());
  elsif new.status is distinct from old.status then
    insert into public.reservation_events (reservation_id, from_status, to_status, changed_by)
    values (new.id, old.status, new.status, auth.uid());
  end if;
  return null;
end $$;
revoke execute on function public.log_reservation_status() from public, anon, authenticated;

drop trigger if exists reservations_log_status on public.reservations;
create trigger reservations_log_status after insert or update of status on public.reservations
  for each row execute function public.log_reservation_status();

-- ---------- RLS: leer con permisos; escribir solo por funciones ----------
alter table public.reservation_settings    enable row level security;
alter table public.reservations            enable row level security;
alter table public.reservation_items       enable row level security;
alter table public.reservation_admin_notes enable row level security;
alter table public.reservation_events      enable row level security;
alter table public.carts                   enable row level security;

revoke all on public.reservation_settings, public.reservations, public.reservation_items,
  public.reservation_admin_notes, public.reservation_events, public.carts from anon, authenticated;
revoke all on sequence public.reservation_code_seq from anon, authenticated;
grant select on public.reservation_settings, public.reservations, public.reservation_items,
  public.reservation_admin_notes, public.reservation_events to authenticated;
grant update (preparation_minutes, cancel_min_minutes, pickup_tolerance_minutes)
  on public.reservation_settings to authenticated;
grant select, insert, update on public.carts to authenticated;

drop policy if exists reservation_settings_select on public.reservation_settings;
create policy reservation_settings_select on public.reservation_settings for select to authenticated using (true);
drop policy if exists reservation_settings_update_admin on public.reservation_settings;
create policy reservation_settings_update_admin on public.reservation_settings for update to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

drop policy if exists reservations_select on public.reservations;
create policy reservations_select on public.reservations for select to authenticated
  using (profile_id = (select auth.uid()) or (select public.is_admin()));

drop policy if exists reservation_items_select on public.reservation_items;
create policy reservation_items_select on public.reservation_items for select to authenticated
  using (exists (select 1 from public.reservations r where r.id = reservation_id));  -- hereda la RLS de reservations

drop policy if exists reservation_admin_notes_select on public.reservation_admin_notes;
create policy reservation_admin_notes_select on public.reservation_admin_notes for select to authenticated
  using ((select public.is_admin()));
drop policy if exists reservation_events_select on public.reservation_events;
create policy reservation_events_select on public.reservation_events for select to authenticated
  using ((select public.is_admin()));

drop policy if exists carts_select on public.carts;
create policy carts_select on public.carts for select to authenticated
  using (profile_id = (select auth.uid()) or (select public.is_admin()));
drop policy if exists carts_insert on public.carts;
create policy carts_insert on public.carts for insert to authenticated with check (profile_id = (select auth.uid()));
drop policy if exists carts_update on public.carts;
create policy carts_update on public.carts for update to authenticated   -- RN-21: el admin puede cambiar cualquier carrito
  using (profile_id = (select auth.uid()) or (select public.is_admin()))
  with check (profile_id = (select auth.uid()) or (select public.is_admin()));

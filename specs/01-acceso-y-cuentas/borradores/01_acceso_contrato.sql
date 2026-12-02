-- =====================================================================================
-- Carril A — contrato para B y C: profiles, authorized_emails, is_admin(), is_blocked(),
-- block_student(), unblock_student() y RLS.
--
-- ⚠ BORRADOR SIN APLICAR. Lo pega la DUEÑA DEL PROYECTO en Supabase > SQL Editor, de una vez,
--   después de avisar en el grupo (AGENTS.md, regla anti-choque 5).
--   Orden: 1) supabase/migrations/20261130000100_base_shared_enums.sql  2) este archivo
--          3) 02_backfill_usuarios_existentes.sql (si ya corrieron scripts/crear-usuarios-demo.mjs).
-- Al aprobarse la spec se copia como supabase/migrations/<ts>_acceso_create_profiles.sql.
-- Convención (DE-14, confirmada el 1 dic): todo en inglés; valores de los enums compartidos.
-- =====================================================================================

-- ---------- 0. Requisito: enums compartidos ----------
do $$
begin
  if to_regtype('public.user_role') is null or to_regtype('public.account_status') is null then
    raise exception 'Falta aplicar primero 20261130000100_base_shared_enums.sql (user_role, account_status).';
  end if;
end $$;

-- ---------- 1. profiles: una fila por cuenta (id = auth.users.id) ----------
create table if not exists public.profiles (
  id             uuid primary key references auth.users (id) on delete cascade,
  email          text not null unique check (email = lower(email)),
  full_name      text not null check (btrim(full_name) <> ''),
  student_code   text,                                    -- opcional [CB]
  role           public.user_role not null default 'student',          -- ESPEJO de app_metadata.role
  account_status public.account_status not null default 'active',      -- RN-37
  blocked_until  timestamptz,                             -- RN-22/23: siempre con fecha final
  block_reason   text check (block_reason in ('late_return', 'damage')),
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now(),
  constraint profiles_blocked_has_date
    check ((account_status = 'blocked') = (blocked_until is not null and block_reason is not null))
);
comment on table  public.profiles is 'Carril A. Rol: la verdad está en auth.users.app_metadata.role (lo escribe solo la service_role); profiles.role es un espejo para listar y filtrar.';
comment on column public.profiles.blocked_until is 'Fin del bloqueo. Pasada esta fecha el bloqueo ya no aplica aunque account_status siga en blocked (ver effective_status).';

-- ---------- 2. authorized_emails: quién puede recibir acceso (RN-02) ----------
create table if not exists public.authorized_emails (
  email      text primary key check (email = lower(email)),
  role       public.user_role not null default 'student',
  created_by uuid references auth.users (id),
  created_at timestamptz not null default now()
);
comment on table public.authorized_emails is 'Carril A. Solo estos correos reciben enlace o código de acceso. La llena la Edge Function crear-estudiante.';

-- ---------- 3. is_admin(): lee el rol del JWT ----------
-- Por qué del JWT y no de profiles:
--  * No consulta tablas: se puede usar en las políticas de profiles sin recursión de RLS y es barata
--    en todas las políticas de B y C.
--  * app_metadata solo la escribe la service_role (Edge Function crear-estudiante / script demo):
--    un usuario no puede subirse a admin editando su perfil.
--  * Costo: un cambio de rol se nota al renovarse el token (≤ 1 h, expiración del JWT). Aceptable:
--    los cambios de rol son raros; la baja además bloquea por profiles (is_blocked) al instante.
create or replace function public.is_admin()
returns boolean
language sql stable
set search_path = ''
as $$
  select coalesce((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin', false)
$$;
comment on function public.is_admin() is 'Carril A. true si el JWT trae app_metadata.role = admin. Úsenla en TODAS las políticas RLS.';

-- ---------- 4. Estado efectivo (un bloqueo vencido ya no cuenta, aunque no haya corrido el cron) ----------
-- Se puede pedir desde supabase-js como columna calculada: .select('*, effective_status')
create or replace function public.effective_status(p public.profiles)
returns public.account_status
language sql stable
set search_path = ''
as $$
  select case
    when p.account_status = 'blocked' and p.blocked_until <= now() then 'active'::public.account_status
    else p.account_status
  end
$$;

-- ---------- 5. is_blocked(): C lo usa para impedir crear solicitudes (RN-22, P-24) ----------
-- true  = no puede enviar solicitudes: bloqueo vigente, dada de baja (RN-04) o sin perfil.
-- false = cuenta activa (o bloqueo ya vencido).
-- Un estudiante bloqueado SÍ entra y ve su historial (P-24): esto no se usa para el login.
-- Solo se puede preguntar por uno mismo, salvo el admin (no revela el estado de otras cuentas).
create or replace function public.is_blocked(p_user_id uuid)
returns boolean
language plpgsql stable security definer
set search_path = ''
as $$
declare
  v_status public.account_status;
begin
  if p_user_id is distinct from auth.uid() and not public.is_admin() then
    raise exception using message = 'acceso.not_allowed';
  end if;
  select public.effective_status(p) into v_status from public.profiles p where p.id = p_user_id;
  return v_status is distinct from 'active';   -- sin perfil → bloqueado (falla cerrado)
end $$;
comment on function public.is_blocked(uuid) is 'Carril A. true si NO puede crear solicitudes (bloqueo vigente, baja o sin perfil). RN-04, RN-22, P-24.';

-- ---------- 6. Bloquear y desbloquear (RN-22, RN-23, P-38) ----------
-- 14 días desde ahora; si ya estaba bloqueado, se queda la fecha más lejana.
-- La llama C al registrar una devolución atrasada y el admin al registrar un daño.
create or replace function public.block_student(
  p_user_id        uuid,
  p_reason         text,                 -- 'late_return' | 'damage'
  p_reservation_id bigint default null   -- para el historial de bloqueos (después)
) returns public.profiles
language plpgsql security definer
set search_path = ''
as $$
declare
  v public.profiles;
begin
  if not public.is_admin() then raise exception using message = 'acceso.not_allowed'; end if;
  if p_reason is null or p_reason not in ('late_return', 'damage') then
    raise exception using message = 'acceso.invalid_reason';
  end if;

  update public.profiles p set
    account_status = 'blocked',
    blocked_until  = greatest(coalesce(case when p.account_status = 'blocked' then p.blocked_until end, now()),
                              now() + interval '14 days'),     -- [PROVISIONAL P-38] 14 días, D-17
    block_reason   = p_reason,
    updated_at     = now()
  where p.id = p_user_id and p.account_status <> 'deactivated'
    and p.role = 'student'                          -- solo estudiantes (no a otro admin ni a uno mismo)
  returning * into v;

  if not found then raise exception using message = 'acceso.not_found'; end if;
  return v;
end $$;

create or replace function public.unblock_student(p_user_id uuid)
returns public.profiles
language plpgsql security definer
set search_path = ''
as $$
declare
  v public.profiles;
begin
  if not public.is_admin() then raise exception using message = 'acceso.not_allowed'; end if;
  update public.profiles p set
    account_status = 'active', blocked_until = null, block_reason = null, updated_at = now()
  where p.id = p_user_id and p.account_status = 'blocked'
  returning * into v;
  if not found then raise exception using message = 'acceso.not_found'; end if;
  return v;
end $$;

-- ---------- 7. RLS ----------
alter table public.profiles          enable row level security;
alter table public.authorized_emails enable row level security;

revoke all on public.profiles, public.authorized_emails from anon;

-- profiles: el estudiante ve solo su fila; el admin ve todas.
drop policy if exists profiles_select on public.profiles;
create policy profiles_select on public.profiles for select to authenticated
  using (id = (select auth.uid()) or (select public.is_admin()));

-- Solo el admin cambia perfiles. El estudiante no edita su fila (ni para desbloquearse).
drop policy if exists profiles_update_admin on public.profiles;
create policy profiles_update_admin on public.profiles for update to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

-- Nadie se asciende a sí mismo: role y email NO se pueden cambiar desde el cliente (ni el admin).
-- El rol se cambia solo con la service_role en la Edge Function (app_metadata + espejo).
-- El estado de cuenta tampoco se edita directo: solo block_student/unblock_student (y la baja, con ban,
-- en la Edge Function). Desde el cliente el admin solo corrige nombre y código Banner.
revoke all on public.profiles from authenticated;
grant  select on public.profiles to authenticated;
grant  update (full_name, student_code, updated_at) on public.profiles to authenticated;
-- insert: solo la Edge Function (service_role salta RLS). delete: nunca; la baja es un estado (RN-04).

-- authorized_emails: solo admin lee; escribe solo la Edge Function.
drop policy if exists authorized_emails_select_admin on public.authorized_emails;
create policy authorized_emails_select_admin on public.authorized_emails for select to authenticated
  using ((select public.is_admin()));
revoke all on public.authorized_emails from authenticated;
grant  select on public.authorized_emails to authenticated;

-- ---------- 8. Permisos de funciones ----------
revoke execute on function public.is_blocked(uuid), public.block_student(uuid, text, bigint),
  public.unblock_student(uuid) from public, anon;
grant  execute on function public.is_blocked(uuid), public.block_student(uuid, text, bigint),
  public.unblock_student(uuid) to authenticated;
grant  execute on function public.is_admin() to anon, authenticated;   -- anon → siempre false
grant  execute on function public.effective_status(public.profiles) to authenticated;

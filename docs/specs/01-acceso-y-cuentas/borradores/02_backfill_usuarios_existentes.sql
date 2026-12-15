-- =====================================================================================
-- Carril A — crea profiles y authorized_emails para usuarios que YA existen en auth.users
-- (p. ej. los de scripts/crear-usuarios-demo.mjs). ⚠ BORRADOR SIN APLICAR.
-- Se pega en el SQL Editor DESPUÉS de 01_acceso_contrato.sql. Idempotente: se puede correr de nuevo.
-- =====================================================================================

insert into public.profiles (id, email, full_name, role)
select u.id,
       lower(u.email),
       coalesce(nullif(btrim(u.raw_user_meta_data ->> 'full_name'), ''), split_part(u.email, '@', 1)),
       case when u.raw_app_meta_data ->> 'role' = 'admin' then 'admin' else 'student' end::public.user_role
from auth.users u
where u.email is not null
on conflict (id) do nothing;

insert into public.authorized_emails (email, role)
select p.email, p.role from public.profiles p
on conflict (email) do nothing;

-- Verificación: deben coincidir rol del JWT (app_metadata) y espejo.
select p.email, p.role as espejo, u.raw_app_meta_data ->> 'role' as rol_jwt, p.account_status
from public.profiles p join auth.users u on u.id = p.id
order by p.email;

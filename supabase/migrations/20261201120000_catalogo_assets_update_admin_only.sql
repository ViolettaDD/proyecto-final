-- Carril B (catálogo). Spec 02 §5, migración 1 de 4.
-- RLS de assets: solo un administrador puede cambiar una unidad (RN-24, RN-25, RN-38).
-- Antes, la política "usuarios autenticados editan" dejaba a CUALQUIER usuario con sesión
-- editar unidades (riesgo anotado en docs/decisiones.md).
-- La lectura pública ("lectura publica", select para anon y authenticated) no cambia.
--
-- ⚠ Depende de public.is_admin(), que existe en la base alojada pero NO tiene migración en el repo
--   (la aplicó el carril A directo en la base). En una base nueva, esta migración falla hasta que
--   A suba la suya. Ver docs/arquitectura.md, "Carril B".

drop policy if exists "usuarios autenticados editan" on public.assets;
drop policy if exists assets_update_admin on public.assets;

create policy assets_update_admin on public.assets
  for update
  to authenticated
  -- [PROVISIONAL PR-04] is_admin() la aplicó el carril A directo en la base (no hay migración en el repo); quitar la rama de app_metadata cuando A suba su migración
  using (
    coalesce((select public.is_admin()), false)
    or coalesce(((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin', false)
  )
  with check (
    coalesce((select public.is_admin()), false)
    or coalesce(((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin', false)
  );

comment on policy assets_update_admin on public.assets is
  'Spec 02. Solo admin cambia unidades: is_admin() (carril A, sin migración en el repo) o app_metadata.role = admin [PROVISIONAL PR-04].';

-- Carril B (catálogo). Spec 02 §5, migración 1 de 4.
-- RLS de assets: solo un administrador puede cambiar una unidad (RN-24, RN-25, RN-38).
-- Antes, la política "usuarios autenticados editan" dejaba a CUALQUIER usuario con sesión
-- editar unidades (riesgo anotado en docs/decisiones.md).
-- La lectura pública ("lectura publica", select para anon y authenticated) no cambia.

drop policy if exists "usuarios autenticados editan" on public.assets;
drop policy if exists assets_update_admin on public.assets;

create policy assets_update_admin on public.assets
  for update
  to authenticated
  -- [PROVISIONAL PR-04] reemplazar por is_admin() cuando el carril A la publique
  using (coalesce(((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin', false))
  with check (coalesce(((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin', false));

comment on policy assets_update_admin on public.assets is
  'Spec 02. Solo admin cambia unidades. [PROVISIONAL PR-04] app_metadata.role hasta que exista is_admin() del carril A en el repo.';

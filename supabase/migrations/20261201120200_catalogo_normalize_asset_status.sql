-- Carril B (catálogo). Spec 02 §5, migración 3 de 4.
-- assets.status pasa de valores en español ('disponible', 'mantenimiento', 'baja') a los valores
-- en inglés de unit_status (RN-25, RN-38), pero SIGUE SIENDO text con un CHECK.
-- [PROVISIONAL] pasar al enum unit_status cuando se aplique la migración base
-- (20261130000100_base_shared_enums.sql); hoy no dependemos de ella.
-- Mapeo (resultados de la base del 1 dic 2026: 100 unidades, todas 'disponible'):
--   disponible → available · mantenimiento → maintenance · baja → damaged (0 filas hoy)
-- Las vistas dependen de assets.status: se borran y se recrean en esta misma migración,
-- con security_invoker = true para que respeten la RLS de quien consulta.

drop view if exists public.v_catalogo;
drop view if exists public.v_kits;

alter table public.assets drop constraint if exists assets_status_check;

update public.assets
set status = case status
  when 'disponible' then 'available'
  when 'mantenimiento' then 'maintenance'
  when 'baja' then 'damaged'
end
where status in ('disponible', 'mantenimiento', 'baja');

alter table public.assets alter column status set default 'available';
-- Si quedara algún valor no previsto, esto falla y la migración entera se deshace.
alter table public.assets add constraint assets_status_check
  check (status in ('available', 'occupied', 'maintenance', 'damaged', 'lost'));

-- ---------- v_catalogo: lo que ve el estudiante ----------
-- Solo lo publicado (published_on_web) y nunca unidades damaged/lost (RN-24).
-- serialized_units mantiene su sentido de antes: unidades disponibles (ahora solo publicadas).
-- images: máximo 2 fotos (RN-26), la principal primero.
create view public.v_catalogo with (security_invoker = true) as
select
  p.id,
  p.name,
  p.slug,
  p.description,
  p.category_id,
  c.name as category,
  p.vendor,
  p.model_number,
  p.after_hours_allowed,
  (select count(*) from public.assets a
    where a.product_id = p.id and a.published_on_web and a.status = 'available')::integer as serialized_units,
  (select count(*) from public.assets a
    where a.product_id = p.id and a.published_on_web and a.status = 'maintenance')::integer as maintenance_units,
  (select count(*) from public.assets a
    where a.product_id = p.id and a.published_on_web
      and a.status in ('available', 'occupied', 'maintenance'))::integer as total_units,
  coalesce((select sum(s.quantity) from public.stock_items s
    where s.product_id = p.id and s.published_on_web), 0)::integer as stock_units,
  (select i.url from public.product_images i
    where i.product_id = p.id
    order by i.is_primary desc, i.sort_order, i.id
    limit 1) as image_url,
  coalesce((select jsonb_agg(f.url order by f.orden)
    from (select i.url, row_number() over (order by i.is_primary desc, i.sort_order, i.id) as orden
          from public.product_images i where i.product_id = p.id) f
    where f.orden <= 2), '[]'::jsonb) as images
from public.products p
left join public.categories c on c.id = p.category_id
where exists (select 1 from public.assets a
               where a.product_id = p.id and a.published_on_web
                 and a.status in ('available', 'occupied', 'maintenance'))
   or exists (select 1 from public.stock_items s
               where s.product_id = p.id and s.published_on_web);

-- ---------- v_kits: kits y espacios publicados ----------
-- is_available (P-18): libre solo si todas sus piezas lo están, según el estado ACTUAL.
-- La disponibilidad por franja la calcula C en search_availability.
-- Las piezas de un kit cuentan aunque la unidad suelta no esté publicada (se prestan con el kit).
-- Un espacio sin piezas queda libre.
create view public.v_kits with (security_invoker = true) as
select
  k.id,
  k.name,
  k.slug,
  k.description,
  k.image_url,
  k.available_count,
  k.kind,
  k.capacity,
  coalesce((select sum(kq.quantity) from public.kit_items kq where kq.kit_id = k.id), 0)::integer as parts_count,
  not exists (
    select 1 from public.kit_items kp
    where kp.kit_id = k.id
      and (
        (kp.asset_id is not null and not exists (
          select 1 from public.assets a where a.id = kp.asset_id and a.status = 'available'))
        or (kp.asset_id is null and kp.quantity > (
          (select count(*) from public.assets a where a.product_id = kp.product_id and a.status = 'available')
          + coalesce((select sum(s.quantity) from public.stock_items s where s.product_id = kp.product_id), 0)))
      )
  ) as is_available,
  coalesce(
    jsonb_agg(jsonb_build_object('product_id', ki.product_id, 'product', p.name, 'asset_id', ki.asset_id, 'quantity', ki.quantity)
      order by p.name) filter (where ki.id is not null),
    '[]'::jsonb) as items
from public.kits k
left join public.kit_items ki on ki.kit_id = k.id
left join public.products p on p.id = ki.product_id
where k.published_on_web
group by k.id;

grant select on public.v_catalogo, public.v_kits to anon, authenticated;

comment on view public.v_catalogo is 'Spec 02. Equipos visibles para el estudiante (publicados, sin damaged/lost). Máx. 2 fotos en images.';
comment on view public.v_kits is 'Spec 02. Kits y espacios publicados. is_available = todas sus piezas libres ahora (P-18).';

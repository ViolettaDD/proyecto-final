-- Carril B (catálogo). Spec 02d (H-E2-08, D-47, DE-25): agregar y quitar equipos y unidades desde Inventario.
-- No crea tablas ni cambia el esquema de C: solo lee reservations y reservation_items para no borrar ni dejar
-- sin cantidad algo reservado. Todo pasa por funciones de admin (security definer); las tablas siguen sin
-- políticas de insert ni delete para la página.
-- Errores: message = 'catalogo.<codigo>'; el frontend los traduce (catalogo:inventario.errores.<codigo>).

create or replace function public.admin_create_product(p_name text, p_category_id bigint, p_units integer, p_quantity integer)
returns bigint language plpgsql security definer set search_path = ''
as $$
declare
  v_nombre text := btrim(coalesce(p_name, ''));
  v_id     bigint;
begin
  if not coalesce(public.is_admin(), false) then raise exception using message = 'catalogo.not_allowed'; end if;
  if v_nombre = '' or char_length(v_nombre) > 120 then raise exception using message = 'catalogo.invalid_name'; end if;
  if exists (select 1 from public.products p where lower(btrim(p.name)) = lower(v_nombre)) then
    raise exception using message = 'catalogo.duplicate_name';
  end if;
  if p_category_id is not null and not exists (select 1 from public.categories c where c.id = p_category_id) then
    raise exception using message = 'catalogo.invalid_category';
  end if;
  -- [PROVISIONAL DE-25] o unidades numeradas (1 a 50) o cantidad sin número (1 a 999), nunca las dos.
  if (p_units is null) = (p_quantity is null)
     or (p_units is not null and p_units not between 1 and 50)
     or (p_quantity is not null and p_quantity not between 1 and 999) then
    raise exception using message = 'catalogo.invalid_amount';
  end if;

  insert into public.products (name, slug, category_id) values (v_nombre, 'nuevo', p_category_id) returning id into v_id;
  update public.products
  set slug = coalesce(nullif(btrim(regexp_replace(lower(v_nombre), '[^a-z0-9]+', '-', 'g'), '-'), ''), 'equipo') || '-' || v_id
  where id = v_id;

  if p_units is not null then
    insert into public.assets (product_id, name, status, published_on_web)
    select v_id, v_nombre || ' #' || n, 'available', true from generate_series(1, p_units) n;
  else
    insert into public.stock_items (product_id, name, quantity, published_on_web) values (v_id, v_nombre, p_quantity, true);
  end if;
  return v_id;
end $$;

create or replace function public.admin_add_units(p_product_id bigint, p_count integer)
returns void language plpgsql security definer set search_path = ''
as $$
declare
  v_nombre text;
  v_ultimo integer;
begin
  if not coalesce(public.is_admin(), false) then raise exception using message = 'catalogo.not_allowed'; end if;
  select p.name into v_nombre from public.products p where p.id = p_product_id for update;
  if not found then raise exception using message = 'catalogo.not_found'; end if;
  if exists (select 1 from public.stock_items s where s.product_id = p_product_id) then
    raise exception using message = 'catalogo.has_stock';
  end if;
  if p_count is null or p_count not between 1 and 50 then raise exception using message = 'catalogo.invalid_amount'; end if;

  -- El número más alto que ya tiene ("FX6 #5" → 5); si ninguna lleva número, cuenta las unidades.
  select greatest(coalesce(max(substring(btrim(a.name) from '#\s*(\d+)$')::integer), 0), count(*)::integer)
  into v_ultimo from public.assets a where a.product_id = p_product_id;

  insert into public.assets (product_id, name, status, published_on_web)
  select p_product_id, btrim(v_nombre) || ' #' || (v_ultimo + n), 'available', true from generate_series(1, p_count) n;
end $$;

create or replace function public.admin_set_stock_quantity(p_stock_item_id bigint, p_quantity integer)
returns void language plpgsql security definer set search_path = ''
as $$
declare
  v_reservado integer;
begin
  if not coalesce(public.is_admin(), false) then raise exception using message = 'catalogo.not_allowed'; end if;
  perform 1 from public.stock_items s where s.id = p_stock_item_id for update;
  if not found then raise exception using message = 'catalogo.not_found'; end if;
  if p_quantity is null or p_quantity not between 0 and 999 then raise exception using message = 'catalogo.invalid_amount'; end if;

  -- Lo reservado: la suma de las reservas que ocupan (P-31) y todavía no terminan o no se devolvieron
  -- (En curso y Atrasada cuentan aunque su devolución ya pasó). Es una cota segura.
  select coalesce(sum(ri.quantity), 0)::integer into v_reservado
  from public.reservation_items ri join public.reservations r on r.id = ri.reservation_id
  where ri.stock_item_id = p_stock_item_id
    and (r.status in ('in_progress', 'overdue') or (r.status = 'approved' and r.ends_at > now()));
  if p_quantity < v_reservado then
    raise exception using message = 'catalogo.in_use', detail = v_reservado::text;
  end if;

  update public.stock_items set quantity = p_quantity where id = p_stock_item_id;
end $$;

create or replace function public.admin_remove_asset(p_asset_id bigint)
returns void language plpgsql security definer set search_path = ''
as $$
begin
  if not coalesce(public.is_admin(), false) then raise exception using message = 'catalogo.not_allowed'; end if;
  perform 1 from public.assets a where a.id = p_asset_id for update;
  if not found then raise exception using message = 'catalogo.not_found'; end if;
  -- Con historial o como pieza de un kit no se borra: se le cambia el estado (RN-24, RN-25, RN-38).
  if exists (select 1 from public.reservation_items ri where ri.asset_id = p_asset_id)
     or exists (select 1 from public.kit_items k where k.asset_id = p_asset_id) then
    raise exception using message = 'catalogo.in_use';
  end if;
  delete from public.assets where id = p_asset_id;
end $$;

create or replace function public.admin_set_product_published(p_product_id bigint, p_published boolean)
returns void language plpgsql security definer set search_path = ''
as $$
begin
  if not coalesce(public.is_admin(), false) then raise exception using message = 'catalogo.not_allowed'; end if;
  if not exists (select 1 from public.products p where p.id = p_product_id) then
    raise exception using message = 'catalogo.not_found';
  end if;
  -- [PROVISIONAL DE-25] Volver a publicar publica todo; una unidad Dañada o Extraviada igual no sale por su estado.
  update public.assets set published_on_web = coalesce(p_published, false) where product_id = p_product_id;
  update public.stock_items set published_on_web = coalesce(p_published, false) where product_id = p_product_id;
end $$;

revoke execute on function public.admin_create_product(text, bigint, integer, integer) from public, anon;
revoke execute on function public.admin_add_units(bigint, integer) from public, anon;
revoke execute on function public.admin_set_stock_quantity(bigint, integer) from public, anon;
revoke execute on function public.admin_remove_asset(bigint) from public, anon;
revoke execute on function public.admin_set_product_published(bigint, boolean) from public, anon;
grant execute on function public.admin_create_product(text, bigint, integer, integer) to authenticated;
grant execute on function public.admin_add_units(bigint, integer) to authenticated;
grant execute on function public.admin_set_stock_quantity(bigint, integer) to authenticated;
grant execute on function public.admin_remove_asset(bigint) to authenticated;
grant execute on function public.admin_set_product_published(bigint, boolean) to authenticated;

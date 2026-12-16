-- Carril B (catálogo). Spec 02e (H-E2-06, D-43, P-18, DE-26): armar y cambiar kits y espacios desde Inventario.
-- No crea tablas ni cambia el esquema de C: solo lee reservation_items para no borrar un kit ya reservado.
-- Todo pasa por funciones de admin (security definer). Errores: message = 'catalogo.<codigo>'.

create or replace function public.admin_create_kit(p_name text, p_kind text, p_capacity integer)
returns bigint language plpgsql security definer set search_path = ''
as $$
declare
  v_nombre text := btrim(coalesce(p_name, ''));
  v_id     bigint;
begin
  if not coalesce(public.is_admin(), false) then raise exception using message = 'catalogo.not_allowed'; end if;
  if v_nombre = '' or char_length(v_nombre) > 120 then raise exception using message = 'catalogo.invalid_name'; end if;
  if exists (select 1 from public.kits k where lower(btrim(k.name)) = lower(v_nombre)) then
    raise exception using message = 'catalogo.duplicate_name';
  end if;
  if p_kind is null or p_kind not in ('kit', 'space') then raise exception using message = 'catalogo.invalid_kind'; end if;
  -- La capacidad (personas) es solo de los espacios, y opcional.
  -- [PROVISIONAL DE-26] capacidad de un espacio: opcional, de 1 a 500 personas.
  if p_capacity is not null and (p_kind <> 'space' or p_capacity not between 1 and 500) then
    raise exception using message = 'catalogo.invalid_amount';
  end if;

  -- DE-26: nace sin publicar; se publica cuando ya tiene sus piezas.
  insert into public.kits (name, slug, kind, capacity, published_on_web)
  values (v_nombre, 'nuevo', p_kind, p_capacity, false) returning id into v_id;
  update public.kits
  set slug = coalesce(nullif(btrim(regexp_replace(lower(v_nombre), '[^a-z0-9]+', '-', 'g'), '-'), ''), 'kit') || '-' || v_id
  where id = v_id;
  return v_id;
end $$;

create or replace function public.admin_rename_kit(p_kit_id bigint, p_name text)
returns void language plpgsql security definer set search_path = ''
as $$
declare
  v_nombre text := btrim(coalesce(p_name, ''));
begin
  if not coalesce(public.is_admin(), false) then raise exception using message = 'catalogo.not_allowed'; end if;
  perform 1 from public.kits k where k.id = p_kit_id for update;
  if not found then raise exception using message = 'catalogo.not_found'; end if;
  if v_nombre = '' or char_length(v_nombre) > 120 then raise exception using message = 'catalogo.invalid_name'; end if;
  if exists (select 1 from public.kits k where lower(btrim(k.name)) = lower(v_nombre) and k.id <> p_kit_id) then
    raise exception using message = 'catalogo.duplicate_name';
  end if;
  update public.kits set name = v_nombre where id = p_kit_id;
end $$;

create or replace function public.admin_add_kit_piece(p_kit_id bigint, p_product_id bigint, p_asset_id bigint, p_quantity integer)
returns void language plpgsql security definer set search_path = ''
as $$
declare
  v_tipo text;
begin
  if not coalesce(public.is_admin(), false) then raise exception using message = 'catalogo.not_allowed'; end if;
  select k.kind into v_tipo from public.kits k where k.id = p_kit_id for update;
  if not found or not exists (select 1 from public.products p where p.id = p_product_id) then
    raise exception using message = 'catalogo.not_found';
  end if;
  if v_tipo <> 'kit' then raise exception using message = 'catalogo.invalid_piece'; end if;   -- un espacio no lleva piezas

  if p_asset_id is not null then
    -- Unidad concreta: tiene que ser de ese equipo, no Dañada ni Extraviada (RN-38), va de a una y no se repite.
    if not exists (select 1 from public.assets a where a.id = p_asset_id and a.product_id = p_product_id
                     and a.status::text not in ('damaged', 'lost')) then
      raise exception using message = 'catalogo.invalid_piece';
    end if;
    if coalesce(p_quantity, 1) <> 1 then raise exception using message = 'catalogo.invalid_amount'; end if;
    if exists (select 1 from public.kit_items ki where ki.kit_id = p_kit_id and ki.asset_id = p_asset_id) then
      raise exception using message = 'catalogo.duplicate_piece';
    end if;
    insert into public.kit_items (kit_id, product_id, asset_id, quantity) values (p_kit_id, p_product_id, p_asset_id, 1);
    return;
  end if;

  -- [PROVISIONAL DE-26] "Cualquier unidad" (P-18): sumada a la pieza que ya exista del mismo equipo;
  -- lo que se agrega y el total de la pieza van de 1 a 20.
  if p_quantity is null or p_quantity not between 1 and 20 then raise exception using message = 'catalogo.invalid_amount'; end if;
  if exists (select 1 from public.kit_items ki where ki.kit_id = p_kit_id and ki.product_id = p_product_id
               and ki.asset_id is null and ki.quantity + p_quantity > 20) then
    raise exception using message = 'catalogo.invalid_amount';
  end if;
  update public.kit_items ki set quantity = ki.quantity + p_quantity
  where ki.kit_id = p_kit_id and ki.product_id = p_product_id and ki.asset_id is null;
  if not found then
    insert into public.kit_items (kit_id, product_id, asset_id, quantity) values (p_kit_id, p_product_id, null, p_quantity);
  end if;
end $$;

create or replace function public.admin_remove_kit_piece(p_kit_item_id bigint)
returns void language plpgsql security definer set search_path = ''
as $$
declare
  v_kit bigint;
begin
  if not coalesce(public.is_admin(), false) then raise exception using message = 'catalogo.not_allowed'; end if;
  select ki.kit_id into v_kit from public.kit_items ki where ki.id = p_kit_item_id;
  if not found then raise exception using message = 'catalogo.not_found'; end if;
  -- Un kit publicado no se queda sin piezas (DE-26): se quita del catálogo antes de quitar la última.
  perform 1 from public.kits k where k.id = v_kit for update;
  if exists (select 1 from public.kits k where k.id = v_kit and k.published_on_web)
     and (select count(*) from public.kit_items ki where ki.kit_id = v_kit) = 1 then
    raise exception using message = 'catalogo.last_piece';
  end if;
  delete from public.kit_items where id = p_kit_item_id;
  if not found then raise exception using message = 'catalogo.not_found'; end if;   -- otra sesión ya la quitó
end $$;

create or replace function public.admin_set_kit_published(p_kit_id bigint, p_published boolean)
returns void language plpgsql security definer set search_path = ''
as $$
declare
  v_tipo text;
begin
  if not coalesce(public.is_admin(), false) then raise exception using message = 'catalogo.not_allowed'; end if;
  select k.kind into v_tipo from public.kits k where k.id = p_kit_id for update;
  if not found then raise exception using message = 'catalogo.not_found'; end if;
  -- DE-26: un kit sin piezas no se publica; un espacio sí.
  if coalesce(p_published, false) and v_tipo = 'kit'
     and not exists (select 1 from public.kit_items ki where ki.kit_id = p_kit_id) then
    raise exception using message = 'catalogo.empty_kit';
  end if;
  update public.kits set published_on_web = coalesce(p_published, false) where id = p_kit_id;
end $$;

create or replace function public.admin_delete_kit(p_kit_id bigint)
returns void language plpgsql security definer set search_path = ''
as $$
begin
  if not coalesce(public.is_admin(), false) then raise exception using message = 'catalogo.not_allowed'; end if;
  perform 1 from public.kits k where k.id = p_kit_id for update;
  if not found then raise exception using message = 'catalogo.not_found'; end if;
  -- DE-26: un kit que ya se reservó no se borra (el historial lo nombra); se despublica.
  if exists (select 1 from public.reservation_items ri where ri.kit_id = p_kit_id) then
    raise exception using message = 'catalogo.in_use';
  end if;
  delete from public.kit_items where kit_id = p_kit_id;
  delete from public.kits where id = p_kit_id;
end $$;

revoke execute on function public.admin_create_kit(text, text, integer) from public, anon;
revoke execute on function public.admin_rename_kit(bigint, text) from public, anon;
revoke execute on function public.admin_add_kit_piece(bigint, bigint, bigint, integer) from public, anon;
revoke execute on function public.admin_remove_kit_piece(bigint) from public, anon;
revoke execute on function public.admin_set_kit_published(bigint, boolean) from public, anon;
revoke execute on function public.admin_delete_kit(bigint) from public, anon;
grant execute on function public.admin_create_kit(text, text, integer) to authenticated;
grant execute on function public.admin_rename_kit(bigint, text) to authenticated;
grant execute on function public.admin_add_kit_piece(bigint, bigint, bigint, integer) to authenticated;
grant execute on function public.admin_remove_kit_piece(bigint) to authenticated;
grant execute on function public.admin_set_kit_published(bigint, boolean) to authenticated;
grant execute on function public.admin_delete_kit(bigint) to authenticated;

-- Semilla del carril B (catálogo). Solo la edita la dueña de ese carril (AGENTS.md, regla anti-choque 1).
-- El catálogo provisional ya está cargado en el proyecto alojado (P-29). Idempotente y sin datos personales.
-- No usamos base local: en el proyecto alojado se corre a mano en el SQL Editor, avisando en el grupo.
-- Requiere 20261201120100_catalogo_spaces_and_after_hours.sql aplicada.

-- ---------- Espacios de ejemplo (PRD D-04; glosario de DESIGN.md: estudio de TV, podcast, sala H104) ----------
-- Publicados, sin piezas (un espacio sin piezas está libre en v_kits) y sin capacidad.
-- [PROVISIONAL] capacidad por confirmar con el cliente: la pantalla muestra "Capacidad por confirmar".
-- Idempotente por slug (kits_slug_key). Los "KIT GODOX foto estudio" son kits de LUCES: no se tocan.
-- La baseline no sabe si kits.id tiene identidad o default (INFERIDO): si no lo tiene, se usa max(id) + n.
do $$
declare
  id_automatico boolean;
  secuencia text;
begin
  select (c.is_identity = 'YES' or c.column_default is not null)
    into id_automatico
  from information_schema.columns c
  where c.table_schema = 'public' and c.table_name = 'kits' and c.column_name = 'id';

  if id_automatico then
    -- Si los kits se importaron con id explícito, la secuencia puede ir atrasada: se adelanta a max(id) + 1.
    secuencia := pg_get_serial_sequence('public.kits', 'id');
    if secuencia is not null then
      perform setval(secuencia, coalesce((select max(k.id) from public.kits k), 0) + 1, false);
    end if;

    insert into public.kits (name, slug, kind, capacity, published_on_web)
    values
      ('Estudio de TV', 'estudio-de-tv', 'space', null, true),
      ('Estudio Podcast', 'estudio-podcast', 'space', null, true),
      ('Sala H104', 'sala-h104', 'space', null, true)
    on conflict (slug) do nothing;
  else
    insert into public.kits (id, name, slug, kind, capacity, published_on_web)
    select (select coalesce(max(k.id), 0) from public.kits k) + row_number() over (order by e.orden),
           e.name, e.slug, 'space', null, true
    from (values
      (1, 'Estudio de TV', 'estudio-de-tv'),
      (2, 'Estudio Podcast', 'estudio-podcast'),
      (3, 'Sala H104', 'sala-h104')
    ) as e (orden, name, slug)
    where not exists (select 1 from public.kits k where k.slug = e.slug);
  end if;
end
$$;

-- ---------- Computadoras (RN-16) ----------
-- No se agrega ninguna: hoy no hay computadoras en la base y RN-16 queda cubierta en
-- is_schedule_allowed y en las pruebas. Si se cargan con el nombre de la plataforma actual
-- ("Editora 01", P-34), esta línea las marca. Con los datos del 1 dic 2026 marca 0 filas.
update public.products
set after_hours_allowed = true
where not after_hours_allowed
  and (name ilike 'editora%' or name ilike '%computadora%');

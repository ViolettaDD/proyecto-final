-- Semilla del carril B (catálogo). Solo la edita la dueña de ese carril (AGENTS.md, regla anti-choque 1).
-- El catálogo provisional ya está cargado en el proyecto alojado (P-29). Esta semilla solo MARCA filas
-- existentes según las columnas nuevas de la spec 02. Idempotente y sin datos personales.
-- No usamos base local: en el proyecto alojado se corre a mano en el SQL Editor, avisando en el grupo.
-- Requiere 20261201120100_catalogo_spaces_and_after_hours.sql aplicada.

-- Espacios (DESIGN.md §7, glosario: estudio de TV, podcast, sala H104).
-- Ojo: "KIT GODOX foto estudio #1/#2" son kits de LUCES, no espacios; por eso no se usa '%estudio%'.
-- Con los datos del 1 dic 2026 esto marca 0 filas (no hay espacios cargados todavía).
update public.kits
set kind = 'space'
where kind <> 'space'
  and (name ilike '%estudio de tv%' or name ilike '%podcast%' or name ilike '%h104%');

-- Computadoras (RN-16, P-34: en la plataforma actual se llaman "Editora 01", "Editora 10"...).
-- Con los datos del 1 dic 2026 esto marca 0 filas (no hay computadoras cargadas todavía).
update public.products
set after_hours_allowed = true
where not after_hours_allowed
  and (name ilike 'editora%' or name ilike '%computadora%');

-- Semilla del carril B (catálogo). Solo la edita la dueña de ese carril (AGENTS.md, regla anti-choque 1).
-- El catálogo completo del cliente (508 productos) ya está cargado en el proyecto alojado con el procedimiento
-- seguro de supabase/README.md ("Cargar el catálogo completo", DE-20). Esta semilla NO trae datos: solo marca,
-- por nombre, los espacios y las computadoras sobre los datos reales. Es idempotente: se puede correr dos veces.
-- No usamos base local: en el proyecto alojado se corre a mano en el SQL Editor, avisando en el grupo.
-- Requiere 20261201120100_catalogo_spaces_and_after_hours.sql aplicada.

-- ---------- Espacios (PRD D-04; glosario de DESIGN.md) ----------
-- Los cuatro espacios reales del catálogo. Un espacio es un kit con kind = 'space' (spec 02 §5).
-- [PROVISIONAL] capacidad por confirmar con el cliente: la pantalla muestra "Capacidad por confirmar".
-- Los "KIT GODOX foto estudio" son kits de LUCES: no se tocan.
update public.kits
set kind = 'space'
where kind <> 'space'
  and name in ('Estudio de TV', 'Estudio Podcast', 'H104', 'Sala de sonido');

-- ---------- Computadoras (RN-16, P-34) ----------
-- En el catálogo del cliente se llaman "Editora …": se pueden reservar fuera del horario laboral.
update public.products
set after_hours_allowed = true
where not after_hours_allowed
  and name ilike 'Editora%';

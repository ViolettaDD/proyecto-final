# Spec 02 — Catálogo e inventario (alcance de la demo del 2 dic 2026)

> Estado: **En revisión** (pide aprobación en el PR "catalogo: spec 02").

- **Carril / dueña:** B / Violetta Delle-Donne (también dueña del proyecto Supabase alojado)
- **Ramas:** `feat/catalogo-spec` (esta spec) → `feat/catalogo-explorar-por-fecha` (base + pantallas del estudiante) → `feat/catalogo-inventario` (inventario admin)
- **Historias del backlog:** [E2](../../backlog/E2-catalogo-e-inventario.md): H-E2-01 a H-E2-05, H-E2-07 y H-E2-10 (H-E2-06, H-E2-08 y H-E2-09 están fuera de alcance, §8); segunda tarea: [H-E4-01](../../backlog/E4-trabajo-del-administrador.md#h-e4-01-aprobar-o-rechazar-solicitudes), [H-E4-04](../../backlog/E4-trabajo-del-administrador.md#h-e4-04-registrar-retiros-y-devoluciones) y [H-E4-05](../../backlog/E4-trabajo-del-administrador.md#h-e4-05-panel-del-día) (pantallas Solicitudes y Hoy); [H-E5-04](../../backlog/E5-avisos-y-experiencia.md#h-e5-04-español-e-inglés) y [H-E5-05](../../backlog/E5-avisos-y-experiencia.md#h-e5-05-que-funcione-bien-en-el-celular). Trazabilidad en el [backlog](../../backlog/README.md).

## 1. Objetivo
Que el estudiante elija primero la fecha, vea qué equipos, kits y espacios hay, abra un artículo, elija una unidad (o una cantidad) y lo mande al carrito. Que el administrador vea su inventario con contadores y cambie el estado de cada unidad. Es el tramo de punta a punta que se presenta el 2 de diciembre. Alcance del PRD: 4, 5, 6, 7, 8 (solo mostrar), 18 (solo contador y estado de unidades), 19 y 21 (horario fijo provisional).

## 2. Historias de usuario
- Como estudiante, quiero elegir primero la fecha y hora de retiro y de devolución, para ver solo lo que me sirve (alcance 4, D-30).
- Como estudiante, quiero buscar y filtrar por categoría, y ver los kits por separado, para encontrar rápido lo que necesito (alcance 5, D-31).
- Como estudiante, quiero ver la foto, el estado y la descripción de un equipo y elegir la unidad, para saber exactamente qué voy a retirar (alcance 6 y 7, RN-12).
- Como estudiante, quiero agregar lo que elegí al carrito, para mandarlo después en una sola solicitud (alcance 9 y 10; el carrito lo hace el carril C).
- Como administrador, quiero ver cuántas unidades tiene cada equipo, cuántas están disponibles y cuántas en mantenimiento, y cambiar el estado de una unidad, para mantener el inventario al día (alcance 18 y 19, D-31, RN-24, RN-38).

## 3. Reglas que cumple
| Regla | Cómo se cumple aquí |
|---|---|
| D-30 | Inicio muestra primero "Selecciona la fecha". Sin fecha, Explorar y Detalle piden elegirla antes de mostrar el catálogo o dejar agregar. |
| D-31 | Pestañas Productos / Kits y contador total / disponibles / en mantenimiento en el inventario. |
| RN-12 | Si el equipo tiene unidades numeradas (`assets`), se elige un cuadro por unidad. Si no (`stock_items`), se usa un contador. |
| RN-13 | Las horas se eligen solo en bloques de 30 min (`generarBloques`). `is_schedule_allowed` rechaza minutos que no sean 00 o 30. |
| RN-14 | Las horas se muestran siempre en 24 h (`lib/fechas.ts`). |
| RN-15 | Retiro y devolución solo de 08:30 a 17:00 en días laborables [PROVISIONAL P-09, P-35]. |
| RN-16 | `products.after_hours_allowed = true` (computadoras) permite cualquier hora y día. Hoy no hay ninguna computadora en la base. |
| RN-17 | Sin restricción por rol: cualquier estudiante ve y agrega computadoras y espacios. |
| RN-24, RN-38 | Las unidades `damaged` y `lost` no salen en `v_catalogo`, `bookable_units` ni en el detalle del estudiante. Solo el admin las ve, y marcarlas pide confirmación. |
| RN-25 | La etiqueta y los cuadros muestran Disponible, Ocupado o Mantenimiento, con texto (nunca solo color). Ocupado y Mantenimiento no se pueden elegir. |
| RN-26 | El detalle muestra como máximo 2 fotos (`is_primary desc, sort_order`). En la base hay equipos con 3 fotos: la tercera no se muestra. |
| P-18 | Un kit está libre solo si todas sus piezas lo están. Muestra "Incluye N piezas" (suma de `kit_items.quantity`). |
| P-31 | La disponibilidad por franja la calcula C en `search_availability`. Mientras no exista, se usa el estado actual de cada unidad [PROVISIONAL]. |

## 4. Criterios de aceptación
**Inicio (`/`)**
- **CA-1 (feliz).** Dado un estudiante en `/`, cuando elige retiro "mié 2 dic, 10:00" y devolución "mié 2 dic, 12:00" y toca "Ver disponibles", entonces va a `/explorar?inicio=<ISO>&fin=<ISO>`.
- **CA-2 (saludo).** Dado un usuario con nombre en `user_metadata.full_name`, entonces ve "Hola, <nombre>". Si no hay nombre, ve solo "Hola".
- **CA-3 (horario).** La lista de horas solo ofrece 08:30 a 17:00 en bloques de 30 min, y la de días solo días laborables (lun–vie) desde hoy [PROVISIONAL P-35].
- **CA-4 (error).** Si la devolución no es después del retiro, o el retiro ya pasó, entonces sale el mensaje junto al campo ("La devolución tiene que ser después del retiro.") y no navega.
- **CA-5 (categorías).** "Explora por categoría" tiene Equipos, Kits y Espacios. Cada uno abre Explorar en su pestaña (Espacios = pestaña Kits con el chip Espacios) y conserva la fecha si ya se eligió.

**Explorar (`/explorar`)**
- **CA-6 (sin fecha, D-30).** Sin `inicio` y `fin` válidos en la URL, se ve "Selecciona la fecha" con el mismo selector y no se carga el catálogo.
- **CA-7 (feliz).** Con fecha, se ve una cuadrícula (2 columnas hasta 599 px, 3 hasta 1023 px y 4 desde ahí). Cada tarjeta tiene foto real o ícono de categoría, etiqueta sólida (Disponible, Ocupado o Mantenimiento) y nombre. Los kits muestran "Incluye N piezas". Los espacios muestran "Capacidad: N personas", o "Capacidad por confirmar" si `capacity` es null [PROVISIONAL: capacidad por confirmar con el cliente].
- **CA-8 (filtros).** El buscador filtra por nombre (sin distinguir mayúsculas ni tildes). En Productos los chips son Todo + categorías; en Kits, Todo / Kits / Espacios. El chip elegido queda marcado (`aria-pressed`).
- **CA-9 (vacío).** Si nada coincide, sale "No encontramos nada con esos filtros. Prueba con otra búsqueda." con el botón "Ver todo", que limpia la búsqueda y el chip.
- **CA-10 (cargando y error).** Mientras carga se ven las formas grises (`Cargando`). Si falla, sale "No pudimos cargar el catálogo. Revisa tu conexión e inténtalo otra vez." con "Reintentar".

**Detalle (`/explorar/equipo/:id` y `/explorar/kit/:id`)**
- **CA-11 (feliz, unidades).** Con fecha y un equipo con unidades: máximo 2 fotos con puntos para cambiar, nombre, estado, descripción y "Selecciona una unidad" con cuadros (número y estado). Al elegir una Disponible, se marca con check, y "Agregar al carrito" llama al adaptador del carrito con `{ tipo: 'asset', id, cantidad: 1, inicio, fin }` y muestra "Agregado al carrito" 4 s.
- **CA-12 (bloqueos).** Los cuadros Ocupado y Mantenimiento están desactivados. "Agregar al carrito" está desactivado y dice "Selecciona una unidad" hasta elegir una.
- **CA-13 (contador).** Un equipo sin número muestra − y +. El + se desactiva al llegar a las unidades libres y el − en 1. Agrega `{ tipo: 'stock_item', … }`.
- **CA-14 (kit o espacio).** Muestra sus piezas o su capacidad ("Capacidad por confirmar" si es null). Un espacio sin piezas está libre. Si el kit no está libre, el botón está desactivado y dice por qué. Agrega `{ tipo: 'kit', id, cantidad: 1, … }`.
- **CA-15 (sin fecha, error, no existe).** Sin fecha, el botón dice "Selecciona la fecha" y hay un enlace para elegirla. Si falla la carga, sale el error con "Reintentar". Si el id no existe o no es visible, sale "Este artículo ya no está en el catálogo." con "Volver a Explorar".

**Inventario (`/admin/inventario`)**
- **CA-16 (feliz).** El admin ve los equipos con "Total N · Disponibles N · En mantenimiento N" y un buscador. Al abrir un equipo ve sus unidades con su estado y puede cambiarlo a Disponible o Mantenimiento. "Ocupado" no se elige a mano, pero una unidad Ocupada sí se puede pasar a otro estado [PROVISIONAL] C decide si Ocupado lo maneja solo la reserva.
- **CA-17 (confirmación).** Cambiar a Dañado o Extraviado pide confirmar ("La unidad saldrá del catálogo."). Al confirmar se guarda y la unidad ya no aparece para el estudiante (RN-24).
- **CA-18 (sin permiso).** Si la base no deja guardar (sesión simulada o sin rol admin), sale "No pudimos guardar el cambio. Revisa que entraste con una cuenta de administrador." y la pantalla sigue funcionando.
- **CA-19 (vacío y error).** Si la búsqueda no encuentra nada, sale un vacío con "Ver todo". Si falla la carga, error con "Reintentar".
- **CA-19b (Inventario, rediseño).** Cabecera con "Inventario", el número de equipos y "Agregar equipo" (ícono `add`), que abre "Nuevo equipo" en un panel a la derecha (pantalla completa en el celular). Pastillas Equipos / Kits y espacios. Buscador y filtro por categoría (Todo, cada categoría del inventario y "Sin categoría" si hay). En la compu (≥ 1024 px), tabla (Equipo con "Categoría · Con número / Sin número" y "No publicado"; Total; Disponibles; En mantenimiento) y, a la derecha, el detalle del equipo elegido (sin elegido, el primero); en el celular, el detalle ocupa la pantalla con "← Inventario". El equipo elegido va en `?equipo=<id>`. El detalle trae "Quitar del catálogo" / "Volver a publicar", las unidades (N.º de serie, estado, "Quitar" con `delete`) y "Unidades a agregar", o la cantidad si es sin número. Quitar una unidad, marcarla Dañada o Extraviada y quitar del catálogo se confirman en un diálogo.

**Todas**
- **CA-20 (idioma).** En EN no queda ningún texto de interfaz en español, y viceversa. `es` y `en` tienen las mismas claves. Los nombres de categorías, equipos y kits vienen de la base y **no se traducen**: RN-34 aplica a los textos de interfaz (DE-17).
- **CA-21 (360 px).** A 360 px no hay scroll horizontal. Todo lo táctil mide al menos 48 px, el foco es visible y las fotos tienen `alt` con el nombre ("Cámara Sony FX6, unidad 1" en los cuadros).

## 5. Datos: tablas, funciones y RLS
Contratos completos en [docs/arquitectura.md](../../arquitectura.md#carril-b-catálogo-e-inventario).

**Cambios de esquema (migraciones nuevas, en orden):**
1. `…_catalogo_assets_update_admin_only.sql`: se borra la política "usuarios autenticados editan" y se crea `assets_update_admin`, que deja hacer UPDATE si `coalesce(public.is_admin(), false) or coalesce(app_metadata.role = 'admin', false)` [PROVISIONAL PR-04]. **Ojo:** dependemos de `is_admin()`, que el carril A aplicó directo en la base alojada **sin migración en el repo**. En una base nueva esta migración falla hasta que A suba la suya. La rama de `app_metadata` se quita cuando eso pase.
2. `…_catalogo_spaces_and_after_hours.sql`: `kits.kind text not null default 'kit' check in ('kit','space')`, `kits.capacity integer null check > 0`, `products.after_hours_allowed boolean not null default false`.
3. `…_catalogo_normalize_asset_status.sql`: `assets.status` pasa de text al enum `public.unit_status`, que ya existe en la base con los mismos valores y orden que `20261130000100_base_shared_enums.sql`. Se mapea `disponible → available`, `mantenimiento → maintenance` y `baja → damaged` (hoy hay 0 filas en `baja`), con default `available`. Se quita el CHECK viejo. Se borran y recrean `v_catalogo` y `v_kits` con `security_invoker = true`.
4. `…_catalogo_schedule_units_kit_parts.sql`: funciones `is_schedule_allowed`, `bookable_units` y `kit_parts` (`security invoker`, `stable`, `search_path = ''`).

**Qué ve el estudiante** (decisión de esta spec): solo lo que tiene `published_on_web = true` (unidades, stock y kits), y nunca unidades `damaged` o `lost`. El admin ve todo en el inventario.

**Funciones y vistas expuestas:**
- `v_catalogo`: equipos visibles, con `category_id`, `category`, `after_hours_allowed`, `serialized_units` (unidades available), `maintenance_units`, `total_units` (sin damaged/lost), `stock_units`, `image_url` (principal) e `images` (jsonb, máx. 2 URLs).
- `v_kits`: kits publicados, con `kind`, `capacity`, `parts_count` (suma de piezas), `is_available` (P-18) e `items`.
- `is_schedule_allowed(p_product_id bigint, p_starts_at timestamptz, p_ends_at timestamptz) → boolean`.
- `bookable_units(p_product_id bigint) → setof assets` (available u occupied, publicadas).
- `kit_parts(p_kit_id bigint) → table(product_id bigint, asset_id bigint, quantity integer)`.

**Lo que lee de otros carriles:** `search_availability` (C) por RPC, a través de un solo adaptador con respaldo. No lee `profiles` (A): el nombre del saludo sale de `user_metadata.full_name` de la sesión.

**RLS:**
| Tabla | select | insert | update | delete |
|---|---|---|---|---|
| `assets` | anon y authenticated (sin cambio) | nadie | **solo admin** (`is_admin()` o `app_metadata.role = 'admin'`) | nadie |
| `products`, `kits` (columnas nuevas) | anon y authenticated (sin cambio) | nadie | nadie | nadie |
| demás tablas del catálogo | sin cambio | — | — | — |

**Semilla** `supabase/seeds/02_catalogo.sql` (idempotente):
- No trae datos: el catálogo completo del cliente se carga con el procedimiento de `supabase/README.md` (DE-20). La semilla solo marca, por nombre, los 4 espacios reales como `kind = 'space'`: "Estudio de TV", "Estudio Podcast", "H104" y "Sala de sonido". No tienen capacidad [PROVISIONAL: capacidad por confirmar con el cliente].
- Los "KIT GODOX foto estudio" son kits de luces y no se marcan como espacios.
- Marca `after_hours_allowed` en las computadoras, que en el catálogo del cliente se llaman "Editora…" (P-34). RN-16 queda cubierta en `is_schedule_allowed` (SQL) y en las pruebas unitarias de `horario.ts` (`tests/unit/catalogo/utilidades.test.ts`).

## 6. Pantallas (DESIGN.md)
| Pantalla | Sección de DESIGN.md | Ruta | Rol |
|---|---|---|---|
| Inicio | §7 Inicio del estudiante, Campos ("Selecciona la fecha") | `/` | estudiante |
| Explorar | §6 (cuadrícula), §7 Tarjeta de equipo | `/explorar?inicio&fin&vista&categoria&tipo&q` | estudiante |
| Detalle de equipo | §7 Detalle del equipo y elección de unidad | `/explorar/equipo/:id?inicio&fin` | estudiante |
| Detalle de kit o espacio | §7 Tarjeta (kits y espacios) y Detalle | `/explorar/kit/:id?inicio&fin` | estudiante |
| Inventario | §7 Botones (peligro con confirmación), §4 Estados de unidad | `/admin/inventario` | administrador |
Cada pantalla tiene sus estados cargando, vacío, error y éxito (`EstadosPantalla` y el aviso "Agregado al carrito"). Los textos van en `locales/{es,en}/catalogo.json`.

**Decisiones de interfaz** (la opción más simple que cumple PRD y DESIGN.md):
- **Selector de fecha:** en vez de un calendario, dos listas por campo (día y hora). Los días van con el formato de §8 ("mié 2 dic") para no depender del formato del navegador, y abarcan 30 días desde hoy.
- **Botón Espacios:** como DESIGN.md solo pide las pestañas Productos / Kits, "Espacios" abre la pestaña Kits con el chip Espacios.
- **Banner:** fijo, rojo botón con texto blanco, sin rotar.
- **Detalle:** como la barra de arriba es de `app/`, tiene su propio enlace "Volver a Explorar" de 48 px.
- **Ícono sin foto:** si un equipo no tiene foto, va un SVG simple según su categoría (cámara, luz, micrófono, trípode o caja). Los kits y los espacios tienen su propio ícono.
- **Botón de peligro:** DESIGN.md §7 le pide un ícono de basurero o de equis. Como `Boton` es compartido, el ícono (equis, `aria-hidden`) va dentro de los `children` en los usos de B.

**Probar el inventario con una sesión real de admin** (Windows / PowerShell; sin tocar código de A):
1. En el dashboard, **Authentication → URL Configuration**: *Site URL* = `http://localhost:5173`, para que el "Send magic link" del dashboard vuelva a la app. En *Redirect URLs* agrega `http://localhost:5173/**`.
2. **Authentication → Users → Add user → Create new user** con tu correo y *Auto Confirm User*.
3. En el **SQL Editor**, antes de pedir el enlace: `update auth.users set raw_app_meta_data = coalesce(raw_app_meta_data, '{}'::jsonb) || '{"role":"admin"}'::jsonb where email = '<tu correo>';`. Si tienes una fila en `public.profiles`, su `role` también tiene que decir `admin`.
4. Apaga la sesión simulada: en `app/.env.local` edita la línea `VITE_SESION_SIMULADA` (déjala vacía o coméntala con `#`) y **reinicia** `npm run dev`. En PowerShell no sirve `$env:VITE_SESION_SIMULADA=''` (borra la variable y Vite vuelve a leer `.env.local`), ni `VITE_SESION_SIMULADA=student npm run dev` (es sintaxis de bash). Para volver a la sesión simulada, pon `VITE_SESION_SIMULADA=student` (o `admin`) en esa línea y reinicia.
5. **Authentication → Users →** tu usuario **→ ⋯ → Send magic link** y ábrelo en el mismo navegador.
6. En `/admin/inventario`, cambia una unidad a Mantenimiento, recarga, comprueba que se mantiene y devuélvela a Disponible. Resultado de la dueña el 1 dic 2026: **OK**.

## 7. [PROVISIONAL]
| P-xx | Qué asumimos ("mientras tanto") | Dónde se marca en el código |
|---|---|---|
| P-09 | Retiro y devolución de 08:30 a 17:00, fijo (no editable por el admin en la demo) | `features/catalogo/horario.ts`, `is_schedule_allowed` |
| P-35 | Días laborables de lunes a viernes, fijos | `features/catalogo/horario.ts`, `is_schedule_allowed` |
| P-31 | Hasta que C publique `search_availability`, la disponibilidad es el estado actual de cada unidad | `features/catalogo/disponibilidad.ts` (`[PROVISIONAL: hasta que C publique search_availability]`) |
| P-18 | El kit está libre si todas sus piezas lo están, según el estado actual | `v_kits.is_available`, `kit_parts` |
| PR-04 | Política híbrida: `is_admin()` (en la base, sin migración en el repo) **o** `app_metadata.role = 'admin'` | Migración 1 (`-- [PROVISIONAL PR-04] is_admin() la aplicó el carril A directo en la base…`) |
| — | Espacios sin capacidad: se muestra "Capacidad por confirmar" | `supabase/seeds/02_catalogo.sql` y la tarjeta y el detalle (`[PROVISIONAL] capacidad por confirmar con el cliente`) |
| — | El carrito no existe: "Agregar al carrito" llama a un adaptador que todavía no guarda nada | `features/catalogo/carrito.ts` (`[PENDIENTE carril C]`) |
| — | El admin puede pasar a mano una unidad Ocupada a Disponible, Mantenimiento, Dañado o Extraviado ("Ocupado" no se elige a mano) | `features/catalogo/PaginaInventario.tsx` (`[PROVISIONAL] C decide si Ocupado lo maneja solo la reserva`) |

## 8. Fuera de alcance
- Pantallas **Solicitudes** y **Hoy**: van en su propia spec, [spec-solicitudes-hoy.md](spec-solicitudes-hoy.md) (2.ª tarea).
- Editar los artículos de una solicitud (H-E4-02): va en su propia spec, [spec-editar-solicitud.md](spec-editar-solicitud.md).
- CRUD de equipos, kits y espacios. Subir o editar fotos. Carga desde Excel (P-29).
- Horarios editables por artículo (`item_schedules`) y días laborables configurables (`business_days`).
- Favoritos (P-44), campana, chatbot, carrito y solicitud (C), login (A), modo oscuro (P-43).
- Bloquear al estudiante cuando se marca un daño (RN-23): hace falta saber qué reserva lo causó, así que va con C y A.

## 9. Preguntas antes de aprobar
- Ninguna abierta. Lo que respondió la dueña del carril el 1 dic 2026:
  - Los espacios son los 4 reales del catálogo del cliente, marcados por nombre, con la capacidad por confirmar (DE-20; antes eran tres de ejemplo).
  - El estudiante ve solo lo publicado (`published_on_web`), con máximo 2 fotos y la principal primero.
  - Los "KIT GODOX foto estudio" no son espacios.
  - `assets.status` pasa al enum `unit_status`, y la política de admin es híbrida.
  - Los nombres de categorías, equipos y kits se tratan como datos y no se traducen (DE-17).
  - El admin puede pasar a mano una unidad Ocupada; lo decide C más adelante.
  - El ícono del botón de peligro va en los `children`, sin tocar `Boton`.
- **Pendiente para el cliente:** la capacidad de cada espacio.

# Arquitectura (BORRADOR)

> Estado: **borrador del 30 nov 2026**. Los contratos de cada carril los confirma su dueña en su spec (`specs/0N-*/spec.md`). Cuando una spec cambie un contrato, se actualiza aquí en el mismo PR.

## Capas

```
Navegador (React SPA en Render)
  features/<carril>  ── pantallas, hooks y llamadas de su carril
  app/               ── router, menú, AuthProvider, guardia por rol (compartido)
  components/ lib/   ── UI base y utilidades (compartido)
        │ supabase-js (anon key + JWT del usuario)
        ▼
Supabase alojado
  Postgres + RLS     ── tablas por carril; funciones SQL (RPC) como contrato entre carriles
  Auth               ── código de acceso al correo (6–10 dígitos), shouldCreateUser:false [PROVISIONAL P-05]
  Storage            ── fotos reales del inventario (carril B)
  Edge Functions     ── crear-estudiante, enviar-correo (carril A; service_role solo aquí)
  pg_cron            ── recordatorios y fin de bloqueos (A); vencimientos de reservas (C)
```

Reglas de capa:
- El frontend **nunca** usa la service_role. Todo lo privilegiado pasa por una función SQL `security definer` con chequeo de rol o por una Edge Function.
- Entre carriles, el contrato es una **función SQL o una vista**, no la tabla interna. Así la dueña puede cambiar su tabla sin romper a las demás.
- La lógica de negocio que debe ser cierta para todos (transiciones, disponibilidad, bloqueos) vive en SQL. El frontend la refleja (`lib/estados.ts`) para mostrar, no para decidir.

## Convención de nombres (DE-14)
- **Base de datos en inglés**: tablas, columnas, enums y sus valores, funciones y vistas (`reservations`, `reservation_status = 'pending'`, `is_admin()`), igual que las tablas existentes del catálogo (`products`, `assets`…).
- **Código TypeScript en español** (`ESTADOS_RESERVA`, `useSession`, `features/reservas`), pero con los **valores** de la base tal cual (`'pending'`, `'student'`).
- **Interfaz** en español o inglés por i18n. Las claves de estado en `common.json` usan el valor de la base: `estados.reserva.pending` → "En espera" / "Pending".
- Carpetas de carril, ramas y prefijos de migración siguen en español (`acceso`, `catalogo`, `reservas`): son nombres del equipo, no del esquema.

## Estructura de carpetas

```
AGENTS.md  CLAUDE.md  render.yaml  .env.example
.claude/        settings.json, skills/, agents/, scripts/hooks/
.github/        workflows/ci.yml, pull_request_template.md
docs/           prd/, diseno/, esquema-inicial/, arquitectura.md, decisiones.md, reparto.md
specs/          _plantilla/, 00-modelo-datos/, 01-acceso-y-cuentas/, 02-catalogo-e-inventario/, 03-reservas/
scripts/        crear-usuarios-demo.mjs (Node, service_role desde scripts/.env.local)
supabase/       config.jsonc, migrations/, seeds/, functions/
app/
  src/
    main.tsx            importa tokens.css, base.css e i18n
    styles/             tokens.css (copia exacta de DESIGN.md), base.css
    i18n/               index.ts, SelectorIdioma.tsx, locales/{es,en}/{common,acceso,catalogo,reservas}.json
    lib/                supabase.ts, fechas.ts, estados.ts
    types/              database.ts (generado, no se edita)
    components/         Boton, EtiquetaEstado, Campo, BarraSuperior, MenuInferior, EstadosPantalla
    app/                App.tsx, router.tsx, navegacion.ts, AuthProvider.tsx, GuardiaRol.tsx, Layout.tsx, tipos.ts
    features/
      acceso/           routes.tsx, nav.ts, páginas, README.md        (carril A)
      catalogo/         routes.tsx, nav.ts, páginas, README.md        (carril B)
      reservas/         routes.tsx, nav.ts, páginas, README.md        (carril C)
  tests/unit/  tests/e2e/
```

### Cómo suma pantallas un carril (sin tocar archivos compartidos)
- `features/<carril>/routes.tsx` exporta `rutas: RutaFeature[]` (`{ path, element, acceso: 'publica' | Rol[] }`).
- `features/<carril>/nav.ts` exporta `nav: ItemNav[]` (`{ ruta, claveTexto, rol, orden }`).
- `app/router.tsx` y `app/navegacion.ts` los descubren con `import.meta.glob`. Tipos en `app/src/app/tipos.ts`.
- Lugares del menú (DESIGN.md §7). Estudiante: Inicio (B, orden 10), Explorar (B, 20), Reservas (C, 30), Perfil (A, 40). Administrador: Hoy (B, 10), Solicitudes (B, 20), Inventario (B, 30), Estudiantes (A, 40).

## Sesión y roles (contrato de `app/`)
`useSession()` devuelve `{ cargando, usuario, rol, estadoCuenta, cerrarSesion }`.
- `rol`: `'student' | 'admin' | null`; `estadoCuenta`: `'active' | 'blocked' | 'deactivated' | null`.
- Lee `supabase.auth` y la fila del usuario en `profiles` (columnas `role`, `account_status`; carril A). [PROVISIONAL PR-04] Mientras no exista `profiles`, usa `app_metadata.role`.
- `GuardiaRol` redirige a `/acceso` sin sesión, y al inicio de su rol si el rol no corresponde (`/` student, `/admin/hoy` admin).

## Tipos compartidos (migración `20261130000100_base_shared_enums.sql`)
| Enum | Valores (pantalla) | Fuente |
|---|---|---|
| `reservation_status` | pending (En espera), approved (Aprobada), declined (Rechazada), cancelled (Cancelada), not_picked_up (No retirada), in_progress (En curso), overdue (Atrasada), completed (Finalizada) | RN-35 |
| `unit_status` | available (Disponible), occupied (Ocupado), maintenance (Mantenimiento), damaged (Dañado), lost (Extraviado) | RN-25, RN-38 |
| `user_role` | student, admin | D-01, P-03 |
| `account_status` | active (Activa), blocked (Bloqueada), deactivated (Dada de baja) | RN-37 |
Espejo en TypeScript: `app/src/lib/estados.ts` (con transiciones como datos). Si cambian, cambian los dos en el mismo PR.

---

## Contratos por carril (BORRADOR)

### Carril A. Acceso, cuentas y correos
> Spec aprobada el 1 dic: [specs/01-acceso-y-cuentas](../specs/01-acceso-y-cuentas/spec.md). Detalle y SQL en su [contrato.md](../specs/01-acceso-y-cuentas/contrato.md).

Tablas propias:
| Tabla | Columnas clave | RLS |
|---|---|---|
| `profiles` | `id uuid pk → auth.users`, `email text unique`, `full_name text`, `student_code text null` (código Banner), `role user_role` (espejo de `app_metadata.role`), `account_status account_status`, `blocked_until timestamptz null`, `block_reason ('late_return'\|'damage') null`, `created_at`, `updated_at` | Cada quien lee su fila; admin lee todas y edita solo estado, nombre y código. `role` y `email` solo con service_role |
| `authorized_emails` | `email text pk`, `role user_role`, `created_by uuid`, `created_at` | Solo admin lee; escribe la Edge Function |
| `account_blocks`, `settings` | **Después** (historial de bloqueos; dominios y recordatorios) | — |

Funciones expuestas:
| Nombre | Argumentos | Retorno | Quién la usa |
|---|---|---|---|
| `is_admin()` | — | `boolean`: lee `app_metadata.role` del JWT, sin consultar tablas | **Todas** las políticas RLS de A, B y C |
| `is_blocked(p_user_id uuid)` | usuario (uno mismo, o cualquiera si es admin) | `boolean`: `true` = no puede crear solicitudes (bloqueo vigente, baja o sin perfil). Reemplaza a `can_request` (spec 01, 1 dic) | C en `create_request` (RN-22, RN-04, P-24) |
| `effective_status(profiles)` | fila (columna calculada) | `account_status`; un bloqueo vencido cuenta como `active` | UI de A, B y C |
| `block_student(p_user_id uuid, p_reason text, p_reservation_id bigint default null)` | usuario, motivo, reserva | `profiles` (14 días, RN-22/23; solo admin) | C al registrar devolución tarde; admin al marcar daño |
| `unblock_student(p_user_id uuid)` | usuario | `profiles` (admin, P-38) | Pantalla Estudiantes |

Edge Functions (`supabase/functions/`): `crear-estudiante` (admin da de alta un correo; implementada), `enviar-correo` (después; la dispara un webhook de base sobre `reservations`, `{ type, table, record, old_record }`). `enviar-enlace-acceso` se descartó: el login llama `signInWithOtp({ shouldCreateUser: false })` directo. pg_cron: recordatorios (PR-09) y fin de bloqueos vencidos (después).

### Carril B. Catálogo e inventario
Spec: [specs/02-catalogo-e-inventario/spec.md](../specs/02-catalogo-e-inventario/spec.md). Migraciones `20261201120000`–`20261201120300` (`*_catalogo_*`) y semilla `supabase/seeds/02_catalogo.sql`.

Tablas propias: las que ya existen, `categories`, `products`, `assets` (unidades numeradas, RN-12), `stock_items` (sin número, por cantidad), `kits`, `kit_items` y `product_images` (máx. 2 fotos visibles, RN-26).
- **Espacios:** no hay tabla nueva. Un espacio es un kit con `kits.kind = 'space'` (`'kit' | 'space'`, default `'kit'`) y `kits.capacity integer null`. Para C, **un espacio se reserva como un kit** (`reservation_items.kit_id`). Semilla: "Estudio de TV", "Estudio Podcast" y "Sala H104", sin piezas y con la capacidad por confirmar [PROVISIONAL].
- **Computadoras (RN-16):** `products.after_hours_allowed boolean not null default false`. Hoy ninguna en la base.
- **Estado de unidad:** `assets.status` es el enum `public.unit_status` (`available | occupied | maintenance | damaged | lost`), default `available`.
- **Visibilidad para el estudiante:** solo lo `published_on_web`, y nunca unidades `damaged` o `lost` (RN-24, RN-38).
- Propuestas que **no** entran en la demo: `item_schedules` y `business_days`. Mientras tanto, 08:30–17:00 y lunes a viernes fijos [PROVISIONAL P-09, P-35].

**RLS de `assets`:** SELECT público, sin cambio. UPDATE solo admin con la política `assets_update_admin`:
`coalesce(public.is_admin(), false) or coalesce((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin', false)` [PROVISIONAL PR-04].
> ⚠ **Dependencia sin migración en el repo:** `public.is_admin()` la aplicó el carril A directo en la base alojada; no hay migración suya en el repo. Las migraciones de B que la usan fallan en una base nueva hasta que A suba la suya. Cuando la suba, B quita la rama de `app_metadata` en una migración nueva. Cualquier otra política o función de admin de B usa la misma condición.

Funciones/vistas expuestas (todas `security invoker`, con execute y select para `anon` y `authenticated`):
| Nombre | Argumentos | Retorno | Quién la usa |
|---|---|---|---|
| `v_catalogo` | — | `id, name, slug, description, category_id, category, vendor, model_number, after_hours_allowed, serialized_units` (available), `maintenance_units, total_units` (sin damaged/lost), `stock_units, image_url` (principal) `, images jsonb` (máx. 2 URLs). Solo lo publicado. `security_invoker = true` | C (búsqueda), pantallas B |
| `v_kits` | — | `id, name, slug, description, image_url, available_count, kind, capacity, parts_count` (suma de piezas) `, is_available` (todas las piezas libres AHORA, P-18; un espacio sin piezas = true) `, items jsonb`. Solo publicados. `security_invoker = true` | C, pantallas B |
| `is_schedule_allowed(p_product_id bigint, p_starts_at timestamptz, p_ends_at timestamptz)` | equipo (null = kit o espacio), franja | `boolean`: fin > inicio; bloques de 30 min (RN-13); 08:30–17:00 y lunes a viernes en America/Guayaquil (RN-15) [PROVISIONAL P-09, P-35], salvo `after_hours_allowed` (RN-16). **No** revisa si el inicio ya pasó: eso lo tiene que validar C en `create_request` | C en `create_request` y `search_availability` |
| `bookable_units(p_product_id bigint)` | equipo | `setof assets` publicadas con estado `available` u `occupied` (excluye maintenance, damaged y lost; RN-24, RN-25) | C |
| `kit_parts(p_kit_id bigint)` | kit | `table(product_id bigint, asset_id bigint, quantity integer)`; `asset_id` null = cualquier unidad de ese equipo. Un espacio devuelve 0 filas | C (P-18) |

**Contratos del frontend** (para que C los use sin tocar código de B):
- **Fecha elegida en la URL:** `?inicio=<ISO>&fin=<ISO>` (ISO 8601 de `Date.toISOString()`), en `/explorar`, `/explorar/equipo/:id` y `/explorar/kit/:id`. No hay estado global: C la lee de la URL en el carrito. Utilidades en `features/catalogo/fechaUrl.ts`.
- **`ArticuloParaCarrito`** (`features/catalogo/carrito.ts`): `{ tipo: 'asset' | 'stock_item' | 'kit', id: number, cantidad: number, inicio: string, fin: string }`, igual que una fila de `reservation_items`. Un espacio es `tipo: 'kit'`. "Agregar al carrito" llama a **un solo adaptador**, `agregarAlCarrito(articulo)`, marcado `[PENDIENTE carril C]`: hoy no guarda nada y solo muestra el aviso. C lo reemplaza por su carrito.
- **Disponibilidad:** las pantallas de B solo hablan con `features/catalogo/disponibilidad.ts`. El adaptador llama a `search_availability(p_starts_at, p_ends_at)` por RPC. Si la función no existe, usa el estado actual de las unidades [PROVISIONAL: hasta que C publique search_availability]. B espera filas `{ kind: 'product' | 'kit' | 'space', item_id, free_units, units }`, donde `units` es una lista de `{ asset_id, status }` y cualquier `status` distinto de `available` cuenta como ocupado en esa franja.
- **Estado Ocupado de una unidad:** en el Inventario, el admin no puede elegir "Ocupado" a mano, pero sí puede pasar una unidad que ya está `occupied` a otro estado (`available`, `maintenance`, `damaged` o `lost`) [PROVISIONAL] C decide si Ocupado lo maneja solo la reserva. Si C decide que solo la reserva lo cambia, B bloquea ese `select` (y C puede reforzarlo con la política o con un trigger en su PR).
- **Nombres:** los nombres de categorías, equipos y kits vienen de la base y no se traducen (DE-17); C los muestra tal cual en el carrito y en las reservas.

Pantallas admin de la 2.ª tarea (en `features/catalogo/`): **Solicitudes** y **Hoy**, que **consumen** `v_admin_requests`, `v_today_reservations` y `change_request_status` de C.

### Carril C. Reservas
Tablas propias (propuesta):
| Tabla | Columnas clave | RLS |
|---|---|---|
| `reservations` | `id bigint identity`, `code int unique` (desde 10000 → "#R-10458"), `profile_id`, `status reservation_status`, `starts_at`, `ends_at`, `student_note varchar(280)`, `admin_note text`, `created_at`, `picked_up_at`, `returned_at`, `cancelled_by text` | Estudiante lee las suyas sin `admin_note`; admin todo |
| `reservation_items` | `id`, `reservation_id`, `asset_id null`, `stock_item_id null`, `kit_id null`, `quantity`, `starts_at`, `ends_at` | Igual que su reserva |
| `reservation_events` | `id`, `reservation_id`, `from_status reservation_status`, `to_status reservation_status`, `changed_by uuid`, `changed_at` | Lectura admin |
| `carts` | `profile_id pk`, `items jsonb`, `starts_at`, `ends_at`, `student_note`, `updated_at` (RN-08: no se vacía solo) | Cada quien el suyo; admin todos (RN-21) |

Funciones expuestas:
| Nombre | Argumentos | Retorno | Quién la usa |
|---|---|---|---|
| `search_availability(p_starts_at timestamptz, p_ends_at timestamptz, p_kind text default null, p_query text default null)` | franja, filtro (product/kit/space), texto | `table(kind text, item_id bigint, name text, free_units int, units jsonb)` (P-31: approved/in_progress/overdue ocupan; pending no, RN-10) | B (Explorar), C |
| `create_request(p_items jsonb, p_starts_at timestamptz, p_ends_at timestamptz, p_student_note text default null)` | ítems del carrito | `table(reservation_id bigint, code int)`; vacía el carrito solo al enviar (RN-05, RN-08); rechaza si `is_blocked(auth.uid())` | Carrito (C) |
| `change_request_status(p_reservation_id bigint, p_status reservation_status, p_admin_note text default null)` | reserva, nuevo estado | `reservations`; valida transiciones RN-35, RN-19 (1 h antes para estudiante), RN-18 sin motivo; recalcula Conflicto | B (Solicitudes, Hoy), C (cancelar) |
| `v_admin_requests` | — | reserva + estudiante + `has_conflict boolean`, `conflicts_with bigint` (RN-36) | B |
| `v_today_reservations` | — | reservas que retiran o devuelven hoy (America/Guayaquil) | B (Hoy) |
| `mark_expired()` | — | `void`; approved → not_picked_up a los 30 min del inicio (RN-20), in_progress → overdue al pasar la hora de devolución (RN-35). Qué pasa con una `pending` cuyo inicio ya pasó no está en el PRD: se pregunta en la spec 03 | pg_cron (C) |

Tipos TS que C publica en `features/reservas/tipos.ts`: `ItemCarrito`, `Solicitud`, `ResultadoDisponibilidad` (derivados de `database.ts`).

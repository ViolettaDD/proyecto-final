# Decisiones del equipo

Registro de decisiones técnicas y de todo lo [PROVISIONAL]. Las decisiones del cliente (D-xx) y las reglas (RN-xx) están en el [PRD](prd/prd.md) y mandan sobre esto.
Formato: ID, fecha, decisión, por qué, estado. Lo nuevo va al final.

## Decisiones tomadas

| ID | Fecha | Decisión | Por qué | Estado |
|---|---|---|---|---|
| DE-01 | 2026-11-30 | Equipo: Emilse Simbaña, Ariana Puerta y Violetta Delle-Donne. Herramienta de IA: solo Claude Code (no Codex). | Una sola fuente de instrucciones (AGENTS.md + CLAUDE.md). | Firme |
| DE-02 | 2026-11-30 | Stack: Vite + React + TypeScript estricto, react-router, supabase-js, i18next (es/en), Vitest + Testing Library, Playwright (un humo e2e), ESLint. | Rápido de montar y lo conocemos. | Firme |
| DE-03 | 2026-11-30 | Backend: Supabase alojado (Postgres, Auth, Storage, RLS), Edge Functions y pg_cron. | D-40: el cliente pidió Supabase. | Firme |
| DE-04 | 2026-11-30 | Despliegue: Render como sitio estático (`render.yaml`), con rewrite SPA a `/index.html`. | Gratis y simple para un SPA. | Firme |
| DE-05 | 2026-11-30 | No usamos base local ni Docker. Todas trabajamos contra el proyecto alojado; solo su dueña aplica migraciones. | El proyecto está en la cuenta de otra integrante y no hay tiempo para montar local. | Firme |
| DE-06 | 2026-11-30 | El catálogo provisional ya existe en el proyecto alojado (products, assets, stock_items, kits, kit_items, categories, product_images, v_catalogo, v_kits). Es del carril B. | Ya tiene datos para el demo. | Firme |
| DE-07 | 2026-11-30 | TypeScript fijado en 6.0.x (el template de Vite trae 7.0, que typescript-eslint aún no soporta). Lint con ESLint 9 en vez de oxlint. | Que lint y typecheck corran hoy. | Firme |
| DE-08 | 2026-11-30 | Rutas y menú se descubren con `import.meta.glob` desde `features/*/routes.tsx` y `features/*/nav.ts`. | Nadie edita un archivo compartido al sumar pantallas. | Firme |
| DE-09 | 2026-11-30 | Locales: un JSON por carril en `app/src/i18n/locales/{es,en}/` (common, acceso, catalogo, reservas), español por defecto. | Cada dueña edita solo su archivo (RN-34). | Firme |
| DE-10 | 2026-11-30 | `supabase/config.jsonc` en lugar de `config.toml`. | Es lo que genera `supabase init` con la CLI 3.x; misma información. | Firme |
| DE-11 | 2026-11-30 | `npm run test` pasa por `app/scripts/vitest.mjs`, que pone en mayúscula la letra de unidad. | En Windows, con la terminal en `c:\` (VS Code), Vitest 5 carga su módulo dos veces y falla todo. | Firme |
| DE-12 | 2026-11-30 | Pantallas admin Hoy y Solicitudes viven en `features/catalogo` (carril B). | Son la 2.ª tarea de B; consumen funciones de C. | Firme |
| DE-14 | 2026-11-30 | **Esquema de base de datos en inglés** (tablas, columnas, enums, valores, funciones, vistas), para coincidir con las tablas existentes del catálogo. El código TS sigue en español y usa los valores de la base; la interfaz se traduce por i18n. Reemplaza la convención anterior (esquema en español). | Las tablas que ya existen (`products`, `assets`…) están en inglés y renombrarlas rompería el catálogo; un esquema mezclado confunde. Ninguna tabla nueva estaba aplicada, así que el cambio no costó nada. | Firme |
| DE-13 | 2026-11-30 | Nombres en inglés de estados de unidad ("Available", "In use", "Maintenance", "Damaged", "Lost") y de cuenta: propuestos por el equipo, DESIGN.md no los define. | RN-34 pide todo traducido. | [PROVISIONAL] |
| DE-15 | 2026-12-01 | Carril B (spec 02): para la demo, el retiro y la devolución son de 08:30 a 17:00, de lunes a viernes, **fijos** (`is_schedule_allowed` y `features/catalogo/horario.ts`). Que el admin los configure (P-09, P-35: `item_schedules`, `business_days`) queda para después. | No alcanza el tiempo para la demo del 2 dic. El PRD dice que el admin los configura; esto es el "mientras tanto". | [PROVISIONAL P-09, P-35] |
| DE-16 | 2026-12-01 | Carril B (spec 02): la política UPDATE de `assets` usa `is_admin()` **o** `app_metadata.role = 'admin'`. `is_admin()` existe en la base alojada (la aplicó el carril A directo) pero **no tiene migración en el repo**, así que la migración `20261201120000` falla en una base nueva hasta que A suba la suya. El tag `[PROVISIONAL PR-04]` del comentario se refiere a esta dependencia. | Que funcione hoy en la base alojada sin escribir el esquema de A. | [PROVISIONAL] hasta que A suba `is_admin()` |
| DE-17 | 2026-12-01 | Nombres de categorías, equipos y kits vienen de la base y no se traducen; RN-34 aplica a los textos de interfaz. | Son datos del inventario del cliente, igual que los nombres de los equipos. Decidido por la dueña del carril B. | Firme |
| DE-18 | 2026-12-02 | Desde 1024 px el menú va a la izquierda, con Kits y Espacios como atajos de Explorar. Reemplaza la barra arriba de DESIGN.md §6. | Mockup de escritorio en `docs/diseno/`, pedido por Ariana. | Por confirmar en el grupo |
| DE-19 | 2026-12-02 | `jspdf` para el comprobante (se descarga solo al pedirlo) y `@electric-sql/pglite` (desarrollo) para probar el SQL real sin base local. | Gratis y sin servicios externos. | Por confirmar en el grupo |
| DE-20 | 2026-12-15 | Catálogo completo del cliente (508 productos) cargado en la base alojada **sin** correr su `catalogo.sql` tal cual: se vacían las tablas del catálogo y las reservas de prueba con `truncate` sin `cascade`, se llenan con los mismos `insert`, se cambian las URLs de las fotos al bucket `catalogo` y se marcan por nombre los espacios y las computadoras (`supabase/seeds/02_catalogo.sql`). El script y los datos quedan solo en `docs/fuentes/` (ignorada). Procedimiento en `supabase/README.md`. | El `drop … cascade` del script del profesor borra las vistas, políticas y columnas de B y C. Los datos son del cliente y no se suben al repo. | Firme |
| DE-21 | 2026-12-12 | Carril A (spec 01, D-48): la contraseña tiene **mínimo 8 caracteres**, igual en la página (`features/acceso/clave.ts`) y en Auth > Providers > Email ("Minimum password length"). Que ya creó su contraseña se marca con `user_metadata.password_set`; es solo una marca de pantalla, no de seguridad. | El cliente no dijo un largo; 8 es lo que recomiendan las guías actuales y Supabase lo permite sin plan pago. | [PROVISIONAL] |
| DE-22 | 2026-12-15 | Carril A (spec 01 §4.1): la primera vez y "olvidé mi contraseña" van con un **enlace** al correo, no con un código. El enlace vuelve a `/acceso/clave` con la sesión; si venció o ya se usó, la página lo dice y deja pedir otro. Reemplaza el código de acceso elegido el 1 dic. | La plantilla "Magic Link" no se puede editar sin plan pago o SMTP propio, así que el correo no puede traer el código. El riesgo de que el antivirus gaste el enlace queda en DT-A8. | [PROVISIONAL] |
| DE-23 | 2026-12-15 | Carril A (spec 01 §5): al dar de alta a un estudiante, `crear-estudiante` le manda el enlace para crear su contraseña; el admin puede reenviarlo con "Reenviar acceso" (activas y bloqueadas). Si el correo no sale, la cuenta queda creada igual. | Así el estudiante no tiene que saber que debe pedir el enlace la primera vez. Decisión del equipo: falta llevársela al cliente (spec 01, Q-K4). | [PROVISIONAL] |
| DE-24 | 2026-12-15 | Carril B (spec 02c, H-E4-02, RN-21, D-45): el administrador edita los artículos de una reserva. (1) Solo `pending` o `approved`. (2) Solo cambian los artículos: agregar, quitar y la cantidad de un equipo sin número; cambiar de unidad es quitar y agregar; las fechas no cambian. (3) Siempre queda al menos 1 artículo; para quitar todo se rechaza o se cancela. (4) Lo nuevo tiene que estar libre en la franja sin contarse a sí misma (`reservation_private.shortages(…, p_exclude => id)`); las En espera de otros no bloquean (RN-10). (5) Fuera de alcance: editar carritos, avisar al estudiante e historial de cambios (deuda técnica). | Pedido del cliente el 2 dic (D-45). Decidido por la dueña del carril B. | Firme |
| DE-25 | — | Carril B (spec 02d, H-E2-08, D-47): agregar y quitar equipos desde Inventario. (1) Agregar equipo pide nombre, categoría y o unidades numeradas (1 a 50) o cantidad sin número (1 a 999), y queda publicado. (2) Unidades nuevas "<nombre> #n" siguiendo el número más alto. (3) Una unidad se borra solo si nunca se reservó ni es pieza de un kit; si no, se le cambia el estado. (4) La cantidad sin número no baja de lo reservado: Aprobadas que no terminan, y En curso o Atrasadas sin devolver. (5) "Quitar del catálogo" despublica sin borrar. Fuera: fotos, editar nombre o categoría, kits. [PROVISIONAL] los rangos. | El cliente pidió agregar y quitar equipos desde la página (D-47). | Provisional |
| DE-26 | — | Carril B (spec 02e, H-E2-06, D-43, P-18): armar y cambiar kits y espacios desde Inventario. (1) Se crean sin publicar; un kit sin piezas no se publica, un espacio sí. (2) "Cualquier unidad" se suma a la pieza existente del mismo equipo, con un total de 1 a 20; una unidad concreta no se repite y no puede estar Dañada ni Extraviada. La última pieza de un kit publicado no se quita: primero se quita del catálogo. (3) Un kit ya reservado no se borra: se despublica. (4) Cambiar piezas con reservas activas está permitido (se recalculan, P-18). Fuera: fotos y descripción. Capacidad de un espacio: 1 a 500 personas, opcional. [PROVISIONAL] los rangos de cantidad y capacidad. | El cliente volvió a pedir armar los kits desde la página (D-43). | Provisional |
| DE-27 | — | Íconos: Material Symbols Outlined, como en Figma. Un solo `<Icono>` compartido (`app/src/components/Icono.tsx`) con los trazos copiados en `iconos-trazos.ts`, que genera `npm run iconos`; sin dependencias ni fuente web. El activo del menú va relleno. Material no tiene trípode: se usa `videocam`; kit es `home_repair_service`. | Una sola familia de íconos en Figma y en la página, sin pedir nada a internet al cargar. | Firme |

## Esquema de la base: pendiente de completar

- El 30 nov no hay CLI enlazado ni base local. El esquema se completa **con las consultas SQL** de [docs/specs/00-modelo-datos/README.md](specs/00-modelo-datos/README.md#pendiente-de-baseline), que la dueña del proyecto corre en el SQL Editor y pega en el chat del agente.
- Ya tenemos un primer resultado en [docs/esquema-inicial/](esquema-inicial/) (columnas y políticas). Con eso se escribió un **borrador** de baseline (`supabase/migrations/20261130000000_catalogo_baseline_esquema_existente.sql`) y de `app/src/types/database.ts`. Faltan llaves, índices, definiciones de vistas y estado de RLS.
- Cuando la dueña tenga `npx supabase login`, `npm run db:types` reemplaza `database.ts` y el baseline se compara con `supabase db dump --schema-only`.

## [PROVISIONAL]

| ID | Qué | Mientras tanto | Depende de |
|---|---|---|---|
| PR-01 | Acceso | No hay registro ni login con Google (RN-02). El administrador da de alta correos institucionales; solo esos reciben el enlace al correo (`shouldCreateUser: false`), con el que crean o recuperan su contraseña (RN-03, D-48, DE-22). En el dashboard: Auth > "Allow new users to sign up" apagado. | P-05 (TI de la USFQ) |
| PR-02 | Dominio institucional | Es un dato configurable (tabla de configuración del carril A), no se escribe fijo en el código. | P-30 |
| PR-03 | Correos transaccionales | Proveedor por definir. Sugerencia: Resend llamado desde la Edge Function `enviar-correo`. La clave va como secreto de la función, nunca en el repo. | Equipo |
| PR-04 | Rol y estado de cuenta en `useSession()` | Hasta que exista la tabla `profiles` (carril A), se lee `app_metadata.role` del usuario y `estadoCuenta = 'active'`. Stub marcado en `app/src/app/AuthProvider.tsx`. | Spec 01 |
| PR-05 | Sesión simulada en desarrollo | Con `VITE_SESION_SIMULADA=student` (o `admin`) en `app/.env.local` y solo en `npm run dev`, la app entra sin login para que B y C vean sus pantallas antes de que A termine el acceso. Nunca funciona en build. | Spec 01 |
| PR-06 | Bodega COCOA | Usa una cuenta de administrador; no hay tercer rol. | P-03 |
| PR-07 | Disponibilidad | Una reserva Aprobada (o En curso / Atrasada) ocupa la unidad en esa franja; En espera no aparta nada. | P-31, RN-10 |
| PR-08 | Choques | El sistema deja aprobar la segunda, pero muestra la marca Conflicto y avisa que hay una anterior con prioridad. | P-32, RN-11 |
| PR-09 | Recordatorios | 24 h antes del inicio y 1 h antes de la devolución. | P-13 |
| PR-10 | Correo al cancelar | Al estudiante y a los administradores. | P-14 |
| PR-11 | Correo al rechazar | Se manda (RN-29). | P-41 |
| PR-12 | Carrito y sesión | Tras 1 h sin cambios se cierra la sesión, el carrito se queda guardado en la base. | P-33, P-07 |
| PR-13 | Paleta y tipografía | Valores de DESIGN.md; Montserrat en lugar de Nexa si no hay licencia. | P-42 |
| PR-14 | Estado de unidad Dañado/Extraviado | Se incluyen en el enum `unit_status` como `damaged` y `lost` (RN-38). | Spec 02 |

## Riesgos detectados en el esquema existente

Los dos riesgos que vimos el 30 nov ya se resolvieron el 1 dic, con las migraciones del carril B:

- La política "usuarios autenticados editan" de `assets` se cambió por `assets_update_admin`: solo un administrador cambia unidades (`20261201120000_catalogo_assets_update_admin_only.sql`, DE-16).
- `v_catalogo` y `v_kits` se recrearon con `security_invoker = true` (`20261201120200_catalogo_normalize_asset_status.sql`).

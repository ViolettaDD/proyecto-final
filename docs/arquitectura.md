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
  Auth               ── enlace mágico, shouldCreateUser:false [PROVISIONAL P-05]
  Storage            ── fotos reales del inventario (carril B)
  Edge Functions     ── crear-estudiante, enviar-enlace-acceso, enviar-correo (carril A; service_role solo aquí)
  pg_cron            ── recordatorios y fin de bloqueos (A); vencimientos de reservas (C)
```

Reglas de capa:
- El frontend **nunca** usa la service_role. Todo lo privilegiado pasa por una función SQL `security definer` con chequeo de rol o por una Edge Function.
- Entre carriles, el contrato es una **función SQL o una vista**, no la tabla interna. Así la dueña puede cambiar su tabla sin romper a las demás.
- La lógica de negocio que debe ser cierta para todos (transiciones, disponibilidad, bloqueos) vive en SQL. El frontend la refleja (`lib/estados.ts`) para mostrar, no para decidir.

## Estructura de carpetas

```
AGENTS.md  CLAUDE.md  render.yaml  .env.example
.claude/        settings.json, skills/, agents/, scripts/hooks/
.github/        workflows/ci.yml, pull_request_template.md
docs/           prd/, diseno/, esquema-inicial/, arquitectura.md, decisiones.md, reparto.md
specs/          _plantilla/, 00-modelo-datos/, 01-acceso-y-cuentas/, 02-catalogo-e-inventario/, 03-reservas/
scripts/        crear-usuarios-demo.mjs (Node, service_role desde scripts/.env.local)
supabase/       config.toml, migrations/, seeds/, functions/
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
- `rol`: `'estudiante' | 'administrador' | null`; `estadoCuenta`: `'activa' | 'bloqueada' | 'dada_de_baja' | null`.
- Lee `supabase.auth` y la fila del usuario en `perfiles` (carril A). [PROVISIONAL PR-04] Mientras no exista `perfiles`, usa `app_metadata.rol`.
- `GuardiaRol` redirige a `/acceso` sin sesión, y al inicio de su rol si el rol no corresponde (`/` estudiante, `/admin/hoy` administrador).

## Tipos compartidos (migración `..._base_enums_compartidos.sql`)
| Enum | Valores | Fuente |
|---|---|---|
| `estado_reserva` | en_espera, aprobada, rechazada, cancelada, no_retirada, en_curso, atrasada, finalizada | RN-35 |
| `estado_unidad` | disponible, ocupado, mantenimiento, danado, extraviado | RN-25, RN-38 |
| `rol_usuario` | estudiante, administrador | D-01, P-03 |
| `estado_cuenta` | activa, bloqueada, dada_de_baja | RN-37 |
Espejo en TypeScript: `app/src/lib/estados.ts` (con transiciones como datos). Si cambian, cambian los dos en el mismo PR.

---

## Contratos por carril (BORRADOR)

### Carril A. Acceso, cuentas y correos
Tablas propias (propuesta):
| Tabla | Columnas clave | RLS |
|---|---|---|
| `perfiles` | `id uuid pk → auth.users`, `correo text unique`, `nombre text`, `rol rol_usuario`, `estado_cuenta estado_cuenta`, `bloqueada_hasta timestamptz null`, `creado_en` | Cada quien lee su fila; admin lee y edita todas |
| `correos_autorizados` | `correo text pk`, `rol rol_usuario`, `creado_por uuid`, `creado_en` | Solo admin |
| `bloqueos` | `id`, `perfil_id`, `motivo text ('atraso'\|'dano')`, `reserva_id bigint null`, `desde`, `hasta`, `levantado_en null`, `levantado_por null` | Estudiante lee los suyos; admin todo |
| `configuracion` | `clave text pk`, `valor jsonb` (dominio institucional [PROVISIONAL P-30], recordatorios) | Lectura autenticados; escritura admin |

Funciones expuestas:
| Nombre | Argumentos | Retorno | Quién la usa |
|---|---|---|---|
| `es_admin()` | — | `boolean` (security definer, estable) | **Todas** las políticas RLS de B y C |
| `puede_solicitar(p_perfil uuid)` | perfil | `boolean` (activa y sin bloqueo vigente) | C en `crear_solicitud` (RN-22, RN-04) |
| `bloquear_estudiante(p_perfil uuid, p_motivo text, p_reserva bigint)` | perfil, motivo, reserva | `bloqueos` (14 días, RN-22/23) | C al pasar Atrasada → Finalizada; B/admin al marcar daño |
| `desbloquear_estudiante(p_perfil uuid)` | perfil | `void` (admin, P-38) | Pantalla Estudiantes |

Edge Functions (`supabase/functions/`): `crear-estudiante` (admin da de alta un correo), `enviar-enlace-acceso` (valida dominio y lista; llama `signInWithOtp` con `shouldCreateUser:false`), `enviar-correo` (`{ tipo, reserva_id }`; tipos: solicitud_admin, aprobada, rechazada, cancelada, recordatorio_inicio, recordatorio_devolucion). pg_cron: recordatorios (PR-09) y fin de bloqueos vencidos.

### Carril B. Catálogo e inventario
Tablas propias: existentes `categories`, `products`, `assets` (unidades numeradas, RN-12), `stock_items` (sin número, por cantidad), `kits`, `kit_items`, `product_images` (máx. 2 por producto, RN-26), vistas `v_catalogo`, `v_kits`. Propuestas: `horarios_articulo` (`product_id`, `dia_semana`, `abre time`, `cierra time`, `fuera_de_horario boolean` para computadoras RN-16), `dias_laborables` (P-35), y cómo modelar **espacios** (hoy están como kits; decidir en spec 02).
Cambios pendientes que propone B: `assets.status text` → `estado_unidad`; política UPDATE de `assets` solo admin.

Funciones/vistas expuestas:
| Nombre | Argumentos | Retorno | Quién la usa |
|---|---|---|---|
| `v_catalogo`, `v_kits` | — | filas de catálogo (ya existen) | C (búsqueda), pantallas B |
| `horario_permitido(p_product bigint, p_inicio timestamptz, p_fin timestamptz)` | artículo, franja | `boolean` (bloques de 30 min RN-13; retiro/devolución 08:30–17:00 RN-15 salvo RN-16) | C en `crear_solicitud` y `buscar_disponibilidad` |
| `unidades_reservables(p_product bigint)` | artículo | `setof assets` con estado `disponible`/`ocupado` (excluye mantenimiento, dañado, extraviado; RN-24/25) | C |
| `piezas_de_kit(p_kit bigint)` | kit | `table(product_id, asset_id, cantidad)` | C (kit libre solo si todas sus piezas lo están, P-18) |

Pantallas admin de la 2.ª tarea (en `features/catalogo/`): **Solicitudes** y **Hoy**, que **consumen** `v_solicitudes_admin`, `v_reservas_hoy` y `cambiar_estado_solicitud` de C.

### Carril C. Reservas
Tablas propias (propuesta):
| Tabla | Columnas clave | RLS |
|---|---|---|
| `reservas` | `id bigint identity`, `codigo int unique` (desde 10000 → "#R-10458"), `perfil_id`, `estado estado_reserva`, `inicio`, `fin`, `nota_externa varchar(280)`, `nota_interna text`, `creada_en`, `retirada_en`, `devuelta_en`, `cancelada_por text` | Estudiante lee las suyas sin `nota_interna`; admin todo |
| `reserva_items` | `id`, `reserva_id`, `asset_id null`, `stock_item_id null`, `kit_id null`, `cantidad`, `inicio`, `fin` | Igual que su reserva |
| `reserva_eventos` | `id`, `reserva_id`, `de estado_reserva`, `a estado_reserva`, `por uuid`, `en` | Lectura admin |
| `carritos` | `perfil_id pk`, `items jsonb`, `inicio`, `fin`, `nota_externa`, `actualizado_en` (RN-08: no se vacía solo) | Cada quien el suyo; admin todos (RN-21) |

Funciones expuestas:
| Nombre | Argumentos | Retorno | Quién la usa |
|---|---|---|---|
| `buscar_disponibilidad(p_inicio timestamptz, p_fin timestamptz, p_tipo text default null, p_texto text default null)` | franja, filtro (producto/kit/espacio), texto | `table(tipo text, articulo_id bigint, nombre text, unidades_libres int, unidades jsonb)` (P-31: Aprobada/En curso/Atrasada ocupan; En espera no, RN-10) | B (Explorar), C |
| `crear_solicitud(p_items jsonb, p_inicio timestamptz, p_fin timestamptz, p_nota_externa text default null)` | ítems del carrito | `table(reserva_id bigint, codigo int)`; vacía el carrito solo al enviar (RN-05, RN-08); exige `puede_solicitar` | Carrito (C) |
| `cambiar_estado_solicitud(p_reserva bigint, p_estado estado_reserva, p_nota_interna text default null)` | reserva, nuevo estado | `reservas`; valida transiciones RN-35, RN-19 (1 h antes para estudiante), RN-18 sin motivo; recalcula Conflicto | B (Solicitudes, Hoy), C (cancelar) |
| `v_solicitudes_admin` | — | reserva + estudiante + `en_conflicto boolean`, `conflicto_con bigint` (RN-36) | B |
| `v_reservas_hoy` | — | reservas que retiran o devuelven hoy (America/Guayaquil) | B (Hoy) |
| `marcar_vencidas()` | — | `void`; En espera/Aprobada → No retirada a los 30 min (RN-20), En curso → Atrasada | pg_cron (C) |

Tipos TS que C publica en `features/reservas/tipos.ts`: `ItemCarrito`, `Solicitud`, `ResultadoDisponibilidad` (derivados de `database.ts`).

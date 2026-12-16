# Tareas — Spec 02 Catálogo e inventario

> Tareas pequeñas, en orden. Cada una termina en un commit. Se marca `[x]` cuando cumple su "Terminado" y pasó `phase-gate`.

## Rama `feat/catalogo-explorar-por-fecha`

### T1. Migraciones del catálogo y semilla
- **Qué:** las 4 migraciones de la spec §5 (política UPDATE solo admin, `kits.kind`/`capacity`, `products.after_hours_allowed`, `assets.status` pasado al enum `unit_status`, `v_catalogo` y `v_kits` recreadas con `security_invoker`, `is_schedule_allowed`, `bookable_units`, `kit_parts`) y `supabase/seeds/02_catalogo.sql`.
- **Criterios:** CA-17, CA-18 (RLS), CA-3 (horario en SQL)
- **Terminado cuando:** la dueña aplica el SQL, la prueba de RLS con `begin … rollback` da 0 filas para el estudiante y 1 para el admin, las consultas de verificación cuadran y `npm run db:types` regeneró `database.ts`.
- [x] Hecho. Aplicado el 1 dic 2026. RLS: anon 0, estudiante 0, admin 1. Verificación: `unit_status`, 3 espacios libres, máximo 2 fotos, 24 equipos visibles y horarios correctos.

### T2. Utilidades: fecha en la URL, horario y adaptadores
- **Qué:** `fechaUrl.ts` (leer y escribir `?inicio&fin`), `horario.ts` (días laborables, bloques, validación) [PROVISIONAL P-09, P-35], `disponibilidad.ts` (RPC `search_availability` con respaldo) [PROVISIONAL], `carrito.ts` (`ArticuloParaCarrito`) [PENDIENTE carril C], `api.ts` (lecturas del catálogo).
- **Criterios:** CA-3, CA-4, CA-6
- **Terminado cuando:** pruebas unitarias primero (fallan) y luego en verde.
- [x] Hecho (1 dic 2026: Vitest en verde, revisado a 360 px en ES y EN con la sesión simulada)

### T3. Inicio con "Selecciona la fecha"
- **Criterios:** CA-1 a CA-5, CA-20, CA-21
- **Archivos:** `features/catalogo/PaginaInicio.tsx`, `SelectorFecha.tsx`, `routes.tsx`, `locales/{es,en}/catalogo.json`, `tests/unit/catalogo/`
- [x] Hecho (1 dic 2026: Vitest en verde, revisado a 360 px en ES y EN con la sesión simulada)

### T4. Explorar
- **Criterios:** CA-6 a CA-10, CA-20, CA-21
- [x] Hecho (1 dic 2026: Vitest en verde, revisado a 360 px en ES y EN con la sesión simulada)

### T5. Detalle de equipo y de kit o espacio
- **Criterios:** CA-11 a CA-15, CA-20, CA-21
- [x] Hecho (1 dic 2026: Vitest en verde, revisado a 360 px en ES y EN con la sesión simulada)

## Rama `feat/catalogo-inventario`

### T6. Inventario del administrador
- **Criterios:** CA-16 a CA-19, CA-20, CA-21
- **Terminado cuando:** con la sesión simulada, guardar muestra el error de CA-18 sin romper la pantalla, y con una sesión real de admin el cambio se guarda.
- [x] Hecho. 1 dic 2026: Vitest en verde; a 360 px en ES y EN con la sesión simulada (guardar muestra el error de CA-18 y la pantalla sigue). Prueba de la dueña con su sesión real de admin: OK (pasó una unidad a Mantenimiento, recargó y se mantuvo).

## Rama `feat/catalogo-solicitudes-hoy` (2.ª tarea, [spec 02b](spec-solicitudes-hoy.md))

Plan: [docs/superpowers/plans/2026-12-02-solicitudes-hoy.md](../../superpowers/plans/2026-12-02-solicitudes-hoy.md). Hecho por Emilse con el agente el 2 dic 2026; falta la revisión de Violetta.

### T7. Lógica y datos de Solicitudes y Hoy
- **Criterios:** spec 02b CA-1, CA-4, CA-6
- [x] Hecho (2 dic 2026: `solicitudes.test.ts` y `solicitudesApi.test.ts` en verde)

### T8. Pantalla Solicitudes
- **Criterios:** spec 02b CA-1 a CA-3, CA-7
- [x] Hecho (2 dic 2026: Vitest en verde; a 360 px con sesión real de admin, 3 por revisar y una con Conflicto)

### T9. Pantalla Hoy
- **Criterios:** spec 02b CA-4, CA-7
- [x] Hecho (2 dic 2026: Vitest en verde; a 360 px con sesión real de admin, día sin retiros)

### T10. Detalle de solicitud
- **Criterios:** spec 02b CA-5 a CA-7
- [x] Hecho (2 dic 2026: Vitest en verde; a 360 px con sesión real de admin, solo lectura: no se aprobó ni rechazó nada real)

## Rama `feat/catalogo-editar-solicitud` ([spec 02c](spec-editar-solicitud.md))

### T11. Spec de editar artículos
- [x] Hecho (15 dic 2026)

### T12. Función `admin_update_reservation_items`
- **Criterios:** spec 02c CA-2 a CA-4, CA-5 (sin permiso)
- **Terminado cuando:** la dueña la aplica, la prueba en `begin … rollback` da los 5 resultados esperados y `npm run db:types` regeneró `database.ts`.
- [x] Hecho (15 dic 2026: aplicada en Supabase, la prueba en el SQL Editor dio los 5 resultados esperados y `database.ts` regenerado)

### T13. API `cambiarArticulos`
- **Criterios:** spec 02c CA-2 a CA-5
- [x] Hecho (15 dic 2026: `editarSolicitud.test.ts` en verde)

### T14. Pantalla Editar artículos y botón en el detalle
- **Criterios:** spec 02c CA-1 a CA-8
- [x] Hecho (15 dic 2026: `editarSolicitudPantalla.test.tsx` en verde)

### T15. Documentos (contrato, DE-24, deuda técnica)
- [x] Hecho (15 dic 2026)

### T16. Aviso al estudiante en la campana cuando cambian sus artículos
- **Criterios:** spec 02c CA-9 y spec 03 CA-10
- [x] Hecho (`editarSolicitudSql.test.ts` y `pantallas.test.tsx` en verde). Falta aplicar `20261216130000_reservas_event_kind.sql` y `20261216130100_catalogo_items_changed_event.sql`, en ese orden.

### T17. Agregar y quitar equipos desde Inventario (spec 02d)
- **Criterios:** spec 02d CA-1 a CA-9
- [x] Hecho (`inventarioSql.test.ts` e `inventarioEditable.test.tsx` en verde). Falta aplicar `20261216140000_catalogo_inventory_write.sql`.

### T18. Armar y cambiar kits y espacios desde Inventario (spec 02e)
- **Criterios:** spec 02e CA-1 a CA-8
- [x] Hecho (`kitsSql.test.ts` y `kitsPantalla.test.tsx` en verde). Falta aplicar `20261216150000_catalogo_kits_write.sql`.

### T19. Rediseño de Hoy con acciones en cada reserva (spec 02b CA-4 y CA-8)
- **Criterios:** spec 02b CA-4 y CA-8
- [x] Hecha. `PaginaHoy` con contadores y paneles; `FilaHoy` registra retiro y devolución (confirma si bloquea). Pruebas en `hoy.test.tsx`, `solicitudes.test.ts` y `solicitudesApi.test.ts`.

### T20. Rediseño de Solicitudes: lista y detalle lado a lado (spec 02b CA-5b y CA-9)
- **Criterios:** spec 02b CA-5b y CA-9
- [x] Hecha. Una sola ruta `/admin/solicitudes/:id?`; en la compu `PaginaSolicitudes` muestra lista y `DetalleSolicitud` lado a lado (`useEsCompu`). Detalle con columnas, caja de conflicto, nota con ícono y botones con ícono. Pruebas en `solicitudesPantalla.test.tsx` y `detalleSolicitud.test.tsx`.

### T21. Rediseño de Inventario: lista y detalle lado a lado (spec 02 CA-19b)
- **Criterios:** spec 02 CA-19b
- [x] Hecha. `PaginaInventario` con filtro por categoría, tabla y `DetalleEquipo`; diálogos con `components/Dialogo`. Pruebas en `inventario.test.tsx` e `inventarioEditable.test.tsx`.

### T22. Rediseño de Kits y espacios: lista y detalle lado a lado (spec 02e CA-9)
- **Criterios:** spec 02e CA-9
- [x] Hecha. `SeccionKits` con tabla y detalle (`TarjetaKit` como sección); alta en `components/Dialogo` lateral desde la cabecera; confirmaciones en diálogo; ícono `edit` nuevo. Pruebas en `kitsPantalla.test.tsx`.

### T23. Comprobante de solicitudes aprobadas para el admin (spec 02b CA-5c)
- **Criterios:** spec 02b CA-5c
- [x] Hecha. `BotonComprobante` en el detalle de Solicitudes; `approved_at` se lee de `v_admin_requests` (sin migración). Pruebas en `detalleSolicitud.test.tsx`.

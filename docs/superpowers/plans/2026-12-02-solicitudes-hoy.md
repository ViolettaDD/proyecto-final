# Solicitudes y Hoy del administrador — plan de implementación

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Reemplazar los marcadores de `/admin/solicitudes` y `/admin/hoy` y agregar `/admin/solicitudes/:id`, usando las vistas y la función de C.

**Architecture:** Lógica pura en `solicitudes.ts`, acceso a datos en `solicitudesApi.ts` (cliente sin tipos, como `reservas/api.ts`, porque `database.ts` aún no trae lo de C) y tres páginas en `features/catalogo/`. Las páginas cargan con `useCarga` y muestran `Cargando` / `Vacio` / `ErrorPantalla`.

**Tech Stack:** React 19, react-router 8, supabase-js 2, i18next, Vitest + Testing Library.

**Spec:** [docs/specs/02-catalogo-e-inventario/spec-solicitudes-hoy.md](../../specs/02-catalogo-e-inventario/spec-solicitudes-hoy.md)

## Global Constraints
- Solo se tocan `app/src/features/catalogo/`, `locales/{es,en}/catalogo.json`, `tests/unit/catalogo/` y los docs del carril B. Nada de `features/acceso`, `features/reservas`, `app/src/app/`, migraciones ni `database.ts`.
- Estilos solo con variables de `tokens.css`. Textos solo por i18n, en es y en.
- Horas 24 h en `America/Guayaquil` (`lib/fechas.ts`). Código con `formatearCodigoReserva` ("#R-10458").
- Botones: `Boton` (`principal` uno por pantalla, `peligro` siempre confirma). 48 px, foco visible.
- Commits `catalogo: …`, uno por tarea, sin push.

## Review Focus
1. Otro admin ya cambió la solicitud → `reservas.invalid_transition`: el detalle muestra el error y recarga (T5).
2. Aprobar una con unidad tomada por otra aprobada → `reservas.conflict` con `detail` `{"conflicts_with_code":10439}`: el mensaje nombra "#R-10439"; con código null, dice "una unidad no está disponible" (T1, T5).
3. Doble toque en Aprobar de la lista: una sola llamada (T3).
4. `:id` no numérico o inexistente → "No encontramos esta solicitud", sin error rojo (T2, T5).
5. Devolución de una En curso cuya hora de fin ya pasó pero el cron aún no la marcó Atrasada: también avisa del bloqueo (T1).

---

### Task 1: Lógica pura (`solicitudes.ts`)

**Files:** Create `app/src/features/catalogo/solicitudes.ts`. Test `app/tests/unit/catalogo/solicitudes.test.ts`.

**Interfaces — Produces:**
```ts
export interface ArticuloSolicitud { id: number; kind: string | null; name: string; unit_label: string | null; quantity: number; image_url: string | null }
export interface SolicitudAdmin {
  id: number; code: number; status: EstadoReserva; starts_at: string; ends_at: string; created_at: string
  status_changed_at: string; returned_at: string | null; student_note: string | null; cancelled_by: 'student' | 'admin' | null
  full_name: string | null; email: string; admin_note: string | null
  has_conflict: boolean; conflicts_with: number | null; conflicts_with_code: number | null
  items_count: number; items: ArticuloSolicitud[]
}
export interface SolicitudHoy extends SolicitudAdmin { picks_up_today: boolean; returns_today: boolean }
export type Pestana = 'por_revisar' | 'aprobadas' | 'historial'
export const MAX_HISTORIAL = 50
export function repartirPestanas(s: SolicitudAdmin[]): Record<Pestana, SolicitudAdmin[]>
export function agruparHoy(s: SolicitudHoy[]): { atrasadas: SolicitudHoy[]; retiros: SolicitudHoy[]; devoluciones: SolicitudHoy[] }
export type AccionAdmin = 'aprobar' | 'rechazar' | 'retiro' | 'cancelar' | 'devolucion'
export const ESTADO_DE_ACCION: Record<AccionAdmin, EstadoReserva> // aprobar→approved, rechazar→declined, retiro→in_progress, cancelar→cancelled, devolucion→completed
export function accionesDe(estado: EstadoReserva): AccionAdmin[]
export function devolucionBloquea(s: Pick<SolicitudAdmin, 'status' | 'ends_at'>, ahora: Date): boolean
export class ErrorSolicitud extends Error { codigo: string; conflictoCon: number | null }
export function errorDeSolicitud(e: unknown): ErrorSolicitud
```

- [ ] **Step 1: Pruebas que fallan**
  - `repartirPestanas`: pending → por_revisar por `created_at` ascendente; approved → aprobadas por `starts_at` ascendente; el resto → historial por `status_changed_at` descendente, máximo 50 (con 51 filas quedan 50).
  - `agruparHoy`: overdue → atrasadas (por `ends_at`); approved + `picks_up_today` → retiros (por `starts_at`); in_progress + `returns_today` → devoluciones (por `ends_at`); completed y not_picked_up no aparecen; approved sin `picks_up_today` no aparece.
  - `accionesDe`: pending → `['aprobar','rechazar']`; approved → `['retiro','cancelar']`; in_progress y overdue → `['devolucion']`; declined/cancelled/not_picked_up/completed → `[]`. Cada `ESTADO_DE_ACCION[a]` cumple `puedeTransicionar(estado, …)`.
  - `devolucionBloquea`: overdue → true; in_progress con `ends_at` 1 min antes de `ahora` → true; 1 min después → false.
  - `errorDeSolicitud({ message: 'reservas.conflict', details: '{"conflicts_with_code":10439}' })` → `codigo 'conflict'`, `conflictoCon 10439`; `details` null → `conflictoCon null`; `{ message: 'reservas.invalid_transition' }` → `'invalid_transition'`; `new TypeError('Failed to fetch')` → `'generico'`.
- [ ] **Step 2:** `npm run test -- solicitudes.test` → FAIL (módulo no existe).
- [ ] **Step 3:** Implementar. supabase-js deja el `detail` de Postgres en `error.details`. JSON inválido → `conflictoCon null`.
- [ ] **Step 4:** `npm run test -- solicitudes.test` → PASS.
- [ ] **Step 5:** Commit `catalogo: lógica de Solicitudes y Hoy (pestañas, grupos, acciones, errores)`.

### Task 2: Datos (`solicitudesApi.ts`)

**Files:** Create `app/src/features/catalogo/solicitudesApi.ts`. Test `app/tests/unit/catalogo/solicitudesApi.test.ts`.

**Interfaces:**
- Consumes: tipos y `errorDeSolicitud` de T1.
- Produces (cada función con `bd: SupabaseClient = cliente por defecto` como último parámetro):
  - `listarSolicitudes(): Promise<SolicitudAdmin[]>` → `from('v_admin_requests').select(COLUMNAS).order('created_at')`
  - `listarHoy(): Promise<SolicitudHoy[]>` → `from('v_today_reservations')…`
  - `leerSolicitud(id: number): Promise<SolicitudAdmin | null>` → id no entero positivo: `null` sin llamar; `.eq('id', id).maybeSingle()`
  - `cambiarEstado(id: number, estado: EstadoReserva, nota?: string): Promise<void>` → `rpc('change_request_status', { p_reservation_id, p_status, p_admin_note: nota?.trim() || null })`; si hay error lanza `errorDeSolicitud(error)`.

- [ ] **Step 1: Pruebas que fallan**, con un cliente falso que registra llamadas: nombres de vista y orden; `leerSolicitud(NaN)` y `leerSolicitud(-1)` → null sin consultar; `cambiarEstado(5,'approved','  ')` manda `p_admin_note: null`; con error `{message:'reservas.conflict', details:'{"conflicts_with_code":7}'}` lanza `ErrorSolicitud` con `conflictoCon 7`; un error de lectura se propaga.
- [ ] **Step 2:** Correr → FAIL.
- [ ] **Step 3:** Implementar.
- [ ] **Step 4:** Correr → PASS.
- [ ] **Step 5:** Commit `catalogo: datos de Solicitudes y Hoy desde las vistas de C`.

### Task 3: Pantalla Solicitudes

**Files:** Create `TarjetaSolicitud.tsx`, `PaginaSolicitudes.tsx` y `Solicitudes.module.css` (compartido por las tres pantallas) en `features/catalogo/`. Modify `routes.tsx`, `locales/{es,en}/catalogo.json` (bloque `admin`). Test `tests/unit/catalogo/solicitudes.test.tsx` (con `vi.mock` de `solicitudesApi`, como `inventario.test.tsx`).

**Interfaces:**
- `TarjetaSolicitud({ solicitud, hora?: 'retiro' | 'devolucion', accion?: ReactNode })`: es un `Link` a `/admin/solicitudes/:id` con el código, `EtiquetaEstado`, la marca Conflicto (`EtiquetaEstado estado="conflict"` + "Choca con #R-x"), el nombre (o el correo si no hay nombre), `formatearRangoFechas`, "N artículos" y, si se pasa `hora`, "Retiro 09:00" o "Devolución 15:00". El botón `accion` va **fuera** del `Link`.
- Claves i18n (es/en): `admin.pestanas.{por_revisar,aprobadas,historial}`, `admin.articulos_one/other`, `admin.chocaCon`, `admin.aprobar`, `admin.aprobando`, `admin.aprobada` (aviso), `admin.vacio.{por_revisar,aprobadas,historial}`, `admin.errorCarga`, `admin.retiroA`, `admin.devolucionA`.

- [ ] **Step 1: Pruebas que fallan**
  - Las pestañas muestran su número; Por revisar va primero, con la más antigua arriba.
  - Una tarjeta sin conflicto tiene "Aprobar"; una con conflicto no lo tiene y muestra "Conflicto" y "Choca con #R-10439".
  - Aprobar llama `cambiarEstado(id,'approved')` una sola vez, aunque se haga doble clic; luego recarga y muestra el aviso "Solicitud aprobada.".
  - Si aprobar falla con `ErrorSolicitud('conflict', 10439)`, aparece una alerta con "#R-10439".
  - Lista vacía → texto de vacío; error de carga → "Reintentar".
- [ ] **Step 2:** Correr → FAIL.
- [ ] **Step 3:** Implementar y cambiar en `routes.tsx` el marcador de `/admin/solicitudes` por `<PaginaSolicitudes />`.
- [ ] **Step 4:** Correr → PASS.
- [ ] **Step 5:** Commit `catalogo: pantalla Solicitudes con pestañas, conflicto y aprobar desde la lista`.

### Task 4: Pantalla Hoy

**Files:** Create `PaginaHoy.tsx`. Modify `routes.tsx`, `catalogo.json` (`admin.hoy.{atrasadas,retiros,devoluciones,vacio}`). Test `tests/unit/catalogo/hoy.test.tsx`.

- [ ] **Step 1: Pruebas que fallan:** los tres encabezados con su número y en orden; un grupo vacío no se muestra; sin datos → "Hoy no hay retiros ni devoluciones."; las tarjetas de retiro muestran "Retiro 09:00" y las de devolución "Devolución 15:00" (horas en Guayaquil); cada tarjeta enlaza a `/admin/solicitudes/:id`.
- [ ] **Step 2:** Correr → FAIL.
- [ ] **Step 3:** Implementar (usa `agruparHoy` y `TarjetaSolicitud` con `hora`) y reemplazar el marcador de `/admin/hoy`. Si ya no quedan rutas que lo usen, borrar `PaginaMarcador.tsx` y sus claves.
- [ ] **Step 4:** Correr → PASS.
- [ ] **Step 5:** Commit `catalogo: pantalla Hoy con atrasadas, retiros y devoluciones`.

### Task 5: Detalle de la solicitud

**Files:** Create `PaginaDetalleSolicitud.tsx`. Modify `routes.tsx` (`{ path: '/admin/solicitudes/:id', acceso: ['admin'] }`) y `catalogo.json`:
- `admin.frases.<estado>` con la frase del admin de DESIGN.md §8. Para `cancelled` hay dos: `cancelled_student` y `cancelled_admin`.
- Para `overdue`, `in_progress` y `completed`, `{{hora}}` con la hora de fin o de devolución.
- `admin.detalle.*`: estudiante, fechaUso, articulos, notaEstudiante, notaInterna, soloAdmins, contador, noExiste.
- `admin.acciones.*`: los 5 verbos y sus textos de carga.
- `admin.confirmar.*`: rechazar, cancelar y devolucionBloquea ("Se bloqueará la cuenta 14 días.").
- `admin.errores.conflict` y `conflictSinCodigo`.

El resto de los errores sale de `reservas:errores.<codigo>`, solo leyendo el namespace de C.

Test `tests/unit/catalogo/detalleSolicitud.test.tsx`.

**Interfaces:** Consumes `leerSolicitud`, `cambiarEstado`, `accionesDe`, `ESTADO_DE_ACCION`, `devolucionBloquea`, `ErrorSolicitud`.

- [ ] **Step 1: Pruebas que fallan**
  - **pending:** muestra "Aprobar" (principal) y "Rechazar" (peligro). Rechazar abre una confirmación; Cancelar no llama a nada; Confirmar llama `cambiarEstado(id,'declined', nota)`.
  - **Nota interna:** si escribes una nota y apruebas, se manda la nota.
  - **Conflicto:** muestra la marca y un enlace a `/admin/solicitudes/<conflicts_with>`.
  - **approved:** "Registrar retiro" → `in_progress`.
  - **overdue:** "Registrar devolución" confirma con "Se bloqueará la cuenta 14 días." antes de llamar `completed`.
  - **in_progress a tiempo:** la devolución no confirma.
  - **completed:** sin botones.
  - **Errores:** `invalid_transition` muestra el texto de C y vuelve a llamar `leerSolicitud`. `leerSolicitud` → null muestra "No encontramos esta solicitud".
  - **Nota del estudiante:** se muestra si existe. La nota interna guardada aparece en el campo, con un contador de 280.
- [ ] **Step 2:** Correr → FAIL.
- [ ] **Step 3:** Implementar. Barra con `conVolver`. Artículos con `image_url` o `IconoArticulo`, más "Unidad: x" o "× n".
- [ ] **Step 4:** Correr → PASS.
- [ ] **Step 5:** Commit `catalogo: detalle de solicitud con aprobar, rechazar, retiro, devolución y nota interna`.

### Task 6: Verificación y docs

- [ ] `npm run typecheck`, `lint`, `test`, `build` y `test:e2e`: todo en verde, y pegar la salida.
- [ ] En el navegador real como admin, a 360 px: `/admin/hoy`, `/admin/solicitudes` y un detalle (si hay solicitudes; no se crean datos sin permiso de Emilse). Sin scroll horizontal.
- [ ] `docs/specs/02-catalogo-e-inventario/tasks.md`: agregar T7 a T10 marcadas. En `spec.md` §8, quitar "Solicitudes y Hoy" y enlazar la spec 02b. Commit `catalogo: docs de la 2.ª tarea (Solicitudes y Hoy)`.

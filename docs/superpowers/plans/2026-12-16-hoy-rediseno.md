# Rediseño de Hoy con acciones en cada reserva — plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** La pantalla Hoy del admin muestra fecha, cuatro contadores y dos paneles (Retiros y Devoluciones), y cada fila registra el retiro o la devolución sin abrir el detalle.

**Architecture:** La lógica pura (repartir en paneles, contadores) vive en `solicitudes.ts`; la API suma un conteo de En espera; `PaginaHoy` arma la pantalla y una `FilaHoy` nueva lleva el enlace al detalle y el botón de acción con su confirmación, reusando `cambiarEstado`, `devolucionBloquea` y `mensajeDeError`.

**Tech Stack:** React 19 + TypeScript estricto, react-router, i18next, CSS modules con tokens, Vitest + Testing Library.

**Spec:** `docs/specs/02-catalogo-e-inventario/spec-solicitudes-hoy.md`, CA-4 (rediseño) y CA-8 (acciones en Hoy). Tarea T19 de `docs/specs/02-catalogo-e-inventario/tasks.md`.

## Global Constraints
- Solo variables de `app/src/styles/tokens.css`; ningún hex ni px de color.
- Horas en 24 h y fechas con `app/src/lib/fechas.ts` (zona `America/Guayaquil`).
- Todo texto en `locales/{es,en}/catalogo.json`, en los dos idiomas.
- `EtiquetaEstado` no se cambia: la pastilla lleva su punto en todas.
- Táctiles ≥ 48 px, foco visible, el estado nunca solo con color.
- Íconos solo por `<Icono>`: retiro `output`, devolución `input`, atrasada `warning`, por revisar `description` (DE-27).
- No se edita `app/src/app/` ni `features/acceso` ni `features/reservas`.
- Commits `catalogo: …` (o `compartido: …` para íconos), con `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`. Sin push.

## Review Focus
1. Dos acciones seguidas en filas distintas: mientras una guarda, la otra sigue usable, y la recarga no deja la primera fila "pegada" en guardando.
2. Una Atrasada de un día anterior: muestra fecha y hora de fin, no solo la hora (si no, parece de hoy).
3. Otro admin ya la cambió (`invalid_transition`): el error sale en la fila y la lista se recarga.
4. Falla el conteo de Por revisar pero la lista carga: la pantalla se muestra igual, con el contador en "—".
5. Confirmar devolución y luego "Volver": no se guarda nada y el foco vuelve al botón de la fila.

---

### Task 1: Íconos nuevos

**Files:**
- Modify: `app/scripts/iconos.mjs` (sumar `input`, `output`, `warning` a `NOMBRES`, en orden alfabético)
- Regenerate: `app/src/components/iconos-trazos.ts` con `npm run iconos`
- Test: `app/tests/unit/components/icono.test.tsx`

**Interfaces:**
- Produces: `NombreIcono` incluye `'input' | 'output' | 'warning'`.

- [ ] **Step 1:** Prueba que falla: `it('tiene los íconos de Hoy', () => { for (const n of ['input','output','warning']) expect(TRAZOS).toHaveProperty(n) })`.
- [ ] **Step 2:** `npx vitest run tests/unit/components/icono.test.tsx` → FAIL.
- [ ] **Step 3:** Sumar los nombres y correr `npm run iconos`.
- [ ] **Step 4:** La prueba pasa.
- [ ] **Step 5:** Commit `compartido: íconos de retiro, devolución y atrasada`.

### Task 2: Lógica de paneles y contadores

**Files:**
- Modify: `app/src/features/catalogo/solicitudes.ts`
- Test: `app/tests/unit/catalogo/solicitudes.test.ts`

**Interfaces:**
- Produces:
  - `export interface PanelesHoy { retiros: SolicitudHoy[]; devoluciones: SolicitudHoy[] }`
  - `export function repartirHoy(solicitudes: SolicitudHoy[]): PanelesHoy` — retiros: `status === 'approved' && picks_up_today`, por `starts_at`; devoluciones: `status === 'overdue'` o (`status === 'in_progress' && returns_today`), por `ends_at`. Nada más entra.
  - `export interface ContadoresHoy { retiros: number; devoluciones: number; atrasadas: number }` y `export function contarHoy(p: PanelesHoy): ContadoresHoy` — devoluciones cuenta todo el panel (con las atrasadas); atrasadas solo `overdue`.

- [ ] **Step 1:** Pruebas que fallan:
  - `repartirHoy` con approved+picks_up_today (09:00 y 08:30), in_progress+returns_today, overdue de ayer, completed+returns_today, pending → `retiros` = ids en orden 08:30, 09:00; `devoluciones` = overdue primero (fin más temprano), luego in_progress; completed y pending no aparecen.
  - in_progress sin `returns_today` no entra.
  - `contarHoy` sobre ese reparto → `{ retiros: 2, devoluciones: 2, atrasadas: 1 }`.
- [ ] **Step 2:** `npx vitest run tests/unit/catalogo/solicitudes.test.ts` → FAIL (no existe `repartirHoy`).
- [ ] **Step 3:** Implementar. `agruparHoy` y sus pruebas se quedan hasta la Task 4, que los borra cuando `PaginaHoy` deja de usarlo.
- [ ] **Step 4:** Las pruebas pasan.
- [ ] **Step 5:** Commit `catalogo: reparte Hoy en retiros y devoluciones`.

### Task 3: Conteo de Por revisar

**Files:**
- Modify: `app/src/features/catalogo/solicitudesApi.ts`
- Test: el archivo de pruebas existente de `solicitudesApi` (mismo patrón de cliente falso que `listarHoy`)

**Interfaces:**
- Produces: `export async function contarPorRevisar(bd: SupabaseClient = clientePorDefecto): Promise<number>` — `from('v_admin_requests').select('id', { count: 'exact', head: true }).eq('status', 'pending')`; lanza `errorDeSolicitud(error)` si hay error; `count ?? 0`.

- [ ] **Step 1:** Pruebas que fallan: devuelve el `count` del cliente falso y llama a `eq('status','pending')`; con `error` lanza; con `count: null` devuelve 0.
- [ ] **Step 2:** Correr → FAIL.
- [ ] **Step 3:** Implementar.
- [ ] **Step 4:** Pasan.
- [ ] **Step 5:** Commit `catalogo: cuenta las solicitudes por revisar`.

### Task 4: Pantalla Hoy (encabezado, contadores y paneles)

**Files:**
- Modify: `app/src/features/catalogo/PaginaHoy.tsx`, su `*.module.css`
- Create: `app/src/features/catalogo/FilaHoy.tsx` (en esta tarea solo la parte de enlace; el botón llega en la Task 5), `FilaHoy.module.css`
- Modify: `app/src/i18n/locales/{es,en}/catalogo.json`
- Test: `app/tests/unit/catalogo/hoy.test.tsx` (reescribir las pruebas de tres grupos)

**Interfaces:**
- Consumes: `repartirHoy`, `contarHoy` (Task 2), `contarPorRevisar` (Task 3), `listarHoy`.
- Produces: `FilaHoy({ solicitud, ahora, onAccionHecha })` con `onAccionHecha: (s: SolicitudHoy, estado: EstadoReserva) => void` (la usa la Task 5).

Textos nuevos en `admin.hoy` (las claves viejas `grupo`, `vacio`, `retiros`, `devoluciones`, `atrasadas` se borran si ya nadie las usa):

| Clave | es | en |
|---|---|---|
| `contador.retiros` | Retiros | Pickups |
| `contador.devoluciones` | Devoluciones | Returns |
| `contador.atrasadas` | Atrasadas | Overdue |
| `contador.porRevisar` | Por revisar | To review |
| `panel.retiros` | Retiros | Pickups |
| `panel.devoluciones` | Devoluciones | Returns |
| `reservas_one` / `_other` | {{count}} reserva / {{count}} reservas | {{count}} booking / {{count}} bookings |
| `vacioRetiros` | No hay retiros hoy. | No pickups today. |
| `vacioDevoluciones` | No hay devoluciones hoy. | No returns today. |

Comportamiento:
- `h1` "Hoy" (`marcador.hoy`, con `tabIndex={-1}` y ref para el foco) y debajo `formatearFechaCompleta(ahora, idioma)`.
- Contadores: cada uno con `<Icono>` (retiros `output`, devoluciones `input`, atrasadas `warning`, por revisar `description`), número y etiqueta. Atrasadas lleva una clase de fondo solo si `> 0`. Por revisar es `<Link to="/admin/solicitudes">`; los demás no son enlaces. Si `contarPorRevisar` falla, muestra "—" y la pantalla sigue.
- Paneles: `h2` con el nombre y, aparte, "N reservas". Lista `<ul>` de `FilaHoy` o el texto vacío del panel.
- `FilaHoy`: un `<Link to={/admin/solicitudes/${id}}>` con la hora (retiros `formatearHora(starts_at)`; devoluciones `formatearHora(ends_at)`, y si el fin no es de hoy en Guayaquil, `formatearFechaCorta(ends_at, idioma)` + hora), el código, `<EtiquetaEstado>`, el nombre y `admin.articulos` con `count: items_count`.
- CSS: contadores en grilla 2×2; `@media (min-width: 1024px)` contadores en 4 columnas y paneles en 2 columnas.
- Cargando / error con Reintentar siguen con `EstadosPantalla` como hoy.

- [ ] **Step 1:** Pruebas que fallan en `hoy.test.tsx` (mockear también `contarPorRevisar` → 2; fijar el reloj con `vi.setSystemTime('2026-12-02T15:00:00Z')`):
  - el `h1` es "Hoy" y se ve "miércoles 2 de diciembre de 2026";
  - contadores: "Retiros" 1, "Devoluciones" 2, "Atrasadas" 1, "Por revisar" 2; Por revisar es un enlace a `/admin/solicitudes` y Retiros no es enlace;
  - `h2` "Retiros" con "1 reserva" y `h2` "Devoluciones" con "2 reservas"; la completada no aparece;
  - la fila #R-10401 dice "09:00", lleva la etiqueta "Aprobada" y "Estudiante 1 · 2 artículos" (o como quede el texto de artículos), y su enlace va a `/admin/solicitudes/1`;
  - la atrasada de ayer muestra la fecha corta además de la hora;
  - con solo una atrasada: el panel Retiros dice "No hay retiros hoy.";
  - `contarPorRevisar` rechaza → el contador muestra "—" y los paneles se ven;
  - error de `listarHoy` → Reintentar (se mantiene la prueba actual);
  - en inglés no queda texto en español en los contadores y paneles.
- [ ] **Step 2:** `npx vitest run tests/unit/catalogo/hoy.test.tsx` → FAIL.
- [ ] **Step 3:** Implementar `PaginaHoy`, `FilaHoy` (sin botón), CSS y textos. Borrar `agruparHoy` y sus pruebas en `solicitudes.test.ts`.
- [ ] **Step 4:** Pasan, y `npm run typecheck` y `npm run lint` limpios.
- [ ] **Step 5:** Commit `catalogo: Hoy con contadores y paneles de retiros y devoluciones`.

### Task 5: Acción en cada fila

**Files:**
- Modify: `app/src/features/catalogo/FilaHoy.tsx`, `FilaHoy.module.css`, `PaginaHoy.tsx`
- Test: `app/tests/unit/catalogo/hoy.test.tsx` (mockear `cambiarEstado`)

**Interfaces:**
- Consumes: `cambiarEstado(id, estado)`, `ESTADO_DE_ACCION`, `devolucionBloquea(s, ahora)`, `mensajeDeError`, `errorDeSolicitud` (código `invalid_transition`), `formatearDuracion`. Textos existentes: `admin.acciones.retiro`, `admin.acciones.devolucion`, `admin.acciones.guardando`, `admin.frases.overdue`, `admin.confirmar.siDevolucion`, `admin.confirmar.volver`, `admin.detalle.hecho`.
- `PaginaHoy` pasa `onAccionHecha` y `onRecargar`; al hecho muestra un aviso `role="status"` arriba con `admin.detalle.hecho` (`estado` = nombre del estado nuevo), recarga la lista y el conteo, y pone el foco en el `h1`.

Comportamiento de la fila:
- El botón va fuera del `<Link>`, mismo `<li>`. Aprobada → "Registrar retiro" con ícono `output`, guarda sin preguntar. En curso o Atrasada → "Registrar devolución" con ícono `input`.
- Si `devolucionBloquea(s, ahora)`: la fila muestra siempre `admin.frases.overdue` con `duracion = formatearDuracion((ahora - ends_at) / 60000)`; el botón abre la confirmación en la misma fila ("Registrar y bloquear" / "Volver"). "Volver" cierra y devuelve el foco al botón.
- Mientras guarda: botón deshabilitado con `admin.acciones.guardando`; un `useRef` impide un segundo envío.
- Error: mensaje en la fila (`role="alert"`) con `mensajeDeError`; si el código es `invalid_transition`, además llama a `onRecargar`.

- [ ] **Step 1:** Pruebas que fallan:
  - "Registrar retiro" en #R-10401 llama a `cambiarEstado(1, 'in_progress')` una sola vez aunque se haga doble clic; después se ve el aviso `status` "Listo. La solicitud quedó En curso.", `listarHoy` se llamó otra vez y el foco está en el `h1`;
  - el botón no está dentro del enlace (`within(link).queryByRole('button')` es null);
  - la atrasada muestra "Atrasada 1 día…" (el texto que dé `formatearDuracion`) y "Registrar devolución" no llama a la API: aparecen "Registrar y bloquear" y "Volver"; "Registrar y bloquear" llama a `cambiarEstado(3, 'completed')`;
  - "Volver" no llama a la API y el foco vuelve a "Registrar devolución";
  - la en curso dentro de plazo registra la devolución sin confirmar;
  - `cambiarEstado` rechaza con `invalid_transition` → el mensaje de error está en esa fila y `listarHoy` se volvió a llamar;
  - un error en una fila no deshabilita el botón de otra.
- [ ] **Step 2:** Correr → FAIL.
- [ ] **Step 3:** Implementar.
- [ ] **Step 4:** Pasan; suite completa `npm run test` en verde.
- [ ] **Step 5:** Commit `catalogo: registrar retiro y devolución desde Hoy`.

### Task 6: Verificación y cierre

**Files:**
- Modify: `docs/specs/02-catalogo-e-inventario/tasks.md` (T19 a hecha), y la historia del backlog que cite Hoy si cambia su estado.

- [ ] **Step 1:** Desde `app/`: `npm run typecheck`, `npm run lint`, `npm run test`, `npm run build`, `npm run test:e2e`. Todo en verde.
- [ ] **Step 2:** Capturas de `/admin/hoy` con sesión simulada `admin` y las llamadas a Supabase interceptadas con datos como la maqueta (3 retiros, 2 devoluciones con 1 atrasada, 2 por revisar) a 360 px y 1280 px, en es y en en, más una con la confirmación abierta. Sin scroll horizontal a 360 px.
- [ ] **Step 3:** Skill `phase-gate` y subagente `revisor`; arreglar lo que marquen.
- [ ] **Step 4:** Marcar T19 y commit `catalogo: cierra T19 (Hoy con acciones)`.

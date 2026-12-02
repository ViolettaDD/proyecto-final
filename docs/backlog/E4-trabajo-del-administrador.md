# E4. Trabajo del administrador

Épica del [PRD §8](../prd/prd.md#8-épicas-del-mvp): aprobar y ver conflictos, editar solicitudes, notas internas, retiros y devoluciones, bloqueos, panel del día y reportes en Excel.
Las funciones de la base son del carril C ([spec 03](../specs/03-reservas/spec.md)); las pantallas Solicitudes y Hoy son del carril B ([spec 02](../specs/02-catalogo-e-inventario/spec.md)). Volver al [índice del backlog](README.md).

El estado es el de `main` al 2 dic 2026, comprobado en el código. **Hecha**: funciona en `main`. **Parcial**: hay una parte en `main` y falta otra. **Pendiente**: no hay nada en `main`.

> En `main` las pantallas **Solicitudes** (`/admin/solicitudes`) y **Hoy** (`/admin/hoy`) siguen como marcador. Las funciones de la base que necesitan sí están en `main`. Las pantallas están en la rama `feat/catalogo-solicitudes-hoy`, que todavía no se une a `main`.

---

## H-E4-01. Aprobar o rechazar solicitudes

Como administrador, quiero aprobar o rechazar cada solicitud sin dar un motivo y ver si choca con otra, para atender rápido sin equivocarme.

| Prioridad | Estado | Reglas | Spec | Pantalla |
|---|---|---|---|---|
| Núcleo (alcance 12) | Parcial: la función `change_request_status` y la vista `v_admin_requests` están en `main`; la pantalla, no | RN-11, RN-18, RN-36, P-11, P-32 | [spec 03, CA-4 y §7](../specs/03-reservas/spec.md#6-criterios-de-aceptación) | `/admin/solicitudes` (marcador) |

- **DADO** una solicitud En espera, **CUANDO** el administrador la aprueba, **ENTONCES** pasa a Aprobada y ocupa sus unidades en esa franja (P-31).
- **DADO** una solicitud En espera, **CUANDO** la rechaza, **ENTONCES** pasa a Rechazada sin pedir motivo (RN-18).
- **DADO** dos solicitudes para la misma unidad, **CUANDO** se aprueba una, **ENTONCES** la otra sigue En espera con la marca Conflicto (RN-36).
- **DADO** una solicitud que choca con una reserva ya aprobada, **CUANDO** el administrador intenta aprobarla, **ENTONCES** no puede (cambio de la spec 03 §7 frente a P-32).

## H-E4-02. Cambiar carritos y reservas de los estudiantes

Como administrador, quiero agregar, cambiar o quitar artículos del carrito o de la reserva de un estudiante, para arreglar una solicitud sin pedirle que la haga de nuevo.

| Prioridad | Estado | Reglas | Spec | Pantalla |
|---|---|---|---|---|
| Después (alcance 13; pedido otra vez el 2 dic) | Parcial: la base deja al administrador cambiar cualquier carrito; no hay pantalla, y cambiar una solicitud ya enviada está fuera de la spec 03 | RN-21, D-29, D-45 | [spec 03 §8](../specs/03-reservas/spec.md#8-fuera-de-alcance) (hay que escribirla) | sin pantalla todavía |

- **DADO** el carrito de un estudiante, **CUANDO** el administrador le agrega o le quita un artículo, **ENTONCES** el estudiante ve el cambio en su carrito.
- **DADO** una reserva En espera o Aprobada, **CUANDO** el administrador le cambia un artículo, **ENTONCES** la reserva se actualiza y se vuelve a revisar que esté libre.

## H-E4-03. Dejar notas internas

Como administrador, quiero dejar una nota en una reserva que el estudiante no ve, para que el otro administrador y la bodega sepan qué pasó.

| Prioridad | Estado | Reglas | Spec | Pantalla |
|---|---|---|---|---|
| Después (alcance 14) | Parcial: la tabla `reservation_admin_notes` está en `main`, solo la ve el administrador; no hay pantalla | D-14, D-29, P-12 | [spec 03 §4](../specs/03-reservas/spec.md#4-datos) | `/admin/solicitudes` (marcador) |

- **DADO** una reserva, **CUANDO** el administrador escribe una nota interna, **ENTONCES** se guarda y solo la ven los administradores.
- **DADO** un estudiante, **CUANDO** abre su reserva, **ENTONCES** no ve la nota interna.

## H-E4-04. Registrar retiros y devoluciones

Como administrador, quiero registrar cuándo sale y cuándo vuelve cada reserva, para saber quién tiene qué y quién se atrasó.

| Prioridad | Estado | Reglas | Spec | Pantalla |
|---|---|---|---|---|
| Después (alcance 22) | Parcial: los cambios a En curso, Atrasada, Finalizada y No retirada están en la base; no hay pantalla | RN-20, RN-35, P-27 | [spec 03 §2](../specs/03-reservas/spec.md#2-reglas-que-cumple) | `/admin/hoy` (marcador) |

- **DADO** una reserva Aprobada, **CUANDO** el administrador registra el retiro, **ENTONCES** pasa a En curso.
- **DADO** una reserva Aprobada, **CUANDO** pasan 30 minutos desde el inicio sin retiro, **ENTONCES** pasa sola a No retirada (RN-20).
- **DADO** una reserva En curso, **CUANDO** llega la hora de devolución sin registrar la devolución, **ENTONCES** pasa a Atrasada.

## H-E4-05. Bloquear solo al que devuelve tarde

Como administrador, quiero que al registrar una devolución atrasada el estudiante quede bloqueado solo, para no tener que hacerlo a mano.

| Prioridad | Estado | Reglas | Spec | Pantalla |
|---|---|---|---|---|
| Después (alcance 23) | Parcial: la base bloquea 14 días al registrar una devolución después de la hora acordada; falta la pantalla para registrar la devolución. El bloqueo por daño se hace a mano ([H-E1-06](E1-acceso-y-cuentas.md#h-e1-06-bloquear-y-desbloquear-a-un-estudiante)) | RN-22, RN-23, P-36, P-37, P-38 | [spec 03 §2](../specs/03-reservas/spec.md#2-reglas-que-cumple) | `/admin/hoy` (marcador) |

- **DADO** una reserva cuya hora de devolución ya pasó, **CUANDO** el administrador registra la devolución, **ENTONCES** la reserva queda Finalizada y el estudiante, bloqueado 14 días, sin margen (P-36).

## H-E4-06. Ver el panel del día

Como administrador, quiero ver de un vistazo qué se retira y qué se devuelve hoy y qué equipos están en mantenimiento, para organizar la bodega.

| Prioridad | Estado | Reglas | Spec | Pantalla |
|---|---|---|---|---|
| Después (alcance 24) | Parcial: la vista `v_today_reservations` está en `main`; la pantalla Hoy es un marcador | D-35 | [spec 02 §8](../specs/02-catalogo-e-inventario/spec.md#8-fuera-de-alcance) | `/admin/hoy` (marcador) |

- **DADO** el administrador, **CUANDO** abre Hoy, **ENTONCES** ve las reservas que se retiran y se devuelven hoy y los equipos en mantenimiento.

## H-E4-07. Sacar reportes

Como administrador, quiero sacar reportes de las reservas por estudiante y de los equipos más usados, para rendir cuentas del uso de la bodega.

| Prioridad | Estado | Reglas | Spec | Pantalla |
|---|---|---|---|---|
| Si alcanza (alcance 26); el cliente lo volvió a pedir el 2 dic | Pendiente | D-06, D-22, D-46, P-23 | Todavía no tiene spec; se escribe con [la plantilla](../specs/_plantilla/spec.md) | sin pantalla todavía |

- **DADO** el administrador, **CUANDO** pide el reporte de reservas por estudiante, **ENTONCES** recibe un Excel con estudiante, artículos, fechas y estado (P-23).
- **DADO** el administrador, **CUANDO** pide el reporte de equipos más usados, **ENTONCES** recibe un Excel con los equipos ordenados por uso.

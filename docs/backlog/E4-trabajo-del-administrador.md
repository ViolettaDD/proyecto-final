# E4. Trabajo del administrador

Épica del [PRD §8](../prd/prd.md#8-épicas-del-mvp): aprobar y ver conflictos, editar solicitudes, notas internas, retiros y devoluciones, bloqueos, panel del día y reportes en Excel.
Las funciones de la base son del carril C ([spec 03](../specs/03-reservas/spec.md)); las pantallas Solicitudes y Hoy son del carril B ([spec 02b](../specs/02-catalogo-e-inventario/spec-solicitudes-hoy.md)). Volver al [índice del backlog](README.md).

El estado es el del sistema al 2 dic 2026. **Hecha**: funciona. **Parcial**: funciona una parte y falta otra. **Pendiente**: todavía no está.


---

## H-E4-01. Aprobar o rechazar solicitudes

Como administrador, quiero aprobar o rechazar cada solicitud sin dar un motivo y ver si choca con otra, para atender rápido sin equivocarme.

| Prioridad | Estado | Reglas | Spec | Pantalla |
|---|---|---|---|---|
| Núcleo (alcance 12) | Hecha (se mostró al cliente el 2 dic) | RN-11, RN-18, RN-36, P-11, P-32 | [spec 02b](../specs/02-catalogo-e-inventario/spec-solicitudes-hoy.md) y [spec 03, CA-4 y §7](../specs/03-reservas/spec.md#6-criterios-de-aceptación) | `/admin/solicitudes` |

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
| Después (alcance 14) | Hecha | D-14, D-29, P-12 | [spec 02b](../specs/02-catalogo-e-inventario/spec-solicitudes-hoy.md) y [spec 03 §4](../specs/03-reservas/spec.md#4-datos) | `/admin/solicitudes` |

- **DADO** una reserva, **CUANDO** el administrador escribe una nota interna, **ENTONCES** se guarda y solo la ven los administradores.
- **DADO** un estudiante, **CUANDO** abre su reserva, **ENTONCES** no ve la nota interna.

## H-E4-04. Registrar retiros y devoluciones

Como administrador, quiero registrar cuándo sale y cuándo vuelve cada reserva, para saber quién tiene qué y quién se atrasó.

| Prioridad | Estado | Reglas | Spec | Pantalla |
|---|---|---|---|---|
| Después (alcance 22) | Hecha | RN-20, RN-35, P-27 | [spec 02b](../specs/02-catalogo-e-inventario/spec-solicitudes-hoy.md) y [spec 03 §2](../specs/03-reservas/spec.md#2-reglas-que-cumple) | `/admin/hoy` |

- **DADO** una reserva Aprobada, **CUANDO** el administrador registra el retiro, **ENTONCES** pasa a En curso.
- **DADO** una reserva Aprobada, **CUANDO** pasan 30 minutos desde el inicio sin retiro, **ENTONCES** pasa sola a No retirada (RN-20).
- **DADO** una reserva En curso, **CUANDO** llega la hora de devolución sin registrar la devolución, **ENTONCES** pasa a Atrasada.

## H-E4-05. Bloquear solo al que devuelve tarde

Como administrador, quiero que al registrar una devolución atrasada el estudiante quede bloqueado solo, para no tener que hacerlo a mano.

| Prioridad | Estado | Reglas | Spec | Pantalla |
|---|---|---|---|---|
| Después (alcance 23) | Hecha (el bloqueo por daño se hace a mano, [H-E1-06](E1-acceso-y-cuentas.md#h-e1-06-bloquear-y-desbloquear-a-un-estudiante))) | RN-22, RN-23, P-36, P-37, P-38 | [spec 02b](../specs/02-catalogo-e-inventario/spec-solicitudes-hoy.md) y [spec 03 §2](../specs/03-reservas/spec.md#2-reglas-que-cumple) | `/admin/hoy` |

- **DADO** una reserva cuya hora de devolución ya pasó, **CUANDO** el administrador registra la devolución, **ENTONCES** la reserva queda Finalizada y el estudiante, bloqueado 14 días, sin margen (P-36).

## H-E4-06. Ver el panel del día

Como administrador, quiero ver de un vistazo qué se retira y qué se devuelve hoy y qué equipos están en mantenimiento, para organizar la bodega.

| Prioridad | Estado | Reglas | Spec | Pantalla |
|---|---|---|---|---|
| Después (alcance 24) | Hecha | D-35 | [spec 02b](../specs/02-catalogo-e-inventario/spec-solicitudes-hoy.md) y [spec 02 §8](../specs/02-catalogo-e-inventario/spec.md#8-fuera-de-alcance) | `/admin/hoy` |

- **DADO** el administrador, **CUANDO** abre Hoy, **ENTONCES** ve las reservas que se retiran y se devuelven hoy y los equipos en mantenimiento.

## H-E4-07. Sacar reportes

Como administrador, quiero sacar reportes de las reservas por estudiante y de los equipos más usados, para rendir cuentas del uso de la bodega.

| Prioridad | Estado | Reglas | Spec | Pantalla |
|---|---|---|---|---|
| Si alcanza (alcance 26); el cliente lo volvió a pedir el 2 dic | Pendiente | D-06, D-22, D-46, P-23 | Todavía no tiene spec; se escribe con [la plantilla](../specs/_plantilla/spec.md) | sin pantalla todavía |

- **DADO** el administrador, **CUANDO** pide el reporte de reservas por estudiante, **ENTONCES** recibe un Excel con estudiante, artículos, fechas y estado (P-23).
- **DADO** el administrador, **CUANDO** pide el reporte de equipos más usados, **ENTONCES** recibe un Excel con los equipos ordenados por uso.

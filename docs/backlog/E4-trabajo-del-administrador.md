# E4. Trabajo del administrador

Aprobar y ver conflictos, editar solicitudes, notas internas, retiros y devoluciones, bloqueos, panel del día y reportes en Excel ([PRD §8](../prd/prd.md#8-épicas-del-mvp)).

- **Specs:** las funciones de la base son del carril C ([spec 03](../specs/03-reservas/spec.md)). Las pantallas Solicitudes y Hoy son la segunda tarea del carril B ([spec 02](../specs/02-catalogo-e-inventario/spec.md), §8, y su [README](../specs/02-catalogo-e-inventario/README.md)).
- **Estado:** lo que hay en `main` al 2 dic 2026, revisado en el código. En `main`, Solicitudes (`/admin/solicitudes`) y Hoy (`/admin/hoy`) todavía muestran un marcador; sus pantallas están en el PR #9, que no se ha unido.
- Índice y trazabilidad: [README.md](README.md).


## H-E4-01. Aprobar o rechazar solicitudes

- **Historia:** Como administrador, quiero aprobar o rechazar cada solicitud sin tener que explicar por qué, y ver cuáles chocan con otra, para responder rápido y sin errores.
- **Prioridad:** Núcleo (alcance 12).
- **Estado en `main`:** Parcial. La base ya aprueba y rechaza (`change_request_status`) y marca los conflictos (`v_admin_requests`), pero la pantalla Solicitudes es un marcador en `main`.
- **Reglas:** RN-10, RN-11, RN-18, RN-35, RN-36 · D-10, D-11, D-25 · P-11, P-31, P-32.
- **Spec:** [03, §2, §3, CA-4 y §7 (cambio en P-32)](../specs/03-reservas/spec.md); pantalla en la segunda tarea de la [spec 02](../specs/02-catalogo-e-inventario/spec.md).
- **Pantalla:** Solicitudes, `/admin/solicitudes` (marcador en `main`).
- **Criterios:**
  - DADO una solicitud En espera, CUANDO el administrador la aprueba, ENTONCES queda Aprobada y sus unidades salen ocupadas en esa franja.
  - DADO una solicitud En espera, CUANDO el administrador la rechaza, ENTONCES queda Rechazada y no se le pide motivo.
  - DADO dos solicitudes para la misma unidad y la misma franja, CUANDO se aprueba la primera, ENTONCES la otra sigue En espera con la marca Conflicto.
  - DADO una solicitud que choca con una reserva ya aprobada, CUANDO el administrador intenta aprobarla, ENTONCES el sistema no lo deja (cambio frente a P-32, spec 03 §7, por confirmar con el cliente).
  - DADO el administrador en Solicitudes, CUANDO abre la pantalla, ENTONCES ve la lista de solicitudes con su estado y su marca de conflicto. *(Pendiente en `main`.)*


## H-E4-02. Cambiar carritos y reservas de los estudiantes

- **Historia:** Como administrador, quiero agregar, cambiar y quitar artículos de los carritos y de las reservas de los estudiantes, aunque ya estén en espera o aprobadas, para arreglar una solicitud sin pedirle al estudiante que la haga de nuevo.
- **Prioridad:** Después (alcance 13). El cliente lo volvió a pedir el 2 dic (D-45).
- **Estado en `main`:** Pendiente. La base deja al administrador leer y actualizar carritos, pero no hay función para cambiar los artículos de una reserva ni pantalla para hacerlo.
- **Reglas:** RN-21 · D-29, D-45 · P-37.
- **Spec:** todavía no tiene: la [spec 03](../specs/03-reservas/spec.md) la deja fuera de alcance (§8).
- **Pantalla:** por definir (desde el detalle de una solicitud).
- **Criterios:**
  - DADO una reserva En espera o Aprobada, CUANDO el administrador le agrega un artículo libre y guarda, ENTONCES la reserva tiene el artículo nuevo.
  - DADO una reserva, CUANDO el administrador le quita un artículo, ENTONCES ese artículo queda libre para esa franja.
  - DADO un artículo que no está libre en esa franja, CUANDO el administrador intenta agregarlo a una reserva aprobada, ENTONCES la página le avisa del choque.
  - DADO el carrito de un estudiante, CUANDO el administrador cambia un artículo, ENTONCES el estudiante ve el cambio al abrir su carrito.


## H-E4-03. Dejar notas internas

- **Historia:** Como administrador, quiero dejar una nota en una reserva que el estudiante no ve, para recordar algo sobre esa reserva.
- **Prioridad:** Después (alcance 14).
- **Estado en `main`:** Parcial. La base guarda la nota en su propia tabla, solo para administradores, pero no hay pantalla para escribirla.
- **Reglas:** D-14, D-29 · P-12.
- **Spec:** [03, §4](../specs/03-reservas/spec.md).
- **Pantalla:** detalle de la solicitud en Solicitudes, `/admin/solicitudes` (marcador en `main`).
- **Criterios:**
  - DADO una reserva, CUANDO el administrador escribe una nota interna y guarda, ENTONCES la ve al volver a abrir la reserva.
  - DADO una reserva con nota interna, CUANDO el estudiante abre su reserva, ENTONCES no ve la nota.


## H-E4-04. Registrar retiros y devoluciones

- **Historia:** Como administrador (o la bodega, con cuenta de administrador), quiero registrar cuándo se retiró y cuándo se devolvió cada reserva, para saber dónde está cada equipo.
- **Prioridad:** Después (alcance 22).
- **Estado en `main`:** Parcial. La base registra la hora de retiro (En curso) y de devolución (Finalizada), y cada 5 minutos marca No retirada o Atrasada si pg_cron está activo. No hay pantalla para registrarlo.
- **Reglas:** RN-20, RN-35 · D-21 · P-03, P-27, P-36.
- **Spec:** [03, §2 y CA-6](../specs/03-reservas/spec.md); pantalla en la segunda tarea de la [spec 02](../specs/02-catalogo-e-inventario/spec.md).
- **Pantalla:** Hoy, `/admin/hoy` (marcador en `main`).
- **Criterios:**
  - DADO una reserva Aprobada, CUANDO el administrador registra el retiro, ENTONCES pasa a En curso con la hora de retiro.
  - DADO una reserva En curso, CUANDO el administrador registra la devolución, ENTONCES pasa a Finalizada con la hora de devolución.
  - DADO una reserva Aprobada que nadie retiró a los 30 minutos de empezar, CUANDO pasa ese tiempo, ENTONCES queda No retirada y libera lo que tenía.
  - DADO una reserva En curso a la que se le pasó la hora de devolución, CUANDO pasa esa hora, ENTONCES queda Atrasada.


## H-E4-05. Panel del día

- **Historia:** Como administrador, quiero ver en un panel las reservas de hoy y los equipos en mantenimiento, para organizar el día.
- **Prioridad:** Después (alcance 24).
- **Estado en `main`:** Parcial. La base ya tiene la vista de las reservas de hoy (`v_today_reservations`), pero la pantalla Hoy es un marcador en `main`.
- **Reglas:** RN-35 · D-35.
- **Spec:** [03, §5](../specs/03-reservas/spec.md) (vistas para B); pantalla en la segunda tarea de la [spec 02](../specs/02-catalogo-e-inventario/spec.md).
- **Pantalla:** Hoy, `/admin/hoy` (marcador en `main`).
- **Criterios:**
  - DADO reservas para hoy, CUANDO el administrador abre Hoy, ENTONCES ve las atrasadas, los retiros y las devoluciones del día.
  - DADO equipos en mantenimiento, CUANDO abre Hoy, ENTONCES los ve listados.
  - DADO un día sin reservas, CUANDO abre Hoy, ENTONCES ve un mensaje de vacío.


## H-E4-06. Bloqueo automático por atraso o daño

- **Historia:** Como administrador, quiero que el estudiante quede bloqueado 14 días solo cuando devuelve tarde o cuando registro que dañó un equipo, para no tener que acordarme de bloquearlo.
- **Prioridad:** Después (alcance 23).
- **Estado en `main`:** Parcial. Al registrar una devolución atrasada, la base bloquea al estudiante sola. El bloqueo por daño todavía es a mano, desde Estudiantes ([H-E1-05](E1-acceso-y-cuentas.md#h-e1-05-bloquear-y-desbloquear-a-un-estudiante)).
- **Reglas:** RN-22, RN-23 · D-17 · P-36, P-37, P-38.
- **Spec:** [03, §2 (RN-22)](../specs/03-reservas/spec.md) y [01, §5](../specs/01-acceso-y-cuentas/spec.md); el daño queda fuera de la [spec 02](../specs/02-catalogo-e-inventario/spec.md) (§8).
- **Pantalla:** Hoy, `/admin/hoy` (marcador en `main`); Estudiantes, `/admin/estudiantes`.
- **Criterios:**
  - DADO una reserva cuya hora de devolución ya pasó, CUANDO el administrador registra la devolución, ENTONCES el estudiante queda bloqueado 14 días (sin margen, P-36).
  - DADO una devolución con un equipo dañado, CUANDO el administrador lo registra, ENTONCES el estudiante queda bloqueado 14 días. *(Pendiente.)*
  - DADO un estudiante bloqueado, CUANDO tiene reservas futuras, ENTONCES se mantienen (P-37).


## H-E4-07. Reportes

- **Historia:** Como administrador, quiero sacar reportes de reservas por estudiante y de los equipos más usados, para saber cómo se usa el COCOA.
- **Prioridad:** Después (alcance 26). Estaba en "si alcanza"; pasó a "después" el 2 dic porque el cliente pidió implementarlos (D-46, P-47).
- **Estado en `main`:** Pendiente.
- **Reglas:** D-06, D-22, D-46 · P-23, P-47.
- **Spec:** todavía no tiene. Los datos saldrían de las reservas de la [spec 03](../specs/03-reservas/spec.md) (§4); falta decidir qué carril la hace.
- **Pantalla:** por definir.
- **Criterios:**
  - DADO reservas registradas, CUANDO el administrador pide el reporte de reservas por estudiante, ENTONCES se descarga un Excel con estudiante, artículos, fechas y estado (P-23).
  - DADO reservas registradas, CUANDO pide el reporte de equipos más usados, ENTONCES se descarga un Excel con los equipos ordenados de más a menos usados.

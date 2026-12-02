# E3. Reserva del estudiante

Épica del [PRD §8](../prd/prd.md#8-épicas-del-mvp): buscar por fecha, carrito que no se borra, una sola solicitud con nota, cancelar e historial. Buscar por fecha está en [E2](E2-catalogo-e-inventario.md#h-e2-01-elegir-primero-la-fecha).
Spec: [docs/specs/03-reservas/spec.md](../specs/03-reservas/spec.md) (carril C). Volver al [índice del backlog](README.md).

El estado es el de `main` al 2 dic 2026, comprobado en el código. **Hecha**: funciona en `main`. **Parcial**: hay una parte en `main` y falta otra. **Pendiente**: no hay nada en `main`.

---

## H-E3-01. Un carrito que no se borra solo

Como estudiante, quiero que mi carrito se guarde con todo lo que agregué, para no tener que volver a armarlo.

| Prioridad | Estado | Reglas | Spec | Pantalla |
|---|---|---|---|---|
| Núcleo (alcance 9) | Hecha | RN-08, P-07, P-33 | [spec 03 §2](../specs/03-reservas/spec.md#2-reglas-que-cumple) | `/carrito` |

- **DADO** un carrito con artículos, **CUANDO** el estudiante cierra la sesión y vuelve a entrar, **ENTONCES** el carrito sigue igual.
- **DADO** un carrito con artículos, **CUANDO** toca "Vaciar carrito", **ENTONCES** se le pide confirmar y solo entonces se vacía.
- **DADO** un artículo en el carrito, **CUANDO** está en él, **ENTONCES** no aparta nada para los demás (P-07).

## H-E3-02. Mandar todo en una sola solicitud, con una nota

Como estudiante, quiero mandar todo el carrito en una sola solicitud y dejar una nota para el administrador, para no tener que pedir cosa por cosa.

| Prioridad | Estado | Reglas | Spec | Pantalla |
|---|---|---|---|---|
| Núcleo (alcance 10) | Hecha | RN-05, RN-06, RN-07, RN-09, RN-10, D-09, P-12 | [spec 03, CA-1 a CA-4](../specs/03-reservas/spec.md#6-criterios-de-aceptación) | `/carrito/revision` |

- **DADO** artículos libres en el carrito, **CUANDO** manda la solicitud, **ENTONCES** queda una reserva En espera con todos sus artículos y el carrito vacío.
- **DADO** un artículo que ya no está libre, **CUANDO** manda la solicitud, **ENTONCES** no se crea nada y el carrito se conserva.
- **DADO** un doble toque o un reintento, **CUANDO** se manda, **ENTONCES** hay una sola reserva.
- **DADO** dos solicitudes para la misma unidad y la misma franja, **CUANDO** se mandan, **ENTONCES** las dos quedan En espera (RN-10).

## H-E3-03. Saber que mi solicitud está en espera

Como estudiante, quiero ver que mi solicitud llegó y está en espera de aprobación, para no tener que preguntarle al administrador.

| Prioridad | Estado | Reglas | Spec | Pantalla |
|---|---|---|---|---|
| Núcleo (alcance 11) | Hecha | RN-27, RN-35, D-28 | [spec 03 §5](../specs/03-reservas/spec.md#5-pantallas) | `/reservas/:id/enviada` |

- **DADO** una solicitud recién enviada, **CUANDO** termina de mandarse, **ENTONCES** ve "Tu reserva está en espera de aprobación" con el código, la fecha de uso y cuántos artículos son.
- **DADO** una solicitud recién enviada, **CUANDO** termina de mandarse, **ENTONCES** al estudiante no le llega correo (RN-27).

## H-E3-04. Cancelar mi reserva

Como estudiante, quiero cancelar mi reserva desde mi cuenta de forma simple, para liberar el equipo si ya no lo necesito.

| Prioridad | Estado | Reglas | Spec | Pantalla |
|---|---|---|---|---|
| Núcleo (alcance 15) | Parcial: se cancela hasta 1 h antes, pero hoy el motivo es **obligatorio**; el cliente pidió el 2 dic que sea opcional y que el flujo sea más simple | RN-19, RN-39, P-26, P-46, D-41, D-44 | [spec 03, CA-6 y CA-6b](../specs/03-reservas/spec.md#6-criterios-de-aceptación) | `/reservas/:id` |

- **DADO** una reserva En espera o Aprobada que empieza en más de 1 hora, **CUANDO** el estudiante la cancela, **ENTONCES** queda Cancelada. *(Hecho.)*
- **DADO** que falta menos de 1 hora, **CUANDO** mira el botón, **ENTONCES** "Cancelar reserva" está desactivado; el administrador sí puede cancelarla. *(Hecho.)*
- **DADO** el estudiante cancelando, **CUANDO** deja el motivo en blanco, **ENTONCES** la reserva se cancela igual (RN-39). *(Pendiente: hoy no deja.)*
- **DADO** una reserva que se puede cancelar, **CUANDO** el estudiante toca "Cancelar reserva", **ENTONCES** se cancela con una sola confirmación (D-44; mientras tanto de P-46). *(Pendiente.)*

## H-E3-05. Ver mi historial

Como estudiante, quiero ver mis reservas futuras, en curso y pasadas con su estado, para saber en qué va cada una.

| Prioridad | Estado | Reglas | Spec | Pantalla |
|---|---|---|---|---|
| Núcleo (alcance 16) | Hecha | RN-33, RN-35, D-26 | [spec 03 §5 y CA-7](../specs/03-reservas/spec.md#6-criterios-de-aceptación) | `/reservas` y `/reservas/:id` |

- **DADO** un estudiante con reservas, **CUANDO** abre Reservas, **ENTONCES** las ve en las pestañas Futuras, En curso y Pasadas, cada una con su estado.
- **DADO** la dirección de una reserva de otra persona, **CUANDO** la abre, **ENTONCES** ve lo mismo que si no existiera.

## H-E3-06. Descargar el comprobante

Como estudiante, quiero descargar el comprobante de una reserva aprobada, para mostrarlo en la bodega.

| Prioridad | Estado | Reglas | Spec | Pantalla |
|---|---|---|---|---|
| Fuera del MVP según el PRD (alcance 17, P-39); la dueña del carril C lo incluyó el 2 dic | Hecha | RN-33, P-39 | [spec 03, CA-9 y §7](../specs/03-reservas/spec.md#7-provisional-y-cambios-frente-al-prd) | `/reservas/:id/comprobante` |

- **DADO** una reserva Aprobada, **CUANDO** el estudiante abre su comprobante, **ENTONCES** lo puede descargar en PDF.
- **DADO** una reserva sin aprobar, **CUANDO** abre el comprobante, aunque sea por enlace directo, **ENTONCES** no hay comprobante.

## H-E3-07. No mandar solicitudes si estoy bloqueado

Como administrador, quiero que un estudiante bloqueado no pueda mandar solicitudes, para que el bloqueo sirva de algo.

| Prioridad | Estado | Reglas | Spec | Pantalla |
|---|---|---|---|---|
| Núcleo (alcance 10) | Hecha | RN-22, RN-23, P-24 | [spec 03, CA-8](../specs/03-reservas/spec.md#6-criterios-de-aceptación) | `/carrito/revision` |

- **DADO** un estudiante bloqueado, **CUANDO** intenta mandar la solicitud, **ENTONCES** la solicitud no se crea.
- **DADO** un estudiante bloqueado, **CUANDO** entra, **ENTONCES** sí puede ver su historial (P-24).

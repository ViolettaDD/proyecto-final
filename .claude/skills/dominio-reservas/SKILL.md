---
name: dominio-reservas
description: Usa esta skill SIEMPRE que escribas o revises una spec, una migración, una función SQL, una política RLS, un texto de interfaz o un componente que toque reservas, solicitudes, carrito, disponibilidad, unidades, kits, espacios, horarios, estados (En espera, Aprobada, Conflicto...), bloqueos de cuenta o fechas y horas. Contiene el glosario y las reglas RN-xx de USFQ Reserva COCOA para no inventar nombres ni transiciones.
---

# Dominio de USFQ Reserva COCOA

Fuente: [docs/prd/prd.md](../../../docs/prd/prd.md) y [DESIGN.md](../../../DESIGN.md). Si esta skill y el PRD no coinciden, manda el PRD; avisa del desfase.

## Glosario (usar siempre estas palabras, DESIGN.md §9)
- **Reserva**: lo que tiene el estudiante (nunca "pedido" ni "orden"). **Solicitud**: la reserva recién enviada, todavía En espera.
- **Artículo**: cualquier cosa contable en una reserva ("3 artículos"). Puede ser un **equipo**, un **kit** o un **espacio**.
- **Equipo** (`products`): un modelo, p. ej. "Cámara Sony FX6". **Unidad** (`assets`): un ejemplar numerado ("Unidad: 2", RN-12). Equipos sin número (trípodes, `stock_items`) se piden por cantidad.
- **Kit** (`kits` + `kit_items`): grupo de piezas que se reserva entero; libre solo si todas sus piezas lo están [PROVISIONAL P-18].
- **Espacio**: estudio de TV, podcast, sala H104; muestra capacidad, no unidades.
- **Retirar / devolver**: en la **bodega COCOA**. **Carrito**: lista guardada antes de enviar.
- **Nota externa** (estudiante → admin, máx. 280) y **nota interna** (solo admin) [PROVISIONAL P-12].

## Estados de una reserva (RN-35) — 8, con estos nombres exactos
El esquema está en inglés (enum `reservation_status`); en pantalla se muestran los nombres de RN-35 vía i18n.

| Valor SQL / TS | Pantalla (es) | Pantalla (en) | Pasa a |
|---|---|---|---|
| `pending` | En espera | Pending | approved, declined, cancelled |
| `approved` | Aprobada | Approved | in_progress, cancelled, not_picked_up |
| `declined` | Rechazada | Declined | — (final; sin motivo, RN-18) |
| `cancelled` | Cancelada | Cancelled | — (final) |
| `not_picked_up` | No retirada | Not picked up | — (final; 30 min sin retiro, RN-20) |
| `in_progress` | En curso | In progress | completed, overdue |
| `overdue` | Atrasada | Overdue | completed (y bloquea 14 días, RN-22) |
| `completed` | Finalizada | Completed | — (final) |

- Fuente de código: `app/src/lib/estados.ts` (`TRANSICIONES`). La validación real vive en `change_request_status` (carril C).
- Cancelar: el estudiante hasta **1 h antes** del inicio de la primera cosa (RN-19, P-26); el admin siempre (RN-21).
- Pestañas de Mis reservas: Futuras = En espera, Aprobada · En curso = En curso, Atrasada · Pasadas = Rechazada, Cancelada, No retirada, Finalizada.

## Marca Conflicto (RN-36)
- **No es un estado.** Es un booleano calculado sobre una solicitud **En espera** que choca (misma unidad, franjas que se solapan) con otra enviada **antes** que esté En espera o Aprobada.
- Gana la que se mandó primero (RN-11). El sistema deja aprobar la segunda pero avisa [PROVISIONAL P-32]. Al aprobar una, las que chocan quedan marcadas (P-11).
- Se quita cuando la otra se rechaza o se cancela. El estudiante no la ve; el admin ve "Choca con #R-10439, enviada antes."

## Estados de unidad (RN-25, RN-38) — enum `unit_status`
| Valor | Pantalla | ¿Reservable? |
|---|---|---|
| `available` | Disponible | Sí |
| `occupied` | Ocupado | No en esa franja |
| `maintenance` | Mantenimiento | No (RN-25) |
| `damaged` / `lost` | Dañado / Extraviado (solo admin) | No; sale del catálogo (RN-24) |
El estado dice cómo está la unidad **ahora**; si está libre para una fecha depende de las reservas de esa franja.

## Disponibilidad (RN-10, RN-11, P-31, P-32)
- Una solicitud **En espera no aparta nada**: el artículo sigue libre y puede tener varias solicitudes en la misma franja (RN-10, D-10).
- Una reserva **Aprobada, En curso o Atrasada ocupa** la unidad en su franja y la saca de la búsqueda [PROVISIONAL P-31].
- Solapamiento: `a.inicio < b.fin and b.inicio < a.fin` (usar `tstzrange(inicio, fin, '[)')` y `&&`).
- El carrito tampoco aparta nada (P-07).

## Horarios (RN-13 a RN-16)
- Bloques de **30 min**: inicio y fin con minutos 00 o 30 (RN-13).
- Formato **24 h** siempre, "08:30", "17:00"; nunca AM/PM (RN-14).
- Retiro y devolución solo **08:30–17:00** en días laborables (RN-15, P-35); configurables por el admin (P-09).
- **Computadoras**: se pueden reservar fuera de horario, incluso de madrugada (RN-16, P-34).
- Cada artículo tiene su propio horario (alcance 21). Zona `America/Guayaquil` (UTC−5, sin horario de verano).
- Solicitudes se envían a cualquier hora y día (RN-09). Sin mínimo ni máximo de duración (RN-07) ni de reservas (RN-06).

## Cuentas (RN-37)
Activa · Bloqueada (siempre con fecha: "Bloqueada hasta el mié 9 dic") · Dada de baja. Bloqueo: 14 días por atraso (RN-22) o daño (RN-23). Un bloqueado entra y ve su historial pero no envía solicitudes [PROVISIONAL P-24].

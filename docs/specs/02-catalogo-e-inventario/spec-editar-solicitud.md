# Spec 02c — Editar los artículos de una solicitud (carril B)

> Estado: **En revisión** (15 dic 2026). Se programa sin esperar la aprobación, por pedido de la dueña del carril; la aprueba otra integrante en el PR.
> **Historia del backlog:** [H-E4-02](../../backlog/E4-trabajo-del-administrador.md#h-e4-02-cambiar-carritos-y-reservas-de-los-estudiantes). Trazabilidad en el [índice del backlog](../../backlog/README.md).

- **Carril / dueña:** B / Violetta Delle-Donne
- **Rama:** `feat/catalogo-editar-solicitud`
- **Consume de C** (solo lee y llama, no cambia nada de C): `v_admin_requests`, `search_availability`, `reservation_private.shortages` y el candado de aprobación de `change_request_status`.

## 1. Objetivo
Que el administrador arregle una solicitud sin pedirle al estudiante que la haga de nuevo: agregar, quitar o cambiar artículos de una reserva En espera o Aprobada de cualquier estudiante (RN-21, D-45). Lo pidió el cliente el 2 dic.

## 2. Historia de usuario
- Como administrador, quiero agregar, quitar y cambiar los artículos de una reserva En espera o Aprobada, para arreglarla sin que el estudiante la mande de nuevo. ([H-E4-02](../../backlog/E4-trabajo-del-administrador.md#h-e4-02-cambiar-carritos-y-reservas-de-los-estudiantes), alcance 13)

## 3. Reglas y decisiones que cumple
| Regla | Cómo se cumple aquí |
|---|---|
| RN-21, D-29, D-45 | El administrador cambia los artículos de cualquier reserva En espera o Aprobada. |
| RN-10 | Las solicitudes En espera de otros no bloquean: solo ocupan las Aprobadas, En curso y Atrasadas (P-31). |
| RN-12 | Las unidades numeradas se eligen una por una; los equipos sin número, por cantidad. |
| RN-13 a RN-16 | Todo lo de la lista tiene que poder pedirse en la franja de la reserva (`is_schedule_allowed`, con la excepción de las computadoras). |
| RN-24, RN-25, RN-38 | No se agrega una unidad en mantenimiento, dañada, extraviada ni sin publicar. |
| RN-11, P-32 | Usa el mismo candado que la aprobación: no se cruza con un administrador que está aprobando. |

**Decisiones de la dueña (DE-24):**
1. Solo se editan reservas `pending` o `approved`.
2. Solo cambian los artículos: agregar, quitar y la cantidad de un equipo sin número. Cambiar de unidad es quitar una y agregar otra. Las fechas no cambian.
3. Siempre queda al menos 1 artículo. Para quitar todo se rechaza o se cancela, que ya existe.
4. Lo nuevo tiene que estar libre en la franja de la reserva, sin contarse a sí misma (`reservation_private.shortages(…, p_exclude => id)`). Las En espera de otros no bloquean (RN-10).
5. Fuera de alcance: editar carritos, avisar al estudiante e historial de cambios (§8 y deuda técnica).

## 4. Criterios de aceptación
- **CA-1 (feliz).** DADO una reserva En espera o Aprobada, CUANDO el administrador agrega una unidad libre, quita otro artículo, cambia la cantidad de un equipo sin número y toca "Guardar cambios", ENTONCES se llama una sola vez a `admin_update_reservation_items` con la lista final, vuelve al detalle y ve "Artículos actualizados". Mientras guarda, la lista y "Agregar artículo" no se pueden tocar.
- **CA-2 (sin disponibilidad).** DADO una reserva Aprobada, CUANDO el administrador agrega una unidad que ya está en otra reserva Aprobada en la misma franja y guarda, ENTONCES la base responde `catalogo.unavailable`, la pantalla marca ese artículo con "No está libre en esta franja" y no se guarda nada.
- **CA-3 (estado no editable).** DADO una reserva Rechazada, Cancelada, No retirada, En curso, Atrasada o Finalizada, CUANDO el administrador abre su detalle, ENTONCES no ve "Editar artículos"; y si entra a la dirección de edición, ve que esa solicitud ya no se puede editar. La base responde `catalogo.not_editable`.
- **CA-4 (quitar el último).** DADO una reserva con un solo artículo, CUANDO el administrador lo quita, ENTONCES "Guardar cambios" se desactiva y dice "Tiene que quedar al menos un artículo. Para quitarlo todo, rechaza o cancela la solicitud.". La base responde `catalogo.empty_items` si le llega una lista vacía.
- **CA-5 (error de red o sin permiso).** DADO que falla la red, o la sesión no es de un administrador (por ejemplo la simulada), CUANDO toca "Guardar cambios", ENTONCES ve un mensaje claro sin códigos técnicos, los cambios siguen en la pantalla y puede volver a intentar.
- **CA-6 (descartar).** DADO cambios sin guardar, CUANDO toca "Descartar", ENTONCES vuelve al detalle sin llamar a la base.
- **CA-7 (idioma).** DADO EN, en la pantalla de edición no queda ningún texto en español (los nombres de los equipos vienen de la base, DE-17).
- **CA-8 (sin doble toque).** DADO "Guardar cambios" tocado, CUANDO se toca de nuevo mientras guarda, ENTONCES no se hace una segunda llamada.
- **CA-9 (aviso al estudiante).** DADO que el administrador guarda una lista distinta de la que tenía la reserva, ENTONCES queda un evento `items_changed` en `reservation_events` y el estudiante lo ve en su campana (spec 03 CA-10). Si guarda la misma lista, no queda evento. No se manda correo.

## 5. Datos: contrato SQL
Migración nueva `supabase/migrations/20261215120000_catalogo_admin_update_reservation_items.sql`. No crea tablas ni cambia nada de C.

`public.admin_update_reservation_items(p_reservation_id bigint, p_items jsonb) returns void`, `security definer`, `set search_path = ''`. `execute` solo para `authenticated`.

- `p_items` es la lista **completa final**, con el formato de `create_request`: `[{kind: 'asset' | 'stock_item' | 'kit', id, quantity}]` (un espacio es `kind: 'kit'`).
- Orden de las comprobaciones y errores (`message`):
  1. `catalogo.not_allowed`: quien llama no es administrador (`coalesce(public.is_admin(), false)`).
  2. Toma `pg_advisory_xact_lock(hashtextextended('reservation_approval', 0))`, el mismo candado de C al aprobar, y bloquea la reserva con `for update`.
  3. `catalogo.not_found`: la reserva no existe.
  4. `catalogo.not_editable`: su estado no es `pending` ni `approved`.
  5. `catalogo.invalid_items` si no es una lista; `catalogo.empty_items` si la lista está vacía.
  6. `catalogo.invalid_items`: formato inválido (la misma validación que `create_request`) o un artículo repetido.
  7. `catalogo.unavailable`, con `detail` = lista JSON de `{kind, id, reason}`:
     - `not_bookable`: un artículo **nuevo** no está publicado, es una unidad en mantenimiento, dañada o extraviada, o es un kit nuevo con una pieza así;
     - `occupied` o `insufficient`: `reservation_private.shortages(lista, starts_at, ends_at, p_exclude => id)` encontró un choque, para **toda** la lista;
     - `schedule`: `public.is_schedule_allowed` no deja ese equipo en la franja. Se revisa para **toda** la lista. Los feriados no se revisan, porque las fechas de la reserva no cambian (DE-24).
- Aplica las diferencias sin borrar todo: las filas que siguen se quedan (en `stock_item` solo cambia `quantity`), las quitadas se borran y las nuevas se insertan con las fechas de la reserva y con `item_name` y `unit_label` calculados igual que `create_request` (lógica copiada de C, anotada en la deuda técnica).
- Si se quitó, cambió o agregó algo, inserta en `reservation_events` un evento `kind = 'items_changed'` con el estado actual en `from_status` y `to_status` (CA-9). Lo hace la migración `20261216130100_catalogo_items_changed_event.sql`, que reemplaza la función y necesita la columna `kind` de C (`20261216130000_reservas_event_kind.sql`).

El frontend la llama con `cambiarArticulos(id, items)` en `features/catalogo/solicitudesApi.ts`, que devuelve un `ErrorEdicion` tipado con el código y el `detail`, o `red` para cualquier otro fallo.

## 6. Pantallas (DESIGN.md)
| Pantalla | Sección de DESIGN.md | Ruta | Rol |
|---|---|---|---|
| Detalle de solicitud: botón secundario "Editar artículos" (solo En espera o Aprobada) | §7 Botones | `/admin/solicitudes/:id` | administrador |
| Editar artículos | §7 Detalle del equipo, Carrito, Botones; §8 | `/admin/solicitudes/:id/editar` | administrador |

- Arriba, solo lectura: el código, el estudiante y la franja (24 h, Guayaquil).
- Lista de artículos: foto o ícono, nombre y unidad; "Quitar" en cada uno y `Contador` en los equipos sin número, sin pasar de lo libre.
- "Agregar artículo": un buscador que llama a `search_availability` con la franja de la reserva y el texto. Al elegir un equipo se carga su detalle y se elige una unidad libre (`CuadrosUnidad`) o la cantidad (`Contador`). Un kit o un espacio se agrega directo.
- "Guardar cambios" (principal) y "Descartar" (de texto). Los cambios se acumulan en la pantalla hasta guardar.
- Estados de carga, vacío y error con `EstadosPantalla`. Textos en `locales/{es,en}/catalogo.json`.

## 7. [PROVISIONAL]
| Tema | Qué asumimos ("mientras tanto") | Dónde |
|---|---|---|
| Disponibilidad al elegir | El buscador usa `search_availability`, que no descuenta la propia reserva: en una Aprobada, lo que ya tiene puede verse como ocupado. La validación final la hace la base con `p_exclude`. | `features/catalogo/PaginaEditarSolicitud.tsx` |
| Aviso al estudiante | No se le avisa del cambio; lo ve al abrir su reserva. | Deuda técnica |
| Historial | No se guarda quién cambió qué. | Deuda técnica |

## 8. Fuera de alcance
- Editar los carritos de los estudiantes (H-E4-02, segunda parte).
- Cambiar las fechas de una reserva.
- Avisar al estudiante del cambio por correo (el aviso va en la campana, CA-9).
- Historial detallado de qué artículos cambiaron (el evento solo dice que cambiaron).

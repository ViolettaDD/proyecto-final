# Spec 02b — Solicitudes y Hoy del administrador (2.ª tarea del carril B)

> Estado: **Aprobada** por Emilse el 2 dic 2026. Falta la revisión de Violetta (dueña de B) en el PR.

- **Carril:** B (`app/src/features/catalogo`). Lo escribe Emilse con el agente el 2 dic 2026, a pedido suyo, para la demo.
- **Rama local:** `feat/catalogo-solicitudes-hoy`, desde `feature/reservas-ariana` (A + B + C). Sin push hasta que Emilse lo pida.
- **Consume de C** (contrato en [docs/arquitectura.md](../../arquitectura.md), ya aplicado en la base): `v_admin_requests`, `v_today_reservations`, `change_request_status`. **No crea tablas, funciones ni migraciones.**

## 1. Objetivo
Que el administrador, desde el celular o la compu de la bodega, vea de un vistazo lo que tiene que atender: las solicitudes por revisar (con sus choques) y lo que se retira, se devuelve o está atrasado hoy. Que apruebe en uno o dos toques, y que registre retiros y devoluciones sin buscar (DESIGN.md §2).

## 2. Historias de usuario
- Como administrador, quiero ver las solicitudes En espera en el orden en que llegaron, con una marca si chocan con otra anterior, para respetar la prioridad (RN-11, RN-36, P-32).
- Como administrador, quiero aprobar desde la lista y rechazar desde el detalle, sin escribir un motivo (RN-18).
- Como administrador, quiero ver qué se retira y qué se devuelve hoy, y lo atrasado, para registrar el retiro y la devolución al momento (RN-20, RN-22, P-36).
- Como administrador, quiero dejar una nota interna que el estudiante no ve (P-12).

## 3. Reglas que cumple
| Regla | Cómo se cumple aquí |
|---|---|
| RN-11, RN-36, P-32 | En espera ordenadas por `created_at` (la más antigua arriba). Si `has_conflict`, la tarjeta y el detalle muestran la marca **Conflicto** con "Choca con #R-xxxxx, enviada antes. Tiene prioridad la anterior." y un enlace a esa solicitud. Aprobar igual se permite (P-32), pero **solo desde el detalle**, no con el atajo de la lista. Si la base lo impide (`reservas.conflict`, otra ya aprobada ocupa la unidad), se muestra el error con el código. |
| RN-18 | Aprobar y Rechazar no piden motivo. Rechazar es botón de peligro y pide confirmar. |
| RN-35 | Los botones salen de `TRANSICIONES` (`app/src/lib/estados.ts`); la validación real la hace `change_request_status`. |
| RN-20 | "No retirada" la marca el cron de C (`mark_expired`); aquí no hay botón para eso. |
| RN-22, P-36 | Registrar devolución de una Atrasada (o pasada la hora de fin) avisa antes: "Se bloqueará la cuenta 14 días." El bloqueo lo hace `change_request_status` con la función de A. |
| P-12 | Nota interna en el detalle, caja gris con el rótulo "Solo administradores", hasta 280 caracteres. Se guarda **junto con la siguiente acción** (C no ofrece guardarla sola). |
| RN-14, §8 | Horas en 24 h, zona `America/Guayaquil`, código "#R-10458", fechas con el formato de DESIGN.md §8 (helpers de `lib/fechas.ts` y `catalogo/formato.ts`). |
| RN-34 | Textos en `locales/{es,en}/catalogo.json` bajo `admin.*`. Estados y su frase de ayuda del admin según DESIGN.md §8. |

## 4. Criterios de aceptación
- **CA-1 (Solicitudes, pestañas).** Pestañas **Por revisar** (En espera, `created_at` ascendente), **Aprobadas** (Aprobada, `starts_at` ascendente) e **Historial** (el resto, `status_changed_at` descendente, máx. 50). Cada una con su número.
- **CA-2 (tarjeta).** Código en negrita, etiqueta de estado, nombre del estudiante, fechas de uso ("mié 2 dic, 09:00 – jue 3 dic, 15:00") y "N artículos". Si tiene conflicto, la marca Conflicto con el código. Toda la tarjeta abre el detalle.
- **CA-3 (atajo Aprobar).** En Por revisar, las tarjetas **sin** conflicto tienen "Aprobar". Al aprobar, la tarjeta pasa a Aprobadas y aparece un aviso de éxito. Mientras carga, el botón no deja tocar dos veces.
- **CA-4 (Hoy, rediseño).** Arriba, "Hoy" y la fecha completa ("martes 15 de diciembre de 2026", `lib/fechas.ts`). Debajo, cuatro contadores con ícono: **Retiros**, **Devoluciones**, **Atrasadas** y **Por revisar** (En espera). Atrasadas cambia de fondo solo si hay alguna; Por revisar lleva a Solicitudes; los demás no son enlaces. Debajo, dos paneles con su número ("3 reservas"):
  - **Retiros:** Aprobadas que se retiran hoy, por hora de inicio.
  - **Devoluciones:** Atrasadas (las de días anteriores muestran también la fecha) y En curso que se devuelven hoy, por hora de fin.
  - Cada fila: la hora que importa, el código, la etiqueta de estado (con su punto, sin cambios), el estudiante y "N artículos". Tocar la fila abre el detalle. Un panel vacío se queda con "No hay retiros hoy." o "No hay devoluciones hoy.".
  - En el celular: contadores en 2 × 2 y paneles uno debajo del otro; en la compu (≥ 1024 px), contadores en una fila y paneles lado a lado.
- **CA-8 (acciones en Hoy).** Cada fila tiene su botón, fuera del enlace: **Registrar retiro** (Aprobada, guarda sin preguntar) o **Registrar devolución** (En curso o Atrasada). Si la devolución bloquea (RN-22, P-36), la fila muestra "Atrasada N min. Al registrar la devolución se bloquea la cuenta 14 días." y pide confirmar dentro de la misma fila ("Registrar y bloquear" / "Volver"). Mientras guarda, no deja tocar dos veces. Al terminar: aviso de éxito arriba (`role="status"`) y la lista se vuelve a cargar; el foco va al título. Un error sale en la fila (CA-6); ante `invalid_transition` se recarga. Íconos: retiro `output`, devolución `input`, atrasada `warning`, por revisar `description` (DE-27).
- **CA-5 (detalle).** Ruta `/admin/solicitudes/:id`. Muestra el código, el estado con la frase del admin (DESIGN.md §8), estudiante (nombre y correo), fecha de uso, artículos con foto o ícono y unidad, la nota del estudiante si hay, la marca Conflicto con enlace, la nota interna y los botones según el estado:
  - En espera: **Aprobar** (principal) y **Rechazar** (peligro, confirma).
  - Aprobada: **Registrar retiro** (principal) y **Cancelar reserva** (peligro, confirma).
  - En curso o Atrasada: **Registrar devolución** (principal; si está atrasada, confirma con el aviso de bloqueo).
  - Estados finales: sin botones.
- **CA-5b (detalle, rediseño).** Arriba, el código y las etiquetas de estado (con su punto, sin cambios); debajo, la frase del admin en gris. El conflicto va en una caja morada (`--estado-conflicto-*`) con su ícono y "Ver #R-…" a la derecha. Luego tres columnas (una debajo de otra en el celular): **Estudiante** (nombre y correo), **Fecha de uso** (día y horas) y **Retiro y devolución** ("Retira 10:00" / "Devuelve 12:00"; si son días distintos, con la fecha). Los artículos llevan su foto o el ícono de su tipo en un cuadro gris. La nota del estudiante va en una caja gris con el ícono `info`. Los botones llevan ícono (Aprobar `check`, Rechazar y Cancelar `close`, retiro `output`, devolución `input`); en la compu van a la derecha, con el principal al final. "Editar artículos" (spec 02c) sigue junto a los artículos.
- **CA-5c (comprobante).** DADO una solicitud Aprobada, En curso, Atrasada o Finalizada (con fecha de aprobación), CUANDO el admin abre su detalle, ENTONCES ve "Comprobante electrónico" debajo de las columnas y al tocarlo descarga el mismo PDF que el estudiante (`reserva-cocoa-R-<código>.pdf`), con el nombre y el correo del estudiante de esa solicitud. Si el PDF falla, ve "No pudimos generar el PDF. Inténtalo otra vez.". En espera, Rechazada, Cancelada y No retirada no tienen comprobante. Los datos los arma `armarComprobante` (carril C), el mismo que usa `PaginaComprobante`.
- **CA-9 (lista y detalle lado a lado).** En la compu (≥ 1024 px), Solicitudes muestra la lista a la izquierda y el detalle a la derecha, en la misma pantalla y con la misma dirección (`/admin/solicitudes/:id`). La tarjeta elegida queda marcada (`aria-current`) y lleva `›`. Sin una elegida, se abre la primera de la pestaña. Si la dirección trae una solicitud, se abre su pestaña. Tocar otra tarjeta cambia el detalle sin perder la pestaña. Tras una acción en el detalle se recargan la lista y el detalle. En la compu las tarjetas no llevan Aprobar rápido (está en el detalle). En el celular sigue lista → detalle en otra pantalla.
- **CA-6 (errores).** Los errores de `change_request_status` se traducen con las claves de C (`reservas:errores.<codigo>`). Ante `invalid_transition` (otro admin ya la cambió), se recarga el detalle. Un id inexistente muestra "No encontramos esta solicitud".
- **CA-7 (estados de pantalla).** Cargando, vacío y error con Reintentar, con `EstadosPantalla`. Sin scroll horizontal a 360 px. Botones de 48 px y foco visible.

## 5. Datos
Solo lectura de las vistas y una llamada RPC, todo con la sesión del admin (RLS de C: las vistas devuelven filas solo si `is_admin()`).
- `solicitudesApi.ts` (nuevo, en `features/catalogo/`): `listarSolicitudes()`, `listarHoy()`, `leerSolicitud(id)` y `cambiarEstado(id, estado, nota?)`. Recibe el cliente como parámetro para probarlo sin red, igual que `inventarioApi.ts`.
- Lógica pura y probada aparte (`solicitudes.ts`): repartir en pestañas, agrupar Hoy, qué acciones ofrece cada estado y si la devolución bloquea.

## 6. Pantallas
- `/admin/solicitudes` → `PaginaSolicitudes` (reemplaza el marcador).
- `/admin/hoy` → `PaginaHoy` (reemplaza el marcador; es la pantalla de entrada del admin).
- `/admin/solicitudes/:id` → `PaginaDetalleSolicitud` (nueva, con flecha para volver). Desde Hoy también se abre aquí.
- Todo en `features/catalogo/` y `routes.tsx`. No se edita `app/src/app/`.

## 7. [PROVISIONAL]
- Pestañas e Historial de 50 filas: DESIGN.md no detalla la lista del admin. Decisión del agente.
- Sin atajo de Aprobar en tarjetas con conflicto, para que se vea la advertencia antes (P-32).

## 8. Fuera de alcance
- Editar una solicitud o un carrito (RN-21), registrar daño (RN-23), guardar la nota interna sola, actualización en vivo (se recarga al volver a la pantalla y tras cada acción), correos (carril A).
- Cambios en `features/acceso` o `features/reservas`: no se tocan.

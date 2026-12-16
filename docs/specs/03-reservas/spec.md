# Spec 03 — Reservas

> Estado: **En revisión**. El código se escribió antes de la aprobación, por encargo de la dueña del carril el 2 dic 2026. Falta que otra integrante apruebe esta spec en el PR. La actualización del 15 dic (cancelación con una sola confirmación, CA-6b y CA-6c) también espera esa aprobación.
> La dueña del carril aprobó la dirección visual descrita en §9. Su integración sigue la revisión por carril.

- **Carril / dueña:** C / Ariana Puerta
- **Rama:** `feature/reservas-ariana` (nombre pedido por la dueña). Incluye `feat/acceso-demo` y `feat/catalogo-inventario`, que todavía no están en `main`.
- **Historias del backlog:** [E3](../../backlog/E3-reserva-del-estudiante.md) completa (H-E3-01 a H-E3-07); funciones para [E4](../../backlog/E4-trabajo-del-administrador.md): H-E4-01 y H-E4-03 a H-E4-06 (H-E4-02 está fuera de alcance, §8); disponibilidad y feriados en [H-E2-01](../../backlog/E2-catalogo-e-inventario.md#h-e2-01-elegir-primero-la-fecha), [H-E2-05](../../backlog/E2-catalogo-e-inventario.md#h-e2-05-ver-y-pedir-kits-y-espacios) y [H-E2-10](../../backlog/E2-catalogo-e-inventario.md#h-e2-10-horario-de-cada-artículo); campana en [H-E5-03](../../backlog/E5-avisos-y-experiencia.md#h-e5-03-avisos-dentro-de-la-página). Trazabilidad en el [backlog](../../backlog/README.md).

## 1. Objetivo
Que el estudiante arme un carrito con varios artículos para un periodo, lo mande en una sola solicitud, siga su estado, la cancele a tiempo y descargue su comprobante. Que el administrador tenga funciones seguras para aprobar, rechazar, entregar y recibir.

## 2. Reglas que cumple
| Regla | Cómo |
|---|---|
| RN-05, RN-06, RN-07 | Un periodo y una reserva por carrito. Sin máximo de artículos, de reservas ni de duración. |
| RN-08, P-07 | `carts` en la base. Solo se vacía al enviar (misma transacción) o si el estudiante confirma. No aparta nada. |
| RN-10, P-31 | `pending` no ocupa. `approved`, `in_progress` y `overdue` sí. |
| RN-11, RN-36 | Prioridad por `created_at`. `v_admin_requests.has_conflict` y `conflicts_with`. No se rechaza nada solo. |
| RN-12, RN-24, RN-25 | Unidad concreta o cantidad. Mantenimiento, dañada y extraviada no se pueden pedir ni aprobar. |
| RN-13, RN-15, RN-16 | Cada artículo pasa por `is_schedule_allowed` (B). |
| RN-19, P-26 | El estudiante cancela hasta 60 min antes; lo valida `change_request_status`. |
| RN-39, D-41, D-44, P-46 | Sin campo de motivo: el cliente confirmó el 2 dic que no hace falta (D-41, aclarado el 15 dic). Un solo modal de confirmación [PROVISIONAL P-46]. |
| RN-20, RN-35 | `mark_expired()` con pg_cron cada 5 min. |
| RN-22 | Al registrar una devolución atrasada se llama a `block_student` (A). |
| P-18 | Un kit ocupa el kit y todas sus piezas, y al revés. |

## 3. Disponibilidad
- Se calcula con las reservas, no con `assets.status`. **C nunca escribe `occupied`**: solo lo muestra.
- Por cantidad se usa el máximo simultáneo dentro de la franja, no la suma del día.
- Las piezas de kit "cualquier unidad" se descuentan del total del equipo.
- Aprobar toma un candado global (`pg_advisory_xact_lock`) y vuelve a comprobar todo.

## 4. Datos
Cinco migraciones, `20261202090000` a `20261202090300` (`*_reservas_*`). Solo crean objetos nuevos y se pueden correr dos veces. Los contratos están en [docs/arquitectura.md](../../arquitectura.md#carril-c-reservas).

| Tabla | select | escritura |
|---|---|---|
| `reservations`, `reservation_items` | propias; admin todas | solo funciones |
| `reservation_admin_notes` | admin | solo funciones |
| `reservation_events` | propios (sin `changed_by`); admin todos | solo funciones (y `admin_update_reservation_items`, de B) |
| `carts` | propio; admin todos | propio (insert y update); admin update |
| `reservation_settings` | autenticados | admin (update) |

La nota interna va en su propia tabla porque RLS filtra filas, no columnas.

## 5. Pantallas
`/carrito`, `/carrito/revision`, `/reservas`, `/reservas/:id`, `/reservas/:id/enviada`, `/reservas/:id/comprobante`, `/avisos`. La búsqueda por fecha, el catálogo y el detalle son de B.

## 6. Criterios de aceptación
Cada uno tiene prueba en `app/tests/unit/reservas/` (`sql.test.ts` corre las migraciones reales en PGlite; CA-6b y CA-6c, en `pantallas.test.tsx`).
- **CA-1.** Dada una unidad libre, cuando se envía, entonces queda una reserva `pending` con todos sus artículos y el carrito vacío.
- **CA-2.** Dado un artículo que falla, entonces no se crea nada y el carrito se conserva.
- **CA-3.** Dado un doble toque o un reintento con la misma clave, entonces hay una sola reserva.
- **CA-4.** Dadas dos solicitudes para la misma unidad, entonces conviven; aprobada una, la otra da `reservas.conflict` y sigue `pending`.
- **CA-5.** Dado un kit aprobado, entonces sus piezas salen ocupadas, y al revés.
- **CA-6.** Dado que faltan menos de 60 min, entonces el estudiante no puede cancelar y el admin sí.
- **CA-6b.** El botón de cancelación aparece en En espera y Aprobada y se desactiva cuando faltan menos de 60 minutos. Si la reserva se puede cancelar, al pulsarlo se abre un único modal con el mensaje «¿Estás seguro de que deseas cancelar esta reserva?» y los botones «Volver» y «Cancelar reserva» [PROVISIONAL P-46]. El modal pide únicamente la confirmación. «Volver» y Escape lo cierran y devuelven el foco al botón que lo abrió.
- **CA-6c.** Al confirmar, la app envía el identificador de la reserva. La operación valida la sesión, el propietario, el plazo y la transición. Mientras está pendiente, la interfaz bloquea el doble envío. Al guardar, actualiza el detalle a Cancelada y muestra una notificación de éxito accesible. Si falla, muestra el error y permite reintentar cuando corresponde.
- **CA-7.** Dada una reserva ajena, entonces responde igual que si no existiera.
- **CA-8.** Dada una cuenta bloqueada, entonces no puede enviar.
- **CA-9.** Dada una reserva sin aprobar, entonces no hay comprobante, ni por enlace directo.
- **CA-10 (campana).** Dada una reserva cuyos artículos cambió el admin después de su último cambio de estado (evento `items_changed`, spec 02c CA-9), cuando el estudiante abre `/avisos`, entonces esa reserva aparece arriba, con su estado y "Cambiaron los artículos de tu reserva", y lleva al detalle. Un estudiante solo lee los eventos de sus reservas y nadie lee `changed_by` por la API. Migración `20261216130000_reservas_event_kind.sql` (columna `kind`, política y permisos por columna).

## 7. [PROVISIONAL] y cambios frente al PRD
| Tema | Qué hace hoy | Qué falta validar |
|---|---|---|
| P-32 | **Cambia:** aprobar algo que choca con una reserva ya aprobada se impide. Aprobar antes que otra en espera más antigua se permite, con aviso. Pedido por Ariana el 2 dic. | Cliente |
| P-39 | **Cambia:** el comprobante PDF se incluye. Pedido por Ariana el 2 dic. | Cliente |
| Preparación | `preparation_minutes = 30`: hueco mínimo **entre** dos reservas de la misma unidad. No está en el PRD y puede ser una confusión con los 30 min de tolerancia de retiro (RN-20). Con 0 se apaga. | Cliente |
| Feriados (P-35) | Tabla `holidays`, editable por el admin: no se retira ni se devuelve, tampoco computadoras. La reserva sí puede pasar por encima. Fechas 2026–2028 del calendario del Viceministerio de Turismo según la prensa; 2028 con una sola fuente. No incluye feriados locales (6 de diciembre, Quito) ni el receso de la USFQ. | Cliente |
| Cierre 17:00 o 17:20 | 17:00, según P-09 (resuelta). Lo fija B en `is_schedule_allowed` y `HORARIO_LABORAL`. | Cliente, B |
| `pending` con inicio pasado | Se queda En espera y no se puede aprobar pasada la tolerancia. | Cliente |
| P-19 | No hay políticas de uso: la revisión muestra solo reglas del PRD. | Cliente |
| P-33 | La sesión de 1 h es de A. El carrito ya sobrevive al cierre. | A |
| Kits | Un kit se presta una vez por franja; no se usa `kits.total_count`. | B |
| Logo | Va en `app/public/logo-usfq.png`. No se dibuja uno parecido. | Equipo |

## 8. Fuera de alcance
Pantallas Solicitudes y Hoy (B), correos (A), edición de una solicitud ya enviada por el admin (RN-21) y chatbot (P-17).

## 9. Rediseño del 15 dic

Las capturas y el parche para volver a abrir la vista previa están en [docs/diseno/rediseno-2026-12-15](../../diseno/rediseno-2026-12-15/README.md).

### Cancelación del estudiante

La app cancela con `change_request_status(p_status: 'cancelled')`, que ya valida la sesión, el dueño, el plazo de 60 min y la transición. No hace falta ninguna migración: `cancel_reservation` queda en la base como estaba y la app ya no la llama. Los motivos guardados antes se siguen mostrando en el detalle y en `v_admin_requests`. El modal y el aviso de éxito tienen textos en español e inglés (RN-34).

### Dirección visual y alcance por carril

La propuesta conserva el rojo USFQ, los neutros, la tipografía y los estados de [DESIGN.md §4–§7](../../../DESIGN.md), conforme a [H-E5-06](../../backlog/E5-avisos-y-experiencia.md#h-e5-06-identidad-de-la-usfq-y-del-cocoa). De las referencias del 15 dic toma el encuadre editorial de las fotos, la escala de titulares, la composición asimétrica y la separación entre secciones. Los patrones de navegación y el orden de las acciones siguen el flujo existente.

| Alcance para revisión | Cambio propuesto | Trazabilidad |
|---|---|---|
| C · Carrito, historial y detalle | Agrupar artículos y resumen, dar prioridad visual a la acción principal y usar los colores semánticos junto al nombre de cada estado. En el historial, reforzar la diferencia entre activas, finalizadas y canceladas dentro de los grupos existentes. Revisar fechas, acciones y estados vacíos. Aplicar el modal de cancelación al detalle. | RN-05, RN-08, RN-19, RN-35, RN-39 · [H-E3-06](../../backlog/E3-reserva-del-estudiante.md#h-e3-06-cancelar-sin-motivo-obligatorio-y-en-menos-pasos) · DESIGN.md §7–§8 |
| B · Inicio, Explorar y fichas | Usar fotos reales y accesos directos a Productos, Kits y Espacios en Inicio. Mostrar miniaturas circulares en categorías y mantener el icono cuando falte una foto. Reutilizar una tarjeta con foto de proporción fija y disponibilidad superpuesta. En las fichas, dar prioridad a la galería, el calendario y la acción de reserva. La separación de productos y kits se valida contra el inventario y la clasificación revisada. | RN-12, RN-24–26 · [H-E2-01 a H-E2-05](../../backlog/E2-catalogo-e-inventario.md#h-e2-01-elegir-primero-la-fecha) · DESIGN.md §7 |
| A · Acceso, perfil y estudiantes | Aplicar la misma jerarquía a campos, botones, errores y estados de cuenta en los flujos existentes. | RN-01–04, RN-37 · [H-E1-01 a H-E1-05](../../backlog/E1-acceso-y-cuentas.md#h-e1-01-entrar-con-el-correo-de-la-usfq) · DESIGN.md §7 |
| Compartido · Navegación y componentes | Refinar separación, foco, estado activo y transiciones de botones, campos, tarjetas y navegación. Mantener accesibles las mismas rutas en móvil y escritorio. | RN-34, RN-35 · [H-E5-04 a H-E5-06](../../backlog/E5-avisos-y-experiencia.md#h-e5-04-español-e-inglés) · DESIGN.md §6–§7 y §10 |

Para aceptar el rediseño, comprobar Inicio, Explorar, detalle de artículos, carrito y reservas en móvil, tablet, escritorio y con zoom al 200 %. Verificar navegación por teclado, foco visible, áreas táctiles de 48 px, movimiento reducido, fotos ausentes, errores y ambos idiomas. El desplazamiento horizontal de las categorías queda contenido en su fila. Las pruebas de cancelación cubren volver, confirmar sin motivo, mostrar el estado y el aviso de éxito, y respetar el plazo y la propiedad de la reserva.

Las dueñas de A y B revisarán lo que afecte a sus carriles en sus specs. Los componentes compartidos requieren el PR pequeño y el aviso en el grupo definidos en AGENTS.md.

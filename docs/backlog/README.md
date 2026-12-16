# Backlog de USFQ Reserva COCOA

Las historias de usuario del MVP, ordenadas por las cinco épicas del [PRD §8](../prd/prd.md#8-épicas-del-mvp). Así se sigue el camino completo: **PRD → historia → spec → pantalla**.

- Las historias que ya tienen spec reutilizan las historias y los criterios de aceptación de las specs [01](../specs/01-acceso-y-cuentas/spec.md), [02](../specs/02-catalogo-e-inventario/spec.md) y [03](../specs/03-reservas/spec.md). Las que todavía no están hechas salen del PRD y de la [visita del 2 dic](../visitas/2026-12-02.md).
- **Prioridad**, según el [PRD §3](../prd/prd.md#3-alcance-del-mvp): Núcleo, Después o Si alcanza.
- **Estado**, según el código que hay en `main` al 2 de diciembre de 2026: **Hecha** (se puede usar), **Parcial** (falta una parte, que se dice en la historia) o **Pendiente** (no hay nada que se pueda usar).
- Los criterios van en formato DADO / CUANDO / ENTONCES. Los que dicen *(Pendiente)* todavía no se cumplen.

## Épicas

| Épica | Historias | Hechas | Parciales | Pendientes |
|---|---|---|---|---|
| [E1. Acceso y cuentas](E1-acceso-y-cuentas.md) | 7 | 5 | 0 | 2 |
| [E2. Catálogo e inventario](E2-catalogo-e-inventario.md) | 10 | 6 | 2 | 2 |
| [E3. Reserva del estudiante](E3-reserva-del-estudiante.md) | 7 | 6 | 0 | 1 |
| [E4. Trabajo del administrador](E4-trabajo-del-administrador.md) | 7 | 0 | 5 | 2 |
| [E5. Avisos y experiencia](E5-avisos-y-experiencia.md) | 7 | 4 | 0 | 3 |
| **Total** | **38** | **21** | **7** | **10** |

## Trazabilidad

| Historia | Prioridad | Estado | Reglas del PRD | Spec | Pantalla / ruta |
|---|---|---|---|---|---|
| [H-E1-01](E1-acceso-y-cuentas.md#h-e1-01-entrar-con-el-correo-de-la-usfq) Entrar con el correo de la USFQ | Núcleo | Hecha en la rama; falta desplegar | RN-01–03, D-48, P-05, P-30 | [01](../specs/01-acceso-y-cuentas/spec.md) H-1 | Login `/acceso`, Crear contraseña `/acceso/clave` |
| [H-E1-02](E1-acceso-y-cuentas.md#h-e1-02-que-la-sesión-no-se-cierre-sola) Que la sesión no se cierre sola | Núcleo | Hecha | RN-08, P-07, P-33 | [01](../specs/01-acceso-y-cuentas/spec.md) H-2 | Todas; `/acceso?motivo=inactividad` |
| [H-E1-03](E1-acceso-y-cuentas.md#h-e1-03-ver-mi-perfil-y-el-estado-de-mi-cuenta) Ver mi perfil y mi estado | Después | Hecha | RN-37, P-24 | [01](../specs/01-acceso-y-cuentas/spec.md) H-3 | Perfil `/perfil` |
| [H-E1-04](E1-acceso-y-cuentas.md#h-e1-04-dar-de-alta-a-un-estudiante) Dar de alta a un estudiante | Núcleo | Hecha; el correo de acceso y "Reenviar acceso" están en la rama, falta desplegar | RN-01, RN-02, D-03, DE-23 | [01](../specs/01-acceso-y-cuentas/spec.md) H-4 | Estudiantes `/admin/estudiantes` |
| [H-E1-05](E1-acceso-y-cuentas.md#h-e1-05-bloquear-y-desbloquear-a-un-estudiante) Bloquear y desbloquear | Núcleo | Hecha | RN-22, RN-23, RN-37, P-38 | [01](../specs/01-acceso-y-cuentas/spec.md) H-5 | Estudiantes `/admin/estudiantes` |
| [H-E1-06](E1-acceso-y-cuentas.md#h-e1-06-dar-de-baja-a-un-estudiante) Dar de baja | Núcleo | Hecha en la rama; falta desplegar | RN-04, RN-37 | [01](../specs/01-acceso-y-cuentas/spec.md) H-5, CA-8, CA-20 (T19) | Estudiantes `/admin/estudiantes` |
| [H-E1-07](E1-acceso-y-cuentas.md#h-e1-07-más-datos-del-estudiante-al-darlo-de-alta) Más datos al dar de alta | Después | Hecha en la rama; falta desplegar | RN-40, D-42, P-45, P-16 | [01](../specs/01-acceso-y-cuentas/spec.md) H-4, §5, CA-19 (T20) | Estudiantes `/admin/estudiantes` |
| [H-E2-01](E2-catalogo-e-inventario.md#h-e2-01-elegir-primero-la-fecha) Elegir primero la fecha | Núcleo | Hecha | RN-13–15, D-30, P-31, P-35 | [02](../specs/02-catalogo-e-inventario/spec.md), [03](../specs/03-reservas/spec.md) §3 | Inicio `/`, Explorar `/explorar` |
| [H-E2-02](E2-catalogo-e-inventario.md#h-e2-02-buscar-y-filtrar) Buscar y filtrar | Después | Hecha | D-31 | [02](../specs/02-catalogo-e-inventario/spec.md) | Explorar `/explorar` |
| [H-E2-03](E2-catalogo-e-inventario.md#h-e2-03-ver-la-ficha-de-un-equipo) Ver la ficha de un equipo | Núcleo | Hecha | RN-25, RN-26 | [02](../specs/02-catalogo-e-inventario/spec.md) | Detalle `/explorar/equipo/:id` |
| [H-E2-04](E2-catalogo-e-inventario.md#h-e2-04-elegir-la-unidad-o-la-cantidad) Elegir la unidad o la cantidad | Núcleo | Hecha | RN-12, RN-24, RN-25 | [02](../specs/02-catalogo-e-inventario/spec.md) | Detalle `/explorar/equipo/:id` |
| [H-E2-05](E2-catalogo-e-inventario.md#h-e2-05-ver-y-pedir-kits-y-espacios) Ver y pedir kits y espacios | Después | Hecha | RN-17, D-31, P-18 | [02](../specs/02-catalogo-e-inventario/spec.md), [03](../specs/03-reservas/spec.md) | Detalle `/explorar/kit/:id` |
| [H-E2-06](E2-catalogo-e-inventario.md#h-e2-06-armar-y-cambiar-los-kits) Armar y cambiar los kits | Después | Pendiente | D-43, P-18 | Sin spec ([02](../specs/02-catalogo-e-inventario/spec.md) §8) | Inventario `/admin/inventario` |
| [H-E2-07](E2-catalogo-e-inventario.md#h-e2-07-contador-y-estado-de-cada-unidad) Contador y estado de cada unidad | Núcleo | Hecha | RN-24, RN-25, RN-38 | [02](../specs/02-catalogo-e-inventario/spec.md) | Inventario `/admin/inventario` |
| [H-E2-08](E2-catalogo-e-inventario.md#h-e2-08-agregar-y-quitar-equipos-desde-la-página) Agregar y quitar equipos | Núcleo | Parcial (equipos y unidades; faltan kits y fotos) | RN-12, D-47 | [02d](../specs/02-catalogo-e-inventario/spec-inventario-editable.md) | Inventario `/admin/inventario` |
| [H-E2-09](E2-catalogo-e-inventario.md#h-e2-09-cargar-el-inventario-desde-excel) Cargar desde Excel | Después | Pendiente | D-05, P-21, P-29 | Sin spec ([02](../specs/02-catalogo-e-inventario/spec.md) §8) | Por definir |
| [H-E2-10](E2-catalogo-e-inventario.md#h-e2-10-horario-de-cada-artículo) Horario de cada artículo | Núcleo | Parcial | RN-13–17, P-09, P-35 | [02](../specs/02-catalogo-e-inventario/spec.md), [03](../specs/03-reservas/spec.md) §7 | Inicio `/` |
| [H-E3-01](E3-reserva-del-estudiante.md#h-e3-01-un-carrito-que-no-se-borra) Un carrito que no se borra | Núcleo | Hecha | RN-05, RN-08, P-33 | [03](../specs/03-reservas/spec.md) | Carrito `/carrito` |
| [H-E3-02](E3-reserva-del-estudiante.md#h-e3-02-mandar-todo-en-una-sola-solicitud) Una sola solicitud | Núcleo | Hecha | RN-05–07, RN-09, RN-10, P-12 | [03](../specs/03-reservas/spec.md) | Revisión `/carrito/revision` |
| [H-E3-03](E3-reserva-del-estudiante.md#h-e3-03-saber-que-mi-solicitud-está-en-espera) Saber que está en espera | Núcleo | Hecha | RN-27, RN-35 | [03](../specs/03-reservas/spec.md) | Enviada `/reservas/:id/enviada` |
| [H-E3-04](E3-reserva-del-estudiante.md#h-e3-04-ver-mis-reservas-y-mi-historial) Mis reservas e historial | Núcleo | Hecha | RN-33, RN-35 | [03](../specs/03-reservas/spec.md) | `/reservas`, `/reservas/:id` |
| [H-E3-05](E3-reserva-del-estudiante.md#h-e3-05-cancelar-una-reserva) Cancelar una reserva | Núcleo | Hecha | RN-19, RN-30, P-26 | [03](../specs/03-reservas/spec.md) | Detalle `/reservas/:id` |
| [H-E3-06](E3-reserva-del-estudiante.md#h-e3-06-cancelar-sin-motivo-obligatorio-y-en-menos-pasos) Cancelar sin motivo y en menos pasos | Núcleo | Pendiente (en PR) | RN-19, RN-39, D-41, D-44, P-46 | [03](../specs/03-reservas/spec.md) (CA-6b y CA-6c) | Detalle `/reservas/:id` |
| [H-E3-07](E3-reserva-del-estudiante.md#h-e3-07-descargar-el-comprobante) Descargar el comprobante | Fuera de prioridad (P-39) | Hecha | RN-28, RN-33, P-39 | [03](../specs/03-reservas/spec.md) | `/reservas/:id/comprobante` |
| [H-E4-01](E4-trabajo-del-administrador.md#h-e4-01-aprobar-o-rechazar-solicitudes) Aprobar o rechazar | Núcleo | Parcial | RN-11, RN-18, RN-36, P-32 | [03](../specs/03-reservas/spec.md), [02](../specs/02-catalogo-e-inventario/spec.md) §8 | Solicitudes `/admin/solicitudes` (marcador) |
| [H-E4-02](E4-trabajo-del-administrador.md#h-e4-02-cambiar-carritos-y-reservas-de-los-estudiantes) Cambiar carritos y reservas | Después | Parcial | RN-21, D-29, D-45 | [02c](../specs/02-catalogo-e-inventario/spec-editar-solicitud.md) | `/admin/solicitudes/:id/editar` |
| [H-E4-03](E4-trabajo-del-administrador.md#h-e4-03-dejar-notas-internas) Notas internas | Después | Parcial | D-14, P-12 | [03](../specs/03-reservas/spec.md) §4 | Solicitudes `/admin/solicitudes` (marcador) |
| [H-E4-04](E4-trabajo-del-administrador.md#h-e4-04-registrar-retiros-y-devoluciones) Retiros y devoluciones | Después | Parcial | RN-20, RN-35, P-27, P-36 | [03](../specs/03-reservas/spec.md), [02](../specs/02-catalogo-e-inventario/spec.md) §8 | Hoy `/admin/hoy` (marcador) |
| [H-E4-05](E4-trabajo-del-administrador.md#h-e4-05-panel-del-día) Panel del día | Después | Parcial | D-35 | [03](../specs/03-reservas/spec.md), [02](../specs/02-catalogo-e-inventario/spec.md) §8 | Hoy `/admin/hoy` (marcador) |
| [H-E4-06](E4-trabajo-del-administrador.md#h-e4-06-bloqueo-automático-por-atraso-o-daño) Bloqueo automático | Después | Parcial | RN-22, RN-23, P-36–38 | [03](../specs/03-reservas/spec.md), [01](../specs/01-acceso-y-cuentas/spec.md) | Hoy `/admin/hoy`, `/admin/estudiantes` |
| [H-E4-07](E4-trabajo-del-administrador.md#h-e4-07-reportes) Reportes | Después (P-47) | Pendiente | D-06, D-22, D-46, P-23, P-47 | Sin spec ([03](../specs/03-reservas/spec.md) §4, datos) | Por definir |
| [H-E5-01](E5-avisos-y-experiencia.md#h-e5-01-correos-de-cada-paso) Correos de cada paso | Después | Pendiente | RN-27–30, RN-32, P-14, P-41 | [01](../specs/01-acceso-y-cuentas/spec.md) H-6, §9 | Correo |
| [H-E5-02](E5-avisos-y-experiencia.md#h-e5-02-recordatorios) Recordatorios | Después | Pendiente | RN-31, P-13 | [01](../specs/01-acceso-y-cuentas/spec.md) §9 | Correo |
| [H-E5-03](E5-avisos-y-experiencia.md#h-e5-03-avisos-dentro-de-la-página) Avisos dentro de la página | Fuera de prioridad (P-44) | Hecha | RN-27, P-44 | [03](../specs/03-reservas/spec.md) §5 | Avisos `/avisos` |
| [H-E5-04](E5-avisos-y-experiencia.md#h-e5-04-español-e-inglés) Español e inglés | Después | Hecha | RN-34 | [01](../specs/01-acceso-y-cuentas/spec.md), [02](../specs/02-catalogo-e-inventario/spec.md) | Todas |
| [H-E5-05](E5-avisos-y-experiencia.md#h-e5-05-que-funcione-bien-en-el-celular) Funciona en el celular | Núcleo | Hecha | D-34 | [02](../specs/02-catalogo-e-inventario/spec.md), DESIGN.md | Todas |
| [H-E5-06](E5-avisos-y-experiencia.md#h-e5-06-identidad-de-la-usfq-y-del-cocoa) Identidad USFQ y COCOA | Después | Hecha | D-32, P-42 | [DESIGN.md](../../DESIGN.md) | Todas |
| [H-E5-07](E5-avisos-y-experiencia.md#h-e5-07-chatbot-de-preguntas-frecuentes) Chatbot | Si alcanza | Pendiente | D-38, P-17 | Sin spec | Por definir |

## Cómo se mantiene

- Cuando una historia cambia de estado, se actualiza en su épica y en esta tabla en el mismo PR que la cambia.
- Una historia sin spec no se programa (AGENTS.md, flujo spec-driven): primero se escribe o se actualiza la spec del carril.
- Las historias nuevas toman el siguiente número de su épica (por ejemplo, H-E2-11) y citan la regla, decisión o pregunta del PRD de donde salen.

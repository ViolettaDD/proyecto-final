# Backlog de USFQ Reserva COCOA

Las historias de usuario del MVP, agrupadas por las épicas del [PRD §8](../prd/prd.md#8-épicas-del-mvp). Cada historia dice de qué punto del alcance sale, qué reglas cumple, en qué spec está y en qué pantalla se ve. Así se puede seguir el camino **PRD → historia → spec → pantalla**.

| Épica | Archivo | Spec |
|---|---|---|
| E1. Acceso y cuentas | [E1-acceso-y-cuentas.md](E1-acceso-y-cuentas.md) | [01-acceso-y-cuentas](../specs/01-acceso-y-cuentas/spec.md) |
| E2. Catálogo e inventario | [E2-catalogo-e-inventario.md](E2-catalogo-e-inventario.md) | [02-catalogo-e-inventario](../specs/02-catalogo-e-inventario/spec.md) |
| E3. Reserva del estudiante | [E3-reserva-del-estudiante.md](E3-reserva-del-estudiante.md) | [03-reservas](../specs/03-reservas/spec.md) |
| E4. Trabajo del administrador | [E4-trabajo-del-administrador.md](E4-trabajo-del-administrador.md) | [03-reservas](../specs/03-reservas/spec.md) y [02b Solicitudes y Hoy](../specs/02-catalogo-e-inventario/spec-solicitudes-hoy.md) |
| E5. Avisos y experiencia | [E5-avisos-y-experiencia.md](E5-avisos-y-experiencia.md) | [01-acceso-y-cuentas](../specs/01-acceso-y-cuentas/spec.md) y [DESIGN.md](../../DESIGN.md) |

## Cómo leer cada historia

- **ID:** `H-E<épica>-<número>`.
- **Prioridad:** la del [PRD §3](../prd/prd.md#3-alcance-del-mvp): núcleo, después o si alcanza, con el número del punto del alcance.
- **Estado:** el del sistema al 2 dic 2026. **Hecha**: funciona. **Parcial**: funciona una parte y falta otra (se dice cuál). **Pendiente**: todavía no está.
- **Criterios:** DADO / CUANDO / ENTONCES. Salen de los criterios de aceptación de las specs; lo que no está implementado sale del PRD.

## Resumen

| Estado | Historias |
|---|---|
| Hecha | 24 |
| Parcial | 5 |
| Pendiente | 9 |
| **Total** | **38** |

## Trazabilidad

| Historia | Prioridad (alcance) | Estado | Reglas | Spec | Pantalla o ruta |
|---|---|---|---|---|---|
| [H-E1-01](E1-acceso-y-cuentas.md#h-e1-01-entrar-con-el-correo-institucional) Entrar con el correo institucional | Núcleo (1) | Hecha | RN-01, RN-02, RN-03 | [01 §4](../specs/01-acceso-y-cuentas/spec.md) | `/acceso` |
| [H-E1-02](E1-acceso-y-cuentas.md#h-e1-02-que-la-sesión-no-se-reinicie-sola) Que la sesión no se reinicie sola | Núcleo (9) | Parcial | RN-08 | [01 §6](../specs/01-acceso-y-cuentas/spec.md) | todas |
| [H-E1-03](E1-acceso-y-cuentas.md#h-e1-03-ver-mi-perfil-y-el-estado-de-mi-cuenta) Ver mi perfil y el estado de mi cuenta | Núcleo (2) | Hecha | RN-37 | [01 §10](../specs/01-acceso-y-cuentas/spec.md) | `/perfil` |
| [H-E1-04](E1-acceso-y-cuentas.md#h-e1-04-dar-de-alta-a-un-estudiante) Dar de alta a un estudiante | Núcleo (2) | Hecha | RN-02 | [01 §5](../specs/01-acceso-y-cuentas/spec.md) | `/admin/estudiantes` |
| [H-E1-05](E1-acceso-y-cuentas.md#h-e1-05-guardar-los-datos-del-estudiante-al-darlo-de-alta) Guardar los datos del estudiante al darlo de alta | Después (3) | Pendiente | RN-40 | [01 §5](../specs/01-acceso-y-cuentas/spec.md) | `/admin/estudiantes` |
| [H-E1-06](E1-acceso-y-cuentas.md#h-e1-06-bloquear-y-desbloquear-a-un-estudiante) Bloquear y desbloquear a un estudiante | Núcleo (2) | Hecha | RN-22, RN-23, RN-37 | [01 §5](../specs/01-acceso-y-cuentas/spec.md) | `/admin/estudiantes` |
| [H-E1-07](E1-acceso-y-cuentas.md#h-e1-07-dar-de-baja-a-un-estudiante) Dar de baja a un estudiante | Núcleo (2) | Pendiente | RN-04 | [01 §5](../specs/01-acceso-y-cuentas/spec.md) | `/admin/estudiantes` |
| [H-E2-01](E2-catalogo-e-inventario.md#h-e2-01-elegir-primero-la-fecha) Elegir primero la fecha | Núcleo (4) | Hecha | RN-13 a RN-16 | [02 CA-1 a CA-6](../specs/02-catalogo-e-inventario/spec.md) | `/`, `/explorar` |
| [H-E2-02](E2-catalogo-e-inventario.md#h-e2-02-buscar-y-filtrar) Buscar y filtrar | Después (5) | Hecha | D-31 | [02 CA-8, CA-9](../specs/02-catalogo-e-inventario/spec.md) | `/explorar` |
| [H-E2-03](E2-catalogo-e-inventario.md#h-e2-03-ver-el-catálogo-con-fotos-reales) Ver el catálogo con fotos reales | Núcleo (6) | Hecha | RN-25, RN-26 | [02 CA-7, CA-10](../specs/02-catalogo-e-inventario/spec.md) | `/explorar` |
| [H-E2-04](E2-catalogo-e-inventario.md#h-e2-04-elegir-la-unidad-o-la-cantidad) Elegir la unidad o la cantidad | Núcleo (7) | Hecha | RN-12, RN-24, RN-25 | [02 CA-11 a CA-13](../specs/02-catalogo-e-inventario/spec.md) | `/explorar/equipo/:id` |
| [H-E2-05](E2-catalogo-e-inventario.md#h-e2-05-ver-kits-y-espacios) Ver kits y espacios | Después (8) | Hecha | P-18 | [02 CA-14](../specs/02-catalogo-e-inventario/spec.md) | `/explorar/kit/:id` |
| [H-E2-06](E2-catalogo-e-inventario.md#h-e2-06-ver-el-inventario-y-cambiar-el-estado-de-una-unidad) Ver el inventario y cambiar el estado de una unidad | Núcleo (18, 19) | Hecha | RN-24, RN-25, RN-38 | [02 CA-16 a CA-19](../specs/02-catalogo-e-inventario/spec.md) | `/admin/inventario` |
| [H-E2-07](E2-catalogo-e-inventario.md#h-e2-07-agregar-editar-y-quitar-equipos-desde-la-página) Agregar, editar y quitar equipos desde la página | Núcleo (18) | Pendiente | D-47 | [02 §8](../specs/02-catalogo-e-inventario/spec.md) | `/admin/inventario` |
| [H-E2-08](E2-catalogo-e-inventario.md#h-e2-08-editar-las-piezas-de-un-kit) Editar las piezas de un kit | Después (8) | Pendiente | D-43, P-18 | [02 §8](../specs/02-catalogo-e-inventario/spec.md) | `/admin/inventario` |
| [H-E2-09](E2-catalogo-e-inventario.md#h-e2-09-horario-de-cada-artículo) Horario de cada artículo | Núcleo (21) | Parcial | RN-13, RN-15, RN-16 | [02 §7](../specs/02-catalogo-e-inventario/spec.md) | sin pantalla |
| [H-E2-10](E2-catalogo-e-inventario.md#h-e2-10-cargar-el-inventario-desde-el-excel-del-cliente) Cargar el inventario desde el Excel | Después (20) | Pendiente | D-05, P-29 | sin spec | sin pantalla |
| [H-E3-01](E3-reserva-del-estudiante.md#h-e3-01-un-carrito-que-no-se-borra-solo) Un carrito que no se borra solo | Núcleo (9) | Hecha | RN-08 | [03 §2](../specs/03-reservas/spec.md) | `/carrito` |
| [H-E3-02](E3-reserva-del-estudiante.md#h-e3-02-mandar-todo-en-una-sola-solicitud-con-una-nota) Mandar todo en una sola solicitud | Núcleo (10) | Hecha | RN-05, RN-10 | [03 CA-1 a CA-4](../specs/03-reservas/spec.md) | `/carrito/revision` |
| [H-E3-03](E3-reserva-del-estudiante.md#h-e3-03-saber-que-mi-solicitud-está-en-espera) Saber que mi solicitud está en espera | Núcleo (11) | Hecha | RN-27, RN-35 | [03 §5](../specs/03-reservas/spec.md) | `/reservas/:id/enviada` |
| [H-E3-04](E3-reserva-del-estudiante.md#h-e3-04-cancelar-mi-reserva) Cancelar mi reserva | Núcleo (15) | Parcial | RN-19, RN-39 | [03 CA-6, CA-6b](../specs/03-reservas/spec.md) | `/reservas/:id` |
| [H-E3-05](E3-reserva-del-estudiante.md#h-e3-05-ver-mi-historial) Ver mi historial | Núcleo (16) | Hecha | RN-33, RN-35 | [03 CA-7](../specs/03-reservas/spec.md) | `/reservas` |
| [H-E3-06](E3-reserva-del-estudiante.md#h-e3-06-descargar-el-comprobante) Descargar el comprobante | Fuera del MVP (17) | Hecha | P-39 | [03 CA-9](../specs/03-reservas/spec.md) | `/reservas/:id/comprobante` |
| [H-E3-07](E3-reserva-del-estudiante.md#h-e3-07-no-mandar-solicitudes-si-estoy-bloqueado) No mandar solicitudes si estoy bloqueado | Núcleo (10) | Hecha | RN-22, P-24 | [03 CA-8](../specs/03-reservas/spec.md) | `/carrito/revision` |
| [H-E4-01](E4-trabajo-del-administrador.md#h-e4-01-aprobar-o-rechazar-solicitudes) Aprobar o rechazar solicitudes | Núcleo (12) | Hecha | RN-11, RN-18, RN-36 | [02b](../specs/02-catalogo-e-inventario/spec-solicitudes-hoy.md), [03 CA-4](../specs/03-reservas/spec.md) | `/admin/solicitudes` |
| [H-E4-02](E4-trabajo-del-administrador.md#h-e4-02-cambiar-carritos-y-reservas-de-los-estudiantes) Cambiar carritos y reservas | Después (13) | Parcial | RN-21 | [03 §8](../specs/03-reservas/spec.md) | sin pantalla |
| [H-E4-03](E4-trabajo-del-administrador.md#h-e4-03-dejar-notas-internas) Dejar notas internas | Después (14) | Hecha | P-12 | [02b](../specs/02-catalogo-e-inventario/spec-solicitudes-hoy.md), [03 §4](../specs/03-reservas/spec.md) | `/admin/solicitudes` |
| [H-E4-04](E4-trabajo-del-administrador.md#h-e4-04-registrar-retiros-y-devoluciones) Registrar retiros y devoluciones | Después (22) | Hecha | RN-20, RN-35 | [02b](../specs/02-catalogo-e-inventario/spec-solicitudes-hoy.md), [03 §2](../specs/03-reservas/spec.md) | `/admin/hoy` |
| [H-E4-05](E4-trabajo-del-administrador.md#h-e4-05-bloquear-solo-al-que-devuelve-tarde) Bloquear solo al que devuelve tarde | Después (23) | Hecha | RN-22, RN-23 | [02b](../specs/02-catalogo-e-inventario/spec-solicitudes-hoy.md), [03 §2](../specs/03-reservas/spec.md) | `/admin/hoy` |
| [H-E4-06](E4-trabajo-del-administrador.md#h-e4-06-ver-el-panel-del-día) Ver el panel del día | Después (24) | Hecha | D-35 | [02b](../specs/02-catalogo-e-inventario/spec-solicitudes-hoy.md), [02 §8](../specs/02-catalogo-e-inventario/spec.md) | `/admin/hoy` |
| [H-E4-07](E4-trabajo-del-administrador.md#h-e4-07-sacar-reportes) Sacar reportes | Si alcanza (26) | Pendiente | D-06, D-22, P-23 | sin spec | sin pantalla |
| [H-E5-01](E5-avisos-y-experiencia.md#h-e5-01-recibir-correos-cuando-cambia-mi-reserva) Recibir correos | Después (25) | Pendiente | RN-27 a RN-32 | [01 §9](../specs/01-acceso-y-cuentas/spec.md) | correo |
| [H-E5-02](E5-avisos-y-experiencia.md#h-e5-02-recibir-recordatorios) Recibir recordatorios | Después (25) | Pendiente | RN-31 | [01 §9](../specs/01-acceso-y-cuentas/spec.md) | correo |
| [H-E5-03](E5-avisos-y-experiencia.md#h-e5-03-ver-mis-avisos-en-la-página) Ver mis avisos en la página | Después (25) | Hecha | RN-27, P-44 | [03 §5](../specs/03-reservas/spec.md) | `/avisos` |
| [H-E5-04](E5-avisos-y-experiencia.md#h-e5-04-usar-la-página-en-español-o-en-inglés) Español o inglés | Después (27) | Hecha | RN-34 | [01 CA-13](../specs/01-acceso-y-cuentas/spec.md), [02 CA-20](../specs/02-catalogo-e-inventario/spec.md) | todas |
| [H-E5-05](E5-avisos-y-experiencia.md#h-e5-05-usar-la-página-cómodo-en-el-celular) Cómodo en el celular | Núcleo (28) | Hecha | D-34 | [02 CA-21](../specs/02-catalogo-e-inventario/spec.md) | todas |
| [H-E5-06](E5-avisos-y-experiencia.md#h-e5-06-reconocer-la-identidad-de-la-usfq-y-del-cocoa) Identidad de la USFQ y del COCOA | Después (29) | Parcial | D-32, P-42 | [DESIGN.md](../../DESIGN.md) | todas |
| [H-E5-07](E5-avisos-y-experiencia.md#h-e5-07-preguntarle-al-chatbot) Preguntarle al chatbot | Si alcanza (30) | Pendiente | P-17 | sin spec | sin pantalla |

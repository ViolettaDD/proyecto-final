# E1. Acceso y cuentas

Épica del [PRD §8](../prd/prd.md#8-épicas-del-mvp): entrar con la cuenta de la USFQ, cuentas que crea el administrador, bajas, bloqueos y la ficha del estudiante.
Spec: [docs/specs/01-acceso-y-cuentas/spec.md](../specs/01-acceso-y-cuentas/spec.md) (carril A). Volver al [índice del backlog](README.md).

El estado es el de `main` al 2 dic 2026, comprobado en el código. **Hecha**: funciona en `main`. **Parcial**: hay una parte en `main` y falta otra. **Pendiente**: no hay nada en `main`.

---

## H-E1-01. Entrar con el correo institucional

Como estudiante o administrador, quiero entrar con mi correo de la USFQ y un código que me llega al correo, para no tener que crear ni recordar otra contraseña.

| Prioridad | Estado | Reglas | Spec | Pantalla |
|---|---|---|---|---|
| Núcleo (alcance 1) | Hecha | RN-01, RN-02, RN-03, P-05, P-30 | [spec 01 §4, H-1](../specs/01-acceso-y-cuentas/spec.md#4-login-código-al-correo-recomendado-frente-a-enlace-mágico) | `/acceso` |

- **DADO** un correo de la USFQ dado de alta, **CUANDO** pide el código y lo escribe, **ENTONCES** entra a su inicio (`/` el estudiante, `/admin/hoy` el administrador).
- **DADO** un correo de la USFQ que nadie dio de alta, **CUANDO** pide el código, **ENTONCES** ve el mismo mensaje que alguien dado de alta, no le llega nada y no se crea ninguna cuenta.
- **DADO** un correo de Gmail u otro dominio, **CUANDO** pide el código, **ENTONCES** ve "Usa tu correo de la USFQ." y no se llama a Supabase.
- **DADO** un código incorrecto o vencido, **CUANDO** lo envía, **ENTONCES** ve "El código no es válido o ya venció. Pide uno nuevo." y puede pedir otro a los 60 segundos.
- **DADO** la pantalla de acceso, **CUANDO** se abre, **ENTONCES** no hay botón de "Crear cuenta" ni de "Entrar con Google" (RN-02).

## H-E1-02. Que la sesión no se reinicie sola

Como estudiante, quiero que mi sesión siga abierta mientras uso la página y que, si paso una hora sin hacer nada, se cierre sin perder mi carrito, para no tener que volver a armarlo.

| Prioridad | Estado | Reglas | Spec | Pantalla |
|---|---|---|---|---|
| Núcleo (alcance 9) | Parcial: la sesión se guarda y se renueva; falta el cierre por 1 h sin actividad (tarea T10 de la spec 01) | RN-08, D-15, P-07, P-33 | [spec 01 §6, H-2](../specs/01-acceso-y-cuentas/spec.md#6-sesión) | todas |

- **DADO** un estudiante con sesión, **CUANDO** cierra y abre el navegador antes de una hora, **ENTONCES** sigue dentro. *(Hecho.)*
- **DADO** un estudiante que no toca la página por 60 minutos, **CUANDO** pasa ese tiempo, **ENTONCES** la sesión se cierra, ve "Cerramos tu sesión después de 1 hora sin actividad. Tu carrito sigue guardado." y, al volver a entrar, el carrito sigue igual. *(Pendiente.)*

## H-E1-03. Ver mi perfil y el estado de mi cuenta

Como estudiante, quiero ver en Perfil mi nombre, correo, código y el estado de mi cuenta, para saber si puedo mandar solicitudes y hasta cuándo estoy bloqueado.

| Prioridad | Estado | Reglas | Spec | Pantalla |
|---|---|---|---|---|
| Núcleo (alcance 2) | Hecha | RN-37, P-24 | [spec 01 §10, H-3](../specs/01-acceso-y-cuentas/spec.md#10-pantallas-designmd-7) | `/perfil` |

- **DADO** un estudiante activo, **CUANDO** abre Perfil, **ENTONCES** ve su nombre, correo, código y la etiqueta "Activa".
- **DADO** un estudiante bloqueado, **CUANDO** abre Perfil, **ENTONCES** ve "Tu cuenta está bloqueada hasta el …" con la fecha y el motivo.
- **DADO** un estudiante bloqueado, **CUANDO** entra, **ENTONCES** puede navegar y ver su historial (P-24).

## H-E1-04. Dar de alta a un estudiante

Como administrador, quiero dar de alta a un estudiante con su correo institucional, para que solo entre la gente que yo autorizo.

| Prioridad | Estado | Reglas | Spec | Pantalla |
|---|---|---|---|---|
| Núcleo (alcance 2) | Hecha (con correo, nombre y código Banner opcional) | RN-02, D-03 | [spec 01 §5, H-4](../specs/01-acceso-y-cuentas/spec.md#5-cuentas-por-el-administrador) | `/admin/estudiantes` |

- **DADO** el administrador en Estudiantes, **CUANDO** da de alta un correo con nombre, **ENTONCES** la persona aparece en la lista como "Activa".
- **DADO** un correo que ya tiene cuenta, **CUANDO** lo da de alta otra vez, **ENTONCES** ve "Ese correo ya tiene una cuenta.".
- **DADO** un correo que no es de la USFQ, **CUANDO** lo da de alta, **ENTONCES** ve "Usa un correo de la USFQ.".
- **DADO** que no hay estudiantes, **CUANDO** abre Estudiantes, **ENTONCES** ve "Todavía no hay estudiantes." con el botón "Dar de alta".

## H-E1-05. Guardar los datos del estudiante al darlo de alta

Como administrador, quiero registrar el correo, el nombre, el semestre, el teléfono y la carrera del estudiante al darlo de alta, y verlos en su ficha, para saber a quién le presto los equipos.

| Prioridad | Estado | Reglas | Spec | Pantalla |
|---|---|---|---|---|
| Después (alcance 3; pedido del cliente el 2 dic) | Pendiente: hoy solo se guardan correo, nombre y código Banner | RN-40, D-42, P-16, P-45 | [spec 01 §5](../specs/01-acceso-y-cuentas/spec.md#5-cuentas-por-el-administrador) (hay que agregarlo) | `/admin/estudiantes` |

- **DADO** el administrador en Estudiantes, **CUANDO** da de alta a un estudiante, **ENTONCES** el formulario le pide correo, nombre, semestre, teléfono y carrera.
- **DADO** un estudiante dado de alta, **CUANDO** el administrador lo busca en la lista, **ENTONCES** ve esos datos y si está bloqueado.

## H-E1-06. Bloquear y desbloquear a un estudiante

Como administrador, quiero bloquear a un estudiante por dos semanas y poder quitarle el bloqueo antes, para cumplir las reglas de atraso y daño.

| Prioridad | Estado | Reglas | Spec | Pantalla |
|---|---|---|---|---|
| Núcleo (alcance 2) | Hecha (a mano desde Estudiantes) | RN-22, RN-23, RN-37, P-38 | [spec 01 §5, H-5](../specs/01-acceso-y-cuentas/spec.md#5-cuentas-por-el-administrador) | `/admin/estudiantes` |

- **DADO** un estudiante activo, **CUANDO** el administrador lo bloquea por daño y confirma, **ENTONCES** la lista dice "Bloqueada hasta el …" (14 días después) y el estudiante lo ve en Perfil.
- **DADO** un estudiante bloqueado, **CUANDO** intenta mandar una solicitud, **ENTONCES** no puede (ver [H-E3-07](E3-reserva-del-estudiante.md#h-e3-07-no-mandar-solicitudes-si-estoy-bloqueado)).
- **DADO** un estudiante bloqueado, **CUANDO** el administrador lo desbloquea, **ENTONCES** vuelve a "Activa".

## H-E1-07. Dar de baja a un estudiante

Como administrador, quiero dar de baja a quien ya no está en la universidad, para que no pueda volver a entrar.

| Prioridad | Estado | Reglas | Spec | Pantalla |
|---|---|---|---|---|
| Núcleo (alcance 2) | Pendiente (tarea T11 de la spec 01) | RN-04, RN-37 | [spec 01 §5, H-5](../specs/01-acceso-y-cuentas/spec.md#5-cuentas-por-el-administrador) | `/admin/estudiantes` |

- **DADO** un estudiante dado de baja, **CUANDO** pide el código, **ENTONCES** ve el mensaje genérico y no puede entrar.
- **DADO** un estudiante con la sesión abierta, **CUANDO** el administrador lo da de baja y el estudiante recarga, **ENTONCES** la sesión se cierra con "Tu cuenta fue dada de baja. Escribe a la bodega COCOA.".

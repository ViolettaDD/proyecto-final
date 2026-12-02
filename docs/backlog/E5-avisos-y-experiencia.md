# E5. Avisos y experiencia

Épica del [PRD §8](../prd/prd.md#8-épicas-del-mvp): correos y recordatorios, español e inglés, diseño para celular, identidad de la USFQ y el COCOA, y el chatbot si alcanza.
Los correos son del carril A ([spec 01 §9](../specs/01-acceso-y-cuentas/spec.md#9-correos-rn-27-a-rn-32-todo-después-de-la-demo)); el resto lo cumplen todas las pantallas según el [DESIGN.md](../../DESIGN.md). Volver al [índice del backlog](README.md).

El estado es el de `main` al 2 dic 2026, comprobado en el código. **Hecha**: funciona en `main`. **Parcial**: hay una parte en `main` y falta otra. **Pendiente**: no hay nada en `main`.

---

## H-E5-01. Recibir correos cuando cambia mi reserva

Como estudiante o administrador, quiero recibir un correo cuando se pide, aprueba, rechaza o cancela una reserva, para enterarme sin entrar a la página.

| Prioridad | Estado | Reglas | Spec | Pantalla |
|---|---|---|---|---|
| Después (alcance 25) | Pendiente: la función `enviar-correo` solo tiene su README (tarea T12 de la spec 01) | RN-27 a RN-30, RN-32, D-27, P-14, P-41 | [spec 01 §9, H-6](../specs/01-acceso-y-cuentas/spec.md#9-correos-rn-27-a-rn-32-todo-después-de-la-demo) | correo |

- **DADO** una solicitud nueva, **CUANDO** se manda, **ENTONCES** les llega un correo a los administradores y no al estudiante (RN-27).
- **DADO** una solicitud, **CUANDO** se aprueba, **ENTONCES** le llega un correo al estudiante y una confirmación a los administradores (RN-28).
- **DADO** una solicitud, **CUANDO** se rechaza o se cancela, **ENTONCES** le llega un correo al estudiante (y, si se cancela, también a los administradores, P-14).
- **DADO** cualquier correo, **CUANDO** se manda, **ENTONCES** solo va a correos institucionales (RN-32).

## H-E5-02. Recibir recordatorios

Como estudiante, quiero un recordatorio antes de que empiece mi reserva y otro antes de devolver, para no llegar tarde ni quedar bloqueado.

| Prioridad | Estado | Reglas | Spec | Pantalla |
|---|---|---|---|---|
| Después (alcance 25) | Pendiente (tarea T13 de la spec 01) | RN-31, P-13 | [spec 01 §9](../specs/01-acceso-y-cuentas/spec.md#9-correos-rn-27-a-rn-32-todo-después-de-la-demo) | correo |

- **DADO** una reserva Aprobada, **CUANDO** faltan 24 horas para el inicio, **ENTONCES** le llega un recordatorio al estudiante.
- **DADO** una reserva En curso, **CUANDO** falta 1 hora para la devolución, **ENTONCES** le llega un recordatorio al estudiante.

## H-E5-03. Ver mis avisos en la página

Como estudiante, quiero ver en la campana el último cambio de cada reserva, para saber qué pasó sin buscar en el correo.

| Prioridad | Estado | Reglas | Spec | Pantalla |
|---|---|---|---|---|
| Después (alcance 25) | Hecha | RN-27, P-44 | [spec 03 §5](../specs/03-reservas/spec.md#5-pantallas) | `/avisos` |

- **DADO** un estudiante con reservas, **CUANDO** abre Avisos, **ENTONCES** ve el último cambio de cada una, incluido "En espera de aprobación".
- **DADO** un estudiante sin reservas, **CUANDO** abre Avisos, **ENTONCES** ve un mensaje de vacío.

## H-E5-04. Usar la página en español o en inglés

Como estudiante o administrador, quiero cambiar entre español e inglés con un botón, para leer todo en el idioma que prefiero.

| Prioridad | Estado | Reglas | Spec | Pantalla |
|---|---|---|---|---|
| Después (alcance 27) | Hecha | RN-34, D-33, DE-17 | CA de idioma de cada spec: [01 CA-13](../specs/01-acceso-y-cuentas/spec.md#7-criterios-de-aceptación), [02 CA-20](../specs/02-catalogo-e-inventario/spec.md#4-criterios-de-aceptación) | todas |

- **DADO** cualquier pantalla, **CUANDO** se abre, **ENTONCES** está en español.
- **DADO** cualquier pantalla, **CUANDO** toca "EN", **ENTONCES** todo el texto de la interfaz pasa a inglés, sin mezclar idiomas. Los nombres de equipos, kits y categorías se quedan como vienen de la base (DE-17).

## H-E5-05. Usar la página cómodo en el celular

Como estudiante o administrador, quiero usar la página en el celular sin moverme de lado y con botones fáciles de tocar, para reservar entre clases.

| Prioridad | Estado | Reglas | Spec | Pantalla |
|---|---|---|---|---|
| Núcleo (alcance 28) | Hecha | D-34 | [spec 02, CA-21](../specs/02-catalogo-e-inventario/spec.md#4-criterios-de-aceptación) y [DESIGN.md §10](../../DESIGN.md#10-accesibilidad) | todas |

- **DADO** una pantalla de 360 px de ancho, **CUANDO** se abre cualquier pantalla, **ENTONCES** no hay que moverse de lado.
- **DADO** cualquier cosa que se toca, **CUANDO** se mide, **ENTONCES** tiene por lo menos 48 px y se ve el foco al usar el teclado.

## H-E5-06. Reconocer la identidad de la USFQ y del COCOA

Como estudiante, quiero que la página se vea como la USFQ, para confiar en que es la oficial.

| Prioridad | Estado | Reglas | Spec | Pantalla |
|---|---|---|---|---|
| Después (alcance 29) | Parcial: colores y letras del [DESIGN.md](../../DESIGN.md) en todas las pantallas; el logo no está en `main` y falta el manual de marca | D-32, P-42 | [DESIGN.md](../../DESIGN.md) y [spec 03 §7](../specs/03-reservas/spec.md#7-provisional-y-cambios-frente-al-prd) (logo) | todas |

- **DADO** cualquier pantalla, **CUANDO** se abre, **ENTONCES** usa solo los colores y las letras del DESIGN.md. *(Hecho.)*
- **DADO** la pantalla de acceso, **CUANDO** se abre, **ENTONCES** muestra el logo de la USFQ. *(Pendiente.)*

## H-E5-07. Preguntarle al chatbot

Como estudiante, quiero hacerle preguntas frecuentes a un chatbot dentro de la página, para resolver dudas sin escribirle a la bodega.

| Prioridad | Estado | Reglas | Spec | Pantalla |
|---|---|---|---|---|
| Si alcanza (alcance 30); es lo primero que sale | Pendiente | D-38, P-17 | Todavía no tiene spec; se escribe con [la plantilla](../specs/_plantilla/spec.md) | sin pantalla todavía |

- **DADO** un estudiante, **CUANDO** abre el chatbot y hace una pregunta frecuente, **ENTONCES** recibe la respuesta sin tapar el botón principal de la pantalla.

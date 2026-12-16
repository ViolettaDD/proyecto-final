# E5. Avisos y experiencia

Correos y recordatorios, español e inglés, diseño para celular, identidad de la USFQ y el COCOA, y el chatbot si alcanza ([PRD §8](../prd/prd.md#8-épicas-del-mvp)).

- **Specs:** los correos son del carril A ([spec 01](../specs/01-acceso-y-cuentas/spec.md), §9). El idioma, el celular y la identidad los cumple cada carril en sus pantallas, con [DESIGN.md](../../DESIGN.md).
- **Estado:** lo que hay en `main` al 2 dic 2026, revisado en el código.
- Índice y trazabilidad: [README.md](README.md).


## H-E5-01. Correos de cada paso

- **Historia:** Como estudiante y como administrador, quiero recibir un correo cuando se pide, se aprueba, se rechaza o se cancela una reserva, para enterarme sin entrar a la página.
- **Prioridad:** Después (alcance 25).
- **Estado en `main`:** Pendiente. Solo está el diseño de la función `enviar-correo` en su README (tarea T12 de la spec 01). Ojo: la pantalla "En espera" ya promete que se avisará por correo ([deuda técnica](../deuda-tecnica.md), DT-C5).
- **Reglas:** RN-27, RN-28, RN-29, RN-30, RN-32 · D-27, D-28 · P-14, P-41.
- **Spec:** [01, historia H-6 y §9](../specs/01-acceso-y-cuentas/spec.md).
- **Pantalla:** ninguna (correo).
- **Criterios:**
  - DADO que un estudiante manda una solicitud, CUANDO se crea, ENTONCES a los administradores les llega un correo y al estudiante no (RN-27).
  - DADO que el administrador aprueba una solicitud, CUANDO cambia el estado, ENTONCES al estudiante le llega el correo de aprobación y a los administradores una confirmación (RN-28).
  - DADO que el administrador rechaza una solicitud, CUANDO cambia el estado, ENTONCES al estudiante le llega un correo [PROVISIONAL P-41].
  - DADO que se cancela una reserva, CUANDO cambia el estado, ENTONCES les llega un correo al estudiante y a los administradores [PROVISIONAL P-14].
  - DADO un destinatario con un correo que no es de la USFQ, CUANDO se va a mandar un correo, ENTONCES no se le manda (RN-32).


## H-E5-02. Recordatorios

- **Historia:** Como estudiante, quiero un recordatorio antes de que empiece mi reserva y otro antes de la hora de devolución, para no olvidarme.
- **Prioridad:** Después (alcance 25).
- **Estado en `main`:** Pendiente (tarea T13 de la spec 01).
- **Reglas:** RN-31 · D-27 · P-13.
- **Spec:** [01, §9](../specs/01-acceso-y-cuentas/spec.md).
- **Pantalla:** ninguna (correo).
- **Criterios:**
  - DADO una reserva Aprobada, CUANDO faltan 24 horas para que empiece, ENTONCES al estudiante le llega un recordatorio [PROVISIONAL P-13].
  - DADO una reserva En curso, CUANDO falta 1 hora para la devolución, ENTONCES al estudiante le llega un recordatorio [PROVISIONAL P-13].


## H-E5-03. Avisos dentro de la página

- **Historia:** Como estudiante, quiero ver en la campana el último cambio de cada reserva, para enterarme sin revisar una por una.
- **Prioridad:** Fuera de la lista de prioridades del PRD §3; la campana está en P-44.
- **Estado en `main`:** Hecha (sin notificaciones push ni marcas de leído).
- **Reglas:** RN-27 · P-44.
- **Spec:** [03, §5](../specs/03-reservas/spec.md).
- **Pantalla:** Avisos, `/avisos`.
- **Criterios:**
  - DADO un estudiante con reservas, CUANDO abre Avisos, ENTONCES ve el último cambio de cada reserva con su estado.
  - DADO un estudiante sin reservas, CUANDO abre Avisos, ENTONCES ve un mensaje de vacío.
  - DADO que el administrador cambió los artículos de una reserva, CUANDO el estudiante abre Avisos, ENTONCES esa reserva sale arriba con "Cambiaron los artículos de tu reserva" (spec 03 CA-10). Sin correo.


## H-E5-04. Español e inglés

- **Historia:** Como estudiante o administrador, quiero usar la página en español y poder pasarla a inglés, para leerla en el idioma que prefiera.
- **Prioridad:** Después (alcance 27).
- **Estado en `main`:** Hecha en todas las pantallas. Los nombres de los equipos, kits y categorías no se traducen porque son datos del inventario (DE-17).
- **Reglas:** RN-34 · D-33.
- **Spec:** [01, CA-13](../specs/01-acceso-y-cuentas/spec.md) y [02, CA-20](../specs/02-catalogo-e-inventario/spec.md).
- **Pantalla:** todas (botón ES/EN).
- **Criterios:**
  - DADO cualquier pantalla, CUANDO se abre por primera vez, ENTONCES está en español.
  - DADO el botón ES/EN, CUANDO se pasa a inglés, ENTONCES no queda ningún texto de la interfaz en español, y al revés.


## H-E5-05. Que funcione bien en el celular

- **Historia:** Como estudiante o administrador, quiero usar la página cómodamente en el celular, para reservar o aprobar entre clases.
- **Prioridad:** Núcleo (alcance 28).
- **Estado en `main`:** Hecha. Desde 1024 px el menú pasa a la izquierda (DE-18, por confirmar en el grupo).
- **Reglas:** D-34.
- **Spec:** [02, CA-21](../specs/02-catalogo-e-inventario/spec.md); [DESIGN.md §6 y §10](../../DESIGN.md).
- **Pantalla:** todas.
- **Criterios:**
  - DADO una pantalla de 360 px de ancho, CUANDO se abre cualquier página, ENTONCES no hay scroll horizontal.
  - DADO cualquier botón o enlace, CUANDO se mide, ENTONCES tiene al menos 48 px y el foco se ve.


## H-E5-06. Identidad de la USFQ y del COCOA

- **Historia:** Como cliente, quiero que la página use los colores, los logos y el estilo de la USFQ y del COCOA, para que se reconozca como nuestra.
- **Prioridad:** Después (alcance 29).
- **Estado en `main`:** Hecha con los valores provisionales de [DESIGN.md](../../DESIGN.md) [PROVISIONAL P-42]: falta el manual de marca.
- **Reglas:** D-32 · P-42, P-43.
- **Spec:** [DESIGN.md](../../DESIGN.md) (todas las specs lo citan); estilos en `app/src/styles/tokens.css`.
- **Pantalla:** todas.
- **Criterios:**
  - DADO cualquier pantalla, CUANDO se revisa el código, ENTONCES los colores, las fuentes y los espacios salen solo de las variables de `tokens.css`.
  - DADO un botón principal, CUANDO se mide el contraste, ENTONCES el texto blanco sobre el rojo llega por lo menos a 4.5:1 (#C41B1E).
  - DADO un estado (de reserva, de unidad o de cuenta), CUANDO se muestra, ENTONCES va con texto, no solo con color.


## H-E5-07. Chatbot de preguntas frecuentes

- **Historia:** Como estudiante, quiero preguntarle a un chatbot las dudas frecuentes, para no escribirle al administrador.
- **Prioridad:** Si alcanza (alcance 30). Es lo primero que sale si no alcanzamos.
- **Estado en `main`:** Pendiente.
- **Reglas:** D-38 · P-17.
- **Spec:** todavía no tiene; [DESIGN.md §7](../../DESIGN.md) tiene su componente.
- **Pantalla:** por definir.
- **Criterios:**
  - DADO un estudiante en la página, CUANDO hace una pregunta frecuente, ENTONCES el chatbot le responde dentro de la web [PROVISIONAL P-17].

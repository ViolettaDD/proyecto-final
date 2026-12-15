# E1. Acceso y cuentas

Entrar con la cuenta de la USFQ, cuentas que crea el administrador, bajas, bloqueos y la ficha del estudiante ([PRD §8](../prd/prd.md#8-épicas-del-mvp)).

- **Spec:** [docs/specs/01-acceso-y-cuentas/spec.md](../specs/01-acceso-y-cuentas/spec.md) (carril A).
- **Estado:** lo que hay en `main` al 2 dic 2026, revisado en el código. Los correos están en [E5](E5-avisos-y-experiencia.md).
- Índice y trazabilidad: [README.md](README.md).


## H-E1-01. Entrar con el correo de la USFQ

- **Historia:** Como estudiante, quiero entrar con mi correo institucional y un código que me llega al correo, para no tener que crear ni recordar otra contraseña.
- **Prioridad:** Núcleo (alcance 1).
- **Estado en `main`:** Hecha, con el código al correo como plan B mientras TI no conecte el login de la U [PROVISIONAL P-05]. Además hay una opción secundaria "Entrar con clave" que pidió el equipo el 2 dic y que choca con RN-03; está anotada en la [deuda técnica](../deuda-tecnica.md) (DT-A2).
- **Reglas:** RN-01, RN-02, RN-03 · P-05, P-30.
- **Spec:** [01, historia H-1, §4 y CA-1 a CA-4](../specs/01-acceso-y-cuentas/spec.md).
- **Pantalla:** Login, `/acceso`.
- **Criterios:**
  - DADO un estudiante dado de alta, CUANDO pide el código y lo escribe, ENTONCES entra a `/` y en Perfil ve su nombre, su correo, su código Banner y "Activa".
  - DADO un correo de la USFQ que nadie dio de alta, CUANDO pide el código, ENTONCES ve el mismo mensaje que en el caso anterior, no le llega nada y no se crea ninguna cuenta.
  - DADO un correo que no es de la USFQ (por ejemplo, de Gmail), CUANDO pide el código, ENTONCES ve "Usa tu correo de la USFQ." y la página no llama a Supabase.
  - DADO un código incorrecto o vencido, CUANDO lo envía, ENTONCES ve "El código no es válido o ya venció. Pide uno nuevo." y puede pedir otro a los 60 segundos.
  - DADO cualquier persona en `/acceso`, CUANDO mira la pantalla, ENTONCES no hay botón de "Crear cuenta" ni de entrar con Google o Microsoft.


## H-E1-02. Que la sesión no se cierre sola

- **Historia:** Como estudiante, quiero que mi sesión no se reinicie sola mientras uso la página y que, si paso 1 hora sin hacer nada, se cierre sin perder mi carrito, para no tener que empezar de nuevo.
- **Prioridad:** Núcleo (va con el carrito que no se borra, alcance 9).
- **Estado en `main`:** Parcial. La sesión se guarda y se renueva sola. El cierre después de 1 hora sin actividad (tarea T10 de la spec) todavía no está.
- **Reglas:** RN-08 · D-15 · P-07, P-33.
- **Spec:** [01, historia H-2, §6 y CA-9, CA-10](../specs/01-acceso-y-cuentas/spec.md).
- **Pantalla:** todas (lo maneja `app/src/app/AuthProvider.tsx`); el aviso sale en `/acceso?motivo=inactividad`.
- **Criterios:**
  - DADO un estudiante con sesión, CUANDO cierra el navegador y lo abre antes de 1 hora, ENTONCES sigue dentro.
  - DADO un estudiante que no toca la página por 60 minutos, CUANDO pasa ese tiempo, ENTONCES la sesión se cierra, ve "Cerramos tu sesión después de 1 hora sin actividad. Tu carrito sigue guardado." y, al volver a entrar, su carrito sigue igual. *(Pendiente.)*


## H-E1-03. Ver mi perfil y el estado de mi cuenta

- **Historia:** Como estudiante, quiero ver en Perfil mis datos y si mi cuenta está activa o bloqueada (y hasta cuándo), para saber si puedo mandar solicitudes.
- **Prioridad:** Después (alcance 3).
- **Estado en `main`:** Hecha.
- **Reglas:** RN-37 · P-24.
- **Spec:** [01, historia H-3 y CA-1, CA-6, CA-7](../specs/01-acceso-y-cuentas/spec.md).
- **Pantalla:** Perfil, `/perfil`.
- **Criterios:**
  - DADO un estudiante activo, CUANDO abre Perfil, ENTONCES ve su nombre, su correo, su código Banner y la etiqueta "Activa".
  - DADO un estudiante bloqueado por daño, CUANDO abre Perfil, ENTONCES ve "Tu cuenta está bloqueada hasta el mar 15 dic por un daño en un equipo."
  - DADO un estudiante bloqueado, CUANDO entra, ENTONCES puede navegar y ver su historial, pero no puede mandar solicitudes (P-24).
  - DADO el idioma en inglés, CUANDO abre Perfil, ENTONCES no queda ningún texto en español.


## H-E1-04. Dar de alta a un estudiante

- **Historia:** Como administrador, quiero dar de alta a un estudiante con su correo, su nombre y su código Banner, para que solo entre quien yo autoricé.
- **Prioridad:** Núcleo (alcance 2).
- **Estado en `main`:** Hecha.
- **Reglas:** RN-01, RN-02 · D-03.
- **Spec:** [01, historia H-4, §5 y CA-5, CA-12](../specs/01-acceso-y-cuentas/spec.md).
- **Pantalla:** Estudiantes, `/admin/estudiantes`.
- **Criterios:**
  - DADO el administrador en Estudiantes, CUANDO da de alta un correo de la USFQ con nombre y código, ENTONCES el estudiante aparece en la lista como "Activa".
  - DADO un correo que ya tiene cuenta, CUANDO el administrador lo da de alta otra vez, ENTONCES ve "Ese correo ya tiene una cuenta."
  - DADO un correo que no es de la USFQ, CUANDO el administrador intenta darlo de alta, ENTONCES ve "Usa un correo de la USFQ."
  - DADO que no hay estudiantes, CUANDO el administrador abre Estudiantes, ENTONCES ve "Todavía no hay estudiantes." con el botón "Dar de alta".
  - DADO un estudiante, CUANDO intenta cambiar su propio rol a administrador o leer el perfil de otra persona, ENTONCES la base no lo deja.


## H-E1-05. Bloquear y desbloquear a un estudiante

- **Historia:** Como administrador, quiero bloquear a un estudiante por 14 días (por atraso o por daño) y poder quitarle el bloqueo antes, para cumplir las reglas del COCOA.
- **Prioridad:** Núcleo (alcance 2).
- **Estado en `main`:** Hecha (bloqueo a mano desde Estudiantes). El bloqueo automático está en [H-E4-06](E4-trabajo-del-administrador.md#h-e4-06-bloqueo-automático-por-atraso-o-daño).
- **Reglas:** RN-22, RN-23, RN-37 · D-17 · P-38.
- **Spec:** [01, historia H-5 y CA-6](../specs/01-acceso-y-cuentas/spec.md).
- **Pantalla:** Estudiantes, `/admin/estudiantes`.
- **Criterios:**
  - DADO un estudiante activo, CUANDO el administrador toca "Bloquear", ENTONCES tiene que elegir el motivo y ve la fecha final ("Quedará bloqueada hasta el mié 15 dic.") antes de confirmar.
  - DADO que el administrador confirma el bloqueo por daño, CUANDO vuelve a la lista, ENTONCES dice "Bloqueada hasta el …" y el estudiante ya no puede mandar solicitudes.
  - DADO un estudiante bloqueado, CUANDO el administrador lo desbloquea, ENTONCES vuelve a "Activa".


## H-E1-06. Dar de baja a un estudiante

- **Historia:** Como administrador, quiero dar de baja a un estudiante que ya no está en la U, para que no pueda volver a entrar.
- **Prioridad:** Núcleo (alcance 2).
- **Estado en `main`:** Pendiente. La base ya tiene el estado "Dada de baja" y la página saca a una cuenta dada de baja, pero no hay botón para darla de baja ni se bloquea la cuenta en Auth (tarea T11 de la spec).
- **Reglas:** RN-04, RN-37 · D-03.
- **Spec:** [01, historia H-5, §5 y CA-8](../specs/01-acceso-y-cuentas/spec.md).
- **Pantalla:** Estudiantes, `/admin/estudiantes`.
- **Criterios:**
  - DADO un estudiante activo, CUANDO el administrador lo da de baja y confirma, ENTONCES la lista dice "Dada de baja".
  - DADO un estudiante dado de baja, CUANDO pide el código, ENTONCES ve el mensaje de siempre y no puede entrar.
  - DADO un estudiante dado de baja que tenía la sesión abierta, CUANDO recarga la página, ENTONCES la sesión se cierra con "Tu cuenta fue dada de baja. Escribe a la bodega COCOA."


## H-E1-07. Más datos del estudiante al darlo de alta

- **Historia:** Como administrador, quiero registrar el correo, el nombre, el semestre, el teléfono y la carrera de cada estudiante al darlo de alta, para tener sus datos a mano.
- **Prioridad:** Después (alcance 3, ficha del estudiante). Lo pidió el cliente el 2 dic (D-42).
- **Estado en `main`:** Pendiente. Hoy el alta pide correo, nombre y código Banner.
- **Reglas:** RN-40 · D-42 · P-45 (qué datos son obligatorios), P-16.
- **Spec:** todavía no tiene. Va en una actualización de la [spec 01](../specs/01-acceso-y-cuentas/spec.md) (§5, alta) antes de programarla.
- **Pantalla:** Estudiantes, `/admin/estudiantes` (formulario "Dar de alta").
- **Criterios:**
  - DADO el administrador en el formulario "Dar de alta", CUANDO lo abre, ENTONCES ve campos para correo, nombre, semestre, teléfono y carrera [PROVISIONAL P-45].
  - DADO un alta con solo el correo y el nombre, CUANDO la guarda, ENTONCES se guarda igual: semestre, teléfono y carrera son opcionales mientras el cliente no responda [PROVISIONAL P-45].
  - DADO un alta con todos esos datos, CUANDO la guarda, ENTONCES el estudiante aparece en la lista con sus datos.
  - DADO un correo que no es de la USFQ, CUANDO intenta guardar, ENTONCES ve "Usa un correo de la USFQ." (RN-01).

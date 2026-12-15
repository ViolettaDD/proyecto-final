# E3. Reserva del estudiante

Buscar por fecha, carrito que no se borra, una sola solicitud con nota, cancelar e historial ([PRD §8](../prd/prd.md#8-épicas-del-mvp)). La búsqueda por fecha está en [E2](E2-catalogo-e-inventario.md) (H-E2-01).

- **Spec:** [docs/specs/03-reservas/spec.md](../specs/03-reservas/spec.md) (carril C).
- **Estado:** lo que hay en `main` al 2 dic 2026, revisado en el código. Las pantallas necesitan las migraciones `*_reservas_*` aplicadas en la base (tarea T9 de la spec 03).
- Índice y trazabilidad: [README.md](README.md).


## H-E3-01. Un carrito que no se borra

- **Historia:** Como estudiante, quiero guardar varias cosas en el carrito sin que se vacíe solo, para reservar todo lo que necesito de una vez.
- **Prioridad:** Núcleo (alcance 9).
- **Estado en `main`:** Hecha. El carrito vive en la base y solo se vacía al mandarlo o si el estudiante lo vacía.
- **Reglas:** RN-05, RN-08 · D-15 · P-07, P-33.
- **Spec:** [03, §2 y CA-1, CA-2](../specs/03-reservas/spec.md).
- **Pantalla:** Carrito, `/carrito`.
- **Criterios:**
  - DADO un estudiante que agregó cosas al carrito, CUANDO cierra la sesión y vuelve a entrar, ENTONCES el carrito sigue igual.
  - DADO un artículo del carrito que ya no se puede pedir, CUANDO el estudiante intenta mandar la solicitud, ENTONCES no se crea nada y el carrito se conserva.
  - DADO un carrito con 25 artículos, CUANDO el estudiante lo revisa, ENTONCES los ve todos (no hay máximo, P-06).


## H-E3-02. Mandar todo en una sola solicitud

- **Historia:** Como estudiante, quiero mandar todo el carrito en una sola solicitud, con una nota opcional para el administrador, para no hacer una solicitud por cada equipo.
- **Prioridad:** Núcleo (alcance 10).
- **Estado en `main`:** Hecha.
- **Reglas:** RN-05, RN-06, RN-07, RN-09, RN-10 · D-09, D-14 · P-12.
- **Spec:** [03, CA-1, CA-3, CA-8](../specs/03-reservas/spec.md).
- **Pantalla:** Revisión, `/carrito/revision`.
- **Criterios:**
  - DADO un carrito con unidades libres, CUANDO el estudiante lo envía, ENTONCES queda una sola reserva En espera con todos sus artículos y el carrito queda vacío.
  - DADO un doble toque o un reintento, CUANDO se envía, ENTONCES hay una sola reserva.
  - DADO una cuenta bloqueada, CUANDO intenta enviar, ENTONCES no puede.
  - DADO una nota escrita por el estudiante, CUANDO envía, ENTONCES el administrador la puede leer (hoy desde la base; la pantalla es H-E4-01).


## H-E3-03. Saber que mi solicitud está en espera

- **Historia:** Como estudiante, quiero ver "En espera de aprobación" apenas mando la solicitud, para saber que llegó.
- **Prioridad:** Núcleo (alcance 11).
- **Estado en `main`:** Hecha.
- **Reglas:** RN-27, RN-35 · D-28.
- **Spec:** [03, §5](../specs/03-reservas/spec.md).
- **Pantalla:** Enviada, `/reservas/:id/enviada`.
- **Criterios:**
  - DADO que el estudiante mandó su solicitud, CUANDO termina el envío, ENTONCES ve "Tu reserva está en espera de aprobación" con el código de la reserva, el periodo, los artículos y la etiqueta "En espera".
  - DADO esa reserva, CUANDO la busca en Mis reservas, ENTONCES aparece con la etiqueta "En espera".


## H-E3-04. Ver mis reservas y mi historial

- **Historia:** Como estudiante, quiero ver mis reservas futuras, las que están en curso y las pasadas, para saber qué tengo pendiente.
- **Prioridad:** Núcleo (alcance 16).
- **Estado en `main`:** Hecha.
- **Reglas:** RN-33, RN-35 · D-26.
- **Spec:** [03, §5 y CA-7](../specs/03-reservas/spec.md).
- **Pantalla:** Mis reservas, `/reservas`; Detalle de la reserva, `/reservas/:id`.
- **Criterios:**
  - DADO un estudiante con reservas, CUANDO abre Mis reservas, ENTONCES las ve separadas en Futuras, En curso y Pasadas, cada una con su estado.
  - DADO la reserva de otra persona, CUANDO el estudiante abre su enlace, ENTONCES la página responde igual que si no existiera.


## H-E3-05. Cancelar una reserva

- **Historia:** Como estudiante, quiero cancelar mi reserva hasta 1 hora antes de que empiece, para liberar lo que ya no voy a usar.
- **Prioridad:** Núcleo (alcance 15).
- **Estado en `main`:** Hecha, pero hoy pide escribir un motivo obligatorio (lo agregó el equipo, CA-6b de la spec). El cliente pidió el 2 dic que el motivo sea opcional y el flujo más simple: eso es [H-E3-06](#h-e3-06-cancelar-sin-motivo-obligatorio-y-en-menos-pasos).
- **Reglas:** RN-19, RN-30, RN-35 · D-21 · P-26.
- **Spec:** [03, CA-6 y CA-6b](../specs/03-reservas/spec.md).
- **Pantalla:** Detalle de la reserva, `/reservas/:id`.
- **Criterios:**
  - DADO una reserva En espera o Aprobada a más de 1 hora de empezar, CUANDO el estudiante la cancela y confirma, ENTONCES queda Cancelada.
  - DADO que falta menos de 1 hora, CUANDO el estudiante intenta cancelar, ENTONCES el botón está desactivado y dice por qué; el administrador sí puede cancelarla (hoy desde la base; la pantalla es H-E4-01).


## H-E3-06. Cancelar sin motivo obligatorio y en menos pasos

- **Historia:** Como estudiante, quiero cancelar sin tener que escribir por qué y con menos pasos, para que cancelar sea rápido.
- **Prioridad:** Núcleo (alcance 15). Lo pidió el cliente el 2 dic (D-41, D-44).
- **Estado en `main`:** Pendiente. Está hecha en la rama `fix/reservas-cancelacion`; falta unir su PR.
- **Reglas:** RN-19, RN-39 · D-41, D-44 · P-46.
- **Spec:** [03, CA-6b y CA-6c](../specs/03-reservas/spec.md).
- **Pantalla:** Detalle de la reserva, `/reservas/:id`.
- **Criterios:**
  - DADO una reserva que se puede cancelar, CUANDO el estudiante toca "Cancelar" y confirma sin escribir nada, ENTONCES la reserva queda Cancelada.
  - DADO una reserva que se canceló antes con motivo, CUANDO el estudiante abre su detalle, ENTONCES el motivo se sigue viendo, y `v_admin_requests` lo sigue trayendo para el administrador (mostrarlo en Solicitudes es de B). El campo se quitó porque el cliente confirmó el 2 dic que no hace falta (D-41).
  - DADO el flujo de cancelar, CUANDO el estudiante lo usa, ENTONCES no tiene más de una confirmación [PROVISIONAL P-46].


## H-E3-07. Descargar el comprobante

- **Historia:** Como estudiante, quiero descargar el comprobante de mi reserva aprobada, para mostrarlo en la bodega.
- **Prioridad:** Fuera de la lista de prioridades: el PRD lo deja para después de diciembre (alcance 17, P-39).
- **Estado en `main`:** Hecha (PDF al pedirlo). La agregó el equipo el 2 dic, antes de que el cliente respondiera P-39 (spec 03 §7).
- **Reglas:** RN-28, RN-33 · P-39.
- **Spec:** [03, CA-9 y §7](../specs/03-reservas/spec.md).
- **Pantalla:** Comprobante, `/reservas/:id/comprobante`.
- **Criterios:**
  - DADO una reserva Aprobada, CUANDO el estudiante pide el comprobante, ENTONCES se descarga un PDF con los datos de la reserva.
  - DADO una reserva que no está aprobada, CUANDO el estudiante entra al enlace del comprobante, ENTONCES no hay comprobante.

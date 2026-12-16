# E2. Catálogo e inventario

Equipos, unidades numeradas, kits, espacios, fotos, estados, horarios por artículo, contador y carga desde Excel ([PRD §8](../prd/prd.md#8-épicas-del-mvp)).

- **Spec:** [docs/specs/02-catalogo-e-inventario/spec.md](../specs/02-catalogo-e-inventario/spec.md) (carril B). Qué está libre en cada franja lo calcula el carril C ([spec 03](../specs/03-reservas/spec.md), §3).
- **Estado:** lo que hay en `main` al 2 dic 2026, revisado en el código.
- Índice y trazabilidad: [README.md](README.md).


## H-E2-01. Elegir primero la fecha

- **Historia:** Como estudiante, quiero elegir primero la fecha y la hora de retiro y de devolución, para ver solo lo que me sirve.
- **Prioridad:** Núcleo (alcance 4).
- **Estado en `main`:** Hecha.
- **Reglas:** RN-13, RN-14, RN-15 · D-30 · P-09, P-31, P-35.
- **Spec:** [02, primera historia, CA-1 a CA-6](../specs/02-catalogo-e-inventario/spec.md); disponibilidad por franja en [03 §3](../specs/03-reservas/spec.md).
- **Pantalla:** Inicio, `/`; Explorar, `/explorar`.
- **Criterios:**
  - DADO un estudiante en `/`, CUANDO elige retiro "mié 2 dic, 10:00", devolución "mié 2 dic, 12:00" y toca "Ver disponibles", ENTONCES va a Explorar con esa fecha en la dirección.
  - DADO el selector de horas, CUANDO lo abre, ENTONCES solo ve horas de 08:30 a 17:00 en bloques de 30 minutos y en formato de 24 horas, y solo días laborables desde hoy [PROVISIONAL P-09, P-35].
  - DADO una devolución que no es después del retiro, o un retiro que ya pasó, CUANDO toca "Ver disponibles", ENTONCES ve el mensaje junto al campo y no avanza.
  - DADO que el estudiante abre Explorar sin fecha, CUANDO carga la pantalla, ENTONCES ve "Selecciona la fecha" y no se muestra el catálogo.
  - DADO una unidad con una reserva Aprobada en esa franja, CUANDO el estudiante busca esa franja, ENTONCES la unidad no sale libre; una solicitud En espera no aparta nada (RN-10, P-31).


## H-E2-02. Buscar y filtrar

- **Historia:** Como estudiante, quiero buscar por nombre y filtrar por categoría, y ver los kits y los espacios por separado, para encontrar rápido lo que necesito.
- **Prioridad:** Después (alcance 5).
- **Estado en `main`:** Hecha.
- **Reglas:** D-31.
- **Spec:** [02, segunda historia, CA-5, CA-8, CA-9](../specs/02-catalogo-e-inventario/spec.md).
- **Pantalla:** Explorar, `/explorar`.
- **Criterios:**
  - DADO Explorar con una fecha, CUANDO el estudiante escribe en el buscador, ENTONCES la lista se filtra por nombre, sin importar mayúsculas ni tildes.
  - DADO la pestaña Productos, CUANDO toca un chip de categoría, ENTONCES solo ve esa categoría y el chip queda marcado; en la pestaña Kits los chips son Todo, Kits y Espacios.
  - DADO que nada coincide, CUANDO busca, ENTONCES ve "No encontramos nada con esos filtros. Prueba con otra búsqueda." con el botón "Ver todo".
  - DADO Inicio, CUANDO toca Equipos, Kits o Espacios en "Explora por categoría", ENTONCES Explorar se abre en esa pestaña y conserva la fecha.


## H-E2-03. Ver la ficha de un equipo

- **Historia:** Como estudiante, quiero ver la foto, el estado y la descripción de cada equipo, para saber qué voy a retirar.
- **Prioridad:** Núcleo (alcance 6).
- **Estado en `main`:** Hecha.
- **Reglas:** RN-25, RN-26.
- **Spec:** [02, tercera historia, CA-7, CA-10, CA-11, CA-15](../specs/02-catalogo-e-inventario/spec.md).
- **Pantalla:** Explorar, `/explorar`; Detalle, `/explorar/equipo/:id`.
- **Criterios:**
  - DADO Explorar con fecha, CUANDO carga, ENTONCES cada tarjeta tiene una foto real (o el ícono de su categoría), su estado escrito (Disponible, Ocupado o Mantenimiento) y su nombre.
  - DADO un equipo con tres fotos en la base, CUANDO el estudiante abre su detalle, ENTONCES solo ve dos, la principal primero.
  - DADO un equipo que ya no existe o no está publicado, CUANDO el estudiante abre su enlace, ENTONCES ve "Este artículo ya no está en el catálogo." con "Volver a Explorar".
  - DADO un fallo de red, CUANDO carga el catálogo, ENTONCES ve "No pudimos cargar el catálogo. Revisa tu conexión e inténtalo otra vez." con "Reintentar".


## H-E2-04. Elegir la unidad o la cantidad

- **Historia:** Como estudiante, quiero escoger la unidad exacta (como una talla de ropa) o, si el equipo no tiene número, cuántos quiero, para saber exactamente qué voy a retirar.
- **Prioridad:** Núcleo (alcance 7).
- **Estado en `main`:** Hecha.
- **Reglas:** RN-12, RN-24, RN-25 · D-16.
- **Spec:** [02, tercera y cuarta historia, CA-11 a CA-13](../specs/02-catalogo-e-inventario/spec.md).
- **Pantalla:** Detalle, `/explorar/equipo/:id`.
- **Criterios:**
  - DADO un equipo con unidades numeradas, CUANDO el estudiante elige una unidad Disponible, ENTONCES queda marcada y "Agregar al carrito" se activa.
  - DADO unidades Ocupadas o en Mantenimiento, CUANDO el estudiante intenta elegirlas, ENTONCES no puede, y el botón dice "Selecciona una unidad" hasta que elija una libre.
  - DADO un equipo sin número (como un trípode), CUANDO usa − y +, ENTONCES el + se detiene en las unidades libres y el − en 1.
  - DADO una unidad Dañada o Extraviada, CUANDO el estudiante mira el detalle, ENTONCES esa unidad no aparece.


## H-E2-05. Ver y pedir kits y espacios

- **Historia:** Como estudiante, quiero ver qué trae cada kit y la capacidad de cada espacio, y pedirlos como si fueran una sola cosa, para no armar el grupo pieza por pieza.
- **Prioridad:** Después (alcance 8).
- **Estado en `main`:** Hecha para el estudiante. Armar y cambiar los kits es [H-E2-06](#h-e2-06-armar-y-cambiar-los-kits).
- **Reglas:** RN-17 · D-04, D-31 · P-18.
- **Spec:** [02, CA-7 y CA-14](../specs/02-catalogo-e-inventario/spec.md); kits en la disponibilidad en [03, CA-5](../specs/03-reservas/spec.md).
- **Pantalla:** Explorar, pestaña Kits; Detalle, `/explorar/kit/:id`.
- **Criterios:**
  - DADO un kit, CUANDO el estudiante lo ve en Explorar, ENTONCES dice "Incluye N piezas".
  - DADO un espacio sin capacidad cargada, CUANDO lo abre, ENTONCES ve "Capacidad por confirmar" [PROVISIONAL].
  - DADO un kit con alguna pieza ocupada, CUANDO abre su detalle, ENTONCES el botón de agregar está desactivado y dice por qué (P-18).
  - DADO un kit aprobado para una franja, CUANDO alguien busca esa franja, ENTONCES el kit y sus piezas salen ocupados, y al revés.


## H-E2-06. Armar y cambiar los kits

- **Historia:** Como administrador, quiero agregar, cambiar y quitar las piezas de cada kit desde la página, para que los kits estén al día sin tocar la base de datos.
- **Prioridad:** Después (alcance 8). El cliente lo volvió a pedir el 2 dic (D-43).
- **Estado en `main`:** Hecha (falta aplicar `20261216150000_catalogo_kits_write.sql`). En Inventario → "Kits y espacios" se crean kits y espacios, se cambia el nombre, se agregan y quitan piezas, se publican o se quitan del catálogo y se borran si nunca se reservaron ([spec 02e](../specs/02-catalogo-e-inventario/spec-kits.md)).
- **Reglas:** D-31, D-43 · P-18.
- **Spec:** [02e](../specs/02-catalogo-e-inventario/spec-kits.md).
- **Pantalla:** Inventario, `/admin/inventario`, vista "Kits y espacios".
- **Criterios:**
  - DADO un kit, CUANDO el administrador le agrega una pieza y guarda, ENTONCES el kit dice "Incluye N piezas" con la pieza nueva, también para el estudiante.
  - DADO un kit, CUANDO el administrador le quita una pieza y confirma, ENTONCES esa pieza ya no cuenta para saber si el kit está libre (P-18).
  - DADO una cuenta que no es de administrador, CUANDO intenta cambiar un kit, ENTONCES la base no lo deja.


## H-E2-07. Contador y estado de cada unidad

- **Historia:** Como administrador, quiero ver cuántas unidades tiene cada equipo, cuántas están disponibles y cuántas en mantenimiento, y cambiar el estado de cada unidad, para tener el inventario al día.
- **Prioridad:** Núcleo (alcances 18 y 19).
- **Estado en `main`:** Hecha.
- **Reglas:** RN-24, RN-25, RN-38 · D-18, D-19, D-31.
- **Spec:** [02, quinta historia, CA-16 a CA-19](../specs/02-catalogo-e-inventario/spec.md).
- **Pantalla:** Inventario, `/admin/inventario`.
- **Criterios:**
  - DADO el administrador en Inventario, CUANDO carga, ENTONCES ve cada equipo con "Total N · Disponibles N · En mantenimiento N" y un buscador.
  - DADO una unidad, CUANDO el administrador la pasa a Mantenimiento y recarga, ENTONCES el cambio se mantiene.
  - DADO una unidad, CUANDO el administrador la marca como Dañada o Extraviada, ENTONCES primero tiene que confirmar ("La unidad saldrá del catálogo.") y después la unidad ya no aparece para el estudiante.
  - DADO una cuenta sin rol de administrador, CUANDO intenta guardar, ENTONCES ve "No pudimos guardar el cambio. Revisa que entraste con una cuenta de administrador." y la pantalla sigue funcionando.


## H-E2-08. Agregar y quitar equipos desde la página

- **Historia:** Como administrador, quiero agregar, editar y quitar equipos, unidades, kits y espacios desde la página, para no tener que entrar a la base de datos.
- **Prioridad:** Núcleo (alcance 18). El cliente lo pidió otra vez el 2 dic como "acceso directo del inventario" (D-47).
- **Estado en `main`:** Parcial. Se agregan equipos (con número o sin número) y unidades, se cambia la cantidad, se quita una unidad sin historial y se quita un equipo del catálogo ([spec 02d](../specs/02-catalogo-e-inventario/spec-inventario-editable.md)). Los kits y espacios están en [H-E2-06](#h-e2-06-armar-y-cambiar-los-kits). Faltan las fotos.
- **Reglas:** RN-12 · RN-26 · D-47 · DE-25.
- **Spec:** [02d](../specs/02-catalogo-e-inventario/spec-inventario-editable.md) para equipos y unidades; las fotos siguen fuera de alcance.
- **Pantalla:** Inventario, `/admin/inventario`.
- **Criterios:**
  - DADO el administrador en Inventario, CUANDO agrega un equipo con su nombre, su categoría y una o dos fotos, ENTONCES el equipo aparece en el inventario y, si está publicado, en el catálogo.
  - DADO un equipo, CUANDO el administrador intenta subirle una tercera foto, ENTONCES la página no lo deja (RN-26).
  - DADO un equipo, CUANDO el administrador lo quita y confirma, ENTONCES deja de salir en el catálogo.
  - DADO un equipo, CUANDO el administrador agrega unidades o cambia su cantidad, ENTONCES el contador cambia (spec 02d CA-4 y CA-5).
  - DADO una unidad con reservas o que es pieza de un kit, CUANDO el administrador intenta quitarla, ENTONCES la página le pide cambiar su estado (spec 02d CA-6).


## H-E2-09. Cargar el inventario desde Excel

- **Historia:** Como administrador, quiero subir el inventario inicial desde el Excel del COCOA, con sus fotos, para no escribir cada equipo a mano.
- **Prioridad:** Después (alcance 20).
- **Estado en `main`:** Pendiente. El Excel del cliente no ha llegado (P-29).
- **Reglas:** D-05, D-39 · P-21, P-29.
- **Spec:** todavía no tiene: la [spec 02](../specs/02-catalogo-e-inventario/spec.md) la deja fuera de alcance (§8).
- **Pantalla:** por definir (en Inventario).
- **Criterios:**
  - DADO el Excel del cliente, CUANDO el administrador lo sube, ENTONCES cada equipo y cada unidad quedan en el inventario con su número.
  - DADO un archivo con filas que no se pueden leer, CUANDO lo sube, ENTONCES ve qué filas fallaron y el resto se carga igual.


## H-E2-10. Horario de cada artículo

- **Historia:** Como administrador, quiero que cada equipo o espacio tenga su horario y que se reserve en bloques de 30 minutos, con las computadoras como excepción, para que nadie pida retirar cuando la bodega está cerrada.
- **Prioridad:** Núcleo (alcance 21).
- **Estado en `main`:** Parcial. Los bloques de 30 minutos, el horario de 08:30 a 17:00, los días de lunes a viernes, los feriados y la excepción de las computadoras funcionan, pero el horario es fijo: el administrador todavía no lo puede cambiar [PROVISIONAL P-09, P-35].
- **Reglas:** RN-13, RN-14, RN-15, RN-16, RN-17 · D-23, D-24 · P-09, P-34, P-35.
- **Spec:** [02, CA-3 y §7](../specs/02-catalogo-e-inventario/spec.md); feriados en [03 §7](../specs/03-reservas/spec.md).
- **Pantalla:** Inicio, `/` (selector de fecha); configuración por artículo por definir.
- **Criterios:**
  - DADO un equipo normal, CUANDO el estudiante elige un retiro a las 17:30 o un sábado, ENTONCES la página no lo deja.
  - DADO una computadora, CUANDO el estudiante elige una hora fuera de horario, ENTONCES sí puede (RN-16).
  - DADO una hora que no termina en :00 ni en :30, CUANDO llega a la base, ENTONCES se rechaza (RN-13).
  - DADO el administrador, CUANDO cambia el horario de un artículo, ENTONCES el estudiante solo puede elegir horas dentro del nuevo horario. *(Pendiente.)*

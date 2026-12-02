# E2. Catálogo e inventario

Épica del [PRD §8](../prd/prd.md#8-épicas-del-mvp): equipos, unidades numeradas, kits, espacios, fotos, estados, horarios por artículo, contador y carga desde Excel.
Spec: [docs/specs/02-catalogo-e-inventario/spec.md](../specs/02-catalogo-e-inventario/spec.md) (carril B). Volver al [índice del backlog](README.md).

El estado es el de `main` al 2 dic 2026, comprobado en el código. **Hecha**: funciona en `main`. **Parcial**: hay una parte en `main` y falta otra. **Pendiente**: no hay nada en `main`.

---

## H-E2-01. Elegir primero la fecha

Como estudiante, quiero elegir primero el día y la hora de retiro y de devolución, para ver solo lo que me sirve.

| Prioridad | Estado | Reglas | Spec | Pantalla |
|---|---|---|---|---|
| Núcleo (alcance 4) | Hecha | D-30, RN-13, RN-14, RN-15, RN-16, P-35 | [spec 02, CA-1 a CA-6](../specs/02-catalogo-e-inventario/spec.md#4-criterios-de-aceptación) | `/` y `/explorar` |

- **DADO** un estudiante en el inicio, **CUANDO** elige retiro "mié 2 dic, 10:00" y devolución "mié 2 dic, 12:00" y toca "Ver disponibles", **ENTONCES** va a Explorar con la fecha en la dirección (`?inicio=…&fin=…`).
- **DADO** el selector de fecha, **CUANDO** se abre, **ENTONCES** solo ofrece horas de 08:30 a 17:00 en bloques de 30 minutos, en formato de 24 horas, y días de lunes a viernes.
- **DADO** una devolución que no es después del retiro, o un retiro que ya pasó, **CUANDO** toca "Ver disponibles", **ENTONCES** ve el aviso junto al campo y no avanza.
- **DADO** un estudiante en Explorar sin fecha, o con una fecha de la dirección que ya pasó, **CUANDO** abre la pantalla, **ENTONCES** primero se le pide elegir la fecha y no se carga el catálogo.

## H-E2-02. Buscar y filtrar

Como estudiante, quiero buscar por nombre y filtrar por categoría, kits o espacios, para encontrar rápido lo que necesito.

| Prioridad | Estado | Reglas | Spec | Pantalla |
|---|---|---|---|---|
| Después (alcance 5) | Hecha | D-31 | [spec 02, CA-8 y CA-9](../specs/02-catalogo-e-inventario/spec.md#4-criterios-de-aceptación) | `/explorar` |

- **DADO** el catálogo con fecha, **CUANDO** escribe en el buscador, **ENTONCES** ve solo lo que coincide, sin importar mayúsculas ni tildes.
- **DADO** la pestaña Kits, **CUANDO** toca el chip "Espacios", **ENTONCES** ve solo los espacios.
- **DADO** una búsqueda sin resultados, **CUANDO** termina de buscar, **ENTONCES** ve "No encontramos nada con esos filtros. Prueba con otra búsqueda." y el botón "Ver todo".

## H-E2-03. Ver el catálogo con fotos reales

Como estudiante, quiero ver cada equipo, kit o espacio con su foto, su estado y su nombre, para saber qué estoy pidiendo.

| Prioridad | Estado | Reglas | Spec | Pantalla |
|---|---|---|---|---|
| Núcleo (alcance 6) | Hecha | RN-25, RN-26, DE-17 | [spec 02, CA-7 y CA-10](../specs/02-catalogo-e-inventario/spec.md#4-criterios-de-aceptación) | `/explorar` |

- **DADO** el catálogo con fecha, **CUANDO** carga, **ENTONCES** cada tarjeta muestra la foto real (o el ícono de su categoría si no tiene), la etiqueta Disponible, Ocupado o Mantenimiento y el nombre.
- **DADO** un equipo con tres fotos en la base, **CUANDO** se muestra, **ENTONCES** se ven solo dos, la principal primero.
- **DADO** que falla la carga, **CUANDO** pasa, **ENTONCES** ve "No pudimos cargar el catálogo. Revisa tu conexión e inténtalo otra vez." con "Reintentar".

## H-E2-04. Elegir la unidad o la cantidad

Como estudiante, quiero elegir qué unidad numerada me llevo, o cuántas en los equipos sin número, para saber exactamente qué voy a retirar.

| Prioridad | Estado | Reglas | Spec | Pantalla |
|---|---|---|---|---|
| Núcleo (alcance 7) | Hecha | RN-12, RN-24, RN-25, D-16 | [spec 02, CA-11 a CA-13 y CA-15](../specs/02-catalogo-e-inventario/spec.md#4-criterios-de-aceptación) | `/explorar/equipo/:id` |

- **DADO** un equipo con unidades, **CUANDO** abre su detalle, **ENTONCES** ve un cuadro por unidad; los de Ocupado y Mantenimiento no se pueden tocar.
- **DADO** que no eligió unidad, **CUANDO** mira el botón, **ENTONCES** "Agregar al carrito" está desactivado y dice "Selecciona una unidad".
- **DADO** un equipo sin número, **CUANDO** usa el contador, **ENTONCES** no puede pasar de las unidades libres ni bajar de 1.
- **DADO** una unidad elegida, **CUANDO** toca "Agregar al carrito", **ENTONCES** ve "Agregado al carrito" durante 4 segundos.

## H-E2-05. Ver kits y espacios

Como estudiante, quiero ver qué trae cada kit y la capacidad de cada espacio, para pedir lo que de verdad necesito.

| Prioridad | Estado | Reglas | Spec | Pantalla |
|---|---|---|---|---|
| Después (alcance 8) | Hecha (verlos y pedirlos) | P-18, D-04 | [spec 02, CA-7 y CA-14](../specs/02-catalogo-e-inventario/spec.md#4-criterios-de-aceptación) | `/explorar/kit/:id` |

- **DADO** un kit, **CUANDO** abre su detalle, **ENTONCES** ve "Incluye N piezas" y la lista de piezas.
- **DADO** un kit con alguna pieza que no está libre, **CUANDO** abre su detalle, **ENTONCES** el botón está desactivado y dice por qué (P-18).
- **DADO** un espacio sin capacidad cargada, **CUANDO** se muestra, **ENTONCES** dice "Capacidad por confirmar".

## H-E2-06. Ver el inventario y cambiar el estado de una unidad

Como administrador, quiero ver cuántas unidades tiene cada equipo y cambiar el estado de cada una, para mantener el inventario al día.

| Prioridad | Estado | Reglas | Spec | Pantalla |
|---|---|---|---|---|
| Núcleo (alcances 18 y 19) | Hecha | D-31, RN-24, RN-25, RN-38 | [spec 02, CA-16 a CA-19](../specs/02-catalogo-e-inventario/spec.md#4-criterios-de-aceptación) | `/admin/inventario` |

- **DADO** el administrador en Inventario, **CUANDO** carga, **ENTONCES** ve cada equipo con "Total N · Disponibles N · En mantenimiento N" y un buscador.
- **DADO** una unidad, **CUANDO** la pasa a Mantenimiento, **ENTONCES** se guarda y el contador cambia.
- **DADO** una unidad, **CUANDO** la marca como Dañada o Extraviada, **ENTONCES** se le pide confirmar y, al confirmar, sale del catálogo del estudiante (RN-24).
- **DADO** una sesión sin permiso de administrador, **CUANDO** intenta guardar, **ENTONCES** ve "No pudimos guardar el cambio. Revisa que entraste con una cuenta de administrador." y la pantalla sigue funcionando.

## H-E2-07. Agregar, editar y quitar equipos desde la página

Como administrador, quiero agregar, editar y quitar equipos y unidades desde la página, para no tener que entrar a la base de datos.

| Prioridad | Estado | Reglas | Spec | Pantalla |
|---|---|---|---|---|
| Núcleo (alcance 18; pedido otra vez el 2 dic) | Pendiente: hoy solo se cambia el estado de las unidades | D-47 | [spec 02 §8](../specs/02-catalogo-e-inventario/spec.md#8-fuera-de-alcance) (fuera de la demo; hay que escribirla) | `/admin/inventario` |

- **DADO** el administrador en Inventario, **CUANDO** agrega un equipo con su nombre, categoría y fotos, **ENTONCES** aparece en el inventario y, si está publicado, en el catálogo del estudiante.
- **DADO** un equipo, **CUANDO** el administrador le agrega o le quita una unidad, **ENTONCES** el contador cambia.
- **DADO** un equipo, **CUANDO** el administrador lo quita, **ENTONCES** se le pide confirmar y deja de verse en el catálogo.

## H-E2-08. Editar las piezas de un kit

Como administrador, quiero agregar, cambiar y quitar las piezas de un kit desde la página, para que el kit refleje lo que de verdad se presta.

| Prioridad | Estado | Reglas | Spec | Pantalla |
|---|---|---|---|---|
| Después (alcance 8; pedido el 2 dic) | Pendiente | D-43, P-18 | [spec 02 §8](../specs/02-catalogo-e-inventario/spec.md#8-fuera-de-alcance) (fuera de la demo; hay que escribirla) | `/admin/inventario` |

- **DADO** un kit, **CUANDO** el administrador le agrega una pieza, **ENTONCES** el kit muestra "Incluye N piezas" con la pieza nueva.
- **DADO** un kit, **CUANDO** el administrador le quita una pieza, **ENTONCES** se le pide confirmar y la pieza deja de contar para saber si el kit está libre.

## H-E2-09. Horario de cada artículo

Como administrador, quiero configurar el horario de cada equipo o espacio y los días laborables, para que lo que se puede pedir siga las reglas de la bodega.

| Prioridad | Estado | Reglas | Spec | Pantalla |
|---|---|---|---|---|
| Núcleo (alcance 21) | Parcial: bloques de 30 min y 08:30–17:00 de lunes a viernes, **fijos**; las computadoras pueden pedirse a cualquier hora | RN-13, RN-15, RN-16, P-09, P-35 | [spec 02 §7](../specs/02-catalogo-e-inventario/spec.md#7-provisional) | sin pantalla todavía |

- **DADO** un equipo normal, **CUANDO** el estudiante elige la hora, **ENTONCES** solo puede elegir de 08:30 a 17:00, de lunes a viernes. *(Hecho, fijo.)*
- **DADO** una computadora, **CUANDO** el estudiante elige la hora, **ENTONCES** puede elegir cualquier hora y cualquier día (RN-16). *(Hecho.)*
- **DADO** el administrador, **CUANDO** cambia el horario o los días laborables, **ENTONCES** el selector de fecha lo respeta. *(Pendiente.)*

## H-E2-10. Cargar el inventario desde el Excel del cliente

Como administrador, quiero subir el Excel de productos con sus fotos, para no cargar el inventario uno por uno.

| Prioridad | Estado | Reglas | Spec | Pantalla |
|---|---|---|---|---|
| Después (alcance 20) | Pendiente: hoy se usan los datos de ejemplo de la plataforma actual | D-05, P-21, P-29 | Todavía no tiene spec; se escribe con [la plantilla](../specs/_plantilla/spec.md) | sin pantalla todavía |

- **DADO** el Excel del cliente, **CUANDO** el administrador lo sube, **ENTONCES** cada equipo y cada unidad aparecen en el inventario con una o dos fotos.

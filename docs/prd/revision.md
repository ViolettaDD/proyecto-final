# Revisión del PRD de USFQ Reserva COCOA

Aquí anotamos lo que cambiamos del primer borrador del [PRD](prd.md) y por qué. Todo esto ya está aplicado en el PRD.


## Primero, lo que corregimos nosotras

1. Profesores. En el borrador habíamos puesto a los profesores como un tipo de usuario, por la nota de la visita que decía "solo profes/admin". Lo corregimos: los profesores no usan la plataforma. Sacamos ese perfil de la sección 2 y agregamos la frase "Los profesores no son usuarios de la plataforma".

2. Computadoras (RN-17). Antes decía que el espacio de computadoras y cada computadora solo los podían reservar administradores o profesores. Ahora dice que los reservan los estudiantes, igual que cualquier otra cosa, sin restricción por rol.

3. Pregunta P-04. Como consecuencia de los dos puntos anteriores, la pregunta de si los profesores tenían cuenta propia quedó resuelta.

4. Horario de retiro y devolución (P-09 y RN-15). Teníamos la duda de si era hasta las 17:20 o hasta las 17:00, porque la nota decía "8:30 AM a 5:20 PM hasta las 5PM". Quedó en 17:00. Cambiamos RN-15 y también D-23 para que coincidan.

5. Margen para retirar (P-10 y RN-20). La nota decía "15 y 30 minutos". Quedó en 30 minutos para todo, y el administrador lo puede cambiar. Cambiamos RN-20 y D-21.


## Después, lo que encontró la IA

Le pedimos a Claude que revisara el PRD como si fuera alguien muy escéptico y lo comparara con nuestras fuentes. Lo que encontró no lo tomamos como decisiones del cliente: son riesgos y dudas que tenemos que confirmar con él. Para cada uno pusimos una pregunta abierta en el PRD, con lo que vamos a hacer mientras tanto.

6. No nos alcanza el tiempo para todo (secciones 3 y 9, importancia alta). Son 30 funcionalidades y el 23 de noviembre nos quedaban 9 días. Varias son casi proyectos enteros: el login con la cuenta de la U, subir y bajar Excel, el PDF, los recordatorios automáticos, los bloqueos, los kits, los dos idiomas y el chatbot. Además, si el Excel llega en la semana 15, no hay tiempo de probarlo. Agregamos P-28 (qué 5 cosas tienen que funcionar el 2 de diciembre) y P-29 (que nos manden el Excel antes), y pusimos un orden de prioridad en la sección 3.

7. Entrar con la contraseña de la U (RN-03, importancia alta). Para eso TI de la USFQ tiene que registrar nuestra app en su sistema, y eso no depende de nosotras. Tampoco sabíamos si usan Microsoft ni cuál es el dominio exacto de los correos. Y no teníamos plan B, cuando justo el login es una de las quejas. Reescribimos P-05 con un plan B (entrar con un enlace que llega al correo institucional) y agregamos P-30 para el dominio.

8. No estaba claro qué significa "disponible" (RN-10, RN-11 y RN-25, importancia alta). La búsqueda tipo Airbnb promete mostrar solo lo que está libre, pero nunca decíamos qué es estar libre. RN-25 mezclaba cómo está la unidad ahora con las reservas por horario. Y RN-11 no decía si el sistema impide aprobar una solicitud que llegó después o solo avisa. El cliente mismo dijo que hoy la disponibilidad "es un lío". Agregamos P-31 (una reserva aprobada saca la unidad de la búsqueda en ese horario) y P-32 (el sistema avisa pero no impide), y separamos las dos cosas en RN-25.

9. El carrito que se vacía repetía la queja principal (RN-08, importancia media). La queja número uno es que el carrito se borra solo, y nosotras habíamos escrito una regla que hacía justo eso. Como el carrito no aparta nada, vaciarlo no ayudaba a nadie. Además, el cliente solo dijo "1 hora" cuando le preguntamos cuándo se cierra la sesión; lo de vaciar lo agregamos nosotras. Ahora RN-08 dice que se cierra la sesión pero el carrito se queda (P-33).

10. Computadoras de madrugada con la bodega cerrada (RN-16, importancia media). Si solo se retira y se devuelve en horario laboral, a las 2 de la mañana nadie entrega nada. No sabíamos si las computadoras se llevan o se usan ahí, ni quién abre el espacio, ni qué días son laborables. Agregamos P-34 y P-35.

11. Bloqueo sin margen y sin decir qué pasa con las reservas futuras (RN-22 y RN-23, importancia media). Como estaba escrito, un minuto de atraso bloqueaba 14 días. Tampoco decía qué pasa con las reservas que el estudiante ya tiene, quién registra la hora de devolución ni si el bloqueo es automático. Y RN-23 sale de una nota bastante confusa de la visita. Agregamos P-36, P-37 y P-38.

12. El comprobante en PDF estaba en el MVP aunque el cliente dijo "después de diciembre" (alcance 17 y RN-28, importancia media). La nota dice: "Solo comprobantes electronicos, en el historial, ya sale la solicitud, conectar con el workflow. Después de diciembre. Un correo. Con el comprobante de pago." Nosotras habíamos sacado solo el workflow y el pago, pero dejamos el PDF. Agregamos P-39 y pasamos el PDF para después de diciembre por ahora.

13. Una "puntuación" del estudiante que nadie pidió así (alcance 3 y D-36, importancia media). La nota solo dice, bajo "Indicadores": "Que semestre que materias. 5 estrellas en uber. Score. Fue bloqueado. Todo correcto. Nivel de semestre." Eso también puede referirse a datos para los reportes. Nosotras lo habíamos convertido en una calificación de 1 a 5 y nos inventamos cómo calcularla. Agregamos P-40 y, por ahora, la ficha solo muestra si el estudiante fue bloqueado.


## Por último, para el avance 2

14. Faltaban los estados de una reserva. El PRD no decía en qué estados puede estar una reserva, y el DESIGN.md los necesita para darles color y texto. Agregamos RN-35 a RN-38.

15. El correo al rechazar no lo pidió el cliente. Lo dejamos como supuesto nuestro y lo preguntamos en P-41.

16. Revisamos la plataforma actual (cocoausfq.ezrentalstore.com) y agregamos al problema lo que vimos: es una tienda de alquiler de EZRentOut, deja entrar con Google, mezcla español e inglés, primero se elige el producto y después la fecha, y el catálogo tiene categorías desordenadas. Con eso también actualizamos P-21, P-25, P-29 y P-34.

17. Agregamos la sección de cómo usamos la IA y las preguntas P-42 (manual de marca) y P-43 (modo oscuro).

18. Pasamos nuestro layout de pantallas al brand board y al DESIGN.md. Con eso el estado "Pendiente" pasó a llamarse "En espera", como en las pantallas, y los estados de las unidades se muestran como Disponible (#16803D), Ocupado (#C41B1E) y Mantenimiento (#757575). Al revisar el contraste vimos que el texto blanco sobre el rojo del logo (#ED1C24) da 4.38:1, así que los botones usan #C41B1E. El corazón de favoritos y la campana no estaban en el PRD, así que agregamos P-44.

## Avance 2 y visita del 2 dic

Esto pasó el PRD de la versión 0.3 a la 0.4. Sale de dos fuentes: el feedback del profesor sobre el avance 2 y lo que nos pidió el cliente cuando le presentamos el prototipo el 2 de diciembre ([notas de la visita](../visitas/2026-12-02.md)). No agregamos nada que no esté en esas dos fuentes.

### Feedback del profesor sobre el avance 2

19. El profesor dijo que el contenido es de muy buen nivel: el PRD v0.3 es honesto con las fuentes, cita las notas tal cual cuando no las entendemos (D-36), señala la contradicción del presupuesto (P-01) y convierte cada duda en una pregunta con su supuesto. Destacó el alcance priorizado (§3), P-28, el brand board y el cambio de #ED1C24 a #C41B1E por contraste en el DESIGN.md. Esto no cambia el PRD.

20. El problema estaba en el repositorio: la versión final vivía en la carpeta `avance1/`, en la raíz quedaba el PRD v0.2 sin la sección de IA, el DESIGN.md y el brand board no estaban donde los pide la entrega, y el README decía "[Nombre Apellido]". Ya está corregido: el PRD está solo en `docs/prd/prd.md`, el DESIGN.md en la raíz, el brand board y las pantallas en `docs/diseno/`, se borró la carpeta `avance1/` y el README tiene nuestros nombres. Para esta entrega además movimos las specs a `docs/specs/` y agregamos `docs/backlog/`, `docs/deuda-tecnica.md` y `docs/visitas/`. Esto no cambia el texto del PRD, salvo los enlaces nuevos en §3, §8 y §9.

### Lo que pidió el cliente el 2 de diciembre

21. Motivo opcional al cancelar. El cliente pidió que dar una razón al cancelar sea opcional. Agregamos RN-39 y D-41, y lo citamos en el punto 15 del alcance (§3).

22. Datos del estudiante. La nota dice "Agregar en alto: correo, nombre, semestre, teléfono y carrera", y se refiere al proceso de dar de alta al estudiante. Agregamos RN-40, D-42 y P-45 (cuáles de esos datos son obligatorios); cambiamos los puntos 2 y 3 del alcance (§3), los administradores en §2 y la épica E1 (§8). Con esto P-16 queda en parte resuelta (el semestre ya se sabe de dónde sale) y P-40 se actualiza, pero sigue abierta para las materias y las "5 estrellas".

23. Piezas de los kits. El cliente pidió que el administrador pueda agregar, cambiar y quitar los elementos de los kits. Agregamos D-43, cambiamos el punto 8 del alcance (§3) y la épica E2 (§8). P-18 queda en parte resuelta: falta saber si un kit se reserva entero o por partes.

24. Cancelar más simple. El cliente pidió simplificar el flujo de cancelar reservas, sin decir qué paso sobra. Agregamos D-44 y P-46, y lo citamos en el punto 15 del alcance (§3).

25. Cambiar carritos y reservas. El cliente volvió a pedir que el administrador pueda agregar, cambiar y quitar artículos de los carritos y de las reservas de los estudiantes. Ya estaba en RN-21 y en el punto 13 del alcance; agregamos D-45 y lo dijimos de forma explícita en RN-21 y en el punto 13 (§3).

26. Reportes. El cliente pidió implementar los reportes. Agregamos D-46 y lo citamos en el punto 26 del alcance (§3). P-23 (qué tiene cada reporte) sigue abierta.

27. Inventario desde la página. El cliente pidió acceso directo del administrador al inventario para agregar o quitar productos desde la página, en vez de hacerlo en la base de datos. Ya estaba en el punto 18 del alcance; agregamos D-47 y lo dijimos de forma explícita en el punto 18 (§3).

28. P-28 queda cerrada. Preguntaba qué tenía que funcionar el 2 de diciembre. Ese día mostramos el inicio de sesión del estudiante y del administrador, explorar productos y kits, la reserva con elección de unidad o cantidad, el carrito y la confirmación; y para el administrador, cambiar el estado de un producto, aprobar y rechazar reservas, bloquear estudiantes y crear cuentas. También cambiamos el párrafo de entrada de §3 y la restricción de fecha de §9.

29. Fuentes y versión. El PRD pasó a la versión 0.4, nombra la presentación del 2 de diciembre entre sus fuentes y, para lo que se habló ese día, manda lo que dijo el cliente ese día. Agregamos a §10 cómo usamos la IA en esta versión.

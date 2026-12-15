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

Esta sección explica qué cambió para la versión 0.4 del PRD (entrega del 2 dic). Sale de dos fuentes: el feedback del profesor sobre el avance 2 y nuestras notas de la presentación al cliente del 2 de diciembre ([visitas/2026-12-02.md](../visitas/2026-12-02.md)). No agregamos nada que el cliente no haya dicho: lo que no entendimos quedó como pregunta.

### Lo que dijo el profesor y qué hicimos

19. El contenido le pareció de muy buen nivel: el PRD v0.3 es honesto con las fuentes (citamos las notas tal cual cuando no las entendemos, como en D-36, señalamos la contradicción del presupuesto de 150 frente a 1,50 y convertimos cada duda en una pregunta con su supuesto), el alcance de 30 puntos está priorizado y P-28 le lleva esa decisión al cliente, el brand board está completo y el DESIGN.md lo traduce bien, incluido el cambio de #ED1C24 a #C41B1E por contraste. No cambiamos nada de eso.

20. El problema estaba en el repositorio: la versión final vivía en la carpeta `avance1/` y en la raíz quedaba el PRD v0.2 sin la sección de IA. Hoy no hay carpeta `avance1/` ni copias viejas (lo revisamos con `git ls-files` el 2 dic). El PRD vive solo en [docs/prd/prd.md](prd.md) y tiene la sección 10, "Cómo usamos la IA".

21. El DESIGN.md y el brand board no estaban donde los pide la entrega. Hoy el [DESIGN.md](../../DESIGN.md) está en la raíz, que es donde lo lee el agente, y el [brand board](../diseno/brand-board.html) y las pantallas están en `docs/diseno/`.

22. El README tenía "[Nombre Apellido]" en lugar de nuestros nombres. Ya tiene los nombres de las tres integrantes, y ahora también cómo ejecutar la página, la URL pública (todavía no hay) y los enlaces a todo lo que pide la entrega.

23. Además ordenamos el repositorio con la estructura que pide la entrega: las specs pasaron de la raíz del repositorio a [docs/specs/](../specs/), y agregamos el [backlog](../backlog/README.md) (historias por épica con su estado y criterios DADO / CUANDO / ENTONCES), la [deuda técnica](../deuda-tecnica.md) y las [notas de visitas](../visitas/). Así se puede seguir el camino PRD → historia → spec → pantalla.

### Lo que cambió en el PRD por la presentación del 2 dic

24. Versión y fuentes (encabezado). Pasamos a la versión 0.4 y sumamos nuestras notas del 2 de diciembre a las fuentes. Cuando dos fuentes chocan, ahora manda lo más reciente del cliente: primero el 2 de diciembre y después el 11 de noviembre. En la sección 6 agregamos las decisiones D-41 a D-47.

25. Cancelar (alcance 15, RN-39 nueva, D-41, D-44, P-46 nueva). El cliente pidió que el motivo al cancelar sea opcional y que cancelar sea más simple. Hoy la página pide un motivo obligatorio, que agregamos nosotras (spec 03, CA-6b). Agregamos RN-39 y, como no dijo qué paso sobra, la pregunta P-46. Mientras tanto: sin motivo obligatorio y con una sola confirmación.

26. Datos del estudiante al darlo de alta (alcance 3, RN-40 nueva, D-42, P-45 nueva, P-16). La nota dice "Agregar en alto: correo, nombre, semestre, telefono y carrera". La citamos tal cual en D-42; "en alto" quiere decir "en el alta" (lo confirmó el equipo, que tomó la nota), así que son los datos del formulario de alta. Qué datos son obligatorios lo preguntamos en P-45. Con esto P-16 queda resuelta en parte: el semestre lo registra el administrador; de las materias no se habló.

27. Kits (alcance 8, D-43, P-18). El cliente pidió que el administrador pueda modificar, agregar y eliminar los elementos de los kits. Lo sumamos al alcance 8 y P-18 queda resuelta en parte: falta saber si un kit se reserva entero o por partes.

28. El administrador cambia carritos y reservas (alcance 13, RN-21, D-45). Ya estaba en RN-21 y D-29; el cliente lo volvió a pedir y aclaró que es agregar, cambiar o quitar elementos. Lo escribimos así en RN-21 y en el alcance 13.

29. Reportes (alcance 26, sección 3, D-46, P-47 nueva). El cliente pidió implementar los reportes. Estaban en "si nos da el tiempo"; los pasamos a "después" y lo preguntamos en P-47. Qué tiene cada reporte sigue en P-23.

30. Inventario desde la página (alcance 18, D-47). El cliente pidió entrar directo al inventario para añadir o eliminar productos desde la página, en vez de hacerlo en la base de datos. El alcance 18 ya lo decía; agregamos "desde la página, sin entrar a la base de datos".

31. P-28 sigue abierta. El 2 de diciembre le mostramos lo que ya funcionaba, pero en nuestras notas no quedó una respuesta a qué tiene que funcionar sí o sí. Tampoco quedaron respuestas a las demás preguntas abiertas.

32. Secciones 8, 9 y 10. Las épicas E1 a E4 suman lo nuevo y enlazan al backlog; la sección 9 dice que el 2 de diciembre le mostramos al cliente lo que ya funcionaba; la sección 10 dice cómo usamos la IA para esta versión.

35. Cancelar sin motivo (RN-39, D-41). El 2 de diciembre anotamos "hacer opcional el motivo". El 15 de diciembre el equipo aclaró que en esa sesión el cliente confirmó que no hace falta pedirlo, así que RN-39 ahora dice que no se pide motivo y el campo se quita de la pantalla. El "mientras tanto" de P-46 cambia igual.
### Lo que cambió después de la presentación

33. Entrar con contraseña (alcance 1, RN-03, D-48 nueva, D-20, P-05). Después de la presentación el cliente pidió que se entre con el correo institucional y una contraseña. RN-03 decía que se usaba la contraseña de la U y que nosotras no guardábamos contraseñas, pero eso depende de que TI conecte el login de la U (P-05), y eso no ha pasado. Lo reescribimos así: cada estudiante crea su propia contraseña la primera vez, después de entrar con el código que le llega al correo, y si la olvida pide otro código y crea una nueva. El administrador nunca ve ni pone contraseñas, y la contraseña la guarda Supabase Auth, no nuestras tablas. D-48 reemplaza a D-20, y en la sección 5 quitamos "contraseñas propias" de lo que no hacemos. La opción "Entrar con clave" que había agregado el equipo sin decisión del cliente (deuda DT-A2) queda reemplazada por este flujo. Falta anotar en `docs/visitas/` en qué reunión lo pidió el cliente.

34. Enlace en lugar de código (alcance 1, RN-03, D-48, P-05). El 12 de diciembre escribimos que la contraseña se creaba y se recuperaba con un código que llega al correo. Para que el correo traiga el código hay que cambiar su plantilla en Supabase, y eso no se puede sin pagar un plan o configurar un servidor de correo propio. El correo trae un enlace, así que cambiamos "código" por "enlace" en RN-03, D-48, P-05, el alcance y la sección 5. No es una decisión nueva del cliente: lo que pidió (entrar con contraseña propia) sigue igual. El riesgo de que el antivirus del correo gaste el enlace está en la deuda técnica (DT-A8).

# Spec 01 — Acceso, cuentas y correos (carril A)

> Estado: **Aprobada por Emilse Simbaña, 1 dic 2026** (dueña del carril; falta la revisión de otra integrante en el PR, AGENTS.md).
> **Actualización del 12 dic 2026 (D-48, H-E1-06, H-E1-07):** login con contraseña propia, baja con ban y más datos en el alta. Falta que otra integrante la apruebe en el PR `feat/acceso-contrasenas`.
> Convención: esquema en inglés y valores de los enums compartidos (DE-14, confirmada el 1 dic). Contrato para B y C: [contrato.md](contrato.md).

- **Carril / dueña:** A / Emilse Simbaña
- **Rama:** `feat/acceso-spec` (spec); implementación en `feat/acceso-<tarea>`.
- **Historias del backlog:** [E1](../../backlog/E1-acceso-y-cuentas.md): H-E1-01 a H-E1-07, [H-E4-06](../../backlog/E4-trabajo-del-administrador.md#h-e4-06-bloqueo-automático-por-atraso-o-daño) (bloqueo), [H-E5-01](../../backlog/E5-avisos-y-experiencia.md#h-e5-01-correos-de-cada-paso) y [H-E5-02](../../backlog/E5-avisos-y-experiencia.md#h-e5-02-recordatorios) (correos), [H-E5-04](../../backlog/E5-avisos-y-experiencia.md#h-e5-04-español-e-inglés) (idioma). Trazabilidad en el [backlog](../../backlog/README.md).

## 1. Objetivo
Que solo los estudiantes y administradores que el administrador dio de alta entren con su correo institucional y su contraseña, que la sesión no se reinicie sola, que el administrador maneje cuentas (alta, baja, bloqueo con fecha) y que salgan los correos de RN-27 a RN-32. Sin registro propio ni Google (RN-02, RN-03).

## 2. Historias
| ID | Historia | PRD |
|---|---|---|
| H-1 | Como estudiante, entro con mi correo institucional y mi contraseña. La primera vez, o si la olvido, entro con un código que me llega al correo y creo mi contraseña. | alcance 1, RN-01–03, D-48 |
| H-2 | Como estudiante, mi sesión no se cierra sola mientras uso la página; si paso 1 h sin actividad se cierra y mi carrito sigue. | RN-08, D-15 |
| H-3 | Como estudiante, veo en Perfil mi nombre, correo, código Banner y estado de cuenta ("Bloqueada hasta el mié 9 dic"). | RN-37, P-24 |
| H-4 | Como administrador, doy de alta a un estudiante con correo y nombre, y si los tengo, código Banner, semestre, teléfono y carrera. | alcance 2 y 3, D-03, D-42, RN-40 |
| H-5 | Como administrador, bloqueo y desbloqueo a un estudiante, y lo doy de baja. | RN-04, RN-22, RN-23, P-38 |
| H-6 | Como estudiante y administrador, recibo los correos de solicitud, aprobación, rechazo y cancelación. | RN-27–32 |

## 3. Reglas
| Regla | Cómo se cumple |
|---|---|
| RN-01, P-30 | El correo debe ser de un dominio permitido. La lista viene de `VITE_DOMINIOS_INSTITUCIONALES` en el frontend y del secreto `ALLOWED_DOMAINS` en la Edge Function; no está fija en el código. *[PROVISIONAL P-30]* `usfq.edu.ec` y `estud.usfq.edu.ec`. |
| RN-02 | No hay botón "Crear cuenta" ni Google. `signInWithOtp({ shouldCreateUser: false })` y en Auth "Allow new users to sign up" apagado. Las cuentas solo las crea `crear-estudiante`, **sin contraseña**. |
| RN-03, D-48 | Se entra con `signInWithPassword`. La contraseña la crea la persona con `updateUser({ password })` después de entrar con el código al correo (primera vez o recuperación). La guarda Supabase Auth; nuestras tablas nunca tienen contraseñas y el admin nunca las ve (§4). |
| RN-04 | La baja pone `account_status = 'deactivated'` y **banea** al usuario en Auth (`ban_duration`), así no recibe código, no entra con su contraseña ni renueva el token. `is_blocked()` lo frena al instante en la base. |
| RN-40, D-42 | El alta acepta `semester`, `phone` y `career`, opcionales *[PROVISIONAL P-45]* (§5). |
| RN-08, D-15, P-07, P-33 | Cierre por 1 h sin actividad en la página. El carrito vive en la base (C) y no se toca. |
| RN-22, RN-23, P-36, P-38 | `block_student()`: 14 días, fecha visible, automático cuando C o el admin registran el atraso o el daño; `unblock_student()` lo quita antes. |
| RN-27–31, P-13, P-14, P-41 | Edge Function `enviar-correo` disparada por un webhook de base sobre `reservations` (§9). **Después de la demo.** |
| RN-32 | `enviar-correo` descarta cualquier destinatario fuera de los dominios permitidos. |
| RN-34 | Todos los textos en `locales/{es,en}/acceso.json`; los estados de cuenta, en `common:estados.cuenta.*`. |
| RN-37 | `account_status` + `effective_status` (un bloqueo vencido cuenta como Activa). |
| P-24 | Un bloqueado entra y ve todo; solo `is_blocked()` le impide enviar solicitudes (C). |

## 4. Login con contraseña (D-48)
**Desde el 12 dic** la pantalla principal de `/acceso` es **correo + contraseña** (`signInWithPassword`). El código al correo (abajo) sirve solo para **la primera vez** y para **"Olvidé mi contraseña"**:
1. `/acceso`: correo + contraseña → "Entrar". Antes de llamar a Supabase se valida el dominio ("Usa tu correo de la USFQ.") y que la contraseña no esté vacía. Si el correo no existe, si la contraseña está mal o si la cuenta está dada de baja (ban), el mensaje es **el mismo**: "El correo o la contraseña no son correctos." (no se revela quién tiene cuenta). Debajo: "¿Es tu primera vez o no recuerdas tu contraseña? Entra con un código".
2. Ese botón lleva al flujo de código de abajo, sin cambios.
3. Al verificar el código, la página va a **`/acceso/clave`**, "Crea tu contraseña" (o "Crea una contraseña nueva" si ya tenía): dos campos, "Contraseña nueva" y "Repite la contraseña" (`autocomplete="new-password"`), con mínimo **8 caracteres** *[DE-20]*, igual al ajuste "Minimum password length" de Auth. Se llama `updateUser({ password, data: { password_set: true } })` y se va a `INICIO_POR_ROL[rol]` o a la ruta de la que venía.
4. **Marca `password_set`.** Las cuentas se crean sin contraseña. Mientras `user_metadata.password_set !== true`, `GuardiaRol` lleva a `/acceso/clave` desde cualquier ruta protegida (`useSession().necesitaClave`). La marca es solo de pantalla, no de seguridad: la persona puede escribir su propio `user_metadata`, pero lo único que logra es saltarse su propio paso. La seguridad sigue en RLS, `is_admin()` e `is_blocked()`.
5. **Cambiar la contraseña** desde Perfil: enlace "Cambiar contraseña" → `/acceso/clave`. El admin no tiene Perfil (Q-1): usa "Olvidé mi contraseña".
6. Errores de `updateUser`: `weak_password` → "Usa al menos 8 caracteres."; `same_password` → "La contraseña nueva tiene que ser distinta de la anterior."; `reauthentication_needed` → "Por seguridad, vuelve a entrar con un código y crea la contraseña otra vez."; red → el mensaje de red con "Reintentar".

### 4.1 Código al correo frente a enlace mágico (para la primera vez y la recuperación)
| | Enlace mágico | **Código de acceso** |
|---|---|---|
| Antivirus de correo (Microsoft 365 Safe Links, Defender) | Abren el enlace para revisarlo y lo **gastan**: el estudiante recibe "enlace inválido" | El código no se puede "abrir"; no le pasa nada |
| Abrir el correo en el celular y la página en la compu | El enlace abre la sesión en otro navegador | Copia el código y lo escribe donde estaba |
| Pasos | 1 toque | Escribir o pegar el código |

**Recomendación: código de acceso** (`signInWithOtp` + `verifyOtp({ type: 'email' })`).

**Largo del código (actualizado el 1 dic).** Lo define el proyecto Supabase ("Email OTP Length"), que hoy manda **8 dígitos**, y el equipo no puede cambiar esa configuración. La pantalla no asume un largo fijo:
- acepta entre **6 y 10 dígitos numéricos** (`features/acceso/codigo.ts`), con `maxLength` de 10;
- al pegar, quita espacios y saltos de línea;
- verifica con `verifyOtp({ email, token, type: 'email' })`;
- los textos dicen "código de acceso", sin número de dígitos. El correo institucional de la USFQ muy probablemente es Microsoft 365, y un enlace gastado es justo la queja de hoy ("iniciar sesión falla"). Para esto, la plantilla "Magic Link" de Auth > Email Templates tiene que mostrar `{{ .Token }}`. *[PROVISIONAL P-05]*: si TI conecta el login de la U, esta pantalla cambia.

Flujo:
1. `/acceso`: el estudiante escribe su correo. El frontend lo pasa a minúsculas y valida el dominio; si no es institucional: "Usa tu correo de la USFQ.".
2. Se llama `signInWithOtp({ email, options: { shouldCreateUser: false } })`. **Pase lo que pase** (existe, no existe, baneado), la pantalla dice lo mismo: "Si tu correo está registrado, te enviamos un código de acceso a {correo}.". El error de usuario inexistente se ignora; solo un error de red o de límite de envíos se muestra aparte, sin decir si el correo existe.
3. El estudiante escribe el código y se llama `verifyOtp`. Si el código está mal o vencido: "El código no es válido o ya venció. Pide uno nuevo.". Se puede reenviar después de 60 s.
4. Con sesión, se lee `profiles`. Si está `deactivated`, se cierra la sesión y se ve "Tu cuenta fue dada de baja. Escribe a la bodega COCOA." Si no hay perfil, se cierra con el mensaje genérico. Si todo está bien, se va a `/acceso/clave` para crear la contraseña (paso 3 de arriba).

**No hace falta la Edge Function `enviar-enlace-acceso`**: `shouldCreateUser: false` + registro apagado + ban ya impiden que entre alguien no dado de alta. `authorized_emails` queda como registro de quién fue autorizado y por quién. Se descarta para el MVP.

**Límite del correo por defecto de Supabase.** El SMTP incluido manda muy pocos correos por hora (alrededor de 2) y **solo a correos de miembros del equipo del proyecto**. No sirve para la demo con correos de la USFQ. Qué hacer:
1. **Recomendado:** configurar un SMTP propio en Auth > SMTP Settings. Lo más rápido es una cuenta Gmail del equipo con "contraseña de aplicación" (smtp.gmail.com:587), o Resend con un dominio verificado. Después se sube el límite en Auth > Rate Limits. *[PROVISIONAL PR-03]*
2. **Respaldo para la demo:** `scripts/codigo-acceso-demo.mjs <correo>` usa la service_role **local** (`auth.admin.generateLink({ type: 'magiclink' })`) e imprime el código de acceso (`email_otp`, con el largo que tenga el proyecto) en la terminal de quien presenta. No manda correo. Antes comprueba que la cuenta tenga perfil y no esté dada de baja. **Orden:** primero "Enviar código" en la página, después el script y por último pegar el código.

## 5. Cuentas por el administrador
- **Alta** con la Edge Function `crear-estudiante`, que recibe `POST { action: 'create', email, full_name, student_code?, semester?, phone?, career? }`.
  - Datos de RN-40 *[PROVISIONAL P-45]*: correo y nombre obligatorios; el resto opcional. `semester` es un entero de 1 a 12; `phone`, de 7 a 15 dígitos, con espacios y un `+` inicial opcionales; `career`, hasta 80 caracteres. La página valida lo mismo antes de llamar. Error: `400 invalid_semester | invalid_phone | invalid_career`.
  - La cuenta se crea **sin contraseña** (RN-03): la persona la crea al entrar por primera vez con el código.
  - Verifica el JWT de quien llama (`app_metadata.role === 'admin'`) y el dominio.
  - Con la service_role: `auth.admin.createUser({ email, email_confirm: true, app_metadata: { role: 'student' }, user_metadata: { full_name } })`, después inserta en `profiles` y en `authorized_emails` (`created_by` = admin).
  - Respuestas: `201`, `400 invalid_domain`, `403 not_admin`, `409 already_exists`.
  - Si falla el insert del perfil, borra el usuario recién creado para no dejar una cuenta a medias.
- **Baja (RN-04)**, en la misma función: `{ action: 'deactivate', user_id }`.
  - Solo a perfiles con `role = 'student'`; si no existe o es admin: `404 not_found`. `user_id` que no es uuid: `400 invalid_body`.
  - Primero hace `updateUserById(id, { ban_duration: '876000h' })` y después pone `account_status = 'deactivated'` con `blocked_until` y `block_reason` en `null` (si no, el check `profiles_blocked_has_date` rechaza la baja de una cuenta bloqueada). Los dos pasos se pueden repetir sin daño: si el ban falla, el perfil no cambia, responde `500 internal` y el admin vuelve a intentar desde la misma fila.
  - Responde `200 { id }`.
  - En la UI: "Dar de baja" en las filas Activa y Bloqueada, con confirmación: "¿Dar de baja a {nombre}? Ya no podrá entrar." Una fila "Dada de baja" no tiene acciones. Reactivar no está en la UI.
- **Bloquear y desbloquear:** RPC `block_student(user_id, 'damage' | 'late_return')` y `unblock_student(user_id)` del contrato; no necesitan service_role. En la UI, "Bloquear" pide el motivo y muestra la fecha final antes de confirmar: "Quedará bloqueada hasta el mié 15 dic.".
- Cambiar el rol de alguien (convertir a admin) **no** está en la UI: se hace con `scripts/crear-usuarios-demo.mjs` o desde el panel.

## 6. Sesión
- **Persistencia y renovación:** `persistSession: true`, `autoRefreshToken: true` y `detectSessionInUrl: true` ya están en `lib/supabase.ts`. Se escucha `onAuthStateChange` (`TOKEN_REFRESHED`, `SIGNED_OUT`) y **no** se borra la sesión por un error de red al renovar: solo con `SIGNED_OUT`. En Auth > Sessions se deja la expiración del JWT en 3600 s y los refresh tokens rotando, como vienen. La queja de que "se reinicia sola" se cubre porque el token se renueva antes de vencer y la sesión se guarda en `localStorage`.
- **Cierre por inactividad (1 h):** el hook `useCierrePorInactividad` guarda la última actividad (toques, teclas, scroll, volver a la pestaña) en `localStorage` (`acceso.ultimaActividad`), así funciona entre pestañas. Revisa cada minuto y al volver a la pestaña. Si pasaron 60 min: `signOut()` y lleva a `/acceso?motivo=inactividad`, donde se ve "Cerramos tu sesión después de 1 hora sin actividad. Tu carrito sigue guardado." **No** toca el carrito. *[PROVISIONAL P-07, P-33]*: se cuenta desde la última actividad en la página, no desde el último cambio del carrito.
- **`useSession()` real:**
  - `rol` sale de `app_metadata.role` (la misma fuente que `is_admin()`).
  - `estadoCuenta` sale de `effective_status`. Se agrega `perfil: { nombre, correo, codigoBanner, bloqueadoHasta, motivoBloqueo } | null`.
  - Si la consulta a `profiles` falla por red, se queda con el rol del JWT y `estadoCuenta: null` (no expulsa).
  - `VITE_SESION_SIMULADA` sigue solo en `npm run dev`, con un perfil de ejemplo.

## 7. Criterios de aceptación
- **CA-1 (feliz).** Dado `demo.estudiante1@usfq.edu.ec` dado de alta, cuando pide el código y lo escribe, entonces entra a `/` y en Perfil ve su nombre, correo, código Banner y "Activa".
- **CA-2 (no revela).** Dado `nadie@usfq.edu.ec` sin alta, cuando pide el código, entonces ve el mismo texto que en CA-1, no le llega nada y en Auth no se crea ningún usuario.
- **CA-3 (dominio).** Dado `alguien@gmail.com`, cuando pide el código, entonces ve "Usa tu correo de la USFQ." y no se llama a Supabase.
- **CA-4 (código malo).** Dado un código incorrecto o vencido, cuando lo envía, entonces ve "El código no es válido o ya venció. Pide uno nuevo." y puede reenviar a los 60 s.
- **CA-5 (alta).** Dado el admin en Estudiantes, cuando da de alta un correo con nombre y código, entonces aparece en la lista como "Activa". Si repite el correo: "Ese correo ya tiene una cuenta.". Si el dominio no es institucional: "Usa un correo de la USFQ.".
- **CA-6 (bloqueo).** Dado un estudiante activo, cuando el admin lo bloquea por daño, entonces la lista dice "Bloqueada hasta el mar 15 dic", el estudiante ve en Perfil "Tu cuenta está bloqueada hasta el mar 15 dic por un daño en un equipo." y `is_blocked` da `true`. Al desbloquear vuelve a "Activa".
- **CA-7 (bloqueado entra).** Dado un estudiante bloqueado, cuando entra, entonces entra y navega normalmente (P-24).
- **CA-8 (baja, después).** Dado un estudiante dado de baja, cuando pide el código, entonces ve el mensaje genérico y no puede entrar; si tenía sesión abierta, al recargar se cierra con "Tu cuenta fue dada de baja…".
- **CA-9 (inactividad, después).** Dado un estudiante sin tocar la página por 60 min, entonces la sesión se cierra, ve el mensaje de inactividad y, al volver a entrar, su carrito sigue.
- **CA-10 (persistencia).** Dado un estudiante con sesión, cuando cierra y abre el navegador antes de 1 h, entonces sigue dentro.
- **CA-11 (error).** Dado un fallo de red en cualquier pantalla, entonces se ve un mensaje de DESIGN.md §7 con "Reintentar", sin códigos técnicos.
- **CA-12 (vacío).** Dado que no hay estudiantes, cuando el admin abre Estudiantes, entonces ve "Todavía no hay estudiantes." con el botón "Dar de alta".
- **CA-13 (idioma).** Dado EN, en Login, Perfil y Estudiantes no queda ningún texto en español.
- **CA-14 (seguridad).** Dado un estudiante, cuando intenta `update profiles set role = 'admin'` o lee otro perfil por la API, entonces no puede (por grant de columnas y RLS).
- **CA-15 (contraseña).** Dado un estudiante con contraseña creada, cuando escribe su correo y su contraseña, entonces entra a `/`. Con una contraseña mala, un correo sin alta o una cuenta dada de baja ve el mismo "El correo o la contraseña no son correctos.".
- **CA-16 (primera vez).** Dado un estudiante recién dado de alta, cuando toca "Entra con un código", escribe el código y luego crea su contraseña en `/acceso/clave`, entonces entra a `/`. Si sale de `/acceso/clave` sin crearla, cualquier ruta protegida lo regresa ahí.
- **CA-17 (olvidé).** Dado un estudiante con contraseña que no la recuerda, cuando entra con un código, entonces ve "Crea una contraseña nueva" y, al guardarla, entra; la anterior deja de servir.
- **CA-18 (validación).** Dada una contraseña de menos de 8 caracteres o dos campos distintos, cuando la guarda, entonces ve "Usa al menos 8 caracteres." o "Las contraseñas no coinciden." y no se llama a Supabase.
- **CA-19 (más datos).** Dado el admin en "Dar de alta", cuando guarda solo correo y nombre, entonces se guarda; con semestre, teléfono y carrera válidos, entonces se ven en la lista y en el Perfil del estudiante. Con semestre 13: "Escribe un semestre del 1 al 12.".
- **CA-20 (baja).** Dado un estudiante activo, cuando el admin toca "Dar de baja" y confirma, entonces la lista dice "Dada de baja" y la fila no tiene acciones (y vale CA-8).

## 8. Datos y RLS
Todo está en [contrato.md](contrato.md) y [borradores/01_acceso_contrato.sql](borradores/01_acceso_contrato.sql): `profiles`, `authorized_emails`, `is_admin()`, `is_blocked()`, `effective_status`, `block_student()`, `unblock_student()`.
**12 dic:** migración `supabase/migrations/<ts>_acceso_profile_extra_fields.sql` con `semester`, `phone` y `career` (nulos permitidos, con `check`). No se agrega grant de `update`: solo los escribe `crear-estudiante` con la service_role; la lectura ya la cubren el grant de `select` y la RLS de `profiles`.
**Después:** `account_blocks` (historial de bloqueos), `settings` (dominios, recordatorios y margen, P-30, P-09), pg_cron de fin de bloqueos (no es urgente: `effective_status` ya ignora un bloqueo vencido).

## 9. Correos (RN-27 a RN-32). Todo **después de la demo**
- **Cómo se disparan, sin acoplarse a C:** un webhook de base de datos (Database > Webhooks) sobre `insert` y `update` de `public.reservations` llama a la Edge Function `enviar-correo` con el cuerpo estándar `{ type, table, record, old_record }` y un encabezado `x-webhook-secret`, que la función compara con su secreto `WEBHOOK_SECRET`. C no llama nada.
- **Eventos y destinatarios:**

| Cambio | Tipo | A quién | RN |
|---|---|---|---|
| `insert` (pending) | `request_admin` | admins activos (el estudiante **no**) | RN-27 |
| pending → approved | `approved` | estudiante + confirmación a los admins | RN-28 |
| pending → declined | `declined` | estudiante *[PROVISIONAL P-41]* | RN-29 |
| → cancelled | `cancelled` | estudiante y admins *[PROVISIONAL P-14]* | RN-30 |
| 24 h antes del inicio / 1 h antes de la devolución | `reminder_start` / `reminder_return` | estudiante (pg_cron cada 15 min) *[PROVISIONAL P-13]* | RN-31 |

- **Plantillas** en español, con el asunto y el cuerpo de DESIGN.md §9: código "#R-10458", fechas "mié 2 dic", horas 24 h y "bodega COCOA". El inglés queda para después.
- **Proveedor:** Resend, con su clave en el secreto `RESEND_API_KEY` *[PROVISIONAL PR-03]*. Necesita un dominio verificado para mandar a terceros.
- RN-32: la función filtra los destinatarios por `ALLOWED_DOMAINS`.

## 10. Pantallas (DESIGN.md §7)
| Pantalla | Ruta | Rol | Contenido |
|---|---|---|---|
| Login | `/acceso` | pública | "RESERVA COCOA", subtítulo, botón ES/EN, campo correo (ícono de sobre) + campo "Contraseña" (`autocomplete="current-password"`), botón principal "Entrar", botón de texto "¿Es tu primera vez o no recuerdas tu contraseña? Entra con un código" → campo correo → "Enviar código" → campo "Código de acceso" de 6 a 10 dígitos (`inputmode="numeric"`, `autocomplete="one-time-code"`, `maxLength` 10; al pegar se limpian espacios) → "Entrar". "Acceso exclusivo con correo institucional". **Sin** "Crear cuenta" ni Google. Mensaje de `?motivo=inactividad`. |
| Crear contraseña | `/acceso/clave` | con sesión (sin sesión → `/acceso`) | "Crea tu contraseña" o "Crea una contraseña nueva", campos "Contraseña nueva" y "Repite la contraseña" (`autocomplete="new-password"`), ayuda "Mínimo 8 caracteres.", botón "Guardar contraseña". Mientras falta crearla (primera vez) no se muestra el menú del rol y hay un botón "Usar otra cuenta" que cierra la sesión. |
| Perfil | `/perfil` | estudiante | Nombre, correo, código Banner, semestre, teléfono y carrera (si hay), etiqueta de estado de cuenta (colores DESIGN.md §4), caja de aviso si está bloqueado (con fecha y motivo), enlace "Cambiar contraseña", botón ES/EN, botón "Cerrar sesión". |
| Estudiantes | `/admin/estudiantes` | admin | Lista (nombre, correo, código, carrera y semestre, etiqueta "Activa" / "Bloqueada hasta el …" / "Dada de baja"), formulario "Dar de alta" (correo, nombre, y opcionales código, semestre, teléfono y carrera), acciones por fila: Bloquear (motivo + confirmar), Desbloquear, Dar de baja (con confirmación). "Cerrar sesión" en la barra de arriba de esta pantalla (el admin no tiene Perfil, Q-1). |

Cargando, vacío y error siguen DESIGN.md §7. Los textos van en `locales/{es,en}/acceso.json`; el inglés lo propone A *[DE-13]*. El login vuelve a tener el campo de contraseña que dibuja DESIGN.md (D-48).

## 11. Seguridad
- Nada de service_role en `app/` ni en el repo. Vive solo en las Edge Functions (Supabase la inyecta como `SUPABASE_SERVICE_ROLE_KEY`) y en `scripts/.env.local`.
- Los secretos de las funciones (`ALLOWED_DOMAINS`, `WEBHOOK_SECRET`, `RESEND_API_KEY`) se ponen **solo** en el panel: Edge Functions > Secrets.
- En Authentication: "Allow new users to sign up" **apagado**; proveedores Google, Microsoft y demás apagados; Site URL = la URL de Render y Redirect URLs con `http://localhost:5173`.
- `crear-estudiante` con "Verify JWT" encendido y el chequeo de admin dentro.

## 12. Despliegue sin CLI (lo hace la **dueña del proyecto**, o tú si te invita con rol Developer o superior)
Instrucciones paso a paso en `docs/specs/01-acceso-y-cuentas/despliegue.md` (tarea T9):
1. **SQL Editor:** enums compartidos → `01_acceso_contrato.sql` → `02_backfill_usuarios_existentes.sql`.
2. **Authentication:** registro apagado, plantilla "Magic Link" con `{{ .Token }}`, SMTP propio y límites, Site URL y Redirect URLs.
3. **Edge Functions > Deploy a new function > Via Editor:** nombre `crear-estudiante`, pegar `supabase/functions/crear-estudiante/index.ts`, Verify JWT encendido. **Secrets:** `ALLOWED_DOMAINS`.
4. **Render:** variable `VITE_DOMINIOS_INSTITUCIONALES`.

## 13. Recorrido mínimo de la demo (miércoles 2 dic)
1. El admin entra con código → Estudiantes → da de alta `demo.estudiante3@usfq.edu.ec`.
2. El estudiante entra con su correo y su código y va a Perfil: nombre, correo, código Banner y "Activa".
3. El admin lo bloquea por daño → la lista dice "Bloqueada hasta el mié 16 dic". El estudiante recarga Perfil y ve el aviso con la fecha.
4. El estudiante cierra sesión.

**Después, con su razón:**

| Qué | Razón |
|---|---|
| Baja con ban | No está en el recorrido; el ban necesita la Edge Function ya desplegada y probada. **Programada el 12 dic (T19); falta desplegarla.** |
| Cierre por inactividad | No se puede mostrar en la demo (1 h). Es lo primero después. |
| Correos (`enviar-correo`, webhook, plantillas) | Dependen de la tabla `reservations` de C y de un dominio verificado en Resend. |
| Recordatorios y fin de bloqueos con pg_cron | Dependen de los correos y de C; `effective_status` ya cubre el bloqueo vencido. |
| `account_blocks`, `settings`, plantillas en inglés | Mejoras; la demo funciona con env vars y secretos. |

## 14. [PROVISIONAL]
| P-xx | Mientras tanto | Dónde |
|---|---|---|
| P-05 | Correo + contraseña propia (D-48); código de acceso al correo (6 a 10 dígitos, hoy 8) para crearla y recuperarla, solo para cuentas dadas de alta | `features/acceso/PaginaAcceso.tsx`, `PaginaClave.tsx` |
| P-45 | Correo y nombre obligatorios; código Banner, semestre, teléfono y carrera opcionales | `crear-estudiante`, `PaginaEstudiantes.tsx`, migración `*_acceso_profile_extra_fields.sql` |
| DE-20 | Contraseña de mínimo 8 caracteres | `features/acceso/clave.ts`, Auth > Providers > Email |
| P-30 | Dominios `usfq.edu.ec`, `estud.usfq.edu.ec` por variable y secreto | `features/acceso/dominio.ts`, `crear-estudiante` |
| P-24 | El bloqueado entra; no envía solicitudes | `is_blocked()` |
| P-36, P-38 | Sin margen; 14 días automáticos; el admin desbloquea | `block_student()` |
| P-07, P-33 | 1 h desde la última actividad en la página | `useCierrePorInactividad` |
| P-41, P-14, P-13 | Correo al rechazar; cancelación a estudiante y admins; recordatorios 24 h y 1 h | `enviar-correo` |
| PR-03 | SMTP propio (Gmail o Resend) para Auth; Resend para transaccionales | despliegue.md |

## 15. Fuera de alcance
Login con la cuenta de la U (espera a TI, P-05) · que el admin ponga o vea contraseñas · reactivar una cuenta dada de baja desde la UI · registro propio · ficha con puntuación (P-40) · cambiar roles desde la UI · comprobantes PDF (P-39) · notificaciones push.

## 16. Bloqueos y preguntas abiertas
**Para ti**
- **Q-1.** ¿Dónde cierra sesión el admin? Su menú no tiene Perfil. *Mientras tanto:* un botón en la barra de Estudiantes.
- **Q-2.** ¿Quién configura el SMTP y con qué cuenta, **hoy**? Sin eso, solo entran miembros del equipo. *Mientras tanto:* el script de código de respaldo.
- **Q-3.** ¿Tienes rol Developer en el proyecto Supabase para desplegar `crear-estudiante`, o lo hace la dueña? *Mientras tanto:* le dejo `despliegue.md`.

**Para B**
- **Q-B1.** En sus políticas, usen `(select public.is_admin())`. La política UPDATE de `assets` (hoy abierta a todos) debería cerrarse en cuanto se aplique el contrato de A.

**Para C**
- **Q-C1.** `can_request()` ya no existe: usen `is_blocked(auth.uid())` en `create_request`. ¿Llegan `reservations.status` y `profile_id` como en la arquitectura? (Los correos se cuelgan de eso.)
- **Q-C2.** Al registrar una devolución tarde, llamen `block_student(profile_id, 'late_return', reservation_id)` dentro de su función.

**Para el cliente**
- **Q-K1 (P-05).** ¿Le sirve en la presentación entrar con un código numérico que llega al correo institucional?
- **Q-K2 (P-30).** ¿Cuál es el dominio exacto del correo de los estudiantes?
- **Q-K3 (P-33).** ¿La hora sin actividad cuenta desde el último toque en la página o desde el último cambio del carrito?

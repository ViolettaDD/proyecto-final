# Despliegue del carril A sin CLI (demo del 2 dic 2026; actualizado el 12 dic, §7 a §10, y el 15 dic)

> Todo se hace desde el panel de Supabase (supabase.com/dashboard → el proyecto) y el de Render. El agente **no** aplica nada.
> **Quién:** la **dueña del proyecto Supabase**. Emilse puede hacerlo si la invitan al proyecto (Organization → Team) con un rol que permita SQL Editor, Edge Functions y Authentication. Si el panel no deja guardar algo, lo hace la dueña.
> **Antes de empezar:** avisar en el grupo (AGENTS.md, regla anti-choque 5).
> **15 dic (DE-22, DE-23):** el correo trae un **enlace**, no un código: la plantilla "Magic Link" se deja como viene (no se puede editar sin plan pago o SMTP propio). Lo que cambia para desplegar: Redirect URLs con `/acceso/clave` (§3), el secreto `SITE_URL` de `crear-estudiante` (§9) y el ensayo (§10).

## 0. Lista corta
| # | Dónde | Qué | Quién | Tiempo |
|---|---|---|---|---|
| 1 | SQL Editor | Enums + contrato de A | Dueña | 5 min |
| 2 | Terminal local | Usuarios demo + backfill | Quien tenga `scripts/.env.local` | 5 min |
| 3 | Authentication | Registro apagado, SMTP si se puede, URLs | Dueña | 15 min |
| 4 | Edge Functions | `crear-estudiante` + secreto | Dueña o Emilse | 5 min |
| 5 | Render | Variable de dominios + redeploy | Quien administre Render | 5 min |
| 6 | Navegador | Ensayo del recorrido | Emilse | 10 min |

## 1. SQL Editor (Supabase → SQL Editor → New query)
Pegar **cada archivo completo** en una consulta nueva y apretar **Run**, en este orden:
1. `supabase/migrations/20261130000100_base_shared_enums.sql`. Se puede correr de nuevo sin problema; si ya estaba, no cambia nada.
2. `docs/specs/01-acceso-y-cuentas/borradores/01_acceso_contrato.sql`. Si dice "Falta aplicar primero … enums", volver al paso 1.

**Verificación** (nueva consulta):
```sql
select to_regclass('public.profiles') is not null as profiles,
       to_regclass('public.authorized_emails') is not null as authorized_emails,
       to_regprocedure('public.is_admin()') is not null as is_admin,
       to_regprocedure('public.is_blocked(uuid)') is not null as is_blocked;
select relname, relrowsecurity from pg_class where relname in ('profiles', 'authorized_emails');
```
Todo tiene que salir `true`.

## 2. Usuarios demo y backfill
1. En la computadora de quien tenga `scripts/.env.local` (con `SUPABASE_URL` y `SUPABASE_SERVICE_ROLE_KEY`; nunca se sube al repo): `node scripts/crear-usuarios-demo.mjs`. Crea `demo.admin@usfq.edu.ec` con `app_metadata.role = admin` y dos estudiantes.
2. En el SQL Editor: pegar y correr `docs/specs/01-acceso-y-cuentas/borradores/02_backfill_usuarios_existentes.sql`. La tabla del final tiene que mostrar el mismo valor en `espejo` y en `rol_jwt`.

## 3. Authentication
1. **Sign In / Providers**:
   - "Allow new users to sign up" **apagado** (RN-02).
   - Email **encendido**.
   - Google, Azure y los demás proveedores **apagados** (RN-03).
   - "Email OTP Expiration" en `3600` s: es lo que dura el enlace.
2. **Emails → Templates → "Magic Link"**: **se deja como viene** (15 dic, DE-22). En el plan gratis no se puede editar sin SMTP propio, así que el correo trae un enlace y la página está hecha para eso. Si algún día hay SMTP propio y se puede editar, ver DT-A8 para volver al código.
3. **Emails → SMTP Settings** (sin esto solo llegan correos a miembros del equipo, unos 2 por hora) [PROVISIONAL PR-03]:
   - Enable custom SMTP.
   - Host `smtp.gmail.com`, puerto `587`, usuario = la cuenta Gmail del equipo.
   - Contraseña = una **contraseña de aplicación** de Google (Cuenta de Google → Seguridad → Verificación en 2 pasos → Contraseñas de aplicaciones). No es la contraseña normal.
   - Sender name `USFQ Reserva COCOA`.
   - Alternativa: Resend con un dominio verificado.
4. **Rate Limits**: subir "Rate limit for sending emails" (por ejemplo, `30` por hora) para el ensayo y la demo.
5. **URL Configuration**:
   - Site URL = la URL de Render.
   - Redirect URLs: agregar `http://localhost:5173/**` y la URL de Render con `/**`. Con eso entra `/acceso/clave`, a donde vuelve el enlace. Si se prefiere exacto: `http://localhost:5173/acceso/clave` y `<URL de Render>/acceso/clave`. **Sin esto**, el enlace lleva a la Site URL y "olvidé mi contraseña" no llega a la pantalla de crear una nueva.

**Si el correo no llega** (sin SMTP propio solo llega a miembros del equipo): se usa el respaldo, que imprime el enlace sin mandar correo:
1. Correr `node scripts/enlace-acceso-demo.mjs <correo> [URL de la página]` (por defecto `http://localhost:5173`).
2. Abrir el enlace impreso en el navegador donde se quiere entrar. Lleva a "Crea tu contraseña".
3. Sirve una sola vez; si se pide otro (por la página o el script), el anterior deja de servir.

## 4. Edge Function `crear-estudiante`
1. **Edge Functions → Deploy a new function → Via Editor.**
2. Nombre: `crear-estudiante` (exacto).
3. Borrar el ejemplo y pegar **todo** `supabase/functions/crear-estudiante/index.ts`. Deploy.
4. En los ajustes de la función: **Enforce JWT verification encendido**.
5. **Edge Functions → Secrets → Add new secret**: `ALLOWED_DOMAINS` = `usfq.edu.ec,estud.usfq.edu.ec` [PROVISIONAL P-30]. `SUPABASE_URL`, `SUPABASE_ANON_KEY` y `SUPABASE_SERVICE_ROLE_KEY` ya vienen; **no** se agregan a mano.

**Verificación:** en la app, como admin, dar de alta un correo de prueba (§6). En Edge Functions → crear-estudiante → Logs debe verse un `201`.

## 5. Render (y `app/.env.local` para trabajar en local)
- Render → el servicio → **Environment** → agregar `VITE_DOMINIOS_INSTITUCIONALES` = `usfq.edu.ec,estud.usfq.edu.ec`. Luego **Manual Deploy → Deploy latest commit**: Vite lee las variables al construir.
- Local: la misma línea en `app/.env.local` (opcional; sin ella se usan esos mismos dominios).
- **Nunca** poner la service_role en Render ni con prefijo `VITE_`.

## 6. Ensayo del recorrido de la demo (spec §13)
| ✔ | Paso | Resultado esperado |
|---|---|---|
| ☐ | `/acceso` con `demo.admin@usfq.edu.ec` y su contraseña (la primera vez: "Entra con un enlace a tu correo", o el enlace del script) → "Entrar" | Entra a `/admin/hoy` |
| ☐ | Menú → Estudiantes → dar de alta `demo.estudiante3@usfq.edu.ec`, nombre y código Banner | "Cuenta creada para …" y aparece como "Activa" |
| ☐ | "Cerrar sesión" (arriba en Estudiantes) → abrir el enlace que le llegó a `demo.estudiante3@…` (o el del script) → crear la contraseña | Entra a `/` |
| ☐ | Menú → Perfil | Nombre, correo, código Banner y "Activa" |
| ☐ | (Otra ventana, como admin) Bloquear al estudiante → "Daño en un equipo" → Confirmar | "Bloqueada hasta el mié 16 dic" |
| ☐ | (Estudiante) recargar Perfil | Aviso "Tu cuenta está bloqueada hasta el mié 16 dic por un daño en un equipo." |
| ☐ | (Estudiante) "Cerrar sesión" | Vuelve a `/acceso` |
| ☐ | `/acceso` con `nadie@usfq.edu.ec` | Mismo mensaje que un correo real; no llega nada |
| ☐ | `/acceso` con `alguien@gmail.com` | "Usa tu correo de la USFQ." |

Después del ensayo, el admin desbloquea al estudiante para que la demo empiece limpia.

---

# Actualización del 12 dic 2026: contraseñas (D-48), baja con ban y más datos del alta

> Mismas reglas de arriba: lo hace la **dueña del proyecto** (o Emilse con permisos), **avisando antes en el grupo**. El agente no aplicó nada.
> Orden: 7 → 8 → 9 → 10. Hasta que esté el paso 8, el alta con semestre, teléfono o carrera falla (la columna no existe).

## 7. Authentication → Sign In / Providers → Email
1. **Email** sigue **encendido**: el mismo proveedor sirve para el enlace y para la contraseña.
2. **"Minimum password length"** = `8` [PROVISIONAL DE-21]. Tiene que ser el mismo valor que `LARGO_MIN_CLAVE` en `app/src/features/acceso/clave.ts`.
3. **"Password requirements"**: dejar "No required characters" (la página solo exige el largo).
4. **"Secure password change"**: **apagado**. Encendido, Supabase pide reautenticar a quien entró hace más de 24 h; la página muestra "vuelve a entrar con un enlace a tu correo", pero apagado se evita ese paso extra. Quien cambia la contraseña ya está dentro con su sesión.
5. "Allow new users to sign up" sigue **apagado** (RN-02). La plantilla "Magic Link" queda como viene (§3): el enlace se usa la primera vez y para recuperar la contraseña.

**Verificación:** en Authentication → Users, un usuario que ya creó su contraseña muestra `password_set: true` en "User Metadata".

## 8. SQL Editor: semestre, teléfono y carrera (RN-40)
1. Pegar y correr `supabase/migrations/20261212120000_acceso_profile_extra_fields.sql`. Se puede correr otra vez sin problema (`add column if not exists`).
2. **Verificación:**
   ```sql
   select column_name, data_type from information_schema.columns
   where table_schema = 'public' and table_name = 'profiles' and column_name in ('semester', 'phone', 'career');
   ```
   Tienen que salir las 3 filas.
3. Después, quien tenga acceso al proyecto con la CLI corre `npm run db:types` (desde `app/`).

## 9. Edge Function `crear-estudiante` (volver a desplegar)
1. Edge Functions → `crear-estudiante` → **Code** → reemplazar todo por el `supabase/functions/crear-estudiante/index.ts` actual → **Deploy**.
2. "Enforce JWT verification" sigue **encendido**.
3. **(15 dic) Edge Functions → Secrets → Add new secret:** `SITE_URL` = la URL de Render, sin `/` al final. Con ella, el correo que sale al crear la cuenta y con "Reenviar acceso" vuelve a `<SITE_URL>/acceso/clave`. Sin ella, vuelve a la Site URL de Authentication.

**Verificación:** como admin, dar de alta un correo de un miembro del equipo: en Logs se ve un `201` y le llega el enlace. Dar de baja a un estudiante de prueba (§10): en Logs se ve un `200`, y en Authentication → Users ese usuario aparece como **Banned**.

## 10. Ensayo del recorrido nuevo
| ✔ | Paso | Resultado esperado |
|---|---|---|
| ☐ | Admin → Estudiantes → alta de un correo de un miembro del equipo (sin SMTP propio solo a esos les llega) con nombre, semestre `5`, teléfono `099 123 4567` y carrera `Cine` | "Cuenta creada para …. Le enviamos un correo con un enlace…"; la fila muestra "Cine · Semestre 5 · 099 123 4567"; llega el correo |
| ☐ | "Reenviar acceso" en esa fila, y otra vez enseguida | "Enviamos un enlace a …"; la segunda vez "Ya enviamos un correo hace poco…" |
| ☐ | Alta con semestre `13` | "Escribe un semestre del 1 al 12." y no se crea nada |
| ☐ | Cerrar sesión → abrir el enlace del correo (o `/acceso` → "¿Es tu primera vez…? Entra con un enlace a tu correo" → "Enviar enlace" y abrir el nuevo) | Pantalla "Crea tu contraseña" |
| ☐ | Abrir otra vez el mismo enlace | `/acceso` con "Ese enlace ya no sirve…" y el pedido de otro abierto |
| ☐ | Escribir `1234567` en los dos campos | "Usa al menos 8 caracteres." |
| ☐ | Escribir una contraseña de 8 o más caracteres, igual en los dos campos → "Guardar contraseña" | Entra a `/` |
| ☐ | Intentar abrir `/reservas` antes de crear la contraseña (otra cuenta nueva) | Lleva a "Crea tu contraseña" |
| ☐ | Perfil | Nombre, correo, código, semestre, carrera, teléfono y el enlace "Cambiar contraseña" |
| ☐ | Cerrar sesión → `/acceso` con correo y la contraseña nueva | Entra a `/` |
| ☐ | `/acceso` con una contraseña mala, y con `nadie@usfq.edu.ec` | El mismo "El correo o la contraseña no son correctos." |
| ☐ | "Entra con un enlace a tu correo" con la cuenta que ya tiene contraseña y abrir el enlace | Pantalla "Crea una contraseña nueva"; después de guardarla, la anterior ya no sirve |
| ☐ | Admin → "Dar de baja" a `demo.estudiante4@…` → "Sí, dar de baja" | La fila dice "Dada de baja" y no tiene botones |
| ☐ | `/acceso` con esa cuenta (contraseña o enlace) | Mensaje de siempre; no entra |
| ☐ | Si esa cuenta tenía la sesión abierta en otra ventana: recargar | Se cierra con "Tu cuenta fue dada de baja. Escribe a la bodega COCOA." (CA-8) |

La baja **no** se deshace desde la página: para el ensayo, usar una cuenta de prueba.

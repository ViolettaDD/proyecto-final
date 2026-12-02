# Despliegue del carril A sin CLI (demo del 2 dic 2026)

> Todo se hace desde el panel de Supabase (supabase.com/dashboard → el proyecto) y el de Render. El agente **no** aplica nada.
> **Quién:** la **dueña del proyecto Supabase**. Emilse puede hacerlo si la invitan al proyecto (Organization → Team) con un rol que permita SQL Editor, Edge Functions y Authentication. Si el panel no deja guardar algo, lo hace la dueña.
> **Antes de empezar:** avisar en el grupo (AGENTS.md, regla anti-choque 5).

## 0. Lista corta
| # | Dónde | Qué | Quién | Tiempo |
|---|---|---|---|---|
| 1 | SQL Editor | Enums + contrato de A | Dueña | 5 min |
| 2 | Terminal local | Usuarios demo + backfill | Quien tenga `scripts/.env.local` | 5 min |
| 3 | Authentication | Registro apagado, plantilla con código, SMTP, URLs | Dueña | 15 min |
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
   - "Email OTP Expiration" en `3600` s. "Email OTP Length" se deja como esté (hoy 8): la app acepta códigos de 6 a 10 dígitos.
2. **Emails → Templates → "Magic Link"**: el código tiene que estar en el correo. Asunto: `Tu código para USFQ Reserva COCOA`. Cuerpo:
   ```html
   <h2>USFQ Reserva COCOA</h2>
   <p>Tu código para entrar es:</p>
   <p style="font-size:28px;font-weight:700;letter-spacing:6px">{{ .Token }}</p>
   <p>Vence en 1 hora. Si no lo pediste, ignora este correo.</p>
   ```
3. **Emails → SMTP Settings** (sin esto solo llegan correos a miembros del equipo, unos 2 por hora) [PROVISIONAL PR-03]:
   - Enable custom SMTP.
   - Host `smtp.gmail.com`, puerto `587`, usuario = la cuenta Gmail del equipo.
   - Contraseña = una **contraseña de aplicación** de Google (Cuenta de Google → Seguridad → Verificación en 2 pasos → Contraseñas de aplicaciones). No es la contraseña normal.
   - Sender name `USFQ Reserva COCOA`.
   - Alternativa: Resend con un dominio verificado.
4. **Rate Limits**: subir "Rate limit for sending emails" (por ejemplo, `30` por hora) para el ensayo y la demo.
5. **URL Configuration**:
   - Site URL = la URL de Render.
   - Redirect URLs: agregar `http://localhost:5173/**` y la URL de Render con `/**`.

**Si el SMTP no queda a tiempo:** se usa el respaldo, que imprime el código sin mandar correo. **El orden es obligatorio**, porque cada pedido nuevo reemplaza el código anterior:
1. En `/acceso`, escribir el correo y tocar **"Enviar código"**.
2. Correr `node scripts/codigo-acceso-demo.mjs <correo>`.
3. Pegar el código y tocar "Entrar". No volver a tocar "Enviar código" ni "Reenviar".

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
| ☐ | `/acceso` con `demo.admin@usfq.edu.ec` → "Enviar código" → código del correo (o, **después** de "Enviar código", el del script) → "Entrar" | Entra a `/admin/hoy` |
| ☐ | Menú → Estudiantes → dar de alta `demo.estudiante3@usfq.edu.ec`, nombre y código Banner | "Cuenta creada para …" y aparece como "Activa" |
| ☐ | "Cerrar sesión" (arriba en Estudiantes) → entrar con `demo.estudiante3@…` y su código | Entra a `/` |
| ☐ | Menú → Perfil | Nombre, correo, código Banner y "Activa" |
| ☐ | (Otra ventana, como admin) Bloquear al estudiante → "Daño en un equipo" → Confirmar | "Bloqueada hasta el mié 16 dic" |
| ☐ | (Estudiante) recargar Perfil | Aviso "Tu cuenta está bloqueada hasta el mié 16 dic por un daño en un equipo." |
| ☐ | (Estudiante) "Cerrar sesión" | Vuelve a `/acceso` |
| ☐ | `/acceso` con `nadie@usfq.edu.ec` | Mismo mensaje que un correo real; no llega nada |
| ☐ | `/acceso` con `alguien@gmail.com` | "Usa tu correo de la USFQ." |

Después del ensayo, el admin desbloquea al estudiante para que la demo empiece limpia.

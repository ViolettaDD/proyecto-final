# crear-estudiante

Dueña: carril A. Spec: [docs/specs/01-acceso-y-cuentas/spec.md](../../../docs/specs/01-acceso-y-cuentas/spec.md) §5. Código: [index.ts](index.ts) (un solo archivo).

**Propósito.** Que un administrador dé de alta un correo institucional (RN-02, D-03). Es la única forma de que exista una cuenta: no hay registro propio.

**Contrato.** `POST` con el JWT de quien llama (supabase-js: `supabase.functions.invoke('crear-estudiante', { body })`).
- Cuerpo: `{ "action": "create", "email": string, "full_name": string, "student_code"?: string }`.
- Verifica que quien llama tiene `app_metadata.role = 'admin'`, que el dominio está en `ALLOWED_DOMAINS` [PROVISIONAL P-30] y que el nombre y el código Banner son válidos.
- Con la service_role: `auth.admin.createUser({ email, email_confirm: true, app_metadata: { role: 'student' } })`, inserta en `profiles` y `authorized_emails`. Si falla el perfil, borra el usuario.
- Respuestas: `201 { id }`; `400 { error }` (`invalid_body`, `invalid_domain`, `invalid_name`, `invalid_code`, `unsupported_action`); `403 not_admin`; `409 already_exists`; `500 internal`.

**Despliegue:** sin CLI, por el editor del panel. Ver [despliegue.md](../../../docs/specs/01-acceso-y-cuentas/despliegue.md). Pruebas: `app/tests/unit/acceso/crearEstudiante.test.ts`.

**Después:** `action: 'deactivate'` (baja con ban, RN-04).

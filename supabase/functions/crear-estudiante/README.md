# crear-estudiante (SIN implementar)

Dueña: carril A. Spec: `specs/01-acceso-y-cuentas`.

**Propósito.** Que un administrador dé de alta un correo institucional (RN-02, D-03). Es la única forma de que exista una cuenta: no hay registro propio.

**Contrato propuesto (borrador).**
- `POST` con el JWT del usuario que llama. Cuerpo: `{ "correo": string, "nombre": string, "rol"?: "estudiante" | "administrador" }`.
- Verifica que quien llama es administrador (`es_admin()`), que el correo es del dominio configurado [PROVISIONAL P-30] y que no existe.
- Con la **service_role** (secreto de la función, nunca en el repo) llama `auth.admin.createUser({ email, email_confirm: true, app_metadata: { rol } })` y crea la fila en `perfiles` y `correos_autorizados`.
- Respuesta: `201 { id }`; `400` dominio inválido; `403` no es admin; `409` ya existe. Mensajes sin códigos técnicos en la UI (DESIGN.md §9).

RN: RN-01, RN-02, RN-04, RN-37. [PROVISIONAL P-05]: si TI conecta el login de la U, esta función cambia.

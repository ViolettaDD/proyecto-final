# enviar-enlace-acceso (SIN implementar)

Dueña: carril A. Spec: `specs/01-acceso-y-cuentas`.

**Propósito.** Plan B de P-05 [PROVISIONAL]: el estudiante escribe su correo institucional y recibe un enlace mágico. Solo los correos dados de alta por el administrador lo reciben (RN-02); sin Google ni registro (RN-03).

**Contrato propuesto (borrador).**
- `POST` público. Cuerpo: `{ "correo": string, "redirigirA"?: string }`.
- Valida el dominio [PROVISIONAL P-30] y que el correo esté autorizado y la cuenta no esté dada de baja (RN-04).
- Llama `signInWithOtp({ email, options: { shouldCreateUser: false, emailRedirectTo } })`.
- Responde **siempre** `200 { enviado: true }` con el mismo mensaje, exista o no el correo, para no revelar quién tiene cuenta.

Nota: el frontend también podría llamar `signInWithOtp` con `shouldCreateUser: false` directamente; la función existe para validar dominio y baja en el servidor. La dueña decide en su spec.

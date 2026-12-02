# enviar-enlace-acceso (DESCARTADA)

Dueña: carril A. Decisión en [docs/specs/01-acceso-y-cuentas/spec.md](../../../docs/specs/01-acceso-y-cuentas/spec.md) §4 (1 dic 2026).

No hace falta: el frontend llama `signInWithOtp({ shouldCreateUser: false })` directo. Con el registro apagado en Authentication y las bajas baneadas, solo las cuentas dadas de alta por `crear-estudiante` reciben el código. El dominio se valida en el frontend (aviso) y en `crear-estudiante` (al dar de alta).

Se puede borrar esta carpeta cuando el equipo lo confirme.

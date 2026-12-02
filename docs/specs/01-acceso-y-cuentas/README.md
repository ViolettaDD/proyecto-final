# 01 — Acceso, cuentas y correos (carril A)

**Spec aprobada** (1 dic 2026): [spec.md](spec.md) · [tasks.md](tasks.md) · [contrato.md](contrato.md) (para B y C) · [borradores/](borradores/) (SQL aplicado a mano en la base alojada, sin migración en el repo: ver DT-A1 en la [deuda técnica](../../deuda-tecnica.md)) · [despliegue.md](despliegue.md) (paso a paso sin CLI).

## Límites
- **Dentro:** login con código de acceso (6 a 10 dígitos) al correo institucional, solo para cuentas dadas de alta [PROVISIONAL P-05] · dominio configurable [PROVISIONAL P-30] · alta, bloqueo y desbloqueo por el admin; baja con ban (después) · Perfil con estado de cuenta · `useSession()` real · cierre por 1 h de inactividad (después) · correos con `enviar-correo` + webhook (después) · pg_cron de recordatorios y fin de bloqueos (después).
- **Reglas:** RN-01 a RN-04, RN-08 (sesión), RN-22, RN-23, RN-27 a RN-32, RN-37.
- **Tablas propias:** `profiles`, `authorized_emails` (después: `account_blocks`, `settings`). **Expone:** `is_admin()`, `is_blocked()`, `effective_status`, `block_student()`, `unblock_student()` (ver [contrato.md](contrato.md)).
- **Fuera:** registro propio, login con Google/Microsoft, contraseñas propias (RN-02, RN-03) · cuándo pasa una reserva a Atrasada (C) · puntuación de estudiantes (P-40). La Edge Function `enviar-enlace-acceso` se descartó (spec §4).
- **Pantallas (DESIGN.md §7):** Login `/acceso`, Perfil `/perfil` (estudiante), Estudiantes `/admin/estudiantes` (admin).
- **Archivos:** `app/src/features/acceso/`, `locales/{es,en}/acceso.json`, `supabase/seeds/01_acceso.sql`, migraciones `*_acceso_*.sql`, `supabase/functions/*`, `scripts/codigo-acceso-demo.mjs`.

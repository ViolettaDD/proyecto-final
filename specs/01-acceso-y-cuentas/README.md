# 01 — Acceso, cuentas y correos (carril A)

**Sin spec todavía.** La dueña escribe `spec.md` y `tasks.md` a partir de [specs/_plantilla/](../_plantilla/) y la hace aprobar antes de programar.

## Límites
- **Dentro:** inicio de sesión por enlace mágico solo para correos dados de alta [PROVISIONAL P-05] · validación de dominio [PROVISIONAL P-30] · alta, baja, bloqueo y desbloqueo de estudiantes · ficha del estudiante (solo si fue bloqueado, P-40) · perfil · `useSession()` real (reemplaza el stub PR-04) · cierre de sesión tras 1 h sin cambios en el carrito (RN-08, coordina con C) · Edge Functions `crear-estudiante`, `enviar-enlace-acceso`, `enviar-correo` · pg_cron de recordatorios y fin de bloqueos.
- **Reglas:** RN-01 a RN-04, RN-22, RN-23, RN-37, RN-27 a RN-32.
- **Tablas propias:** `perfiles`, `correos_autorizados`, `bloqueos`, `configuracion`. **Expone:** `es_admin()`, `puede_solicitar()`, `bloquear_estudiante()`, `desbloquear_estudiante()` (borrador en [docs/arquitectura.md](../../docs/arquitectura.md#carril-a-acceso-cuentas-y-correos)).
- **Fuera:** registro propio, login con Google/Microsoft, contraseñas propias (RN-02, RN-03) · cuándo pasa una reserva a Atrasada (C) · puntuación de estudiantes (P-40).
- **Pantallas (DESIGN.md §7):** login (sin "Crear cuenta"), Perfil (estudiante), Estudiantes (admin). Ruta pública `/acceso`.
- **Archivos:** `app/src/features/acceso/`, `locales/{es,en}/acceso.json`, `supabase/seeds/01_acceso.sql`, migraciones `*_acceso_*.sql`, `supabase/functions/*`.

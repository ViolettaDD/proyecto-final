# 03 — Reservas (carril C)

**Sin spec todavía.** La dueña escribe `spec.md` y `tasks.md` a partir de [specs/_plantilla/](../_plantilla/) y la hace aprobar antes de programar.

## Límites
- **Dentro:** carrito que nunca se vacía solo, guardado en la base (RN-08, P-07, P-33) · una sola solicitud con nota externa de hasta 280 caracteres (RN-05, P-12) · pantalla "En espera" (RN-27) · Mis reservas con pestañas Futuras / En curso / Pasadas · detalle y cancelar hasta 1 h antes (RN-19, P-26) · transiciones de los 8 estados (RN-35) · marca Conflicto (RN-36, P-11, P-32) · disponibilidad (RN-10, RN-11, P-31) · vencimientos automáticos No retirada / Atrasada (RN-20) con pg_cron propio · retiro y devolución registrados (P-27).
- **Reglas:** RN-05 a RN-11, RN-18 a RN-21, RN-35, RN-36.
- **Tablas propias:** `reservations`, `reservation_items`, `reservation_events`, `carts`. **Expone:** `search_availability()`, `create_request()`, `change_request_status()`, `v_admin_requests`, `v_today_reservations`, `mark_expired()` (borrador en [docs/arquitectura.md](../../docs/arquitectura.md#carril-c-reservas)).
- **Usa de otros:** `can_request()` y `block_student()` (A) · `is_schedule_allowed()`, `bookable_units()`, `kit_parts()` (B) · `enviar-correo` (A).
- **Fuera:** pantallas admin Solicitudes y Hoy (las hace B con tus funciones) · comprobante PDF (P-39) · correos (A).
- **Archivos:** `app/src/features/reservas/`, `locales/{es,en}/reservas.json`, `supabase/seeds/03_reservas.sql`, migraciones `*_reservas_*.sql`.

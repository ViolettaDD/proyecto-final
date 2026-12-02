# enviar-correo (SIN implementar)

Dueña: carril A. Spec: `docs/specs/01-acceso-y-cuentas`. La consume el carril C (cambios de estado) y pg_cron (recordatorios).

**Propósito.** Mandar los correos transaccionales, solo al correo institucional (RN-32).

| Tipo | Cuándo | A quién | RN |
|---|---|---|---|
| `request_admin` | Se envía una solicitud | Administradores (el estudiante no recibe correo, solo ve "En espera") | RN-27 |
| `approved` | En espera → Aprobada | Estudiante + confirmación al admin | RN-28 |
| `declined` | En espera → Rechazada | Estudiante [PROVISIONAL P-41] | RN-29 |
| `cancelled` | → Cancelada | Estudiante y administradores [PROVISIONAL P-14] | RN-30 |
| `reminder_start` | 24 h antes del inicio | Estudiante [PROVISIONAL P-13] | RN-31 |
| `reminder_return` | 1 h antes de la devolución | Estudiante [PROVISIONAL P-13] | RN-31 |

**Contrato propuesto (borrador).** `POST { "type": string, "reservation_id": number }`, llamada desde un trigger/webhook de base o desde pg_cron con la service_role.

**Proveedor [PROVISIONAL PR-03].** Por definir; sugerencia: Resend. Su clave va como secreto de la función (`npx supabase secrets set ...`), nunca en el repo. Plantillas en español e inglés, horas en 24 h y fechas con el formato de DESIGN.md §8.

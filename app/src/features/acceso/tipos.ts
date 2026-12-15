// Tipos que el carril A publica para B y C (docs/specs/01-acceso-y-cuentas/contrato.md §5).
// Nombres de columna tal cual en la base (DE-14). Se reemplazan por database.ts al correr db:types.
import type { EstadoCuenta, Rol } from '../../lib/estados'

/** Fila de `profiles` (+ columna calculada effective_status). */
export interface Perfil {
  id: string
  email: string
  full_name: string
  /** Código Banner (opcional). */
  student_code: string | null
  /** RN-40 [PROVISIONAL P-45]: opcionales; solo los escribe crear-estudiante (service_role). */
  semester: number | null
  phone: string | null
  career: string | null
  /** Espejo de app_metadata.role; la verdad está en el JWT (is_admin()). */
  role: Rol
  account_status: EstadoCuenta
  /** Estado a mostrar: un bloqueo vencido cuenta como 'active'. `.select('*, effective_status')` */
  effective_status: EstadoCuenta
  /** ISO. Mostrar con lib/fechas.ts: "Bloqueada hasta el mié 9 dic". */
  blocked_until: string | null
  block_reason: 'late_return' | 'damage' | null
  created_at: string
}

/** Códigos de `raise exception 'acceso.<codigo>'` y de la Edge Function crear-estudiante. */
export type CodigoErrorAcceso =
  | 'not_allowed'
  | 'not_found'
  | 'invalid_reason'
  | 'already_exists'
  | 'invalid_domain'
  | 'not_admin'
  | 'too_many'

export type { DatosAlta, Estudiante, MotivoBloqueo } from './estudiantes'

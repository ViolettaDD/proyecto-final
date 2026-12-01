// Estados del dominio como DATOS (espejo de supabase/migrations/*_base_shared_enums.sql).
// Los VALORES están en inglés porque son los de la base (convención: esquema en inglés).
// El texto que ve el usuario sale de i18n: common:estados.reserva.<valor>.
// La validación real de transiciones vive en SQL (change_request_status, carril C);
// esto sirve para mostrar y para que el frontend no ofrezca acciones imposibles.
// Compartido: se cambia solo por PR pequeño y avisado (AGENTS.md, regla anti-choque 1).

/** RN-35: los 8 estados de una reserva (enum reservation_status), en orden del ciclo de vida. */
export const ESTADOS_RESERVA = [
  'pending', //       En espera
  'approved', //      Aprobada
  'declined', //      Rechazada
  'cancelled', //     Cancelada
  'not_picked_up', // No retirada
  'in_progress', //   En curso
  'overdue', //       Atrasada
  'completed', //     Finalizada
] as const
export type EstadoReserva = (typeof ESTADOS_RESERVA)[number]

/** RN-35: a qué estados puede pasar cada uno. Los que tienen [] son finales. */
export const TRANSICIONES: Readonly<Record<EstadoReserva, readonly EstadoReserva[]>> = {
  pending: ['approved', 'declined', 'cancelled'],
  approved: ['in_progress', 'cancelled', 'not_picked_up'],
  declined: [],
  cancelled: [],
  not_picked_up: [],
  in_progress: ['completed', 'overdue'],
  overdue: ['completed'], // al finalizar desde aquí se bloquea la cuenta 14 días (RN-22)
  completed: [],
}

export function puedeTransicionar(desde: EstadoReserva, hacia: EstadoReserva): boolean {
  return TRANSICIONES[desde].includes(hacia)
}

export function esEstadoFinal(estado: EstadoReserva): boolean {
  return TRANSICIONES[estado].length === 0
}

export function esEstadoReserva(valor: unknown): valor is EstadoReserva {
  return typeof valor === 'string' && (ESTADOS_RESERVA as readonly string[]).includes(valor)
}

/** RN-36: "Conflicto" es una MARCA sobre una solicitud En espera, no un estado. */
export const MARCA_CONFLICTO = 'conflict' as const
export type MarcaConflicto = typeof MARCA_CONFLICTO

/** Pestañas de "Mis reservas" (DESIGN.md §7). */
export const PESTANAS_MIS_RESERVAS = {
  futuras: ['pending', 'approved'],
  en_curso: ['in_progress', 'overdue'],
  pasadas: ['declined', 'cancelled', 'not_picked_up', 'completed'],
} as const satisfies Record<string, readonly EstadoReserva[]>

/** Sufijo de las variables de tokens.css (DESIGN.md, en español) para cada estado/marca. */
export const SUFIJO_TOKEN_ESTADO: Readonly<Record<EstadoReserva | MarcaConflicto, string>> = {
  pending: 'espera',
  approved: 'aprobada',
  declined: 'rechazada',
  cancelled: 'cancelada',
  not_picked_up: 'noretirada',
  in_progress: 'encurso',
  overdue: 'atrasada',
  completed: 'finalizada',
  conflict: 'conflicto',
}

/** RN-25 + RN-38 (enum unit_status). Solo "available" se puede elegir; damaged/lost salen del catálogo. */
export const ESTADOS_UNIDAD = ['available', 'occupied', 'maintenance', 'damaged', 'lost'] as const
export type EstadoUnidad = (typeof ESTADOS_UNIDAD)[number]
export const ESTADOS_UNIDAD_EN_CATALOGO: readonly EstadoUnidad[] = ['available', 'occupied', 'maintenance']
export function unidadSeleccionable(estado: EstadoUnidad): boolean {
  return estado === 'available'
}

/** D-01 (enum user_role). [PROVISIONAL P-03] La bodega COCOA usa una cuenta de administrador. */
export const ROLES = ['student', 'admin'] as const
export type Rol = (typeof ROLES)[number]

/** RN-37 (enum account_status). */
export const ESTADOS_CUENTA = ['active', 'blocked', 'deactivated'] as const
export type EstadoCuenta = (typeof ESTADOS_CUENTA)[number]

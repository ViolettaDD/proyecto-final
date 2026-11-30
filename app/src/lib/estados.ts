// Estados del dominio como DATOS (espejo de supabase/migrations/*_base_enums_compartidos.sql).
// La validación real de transiciones vive en SQL (cambiar_estado_solicitud, carril C);
// esto sirve para mostrar y para que el frontend no ofrezca acciones imposibles.
// Compartido: se cambia solo por PR pequeño y avisado (AGENTS.md, regla anti-choque 1).

/** RN-35: los 8 estados de una reserva, en el orden del ciclo de vida. */
export const ESTADOS_RESERVA = [
  'en_espera',
  'aprobada',
  'rechazada',
  'cancelada',
  'no_retirada',
  'en_curso',
  'atrasada',
  'finalizada',
] as const
export type EstadoReserva = (typeof ESTADOS_RESERVA)[number]

/** RN-35: a qué estados puede pasar cada uno. Los que tienen [] son finales. */
export const TRANSICIONES: Readonly<Record<EstadoReserva, readonly EstadoReserva[]>> = {
  en_espera: ['aprobada', 'rechazada', 'cancelada'],
  aprobada: ['en_curso', 'cancelada', 'no_retirada'],
  rechazada: [],
  cancelada: [],
  no_retirada: [],
  en_curso: ['finalizada', 'atrasada'],
  atrasada: ['finalizada'], // al finalizar desde aquí se bloquea la cuenta 14 días (RN-22)
  finalizada: [],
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
export const MARCA_CONFLICTO = 'conflicto' as const
export type MarcaConflicto = typeof MARCA_CONFLICTO

/** Pestañas de "Mis reservas" (DESIGN.md §7). */
export const PESTANAS_MIS_RESERVAS = {
  futuras: ['en_espera', 'aprobada'],
  en_curso: ['en_curso', 'atrasada'],
  pasadas: ['rechazada', 'cancelada', 'no_retirada', 'finalizada'],
} as const satisfies Record<string, readonly EstadoReserva[]>

/** Sufijo de las variables de tokens.css para cada estado/marca (--estado-<sufijo>-texto|fondo). */
export const SUFIJO_TOKEN_ESTADO: Readonly<Record<EstadoReserva | MarcaConflicto, string>> = {
  en_espera: 'espera',
  aprobada: 'aprobada',
  rechazada: 'rechazada',
  cancelada: 'cancelada',
  no_retirada: 'noretirada',
  en_curso: 'encurso',
  atrasada: 'atrasada',
  finalizada: 'finalizada',
  conflicto: 'conflicto',
}

/** RN-25 + RN-38. Solo "disponible" se puede elegir; danado/extraviado salen del catálogo. */
export const ESTADOS_UNIDAD = ['disponible', 'ocupado', 'mantenimiento', 'danado', 'extraviado'] as const
export type EstadoUnidad = (typeof ESTADOS_UNIDAD)[number]
export const ESTADOS_UNIDAD_EN_CATALOGO: readonly EstadoUnidad[] = ['disponible', 'ocupado', 'mantenimiento']
export function unidadSeleccionable(estado: EstadoUnidad): boolean {
  return estado === 'disponible'
}

/** D-01. [PROVISIONAL P-03] La bodega COCOA usa una cuenta de administrador. */
export const ROLES = ['estudiante', 'administrador'] as const
export type Rol = (typeof ROLES)[number]

/** RN-37. */
export const ESTADOS_CUENTA = ['activa', 'bloqueada', 'dada_de_baja'] as const
export type EstadoCuenta = (typeof ESTADOS_CUENTA)[number]

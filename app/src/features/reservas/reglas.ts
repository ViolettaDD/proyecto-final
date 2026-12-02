// Carril C. Reglas para MOSTRAR u ocultar acciones. La base las vuelve a comprobar en change_request_status.
import { PESTANAS_MIS_RESERVAS, puedeTransicionar, type EstadoReserva } from '../../lib/estados'
import type { Solicitud, SolicitudConArticulos } from './tipos'

export type Pestana = keyof typeof PESTANAS_MIS_RESERVAS
export const PESTANAS = ['futuras', 'en_curso', 'pasadas'] as const satisfies readonly Pestana[]

/** Futuras y En curso: la más próxima primero. Pasadas: la más reciente primero. */
export function reservasDe(pestana: Pestana, reservas: readonly SolicitudConArticulos[]): SolicitudConArticulos[] {
  const estados: readonly EstadoReserva[] = PESTANAS_MIS_RESERVAS[pestana]
  const sentido = pestana === 'pasadas' ? -1 : 1
  return reservas
    .filter((r) => estados.includes(r.status))
    .sort((a, b) => sentido * (Date.parse(a.starts_at) - Date.parse(b.starts_at)))
}

/** RN-19: hora límite para que el estudiante cancele. */
export const limiteCancelar = (r: Pick<Solicitud, 'starts_at'>, minutos: number) =>
  new Date(Date.parse(r.starts_at) - minutos * 60_000)

export function puedeCancelar(r: Pick<Solicitud, 'starts_at' | 'status'>, minutos: number, ahora = new Date()): boolean {
  return puedeTransicionar(r.status, 'cancelled') && ahora <= limiteCancelar(r, minutos)
}

/** El comprobante existe solo si un administrador aprobó y la reserva sigue en pie o se usó. */
export function tieneComprobante(r: Pick<Solicitud, 'status' | 'approved_at'>): boolean {
  return r.approved_at !== null && ['approved', 'in_progress', 'overdue', 'completed'].includes(r.status)
}

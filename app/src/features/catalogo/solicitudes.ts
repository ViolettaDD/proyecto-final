// Carril B, 2.ª tarea (spec 02b). Lógica sin pantalla de Solicitudes y Hoy del administrador.
// Los datos vienen de las vistas de C (v_admin_requests, v_today_reservations); la validación real
// de cada cambio la hace change_request_status en la base.
import type { TFunction } from 'i18next'
import type { EstadoReserva } from '../../lib/estados'
import { formatearCodigoReserva } from '../../lib/fechas'

export interface ArticuloSolicitud {
  id: number
  kind: string | null
  name: string
  unit_label: string | null
  quantity: number
  image_url: string | null
}

/** Una fila de v_admin_requests (solo las columnas que usamos). */
export interface SolicitudAdmin {
  id: number
  code: number
  status: EstadoReserva
  starts_at: string
  ends_at: string
  created_at: string
  status_changed_at: string
  approved_at: string | null
  returned_at: string | null
  student_note: string | null
  cancelled_by: 'student' | 'admin' | null
  full_name: string | null
  email: string
  admin_note: string | null
  has_conflict: boolean
  conflicts_with: number | null
  conflicts_with_code: number | null
  items_count: number
  items: ArticuloSolicitud[]
}

/** Una fila de v_today_reservations. */
export interface SolicitudHoy extends SolicitudAdmin {
  picks_up_today: boolean
  returns_today: boolean
}

export type Pestana = 'por_revisar' | 'aprobadas' | 'historial'
export const PESTANAS: readonly Pestana[] = ['por_revisar', 'aprobadas', 'historial']
/** [PROVISIONAL] DESIGN.md no detalla la lista del admin: el historial muestra solo las más recientes. */
export const MAX_HISTORIAL = 50

const tiempo = (iso: string) => new Date(iso).getTime()
const ascPor = <T>(clave: (x: T) => string) => (a: T, b: T) => tiempo(clave(a)) - tiempo(clave(b))

/** CA-1. En espera por llegada (RN-11), Aprobadas por inicio, el resto por el cambio más reciente. */
export function repartirPestanas(solicitudes: SolicitudAdmin[]): Record<Pestana, SolicitudAdmin[]> {
  return {
    por_revisar: solicitudes.filter((s) => s.status === 'pending').sort(ascPor((s) => s.created_at)),
    aprobadas: solicitudes.filter((s) => s.status === 'approved').sort(ascPor((s) => s.starts_at)),
    historial: solicitudes
      .filter((s) => s.status !== 'pending' && s.status !== 'approved')
      .sort((a, b) => tiempo(b.status_changed_at) - tiempo(a.status_changed_at))
      .slice(0, MAX_HISTORIAL),
  }
}

export interface PanelesHoy {
  retiros: SolicitudHoy[]
  devoluciones: SolicitudHoy[]
}

/** CA-4. Retiros: Aprobadas de hoy por inicio. Devoluciones: Atrasadas y En curso de hoy, por fin. */
export function repartirHoy(solicitudes: SolicitudHoy[]): PanelesHoy {
  return {
    retiros: solicitudes.filter((s) => s.status === 'approved' && s.picks_up_today).sort(ascPor((s) => s.starts_at)),
    devoluciones: solicitudes
      .filter((s) => s.status === 'overdue' || (s.status === 'in_progress' && s.returns_today))
      .sort(ascPor((s) => s.ends_at)),
  }
}

export interface ContadoresHoy {
  retiros: number
  devoluciones: number
  atrasadas: number
}

/** CA-4. Las devoluciones incluyen las atrasadas. */
export function contarHoy(p: PanelesHoy): ContadoresHoy {
  return {
    retiros: p.retiros.length,
    devoluciones: p.devoluciones.length,
    atrasadas: p.devoluciones.filter((s) => s.status === 'overdue').length,
  }
}

export type AccionAdmin = 'aprobar' | 'rechazar' | 'retiro' | 'cancelar' | 'devolucion'

export const ESTADO_DE_ACCION: Readonly<Record<AccionAdmin, EstadoReserva>> = {
  aprobar: 'approved',
  rechazar: 'declined',
  retiro: 'in_progress',
  cancelar: 'cancelled',
  devolucion: 'completed',
}

/** CA-5. "No retirada" y "Atrasada" las pone el cron de C, no el admin (RN-20). */
export function accionesDe(estado: EstadoReserva): AccionAdmin[] {
  switch (estado) {
    case 'pending':
      return ['aprobar', 'rechazar']
    case 'approved':
      return ['retiro', 'cancelar']
    case 'in_progress':
    case 'overdue':
      return ['devolucion']
    default:
      return []
  }
}

/** RN-22, P-36: sin margen. Cuenta como atraso aunque el cron todavía no la haya marcado Atrasada. */
export function devolucionBloquea(s: Pick<SolicitudAdmin, 'status' | 'ends_at'>, ahora: Date): boolean {
  return s.status === 'overdue' || ahora.getTime() > tiempo(s.ends_at)
}

/** Error de change_request_status ya leído: el código de C sin el prefijo 'reservas.'. */
export class ErrorSolicitud extends Error {
  readonly codigo: string
  /** Código (#R-) de la reserva aprobada que ocupa la unidad; null si es una unidad fuera de servicio. */
  readonly conflictoCon: number | null

  constructor(codigo: string, conflictoCon: number | null = null) {
    super(`reservas.${codigo}`)
    this.name = 'ErrorSolicitud'
    this.codigo = codigo
    this.conflictoCon = conflictoCon
  }
}

/** supabase-js deja el message de Postgres en `message` y el detail en `details`. */
export function errorDeSolicitud(error: unknown): ErrorSolicitud {
  if (error instanceof ErrorSolicitud) return error
  const e = (typeof error === 'object' && error !== null ? error : {}) as { message?: unknown; details?: unknown }
  const mensaje = typeof e.message === 'string' ? e.message : ''
  if (!mensaje.startsWith('reservas.')) return new ErrorSolicitud('generico')
  const codigo = mensaje.slice('reservas.'.length)
  let conflictoCon: number | null = null
  if (typeof e.details === 'string') {
    try {
      const valor: unknown = (JSON.parse(e.details) as { conflicts_with_code?: unknown }).conflicts_with_code
      if (typeof valor === 'number') conflictoCon = valor
    } catch {
      conflictoCon = null
    }
  }
  return new ErrorSolicitud(codigo, conflictoCon)
}

/** Texto para el admin: el conflicto con su código; el resto con los textos de C (reservas:errores.<codigo>). */
export function mensajeDeError(
  e: ErrorSolicitud,
  t: TFunction,
  existe: (clave: string) => boolean,
): string {
  if (e.codigo === 'conflict') {
    return e.conflictoCon === null
      ? t('catalogo:admin.errores.conflictSinCodigo')
      : t('catalogo:admin.errores.conflict', { codigo: formatearCodigoReserva(e.conflictoCon) })
  }
  const clave = `reservas:errores.${e.codigo}`
  return existe(clave) ? t(clave) : t('reservas:errores.generico')
}

/** [PROVISIONAL P-10] Tolerancia de retiro: reservation_settings.pickup_tolerance_minutes (30 por defecto, RN-20). */
export const MINUTOS_TOLERANCIA_RETIRO = 30

/**
 * Una En espera cuyo retiro ya pasó la tolerancia: change_request_status responde 'expired' al aprobar.
 * C la deja En espera [PROVISIONAL en mark_expired], así que aquí solo se ofrece Rechazar.
 */
export function aprobacionVencida(s: Pick<SolicitudAdmin, 'status' | 'starts_at'>, ahora: Date): boolean {
  return s.status === 'pending' && ahora.getTime() > tiempo(s.starts_at) + MINUTOS_TOLERANCIA_RETIRO * 60_000
}

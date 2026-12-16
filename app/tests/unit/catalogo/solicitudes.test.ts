import { describe, expect, it } from 'vitest'
import {
  ESTADO_DE_ACCION,
  MAX_HISTORIAL,
  accionesDe,
  aprobacionVencida,
  contarHoy,
  devolucionBloquea,
  errorDeSolicitud,
  repartirHoy,
  repartirPestanas,
  type SolicitudAdmin,
  type SolicitudHoy,
} from '../../../src/features/catalogo/solicitudes'
import { ESTADOS_RESERVA, puedeTransicionar, type EstadoReserva } from '../../../src/lib/estados'

function sol(id: number, status: EstadoReserva, extra: Partial<SolicitudAdmin> = {}): SolicitudAdmin {
  return {
    id,
    code: 10000 + id,
    status,
    starts_at: '2026-12-03T14:00:00Z',
    ends_at: '2026-12-03T20:00:00Z',
    created_at: '2026-12-01T10:00:00Z',
    status_changed_at: '2026-12-01T10:00:00Z',
    approved_at: null,
    returned_at: null,
    student_note: null,
    cancelled_by: null,
    full_name: 'Ana',
    email: 'ana@estud.usfq.edu.ec',
    admin_note: null,
    has_conflict: false,
    conflicts_with: null,
    conflicts_with_code: null,
    items_count: 1,
    items: [],
    ...extra,
  }
}
const hoy = (id: number, status: EstadoReserva, extra: Partial<SolicitudHoy> = {}): SolicitudHoy => ({
  ...sol(id, status),
  picks_up_today: false,
  returns_today: false,
  ...extra,
})

describe('repartirPestanas (CA-1)', () => {
  it('En espera por llegada (la más antigua primero), Aprobadas por inicio, el resto en Historial por cambio reciente', () => {
    const p = repartirPestanas([
      sol(1, 'pending', { created_at: '2026-12-02T09:00:00Z' }),
      sol(2, 'pending', { created_at: '2026-12-01T09:00:00Z' }),
      sol(3, 'approved', { starts_at: '2026-12-05T14:00:00Z' }),
      sol(4, 'approved', { starts_at: '2026-12-04T14:00:00Z' }),
      sol(5, 'declined', { status_changed_at: '2026-12-01T09:00:00Z' }),
      sol(6, 'completed', { status_changed_at: '2026-12-02T09:00:00Z' }),
      sol(7, 'in_progress'),
    ])
    expect(p.por_revisar.map((s) => s.id)).toEqual([2, 1])
    expect(p.aprobadas.map((s) => s.id)).toEqual([4, 3])
    expect(p.historial.map((s) => s.id)).toEqual([6, 7, 5])
  })

  it(`Historial guarda como máximo ${MAX_HISTORIAL}`, () => {
    const muchas = Array.from({ length: 51 }, (_, i) => sol(i + 1, 'completed'))
    expect(repartirPestanas(muchas).historial).toHaveLength(50)
  })
})

describe('repartirHoy y contarHoy (CA-4)', () => {
  const lista = () => [
    hoy(1, 'overdue', { ends_at: '2026-12-02T18:00:00Z' }),
    hoy(2, 'overdue', { ends_at: '2026-12-01T18:00:00Z' }),
    hoy(3, 'approved', { picks_up_today: true, starts_at: '2026-12-02T16:00:00Z' }),
    hoy(4, 'approved', { picks_up_today: true, starts_at: '2026-12-02T14:00:00Z' }),
    hoy(5, 'approved', { picks_up_today: false, returns_today: true }),
    hoy(6, 'in_progress', { returns_today: true, ends_at: '2026-12-02T21:00:00Z' }),
    hoy(7, 'in_progress', { returns_today: true, ends_at: '2026-12-02T19:00:00Z' }),
    hoy(8, 'completed', { returns_today: true }),
    hoy(9, 'not_picked_up', { picks_up_today: true }),
    hoy(10, 'in_progress', { returns_today: false }),
    hoy(11, 'pending', { picks_up_today: true }),
  ]
  it('retiros por inicio; devoluciones (atrasadas y en curso de hoy) por fin; nada más entra', () => {
    const p = repartirHoy(lista())
    expect(p.retiros.map((s) => s.id)).toEqual([4, 3])
    expect(p.devoluciones.map((s) => s.id)).toEqual([2, 1, 7, 6])
  })
  it('las devoluciones cuentan las atrasadas; atrasadas aparte', () => {
    expect(contarHoy(repartirHoy(lista()))).toEqual({ retiros: 2, devoluciones: 4, atrasadas: 2 })
  })
})

describe('accionesDe (CA-5)', () => {
  it('ofrece los botones de cada estado', () => {
    expect(accionesDe('pending')).toEqual(['aprobar', 'rechazar'])
    expect(accionesDe('approved')).toEqual(['retiro', 'cancelar'])
    expect(accionesDe('in_progress')).toEqual(['devolucion'])
    expect(accionesDe('overdue')).toEqual(['devolucion'])
    for (const e of ['declined', 'cancelled', 'not_picked_up', 'completed'] as const) expect(accionesDe(e)).toEqual([])
  })

  it('cada acción ofrecida es una transición válida de RN-35', () => {
    for (const estado of ESTADOS_RESERVA)
      for (const a of accionesDe(estado)) expect(puedeTransicionar(estado, ESTADO_DE_ACCION[a])).toBe(true)
  })
})

describe('devolucionBloquea (RN-22, P-36)', () => {
  const ahora = new Date('2026-12-02T20:00:00Z')
  it('Atrasada siempre bloquea', () => {
    expect(devolucionBloquea({ status: 'overdue', ends_at: '2026-12-03T20:00:00Z' }, ahora)).toBe(true)
  })
  it('En curso pasada la hora de fin bloquea aunque el cron no la haya marcado', () => {
    expect(devolucionBloquea({ status: 'in_progress', ends_at: '2026-12-02T19:59:00Z' }, ahora)).toBe(true)
    expect(devolucionBloquea({ status: 'in_progress', ends_at: '2026-12-02T20:01:00Z' }, ahora)).toBe(false)
  })
})

describe('errorDeSolicitud (CA-6)', () => {
  it('lee el código y la reserva con la que choca', () => {
    const e = errorDeSolicitud({ message: 'reservas.conflict', details: '{"conflicts_with_code":10439}' })
    expect(e.codigo).toBe('conflict')
    expect(e.conflictoCon).toBe(10439)
  })
  it('conflicto sin código (unidad fuera de servicio) o detalle ilegible', () => {
    expect(errorDeSolicitud({ message: 'reservas.conflict', details: null }).conflictoCon).toBeNull()
    expect(errorDeSolicitud({ message: 'reservas.conflict', details: '{"conflicts_with_code":null}' }).conflictoCon).toBeNull()
    expect(errorDeSolicitud({ message: 'reservas.conflict', details: 'no-json' }).conflictoCon).toBeNull()
  })
  it('otros códigos y errores de red', () => {
    expect(errorDeSolicitud({ message: 'reservas.invalid_transition' }).codigo).toBe('invalid_transition')
    expect(errorDeSolicitud(new TypeError('Failed to fetch')).codigo).toBe('generico')
    expect(errorDeSolicitud(null).codigo).toBe('generico')
  })
})

describe('aprobacionVencida (C responde "expired" pasada la tolerancia de retiro, RN-20)', () => {
  const s = { status: 'pending' as const, starts_at: '2026-12-02T16:00:00Z' }
  it('hasta 30 min después del inicio todavía se puede aprobar', () => {
    expect(aprobacionVencida(s, new Date('2026-12-02T16:30:00Z'))).toBe(false)
  })
  it('después ya no', () => {
    expect(aprobacionVencida(s, new Date('2026-12-02T16:31:00Z'))).toBe(true)
  })
  it('solo aplica a En espera', () => {
    expect(aprobacionVencida({ ...s, status: 'approved' }, new Date('2026-12-03T00:00:00Z'))).toBe(false)
  })
})

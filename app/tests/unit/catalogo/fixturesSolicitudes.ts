// Datos de prueba de Solicitudes y Hoy (spec 02b).
import type { SolicitudAdmin, SolicitudHoy } from '../../../src/features/catalogo/solicitudes'

export function solicitud(id: number, extra: Partial<SolicitudAdmin> = {}): SolicitudAdmin {
  return {
    id,
    code: 10400 + id,
    status: 'pending',
    starts_at: '2026-12-09T14:00:00Z',
    ends_at: '2026-12-09T20:00:00Z',
    created_at: `2026-12-01T1${id}:00:00Z`,
    status_changed_at: '2026-12-01T10:00:00Z',
    approved_at: null,
    returned_at: null,
    student_note: null,
    cancelled_by: null,
    full_name: `Estudiante ${id}`,
    email: `e${id}@estud.usfq.edu.ec`,
    admin_note: null,
    has_conflict: false,
    conflicts_with: null,
    conflicts_with_code: null,
    items_count: 2,
    items: [],
    ...extra,
  }
}

export function solicitudHoy(id: number, extra: Partial<SolicitudHoy> = {}): SolicitudHoy {
  return { ...solicitud(id), picks_up_today: false, returns_today: false, ...extra }
}

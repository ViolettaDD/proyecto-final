import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router'
import '../../../src/i18n'
import { ErrorSolicitud, type SolicitudAdmin } from '../../../src/features/catalogo/solicitudes'
import { solicitud } from './fixturesSolicitudes'

const api = vi.hoisted(() => ({ leerSolicitud: vi.fn(), cambiarEstado: vi.fn() }))
vi.mock('../../../src/features/catalogo/solicitudesApi', async (original) => ({
  ...(await original<typeof import('../../../src/features/catalogo/solicitudesApi')>()),
  ...api,
}))
const pdf = vi.hoisted(() => ({ descargarComprobante: vi.fn() }))
vi.mock('../../../src/features/reservas/comprobantePdf', async (original) => ({
  ...(await original<typeof import('../../../src/features/reservas/comprobantePdf')>()),
  ...pdf,
}))
const { PaginaDetalleSolicitud } = await import('../../../src/features/catalogo/PaginaDetalleSolicitud')

const FUTURO = { starts_at: '2099-01-05T14:00:00Z', ends_at: '2099-01-05T20:00:00Z' }

function montar(s: SolicitudAdmin | null, ruta = '/admin/solicitudes/1') {
  api.leerSolicitud.mockResolvedValue(s)
  return render(
    <MemoryRouter initialEntries={[ruta]}>
      <Routes>
        <Route path="/admin/solicitudes/:id" element={<PaginaDetalleSolicitud />} />
      </Routes>
    </MemoryRouter>,
  )
}

describe('Detalle de solicitud del admin (spec 02b CA-5, CA-6)', () => {
  beforeEach(() => {
    api.leerSolicitud.mockReset()
    api.cambiarEstado.mockReset().mockResolvedValue(undefined)
  })

  it('En espera: datos, frase del admin, Aprobar y Rechazar', async () => {
    montar(
      solicitud(1, {
        ...FUTURO,
        student_note: 'Para el corto de fin de semestre',
        items: [{ id: 9, kind: 'asset', name: 'Sony FX6', unit_label: '2', quantity: 1, image_url: null }],
        items_count: 1,
      }),
    )
    expect(await screen.findByRole('heading', { level: 1, name: 'Solicitud #R-10401' })).toBeInTheDocument()
    expect(screen.getByText('Revisa y aprueba o rechaza.')).toBeInTheDocument()
    // CA-5b: columna Retiro y devolución (14:00Z = 09:00, 20:00Z = 15:00 en Guayaquil).
    expect(screen.getByText('Retiro y devolución')).toBeInTheDocument()
    expect(screen.getByText('Retira 09:00')).toBeInTheDocument()
    expect(screen.getByText('Devuelve 15:00')).toBeInTheDocument()
    expect(screen.getByText('Estudiante 1')).toBeInTheDocument()
    expect(screen.getByText('e1@estud.usfq.edu.ec')).toBeInTheDocument()
    expect(screen.getByText('Para el corto de fin de semestre')).toBeInTheDocument()
    expect(screen.getByText('Sony FX6')).toBeInTheDocument()
    expect(screen.getByText('Unidad: 2')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Aprobar' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Rechazar' })).toBeInTheDocument()
  })

  it('Rechazar pide confirmar; Volver no llama; Sí, rechazar manda la nota interna', async () => {
    montar(solicitud(1, FUTURO))
    await userEvent.type(await screen.findByLabelText('Nota interna'), 'Sin stock real')
    await userEvent.click(screen.getByRole('button', { name: 'Rechazar' }))
    expect(screen.getByRole('alertdialog')).toHaveTextContent('¿Rechazar la solicitud #R-10401?')
    await userEvent.click(screen.getByRole('button', { name: 'Volver' }))
    expect(api.cambiarEstado).not.toHaveBeenCalled()
    await userEvent.click(screen.getByRole('button', { name: 'Rechazar' }))
    api.leerSolicitud.mockResolvedValue(solicitud(1, { ...FUTURO, status: 'declined' }))
    await userEvent.click(screen.getByRole('button', { name: 'Sí, rechazar' }))
    expect(api.cambiarEstado).toHaveBeenCalledWith(1, 'declined', 'Sin stock real')
    expect(await screen.findByText('Rechazada.')).toBeInTheDocument()
  })

  it('Aprobar no pide confirmar y manda la nota', async () => {
    montar(solicitud(1, FUTURO))
    await userEvent.type(await screen.findByLabelText('Nota interna'), 'ok')
    await userEvent.click(screen.getByRole('button', { name: 'Aprobar' }))
    expect(api.cambiarEstado).toHaveBeenCalledWith(1, 'approved', 'ok')
  })

  it('conflicto: marca, explicación y enlace a la otra solicitud', async () => {
    montar(solicitud(1, { ...FUTURO, has_conflict: true, conflicts_with: 7, conflicts_with_code: 10439 }))
    expect(await screen.findByText('Choca con #R-10439, enviada antes. Tiene prioridad la anterior.')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Ver #R-10439' })).toHaveAttribute('href', '/admin/solicitudes/7')
    expect(screen.getByText('Conflicto')).toBeInTheDocument()
  })

  it('Aprobada: Registrar retiro', async () => {
    montar(solicitud(1, { ...FUTURO, status: 'approved' }))
    expect(await screen.findByRole('button', { name: 'Cancelar reserva' })).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Registrar retiro' }))
    expect(api.cambiarEstado).toHaveBeenCalledWith(1, 'in_progress', '')
  })

  it('Atrasada: la devolución avisa del bloqueo antes de registrar', async () => {
    montar(solicitud(1, { status: 'overdue', starts_at: '2026-11-30T14:00:00Z', ends_at: '2026-12-01T20:00:00Z' }))
    await userEvent.click(await screen.findByRole('button', { name: 'Registrar devolución' }))
    expect(api.cambiarEstado).not.toHaveBeenCalled()
    expect(screen.getByRole('alertdialog')).toHaveTextContent('Se bloqueará la cuenta 14 días.')
    await userEvent.click(screen.getByRole('button', { name: 'Registrar y bloquear' }))
    expect(api.cambiarEstado).toHaveBeenCalledWith(1, 'completed', '')
  })

  it('En curso a tiempo: la devolución no pide confirmar', async () => {
    montar(solicitud(1, { ...FUTURO, status: 'in_progress' }))
    await userEvent.click(await screen.findByRole('button', { name: 'Registrar devolución' }))
    expect(api.cambiarEstado).toHaveBeenCalledWith(1, 'completed', '')
  })

  it('Finalizada: sin botones; la nota guardada se ve con su contador', async () => {
    montar(solicitud(1, { status: 'completed', returned_at: '2026-12-01T21:40:00Z', admin_note: 'Todo bien' }))
    expect(await screen.findByText('Devuelto a las 16:40.')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /Aprobar|Rechazar|Registrar/ })).not.toBeInTheDocument()
    expect(screen.getByText('Todo bien')).toBeInTheDocument()
  })

  it('la nota interna muestra su contador y la guardada se precarga', async () => {
    montar(solicitud(1, { ...FUTURO, admin_note: 'abc' }))
    expect(await screen.findByLabelText('Nota interna')).toHaveValue('abc')
    expect(screen.getByText('3/280')).toBeInTheDocument()
    expect(screen.getByText('Solo administradores')).toBeInTheDocument()
  })

  it('invalid_transition: muestra el texto de C y vuelve a cargar', async () => {
    api.cambiarEstado.mockRejectedValue(new ErrorSolicitud('invalid_transition'))
    montar(solicitud(1, FUTURO))
    await userEvent.click(await screen.findByRole('button', { name: 'Aprobar' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('La reserva ya cambió de estado.')
    expect(api.leerSolicitud).toHaveBeenCalledTimes(2)
  })

  it('conflicto al aprobar: la alerta nombra la otra reserva; sin código, la unidad', async () => {
    api.cambiarEstado.mockRejectedValueOnce(new ErrorSolicitud('conflict', 10439))
    montar(solicitud(1, FUTURO))
    await userEvent.click(await screen.findByRole('button', { name: 'Aprobar' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('#R-10439')
    api.cambiarEstado.mockRejectedValueOnce(new ErrorSolicitud('conflict', null))
    await userEvent.click(screen.getByRole('button', { name: 'Aprobar' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('una unidad no está disponible')
  })

  it('id inexistente o inválido: No encontramos esta solicitud', async () => {
    montar(null, '/admin/solicitudes/abc')
    expect(await screen.findByText('No encontramos esta solicitud.')).toBeInTheDocument()
    expect(screen.queryByRole('alert')).toBeNull()
  })

  it('En espera vencida: sin Aprobar, solo Rechazar (C respondería expired)', async () => {
    montar(solicitud(1, { starts_at: '2026-11-01T14:00:00Z', ends_at: '2026-11-01T20:00:00Z' }))
    expect(await screen.findByRole('button', { name: 'Rechazar' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Aprobar' })).not.toBeInTheDocument()
  })

  it('al pasar a otra solicitud no arrastra el error de la anterior', async () => {
    api.cambiarEstado.mockRejectedValue(new ErrorSolicitud('conflict', 10439))
    api.leerSolicitud.mockImplementation(async (id: number) =>
      id === 1 ? solicitud(1, { ...FUTURO, has_conflict: true, conflicts_with: 7, conflicts_with_code: 10439 }) : solicitud(7, FUTURO),
    )
    render(
      <MemoryRouter initialEntries={['/admin/solicitudes/1']}>
        <Routes>
          <Route path="/admin/solicitudes/:id" element={<PaginaDetalleSolicitud />} />
        </Routes>
      </MemoryRouter>,
    )
    await userEvent.click(await screen.findByRole('button', { name: 'Aprobar' }))
    expect(await screen.findByRole('alert')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('link', { name: 'Ver #R-10439' }))
    expect(await screen.findByRole('heading', { level: 1, name: 'Solicitud #R-10407' })).toBeInTheDocument()
    expect(screen.queryByRole('alert')).toBeNull()
  })

  it('Aprobada: el admin descarga el comprobante con los datos del estudiante', async () => {
    pdf.descargarComprobante.mockReset().mockResolvedValue(undefined)
    montar(
      solicitud(1, {
        ...FUTURO,
        status: 'approved',
        approved_at: '2099-01-01T15:00:00Z',
        items: [{ id: 9, kind: 'asset', name: 'Sony FX6', unit_label: '2', quantity: 1, image_url: null }],
        items_count: 1,
      }),
    )
    await userEvent.click(await screen.findByRole('button', { name: 'Comprobante electrónico' }))
    expect(pdf.descargarComprobante).toHaveBeenCalledTimes(1)
    const d = pdf.descargarComprobante.mock.calls[0]![0]
    expect(d.archivo).toBe('reserva-cocoa-R-10401.pdf')
    expect(d.datos).toEqual(
      expect.arrayContaining([
        ['Estudiante', 'Estudiante 1'],
        ['Correo institucional', 'e1@estud.usfq.edu.ec'],
        ['Estado', 'Aprobada'],
      ]),
    )
    expect(d.articulos).toEqual(['Sony FX6 · Unidad: 2'])
  })

  it('si el PDF falla, avisa; En espera no tiene comprobante', async () => {
    pdf.descargarComprobante.mockReset().mockRejectedValue(new Error('x'))
    const { unmount } = montar(solicitud(1, { ...FUTURO, status: 'approved', approved_at: '2099-01-01T15:00:00Z' }))
    await userEvent.click(await screen.findByRole('button', { name: 'Comprobante electrónico' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('No pudimos generar el PDF')
    unmount()
    montar(solicitud(1, FUTURO))
    await screen.findByRole('button', { name: 'Aprobar' })
    expect(screen.queryByRole('button', { name: 'Comprobante electrónico' })).not.toBeInTheDocument()
  })
})

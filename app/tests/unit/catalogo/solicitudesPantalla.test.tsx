import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router'
import '../../../src/i18n'
import { solicitud } from './fixturesSolicitudes'
import { ErrorSolicitud } from '../../../src/features/catalogo/solicitudes'

const api = vi.hoisted(() => ({ listarSolicitudes: vi.fn(), cambiarEstado: vi.fn(), leerSolicitud: vi.fn() }))
vi.mock('../../../src/features/catalogo/solicitudesApi', async (original) => ({
  ...(await original<typeof import('../../../src/features/catalogo/solicitudesApi')>()),
  ...api,
}))
const { PaginaSolicitudes } = await import('../../../src/features/catalogo/PaginaSolicitudes')

const datos = () => [
  solicitud(2),
  solicitud(1),
  solicitud(3, { has_conflict: true, conflicts_with: 1, conflicts_with_code: 10439 }),
  solicitud(4, { status: 'approved' }),
  solicitud(5, { status: 'declined' }),
]

const montar = () =>
  render(
    <MemoryRouter>
      <PaginaSolicitudes />
    </MemoryRouter>,
  )

describe('Solicitudes del administrador (spec 02b CA-1 a CA-3)', () => {
    beforeEach(() => {
    // Reloj fijo: los datos de prueba son del 9 dic; sin esto, después de esa fecha salen como vencidos.
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date('2026-12-01T15:00:00Z'))
    api.listarSolicitudes.mockReset().mockResolvedValue(datos())
    api.cambiarEstado.mockReset().mockResolvedValue(undefined)
  })

  afterEach(() => {
    vi.useRealTimers()
  })
  

  it('pestañas con su número; Por revisar primero, la más antigua arriba', async () => {
    montar()
    const porRevisar = await screen.findByRole('button', { name: 'Por revisar (3)' })
    expect(porRevisar).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByRole('button', { name: 'Aprobadas (1)' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Historial (1)' })).toBeInTheDocument()
    const codigos = screen.getAllByRole('listitem').map((li) => within(li).getByText(/^#R-/).textContent)
    expect(codigos).toEqual(['#R-10401', '#R-10402', '#R-10403'])
    expect(screen.getAllByText(/· 2 artículos$/).length).toBe(3)
  })

  it('sin conflicto tiene Aprobar; con conflicto muestra la marca y no tiene el atajo', async () => {
    montar()
    const conConflicto = (await screen.findByText('#R-10403')).closest('li')!
    expect(within(conConflicto).getByText('Conflicto')).toBeInTheDocument()
    expect(within(conConflicto).getByText(/Choca con #R-10439/)).toBeInTheDocument()
    expect(within(conConflicto).queryByRole('button', { name: 'Aprobar' })).not.toBeInTheDocument()
    const sinConflicto = screen.getByText('#R-10401').closest('li')!
    expect(within(sinConflicto).getByRole('button', { name: 'Aprobar' })).toBeInTheDocument()
    expect(within(sinConflicto).getByRole('link')).toHaveAttribute('href', '/admin/solicitudes/1')
  })

  it('Aprobar: una sola llamada aunque se toque dos veces, recarga y avisa', async () => {
    let soltar: () => void = () => {}
    api.cambiarEstado.mockImplementation(() => new Promise<void>((r) => (soltar = r)))
    montar()
    const fila = (await screen.findByText('#R-10401')).closest('li')!
    const boton = within(fila).getByRole('button', { name: 'Aprobar' })
    await userEvent.click(boton)
    await userEvent.click(boton)
    expect(api.cambiarEstado).toHaveBeenCalledTimes(1)
    expect(api.cambiarEstado).toHaveBeenCalledWith(1, 'approved')
    api.listarSolicitudes.mockResolvedValue([solicitud(1, { status: 'approved' })])
    soltar()
    expect(await screen.findByText('Solicitud aprobada.')).toBeInTheDocument()
    expect(await screen.findByRole('button', { name: 'Aprobadas (1)' })).toBeInTheDocument()
  })

  it('si la base impide aprobar por un choque, la alerta nombra la otra reserva', async () => {
    api.cambiarEstado.mockRejectedValue(new ErrorSolicitud('conflict', 10439))
    montar()
    const fila = (await screen.findByText('#R-10401')).closest('li')!
    await userEvent.click(within(fila).getByRole('button', { name: 'Aprobar' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('#R-10439')
  })

  it('Historial y vacío', async () => {
    montar()
    await userEvent.click(await screen.findByRole('button', { name: 'Historial (1)' }))
    expect(screen.getByText('#R-10405')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Aprobadas (1)' }))
    expect(screen.queryByRole('button', { name: 'Aprobar' })).not.toBeInTheDocument()
  })

  it('lista vacía y error con Reintentar', async () => {
    api.listarSolicitudes.mockResolvedValue([])
    const { unmount } = montar()
    expect(await screen.findByText('No hay solicitudes por revisar.')).toBeInTheDocument()
    unmount()
    api.listarSolicitudes.mockRejectedValue(new Error('red'))
    montar()
    expect(await screen.findByRole('button', { name: 'Reintentar' })).toBeInTheDocument()
  })

  it('una En espera vencida no tiene el atajo de Aprobar', async () => {
    api.listarSolicitudes.mockResolvedValue([solicitud(1, { starts_at: '2026-11-01T14:00:00Z', ends_at: '2026-11-01T20:00:00Z' })])
    montar()
    expect(await screen.findByText('#R-10401')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Aprobar' })).not.toBeInTheDocument()
  })
})

describe('Solicitudes en la compu: lista y detalle lado a lado (spec 02b CA-9)', () => {
  const compu = (ruta = '/admin/solicitudes') =>
    render(
      <MemoryRouter initialEntries={[ruta]}>
        <Routes>
          <Route path="/admin/solicitudes/:id?" element={<PaginaSolicitudes />} />
        </Routes>
      </MemoryRouter>,
    )

  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date('2026-12-01T15:00:00Z'))
    vi.stubGlobal('matchMedia', (q: string) => ({
      matches: q.includes('1024'),
      media: q,
      addEventListener: () => {},
      removeEventListener: () => {},
    }))
    api.listarSolicitudes.mockReset().mockResolvedValue(datos())
    api.leerSolicitud.mockReset().mockImplementation(async (id: number) => datos().find((x) => x.id === id) ?? null)
    api.cambiarEstado.mockReset().mockResolvedValue(undefined)
  })

  afterEach(() => {
    vi.useRealTimers()
    vi.unstubAllGlobals()
  })

  it('sin una elegida abre la primera de la pestaña, marcada', async () => {
    compu()
    expect(await screen.findByRole('heading', { level: 2, name: 'Solicitud #R-10401' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /#R-10401/ })).toHaveAttribute('aria-current', 'true')
    expect(screen.getByRole('link', { name: /#R-10402/ })).not.toHaveAttribute('aria-current')
    // El Aprobar rápido no va en las tarjetas: está en el detalle.
    expect(screen.getAllByRole('button', { name: 'Aprobar' })).toHaveLength(1)
  })

  it('tocar otra tarjeta cambia el detalle sin perder la pestaña', async () => {
    compu()
    await userEvent.click(await screen.findByRole('button', { name: 'Aprobadas (1)' }))
    expect(await screen.findByRole('heading', { level: 2, name: 'Solicitud #R-10404' })).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Por revisar (3)' }))
    await userEvent.click(screen.getByText('#R-10402'))
    expect(await screen.findByRole('heading', { level: 2, name: 'Solicitud #R-10402' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Por revisar (3)' })).toHaveAttribute('aria-pressed', 'true')
    expect(api.listarSolicitudes).toHaveBeenCalledTimes(1)
  })

  it('si la dirección trae una solicitud, se abre su pestaña', async () => {
    compu('/admin/solicitudes/5')
    expect(await screen.findByRole('heading', { level: 2, name: 'Solicitud #R-10405' })).toBeInTheDocument()
    expect(await screen.findByRole('button', { name: 'Historial (1)' })).toHaveAttribute('aria-pressed', 'true')
  })

  it('una acción en el detalle recarga la lista', async () => {
    compu()
    await screen.findByRole('heading', { level: 2, name: 'Solicitud #R-10401' })
    await userEvent.click(screen.getByRole('button', { name: 'Aprobar' }))
    expect(api.cambiarEstado).toHaveBeenCalledWith(1, 'approved', '')
    await vi.waitFor(() => expect(api.listarSolicitudes).toHaveBeenCalledTimes(2))
  })
})

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import i18n from '../../../src/i18n'
import { solicitudHoy } from './fixturesSolicitudes'

const api = vi.hoisted(() => ({ listarHoy: vi.fn(), contarPorRevisar: vi.fn(), cambiarEstado: vi.fn() }))
vi.mock('../../../src/features/catalogo/solicitudesApi', async (original) => ({
  ...(await original<typeof import('../../../src/features/catalogo/solicitudesApi')>()),
  ...api,
}))
const { PaginaHoy } = await import('../../../src/features/catalogo/PaginaHoy')

const montar = () =>
  render(
    <MemoryRouter>
      <PaginaHoy />
    </MemoryRouter>,
  )

const filaDe = (codigo: string) => screen.getByText(codigo).closest('li')!

describe('Hoy del administrador (spec 02b CA-4 y CA-8)', () => {
  beforeEach(() => {
    // 15:00Z = 10:00 en Guayaquil, miércoles 2 de diciembre de 2026.
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date('2026-12-02T15:00:00Z'))
    api.listarHoy.mockReset().mockResolvedValue([
      // 14:00Z = 09:00; 20:00Z = 15:00
      solicitudHoy(1, { status: 'approved', picks_up_today: true, starts_at: '2026-12-02T14:00:00Z' }),
      solicitudHoy(2, { status: 'in_progress', returns_today: true, ends_at: '2026-12-02T20:00:00Z' }),
      solicitudHoy(3, { status: 'overdue', ends_at: '2026-12-01T20:00:00Z' }),
      solicitudHoy(4, { status: 'completed', returns_today: true }),
    ])
    api.contarPorRevisar.mockReset().mockResolvedValue(2)
    api.cambiarEstado.mockReset().mockResolvedValue(undefined)
  })
  afterEach(async () => {
    vi.useRealTimers()
    await i18n.changeLanguage('es')
  })

  it('título, fecha completa y contadores; Por revisar es el único enlace', async () => {
    montar()
    expect(await screen.findByRole('heading', { level: 1, name: 'Hoy' })).toBeInTheDocument()
    expect(screen.getByText('miércoles 2 de diciembre de 2026')).toBeInTheDocument()
    const contadores = await screen.findByRole('list', { name: 'Resumen de hoy' })
    const valor = (nombre: string) => within(contadores).getByText(nombre).closest('li')!.textContent
    await waitFor(() => expect(valor('Por revisar')).toContain('2'))
    expect(valor('Retiros')).toContain('1')
    expect(valor('Devoluciones')).toContain('2')
    expect(valor('Atrasadas')).toContain('1')
    expect(within(contadores).getByRole('link', { name: /Por revisar/ })).toHaveAttribute('href', '/admin/solicitudes')
    expect(within(contadores).getAllByRole('link')).toHaveLength(1)
  })

  it('dos paneles con su número; lo terminado no aparece', async () => {
    montar()
    const retiros = (await screen.findByRole('heading', { level: 2, name: 'Retiros' })).closest('section')!
    expect(within(retiros).getByText('1 reserva')).toBeInTheDocument()
    const devoluciones = screen.getByRole('heading', { level: 2, name: 'Devoluciones' }).closest('section')!
    expect(within(devoluciones).getByText('2 reservas')).toBeInTheDocument()
    expect(within(devoluciones).getAllByRole('listitem').map((li) => li.textContent)).toEqual([
      expect.stringContaining('#R-10403'),
      expect.stringContaining('#R-10402'),
    ])
    expect(screen.queryByText('#R-10404')).not.toBeInTheDocument()
  })

  it('cada fila: hora, código, estado, estudiante y artículos; abre el detalle', async () => {
    montar()
    await screen.findByText('#R-10401')
    const retiro = filaDe('#R-10401')
    const enlace = within(retiro).getByRole('link')
    expect(enlace).toHaveAttribute('href', '/admin/solicitudes/1')
    expect(enlace).toHaveTextContent('09:00')
    expect(enlace).toHaveTextContent('Aprobada')
    expect(enlace).toHaveTextContent('Estudiante 1 · 2 artículos')
    expect(within(filaDe('#R-10402')).getByRole('link')).toHaveTextContent('15:00')
    // La atrasada es de ayer: lleva la fecha además de la hora.
    expect(within(filaDe('#R-10403')).getByRole('link')).toHaveTextContent('mar 1 dic 15:00')
  })

  it('un panel vacío dice que no hay nada', async () => {
    api.listarHoy.mockResolvedValue([solicitudHoy(3, { status: 'overdue', ends_at: '2026-12-01T20:00:00Z' })])
    montar()
    expect(await screen.findByText('No hay retiros hoy.')).toBeInTheDocument()
    api.listarHoy.mockResolvedValue([])
  })

  it('sin devoluciones, su panel lo dice', async () => {
    api.listarHoy.mockResolvedValue([])
    montar()
    expect(await screen.findByText('No hay devoluciones hoy.')).toBeInTheDocument()
    expect(screen.getByText('No hay retiros hoy.')).toBeInTheDocument()
  })

  it('si falla el conteo de Por revisar, muestra — y el resto se ve', async () => {
    api.contarPorRevisar.mockRejectedValue(new Error('red'))
    montar()
    await screen.findByText('#R-10401')
    const porRevisar = screen.getByRole('link', { name: /Por revisar/ })
    await waitFor(() => expect(porRevisar).toHaveTextContent('—'))
  })

  it('error de carga con Reintentar', async () => {
    api.listarHoy.mockRejectedValue(new Error('red'))
    montar()
    expect(await screen.findByRole('button', { name: 'Reintentar' })).toBeInTheDocument()
  })

  it('en inglés no queda español', async () => {
    await i18n.changeLanguage('en')
    montar()
    expect(await screen.findByRole('heading', { level: 2, name: 'Pickups' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 2, name: 'Returns' })).toBeInTheDocument()
    expect(screen.getByText('Wednesday, December 2, 2026')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /To review/ })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Register pickup' })).toBeInTheDocument()
  })

  it('Registrar retiro: fuera del enlace, una sola vez, aviso, recarga y foco al título', async () => {
    const usuario = userEvent.setup()
    let terminar!: () => void
    api.cambiarEstado.mockReturnValue(new Promise<void>((r) => (terminar = r)))
    montar()
    await screen.findByText('#R-10401')
    const fila = filaDe('#R-10401')
    expect(within(within(fila).getByRole('link')).queryByRole('button')).toBeNull()
    const boton = within(fila).getByRole('button', { name: 'Registrar retiro' })
    await usuario.click(boton)
    await usuario.click(boton)
    terminar()
    expect(await screen.findByRole('status')).toHaveTextContent('Listo. La solicitud quedó En curso.')
    expect(api.cambiarEstado).toHaveBeenCalledTimes(1)
    expect(api.cambiarEstado).toHaveBeenCalledWith(1, 'in_progress')
    expect(api.listarHoy).toHaveBeenCalledTimes(2)
    await waitFor(() => expect(screen.getByRole('heading', { level: 1 })).toHaveFocus())
  })

  it('devolución atrasada: avisa el bloqueo y confirma en la fila', async () => {
    const usuario = userEvent.setup()
    montar()
    await screen.findByText('#R-10403')
    const fila = filaDe('#R-10403')
    expect(fila).toHaveTextContent('Atrasada 19 h. Al registrar la devolución se bloquea la cuenta 14 días.')
    await usuario.click(within(fila).getByRole('button', { name: 'Registrar devolución' }))
    expect(api.cambiarEstado).not.toHaveBeenCalled()
    await usuario.click(within(fila).getByRole('button', { name: 'Registrar y bloquear' }))
    expect(api.cambiarEstado).toHaveBeenCalledWith(3, 'completed')
  })

  it('Volver no guarda y devuelve el foco al botón', async () => {
    const usuario = userEvent.setup()
    montar()
    await screen.findByText('#R-10403')
    const fila = filaDe('#R-10403')
    await usuario.click(within(fila).getByRole('button', { name: 'Registrar devolución' }))
    await usuario.click(within(fila).getByRole('button', { name: 'Volver' }))
    expect(api.cambiarEstado).not.toHaveBeenCalled()
    await waitFor(() => expect(within(fila).getByRole('button', { name: 'Registrar devolución' })).toHaveFocus())
  })

  it('la devolución a tiempo se registra sin confirmar', async () => {
    const usuario = userEvent.setup()
    montar()
    await screen.findByText('#R-10402')
    await usuario.click(within(filaDe('#R-10402')).getByRole('button', { name: 'Registrar devolución' }))
    expect(api.cambiarEstado).toHaveBeenCalledWith(2, 'completed')
  })

  it('otro admin ya la cambió: error en la fila y se recarga', async () => {
    const usuario = userEvent.setup()
    api.cambiarEstado.mockRejectedValue({ message: 'reservas.invalid_transition' })
    montar()
    await screen.findByText('#R-10401')
    await usuario.click(within(filaDe('#R-10401')).getByRole('button', { name: 'Registrar retiro' }))
    await waitFor(() => expect(api.listarHoy).toHaveBeenCalledTimes(2))
    expect(within(filaDe('#R-10401')).getByRole('alert')).toBeInTheDocument()
  })

  it('un error en una fila no bloquea las otras', async () => {
    const usuario = userEvent.setup()
    api.cambiarEstado.mockRejectedValueOnce({ message: 'boom' })
    montar()
    await screen.findByText('#R-10401')
    await usuario.click(within(filaDe('#R-10401')).getByRole('button', { name: 'Registrar retiro' }))
    expect(await within(filaDe('#R-10401')).findByRole('alert')).toBeInTheDocument()
    expect(within(filaDe('#R-10402')).getByRole('button', { name: 'Registrar devolución' })).toBeEnabled()
  })
})

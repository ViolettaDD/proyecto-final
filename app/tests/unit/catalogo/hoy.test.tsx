import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import '../../../src/i18n'
import { solicitudHoy } from './fixturesSolicitudes'

const api = vi.hoisted(() => ({ listarHoy: vi.fn() }))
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

describe('Hoy del administrador (spec 02b CA-4)', () => {
  beforeEach(() => {
    api.listarHoy.mockReset().mockResolvedValue([
      // 14:00Z = 09:00 en Guayaquil; 20:00Z = 15:00
      solicitudHoy(1, { status: 'approved', picks_up_today: true, starts_at: '2026-12-02T14:00:00Z' }),
      solicitudHoy(2, { status: 'in_progress', returns_today: true, ends_at: '2026-12-02T20:00:00Z' }),
      solicitudHoy(3, { status: 'overdue', ends_at: '2026-12-01T20:00:00Z' }),
      solicitudHoy(4, { status: 'completed', returns_today: true }),
    ])
  })

  it('tres grupos en orden, con su número, y lo terminado no aparece', async () => {
    montar()
    const titulos = (await screen.findAllByRole('heading', { level: 2 })).map((h) => h.textContent)
    expect(titulos).toEqual(['Atrasadas (1)', 'Retiros de hoy (1)', 'Devoluciones de hoy (1)'])
    expect(screen.queryByText('#R-10404')).not.toBeInTheDocument()
  })

  it('cada tarjeta dice la hora que importa (Guayaquil) y abre el detalle', async () => {
    montar()
    const retiro = (await screen.findByText('#R-10401')).closest('li')!
    expect(within(retiro).getByText('Retiro 09:00')).toBeInTheDocument()
    expect(within(retiro).getByRole('link')).toHaveAttribute('href', '/admin/solicitudes/1')
    const devolucion = screen.getByText('#R-10402').closest('li')!
    expect(within(devolucion).getByText('Devolución 15:00')).toBeInTheDocument()
  })

  it('un grupo vacío no se muestra; sin nada, mensaje de día libre', async () => {
    api.listarHoy.mockResolvedValue([solicitudHoy(3, { status: 'overdue' })])
    const { unmount } = montar()
    expect(await screen.findByRole('heading', { level: 2, name: 'Atrasadas (1)' })).toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: /Retiros de hoy/ })).not.toBeInTheDocument()
    unmount()
    api.listarHoy.mockResolvedValue([])
    montar()
    expect(await screen.findByText('Hoy no hay retiros ni devoluciones.')).toBeInTheDocument()
  })

  it('error de carga con Reintentar', async () => {
    api.listarHoy.mockRejectedValue(new Error('red'))
    montar()
    expect(await screen.findByRole('button', { name: 'Reintentar' })).toBeInTheDocument()
  })
})

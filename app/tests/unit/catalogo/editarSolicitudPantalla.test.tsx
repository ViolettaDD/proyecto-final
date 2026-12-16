import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router'
import i18n from '../../../src/i18n'
import { ErrorEdicion } from '../../../src/features/catalogo/editarSolicitud'
import type { SolicitudAdmin } from '../../../src/features/catalogo/solicitudes'
import { solicitud } from './fixturesSolicitudes'

const api = vi.hoisted(() => ({
  leerSolicitud: vi.fn(),
  cambiarArticulos: vi.fn(),
  buscarParaAgregar: vi.fn(),
  leerLotes: vi.fn(),
  cambiarEstado: vi.fn(),
}))
const catalogo = vi.hoisted(() => ({ cargarEquipo: vi.fn() }))
vi.mock('../../../src/features/catalogo/solicitudesApi', async (original) => ({
  ...(await original<typeof import('../../../src/features/catalogo/solicitudesApi')>()),
  ...api,
}))
vi.mock('../../../src/features/catalogo/api', async (original) => ({
  ...(await original<typeof import('../../../src/features/catalogo/api')>()),
  ...catalogo,
}))
const { PaginaEditarSolicitud } = await import('../../../src/features/catalogo/PaginaEditarSolicitud')
const { PaginaDetalleSolicitud } = await import('../../../src/features/catalogo/PaginaDetalleSolicitud')

// Fechas fijas y lejanas: nada depende del día de hoy.
const FRANJA = { starts_at: '2099-01-05T15:00:00Z', ends_at: '2099-01-05T17:00:00Z' }
const ITEMS = [
  { id: 1, kind: 'asset', asset_id: 11, stock_item_id: null, kit_id: null, name: 'Cámara Sony FX6', unit_label: '1', quantity: 1, image_url: null },
  { id: 2, kind: 'stock_item', asset_id: null, stock_item_id: 21, kit_id: null, name: 'Trípode', unit_label: null, quantity: 1, image_url: null },
]
const base = (extra: Partial<SolicitudAdmin> = {}) => solicitud(1, { ...FRANJA, items: ITEMS, items_count: 2, ...extra })

function Destino() {
  const estado = useLocation().state as { avisoClave?: string } | null
  return <p>destino {estado?.avisoClave}</p>
}

function montar(s: SolicitudAdmin | null) {
  api.leerSolicitud.mockResolvedValue(s)
  return render(
    <MemoryRouter initialEntries={['/admin/solicitudes/1/editar']}>
      <Routes>
        <Route path="/admin/solicitudes/:id/editar" element={<PaginaEditarSolicitud />} />
        <Route path="/admin/solicitudes/:id" element={<Destino />} />
      </Routes>
    </MemoryRouter>,
  )
}

beforeEach(() => {
  for (const f of Object.values(api)) f.mockReset()
  catalogo.cargarEquipo.mockReset()
  api.leerLotes.mockResolvedValue([{ id: 21, product_id: 2, quantity: 5 }])
  api.buscarParaAgregar.mockImplementation((_f: unknown, texto: string | null) =>
    Promise.resolve(
      texto
        ? [
            { kind: 'product', item_id: 1, name: 'Cámara Sony FX6', free_units: 1, units: [{ asset_id: 11, status: 'occupied' }, { asset_id: 12, status: 'available' }] },
            { kind: 'space', item_id: 5, name: 'Sala H104', free_units: 1, units: null },
          ]
        : [{ kind: 'product', item_id: 2, name: 'Trípode', free_units: 2, units: [] }],
    ),
  )
  catalogo.cargarEquipo.mockResolvedValue({
    equipo: { id: 1, name: 'Cámara Sony FX6' },
    unidades: [
      { id: 11, name: 'FX6 #1', status: 'available' },
      { id: 12, name: 'FX6 #2', status: 'available' },
    ],
    stock: null,
  })
  api.cambiarArticulos.mockResolvedValue(undefined)
})
afterEach(async () => {
  await i18n.changeLanguage('es')
})

describe('Editar artículos de una solicitud (spec 02c)', () => {
  it('quita, cambia la cantidad y agrega una unidad; guarda una sola vez y vuelve con el aviso (CA-1, CA-8)', async () => {
    const usuario = userEvent.setup()
    let terminar: () => void = () => {}
    api.cambiarArticulos.mockImplementation(() => new Promise<void>((r) => (terminar = r)))
    montar(base())
    expect(await screen.findByRole('heading', { level: 1, name: 'Editar artículos de #R-10401' })).toBeInTheDocument()
    expect(screen.getByText('Estudiante 1')).toBeInTheDocument()

    // Cantidad del trípode: hasta lo libre (2 en esta franja).
    const tripode = screen.getByRole('listitem', { name: 'Trípode' })
    await usuario.click(within(tripode).getByRole('button', { name: 'Agregar uno' }))
    expect(within(tripode).getByRole('button', { name: 'Agregar uno' })).toBeDisabled()

    // Quitar la FX6 #1 y agregar la FX6 #2 desde el buscador.
    await usuario.click(screen.getByRole('button', { name: 'Quitar Cámara Sony FX6' }))
    await usuario.type(screen.getByRole('searchbox', { name: 'Buscar equipo, kit o espacio' }), 'fx6')
    await usuario.click(screen.getByRole('button', { name: 'Buscar' }))
    await usuario.click(await screen.findByRole('button', { name: /Cámara Sony FX6/ }))
    const cuadros = await screen.findByRole('group', { name: 'Selecciona una unidad' })
    expect(within(cuadros).getByRole('button', { name: /unidad 1/ })).toBeDisabled() // ocupada en la franja
    await usuario.click(within(cuadros).getByRole('button', { name: /unidad 2/ }))
    await usuario.click(screen.getByRole('button', { name: 'Agregar a la solicitud' }))
    expect(screen.getByRole('listitem', { name: 'Cámara Sony FX6' })).toHaveTextContent('Unidad: 2')

    const guardar = screen.getByRole('button', { name: 'Guardar cambios' })
    await usuario.click(guardar)
    await usuario.click(screen.getByRole('button', { name: /Guardando/ }))
    expect(api.cambiarArticulos).toHaveBeenCalledTimes(1)
    // Mientras guarda, la lista y el buscador no se pueden tocar.
    expect(screen.getByRole('searchbox', { name: 'Buscar equipo, kit o espacio' })).toBeDisabled()
    expect(within(tripode).getByRole('button', { name: 'Quitar uno' })).toBeDisabled()
    expect(api.cambiarArticulos).toHaveBeenCalledWith(1, [
      { kind: 'stock_item', id: 21, quantity: 2 },
      { kind: 'asset', id: 12, quantity: 1 },
    ])
    await act(async () => terminar())
    expect(await screen.findByText('destino catalogo:admin.editar.actualizado')).toBeInTheDocument()
  })

  it('agrega un espacio directo', async () => {
    const usuario = userEvent.setup()
    montar(base())
    await usuario.type(await screen.findByRole('searchbox', { name: 'Buscar equipo, kit o espacio' }), 'sala')
    await usuario.click(screen.getByRole('button', { name: 'Buscar' }))
    await usuario.click(await screen.findByRole('button', { name: /Sala H104/ }))
    expect(screen.getByRole('listitem', { name: 'Sala H104' })).toBeInTheDocument()
  })

  it('sin artículos no deja guardar y explica por qué (CA-4)', async () => {
    const usuario = userEvent.setup()
    montar(base())
    await usuario.click(await screen.findByRole('button', { name: 'Quitar Cámara Sony FX6' }))
    await usuario.click(screen.getByRole('button', { name: 'Quitar Trípode' }))
    const guardar = screen.getByRole('button', { name: 'Guardar cambios' })
    expect(guardar).toBeDisabled()
    expect(guardar).toHaveAccessibleDescription(
      'Tiene que quedar al menos un artículo. Para quitarlo todo, rechaza o cancela la solicitud.',
    )
  })

  it('si la base dice unavailable, marca los artículos del detalle (CA-2)', async () => {
    const usuario = userEvent.setup()
    api.cambiarArticulos.mockRejectedValue(new ErrorEdicion('unavailable', [{ kind: 'stock_item', id: 21, reason: 'insufficient' }]))
    montar(base({ status: 'approved' }))
    const tripode = await screen.findByRole('listitem', { name: 'Trípode' })
    await usuario.click(within(tripode).getByRole('button', { name: 'Agregar uno' }))
    await usuario.click(screen.getByRole('button', { name: 'Guardar cambios' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('Algunos artículos no están libres en esta franja.')
    expect(within(tripode).getByText('No hay suficientes en esta franja')).toBeInTheDocument()
    expect(screen.queryByText(/^destino/)).not.toBeInTheDocument()
  })

  it('sin permiso o sin red: mensaje claro y los cambios se quedan (CA-5)', async () => {
    const usuario = userEvent.setup()
    api.cambiarArticulos.mockRejectedValue(new ErrorEdicion('not_allowed'))
    montar(base())
    await usuario.click(await screen.findByRole('button', { name: 'Quitar Trípode' }))
    await usuario.click(screen.getByRole('button', { name: 'Guardar cambios' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('Revisa que entraste con una cuenta de administrador.')
    expect(screen.queryByRole('listitem', { name: 'Trípode' })).not.toBeInTheDocument()
    // El mensaje sigue el idioma (RN-34).
    await act(async () => {
      await i18n.changeLanguage('en')
    })
    expect(screen.getByRole('alert')).toHaveTextContent('Check that you logged in with an administrator account.')
  })

  it('Descartar vuelve sin llamar a la base (CA-6)', async () => {
    const usuario = userEvent.setup()
    montar(base())
    await usuario.click(await screen.findByRole('button', { name: 'Quitar Trípode' }))
    await usuario.click(screen.getByRole('button', { name: 'Descartar' }))
    expect(await screen.findByText(/^destino/)).toBeInTheDocument()
    expect(api.cambiarArticulos).not.toHaveBeenCalled()
  })

  it('una solicitud que no está En espera ni Aprobada no se puede editar (CA-3)', async () => {
    montar(base({ status: 'completed' }))
    expect(await screen.findByText(/Esta solicitud ya no se puede editar/)).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Guardar cambios' })).not.toBeInTheDocument()
  })

  it('si falla la carga, error con Reintentar', async () => {
    api.leerSolicitud.mockRejectedValueOnce(new Error('sin red'))
    render(
      <MemoryRouter initialEntries={['/admin/solicitudes/1/editar']}>
        <Routes>
          <Route path="/admin/solicitudes/:id/editar" element={<PaginaEditarSolicitud />} />
        </Routes>
      </MemoryRouter>,
    )
    expect(await screen.findByRole('button', { name: 'Reintentar' })).toBeInTheDocument()
  })

  it('en inglés no queda nada en español (CA-7)', async () => {
    await i18n.changeLanguage('en')
    montar(base())
    expect(await screen.findByRole('heading', { level: 1, name: 'Edit items of #R-10401' })).toBeInTheDocument()
    const texto = document.body.textContent ?? ''
    for (const palabra of ['Editar', 'Quitar', 'Guardar', 'Descartar', 'Agregar', 'Buscar', 'Fecha de uso']) {
      expect(texto).not.toContain(palabra)
    }
  })
})

describe('Botón "Editar artículos" en el detalle', () => {
  function montarDetalle(s: SolicitudAdmin) {
    api.leerSolicitud.mockResolvedValue(s)
    return render(
      <MemoryRouter initialEntries={['/admin/solicitudes/1']}>
        <Routes>
          <Route path="/admin/solicitudes/:id" element={<PaginaDetalleSolicitud />} />
        </Routes>
      </MemoryRouter>,
    )
  }

  it.each(['pending', 'approved'] as const)('sale en %s', async (status) => {
    montarDetalle(base({ status }))
    expect(await screen.findByRole('link', { name: 'Editar artículos' })).toHaveAttribute('href', '/admin/solicitudes/1/editar')
  })

  it.each(['declined', 'cancelled', 'in_progress', 'completed'] as const)('no sale en %s', async (status) => {
    montarDetalle(base({ status }))
    await screen.findByRole('heading', { level: 1 })
    expect(screen.queryByRole('link', { name: 'Editar artículos' })).not.toBeInTheDocument()
  })

  it('muestra el aviso que trae al volver de editar', async () => {
    api.leerSolicitud.mockResolvedValue(base())
    render(
      <MemoryRouter initialEntries={[{ pathname: '/admin/solicitudes/1', state: { avisoClave: 'catalogo:admin.editar.actualizado' } }]}>
        <Routes>
          <Route path="/admin/solicitudes/:id" element={<PaginaDetalleSolicitud />} />
        </Routes>
      </MemoryRouter>,
    )
    expect(await screen.findByRole('status')).toHaveTextContent('Artículos actualizados')
  })
})

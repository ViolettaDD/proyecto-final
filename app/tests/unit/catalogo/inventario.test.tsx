import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import i18n from '../../../src/i18n'

const api = vi.hoisted(() => ({ cargarInventario: vi.fn(), cambiarEstadoUnidad: vi.fn() }))
vi.mock('../../../src/features/catalogo/inventarioApi', async (original) => ({
  ...(await original<typeof import('../../../src/features/catalogo/inventarioApi')>()),
  ...api,
}))

const { PaginaInventario } = await import('../../../src/features/catalogo/PaginaInventario')
const { SinPermisoError } = await import('../../../src/features/catalogo/inventarioApi')

const inventario = () => [
  {
    id: 1,
    name: 'Cámara Sony FX6',
    category: 'Cámaras',
    unidades: [
      { id: 7, name: 'Sony FX6 #1', serial_number: 'SN-7', status: 'available' as const },
      { id: 8, name: 'Sony FX6 #2', serial_number: null, status: 'maintenance' as const },
      { id: 9, name: 'Sony FX6 #3', serial_number: null, status: 'damaged' as const },
    ],
    stock: 0,
  },
  { id: 2, name: 'Trípode Manfrotto', category: 'Trípodes', unidades: [], stock: 4 },
]

function montar() {
  return render(
    <MemoryRouter>
      <PaginaInventario />
    </MemoryRouter>,
  )
}

/** Toca la fila del equipo y devuelve su detalle (en el celular ocupa la pantalla). */
async function abrir(usuario: ReturnType<typeof userEvent.setup>, nombre: string) {
  await usuario.click(within(await screen.findByRole('listitem', { name: nombre })).getByRole('link'))
  return screen.getByRole('region', { name: nombre })
}

describe('Inventario del administrador (CA-16 a CA-19)', () => {
  beforeEach(() => {
    api.cargarInventario.mockReset().mockResolvedValue(inventario())
    api.cambiarEstadoUnidad.mockReset().mockResolvedValue(undefined)
  })
  afterEach(async () => {
    await i18n.changeLanguage('es')
  })

  it('lista los equipos con su contador (CA-16, D-31)', async () => {
    montar()
    expect(await screen.findByRole('heading', { level: 1, name: 'Inventario' })).toBeInTheDocument()
    const fx6 = screen.getByRole('listitem', { name: 'Cámara Sony FX6' })
    // Dañado no cuenta en el total (sale del catálogo, RN-24).
    expect(within(fx6).getByText('Total 2 · Disponibles 1 · En mantenimiento 1')).toBeInTheDocument()
    const tripode = screen.getByRole('listitem', { name: 'Trípode Manfrotto' })
    expect(within(tripode).getByText('Total 4 · Disponibles 4 · En mantenimiento 0')).toBeInTheDocument()
    expect(within(tripode).queryByRole('button', { name: /Ver unidades/ })).not.toBeInTheDocument()
  })

  it('ver unidades y pasar una a Mantenimiento sin confirmar (CA-16)', async () => {
    const usuario = userEvent.setup()
    montar()
    const fx6 = await abrir(usuario, 'Cámara Sony FX6')
    const u1 = within(fx6).getByRole('group', { name: 'Unidad 1' })
    expect(within(u1).getByText('SN-7')).toBeInTheDocument()
    expect(within(u1).getByText('Disponible', { selector: '[data-estado]' })).toBeInTheDocument()
    expect(within(within(fx6).getByRole('group', { name: 'Unidad 3' })).getByText('Dañado', { selector: '[data-estado]' })).toBeInTheDocument()
    await usuario.selectOptions(within(u1).getByLabelText('Estado'), 'maintenance')
    expect(api.cambiarEstadoUnidad).toHaveBeenCalledWith(7, 'maintenance')
    expect(await within(u1).findByText('Mantenimiento', { selector: '[data-estado]' })).toBeInTheDocument()
    expect(within(fx6).getByText('Total 2 · Disponibles 0 · En mantenimiento 2')).toBeInTheDocument()
  })

  it('Dañado o Extraviado pide confirmar; cancelar no guarda (CA-17, RN-24, RN-38)', async () => {
    const usuario = userEvent.setup()
    montar()
    const fx6 = await abrir(usuario, 'Cámara Sony FX6')
    const u1 = within(fx6).getByRole('group', { name: 'Unidad 1' })
    await usuario.selectOptions(within(u1).getByLabelText('Estado'), 'lost')
    const dialogo = within(u1).getByRole('dialog')
    expect(dialogo).toHaveTextContent('¿Marcar la unidad 1 como Extraviado? La unidad saldrá del catálogo.')
    await usuario.click(within(dialogo).getByRole('button', { name: 'Cancelar' }))
    expect(api.cambiarEstadoUnidad).not.toHaveBeenCalled()
    expect(within(u1).getByLabelText('Estado')).toHaveValue('available')

    await usuario.selectOptions(within(u1).getByLabelText('Estado'), 'damaged')
    const siMarcar = within(within(u1).getByRole('dialog')).getByRole('button', { name: 'Sí, marcar' })
    // DESIGN.md §7: el botón de peligro lleva un ícono de equis, escondido del lector de pantalla.
    expect(siMarcar.querySelector('svg[aria-hidden="true"]')).not.toBeNull()
    await usuario.click(siMarcar)
    expect(api.cambiarEstadoUnidad).toHaveBeenCalledWith(7, 'damaged')
    expect(await within(u1).findByText('Dañado', { selector: '[data-estado]' })).toBeInTheDocument()
    expect(within(fx6).getByText('Total 1 · Disponibles 0 · En mantenimiento 1')).toBeInTheDocument()
  })

  it('mientras guarda no deja tocar dos veces ni cancelar, y muestra el valor elegido (DESIGN.md §7)', async () => {
    const usuario = userEvent.setup()
    let terminar: () => void = () => {}
    api.cambiarEstadoUnidad.mockImplementation(() => new Promise<void>((r) => (terminar = r)))
    montar()
    const fx6 = await abrir(usuario, 'Cámara Sony FX6')
    const u1 = within(fx6).getByRole('group', { name: 'Unidad 1' })
    await usuario.selectOptions(within(u1).getByLabelText('Estado'), 'damaged')
    const dialogo = within(u1).getByRole('dialog')
    await usuario.click(within(dialogo).getByRole('button', { name: 'Sí, marcar' }))
    await usuario.click(within(dialogo).getByRole('button', { name: /Sí, marcar|Guardando/ }))
    expect(api.cambiarEstadoUnidad).toHaveBeenCalledTimes(1)
    expect(within(dialogo).getByRole('button', { name: 'Cancelar' })).toBeDisabled()
    expect(within(u1).getByRole('status')).toHaveTextContent('Guardando...')
    expect(within(u1).getByLabelText('Estado')).toHaveValue('damaged')
    terminar()
    expect(await within(u1).findByText('Dañado', { selector: '[data-estado]' })).toBeInTheDocument()
        await waitFor(() => expect(within(u1).getByLabelText('Estado')).toHaveFocus()) // el foco vuelve al select
  })

  it('un cambio sin confirmación muestra el valor elegido mientras guarda', async () => {
    const usuario = userEvent.setup()
    let terminar: () => void = () => {}
    api.cambiarEstadoUnidad.mockImplementation(() => new Promise<void>((r) => (terminar = r)))
    montar()
    const fx6 = await abrir(usuario, 'Cámara Sony FX6')
    const u1 = within(fx6).getByRole('group', { name: 'Unidad 1' })
    await usuario.selectOptions(within(u1).getByLabelText('Estado'), 'maintenance')
    expect(within(u1).getByLabelText('Estado')).toHaveValue('maintenance')
    expect(within(u1).getByLabelText('Estado')).toBeDisabled()
    terminar()
    expect(await within(u1).findByText('Mantenimiento', { selector: '[data-estado]' })).toBeInTheDocument()
  })

  it('una unidad Ocupada se muestra sin poder elegir Ocupado, pero se puede pasar a otro estado [PROVISIONAL]', async () => {
    const usuario = userEvent.setup()
    const datos = inventario()
    datos[0]!.unidades[0]!.status = 'occupied' as never
    api.cargarInventario.mockResolvedValue(datos)
    montar()
    const fx6 = await abrir(usuario, 'Cámara Sony FX6')
    const u1 = within(fx6).getByRole('group', { name: 'Unidad 1' })
    expect(within(u1).getByRole('option', { name: 'Ocupado' })).toBeDisabled()
    await usuario.selectOptions(within(u1).getByLabelText('Estado'), 'available')
    expect(api.cambiarEstadoUnidad).toHaveBeenCalledWith(7, 'available')
  })

  it('sin permiso (sesión simulada o sin rol admin) avisa y la pantalla sigue (CA-18)', async () => {
    const usuario = userEvent.setup()
    api.cambiarEstadoUnidad.mockRejectedValue(new SinPermisoError())
    montar()
    const fx6 = await abrir(usuario, 'Cámara Sony FX6')
    const u1 = within(fx6).getByRole('group', { name: 'Unidad 1' })
    await usuario.selectOptions(within(u1).getByLabelText('Estado'), 'maintenance')
    expect(await within(u1).findByRole('alert')).toHaveTextContent(
      'No pudimos guardar el cambio. Revisa que entraste con una cuenta de administrador.',
    )
    expect(within(u1).getByLabelText('Estado')).toHaveValue('available')
    expect(within(u1).getByText('Disponible', { selector: '[data-estado]' })).toBeInTheDocument()
    // La pantalla sigue: el detalle del equipo continúa a la vista.
    expect(screen.getByRole('region', { name: 'Cámara Sony FX6' })).toBeInTheDocument()
  })

  it('otro error al guardar da un mensaje genérico sin códigos (CA-18)', async () => {
    const usuario = userEvent.setup()
    api.cambiarEstadoUnidad.mockRejectedValue(new Error('500'))
    montar()
    const fx6 = await abrir(usuario, 'Cámara Sony FX6')
    const u1 = within(fx6).getByRole('group', { name: 'Unidad 1' })
    await usuario.selectOptions(within(u1).getByLabelText('Estado'), 'maintenance')
    expect(await within(u1).findByRole('alert')).toHaveTextContent('No pudimos guardar el cambio. Revisa tu conexión e inténtalo otra vez.')
  })

  it('buscador: sin resultados muestra el vacío con "Ver todo" (CA-19)', async () => {
    const usuario = userEvent.setup()
    montar()
    await screen.findByRole('listitem', { name: 'Cámara Sony FX6' })
    await usuario.type(screen.getByRole('searchbox', { name: 'Buscar equipo' }), 'tripode')
    expect(screen.queryByRole('listitem', { name: 'Cámara Sony FX6' })).not.toBeInTheDocument()
    expect(screen.getByRole('listitem', { name: 'Trípode Manfrotto' })).toBeInTheDocument()
    await usuario.type(screen.getByRole('searchbox', { name: 'Buscar equipo' }), 'zzz')
    expect(screen.getByText('No encontramos equipos con esa búsqueda.')).toBeInTheDocument()
    await usuario.click(screen.getByRole('button', { name: 'Ver todo' }))
    expect(screen.getByRole('listitem', { name: 'Cámara Sony FX6' })).toBeInTheDocument()
  })

  it('si falla la carga, error con Reintentar (CA-19)', async () => {
    const usuario = userEvent.setup()
    api.cargarInventario.mockRejectedValueOnce(new Error('sin red'))
    montar()
    expect(await screen.findByText('No pudimos cargar el inventario. Revisa tu conexión e inténtalo otra vez.')).toBeInTheDocument()
    await usuario.click(screen.getByRole('button', { name: 'Reintentar' }))
    expect(await screen.findByRole('listitem', { name: 'Cámara Sony FX6' })).toBeInTheDocument()
  })

  it('en inglés no queda nada en español (CA-20)', async () => {
    const usuario = userEvent.setup()
    await i18n.changeLanguage('en')
    montar()
    const fx6 = await screen.findByRole('listitem', { name: 'Cámara Sony FX6' })
    expect(within(fx6).getByText('Total 2 · Available 1 · In maintenance 1')).toBeInTheDocument()
    const detalle = await abrir(usuario, 'Cámara Sony FX6')
    expect(within(detalle).getByRole('group', { name: 'Unit 1' })).toBeInTheDocument()
    const texto = document.body.textContent ?? ''
    for (const palabra of ['Inventario', 'Disponibles', 'Ver unidades', 'Unidad', 'Estado', 'Dañado', 'Mantenimiento']) {
      expect(texto).not.toContain(palabra)
    }
  })

  it('cabecera con el número de equipos y filtro por categoría', async () => {
    const usuario = userEvent.setup()
    montar()
    expect(await screen.findByText('2 equipos')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Todo' })).toHaveAttribute('aria-pressed', 'true')
    await usuario.click(screen.getByRole('button', { name: 'Trípodes' }))
    expect(screen.queryByRole('listitem', { name: 'Cámara Sony FX6' })).not.toBeInTheDocument()
    expect(screen.getByRole('listitem', { name: 'Trípode Manfrotto' })).toBeInTheDocument()
  })

  it('la fila dice la categoría y si es con número', async () => {
    montar()
    const fx6 = await screen.findByRole('listitem', { name: 'Cámara Sony FX6' })
    expect(within(fx6).getByText('Cámaras · Con número')).toBeInTheDocument()
  })

  it('en la compu: lista y detalle lado a lado, la primera abierta y marcada', async () => {
    const usuario = userEvent.setup()
    vi.stubGlobal('matchMedia', (q: string) => ({ matches: q.includes('1024'), media: q, addEventListener: () => {}, removeEventListener: () => {} }))
    try {
      montar()
      expect(await screen.findByRole('region', { name: 'Cámara Sony FX6' })).toBeInTheDocument()
      const fx6 = screen.getByRole('listitem', { name: 'Cámara Sony FX6' })
      expect(within(fx6).getByRole('link')).toHaveAttribute('aria-current', 'true')
      await usuario.click(within(screen.getByRole('listitem', { name: 'Trípode Manfrotto' })).getByRole('link'))
      expect(screen.getByRole('region', { name: 'Trípode Manfrotto' })).toBeInTheDocument()
      // La lista sigue a la vista.
      expect(screen.getByRole('listitem', { name: 'Cámara Sony FX6' })).toBeInTheDocument()
    } finally {
      vi.unstubAllGlobals()
    }
  })

  it('en el celular el detalle tiene "← Inventario" para volver a la lista', async () => {
    const usuario = userEvent.setup()
    montar()
    await abrir(usuario, 'Cámara Sony FX6')
    expect(screen.queryByRole('listitem', { name: 'Trípode Manfrotto' })).not.toBeInTheDocument()
    await usuario.click(screen.getByRole('link', { name: /Inventario/ }))
    expect(screen.getByRole('listitem', { name: 'Trípode Manfrotto' })).toBeInTheDocument()
  })
})

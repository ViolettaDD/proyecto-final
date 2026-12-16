// Spec 02e: kits y espacios en Inventario, con la capa de datos simulada. El SQL está en kitsSql.test.ts.
// Rediseño: lista "Kit o espacio" y detalle (en la compu lado a lado; en el celular, el detalle ocupa la pantalla).
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import i18n from '../../../src/i18n'

const inv = vi.hoisted(() => ({ cargarInventario: vi.fn(), cargarCategorias: vi.fn() }))
vi.mock('../../../src/features/catalogo/inventarioApi', async (original) => ({
  ...(await original<typeof import('../../../src/features/catalogo/inventarioApi')>()),
  ...inv,
}))
const api = vi.hoisted(() => ({
  cargarKits: vi.fn(),
  crearKit: vi.fn(),
  renombrarKit: vi.fn(),
  agregarPieza: vi.fn(),
  quitarPieza: vi.fn(),
  publicarKit: vi.fn(),
  borrarKit: vi.fn(),
}))
vi.mock('../../../src/features/catalogo/kitsApi', async (original) => ({
  ...(await original<typeof import('../../../src/features/catalogo/kitsApi')>()),
  ...api,
}))

const { PaginaInventario } = await import('../../../src/features/catalogo/PaginaInventario')
const { ErrorInventario } = await import('../../../src/features/catalogo/inventarioApi')

const equipos = () => [
  {
    id: 1,
    name: 'Cámara Sony FX6',
    category: null,
    unidades: [{ id: 7, name: 'Sony FX6 #1', serial_number: null, status: 'available' as const }],
    stock: 0,
    lotes: [],
    publicado: true,
  },
  { id: 2, name: 'Trípode Manfrotto', category: null, unidades: [], stock: 4, lotes: [{ id: 21, quantity: 4 }], publicado: true },
]
const kits = () => [
  {
    id: 5,
    name: 'Kit entrevista',
    kind: 'kit' as const,
    capacity: null,
    publicado: true,
    piezas: [{ id: 90, productoId: 2, producto: 'Trípode Manfrotto', unidadId: null, unidad: null, cantidad: 2 }],
  },
  { id: 6, name: 'Estudio de TV', kind: 'space' as const, capacity: 12, publicado: false, piezas: [] },
]

type Usuario = ReturnType<typeof userEvent.setup>

async function abrirKits(nombreBoton = 'Kits y espacios') {
  const u = userEvent.setup()
  render(
    <MemoryRouter>
      <PaginaInventario />
    </MemoryRouter>,
  )
  await u.click(await screen.findByRole('button', { name: nombreBoton }))
  return u
}

/** Toca la fila y devuelve el detalle (en el celular ocupa la pantalla). */
async function abrir(u: Usuario, nombre: string) {
  await u.click(within(await screen.findByRole('listitem', { name: nombre })).getByRole('link'))
  return screen.findByRole('region', { name: nombre })
}

const enCompu = () =>
  vi.stubGlobal('matchMedia', (q: string) => ({ matches: q.includes('1024'), media: q, addEventListener: () => {}, removeEventListener: () => {} }))

beforeEach(() => {
  for (const f of [...Object.values(inv), ...Object.values(api)]) f.mockReset()
  inv.cargarInventario.mockResolvedValue(equipos())
  inv.cargarCategorias.mockResolvedValue([])
  api.cargarKits.mockResolvedValue(kits())
  api.crearKit.mockResolvedValue(7)
  for (const f of [api.renombrarKit, api.agregarPieza, api.quitarPieza, api.publicarKit, api.borrarKit]) f.mockResolvedValue(undefined)
})
afterEach(async () => {
  vi.unstubAllGlobals()
  await i18n.changeLanguage('es')
})

describe('lista y crear (CA-1)', () => {
  it('lista kits y espacios con qué incluyen, su capacidad y si no están publicados', async () => {
    await abrirKits()
    expect(screen.getByRole('button', { name: 'Kits y espacios' })).toHaveAttribute('aria-pressed', 'true')
    expect(await screen.findByText('2 kits y espacios')).toBeInTheDocument()
    const kit = await screen.findByRole('listitem', { name: 'Kit entrevista' })
    expect(within(kit).getByText('Kit · Incluye 2 piezas')).toBeInTheDocument()
    const sala = screen.getByRole('listitem', { name: 'Estudio de TV' })
    expect(within(sala).getByText('Espacio · Capacidad: 12 personas')).toBeInTheDocument()
    expect(within(sala).getByText('No publicado')).toBeInTheDocument()
  })

  it('el detalle de un kit muestra sus piezas; el de un espacio no ofrece agregar piezas', async () => {
    const u = await abrirKits()
    const kit = await abrir(u, 'Kit entrevista')
    expect(within(kit).getByRole('heading', { name: 'Piezas' })).toBeInTheDocument()
    expect(within(kit).getByText('Trípode Manfrotto × 2 (cualquier unidad)')).toBeInTheDocument()
    await u.click(screen.getByRole('link', { name: /Inventario/ }))
    const sala = await abrir(u, 'Estudio de TV')
    expect(within(sala).queryByRole('button', { name: 'Agregar pieza' })).not.toBeInTheDocument()
  })

  it('en la compu, lista y detalle lado a lado; el primero se abre solo', async () => {
    enCompu()
    const u = await abrirKits()
    expect(await screen.findByRole('region', { name: 'Kit entrevista' })).toBeInTheDocument()
    expect(within(screen.getByRole('listitem', { name: 'Kit entrevista' })).getByRole('link')).toHaveAttribute('aria-current', 'true')
    await u.click(within(screen.getByRole('listitem', { name: 'Estudio de TV' })).getByRole('link'))
    expect(await screen.findByRole('region', { name: 'Estudio de TV' })).toBeInTheDocument()
    expect(screen.getByRole('listitem', { name: 'Kit entrevista' })).toBeInTheDocument()
  })

  it('crea un espacio con capacidad desde el panel', async () => {
    const u = await abrirKits()
    await u.click(await screen.findByRole('button', { name: 'Agregar kit o espacio' }))
    const panel = screen.getByRole('dialog', { name: 'Nuevo kit o espacio' })
    expect(within(panel).getByLabelText('Nombre')).toHaveFocus()
    await u.type(within(panel).getByLabelText('Nombre'), 'Sala podcast')
    expect(within(panel).queryByLabelText('Capacidad (personas)')).not.toBeInTheDocument()
    await u.click(within(panel).getByRole('radio', { name: 'Espacio: un lugar que se reserva' }))
    await u.type(within(panel).getByLabelText('Capacidad (personas)'), '4')
    await u.click(within(panel).getByRole('button', { name: 'Guardar' }))
    expect(api.crearKit).toHaveBeenCalledWith({ nombre: 'Sala podcast', tipo: 'space', capacidad: 4 })
    expect(await screen.findByText('Kit o espacio agregado.')).toBeInTheDocument()
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(api.cargarKits).toHaveBeenCalledTimes(2)
  })
})

describe('piezas (CA-2, CA-3)', () => {
  it('agrega "cualquier unidad" con cantidad, o una unidad concreta sin cantidad', async () => {
    const u = await abrirKits()
    const kit = await abrir(u, 'Kit entrevista')
    await u.selectOptions(within(kit).getByLabelText('Equipo'), 'Trípode Manfrotto')
    const cantidad = within(kit).getByLabelText('Cantidad')
    await u.clear(cantidad)
    await u.type(cantidad, '3')
    await u.click(within(kit).getByRole('button', { name: 'Agregar pieza' }))
    expect(api.agregarPieza).toHaveBeenCalledWith(5, 2, null, 3)

    const despues = await screen.findByRole('region', { name: 'Kit entrevista' })
    await u.selectOptions(within(despues).getByLabelText('Equipo'), 'Cámara Sony FX6')
    await u.selectOptions(within(despues).getByLabelText('Unidad'), 'Unidad 1')
    expect(within(despues).queryByLabelText('Cantidad')).not.toBeInTheDocument()
    await u.click(within(despues).getByRole('button', { name: 'Agregar pieza' }))
    expect(api.agregarPieza).toHaveBeenLastCalledWith(5, 1, 7, 1)
    await waitFor(() => expect(within(despues).getByLabelText('Equipo')).toHaveFocus())
  })

  it('la última pieza de un kit publicado no se quita', async () => {
    api.quitarPieza.mockRejectedValue(new ErrorInventario('last_piece'))
    const u = await abrirKits()
    const kit = await abrir(u, 'Kit entrevista')
    const quitar = within(kit).getByRole('button', { name: 'Quitar Trípode Manfrotto × 2 (cualquier unidad)' })
    await u.click(quitar)
    await u.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Sí, quitar' }))
    await waitFor(() => expect(quitar).toHaveFocus())
    expect(
      await within(kit).findByText('Es la última pieza de un kit publicado. Quítalo del catálogo antes de quitarla.'),
    ).toBeInTheDocument()
  })

  it('quita una pieza con confirmación; cancelar devuelve el foco', async () => {
    const u = await abrirKits()
    const kit = await abrir(u, 'Kit entrevista')
    const quitar = within(kit).getByRole('button', { name: 'Quitar Trípode Manfrotto × 2 (cualquier unidad)' })
    await u.click(quitar)
    const dialogo = screen.getByRole('dialog', { name: 'Quitar pieza' })
    expect(within(dialogo).getByRole('button', { name: 'Cancelar' })).toHaveFocus()
    await u.click(within(dialogo).getByRole('button', { name: 'Cancelar' }))
    expect(quitar).toHaveFocus()
    await u.click(quitar)
    await u.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Sí, quitar' }))
    expect(api.quitarPieza).toHaveBeenCalledWith(90)
  })
})

describe('nombre, publicar y borrar (CA-4 a CA-6)', () => {
  it('cambia el nombre', async () => {
    const u = await abrirKits()
    const kit = await abrir(u, 'Kit entrevista')
    await u.click(within(kit).getByRole('button', { name: 'Cambiar nombre' }))
    const campo = within(kit).getByLabelText('Nombre del kit')
    await u.clear(campo)
    await u.type(campo, 'Kit nuevo')
    await u.click(within(kit).getByRole('button', { name: 'Guardar nombre' }))
    expect(api.renombrarKit).toHaveBeenCalledWith(5, 'Kit nuevo')
    await waitFor(() => expect(within(kit).getByRole('button', { name: 'Cambiar nombre' })).toHaveFocus())
  })

  it('si el nombre se repite, el campo queda marcado, con su error y con el foco', async () => {
    api.renombrarKit.mockRejectedValue(new ErrorInventario('duplicate_name'))
    const u = await abrirKits()
    const kit = await abrir(u, 'Kit entrevista')
    await u.click(within(kit).getByRole('button', { name: 'Cambiar nombre' }))
    const campo = within(kit).getByLabelText('Nombre del kit')
    await u.clear(campo)
    await u.type(campo, 'Estudio de TV')
    await u.click(within(kit).getByRole('button', { name: 'Guardar nombre' }))
    expect(await within(kit).findByText('Ya hay un kit o espacio con ese nombre.')).toBeInTheDocument()
    expect(campo).toHaveAttribute('aria-invalid', 'true')
    expect(campo).toHaveValue('Estudio de TV')
    await waitFor(() => expect(campo).toHaveFocus())
  })

  it('publicar un kit sin piezas muestra el aviso de la base', async () => {
    api.cargarKits.mockResolvedValue([{ ...kits()[0]!, publicado: false, piezas: [] }])
    api.publicarKit.mockRejectedValue(new ErrorInventario('empty_kit'))
    const u = await abrirKits()
    const kit = await abrir(u, 'Kit entrevista')
    await u.click(within(kit).getByRole('button', { name: 'Publicar' }))
    expect(api.publicarKit).toHaveBeenCalledWith(5, true)
    expect(await within(kit).findByText('Agrega al menos una pieza antes de publicarlo.')).toBeInTheDocument()
  })

  it('quitar del catálogo pide confirmar', async () => {
    const u = await abrirKits()
    const kit = await abrir(u, 'Kit entrevista')
    await u.click(within(kit).getByRole('button', { name: 'Quitar del catálogo' }))
    const dialogo = screen.getByRole('dialog', { name: 'Quitar del catálogo' })
    await u.click(within(dialogo).getByRole('button', { name: 'Sí, quitar del catálogo' }))
    expect(api.publicarKit).toHaveBeenCalledWith(5, false)
    await waitFor(() => expect(within(kit).getByRole('button', { name: 'Quitar del catálogo' })).toHaveFocus())
  })

  it('un kit ya reservado no se borra', async () => {
    api.borrarKit.mockRejectedValue(new ErrorInventario('in_use'))
    const u = await abrirKits()
    const kit = await abrir(u, 'Kit entrevista')
    await u.click(within(kit).getByRole('button', { name: 'Borrar' }))
    await u.click(within(screen.getByRole('dialog', { name: 'Borrar' })).getByRole('button', { name: 'Sí, borrar' }))
    expect(api.borrarKit).toHaveBeenCalledWith(5)
    expect(
      await within(kit).findByText('Este kit ya se reservó. Quítalo del catálogo en vez de borrarlo.'),
    ).toBeInTheDocument()
  })

  it('al borrar vuelve a la lista con el aviso', async () => {
    const u = await abrirKits()
    const kit = await abrir(u, 'Kit entrevista')
    api.cargarKits.mockResolvedValue([kits()[1]!])
    await u.click(within(kit).getByRole('button', { name: 'Borrar' }))
    await u.click(within(screen.getByRole('dialog', { name: 'Borrar' })).getByRole('button', { name: 'Sí, borrar' }))
    expect(api.borrarKit).toHaveBeenCalledWith(5)
    expect(await screen.findByText('Kit o espacio borrado.')).toBeInTheDocument()
    expect(await screen.findByText('1 kit o espacio')).toBeInTheDocument()
    expect(screen.queryByRole('region')).not.toBeInTheDocument()
  })
})

describe('idioma (CA-8)', () => {
  it('en inglés la vista de kits no tiene texto en español', async () => {
    await i18n.changeLanguage('en')
    const u = await abrirKits('Kits and spaces')
    const fila = await screen.findByRole('listitem', { name: 'Kit entrevista' })
    expect(within(fila).getByText('Kit · Includes 2 pieces')).toBeInTheDocument()
    expect(screen.getByText('2 kits and spaces')).toBeInTheDocument()
    const kit = await abrir(u, 'Kit entrevista')
    expect(within(kit).getByRole('heading', { name: 'Pieces' })).toBeInTheDocument()
    expect(screen.queryByText(/Incluye|Agregar|Quitar|Espacio|Publicar|Piezas|Cambiar/)).not.toBeInTheDocument()
  })
})

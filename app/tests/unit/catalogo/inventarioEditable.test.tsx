// Spec 02d: agregar y quitar equipos desde Inventario, con la capa de datos simulada. El SQL está en inventarioSql.test.ts.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import i18n from '../../../src/i18n'

const api = vi.hoisted(() => ({
  cargarInventario: vi.fn(),
  cambiarEstadoUnidad: vi.fn(),
  cargarCategorias: vi.fn(),
  crearEquipo: vi.fn(),
  agregarUnidades: vi.fn(),
  cambiarCantidad: vi.fn(),
  quitarUnidad: vi.fn(),
  publicarEquipo: vi.fn(),
}))
vi.mock('../../../src/features/catalogo/inventarioApi', async (original) => ({
  ...(await original<typeof import('../../../src/features/catalogo/inventarioApi')>()),
  ...api,
}))

const { PaginaInventario } = await import('../../../src/features/catalogo/PaginaInventario')
const { ErrorInventario } = await import('../../../src/features/catalogo/inventarioApi')

const inventario = () => [
  {
    id: 1,
    name: 'Cámara Sony FX6',
    category: 'Cámaras',
    unidades: [
      { id: 7, name: 'Sony FX6 #1', serial_number: null, status: 'available' as const },
      { id: 8, name: 'Sony FX6 #2', serial_number: null, status: 'available' as const },
    ],
    stock: 0,
    lotes: [],
    publicado: true,
  },
  { id: 2, name: 'Trípode Manfrotto', category: 'Trípodes', unidades: [], stock: 4, lotes: [{ id: 21, quantity: 4 }], publicado: true },
]

const montar = () =>
  render(
    <MemoryRouter>
      <PaginaInventario />
    </MemoryRouter>,
  )
/** Toca la fila del equipo y devuelve su detalle (en el celular ocupa la pantalla). */
const tarjeta = async (nombre: string) => {
  await userEvent.click(within(await screen.findByRole('listitem', { name: nombre })).getByRole('link'))
  return screen.getByRole('region', { name: nombre })
}

beforeEach(() => {
  for (const f of Object.values(api)) f.mockReset()
  api.cargarInventario.mockResolvedValue(inventario())
  api.cargarCategorias.mockResolvedValue([
    { id: 1, name: 'Audio' },
    { id: 2, name: 'Cámaras' },
  ])
  api.crearEquipo.mockResolvedValue(30)
  for (const f of [api.agregarUnidades, api.cambiarCantidad, api.quitarUnidad, api.publicarEquipo]) f.mockResolvedValue(undefined)
})
afterEach(async () => {
  await i18n.changeLanguage('es')
})

describe('agregar equipo (CA-1 a CA-3)', () => {
  it('con número: manda nombre, categoría y unidades, y vuelve a cargar el inventario', async () => {
    const u = userEvent.setup()
    montar()
    await u.click(await screen.findByRole('button', { name: 'Agregar equipo' }))
    await u.type(screen.getByLabelText('Nombre'), 'Micrófono Rode NTG')
    await u.selectOptions(await screen.findByLabelText('Categoría'), 'Audio')
    await u.click(screen.getByRole('radio', { name: 'Con número: cada unidad por separado' }))
    const cuantas = screen.getByLabelText('Unidades')
    await u.clear(cuantas)
    await u.type(cuantas, '3')
    await u.click(screen.getByRole('button', { name: 'Guardar equipo' }))
    expect(api.crearEquipo).toHaveBeenCalledTimes(1)
    expect(api.crearEquipo).toHaveBeenCalledWith({ nombre: 'Micrófono Rode NTG', categoria: 1, tipo: 'unidades', cuantos: 3 })
    expect(await screen.findByText('Equipo agregado.')).toBeInTheDocument()
    expect(api.cargarInventario).toHaveBeenCalledTimes(2)
  })

  it('sin número pide la cantidad', async () => {
    const u = userEvent.setup()
    montar()
    await u.click(await screen.findByRole('button', { name: 'Agregar equipo' }))
    await u.type(screen.getByLabelText('Nombre'), 'Cable XLR')
    await u.click(screen.getByRole('radio', { name: 'Sin número: solo una cantidad' }))
    const cantidad = within(screen.getByRole('form', { name: 'Nuevo equipo' })).getByLabelText('Cantidad')
    await u.clear(cantidad)
    await u.type(cantidad, '10')
    await u.click(screen.getByRole('button', { name: 'Guardar equipo' }))
    expect(api.crearEquipo).toHaveBeenCalledWith({ nombre: 'Cable XLR', categoria: null, tipo: 'cantidad', cuantos: 10 })
  })

  it('un nombre repetido se marca en el campo y lo escrito se queda', async () => {
    api.crearEquipo.mockRejectedValue(new ErrorInventario('duplicate_name'))
    const u = userEvent.setup()
    montar()
    await u.click(await screen.findByRole('button', { name: 'Agregar equipo' }))
    const nombre = screen.getByLabelText('Nombre')
    await u.type(nombre, 'Cámara Sony FX6')
    await u.click(screen.getByRole('button', { name: 'Guardar equipo' }))
    const error = await screen.findByText('Ya hay un equipo con ese nombre.')
    expect(nombre).toHaveAttribute('aria-describedby', error.id)
    expect(nombre).toHaveValue('Cámara Sony FX6')
    expect(api.cargarInventario).toHaveBeenCalledTimes(1)
  })

  it('el nombre vacío no llega a la base', async () => {
    const u = userEvent.setup()
    montar()
    await u.click(await screen.findByRole('button', { name: 'Agregar equipo' }))
    await u.click(screen.getByRole('button', { name: 'Guardar equipo' }))
    expect(await screen.findByText('Escribe un nombre de hasta 120 caracteres.')).toBeInTheDocument()
    expect(api.crearEquipo).not.toHaveBeenCalled()
  })
})

describe('en cada equipo (CA-4, CA-5, CA-7)', () => {
  it('agrega unidades a un equipo con número', async () => {
    const u = userEvent.setup()
    montar()
    const fx6 = await tarjeta('Cámara Sony FX6')
    const cuantas = within(fx6).getByLabelText('Unidades a agregar')
    await u.clear(cuantas)
    await u.type(cuantas, '2')
    await u.click(within(fx6).getByRole('button', { name: 'Agregar' }))
    expect(api.agregarUnidades).toHaveBeenCalledWith(1, 2)
    expect(await screen.findByText('Unidades agregadas.')).toBeInTheDocument()
  })

  it('cambia la cantidad de un equipo sin número y avisa si baja de lo reservado', async () => {
    api.cambiarCantidad.mockRejectedValue(new ErrorInventario('in_use', 3))
    const u = userEvent.setup()
    montar()
    const tripode = await tarjeta('Trípode Manfrotto')
    expect(within(tripode).queryByLabelText('Unidades a agregar')).not.toBeInTheDocument()
    const cantidad = within(tripode).getByLabelText('Cantidad')
    expect(cantidad).toHaveValue(4)
    await u.clear(cantidad)
    await u.type(cantidad, '2')
    await u.click(within(tripode).getByRole('button', { name: 'Guardar cantidad' }))
    expect(api.cambiarCantidad).toHaveBeenCalledWith(21, 2)
    expect(await within(tripode).findByText('No puedes bajar de 3: están reservados.')).toBeInTheDocument()
  })

  it('una cantidad vacía no se guarda como 0', async () => {
    const u = userEvent.setup()
    montar()
    const tripode = await tarjeta('Trípode Manfrotto')
    await u.clear(within(tripode).getByLabelText('Cantidad'))
    await u.click(within(tripode).getByRole('button', { name: 'Guardar cantidad' }))
    expect(await within(tripode).findByText('Revisa el número: unidades de 1 a 50 y cantidad de 1 a 999.')).toBeInTheDocument()
    expect(api.cambiarCantidad).not.toHaveBeenCalled()
  })

  it('cancelar el formulario devuelve el foco a "Agregar equipo"', async () => {
    const u = userEvent.setup()
    montar()
    await u.click(await screen.findByRole('button', { name: 'Agregar equipo' }))
    await u.click(screen.getByRole('button', { name: 'Cancelar' }))
    expect(screen.getByRole('button', { name: 'Agregar equipo' })).toHaveFocus()
  })

  it('quita un equipo del catálogo con confirmación y lo puede volver a publicar', async () => {
    api.cargarInventario.mockResolvedValueOnce(inventario()).mockResolvedValue([{ ...inventario()[0]!, publicado: false }, inventario()[1]!])
    const u = userEvent.setup()
    montar()
    const fx6 = await tarjeta('Cámara Sony FX6')
    const quitar = within(fx6).getByRole('button', { name: 'Quitar del catálogo' })
    await u.click(quitar)
    const dialogo = within(fx6).getByRole('dialog')
    await u.click(within(dialogo).getByRole('button', { name: 'Cancelar' }))
    expect(quitar).toHaveFocus()
    await u.click(quitar)
    await u.click(within(fx6).getByRole('button', { name: 'Sí, quitar del catálogo' }))
    expect(api.publicarEquipo).toHaveBeenCalledWith(1, false)
    const despues = await screen.findByRole('region', { name: 'Cámara Sony FX6' })
    await within(despues).findByRole('button', { name: 'Volver a publicar' })
    expect(within(despues).getByText('No publicado')).toBeInTheDocument()
    await u.click(within(despues).getByRole('button', { name: 'Volver a publicar' }))
    expect(api.publicarEquipo).toHaveBeenLastCalledWith(1, true)
  })
})

describe('quitar una unidad (CA-6)', () => {
  it('cancelar devuelve el foco al botón Quitar', async () => {
    const u = userEvent.setup()
    montar()
    const fx6 = await tarjeta('Cámara Sony FX6')
    const quitar = within(fx6).getByRole('button', { name: 'Quitar unidad 1' })
    await u.click(quitar)
    await u.click(within(within(fx6).getByRole('dialog')).getByRole('button', { name: 'Cancelar' }))
    expect(quitar).toHaveFocus()
  })

  it('pide confirmar y la quita', async () => {
    const u = userEvent.setup()
    montar()
    const fx6 = await tarjeta('Cámara Sony FX6')
    await u.click(within(fx6).getByRole('button', { name: 'Quitar unidad 1' }))
    expect(within(fx6).getByText('¿Quitar la unidad 1? Esta acción no se puede deshacer.')).toBeInTheDocument()
    await u.click(within(fx6).getByRole('button', { name: 'Sí, quitar' }))
    expect(api.quitarUnidad).toHaveBeenCalledWith(7)
    expect(await screen.findByText('Unidad quitada.')).toBeInTheDocument()
  })

  it('si tiene reservas o es pieza de un kit, pide cambiar su estado', async () => {
    api.quitarUnidad.mockRejectedValue(new ErrorInventario('in_use'))
    const u = userEvent.setup()
    montar()
    const fx6 = await tarjeta('Cámara Sony FX6')
    await u.click(within(fx6).getByRole('button', { name: 'Quitar unidad 2' }))
    await u.click(within(fx6).getByRole('button', { name: 'Sí, quitar' }))
    expect(
      await within(fx6).findByText('Esta unidad tiene reservas o es parte de un kit. Cambia su estado en vez de quitarla.'),
    ).toBeInTheDocument()
  })
})

describe('idioma (CA-9)', () => {
  it('en inglés el formulario no tiene texto en español', async () => {
    await i18n.changeLanguage('en')
    const u = userEvent.setup()
    montar()
    await u.click(await screen.findByRole('button', { name: 'Add equipment' }))
    expect(screen.getByLabelText('Name')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Save equipment' })).toBeInTheDocument()
    expect(screen.queryByText(/Agregar|Guardar|Nombre|Cantidad/)).not.toBeInTheDocument()
  })
})

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, fireEvent, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router'
import i18n from '../../../src/i18n'
import { fechaEnGuayaquil } from '../../../src/lib/fechas'
import { conFranja } from '../../../src/features/catalogo/fechaUrl'

const api = vi.hoisted(() => ({ cargarEquipo: vi.fn(), cargarKit: vi.fn() }))
const disp = vi.hoisted(() => ({ consultarDisponibilidad: vi.fn() }))
const carrito = vi.hoisted(() => ({ agregarAlCarrito: vi.fn() }))
vi.mock('../../../src/features/catalogo/api', () => api)
vi.mock('../../../src/features/catalogo/disponibilidad', () => disp)
vi.mock('../../../src/features/catalogo/carrito', () => carrito)

const { PaginaDetalleEquipo } = await import('../../../src/features/catalogo/PaginaDetalleEquipo')
const { PaginaDetalleKit } = await import('../../../src/features/catalogo/PaginaDetalleKit')
const { Aviso } = await import('../../../src/features/catalogo/Aviso')

const franja = { inicio: fechaEnGuayaquil(2026, 12, 3, 10, 0), fin: fechaEnGuayaquil(2026, 12, 3, 12, 0) }

const equipoBase = {
  id: 1,
  name: 'Cámara Sony FX6',
  slug: 'fx6',
  description: 'Cámara de cine full frame.',
  category_id: 3,
  category: 'Cámaras',
  vendor: null,
  model_number: null,
  after_hours_allowed: false,
  serialized_units: 1,
  maintenance_units: 1,
  total_units: 3,
  stock_units: 0,
  image_url: 'https://x.supabase.co/a.jpg',
  images: ['https://x.supabase.co/a.jpg', 'https://x.supabase.co/b.jpg', 'https://x.supabase.co/c.jpg'],
}

const conUnidades = {
  equipo: equipoBase,
  unidades: [
    { id: 7, name: 'Sony FX6 #1', status: 'available' },
    { id: 8, name: 'Sony FX6 #2', status: 'occupied' },
    { id: 9, name: 'Sony FX6 #3', status: 'maintenance' },
  ],
  stock: null,
}

const conStock = {
  equipo: { ...equipoBase, id: 2, name: 'Trípode Manfrotto', category: 'Trípodes', total_units: 0, maintenance_units: 0, serialized_units: 0, stock_units: 3, images: [], image_url: null },
  unidades: [],
  stock: { id: 30, name: 'Trípode Manfrotto', quantity: 3 },
}

const disponibilidad = (libres: number) => ({
  fuente: 'estado_actual',
  libresPorEquipo: new Map([[1, libres], [2, libres]]),
  kitLibre: new Map([[10, true], [11, false], [20, true]]),
  unidadesOcupadas: new Set<number>(),
})

const kit = (id: number, extra: Record<string, unknown> = {}) => ({
  id,
  name: 'KIT FS7 #1',
  slug: `kit-${id}`,
  description: 'Cámara con maleta y lente.',
  image_url: null,
  available_count: 1,
  kind: 'kit',
  capacity: null,
  parts_count: 3,
  is_available: true,
  items: [
    { product_id: 4, product: 'Lente Canon 24-70', asset_id: null, quantity: 2 },
    { product_id: 5, product: 'Maleta', asset_id: null, quantity: 1 },
  ],
  ...extra,
})

function Explorar() {
  const { search, state } = useLocation()
  return <p data-testid="explorar">{search + JSON.stringify(state)}</p>
}

function montar(ruta: string) {
  return render(
    <MemoryRouter initialEntries={[ruta]}>
      <Routes>
        <Route path="/explorar" element={<Explorar />} />
        <Route path="/explorar/equipo/:id" element={<PaginaDetalleEquipo />} />
        <Route path="/explorar/kit/:id" element={<PaginaDetalleKit />} />
      </Routes>
    </MemoryRouter>,
  )
}

describe('Detalle de equipo (CA-11 a CA-15)', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(fechaEnGuayaquil(2026, 12, 1, 10, 0))
    api.cargarEquipo.mockReset().mockResolvedValue(conUnidades)
    api.cargarKit.mockReset()
    disp.consultarDisponibilidad.mockReset().mockResolvedValue(disponibilidad(1))
    carrito.agregarAlCarrito.mockReset().mockResolvedValue(undefined)
  })
  afterEach(async () => {
    vi.useRealTimers()
    await i18n.changeLanguage('es')
  })

  it('muestra el ícono si falla una foto y permite pasar a una foto válida', async () => {
    const usuario = userEvent.setup()
    montar(conFranja('/explorar/equipo/1', franja))
    const primera = await screen.findByRole('img', { name: 'Cámara Sony FX6, foto 1' })
    fireEvent.error(primera)
    expect(screen.queryByRole('img', { name: 'Cámara Sony FX6, foto 1' })).not.toBeInTheDocument()
    await usuario.click(screen.getByRole('button', { name: 'Ver foto 2' }))
    expect(screen.getByRole('img', { name: 'Cámara Sony FX6, foto 2' })).toBeVisible()
  })

  it('máximo 2 fotos, nombre, estado y descripción (CA-11, RN-26)', async () => {
    const usuario = userEvent.setup()
    montar(conFranja('/explorar/equipo/1', franja))
    expect(await screen.findByRole('heading', { level: 1, name: 'Cámara Sony FX6' })).toBeInTheDocument()
    expect(screen.getByText('Cámara de cine full frame.')).toBeInTheDocument()
    expect(screen.getByRole('img', { name: 'Cámara Sony FX6, foto 1' })).toHaveAttribute('src', 'https://x.supabase.co/a.jpg')
    const puntos = within(screen.getByRole('group', { name: 'Fotos' })).getAllByRole('button')
    expect(puntos).toHaveLength(2)
    await usuario.click(puntos[1]!)
    expect(screen.getByRole('img', { name: 'Cámara Sony FX6, foto 2' })).toHaveAttribute('src', 'https://x.supabase.co/b.jpg')
    expect(screen.queryByRole('img', { name: /foto 3/ })).not.toBeInTheDocument()
    expect(api.cargarEquipo).toHaveBeenCalledWith(1)
  })

  it('cuadros de unidad: Ocupado y Mantenimiento no se eligen; agregar manda un asset (CA-11, CA-12, RN-12)', async () => {
    const usuario = userEvent.setup()
    montar(conFranja('/explorar/equipo/1', franja, { categoria: '3' }))
    const grupo = await screen.findByRole('group', { name: 'Selecciona una unidad' })
    const [u1, u2, u3] = within(grupo).getAllByRole('button')
    expect(u1).toHaveAccessibleName(/Cámara Sony FX6, unidad 1/)
    expect(u1).toHaveTextContent('1Disponible')
    expect(u2).toBeDisabled()
    expect(u2).toHaveTextContent('Ocupado')
    expect(u3).toBeDisabled()
    expect(u3).toHaveTextContent('Mantenimiento')
    const agregar = screen.getByRole('button', { name: 'Agregar al carrito' })
    expect(agregar).toBeDisabled()
    expect(agregar).toHaveAccessibleDescription('Selecciona una unidad')
    await usuario.click(u1!)
    expect(u1).toHaveAttribute('aria-pressed', 'true')
    expect(u1).toHaveTextContent('1Disponible') // DESIGN.md §7: el estado se sigue viendo; la elegida va rellena con check
    expect(agregar).toBeEnabled()
    await usuario.click(agregar)
    expect(carrito.agregarAlCarrito).toHaveBeenCalledWith({
      tipo: 'asset',
      id: 7,
      cantidad: 1,
      inicio: franja.inicio.toISOString(),
      fin: franja.fin.toISOString(),
    })
    // Vuelve a Explorar con la misma fecha y filtros; allí sale el aviso.
    const explorar = await screen.findByTestId('explorar')
    expect(explorar).toHaveTextContent(conFranja('', franja, { categoria: '3' }))
    expect(explorar).toHaveTextContent('{"agregado":true}')
  })

  it('una unidad que C marca ocupada en la franja no se puede elegir', async () => {
    disp.consultarDisponibilidad.mockResolvedValue({ ...disponibilidad(0), unidadesOcupadas: new Set([7]) })
    montar(conFranja('/explorar/equipo/1', franja))
    const grupo = await screen.findByRole('group', { name: 'Selecciona una unidad' })
    expect(within(grupo).getAllByRole('button')[0]).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Agregar al carrito' })).toHaveAccessibleDescription(
      'No está disponible en esta fecha. Prueba con otra.',
    )
  })

  it('equipo sin número: contador que no pasa de las libres (CA-13)', async () => {
    const usuario = userEvent.setup()
    api.cargarEquipo.mockResolvedValue(conStock)
    disp.consultarDisponibilidad.mockResolvedValue(disponibilidad(3))
    montar(conFranja('/explorar/equipo/2', franja))
    const mas = await screen.findByRole('button', { name: 'Agregar uno' })
    const menos = screen.getByRole('button', { name: 'Quitar uno' })
    expect(menos).toBeDisabled()
    await usuario.click(mas)
    await usuario.click(mas)
    expect(screen.getByRole('status', { name: 'Cantidad' })).toHaveTextContent('3')
    expect(mas).toBeDisabled()
    expect(screen.getByText('3 libres')).toBeInTheDocument()
    await usuario.click(screen.getByRole('button', { name: 'Agregar al carrito' }))
    expect(carrito.agregarAlCarrito).toHaveBeenCalledWith(expect.objectContaining({ tipo: 'stock_item', id: 30, cantidad: 3 }))
  })

  it('sin fecha, no deja agregar y ofrece elegirla (CA-15)', async () => {
    const usuario = userEvent.setup()
    montar('/explorar/equipo/1')
    await screen.findByRole('heading', { level: 1, name: 'Cámara Sony FX6' })
    expect(screen.getByRole('button', { name: 'Agregar al carrito' })).toHaveAccessibleDescription('Selecciona la fecha')
    await usuario.click(screen.getByRole('button', { name: 'Elegir fecha' }))
    expect(screen.getByRole('group', { name: 'Retiro' })).toBeInTheDocument()
    expect(disp.consultarDisponibilidad).not.toHaveBeenCalled()
  })

  it('franja de la URL fuera de horario o pasada: no deja agregar y dice por qué (RN-15, CA-4)', async () => {
    const sabado = { inicio: fechaEnGuayaquil(2026, 12, 5, 10, 0), fin: fechaEnGuayaquil(2026, 12, 5, 12, 0) }
    const { unmount } = montar(conFranja('/explorar/equipo/1', sabado))
    await screen.findByRole('group', { name: 'Selecciona una unidad' })
    expect(screen.getByRole('button', { name: 'Agregar al carrito' })).toHaveAccessibleDescription(
      'El retiro y la devolución son solo de lunes a viernes.',
    )
    unmount()
    const pasada = { inicio: fechaEnGuayaquil(2026, 11, 30, 10, 0), fin: fechaEnGuayaquil(2026, 11, 30, 12, 0) }
    api.cargarKit.mockResolvedValue(kit(10))
    montar(conFranja('/explorar/kit/10', pasada))
    await screen.findByRole('heading', { level: 1, name: 'KIT FS7 #1' })
    expect(screen.getByRole('button', { name: 'Agregar al carrito' })).toHaveAccessibleDescription('La hora de retiro ya pasó. Elige otra.')
  })

  it('una computadora (after_hours_allowed) sí acepta el sábado (RN-16)', async () => {
    const usuario = userEvent.setup()
    api.cargarEquipo.mockResolvedValue({ ...conUnidades, equipo: { ...equipoBase, after_hours_allowed: true } })
    const sabado = { inicio: fechaEnGuayaquil(2026, 12, 5, 2, 0), fin: fechaEnGuayaquil(2026, 12, 5, 4, 0) }
    montar(conFranja('/explorar/equipo/1', sabado))
    const grupo = await screen.findByRole('group', { name: 'Selecciona una unidad' })
    await usuario.click(within(grupo).getAllByRole('button')[0]!)
    expect(screen.getByRole('button', { name: 'Agregar al carrito' })).toBeEnabled()
  })

  it('un id que no es número muestra "no existe" sin consultar la base (CA-15)', async () => {
    montar(conFranja('/explorar/equipo/abc', franja))
    expect(await screen.findByText('Este artículo ya no está en el catálogo.')).toBeInTheDocument()
    expect(api.cargarEquipo).not.toHaveBeenCalled()
  })

  it('"Volver a Explorar" conserva los filtros de la URL', async () => {
    montar(conFranja('/explorar/equipo/1', franja, { vista: 'kits', tipo: 'space', q: 'tv' }))
    await screen.findByRole('heading', { level: 1, name: 'Cámara Sony FX6' })
    expect(screen.getAllByRole('link', { name: 'Volver a Explorar' })[0]).toHaveAttribute(
      'href',
      conFranja('/explorar', franja, { vista: 'kits', tipo: 'space', q: 'tv' }),
    )
  })

  it('si el artículo no existe, lo dice y vuelve a Explorar (CA-15)', async () => {
    api.cargarEquipo.mockResolvedValue(null)
    montar(conFranja('/explorar/equipo/99', franja))
    expect(await screen.findByText('Este artículo ya no está en el catálogo.')).toBeInTheDocument()
    expect(screen.getAllByRole('link', { name: 'Volver a Explorar' })[0]).toHaveAttribute('href', conFranja('/explorar', franja))
  })

  it('si falla la carga, error con Reintentar; si falla el carrito, lo avisa (CA-15)', async () => {
    const usuario = userEvent.setup()
    api.cargarEquipo.mockRejectedValueOnce(new Error('sin red'))
    montar(conFranja('/explorar/equipo/1', franja))
    expect(await screen.findByText('No pudimos cargar este artículo. Revisa tu conexión e inténtalo otra vez.')).toBeInTheDocument()
    await usuario.click(screen.getByRole('button', { name: 'Reintentar' }))
    const grupo = await screen.findByRole('group', { name: 'Selecciona una unidad' })
    carrito.agregarAlCarrito.mockRejectedValueOnce(new Error('falló'))
    await usuario.click(within(grupo).getAllByRole('button')[0]!)
    await usuario.click(screen.getByRole('button', { name: 'Agregar al carrito' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('No pudimos agregarlo al carrito. Inténtalo otra vez.')
  })

  it('en inglés no queda nada en español (CA-20)', async () => {
    await i18n.changeLanguage('en')
    montar(conFranja('/explorar/equipo/1', franja))
    expect(await screen.findByRole('group', { name: 'Select a unit' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Add to cart' })).toHaveAccessibleDescription('Select a unit')
    const texto = document.body.textContent ?? ''
    for (const palabra of ['Selecciona', 'Agregar', 'Disponible', 'Ocupado', 'Volver', 'jue 3 dic']) {
      expect(texto).not.toContain(palabra)
    }
  })
})

describe('Detalle de kit o espacio (CA-14)', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(fechaEnGuayaquil(2026, 12, 1, 10, 0))
    api.cargarKit.mockReset()
    disp.consultarDisponibilidad.mockReset().mockResolvedValue(disponibilidad(1))
    carrito.agregarAlCarrito.mockReset().mockResolvedValue(undefined)
  })
  afterEach(() => vi.useRealTimers())

  it('kit libre: piezas y agregar como kit', async () => {
    const usuario = userEvent.setup()
    api.cargarKit.mockResolvedValue(kit(10))
    montar(conFranja('/explorar/kit/10', franja))
    expect(await screen.findByRole('heading', { level: 1, name: 'KIT FS7 #1' })).toBeInTheDocument()
    expect(screen.getByText('Incluye 3 piezas')).toBeInTheDocument()
    expect(screen.getByText('2 × Lente Canon 24-70')).toBeInTheDocument()
    expect(screen.getByText('Disponible')).toBeInTheDocument()
    await usuario.click(screen.getByRole('button', { name: 'Agregar al carrito' }))
    expect(carrito.agregarAlCarrito).toHaveBeenCalledWith(expect.objectContaining({ tipo: 'kit', id: 10, cantidad: 1 }))
  })

  it('kit no libre: botón desactivado con el motivo', async () => {
    api.cargarKit.mockResolvedValue(kit(11, { is_available: false }))
    montar(conFranja('/explorar/kit/11', franja))
    await screen.findByRole('heading', { level: 1, name: 'KIT FS7 #1' })
    expect(screen.getByText('Ocupado')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Agregar al carrito' })).toHaveAccessibleDescription(
      'No está disponible en esta fecha. Prueba con otra.',
    )
  })

  it('espacio sin capacidad: "Capacidad por confirmar" y se puede agregar', async () => {
    api.cargarKit.mockResolvedValue(kit(20, { name: 'Estudio de TV', kind: 'space', parts_count: 0, items: [] }))
    montar(conFranja('/explorar/kit/20', franja))
    expect(await screen.findByText('Capacidad por confirmar')).toBeInTheDocument()
    expect(screen.queryByText('Qué incluye')).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Agregar al carrito' })).toBeEnabled()
  })
})

describe('Aviso "Agregado al carrito" (DESIGN.md §7)', () => {
  it('se cierra solo a los 4 s', () => {
    vi.useFakeTimers()
    const cerrar = vi.fn()
    render(<Aviso mensaje="Agregado al carrito" onCerrar={cerrar} />)
    expect(screen.getByRole('status')).toHaveTextContent('Agregado al carrito')
    act(() => vi.advanceTimersByTime(3999))
    expect(cerrar).not.toHaveBeenCalled()
    act(() => vi.advanceTimersByTime(1))
    expect(cerrar).toHaveBeenCalledTimes(1)
    vi.useRealTimers()
  })
})

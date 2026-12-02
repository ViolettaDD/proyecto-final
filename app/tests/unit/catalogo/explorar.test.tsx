import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router'
import i18n from '../../../src/i18n'
import { fechaEnGuayaquil } from '../../../src/lib/fechas'
import { conFranja } from '../../../src/features/catalogo/fechaUrl'

const api = vi.hoisted(() => ({ cargarCatalogo: vi.fn() }))
const disp = vi.hoisted(() => ({ consultarDisponibilidad: vi.fn() }))
vi.mock('../../../src/features/catalogo/api', () => api)
vi.mock('../../../src/features/catalogo/disponibilidad', () => disp)

const { PaginaExplorar } = await import('../../../src/features/catalogo/PaginaExplorar')

const franja = { inicio: fechaEnGuayaquil(2026, 12, 2, 10, 0), fin: fechaEnGuayaquil(2026, 12, 2, 12, 0) }

const equipo = (id: number, name: string, categoria: [number, string], extra: Record<string, unknown> = {}) => ({
  id,
  name,
  slug: `e-${id}`,
  description: null,
  category_id: categoria[0],
  category: categoria[1],
  vendor: null,
  model_number: null,
  after_hours_allowed: false,
  serialized_units: 1,
  maintenance_units: 0,
  total_units: 1,
  stock_units: 0,
  image_url: null,
  images: [],
  ...extra,
})

const catalogo = {
  equipos: [
    equipo(1, 'Cámara Sony FX6', [3, 'Cámaras'], { image_url: 'https://x.supabase.co/fx6.jpg', images: ['https://x.supabase.co/fx6.jpg'] }),
    equipo(2, 'Luz Aputure 300d', [8, 'Luces y Accesorios'], { total_units: 2, maintenance_units: 2, serialized_units: 0 }),
  ],
  kits: [
    { id: 10, name: 'KIT FS7 #1', slug: 'kit-fs7-1', description: null, image_url: null, available_count: 1, kind: 'kit', capacity: null, parts_count: 5, is_available: true, items: [] },
    { id: 20, name: 'Estudio de TV', slug: 'estudio-de-tv', description: null, image_url: null, available_count: null, kind: 'space', capacity: null, parts_count: 0, is_available: true, items: [] },
  ],
  categorias: [
    { id: 3, name: 'Cámaras' },
    { id: 8, name: 'Luces y Accesorios' },
    { id: 13, name: 'Óptica' }, // sin equipos visibles: no sale como chip
  ],
}

const disponibilidad = {
  fuente: 'estado_actual',
  libresPorEquipo: new Map([[1, 1], [2, 0]]),
  kitLibre: new Map([[10, true], [20, true]]),
  unidadesOcupadas: new Set<number>(),
}

function montar(ruta: string, state: unknown = null) {
  return render(
    <MemoryRouter initialEntries={[{ pathname: ruta.split('?')[0], search: ruta.includes('?') ? `?${ruta.split('?')[1]}` : '', state }]}>
      <Routes>
        <Route path="/explorar" element={<PaginaExplorar />} />
        <Route path="/explorar/equipo/:id" element={<p>detalle equipo</p>} />
        <Route path="/explorar/kit/:id" element={<p>detalle kit</p>} />
      </Routes>
    </MemoryRouter>,
  )
}

describe('Explorar (CA-6 a CA-10)', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(fechaEnGuayaquil(2026, 12, 1, 10, 0))
    api.cargarCatalogo.mockReset().mockResolvedValue(catalogo)
    disp.consultarDisponibilidad.mockReset().mockResolvedValue(disponibilidad)
  })
  afterEach(async () => {
    vi.useRealTimers()
    await i18n.changeLanguage('es')
  })

  it('sin fecha, primero pide elegirla y no carga el catálogo (CA-6, D-30)', () => {
    montar('/explorar')
    expect(screen.getByText(/Primero elige cuándo retiras/)).toBeInTheDocument()
    expect(screen.getByRole('group', { name: 'Retiro' })).toBeInTheDocument()
    expect(api.cargarCatalogo).not.toHaveBeenCalled()
  })

  it('una franja de la URL que ya pasó o cae en sábado se trata como sin fecha y dice por qué (CA-4, CA-6)', () => {
    const pasada = { inicio: fechaEnGuayaquil(2026, 11, 30, 10, 0), fin: fechaEnGuayaquil(2026, 11, 30, 12, 0) }
    const { unmount } = montar(conFranja('/explorar', pasada))
    expect(screen.getByRole('alert')).toHaveTextContent('La hora de retiro ya pasó. Elige otra.')
    expect(screen.getByRole('group', { name: 'Retiro' })).toBeInTheDocument()
    unmount()
    const sabado = { inicio: fechaEnGuayaquil(2026, 12, 5, 10, 0), fin: fechaEnGuayaquil(2026, 12, 5, 12, 0) }
    montar(conFranja('/explorar', sabado))
    expect(screen.getByRole('alert')).toHaveTextContent('El retiro y la devolución son solo de lunes a viernes.')
    expect(api.cargarCatalogo).not.toHaveBeenCalled()
  })

  it('al volver de "Agregar al carrito" muestra el aviso; sin eso, no', async () => {
    const { unmount } = montar(conFranja('/explorar', franja), { agregado: true })
    expect(await screen.findByText('Agregado al carrito')).toBeInTheDocument()
    unmount()
    montar(conFranja('/explorar', franja))
    expect(screen.queryByText('Agregado al carrito')).not.toBeInTheDocument()
  })

  it('las tarjetas llevan los filtros para volver igual (vista, tipo, q)', async () => {
    montar(conFranja('/explorar', franja, { vista: 'kits', tipo: 'space' }))
    const estudio = await screen.findByRole('link', { name: /Estudio de TV/ })
    expect(estudio.getAttribute('href')).toBe(conFranja('/explorar/kit/20', franja, { vista: 'kits', tipo: 'space' }))
  })

  it('con fecha, muestra tarjetas con foto o ícono, estado y nombre (CA-7)', async () => {
    montar(conFranja('/explorar', franja))
    expect(screen.getByRole('status')).toHaveTextContent('Cargando')
    const fx6 = await screen.findByRole('link', { name: /Cámara Sony FX6/ })
    expect(within(fx6).getByRole('img', { name: 'Cámara Sony FX6' })).toHaveAttribute('src', 'https://x.supabase.co/fx6.jpg')
    expect(within(fx6).getByText('Disponible')).toBeInTheDocument()
    expect(fx6.getAttribute('href')).toBe(conFranja('/explorar/equipo/1', franja))
    const luz = screen.getByRole('link', { name: /Luz Aputure/ })
    expect(within(luz).queryByRole('img')).not.toBeInTheDocument() // sin foto: ícono decorativo
    expect(within(luz).getByText('Mantenimiento')).toBeInTheDocument()
    expect(screen.getByText('Mañana, 10:00–12:00')).toBeInTheDocument() // DESIGN.md §8: hoy/mañana con la palabra
    expect(disp.consultarDisponibilidad).toHaveBeenCalledWith(franja, { equipos: catalogo.equipos, kits: catalogo.kits })
  })

  it('buscador y chips filtran; sin resultados muestra el vacío con "Ver todo" (CA-8, CA-9)', async () => {
    const usuario = userEvent.setup()
    montar(conFranja('/explorar', franja))
    await screen.findByRole('link', { name: /Cámara Sony FX6/ })
    const chips = screen.getByRole('group', { name: 'Filtrar por categoría' })
    expect(within(chips).getAllByRole('button').map((b) => b.textContent)).toEqual(['Todo', 'Cámaras', 'Luces y Accesorios'])
    await usuario.click(within(chips).getByRole('button', { name: 'Luces y Accesorios' }))
    expect(within(chips).getByRole('button', { name: 'Luces y Accesorios' })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.queryByRole('link', { name: /Cámara Sony FX6/ })).not.toBeInTheDocument()
    await usuario.click(within(chips).getByRole('button', { name: 'Todo' }))
    await usuario.type(screen.getByRole('searchbox', { name: 'Buscar equipo' }), 'camara')
    expect(screen.getByRole('link', { name: /Cámara Sony FX6/ })).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: /Luz Aputure/ })).not.toBeInTheDocument()
    await usuario.type(screen.getByRole('searchbox', { name: 'Buscar equipo' }), 'zzz')
    expect(screen.getByText('No encontramos nada con esos filtros. Prueba con otra búsqueda.')).toBeInTheDocument()
    await usuario.click(screen.getByRole('button', { name: 'Ver todo' }))
    expect(screen.getByRole('link', { name: /Luz Aputure/ })).toBeInTheDocument()
  })

  it('pestaña Kits: piezas, capacidad por confirmar y chip Espacios (CA-7, CA-8)', async () => {
    const usuario = userEvent.setup()
    montar(conFranja('/explorar', franja, { vista: 'kits' }))
    const kit = await screen.findByRole('link', { name: /KIT FS7 #1/ })
    expect(within(kit).getByText('Incluye 5 piezas')).toBeInTheDocument()
    const estudio = screen.getByRole('link', { name: /Estudio de TV/ })
    expect(within(estudio).getByText('Capacidad por confirmar')).toBeInTheDocument()
    expect(estudio.getAttribute('href')).toBe(conFranja('/explorar/kit/20', franja, { vista: 'kits' }))
    await usuario.click(screen.getByRole('button', { name: 'Espacios' }))
    expect(screen.queryByRole('link', { name: /KIT FS7/ })).not.toBeInTheDocument()
    expect(screen.getByRole('link', { name: /Estudio de TV/ })).toBeInTheDocument()
  })

  it('el botón Espacios del inicio abre Kits con el chip Espacios (CA-5)', async () => {
    montar(conFranja('/explorar', franja, { vista: 'kits', tipo: 'space' }))
    await screen.findByRole('link', { name: /Estudio de TV/ })
    expect(screen.getByRole('button', { name: 'Espacios' })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.queryByRole('link', { name: /KIT FS7/ })).not.toBeInTheDocument()
  })

  it('si falla la carga, muestra el error y reintenta (CA-10)', async () => {
    const usuario = userEvent.setup()
    api.cargarCatalogo.mockRejectedValueOnce(new Error('sin red'))
    montar(conFranja('/explorar', franja))
    expect(await screen.findByText('No pudimos cargar el catálogo. Revisa tu conexión e inténtalo otra vez.')).toBeInTheDocument()
    await usuario.click(screen.getByRole('button', { name: 'Reintentar' }))
    expect(await screen.findByRole('link', { name: /Cámara Sony FX6/ })).toBeInTheDocument()
    expect(api.cargarCatalogo).toHaveBeenCalledTimes(2)
  })

  it('en inglés no queda nada en español (CA-20)', async () => {
    await i18n.changeLanguage('en')
    montar(conFranja('/explorar', franja, { vista: 'kits' }))
    await screen.findByRole('link', { name: /KIT FS7 #1/ })
    expect(screen.getByText('Includes 5 pieces')).toBeInTheDocument()
    expect(screen.getByText('Capacity to be confirmed')).toBeInTheDocument()
    expect(screen.getByText('Tomorrow, 10:00–12:00')).toBeInTheDocument()
    const texto = document.body.textContent ?? ''
    for (const palabra of ['Productos', 'Incluye', 'Capacidad', 'Disponible', 'Espacios', 'Mañana']) {
      expect(texto).not.toContain(palabra)
    }
  })
})

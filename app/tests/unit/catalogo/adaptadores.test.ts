import { beforeEach, describe, expect, it, vi } from 'vitest'

const rpc = vi.fn()
vi.mock('../../../src/lib/supabase', () => ({ supabase: { rpc }, supabaseConfigurado: true }))

const cambiarCarrito = vi.fn()
vi.mock('../../../src/features/reservas/carrito', async (original) => ({
  ...(await original<typeof import('../../../src/features/reservas/carrito')>()),
  cambiarCarrito,
}))

const { consultarDisponibilidad } = await import('../../../src/features/catalogo/disponibilidad')
const { agregarAlCarrito } = await import('../../../src/features/catalogo/carrito')

const franja = { inicio: new Date('2026-12-02T15:00:00Z'), fin: new Date('2026-12-02T17:00:00Z') }
const respaldo = {
  equipos: [
    { id: 1, serialized_units: 2, stock_units: 0 },
    { id: 2, serialized_units: 0, stock_units: 5 },
  ],
  kits: [{ id: 10, is_available: true }],
}

describe('adaptador de disponibilidad [PROVISIONAL: hasta que C publique search_availability]', () => {
  beforeEach(() => rpc.mockReset())

  it('si search_availability no existe, usa el estado actual de las unidades', async () => {
    rpc.mockResolvedValue({ data: null, error: { code: 'PGRST202', message: 'Could not find the function' } })
    const d = await consultarDisponibilidad(franja, respaldo)
    expect(rpc).toHaveBeenCalledWith('search_availability', {
      p_starts_at: '2026-12-02T15:00:00.000Z',
      p_ends_at: '2026-12-02T17:00:00.000Z',
    })
    expect(d.fuente).toBe('estado_actual')
    expect(d.libresPorEquipo.get(1)).toBe(2)
    expect(d.libresPorEquipo.get(2)).toBe(5)
    expect(d.kitLibre.get(10)).toBe(true)
    expect(d.unidadesOcupadas.size).toBe(0)
  })

  it('si C ya publicó la función, usa su resultado', async () => {
    rpc.mockResolvedValue({
      data: [
        { kind: 'product', item_id: 1, free_units: 1, units: [{ asset_id: 7, status: 'occupied' }, { asset_id: 8, status: 'available' }] },
        { kind: 'space', item_id: 10, free_units: 0, units: null },
      ],
      error: null,
    })
    const d = await consultarDisponibilidad(franja, respaldo)
    expect(d.fuente).toBe('search_availability')
    expect(d.libresPorEquipo.get(1)).toBe(1)
    expect(d.libresPorEquipo.get(2)).toBe(5) // no vino en la respuesta: se usa el respaldo
    expect(d.kitLibre.get(10)).toBe(false)
    expect([...d.unidadesOcupadas]).toEqual([7])
  })

  it('cualquier otro error se propaga para mostrar la pantalla de error', async () => {
    rpc.mockResolvedValue({ data: null, error: { code: '08006', message: 'sin red' } })
    await expect(consultarDisponibilidad(franja, respaldo)).rejects.toBeTruthy()
  })
})

describe('adaptador del carrito (carril C)', () => {
  it('manda el artículo y la franja al carrito', async () => {
    const [inicio, fin] = [franja.inicio.toISOString(), franja.fin.toISOString()]
    await agregarAlCarrito({ tipo: 'asset', id: 7, cantidad: 1, inicio, fin })
    const cambio = cambiarCarrito.mock.calls[0]?.[0] as (c: unknown) => unknown
    expect(cambio({ items: [], inicio: null, fin: null, nota: 'hola' })).toEqual({
      items: [{ kind: 'asset', id: 7, quantity: 1 }], inicio, fin, nota: 'hola',
    })
  })
})

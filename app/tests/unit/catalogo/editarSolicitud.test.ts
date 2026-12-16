import { describe, expect, it } from 'vitest'
import type { SupabaseClient } from '@supabase/supabase-js'
import {
  ErrorEdicion,
  aPayload,
  desdeSolicitud,
  errorDeEdicion,
  hayCambios,
} from '../../../src/features/catalogo/editarSolicitud'
import { buscarParaAgregar, cambiarArticulos } from '../../../src/features/catalogo/solicitudesApi'

function clienteRpc(respuesta: { data: unknown; error: unknown }) {
  const llamadas: unknown[][] = []
  const bd = { rpc: (f: string, args: unknown) => (llamadas.push([f, args]), Promise.resolve(respuesta)) }
  return { bd: bd as unknown as SupabaseClient, llamadas }
}

describe('cambiarArticulos (spec 02c §5)', () => {
  it('llama a admin_update_reservation_items con la lista final', async () => {
    const { bd, llamadas } = clienteRpc({ data: null, error: null })
    await cambiarArticulos(7, [{ kind: 'asset', id: 11, quantity: 1 }], bd)
    expect(llamadas).toEqual([
      ['admin_update_reservation_items', { p_reservation_id: 7, p_items: [{ kind: 'asset', id: 11, quantity: 1 }] }],
    ])
  })

  it.each(['not_allowed', 'not_found', 'not_editable', 'invalid_items', 'empty_items'] as const)(
    'traduce catalogo.%s a un error tipado',
    async (codigo) => {
      const { bd } = clienteRpc({ data: null, error: { message: `catalogo.${codigo}` } })
      const e = await cambiarArticulos(1, [], bd).catch((x: unknown) => x)
      expect(e).toBeInstanceOf(ErrorEdicion)
      expect((e as ErrorEdicion).codigo).toBe(codigo)
    },
  )

  it('unavailable trae el detalle de cada artículo', async () => {
    const detail = JSON.stringify([{ kind: 'asset', id: 12, reason: 'occupied' }])
    const { bd } = clienteRpc({ data: null, error: { message: 'catalogo.unavailable', details: detail } })
    const e = (await cambiarArticulos(1, [], bd).catch((x: unknown) => x)) as ErrorEdicion
    expect(e.codigo).toBe('unavailable')
    expect(e.detalle).toEqual([{ kind: 'asset', id: 12, reason: 'occupied' }])
  })

  it('sin permiso en la función (sesión simulada) es not_allowed; cualquier otro fallo es red', () => {
    expect(errorDeEdicion({ message: 'permission denied for function admin_update_reservation_items' }).codigo).toBe('not_allowed')
    expect(errorDeEdicion({ message: 'TypeError: Failed to fetch' }).codigo).toBe('red')
    expect(errorDeEdicion(new Error('x')).codigo).toBe('red')
    expect(errorDeEdicion({ message: 'catalogo.unavailable', details: 'no es json' }).detalle).toEqual([])
  })
})

describe('buscarParaAgregar', () => {
  it('usa search_availability con la franja de la reserva y el texto', async () => {
    const { bd, llamadas } = clienteRpc({ data: [{ kind: 'product', item_id: 1, name: 'FX6', free_units: 2, units: [] }], error: null })
    const filas = await buscarParaAgregar({ inicio: '2099-01-05T15:00:00Z', fin: '2099-01-05T17:00:00Z' }, ' fx6 ', bd)
    expect(filas).toHaveLength(1)
    expect(llamadas[0]).toEqual([
      'search_availability',
      { p_starts_at: '2099-01-05T15:00:00Z', p_ends_at: '2099-01-05T17:00:00Z', p_query: 'fx6' },
    ])
  })
})

describe('lista editable', () => {
  const items = [
    { id: 1, kind: 'asset', asset_id: 11, stock_item_id: null, kit_id: null, name: 'FX6', unit_label: '1', quantity: 1, image_url: null },
    { id: 2, kind: 'stock_item', asset_id: null, stock_item_id: 21, kit_id: null, name: 'Trípode', unit_label: null, quantity: 2, image_url: null },
    { id: 3, kind: 'space', asset_id: null, stock_item_id: null, kit_id: 5, name: 'H104', unit_label: null, quantity: 1, image_url: null },
  ]

  it('pasa los artículos de la solicitud al formato de create_request (un espacio es kind kit)', () => {
    const lista = desdeSolicitud(items)
    expect(aPayload(lista)).toEqual([
      { kind: 'asset', id: 11, quantity: 1 },
      { kind: 'stock_item', id: 21, quantity: 2 },
      { kind: 'kit', id: 5, quantity: 1 },
    ])
    expect(lista[2]?.esEspacio).toBe(true)
  })

  it('sabe si hubo cambios', () => {
    const original = desdeSolicitud(items)
    expect(hayCambios(original, original)).toBe(false)
    expect(hayCambios(original, original.slice(1))).toBe(true)
    expect(hayCambios(original, original.map((a) => (a.kind === 'stock_item' ? { ...a, quantity: 3 } : a)))).toBe(true)
  })
})

import { describe, expect, it } from 'vitest'
import type { SupabaseClient } from '@supabase/supabase-js'
import { cambiarEstado, contarPorRevisar, leerSolicitud, listarHoy, listarSolicitudes } from '../../../src/features/catalogo/solicitudesApi'
import { ErrorSolicitud } from '../../../src/features/catalogo/solicitudes'

type Respuesta = { data: unknown; error: unknown }

/** Cliente falso: anota cada llamada encadenada y responde lo que se le pide. */
function clienteFalso(respuesta: Respuesta) {
  const llamadas: unknown[][] = []
  const consulta: Record<string, unknown> = {}
  for (const m of ['select', 'order', 'eq'])
    consulta[m] = (...a: unknown[]) => (llamadas.push([m, ...a]), consulta)
  consulta.maybeSingle = () => (llamadas.push(['maybeSingle']), Promise.resolve(respuesta))
  consulta.then = (ok: (r: Respuesta) => unknown, mal: (e: unknown) => unknown) => Promise.resolve(respuesta).then(ok, mal)
  const cliente = {
    from: (t: string) => (llamadas.push(['from', t]), consulta),
    rpc: (f: string, args: unknown) => (llamadas.push(['rpc', f, args]), Promise.resolve(respuesta)),
  }
  return { bd: cliente as unknown as SupabaseClient, llamadas }
}

describe('solicitudesApi (spec 02b §5)', () => {
  it('listarSolicitudes lee v_admin_requests en orden de llegada', async () => {
    const { bd, llamadas } = clienteFalso({ data: [{ id: 1 }], error: null })
    expect(await listarSolicitudes(bd)).toEqual([{ id: 1 }])
    expect(llamadas[0]).toEqual(['from', 'v_admin_requests'])
    expect(llamadas).toContainEqual(['order', 'created_at'])
  })

  it('listarHoy lee v_today_reservations', async () => {
    const { bd, llamadas } = clienteFalso({ data: [], error: null })
    expect(await listarHoy(bd)).toEqual([])
    expect(llamadas[0]).toEqual(['from', 'v_today_reservations'])
  })

  it('contarPorRevisar cuenta las En espera de v_admin_requests', async () => {
    const { bd, llamadas } = clienteFalso({ data: null, error: null, count: 2 } as Respuesta)
    expect(await contarPorRevisar(bd)).toBe(2)
    expect(llamadas).toContainEqual(['from', 'v_admin_requests'])
    expect(llamadas).toContainEqual(['select', 'id', { count: 'exact', head: true }])
    expect(llamadas).toContainEqual(['eq', 'status', 'pending'])
  })

  it('contarPorRevisar: sin count → 0; con error lanza', async () => {
    expect(await contarPorRevisar(clienteFalso({ data: null, error: null }).bd)).toBe(0)
    await expect(contarPorRevisar(clienteFalso({ data: null, error: { message: 'boom' } }).bd)).rejects.toEqual({ message: 'boom' })
  })

  it('un error de lectura se propaga', async () => {
    const { bd } = clienteFalso({ data: null, error: { message: 'boom' } })
    await expect(listarSolicitudes(bd)).rejects.toEqual({ message: 'boom' })
  })

  it('leerSolicitud: id inválido → null sin consultar; si no existe → null', async () => {
    const { bd, llamadas } = clienteFalso({ data: null, error: null })
    expect(await leerSolicitud(Number.NaN, bd)).toBeNull()
    expect(await leerSolicitud(-1, bd)).toBeNull()
    expect(llamadas).toHaveLength(0)
    expect(await leerSolicitud(5, bd)).toBeNull()
    expect(llamadas).toContainEqual(['eq', 'id', 5])
  })

  it('cambiarEstado llama a change_request_status; nota vacía va como null', async () => {
    const { bd, llamadas } = clienteFalso({ data: {}, error: null })
    await cambiarEstado(5, 'approved', '  ', bd)
    await cambiarEstado(6, 'declined', ' ojo ', bd)
    expect(llamadas).toEqual([
      ['rpc', 'change_request_status', { p_reservation_id: 5, p_status: 'approved', p_admin_note: null }],
      ['rpc', 'change_request_status', { p_reservation_id: 6, p_status: 'declined', p_admin_note: 'ojo' }],
    ])
  })

  it('cambiarEstado traduce el error de C a ErrorSolicitud', async () => {
    const { bd } = clienteFalso({ data: null, error: { message: 'reservas.conflict', details: '{"conflicts_with_code":7}' } })
    const fallo = cambiarEstado(5, 'approved', undefined, bd)
    await expect(fallo).rejects.toBeInstanceOf(ErrorSolicitud)
    await expect(fallo).rejects.toMatchObject({ codigo: 'conflict', conflictoCon: 7 })
  })
})

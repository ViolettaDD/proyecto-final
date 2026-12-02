// Carril B. ÚNICO adaptador de disponibilidad: las pantallas de B solo hablan con este archivo.
// [PROVISIONAL: hasta que C publique search_availability] Llama a la función de C por RPC; si todavía
// no existe en la base, usa el estado ACTUAL de cada unidad (v_catalogo / v_kits), no el de la franja.
// Lo que B espera de C está en docs/arquitectura.md ("Carril B", Disponibilidad).
import type { SupabaseClient } from '@supabase/supabase-js'
import { supabase } from '../../lib/supabase'
import type { Franja } from './fechaUrl'

export interface Disponibilidad {
  fuente: 'search_availability' | 'estado_actual'
  /** Unidades o cantidad libres por equipo (products.id). */
  libresPorEquipo: Map<number, number>
  /** Kit o espacio libre en la franja (kits.id). */
  kitLibre: Map<number, boolean>
  /** Unidades (assets.id) que C marca como ocupadas en la franja. */
  unidadesOcupadas: Set<number>
}

export interface RespaldoDisponibilidad {
  equipos: readonly { id: number | null; serialized_units: number | null; stock_units: number | null }[]
  kits: readonly { id: number | null; is_available: boolean | null }[]
}

interface FilaSearchAvailability {
  kind?: string
  item_id?: number
  free_units?: number | null
  units?: unknown
}

const CODIGOS_FUNCION_NO_EXISTE = new Set(['PGRST202', '42883'])

function desdeEstadoActual(respaldo: RespaldoDisponibilidad): Disponibilidad {
  const libresPorEquipo = new Map<number, number>()
  for (const e of respaldo.equipos) {
    if (e.id !== null) libresPorEquipo.set(e.id, (e.serialized_units ?? 0) + (e.stock_units ?? 0))
  }
  const kitLibre = new Map<number, boolean>()
  for (const k of respaldo.kits) if (k.id !== null) kitLibre.set(k.id, k.is_available === true)
  return { fuente: 'estado_actual', libresPorEquipo, kitLibre, unidadesOcupadas: new Set() }
}

function desdeSearchAvailability(filas: FilaSearchAvailability[], respaldo: RespaldoDisponibilidad): Disponibilidad {
  // Lo que no venga en la respuesta se completa con el estado actual.
  const d = { ...desdeEstadoActual(respaldo), fuente: 'search_availability' as const }
  for (const fila of filas) {
    if (typeof fila.item_id !== 'number') continue
    const libres = fila.free_units ?? 0
    if (fila.kind === 'product') d.libresPorEquipo.set(fila.item_id, libres)
    else if (fila.kind === 'kit' || fila.kind === 'space') d.kitLibre.set(fila.item_id, libres > 0)
    if (Array.isArray(fila.units)) {
      for (const u of fila.units as { asset_id?: unknown; status?: unknown }[]) {
        if (typeof u.asset_id === 'number' && u.status !== 'available') d.unidadesOcupadas.add(u.asset_id)
      }
    }
  }
  return d
}

export async function consultarDisponibilidad(franja: Franja, respaldo: RespaldoDisponibilidad): Promise<Disponibilidad> {
  // search_availability todavía no está en database.ts (es de C): llamada sin tipos.
  const { data, error } = await (supabase as unknown as SupabaseClient).rpc('search_availability', {
    p_starts_at: franja.inicio.toISOString(),
    p_ends_at: franja.fin.toISOString(),
  })
  if (error) {
    if (CODIGOS_FUNCION_NO_EXISTE.has(String(error.code))) return desdeEstadoActual(respaldo)
    throw error
  }
  return desdeSearchAvailability(Array.isArray(data) ? (data as FilaSearchAvailability[]) : [], respaldo)
}

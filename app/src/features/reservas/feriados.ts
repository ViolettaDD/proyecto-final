// Carril C. Feriados (tabla holidays) para pintar el calendario y avisar antes de buscar.
// Se leen una vez por visita. Si fallan, la pantalla sigue funcionando y la base los bloquea igual (check_cart).
import { useEffect, useSyncExternalStore } from 'react'
import type { SupabaseClient } from '@supabase/supabase-js'
import { supabase, supabaseConfigurado } from '../../lib/supabase'

export interface Feriado {
  es: string
  en: string
}
/** Clave: día de calendario en Guayaquil, "2026-12-25". */
export type Feriados = ReadonlyMap<string, Feriado>

export const SIN_FERIADOS: Feriados = new Map()
let actuales = SIN_FERIADOS
let carga: Promise<void> | null = null
const oyentes = new Set<() => void>()

async function cargar(): Promise<void> {
  try {
    if (!supabaseConfigurado) return
    // holidays todavía no está en database.ts: cliente sin tipos.
    const { data, error } = await (supabase as unknown as SupabaseClient).from('holidays').select('day, name_es, name_en')
    if (error) throw error
    actuales = new Map(
      (data as { day: string; name_es: string; name_en: string }[]).map((f) => [f.day.slice(0, 10), { es: f.name_es, en: f.name_en }]),
    )
    oyentes.forEach((avisar) => avisar())
  } catch {
    carga = null // se reintenta la próxima vez que una pantalla los pida
  }
}

const suscribir = (avisar: () => void) => {
  oyentes.add(avisar)
  return () => void oyentes.delete(avisar)
}

export function useFeriados(): Feriados {
  useEffect(() => {
    carga ??= cargar()
  }, [])
  return useSyncExternalStore(suscribir, () => actuales)
}

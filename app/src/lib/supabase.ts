// Cliente único de Supabase para el frontend. Solo usa la anon key: la service_role
// NUNCA llega aquí (AGENTS.md, Seguridad). Los permisos los ponen las políticas RLS.
import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import type { Database } from '../types/database'

export interface ConfigSupabase {
  url: string
  anonKey: string
  configurado: boolean
}

/** Lee la configuración de las variables VITE_*. Sin ellas (CI, e2e) la app arranca igual. */
export function leerConfigSupabase(env: Record<string, string | undefined>): ConfigSupabase {
  const url = env.VITE_SUPABASE_URL?.trim() ?? ''
  const anonKey = env.VITE_SUPABASE_ANON_KEY?.trim() ?? ''
  const configurado = url.startsWith('http') && anonKey.length > 0
  return {
    // Valores de relleno para que createClient no falle; ninguna llamada se hace si !configurado.
    url: configurado ? url : 'http://localhost:54321',
    anonKey: configurado ? anonKey : 'sin-configurar',
    configurado,
  }
}

const config = leerConfigSupabase(import.meta.env)

/** false cuando faltan VITE_SUPABASE_URL o VITE_SUPABASE_ANON_KEY en app/.env.local. */
export const supabaseConfigurado = config.configurado

export const supabase: SupabaseClient<Database> = createClient<Database>(config.url, config.anonKey, {
  auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
})

if (!supabaseConfigurado && import.meta.env.DEV) {
  console.warn('Supabase sin configurar: copia .env.example a app/.env.local y llena las VITE_*.')
}

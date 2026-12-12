// Contraseña propia (spec 01 §4, RN-03, D-48). La guarda Supabase Auth, nunca nuestras tablas.
import type { User } from '@supabase/supabase-js'

/** [PROVISIONAL DE-20] Igual al ajuste "Minimum password length" de Auth > Providers > Email. */
export const LARGO_MIN_CLAVE = 8

export type ErrorClaveNueva = 'corta' | 'noCoincide'

/** Valida antes de llamar a Supabase. No recorta espacios: son parte de la contraseña. */
export function validarClaveNueva(clave: string, repetida: string): ErrorClaveNueva | null {
  if (clave.length < LARGO_MIN_CLAVE) return 'corta'
  if (clave !== repetida) return 'noCoincide'
  return null
}

/**
 * true si la persona todavía no creó su contraseña (las cuentas se crean sin ella).
 * Es una marca de PANTALLA, no de seguridad: user_metadata lo puede escribir la propia persona,
 * y lo único que logra es saltarse su propio paso. La seguridad está en RLS, is_admin() e is_blocked().
 */
export function necesitaClave(usuario: Pick<User, 'user_metadata'>): boolean {
  return usuario.user_metadata?.password_set !== true
}

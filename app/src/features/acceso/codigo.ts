// Código de acceso que manda Supabase Auth (spec 01 §4). Su largo depende de la configuración del
// proyecto ("Email OTP Length", hoy 8) y no la controlamos: se acepta cualquier largo entre 6 y 10.
export const LARGO_MIN_CODIGO = 6
export const LARGO_MAX_CODIGO = 10

/** Quita espacios y saltos de línea (al pegar desde el correo suelen venir pegados). */
export function normalizarCodigo(texto: string): string {
  return texto.replace(/\s+/g, '')
}

const PATRON = new RegExp(`^\\d{${LARGO_MIN_CODIGO},${LARGO_MAX_CODIGO}}$`)

export function esCodigoValido(texto: string): boolean {
  return PATRON.test(normalizarCodigo(texto))
}

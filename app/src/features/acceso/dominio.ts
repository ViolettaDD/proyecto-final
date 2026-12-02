// RN-01: solo correos del dominio institucional. El dominio es configurable, no fijo en el código.
// [PROVISIONAL P-30] Dominios por confirmar con el cliente; se cambian con VITE_DOMINIOS_INSTITUCIONALES.

export const DOMINIOS_POR_DEFECTO: readonly string[] = ['usfq.edu.ec', 'estud.usfq.edu.ec']

export function normalizarCorreo(correo: string): string {
  return correo.trim().toLowerCase()
}

/** Lista "a.com, b.com" → ['a.com', 'b.com']. Vacía o ausente → dominios provisionales. */
export function leerDominios(valor: string | undefined): readonly string[] {
  const lista = (valor ?? '')
    .split(',')
    .map((d) => d.trim().toLowerCase())
    .filter(Boolean)
  return lista.length > 0 ? lista : DOMINIOS_POR_DEFECTO
}

/** true si es un correo con exactamente uno de los dominios (sin subdominios extra). */
export function esCorreoInstitucional(correo: string, dominios: readonly string[]): boolean {
  const m = /^[^\s@]+@([^\s@]+)$/.exec(normalizarCorreo(correo))
  return m !== null && dominios.includes(m[1] ?? '')
}

export const DOMINIOS_INSTITUCIONALES = leerDominios(import.meta.env.VITE_DOMINIOS_INSTITUCIONALES)

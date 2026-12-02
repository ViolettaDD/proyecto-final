// Carril C. La base responde 'reservas.<codigo>'; la pantalla muestra reservas:errores.<codigo> (sin códigos técnicos).
const CODIGOS = [
  'account_blocked',
  'empty_cart',
  'expired',
  'invalid_dates',
  'invalid_items',
  'invalid_transition',
  'not_allowed',
  'not_found',
  'note_too_long',
  'past_start',
  'reason_required',
  'too_late_to_cancel',
  'unavailable',
] as const
export type CodigoError = (typeof CODIGOS)[number] | 'generico'

export function codigoDeError(error: unknown): CodigoError {
  const mensaje = (error as { message?: unknown } | null)?.message
  const codigo = typeof mensaje === 'string' ? /^reservas\.(\w+)$/.exec(mensaje)?.[1] : undefined
  return CODIGOS.find((c) => c === codigo) ?? 'generico'
}

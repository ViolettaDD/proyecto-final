// Errores → clave i18n de acceso.json (errores.*). Nunca se muestra el texto técnico (DESIGN.md §9).

interface ErrorConCodigo {
  code?: unknown
  status?: unknown
  message?: unknown
}

const CODIGOS_PROPIOS = [
  'not_allowed',
  'not_found',
  'invalid_reason',
  'already_exists',
  'invalid_domain',
  'invalid_name',
  'invalid_code',
  'invalid_semester',
  'invalid_phone',
  'invalid_career',
  'too_many',
] as const
const EQUIVALENTES: Readonly<Record<string, string>> = { not_admin: 'not_allowed' }

function partes(error: unknown): { code: string; status: number; message: string } {
  if (typeof error === 'string') return { code: error, status: 0, message: '' }
  if (typeof error !== 'object' || error === null) return { code: '', status: 0, message: '' }
  const e = error as ErrorConCodigo
  return {
    code: typeof e.code === 'string' ? e.code : '',
    status: typeof e.status === 'number' ? e.status : 0,
    message: typeof e.message === 'string' ? e.message : '',
  }
}

function esErrorDeRed(error: unknown): boolean {
  if (error instanceof TypeError && /fetch|network/i.test(error.message)) return true
  // supabase.functions.invoke sin conexión.
  return typeof error === 'object' && error !== null && (error as { name?: unknown }).name === 'FunctionsFetchError'
}

export function claveError(error: unknown): string {
  if (esErrorDeRed(error)) return 'errores.red'
  const { code, status, message } = partes(error)
  // Funciones SQL del carril: raise exception 'acceso.<codigo>'.
  const propio = (message.startsWith('acceso.') ? message.slice('acceso.'.length) : code) || ''
  const normal = EQUIVALENTES[propio] ?? propio
  if ((CODIGOS_PROPIOS as readonly string[]).includes(normal)) return `errores.${normal}`
  if (code === 'otp_expired' || code === 'invalid_otp') return 'errores.enlaceInvalido'
  if (code === 'over_email_send_rate_limit' || code === 'over_request_rate_limit' || status === 429) {
    return 'errores.demasiadosIntentos'
  }
  return 'errores.generico'
}

/** Login con clave: correo inexistente, clave mala y cuenta de baja dicen lo mismo, para no delatar cuentas. */
export function claveErrorClave(error: unknown): string {
  const { code, status } = partes(error)
  if (['invalid_credentials', 'user_banned', 'email_not_confirmed', 'user_not_found'].includes(code)) return 'errores.claveInvalida'
  if (status === 429) return 'errores.muchosIntentosClave'
  return claveError(error)
}

/** Al crear o cambiar la contraseña con updateUser (spec 01 §4, paso 6). */
export function claveErrorNuevaClave(error: unknown): string {
  const { code } = partes(error)
  if (code === 'weak_password') return 'errores.claveDebil'
  if (code === 'same_password') return 'errores.claveIgual'
  if (code === 'reauthentication_needed' || code === 'reauthentication_not_valid') return 'errores.reautenticar'
  return claveError(error)
}

/**
 * Al pedir el enlace, estos errores delatan si el correo tiene cuenta (inexistente, baja, registro
 * apagado). Se ocultan: la pantalla dice lo mismo que si se hubiera enviado.
 * El límite POR CORREO (over_email_send_rate_limit, 60 s) solo existe para cuentas reales: también se
 * oculta (el enlace anterior sigue sirviendo). El límite por IP (over_request_rate_limit) sí se muestra.
 */
export function ocultarAlPedirEnlace(error: unknown): boolean {
  if (esErrorDeRed(error)) return false
  const { code, message } = partes(error)
  const ocultos = ['otp_disabled', 'signup_disabled', 'user_not_found', 'user_banned', 'over_email_send_rate_limit']
  if (ocultos.includes(code)) return true
  return /signups not allowed/i.test(message)
}

// Enlace de acceso que manda Supabase Auth al correo (spec 01 §4.1, DE-22). [PROVISIONAL DE-22]
// Sin plan pago no se puede cambiar la plantilla del correo para mandar un código: va un enlace.
import { RUTA_CLAVE } from '../../app/tipos'

/** A dónde vuelve el enlace: a crear la contraseña, en el mismo sitio desde el que se pidió. */
export function urlDelEnlace(origen: string): string {
  return new URL(RUTA_CLAVE, origen).toString()
}

/**
 * Si el enlace venció, ya se usó o lo abrió antes el antivirus del correo (Safe Links), Supabase vuelve
 * con el error en el hash (#error=…&error_code=otp_expired) y sin sesión. supabase-js no lo borra.
 */
export function enlaceConError(hash: string): boolean {
  const params = new URLSearchParams(hash.startsWith('#') ? hash.slice(1) : hash)
  return params.has('error') || params.has('error_code') || params.has('error_description')
}

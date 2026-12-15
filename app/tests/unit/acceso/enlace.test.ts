import { describe, expect, it } from 'vitest'
import { enlaceConError, urlDelEnlace } from '../../../src/features/acceso/enlace'

describe('enlaceConError: el enlace del correo volvió con error (spec 01 §4.1, CA-23)', () => {
  it('detecta el error que deja Supabase en el hash (vencido, ya usado o abierto por el antivirus)', () => {
    expect(
      enlaceConError('#error=access_denied&error_code=otp_expired&error_description=Email+link+is+invalid+or+has+expired'),
    ).toBe(true)
    expect(enlaceConError('#error_code=otp_expired')).toBe(true)
    expect(enlaceConError('#error_description=algo')).toBe(true)
  })
  it('sin error, o con la sesión en el hash, no hay problema', () => {
    expect(enlaceConError('')).toBe(false)
    expect(enlaceConError('#')).toBe(false)
    expect(enlaceConError('#access_token=abc&type=magiclink')).toBe(false)
  })
})

describe('urlDelEnlace: a dónde lleva el enlace del correo', () => {
  it('a crear la contraseña, en el mismo sitio desde el que se pidió', () => {
    expect(urlDelEnlace('http://localhost:5173')).toBe('http://localhost:5173/acceso/clave')
    expect(urlDelEnlace('https://reserva-cocoa.onrender.com')).toBe('https://reserva-cocoa.onrender.com/acceso/clave')
  })
})

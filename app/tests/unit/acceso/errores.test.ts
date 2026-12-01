import { describe, expect, it } from 'vitest'
import { claveError, ocultarAlPedirCodigo } from '../../../src/features/acceso/errores'

describe('claveError: nunca muestra texto técnico (DESIGN.md §9)', () => {
  it('traduce los errores de las funciones SQL del carril', () => {
    expect(claveError({ message: 'acceso.not_allowed' })).toBe('errores.not_allowed')
    expect(claveError({ message: 'acceso.not_found' })).toBe('errores.not_found')
  })
  it('traduce los códigos de la Edge Function crear-estudiante', () => {
    expect(claveError('already_exists')).toBe('errores.already_exists')
    expect(claveError('invalid_domain')).toBe('errores.invalid_domain')
    expect(claveError('not_admin')).toBe('errores.not_allowed')
  })
  it('código vencido o incorrecto', () => {
    expect(claveError({ code: 'otp_expired', status: 403 })).toBe('errores.codigoInvalido')
  })
  it('demasiados envíos', () => {
    expect(claveError({ code: 'over_email_send_rate_limit', status: 429 })).toBe('errores.demasiadosIntentos')
    expect(claveError({ status: 429 })).toBe('errores.demasiadosIntentos')
  })
  it('sin conexión', () => {
    expect(claveError(new TypeError('Failed to fetch'))).toBe('errores.red')
  })
  it('lo desconocido es genérico, sin filtrar el mensaje original', () => {
    expect(claveError({ message: 'duplicate key value violates unique constraint' })).toBe('errores.generico')
    expect(claveError(null)).toBe('errores.generico')
    expect(claveError('lo_que_sea')).toBe('errores.generico')
  })
})

describe('ocultarAlPedirCodigo: misma respuesta exista o no el correo', () => {
  it('oculta usuario inexistente, registro apagado y baneado', () => {
    expect(ocultarAlPedirCodigo({ code: 'otp_disabled', status: 422 })).toBe(true)
    expect(ocultarAlPedirCodigo({ code: 'signup_disabled', status: 422 })).toBe(true)
    expect(ocultarAlPedirCodigo({ code: 'user_not_found', status: 400 })).toBe(true)
    expect(ocultarAlPedirCodigo({ code: 'user_banned', status: 403 })).toBe(true)
    expect(ocultarAlPedirCodigo({ message: 'Signups not allowed for otp', status: 422 })).toBe(true)
  })
  it('no oculta límite de envíos ni red', () => {
    expect(ocultarAlPedirCodigo({ code: 'over_email_send_rate_limit', status: 429 })).toBe(false)
    expect(ocultarAlPedirCodigo(new TypeError('Failed to fetch'))).toBe(false)
  })
})

import { describe, expect, it } from 'vitest'
import { LARGO_MIN_CLAVE, necesitaClave, validarClaveNueva } from '../../../src/features/acceso/clave'
import { claveErrorNuevaClave } from '../../../src/features/acceso/errores'

describe('validarClaveNueva (spec 01 §4, CA-18, DE-21)', () => {
  it('el mínimo es 8', () => {
    expect(LARGO_MIN_CLAVE).toBe(8)
  })
  it('rechaza una contraseña corta', () => {
    expect(validarClaveNueva('1234567', '1234567')).toBe('corta')
  })
  it('rechaza si no coinciden', () => {
    expect(validarClaveNueva('12345678', '12345679')).toBe('noCoincide')
  })
  it('acepta 8 o más caracteres iguales', () => {
    expect(validarClaveNueva('cocoa-2026', 'cocoa-2026')).toBeNull()
  })
  it('cuenta los espacios como caracteres (no recorta)', () => {
    expect(validarClaveNueva('  ab  cd', '  ab  cd')).toBeNull()
  })
})

describe('necesitaClave: marca user_metadata.password_set', () => {
  it('sin marca → la pide', () => {
    expect(necesitaClave({ user_metadata: {} })).toBe(true)
  })
  it('marca en false o con otro tipo → la pide', () => {
    expect(necesitaClave({ user_metadata: { password_set: false } })).toBe(true)
    expect(necesitaClave({ user_metadata: { password_set: 'true' } })).toBe(true)
  })
  it('marca en true → no la pide', () => {
    expect(necesitaClave({ user_metadata: { password_set: true } })).toBe(false)
  })
  it('sin user_metadata → la pide', () => {
    expect(necesitaClave({} as never)).toBe(true)
  })
})

describe('claveErrorNuevaClave', () => {
  it('contraseña débil', () => {
    expect(claveErrorNuevaClave({ code: 'weak_password', status: 422 })).toBe('errores.claveDebil')
  })
  it('igual a la anterior', () => {
    expect(claveErrorNuevaClave({ code: 'same_password', status: 422 })).toBe('errores.claveIgual')
  })
  it('pide reautenticarse', () => {
    expect(claveErrorNuevaClave({ code: 'reauthentication_needed', status: 400 })).toBe('errores.reautenticar')
  })
  it('sin red → mensaje de red', () => {
    expect(claveErrorNuevaClave(new TypeError('Failed to fetch'))).toBe('errores.red')
  })
  it('desconocido → genérico', () => {
    expect(claveErrorNuevaClave({ code: 'x' })).toBe('errores.generico')
  })
})

describe('claveError: códigos nuevos de crear-estudiante (RN-40, revisor)', () => {
  it('semestre, teléfono y carrera', async () => {
    const { claveError } = await import('../../../src/features/acceso/errores')
    expect(claveError('invalid_semester')).toBe('errores.invalid_semester')
    expect(claveError('invalid_phone')).toBe('errores.invalid_phone')
    expect(claveError('invalid_career')).toBe('errores.invalid_career')
  })
})

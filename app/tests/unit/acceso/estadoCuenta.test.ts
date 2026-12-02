import { describe, expect, it } from 'vitest'
import { DIAS_BLOQUEO, estadoEfectivo, finDeNuevoBloqueo } from '../../../src/features/acceso/estadoCuenta'
import { fechaEnGuayaquil, formatearFechaCorta } from '../../../src/lib/fechas'

const ahora = fechaEnGuayaquil(2026, 12, 1, 12, 0) // mar 1 dic 2026

describe('estadoEfectivo (igual que effective_status en SQL)', () => {
  it('activa y dada de baja no cambian', () => {
    expect(estadoEfectivo('active', null, ahora)).toBe('active')
    expect(estadoEfectivo('deactivated', null, ahora)).toBe('deactivated')
  })
  it('bloqueo vigente sigue bloqueado', () => {
    expect(estadoEfectivo('blocked', '2026-12-15T17:00:00Z', ahora)).toBe('blocked')
  })
  it('bloqueo vencido cuenta como activa', () => {
    expect(estadoEfectivo('blocked', '2026-11-30T17:00:00Z', ahora)).toBe('active')
  })
  it('bloqueo sin fecha se trata como vigente (nunca abrir por un dato raro)', () => {
    expect(estadoEfectivo('blocked', null, ahora)).toBe('blocked')
  })
})

describe('finDeNuevoBloqueo (RN-22, RN-23: 14 días)', () => {
  it('son 14 días desde ahora', () => {
    expect(DIAS_BLOQUEO).toBe(14)
    const fin = finDeNuevoBloqueo(ahora)
    expect(formatearFechaCorta(fin, 'es')).toBe('mar 15 dic')
    expect(formatearFechaCorta(fin, 'en')).toBe('Tue, Dec 15')
  })
})

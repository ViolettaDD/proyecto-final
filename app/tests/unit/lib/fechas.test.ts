import { describe, expect, it } from 'vitest'
import {
  diaRelativo,
  esInicioDeBloque,
  fechaEnGuayaquil,
  formatearCodigoReserva,
  formatearDuracion,
  formatearFechaCompleta,
  formatearFechaCorta,
  formatearHora,
  formatearRangoFechas,
  formatearRangoHoras,
  generarBloques,
  partesEnGuayaquil,
} from '../../../src/lib/fechas'

// Miércoles 2 dic 2026, 10:00 en Guayaquil = 15:00 UTC.
const presentacion = fechaEnGuayaquil(2026, 12, 2, 10, 0)

describe('zona America/Guayaquil', () => {
  it('convierte de UTC a hora local (UTC-5)', () => {
    expect(presentacion.toISOString()).toBe('2026-12-02T15:00:00.000Z')
    expect(partesEnGuayaquil(new Date('2026-12-03T03:30:00Z'))).toMatchObject({ dia: 2, hora: 22, minuto: 30 })
  })
})

describe('horas en 24 h (RN-14)', () => {
  it('usa dos dígitos y reloj de 24 horas', () => {
    expect(formatearHora(fechaEnGuayaquil(2026, 12, 2, 8, 30))).toBe('08:30')
    expect(formatearHora(fechaEnGuayaquil(2026, 12, 2, 17, 0))).toBe('17:00')
    expect(formatearHora(fechaEnGuayaquil(2026, 12, 2, 0, 0))).toBe('00:00')
    expect(formatearHora(fechaEnGuayaquil(2026, 12, 2, 23, 30))).toBe('23:30')
  })
  it('rango con guion corto y sin espacios', () => {
    expect(formatearRangoHoras(presentacion, fechaEnGuayaquil(2026, 12, 2, 12, 30))).toBe('10:00–12:30')
  })
})

describe('fechas (DESIGN.md §8)', () => {
  it('fecha corta', () => {
    expect(formatearFechaCorta(presentacion)).toBe('mié 2 dic')
    expect(formatearFechaCorta(presentacion, 'en')).toBe('Wed, Dec 2')
  })
  it('fecha completa', () => {
    expect(formatearFechaCompleta(presentacion)).toBe('miércoles 2 de diciembre de 2026')
    expect(formatearFechaCompleta(presentacion, 'en')).toBe('Wednesday, December 2, 2026')
  })
  it('rangos de fechas', () => {
    const d = (m: number, dia: number, a = 2026) => fechaEnGuayaquil(a, m, dia, 10)
    expect(formatearRangoFechas(d(11, 15), d(11, 17))).toBe('15 – 17 nov 2026')
    expect(formatearRangoFechas(d(11, 30), d(12, 2))).toBe('30 nov – 2 dic 2026')
    expect(formatearRangoFechas(d(12, 30), d(1, 2, 2027))).toBe('30 dic 2026 – 2 ene 2027')
    expect(formatearRangoFechas(d(11, 15), d(11, 17), 'en')).toBe('Nov 15 – 17, 2026')
    expect(formatearRangoFechas(d(11, 30), d(12, 2), 'en')).toBe('Nov 30 – Dec 2, 2026')
  })
  it('hoy y mañana según el calendario de Guayaquil', () => {
    const ahora = fechaEnGuayaquil(2026, 12, 2, 23, 0)
    expect(diaRelativo(fechaEnGuayaquil(2026, 12, 2, 8, 0), ahora)).toBe('hoy')
    expect(diaRelativo(fechaEnGuayaquil(2026, 12, 3, 8, 0), ahora)).toBe('manana')
    expect(diaRelativo(fechaEnGuayaquil(2026, 12, 5, 8, 0), ahora)).toBeNull()
  })
})

describe('otros formatos', () => {
  it('duración', () => {
    expect(formatearDuracion(150)).toBe('2 h 30 min')
    expect(formatearDuracion(45)).toBe('45 min')
    expect(formatearDuracion(120)).toBe('2 h')
  })
  it('código de reserva', () => {
    expect(formatearCodigoReserva(10458)).toBe('#R-10458')
    expect(formatearCodigoReserva(7)).toBe('#R-00007')
  })
})

describe('bloques de 30 min (RN-13, RN-15)', () => {
  it('genera de 08:30 a 17:00 inclusive', () => {
    const b = generarBloques('08:30', '17:00')
    expect(b[0]).toBe('08:30')
    expect(b.at(-1)).toBe('17:00')
    expect(b).toHaveLength(18)
  })
  it('detecta si un instante cae en bloque', () => {
    expect(esInicioDeBloque(fechaEnGuayaquil(2026, 12, 2, 9, 30))).toBe(true)
    expect(esInicioDeBloque(fechaEnGuayaquil(2026, 12, 2, 9, 15))).toBe(false)
  })
})

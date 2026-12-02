import { describe, expect, it } from 'vitest'
import { fechaEnGuayaquil } from '../../../src/lib/fechas'
import { conFranja, leerFranja } from '../../../src/features/catalogo/fechaUrl'
import {
  aFecha,
  aPartesSelector,
  franjaSugerida,
  opcionesDeDias,
  opcionesDeHoras,
  validarFranja,
} from '../../../src/features/catalogo/horario'
import { estadoEquipo, estadoUnidad, normalizar, numeroDeUnidad } from '../../../src/features/catalogo/estadoArticulo'

// Martes 1 dic 2026, 10:00 en Guayaquil.
const AHORA = fechaEnGuayaquil(2026, 12, 1, 10, 0)

describe('fecha en la URL (?inicio&fin)', () => {
  const inicio = fechaEnGuayaquil(2026, 12, 2, 10, 0)
  const fin = fechaEnGuayaquil(2026, 12, 2, 12, 0)

  it('escribe y lee la misma franja', () => {
    const ruta = conFranja('/explorar', { inicio, fin })
    expect(ruta).toBe(`/explorar?inicio=${encodeURIComponent(inicio.toISOString())}&fin=${encodeURIComponent(fin.toISOString())}`)
    const leida = leerFranja(new URLSearchParams(ruta.split('?')[1]))
    expect(leida?.inicio.getTime()).toBe(inicio.getTime())
    expect(leida?.fin.getTime()).toBe(fin.getTime())
  })

  it('conserva otros parámetros', () => {
    expect(conFranja('/explorar', { inicio, fin }, { vista: 'kits', tipo: 'space' })).toContain('&vista=kits&tipo=space')
    expect(conFranja('/explorar', null, { vista: 'kits' })).toBe('/explorar?vista=kits')
    expect(conFranja('/explorar', null)).toBe('/explorar')
  })

  it('sin fechas, con fechas inválidas o con fin antes del inicio da null', () => {
    expect(leerFranja(new URLSearchParams(''))).toBeNull()
    expect(leerFranja(new URLSearchParams('inicio=hola&fin=chao'))).toBeNull()
    expect(leerFranja(new URLSearchParams(`inicio=${fin.toISOString()}&fin=${inicio.toISOString()}`))).toBeNull()
  })
})

describe('horario [PROVISIONAL P-09, P-35]', () => {
  it('horas laborables en bloques de 30 min de 08:30 a 17:00 (RN-13, RN-15)', () => {
    const horas = opcionesDeHoras(false)
    expect(horas[0]).toBe('08:30')
    expect(horas.at(-1)).toBe('17:00')
    expect(horas).toHaveLength(18)
    expect(horas.every((h) => /^\d\d:(00|30)$/.test(h))).toBe(true)
  })

  it('computadoras: todas las horas del día (RN-16)', () => {
    const horas = opcionesDeHoras(true)
    expect(horas[0]).toBe('00:00')
    expect(horas.at(-1)).toBe('23:30')
  })

  it('días: solo de lunes a viernes desde hoy, salvo computadoras', () => {
    const dias = opcionesDeDias(AHORA, { dias: 7 })
    // 1 dic (mar) a 7 dic (lun): sin sáb 5 ni dom 6.
    expect(dias.map((d) => d.valor)).toEqual(['2026-12-01', '2026-12-02', '2026-12-03', '2026-12-04', '2026-12-07'])
    expect(opcionesDeDias(AHORA, { dias: 7, fueraDeHorario: true })).toHaveLength(7)
  })

  it('aFecha y aPartesSelector van y vuelven en America/Guayaquil', () => {
    const f = aFecha('2026-12-02', '08:30')
    expect(f.toISOString()).toBe('2026-12-02T13:30:00.000Z')
    expect(aPartesSelector(f)).toEqual({ dia: '2026-12-02', hora: '08:30' })
  })

  it('valida la franja', () => {
    const ok = validarFranja(aFecha('2026-12-02', '10:00'), aFecha('2026-12-02', '12:00'), { ahora: AHORA })
    expect(ok).toBeNull()
    expect(validarFranja(aFecha('2026-12-02', '12:00'), aFecha('2026-12-02', '10:00'), { ahora: AHORA })).toBe('finAntesDeInicio')
    expect(validarFranja(aFecha('2026-12-01', '09:00'), aFecha('2026-12-01', '12:00'), { ahora: AHORA })).toBe('inicioPasado')
    expect(validarFranja(aFecha('2026-12-02', '08:00'), aFecha('2026-12-02', '12:00'), { ahora: AHORA })).toBe('fueraDeHorario')
    expect(validarFranja(aFecha('2026-12-02', '10:00'), aFecha('2026-12-02', '17:30'), { ahora: AHORA })).toBe('fueraDeHorario')
    expect(validarFranja(aFecha('2026-12-05', '10:00'), aFecha('2026-12-05', '12:00'), { ahora: AHORA })).toBe('diaNoLaborable')
    expect(validarFranja(aFecha('2026-12-02', '10:15'), aFecha('2026-12-02', '12:00'), { ahora: AHORA })).toBe('noEsBloque')
    // RN-16: una computadora sí puede de madrugada y en sábado.
    expect(
      validarFranja(aFecha('2026-12-05', '02:00'), aFecha('2026-12-05', '04:00'), { ahora: AHORA, fueraDeHorario: true }),
    ).toBeNull()
  })

  it('sugiere una franja válida a partir de ahora', () => {
    const f = franjaSugerida(AHORA)
    expect(validarFranja(f.inicio, f.fin, { ahora: AHORA })).toBeNull()
    expect(aPartesSelector(f.inicio)).toEqual({ dia: '2026-12-01', hora: '10:30' })
    expect(aPartesSelector(f.fin)).toEqual({ dia: '2026-12-01', hora: '12:30' })
    // Viernes 4 dic a las 17:30: ya no queda hora hoy → lunes 7 dic.
    const tarde = franjaSugerida(fechaEnGuayaquil(2026, 12, 4, 17, 30))
    expect(aPartesSelector(tarde.inicio)).toEqual({ dia: '2026-12-07', hora: '08:30' })
  })
})

describe('feriados', () => {
  const feriados = new Map([['2026-12-25', { es: 'Navidad', en: 'Christmas Day' }]])
  const d = (dia: number) => fechaEnGuayaquil(2026, 12, dia, 10, 0)
  it('bloquea retiro o devolución, también a computadoras, y no los sugiere', () => {
    const opciones = { ahora: d(1), feriados }
    expect(validarFranja(d(25), fechaEnGuayaquil(2026, 12, 25, 12, 0), opciones)).toBe('feriado')
    expect(validarFranja(d(24), d(25), { ...opciones, fueraDeHorario: true })).toBe('feriado')
    expect(validarFranja(d(24), d(28), opciones)).toBeNull()
    expect(franjaSugerida(fechaEnGuayaquil(2026, 12, 24, 18, 0), false, feriados).inicio).toEqual(fechaEnGuayaquil(2026, 12, 28, 8, 30))
  })
})

describe('estado de equipos y unidades (RN-25)', () => {
  const base = { total_units: 3, maintenance_units: 0, stock_units: 0 }
  it('Disponible si hay libres; Mantenimiento si todo está en mantenimiento; si no, Ocupado', () => {
    expect(estadoEquipo(base, 2)).toBe('available')
    expect(estadoEquipo({ ...base, maintenance_units: 3 }, 0)).toBe('maintenance')
    expect(estadoEquipo(base, 0)).toBe('occupied')
    expect(estadoEquipo({ total_units: 0, maintenance_units: 0, stock_units: 4 }, 4)).toBe('available')
  })

  it('una unidad ocupada en la franja cuenta como Ocupado', () => {
    expect(estadoUnidad({ id: 1, status: 'available' }, new Set())).toBe('available')
    expect(estadoUnidad({ id: 1, status: 'available' }, new Set([1]))).toBe('occupied')
    expect(estadoUnidad({ id: 1, status: 'maintenance' }, new Set([1]))).toBe('maintenance')
    expect(estadoUnidad({ id: 1, status: 'occupied' }, new Set())).toBe('occupied')
  })

  it('número de unidad: el "#N" del nombre o la posición (nunca un número del modelo)', () => {
    expect(numeroDeUnidad('Oculus quest #6', 0)).toBe('6')
    expect(numeroDeUnidad('Samsung Galaxy S21 5G # 2', 0)).toBe('2')
    // Datos reales: la mayoría de las unidades se llaman igual que el equipo.
    expect(numeroDeUnidad('Sony Lavalier UWP-D11', 0)).toBe('1')
    expect(numeroDeUnidad('Grabadora portátil Tascam DR-05', 2)).toBe('3')
    expect(numeroDeUnidad('Trípode Manfrotto', 1)).toBe('2')
  })

  it('normaliza para buscar sin mayúsculas ni tildes', () => {
    expect(normalizar('  Cámara ÓPTICA ')).toBe('camara optica')
  })
})

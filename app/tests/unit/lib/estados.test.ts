import { describe, expect, it } from 'vitest'
import {
  ESTADOS_RESERVA,
  ESTADOS_UNIDAD,
  PESTANAS_MIS_RESERVAS,
  SUFIJO_TOKEN_ESTADO,
  TRANSICIONES,
  esEstadoFinal,
  esEstadoReserva,
  puedeTransicionar,
  unidadSeleccionable,
} from '../../../src/lib/estados'

describe('estados de reserva (RN-35)', () => {
  it('son exactamente 8 y Conflicto no es uno de ellos (RN-36)', () => {
    expect(ESTADOS_RESERVA).toHaveLength(8)
    expect(ESTADOS_RESERVA).not.toContain('conflicto')
  })

  it.each([
    ['en_espera', ['aprobada', 'rechazada', 'cancelada']],
    ['aprobada', ['en_curso', 'cancelada', 'no_retirada']],
    ['en_curso', ['finalizada', 'atrasada']],
    ['atrasada', ['finalizada']],
  ] as const)('%s pasa solo a %j', (desde, destinos) => {
    expect([...TRANSICIONES[desde]].sort()).toEqual([...destinos].sort())
  })

  it('rechazada, cancelada, no_retirada y finalizada son finales', () => {
    const finales = ESTADOS_RESERVA.filter(esEstadoFinal)
    expect([...finales].sort()).toEqual(['cancelada', 'finalizada', 'no_retirada', 'rechazada'])
  })

  it('no permite saltos imposibles', () => {
    expect(puedeTransicionar('en_espera', 'en_curso')).toBe(false)
    expect(puedeTransicionar('finalizada', 'en_espera')).toBe(false)
    expect(puedeTransicionar('aprobada', 'en_curso')).toBe(true)
  })

  it('toda transición apunta a un estado válido', () => {
    for (const destinos of Object.values(TRANSICIONES)) {
      for (const d of destinos) expect(esEstadoReserva(d)).toBe(true)
    }
    expect(esEstadoReserva('pendiente')).toBe(false)
  })

  it('las pestañas de Mis reservas cubren los 8 estados sin repetir (DESIGN.md §7)', () => {
    const todos = Object.values(PESTANAS_MIS_RESERVAS).flat()
    expect(todos).toHaveLength(8)
    expect(new Set(todos)).toEqual(new Set(ESTADOS_RESERVA))
  })

  it('cada estado y la marca Conflicto tienen sufijo de token', () => {
    for (const e of [...ESTADOS_RESERVA, 'conflicto'] as const) expect(SUFIJO_TOKEN_ESTADO[e]).toBeTruthy()
  })
})

describe('estados de unidad (RN-25, RN-38)', () => {
  it('solo disponible se puede elegir', () => {
    expect(ESTADOS_UNIDAD.filter(unidadSeleccionable)).toEqual(['disponible'])
  })
})

// Carril B. Estado que se muestra de un equipo o una unidad (RN-25). Solo para mostrar:
// lo que de verdad está libre en una franja lo decide la base (search_availability, carril C).
import type { EstadoUnidad } from '../../lib/estados'

/** Los tres estados que ve el estudiante (RN-25). damaged/lost nunca le llegan (RN-24). */
export type EstadoVisible = Extract<EstadoUnidad, 'available' | 'occupied' | 'maintenance'>

export interface ConteoEquipo {
  total_units: number | null
  maintenance_units: number | null
  stock_units: number | null
}

/** Disponible si queda algo libre; Mantenimiento si todas sus unidades lo están; si no, Ocupado. */
export function estadoEquipo(equipo: ConteoEquipo, libres: number): EstadoVisible {
  if (libres > 0) return 'available'
  const total = equipo.total_units ?? 0
  if (total > 0 && (equipo.maintenance_units ?? 0) === total && (equipo.stock_units ?? 0) === 0) return 'maintenance'
  return 'occupied'
}

/** Estado de una unidad en la franja: mantenimiento manda; ocupada si C dice que está tomada. */
export function estadoUnidad(unidad: { id: number; status: EstadoUnidad }, ocupadasEnFranja: ReadonlySet<number>): EstadoVisible {
  if (unidad.status === 'maintenance') return 'maintenance'
  if (unidad.status !== 'available' || ocupadasEnFranja.has(unidad.id)) return 'occupied'
  return 'available'
}

/** Número que va en el cuadro de unidad (RN-12): el número final del nombre ("#3", "12") o la posición. */
export function numeroDeUnidad(nombre: string, indice: number): string {
  const m = /(\d+)\s*$/.exec(nombre.trim())
  return m?.[1] ?? String(indice + 1)
}

/** Para buscar sin mayúsculas ni tildes. */
export function normalizar(texto: string): string {
  return texto
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .trim()
}

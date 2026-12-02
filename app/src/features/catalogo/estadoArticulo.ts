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

/**
 * Número que va en el cuadro de unidad (RN-12): el "#N" final del nombre ("Oculus quest #6") o, si no
 * lo tiene, la posición (1, 2, 3…). En los datos reales casi todas las unidades se llaman igual que el
 * equipo ("Sony Lavalier UWP-D11"), así que nunca se toma un número del modelo.
 */
export function numeroDeUnidad(nombre: string, indice: number): string {
  const m = /#\s*(\d+)\s*$/.exec(nombre.trim())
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

export type TipoIcono = 'camara' | 'luz' | 'microfono' | 'tripode' | 'caja' | 'kit' | 'espacio'

/** Ícono según el nombre de la categoría (13 categorías del catálogo actual). Sin foto, va este ícono. */
export function tipoIconoDeCategoria(categoria: string | null | undefined): TipoIcono {
  const c = normalizar(categoria ?? '')
  if (/camara|foto|optica|mojo|video/.test(c)) return 'camara'
  if (/luz|luces/.test(c)) return 'luz'
  if (/micro|grabadora|mezcla/.test(c)) return 'microfono'
  if (/tripode|grip/.test(c)) return 'tripode'
  return 'caja'
}

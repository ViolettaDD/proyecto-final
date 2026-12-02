// Carril B. Datos del inventario del administrador (spec 02, CA-16 a CA-18).
// Lee products + assets + stock_items (SELECT público). Cambiar el estado de una unidad es un UPDATE
// de assets que solo deja la política assets_update_admin (is_admin() o app_metadata.role = 'admin').
import { supabase } from '../../lib/supabase'
import type { EstadoUnidad } from '../../lib/estados'

export interface UnidadInventario {
  id: number
  name: string
  serial_number: string | null
  status: EstadoUnidad
}

export interface EquipoInventario {
  id: number
  name: string
  category: string | null
  /** Todas las unidades, también damaged/lost (solo el admin las ve, RN-38). */
  unidades: UnidadInventario[]
  /** Cantidad total de los stock_items del equipo (equipos sin número). */
  stock: number
}

/** Estados que el admin puede poner a mano. "Ocupado" lo ponen las reservas (carril C). */
export const ESTADOS_EDITABLES = ['available', 'maintenance', 'damaged', 'lost'] as const satisfies readonly EstadoUnidad[]
/** Estados que sacan la unidad del catálogo y piden confirmación (RN-24, RN-38). */
export const ESTADOS_QUE_SACAN = ['damaged', 'lost'] as const satisfies readonly EstadoUnidad[]

/** La base no dejó guardar: RLS filtró el UPDATE (0 filas). Pasa con la sesión simulada o sin rol admin. */
export class SinPermisoError extends Error {
  constructor() {
    super('sin-permiso')
    this.name = 'SinPermisoError'
  }
}

export async function cargarInventario(): Promise<EquipoInventario[]> {
  const { data, error } = await supabase
    .from('products')
    .select('id, name, categories(name), assets(id, name, serial_number, status), stock_items(quantity)')
    .order('name')
  if (error) throw error
  return data.map((p) => ({
    id: p.id,
    name: p.name,
    category: p.categories?.name ?? null,
    unidades: [...p.assets].sort((a, b) => a.name.localeCompare(b.name) || a.id - b.id),
    stock: p.stock_items.reduce((total, s) => total + s.quantity, 0),
  }))
}

export async function cambiarEstadoUnidad(id: number, estado: EstadoUnidad): Promise<void> {
  const { data, error } = await supabase.from('assets').update({ status: estado }).eq('id', id).select('id')
  if (error) {
    // 42501 = sin privilegio (p. ej. anon sin permiso de UPDATE).
    if (error.code === '42501') throw new SinPermisoError()
    throw error
  }
  // Con RLS, un UPDATE que la política no deja no da error: devuelve 0 filas.
  if (!data || data.length === 0) throw new SinPermisoError()
}

/**
 * Contador del equipo (D-31): total sin damaged/lost, disponibles y en mantenimiento.
 * [PROVISIONAL P-31] Es el estado ACTUAL: el stock suma entero a disponibles (stock_items no tiene estado)
 * y no se resta lo reservado; eso lo sabrá C con search_availability.
 */
export function contarEquipo(equipo: Pick<EquipoInventario, 'unidades' | 'stock'>) {
  const enCatalogo = equipo.unidades.filter((u) => u.status !== 'damaged' && u.status !== 'lost')
  return {
    total: enCatalogo.length + equipo.stock,
    disponibles: enCatalogo.filter((u) => u.status === 'available').length + equipo.stock,
    mantenimiento: enCatalogo.filter((u) => u.status === 'maintenance').length,
  }
}

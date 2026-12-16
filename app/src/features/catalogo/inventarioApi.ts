// Carril B. Datos del inventario del administrador (spec 02, CA-16 a CA-18).
// Lee products + assets + stock_items (SELECT público). Cambiar el estado de una unidad es un UPDATE
// de assets que solo deja la política assets_update_admin (is_admin() o app_metadata.role = 'admin').
import type { SupabaseClient } from '@supabase/supabase-js'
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
  /** Filas sin número, para cambiar su cantidad (spec 02d CA-5). */
  lotes?: { id: number; quantity: number }[]
  /** false si ninguna unidad ni cantidad está publicada (spec 02d CA-7). */
  publicado?: boolean
}

export interface Categoria {
  id: number
  name: string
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
    .select(
      'id, name, categories(name), assets(id, name, serial_number, status, published_on_web), stock_items(id, quantity, published_on_web)',
    )
    .order('name')
  if (error) throw error
  return data.map((p) => ({
    id: p.id,
    name: p.name,
    category: p.categories?.name ?? null,
    unidades: [...p.assets]
      .sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }) || a.id - b.id)
      .map(({ id, name, serial_number, status }) => ({ id, name, serial_number, status })),
    stock: p.stock_items.reduce((total, s) => total + s.quantity, 0),
    lotes: p.stock_items.map(({ id, quantity }) => ({ id, quantity })).sort((a, b) => a.id - b.id),
    // Un equipo sin unidades ni cantidades todavía no tiene nada que despublicar: cuenta como publicado.
    publicado:
      p.assets.length + p.stock_items.length === 0 ||
      p.assets.some((a) => a.published_on_web) ||
      p.stock_items.some((s) => s.published_on_web),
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

// ---------- Agregar y quitar (spec 02d) ----------

/** Códigos de error de las funciones de la base (catalogo.<codigo>) más 'sin_permiso' y 'red'. */
export type CodigoInventario =
  | 'invalid_name'
  | 'duplicate_name'
  | 'invalid_category'
  | 'invalid_amount'
  | 'has_stock'
  | 'in_use'
  | 'not_found'
  | 'invalid_kind'
  | 'invalid_piece'
  | 'duplicate_piece'
  | 'empty_kit'
  | 'last_piece'
  | 'sin_permiso'
  | 'red'

const CODIGOS_BASE = [
  'invalid_name',
  'duplicate_name',
  'invalid_category',
  'invalid_amount',
  'has_stock',
  'in_use',
  'not_found',
  'invalid_kind',
  'invalid_piece',
  'duplicate_piece',
  'empty_kit',
  'last_piece',
] as const

export class ErrorInventario extends Error {
  readonly codigo: CodigoInventario
  /** En `in_use` de una cantidad: cuánto está reservado. */
  readonly reservado: number | null

  constructor(codigo: CodigoInventario, reservado: number | null = null) {
    super(codigo)
    this.name = 'ErrorInventario'
    this.codigo = codigo
    this.reservado = reservado
  }
}

// Las funciones nuevas todavía no están en database.ts (se genera al aplicar la migración): cliente sin tipos.
const bd = supabase as unknown as SupabaseClient

/** Llama una función de admin del carril B y traduce su error (también la usa kitsApi.ts). */
export async function llamar(funcion: string, args: Record<string, unknown>): Promise<unknown> {
  let respuesta: { data: unknown; error: { message?: string; code?: string; details?: string | null } | null }
  try {
    respuesta = await bd.rpc(funcion, args)
  } catch {
    throw new ErrorInventario('red')
  }
  const { data, error } = respuesta
  if (!error) return data
  const codigo = (error.message ?? '').replace(/^catalogo\./, '')
  if (codigo === 'not_allowed' || error.code === '42501') throw new ErrorInventario('sin_permiso')
  if ((CODIGOS_BASE as readonly string[]).includes(codigo)) {
    const reservado = codigo === 'in_use' && error.details ? Number(error.details) : null
    throw new ErrorInventario(codigo as CodigoInventario, Number.isFinite(reservado) ? reservado : null)
  }
  throw new ErrorInventario('red')
}

export async function cargarCategorias(): Promise<Categoria[]> {
  const { data, error } = await supabase.from('categories').select('id, name').order('name')
  if (error) throw error
  return data
}

export interface EquipoNuevo {
  nombre: string
  categoria: number | null
  /** 'unidades': con número (RN-12); 'cantidad': sin número. */
  tipo: 'unidades' | 'cantidad'
  cuantos: number
}

export async function crearEquipo(e: EquipoNuevo): Promise<number> {
  const id = await llamar('admin_create_product', {
    p_name: e.nombre,
    p_category_id: e.categoria,
    p_units: e.tipo === 'unidades' ? e.cuantos : null,
    p_quantity: e.tipo === 'cantidad' ? e.cuantos : null,
  })
  return Number(id)
}

export async function agregarUnidades(productoId: number, cuantas: number): Promise<void> {
  await llamar('admin_add_units', { p_product_id: productoId, p_count: cuantas })
}

export async function cambiarCantidad(loteId: number, cantidad: number): Promise<void> {
  await llamar('admin_set_stock_quantity', { p_stock_item_id: loteId, p_quantity: cantidad })
}

export async function quitarUnidad(unidadId: number): Promise<void> {
  await llamar('admin_remove_asset', { p_asset_id: unidadId })
}

export async function publicarEquipo(productoId: number, publicado: boolean): Promise<void> {
  await llamar('admin_set_product_published', { p_product_id: productoId, p_published: publicado })
}

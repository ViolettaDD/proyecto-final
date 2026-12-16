// Carril B. Datos de kits y espacios para Inventario (spec 02e, DE-26). Lee kits + kit_items (SELECT público)
// y cambia todo con las funciones de admin de 20261216150000_catalogo_kits_write.sql.
import { supabase } from '../../lib/supabase'
import { ErrorInventario, llamar } from './inventarioApi'

export interface PiezaKit {
  id: number
  productoId: number
  producto: string
  /** null = "cualquier unidad" de ese equipo (P-18). */
  unidadId: number | null
  unidad: string | null
  cantidad: number
}

export interface KitInventario {
  id: number
  name: string
  kind: 'kit' | 'space'
  capacity: number | null
  publicado: boolean
  piezas: PiezaKit[]
}

/** "Incluye N piezas": la suma de las cantidades, como v_kits.parts_count (D-31). */
export const contarPiezas = (kit: Pick<KitInventario, 'piezas'>) => kit.piezas.reduce((total, p) => total + p.cantidad, 0)

export async function cargarKits(): Promise<KitInventario[]> {
  const { data, error } = await supabase
    .from('kits')
    .select('id, name, kind, capacity, published_on_web, kit_items(id, quantity, product_id, asset_id, products(name), assets(name))')
    .order('name')
  if (error) throw error
  return data.map((k) => ({
    id: k.id,
    name: k.name,
    kind: k.kind === 'space' ? 'space' : 'kit',
    capacity: k.capacity,
    publicado: k.published_on_web,
    piezas: [...k.kit_items]
      .sort((a, b) => a.id - b.id)
      .map((i) => ({
        id: i.id,
        productoId: i.product_id,
        producto: i.products?.name ?? '',
        unidadId: i.asset_id,
        unidad: i.assets?.name ?? null,
        cantidad: i.quantity,
      })),
  }))
}

export interface KitNuevo {
  nombre: string
  tipo: 'kit' | 'space'
  capacidad: number | null
}

export async function crearKit(k: KitNuevo): Promise<number> {
  return Number(await llamar('admin_create_kit', { p_name: k.nombre, p_kind: k.tipo, p_capacity: k.capacidad }))
}

export async function renombrarKit(kitId: number, nombre: string): Promise<void> {
  await llamar('admin_rename_kit', { p_kit_id: kitId, p_name: nombre })
}

export async function agregarPieza(kitId: number, productoId: number, unidadId: number | null, cantidad: number): Promise<void> {
  await llamar('admin_add_kit_piece', {
    p_kit_id: kitId,
    p_product_id: productoId,
    p_asset_id: unidadId,
    p_quantity: unidadId === null ? cantidad : 1,
  })
}

export async function quitarPieza(piezaId: number): Promise<void> {
  await llamar('admin_remove_kit_piece', { p_kit_item_id: piezaId })
}

export async function publicarKit(kitId: number, publicado: boolean): Promise<void> {
  await llamar('admin_set_kit_published', { p_kit_id: kitId, p_published: publicado })
}

export async function borrarKit(kitId: number): Promise<void> {
  await llamar('admin_delete_kit', { p_kit_id: kitId })
}

/** Clave de i18n del error al guardar un kit (kits.errores.*). `contexto` dice qué número estaba mal en invalid_amount. */
export function claveErrorKit(err: unknown, contexto?: 'capacidad' | 'cantidad'): string {
  if (!(err instanceof ErrorInventario)) return 'kits.errores.red'
  if (err.codigo === 'invalid_amount' && contexto) {
    return contexto === 'capacidad' ? 'kits.errores.invalid_capacity' : 'kits.errores.invalid_quantity'
  }
  const propios = ['has_stock', 'invalid_category'] as const
  return (propios as readonly string[]).includes(err.codigo) ? 'kits.errores.red' : `kits.errores.${err.codigo}`
}

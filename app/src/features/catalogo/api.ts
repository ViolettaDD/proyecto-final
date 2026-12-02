// Carril B. Lecturas del catálogo (v_catalogo, v_kits, categories, assets, stock_items).
// Todo es SELECT público por RLS; las vistas son security_invoker (migración 20261201120200).
import { supabase } from '../../lib/supabase'
import type { EstadoUnidad } from '../../lib/estados'
import type { Tables } from '../../types/database'

export type EquipoCatalogo = Tables<'v_catalogo'>
export type KitCatalogo = Tables<'v_kits'>
export interface Categoria {
  id: number
  name: string
}

export interface Catalogo {
  equipos: EquipoCatalogo[]
  kits: KitCatalogo[]
  categorias: Categoria[]
}

export interface UnidadDetalle {
  id: number
  name: string
  status: EstadoUnidad
}

export interface StockDetalle {
  id: number
  name: string
  quantity: number
}

export interface DetalleEquipo {
  equipo: EquipoCatalogo
  /** Unidades numeradas visibles para el estudiante: nunca damaged/lost (RN-24). */
  unidades: UnidadDetalle[]
  /** Equipo sin número (por cantidad), si lo hay. */
  stock: StockDetalle | null
}

export async function cargarCatalogo(): Promise<Catalogo> {
  const [equipos, kits, categorias] = await Promise.all([
    supabase.from('v_catalogo').select('*').order('name'),
    supabase.from('v_kits').select('*').order('name'),
    supabase.from('categories').select('id, name').order('name'),
  ])
  if (equipos.error) throw equipos.error
  if (kits.error) throw kits.error
  if (categorias.error) throw categorias.error
  return { equipos: equipos.data, kits: kits.data, categorias: categorias.data }
}

/** null si el equipo no existe o no es visible para el estudiante. */
export async function cargarEquipo(id: number): Promise<DetalleEquipo | null> {
  const { data: equipo, error } = await supabase.from('v_catalogo').select('*').eq('id', id).maybeSingle()
  if (error) throw error
  if (!equipo) return null
  const [unidades, stock] = await Promise.all([
    supabase
      .from('assets')
      .select('id, name, status')
      .eq('product_id', id)
      .eq('published_on_web', true)
      .in('status', ['available', 'occupied', 'maintenance'])
      .order('name')
      .order('id'),
    supabase
      .from('stock_items')
      .select('id, name, quantity')
      .eq('product_id', id)
      .eq('published_on_web', true)
      .order('id')
      .limit(1),
  ])
  if (unidades.error) throw unidades.error
  if (stock.error) throw stock.error
  return { equipo, unidades: unidades.data, stock: stock.data[0] ?? null }
}

/** null si el kit o espacio no existe o no está publicado. */
export async function cargarKit(id: number): Promise<KitCatalogo | null> {
  const { data, error } = await supabase.from('v_kits').select('*').eq('id', id).maybeSingle()
  if (error) throw error
  return data
}

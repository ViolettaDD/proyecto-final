// Carril C. Completa cada artículo del carrito con nombre, foto, unidades y disponibilidad en la franja.
// Lee el catálogo por el contrato de B (v_catalogo, v_kits) y su mismo criterio para numerar unidades.
import { supabase } from '../../lib/supabase'
import { cargarEquipo, cargarKit, type DetalleEquipo, type KitCatalogo } from '../catalogo/api'
import { consultarDisponibilidad } from '../catalogo/disponibilidad'
import {
  estadoUnidad,
  numeroDeUnidad,
  tipoIconoDeCategoria,
  type EstadoVisible,
  type TipoIcono,
} from '../catalogo/estadoArticulo'
import { fotosDe } from '../catalogo/fotos'
import { revisarCarrito } from './api'
import type { Carrito, ItemCarrito, MotivoProblema } from './tipos'

export interface LineaCarrito {
  item: ItemCarrito
  nombre: string
  foto: string | null
  icono: TipoIcono
  /** "2" en "Unidad: 2". */
  unidad: string | null
  /** Unidades del mismo equipo, para cambiarla sin salir del carrito. */
  unidades: { id: number; numero: string; estado: EstadoVisible }[]
  /** Libres en la franja (solo artículos por cantidad). */
  maximo: number
  problema: MotivoProblema | null
}

async function productosDe(tabla: 'assets' | 'stock_items', ids: number[]): Promise<Map<number, number>> {
  if (ids.length === 0) return new Map()
  const { data, error } = await supabase.from(tabla).select('id, product_id').in('id', ids)
  if (error) throw error
  return new Map(data.map((f) => [f.id, f.product_id]))
}

export async function detallarCarrito({ items, inicio, fin }: Carrito): Promise<LineaCarrito[]> {
  const ids = (kind: ItemCarrito['kind']) => items.filter((i) => i.kind === kind).map((i) => i.id)
  const [deUnidad, deStock] = await Promise.all([
    productosDe('assets', ids('asset')),
    productosDe('stock_items', ids('stock_item')),
  ])
  const productos = [...new Set([...deUnidad.values(), ...deStock.values()])]
  const franja = inicio && fin ? { inicio: new Date(inicio), fin: new Date(fin) } : null
  const [equipos, kits, problemas, disponibilidad] = await Promise.all([
    Promise.all(productos.map(async (id) => [id, await cargarEquipo(id)] as const)),
    Promise.all(ids('kit').map(async (id) => [id, await cargarKit(id)] as const)),
    inicio && fin ? revisarCarrito(items, inicio, fin) : new Map<number, MotivoProblema>(),
    franja ? consultarDisponibilidad(franja, { equipos: [], kits: [] }) : null,
  ])
  const equipo = new Map<number, DetalleEquipo | null>(equipos)
  const kit = new Map<number, KitCatalogo | null>(kits)

  return items.map((item, i) => {
    const problema = problemas.get(i) ?? null
    if (item.kind === 'kit') {
      const k = kit.get(item.id)
      return {
        item, problema, nombre: k?.name ?? '', foto: k?.image_url ?? null,
        icono: k?.kind === 'space' ? 'espacio' : 'kit', unidad: null, unidades: [], maximo: 1,
      }
    }
    const d = equipo.get((item.kind === 'asset' ? deUnidad : deStock).get(item.id) ?? -1)
    const unidades =
      item.kind === 'asset'
        ? (d?.unidades ?? []).map((u, n) => ({
            id: u.id,
            numero: numeroDeUnidad(u.name, n),
            estado: estadoUnidad(u, disponibilidad?.unidadesOcupadas ?? new Set()),
          }))
        : []
    return {
      item, problema, unidades,
      nombre: d?.equipo.name ?? '',
      foto: fotosDe(d?.equipo.images, d?.equipo.image_url)[0] ?? null,
      icono: tipoIconoDeCategoria(d?.equipo.category),
      unidad: unidades.find((u) => u.id === item.id)?.numero ?? null,
      maximo:
        item.kind === 'stock_item'
          ? Math.min(d?.stock?.quantity ?? 0, disponibilidad?.libresPorEquipo.get(d?.equipo.id ?? -1) ?? Infinity)
          : 1,
    }
  })
}

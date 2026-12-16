// Carril C. Único archivo que habla con las tablas y funciones de reservas.
import type { SupabaseClient } from '@supabase/supabase-js'
import { supabase } from '../../lib/supabase'
import type { ArticuloReserva, Carrito, ItemCarrito, MotivoProblema, Solicitud, SolicitudConArticulos } from './tipos'

// Lo de C todavía no está en database.ts (se genera al aplicar las migraciones): cliente sin tipos.
const bd = supabase as unknown as SupabaseClient

const COLUMNAS =
  'id, code, status, starts_at, ends_at, student_note, created_at, status_changed_at, approved_at, returned_at, cancelled_by, cancel_reason'

export async function leerCarrito(usuarioId: string): Promise<Carrito | null> {
  const { data, error } = await bd
    .from('carts')
    .select('items, starts_at, ends_at, student_note')
    .eq('profile_id', usuarioId)
    .maybeSingle()
  if (error) throw error
  if (!data) return null
  return {
    items: data.items as ItemCarrito[],
    inicio: data.starts_at as string | null,
    fin: data.ends_at as string | null,
    nota: (data.student_note as string | null) ?? '',
  }
}

export async function guardarCarrito(usuarioId: string, carrito: Carrito): Promise<void> {
  const { error } = await bd.from('carts').upsert({
    profile_id: usuarioId,
    items: carrito.items,
    starts_at: carrito.inicio,
    ends_at: carrito.fin,
    student_note: carrito.nota || null,
    updated_at: new Date().toISOString(),
  })
  if (error) throw error
}

/** Problema de cada artículo en la franja, por su posición en el carrito. Vacío = todo libre. */
export async function revisarCarrito(items: ItemCarrito[], inicio: string, fin: string): Promise<Map<number, MotivoProblema>> {
  const { data, error } = await bd.rpc('check_cart', { p_items: items, p_starts_at: inicio, p_ends_at: fin })
  if (error) throw error
  return new Map((data as { item_index: number; reason: MotivoProblema }[]).map((f) => [f.item_index, f.reason]))
}

/** `clave` es la misma en cada reintento del mismo envío: la base no crea dos reservas. */
export async function enviarSolicitud(carrito: Carrito, clave: string): Promise<number> {
  const { data, error } = await bd.rpc('create_request', {
    p_items: carrito.items,
    p_starts_at: carrito.inicio,
    p_ends_at: carrito.fin,
    p_student_note: carrito.nota || null,
    p_request_key: clave,
  })
  if (error) throw error
  const fila = (data as { reservation_id: number }[])[0]
  if (!fila) throw new Error('create_request sin respuesta')
  return fila.reservation_id
}

export async function cancelarReserva(id: number): Promise<void> {
  const { error } = await bd.rpc('change_request_status', { p_reservation_id: id, p_status: 'cancelled' })
  if (error) throw error
}

async function conArticulos(reservas: Solicitud[]): Promise<SolicitudConArticulos[]> {
  if (reservas.length === 0) return []
  const { data, error } = await bd
    .from('v_reservation_items')
    .select('id, reservation_id, kind, asset_id, stock_item_id, kit_id, quantity, name, unit_label, image_url')
    .in('reservation_id', reservas.map((r) => r.id))
    .order('id')
  if (error) throw error
  const articulos = data as ArticuloReserva[]
  return reservas.map((r) => ({ ...r, articulos: articulos.filter((a) => a.reservation_id === r.id) }))
}

/** Filtra por dueño además de RLS: un admin también pasaría la política y vería las de todos. */
export async function cargarMisReservas(usuarioId: string): Promise<SolicitudConArticulos[]> {
  const { data, error } = await bd
    .from('reservations')
    .select(COLUMNAS)
    .eq('profile_id', usuarioId)
    .order('starts_at', { ascending: false })
  if (error) throw error
  return conArticulos(data as Solicitud[])
}

export interface DetalleReserva {
  reserva: SolicitudConArticulos
  /** RN-19: minutos antes del inicio hasta los que se puede cancelar. */
  minutosParaCancelar: number
  minutosDeTolerancia: number
}

/** null si no existe o es de otra persona (RLS no la devuelve). */
export async function cargarReserva(id: number, usuarioId: string): Promise<DetalleReserva | null> {
  if (!Number.isInteger(id) || id <= 0) return null
  const [fila, ajustes] = await Promise.all([
    bd.from('reservations').select(COLUMNAS).eq('id', id).eq('profile_id', usuarioId).maybeSingle(),
    bd.from('reservation_settings').select('cancel_min_minutes, pickup_tolerance_minutes').single(),
  ])
  if (fila.error) throw fila.error
  if (ajustes.error) throw ajustes.error
  if (!fila.data) return null
  const [reserva] = await conArticulos([fila.data as Solicitud])
  if (!reserva) return null
  return {
    reserva,
    minutosParaCancelar: ajustes.data.cancel_min_minutes as number,
    minutosDeTolerancia: ajustes.data.pickup_tolerance_minutes as number,
  }
}

/**
 * Spec 03 CA-10: última vez que el admin cambió los artículos de cada reserva (evento 'items_changed').
 * RLS deja al estudiante leer solo los eventos de sus reservas.
 */
export async function cargarCambiosDeArticulos(reservas: readonly number[]): Promise<Map<number, string>> {
  if (reservas.length === 0) return new Map()
  const { data, error } = await bd
    .from('reservation_events')
    .select('reservation_id, changed_at')
    .eq('kind', 'items_changed')
    .in('reservation_id', reservas)
  if (error) throw error
  const ultimos = new Map<number, string>()
  for (const e of data as { reservation_id: number; changed_at: string }[]) {
    const previo = ultimos.get(e.reservation_id)
    if (!previo || Date.parse(e.changed_at) > Date.parse(previo)) ultimos.set(e.reservation_id, e.changed_at)
  }
  return ultimos
}

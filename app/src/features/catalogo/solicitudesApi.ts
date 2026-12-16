// Carril B, 2.ª tarea (spec 02b §5). Lee las vistas de C y cambia estados con su función.
// Solo lectura de v_admin_requests / v_today_reservations (RLS de C: filas solo si is_admin())
// y la RPC change_request_status. No escribe tablas de C directamente.
import type { SupabaseClient } from '@supabase/supabase-js'
import { supabase } from '../../lib/supabase'
import type { EstadoReserva } from '../../lib/estados'
import { errorDeEdicion, type ArticuloPayload } from './editarSolicitud'
import { errorDeSolicitud, type SolicitudAdmin, type SolicitudHoy } from './solicitudes'

// Lo de C todavía no está en database.ts (se regenera con npm run db:types): cliente sin tipos, igual que reservas/api.ts.
const clientePorDefecto = supabase as unknown as SupabaseClient

const COLUMNAS =
  'id, code, status, starts_at, ends_at, created_at, status_changed_at, approved_at, returned_at, student_note, cancelled_by, ' +
  'full_name, email, admin_note, has_conflict, conflicts_with, conflicts_with_code, items_count, items'

export async function listarSolicitudes(bd: SupabaseClient = clientePorDefecto): Promise<SolicitudAdmin[]> {
  const { data, error } = await bd.from('v_admin_requests').select(COLUMNAS).order('created_at')
  if (error) throw error
  return data as unknown as SolicitudAdmin[]
}

export async function listarHoy(bd: SupabaseClient = clientePorDefecto): Promise<SolicitudHoy[]> {
  const { data, error } = await bd
    .from('v_today_reservations')
    .select(`${COLUMNAS}, picks_up_today, returns_today`)
    .order('starts_at')
  if (error) throw error
  return data as unknown as SolicitudHoy[]
}

/** CA-4. Cuántas solicitudes están En espera (contador Por revisar). */
export async function contarPorRevisar(bd: SupabaseClient = clientePorDefecto): Promise<number> {
  const { count, error } = await bd
    .from('v_admin_requests')
    .select('id', { count: 'exact', head: true })
    .eq('status', 'pending')
  if (error) throw error
  return count ?? 0
}

/** null si el id no es válido o la solicitud no existe. */
export async function leerSolicitud(id: number, bd: SupabaseClient = clientePorDefecto): Promise<SolicitudAdmin | null> {
  if (!Number.isInteger(id) || id <= 0) return null
  const { data, error } = await bd.from('v_admin_requests').select(COLUMNAS).eq('id', id).maybeSingle()
  if (error) throw error
  return (data as unknown as SolicitudAdmin | null) ?? null
}

/**
 * Spec 02c: reemplaza los artículos de una reserva En espera o Aprobada por la lista final.
 * Lanza un ErrorEdicion tipado (not_allowed, not_found, not_editable, invalid_items, empty_items,
 * unavailable con su detalle, o red).
 */
export async function cambiarArticulos(
  id: number,
  items: readonly ArticuloPayload[],
  bd: SupabaseClient = clientePorDefecto,
): Promise<void> {
  const { error } = await bd.rpc('admin_update_reservation_items', { p_reservation_id: id, p_items: items })
  if (error) throw errorDeEdicion(error)
}

/** Una fila de search_availability (C). */
export interface FilaDisponible {
  kind: 'product' | 'kit' | 'space'
  item_id: number
  name: string
  free_units: number
  units: { asset_id: number; status: string }[] | null
}

/** Spec 02c: busca qué agregar, en la franja de la reserva (search_availability de C, con p_query). */
export async function buscarParaAgregar(
  franja: { inicio: string; fin: string },
  texto: string | null,
  bd: SupabaseClient = clientePorDefecto,
): Promise<FilaDisponible[]> {
  const { data, error } = await bd.rpc('search_availability', {
    p_starts_at: franja.inicio,
    p_ends_at: franja.fin,
    p_query: texto?.trim() || null,
  })
  if (error) throw error
  return (data ?? []) as FilaDisponible[]
}

/** Spec 02c: equipo y tamaño de cada lote sin número (stock_items, lectura pública), para el tope del contador. */
export async function leerLotes(
  ids: readonly number[],
  bd: SupabaseClient = clientePorDefecto,
): Promise<{ id: number; product_id: number; quantity: number }[]> {
  if (ids.length === 0) return []
  const { data, error } = await bd.from('stock_items').select('id, product_id, quantity').in('id', [...ids])
  if (error) throw error
  return (data ?? []) as { id: number; product_id: number; quantity: number }[]
}

/** La nota interna (P-12) solo se guarda junto con un cambio de estado: C no ofrece guardarla sola. */
export async function cambiarEstado(
  id: number,
  estado: EstadoReserva,
  nota?: string,
  bd: SupabaseClient = clientePorDefecto,
): Promise<void> {
  const { error } = await bd.rpc('change_request_status', {
    p_reservation_id: id,
    p_status: estado,
    p_admin_note: nota?.trim() || null,
  })
  if (error) throw errorDeSolicitud(error)
}

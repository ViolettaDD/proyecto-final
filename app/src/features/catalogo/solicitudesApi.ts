// Carril B, 2.ª tarea (spec 02b §5). Lee las vistas de C y cambia estados con su función.
// Solo lectura de v_admin_requests / v_today_reservations (RLS de C: filas solo si is_admin())
// y la RPC change_request_status. No escribe tablas de C directamente.
import type { SupabaseClient } from '@supabase/supabase-js'
import { supabase } from '../../lib/supabase'
import type { EstadoReserva } from '../../lib/estados'
import { errorDeSolicitud, type SolicitudAdmin, type SolicitudHoy } from './solicitudes'

// Lo de C todavía no está en database.ts (se regenera con npm run db:types): cliente sin tipos, igual que reservas/api.ts.
const clientePorDefecto = supabase as unknown as SupabaseClient

const COLUMNAS =
  'id, code, status, starts_at, ends_at, created_at, status_changed_at, returned_at, student_note, cancelled_by, ' +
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

/** null si el id no es válido o la solicitud no existe. */
export async function leerSolicitud(id: number, bd: SupabaseClient = clientePorDefecto): Promise<SolicitudAdmin | null> {
  if (!Number.isInteger(id) || id <= 0) return null
  const { data, error } = await bd.from('v_admin_requests').select(COLUMNAS).eq('id', id).maybeSingle()
  if (error) throw error
  return (data as unknown as SolicitudAdmin | null) ?? null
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

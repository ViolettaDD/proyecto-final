// Datos de la pantalla Estudiantes (admin). Contrato: docs/specs/01-acceso-y-cuentas/contrato.md.
import type { SupabaseClient } from '@supabase/supabase-js'
import type { EstadoCuenta } from '../../lib/estados'
import { supabase } from '../../lib/supabase'
import type { OpcionalesAlta } from './datosAlta'
import { estadoEfectivo } from './estadoCuenta'

export type MotivoBloqueo = 'late_return' | 'damage'

export interface Estudiante {
  id: string
  nombre: string
  correo: string
  codigoBanner: string | null
  /** RN-40 [PROVISIONAL P-45]: opcionales. */
  semestre: number | null
  telefono: string | null
  carrera: string | null
  /** Estado efectivo (un bloqueo vencido cuenta como activa). */
  estado: EstadoCuenta
  bloqueadoHasta: string | null
  motivoBloqueo: MotivoBloqueo | null
}

export interface DatosAlta extends OpcionalesAlta {
  email: string
  full_name: string
  student_code: string | null
}

/** Lo que usa la pantalla; las pruebas inyectan uno falso. Los errores se lanzan tal cual (ver errores.ts). */
export interface RepositorioEstudiantes {
  listar(): Promise<Estudiante[]>
  /** CA-21: correoEnviado = false si la cuenta se creó pero el enlace de acceso no salió. */
  darDeAlta(datos: DatosAlta): Promise<{ correoEnviado: boolean }>
  bloquear(id: string, motivo: MotivoBloqueo): Promise<void>
  desbloquear(id: string): Promise<void>
  /** Baja con ban (RN-04): Edge Function crear-estudiante, action 'deactivate'. */
  darDeBaja(id: string): Promise<void>
  /** Manda otra vez el enlace de acceso (CA-22): action 'send_access'. Lanza 'too_many' si fue hace menos de 1 min. */
  reenviarAcceso(id: string): Promise<void>
}

interface FilaPerfil {
  id: string
  email: string
  full_name: string
  student_code: string | null
  semester: number | null
  phone: string | null
  career: string | null
  account_status: EstadoCuenta
  blocked_until: string | null
  block_reason: MotivoBloqueo | null
}

// `profiles` y las RPC aún no están en database.ts (se regenera con db:types al aplicar el contrato).
const db = supabase as unknown as SupabaseClient

/** Llama a crear-estudiante y lanza su código de error ('already_exists', 'not_found'...) tal cual. */
async function invocarFuncion(body: Record<string, unknown>): Promise<unknown> {
  const { data, error } = await db.functions.invoke('crear-estudiante', { body })
  if (!error) return data
  // FunctionsHttpError trae la respuesta: { error: 'already_exists' | 'invalid_domain' | ... }.
  const respuesta = (error as { context?: unknown }).context
  if (respuesta instanceof Response) {
    const cuerpo = (await respuesta.json().catch(() => null)) as { error?: unknown } | null
    throw typeof cuerpo?.error === 'string' ? cuerpo.error : error
  }
  throw error
}

export const repositorioSupabase: RepositorioEstudiantes = {
  async listar() {
    const { data, error } = await db
      .from('profiles')
      .select('id, email, full_name, student_code, semester, phone, career, account_status, blocked_until, block_reason')
      .eq('role', 'student')
      .order('full_name')
    if (error) throw error
    return ((data ?? []) as FilaPerfil[]).map((f) => {
      const estado = estadoEfectivo(f.account_status, f.blocked_until)
      return {
        id: f.id,
        nombre: f.full_name,
        correo: f.email,
        codigoBanner: f.student_code,
        semestre: f.semester,
        telefono: f.phone,
        carrera: f.career,
        estado,
        bloqueadoHasta: estado === 'blocked' ? f.blocked_until : null,
        motivoBloqueo: estado === 'blocked' ? f.block_reason : null,
      }
    })
  },

  async darDeAlta(datos) {
    const respuesta = (await invocarFuncion({ action: 'create', ...datos })) as { email_sent?: unknown } | null
    return { correoEnviado: respuesta?.email_sent === true }
  },
  async reenviarAcceso(id) {
    await invocarFuncion({ action: 'send_access', user_id: id })
  },

  async darDeBaja(id) {
    await invocarFuncion({ action: 'deactivate', user_id: id })
  },

  async bloquear(id, motivo) {
    const { error } = await db.rpc('block_student', { p_user_id: id, p_reason: motivo })
    if (error) throw error
  },

  async desbloquear(id) {
    const { error } = await db.rpc('unblock_student', { p_user_id: id })
    if (error) throw error
  },
}

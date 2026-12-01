// RN-37: Activa, Bloqueada (hasta una fecha) o Dada de baja.
import type { EstadoCuenta } from '../../lib/estados'

/** RN-22, RN-23 (D-17): dos semanas. [PROVISIONAL P-38] Igual que block_student() en SQL. */
export const DIAS_BLOQUEO = 14

/**
 * Igual que public.effective_status(): un bloqueo vencido cuenta como activa aunque el cron
 * de fin de bloqueos no haya corrido. Bloqueado sin fecha se deja bloqueado.
 */
export function estadoEfectivo(
  estado: EstadoCuenta,
  bloqueadoHasta: string | null,
  ahora: Date = new Date(),
): EstadoCuenta {
  if (estado === 'blocked' && bloqueadoHasta !== null && new Date(bloqueadoHasta) <= ahora) return 'active'
  return estado
}

/** Fecha en que terminaría un bloqueo nuevo (para mostrarla antes de confirmar). */
export function finDeNuevoBloqueo(ahora: Date = new Date()): Date {
  return new Date(ahora.getTime() + DIAS_BLOQUEO * 24 * 60 * 60 * 1000)
}

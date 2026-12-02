// Carril B. Qué días y horas se pueden elegir para retirar y devolver (RN-13, RN-15, RN-16).
// Espejo de public.is_schedule_allowed (migración 20261201120300): la base es la que decide.
// [PROVISIONAL P-09] 08:30–17:00 fijo (HORARIO_LABORAL de lib/fechas.ts), todavía no editable por el admin.
// [PROVISIONAL P-35] días laborables de lunes a viernes, fijos, todavía no configurables.
import {
  HORARIO_LABORAL,
  MINUTOS_POR_BLOQUE,
  esInicioDeBloque,
  fechaEnGuayaquil,
  generarBloques,
  partesEnGuayaquil,
} from '../../lib/fechas'
import { SIN_FERIADOS, type Feriados } from '../reservas/feriados'
import type { Franja } from './fechaUrl'

/** [PROVISIONAL P-35] 1 = lunes … 5 = viernes (0 = domingo, como Date). */
export const DIAS_LABORABLES: readonly number[] = [1, 2, 3, 4, 5]

export interface OpcionDia {
  /** "2026-12-02" (día de calendario en Guayaquil). */
  valor: string
  fecha: Date
}

export type ErrorFranja = 'inicioPasado' | 'finAntesDeInicio' | 'noEsBloque' | 'diaNoLaborable' | 'feriado' | 'fueraDeHorario'

const dos = (n: number) => String(n).padStart(2, '0')

export function opcionesDeHoras(fueraDeHorario: boolean): string[] {
  return fueraDeHorario ? generarBloques('00:00', '23:30') : generarBloques(HORARIO_LABORAL.desde, HORARIO_LABORAL.hasta)
}

/** Días desde hoy (en Guayaquil) durante `dias` días de calendario; solo laborables salvo RN-16. */
export function opcionesDeDias(ahora: Date, { dias = 30, fueraDeHorario = false } = {}): OpcionDia[] {
  const hoy = partesEnGuayaquil(ahora)
  const opciones: OpcionDia[] = []
  for (let i = 0; i < dias; i++) {
    const fecha = fechaEnGuayaquil(hoy.anio, hoy.mes, hoy.dia + i, 12, 0)
    const p = partesEnGuayaquil(fecha)
    if (!fueraDeHorario && !DIAS_LABORABLES.includes(p.diaSemana)) continue
    opciones.push({ valor: `${p.anio}-${dos(p.mes)}-${dos(p.dia)}`, fecha })
  }
  return opciones
}

/** "2026-12-02" + "08:30" → instante en America/Guayaquil. */
export function aFecha(dia: string, hora: string): Date {
  const [anio = 0, mes = 1, d = 1] = dia.split('-').map(Number)
  const [h = 0, m = 0] = hora.split(':').map(Number)
  return fechaEnGuayaquil(anio, mes, d, h, m)
}

export function aPartesSelector(fecha: Date): { dia: string; hora: string } {
  const p = partesEnGuayaquil(fecha)
  return { dia: `${p.anio}-${dos(p.mes)}-${dos(p.dia)}`, hora: `${dos(p.hora)}:${dos(p.minuto)}` }
}

const minutosDelDia = (fecha: Date) => {
  const p = partesEnGuayaquil(fecha)
  return p.hora * 60 + p.minuto
}
const aMinutos = (hhmm: string) => {
  const [h = 0, m = 0] = hhmm.split(':').map(Number)
  return h * 60 + m
}

function dentroDeHorario(fecha: Date): boolean {
  const min = minutosDelDia(fecha)
  return min >= aMinutos(HORARIO_LABORAL.desde) && min <= aMinutos(HORARIO_LABORAL.hasta)
}

/** null si la franja se puede pedir; si no, el motivo (el texto lo pone i18n). */
export function validarFranja(
  inicio: Date,
  fin: Date,
  {
    ahora = new Date(),
    fueraDeHorario = false,
    feriados = SIN_FERIADOS,
  }: { ahora?: Date; fueraDeHorario?: boolean; feriados?: Feriados } = {},
): ErrorFranja | null {
  if (inicio < ahora) return 'inicioPasado'
  if (fin <= inicio) return 'finAntesDeInicio'
  if (!esInicioDeBloque(inicio) || !esInicioDeBloque(fin)) return 'noEsBloque'
  // Antes que RN-16: los feriados también cierran para las computadoras [PROVISIONAL].
  if ([inicio, fin].some((f) => feriados.has(aPartesSelector(f).dia))) return 'feriado'
  if (fueraDeHorario) return null // RN-16
  const laborable = (f: Date) => DIAS_LABORABLES.includes(partesEnGuayaquil(f).diaSemana)
  if (!laborable(inicio) || !laborable(fin)) return 'diaNoLaborable'
  if (!dentroDeHorario(inicio) || !dentroDeHorario(fin)) return 'fueraDeHorario'
  return null
}

/** Primera franja válida desde ahora: la siguiente hora libre y 2 h después (o hasta el cierre). */
export function franjaSugerida(ahora: Date, fueraDeHorario = false, feriados: Feriados = SIN_FERIADOS): Franja {
  const horas = opcionesDeHoras(fueraDeHorario)
  for (const dia of opcionesDeDias(ahora, { dias: 30, fueraDeHorario })) {
    if (feriados.has(dia.valor)) continue
    const libres = horas.filter((h) => aFecha(dia.valor, h) > ahora)
    // Hace falta al menos una hora después del retiro, el mismo día.
    if (libres.length < 2) continue
    const horaInicio = libres[0] ?? horas[0] ?? HORARIO_LABORAL.desde
    const inicio = aFecha(dia.valor, horaInicio)
    const ultima = aFecha(dia.valor, horas.at(-1) ?? HORARIO_LABORAL.hasta)
    const dosHoras = new Date(inicio.getTime() + 4 * MINUTOS_POR_BLOQUE * 60_000)
    return { inicio, fin: dosHoras < ultima ? dosHoras : ultima }
  }
  // Sin días en 30 días (no pasa con lunes a viernes): una franja mañana a la apertura.
  const hoy = partesEnGuayaquil(ahora)
  const inicio = fechaEnGuayaquil(hoy.anio, hoy.mes, hoy.dia + 1, 8, 30)
  return { inicio, fin: new Date(inicio.getTime() + 4 * MINUTOS_POR_BLOQUE * 60_000) }
}

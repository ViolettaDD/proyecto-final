// Fechas y horas según DESIGN.md §8. Siempre en America/Guayaquil (no se muestra la zona),
// horas en 24 h (RN-14) y bloques de 30 min (RN-13). Usa SOLO estas funciones para mostrar fechas.

export const ZONA_HORARIA = 'America/Guayaquil'
export const MINUTOS_POR_BLOQUE = 30
export type Idioma = 'es' | 'en'

const DIAS_CORTOS = {
  es: ['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb'],
  en: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
} as const
const DIAS_LARGOS = {
  es: ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'],
  en: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
} as const
const MESES_CORTOS = {
  es: ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'],
  en: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
} as const
const MESES_LARGOS = {
  es: ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'],
  en: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'],
} as const

export interface PartesFecha {
  anio: number
  mes: number // 1-12
  dia: number
  hora: number // 0-23
  minuto: number
  diaSemana: number // 0 = domingo
}

const formateadorPartes = new Intl.DateTimeFormat('en-US', {
  timeZone: ZONA_HORARIA,
  year: 'numeric',
  month: 'numeric',
  day: 'numeric',
  hour: 'numeric',
  minute: 'numeric',
  hourCycle: 'h23',
})

/** Año, mes, día, hora y minuto de un instante, vistos en America/Guayaquil. */
export function partesEnGuayaquil(fecha: Date): PartesFecha {
  const p: Record<string, number> = {}
  for (const { type, value } of formateadorPartes.formatToParts(fecha)) {
    if (type !== 'literal') p[type] = Number(value)
  }
  const anio = p.year ?? 0
  const mes = p.month ?? 1
  const dia = p.day ?? 1
  const diaSemana = new Date(Date.UTC(anio, mes - 1, dia)).getUTCDay()
  return { anio, mes, dia, hora: (p.hour ?? 0) % 24, minuto: p.minute ?? 0, diaSemana }
}

/** Instante que corresponde a una fecha y hora de reloj en Guayaquil (UTC−5, sin horario de verano). */
export function fechaEnGuayaquil(anio: number, mes: number, dia: number, hora = 0, minuto = 0): Date {
  return new Date(Date.UTC(anio, mes - 1, dia, hora + 5, minuto))
}

const dos = (n: number) => String(n).padStart(2, '0')

/** "08:30", "17:00". Nunca AM/PM (RN-14). */
export function formatearHora(fecha: Date): string {
  const { hora, minuto } = partesEnGuayaquil(fecha)
  return `${dos(hora)}:${dos(minuto)}`
}

/** "10:00–12:30" (guion corto, sin espacios). */
export function formatearRangoHoras(inicio: Date, fin: Date): string {
  return `${formatearHora(inicio)}–${formatearHora(fin)}`
}

/** es: "mié 2 dic" · en: "Wed, Dec 2". */
export function formatearFechaCorta(fecha: Date, idioma: Idioma = 'es'): string {
  const { mes, dia, diaSemana } = partesEnGuayaquil(fecha)
  const d = DIAS_CORTOS[idioma][diaSemana]
  const m = MESES_CORTOS[idioma][mes - 1]
  return idioma === 'es' ? `${d} ${dia} ${m}` : `${d}, ${m} ${dia}`
}

/** es: "miércoles 2 de diciembre de 2026" · en: "Wednesday, December 2, 2026". */
export function formatearFechaCompleta(fecha: Date, idioma: Idioma = 'es'): string {
  const { anio, mes, dia, diaSemana } = partesEnGuayaquil(fecha)
  const d = DIAS_LARGOS[idioma][diaSemana]
  const m = MESES_LARGOS[idioma][mes - 1]
  return idioma === 'es' ? `${d} ${dia} de ${m} de ${anio}` : `${d}, ${m} ${dia}, ${anio}`
}

/**
 * es: "15 – 17 nov 2026", "30 nov – 2 dic 2026", "30 dic 2026 – 2 ene 2027".
 * en: "Nov 15 – 17, 2026", "Nov 30 – Dec 2, 2026", "Dec 30, 2026 – Jan 2, 2027".
 */
export function formatearRangoFechas(inicio: Date, fin: Date, idioma: Idioma = 'es'): string {
  const a = partesEnGuayaquil(inicio)
  const b = partesEnGuayaquil(fin)
  const mA = MESES_CORTOS[idioma][a.mes - 1]
  const mB = MESES_CORTOS[idioma][b.mes - 1]
  const mismoAnio = a.anio === b.anio
  const mismoMes = mismoAnio && a.mes === b.mes
  if (idioma === 'es') {
    if (mismoMes) return a.dia === b.dia ? `${a.dia} ${mA} ${a.anio}` : `${a.dia} – ${b.dia} ${mB} ${b.anio}`
    if (mismoAnio) return `${a.dia} ${mA} – ${b.dia} ${mB} ${b.anio}`
    return `${a.dia} ${mA} ${a.anio} – ${b.dia} ${mB} ${b.anio}`
  }
  if (mismoMes) return a.dia === b.dia ? `${mA} ${a.dia}, ${a.anio}` : `${mA} ${a.dia} – ${b.dia}, ${b.anio}`
  if (mismoAnio) return `${mA} ${a.dia} – ${mB} ${b.dia}, ${b.anio}`
  return `${mA} ${a.dia}, ${a.anio} – ${mB} ${b.dia}, ${b.anio}`
}

/** "2 h 30 min", "45 min", "3 h" (nunca "2.5 horas"). */
export function formatearDuracion(minutos: number): string {
  const total = Math.max(0, Math.round(minutos))
  const h = Math.floor(total / 60)
  const m = total % 60
  if (h === 0) return `${m} min`
  return m === 0 ? `${h} h` : `${h} h ${m} min`
}

/** "#R-10458" (DESIGN.md §8). */
export function formatearCodigoReserva(codigo: number): string {
  return `#R-${String(codigo).padStart(5, '0')}`
}

/** "hoy" | "manana" | null, comparando días de calendario en Guayaquil. El texto lo pone i18n. */
export function diaRelativo(fecha: Date, ahora: Date = new Date()): 'hoy' | 'manana' | null {
  const f = partesEnGuayaquil(fecha)
  const h = partesEnGuayaquil(ahora)
  const dias = Math.round(
    (Date.UTC(f.anio, f.mes - 1, f.dia) - Date.UTC(h.anio, h.mes - 1, h.dia)) / 86_400_000,
  )
  if (dias === 0) return 'hoy'
  if (dias === 1) return 'manana'
  return null
}

/** RN-13: true si el instante cae justo en un bloque de 30 min (minuto 00 o 30, sin segundos). */
export function esInicioDeBloque(fecha: Date): boolean {
  const { minuto } = partesEnGuayaquil(fecha)
  return minuto % MINUTOS_POR_BLOQUE === 0 && fecha.getUTCSeconds() === 0 && fecha.getUTCMilliseconds() === 0
}

/**
 * Lista de horas "HH:MM" cada 30 min entre desde y hasta, ambos incluidos.
 * Ej.: generarBloques('08:30', '17:00') → ['08:30', '09:00', …, '17:00'] (RN-13, RN-15).
 */
export function generarBloques(desde = '00:00', hasta = '23:30'): string[] {
  const aMin = (t: string) => {
    const [h = 0, m = 0] = t.split(':').map(Number)
    return h * 60 + m
  }
  const bloques: string[] = []
  for (let t = aMin(desde); t <= aMin(hasta); t += MINUTOS_POR_BLOQUE) {
    bloques.push(`${dos(Math.floor(t / 60))}:${dos(t % 60)}`)
  }
  return bloques
}

/** Horario laboral de retiro y devolución (RN-15). [PROVISIONAL P-09] configurable por el admin. */
export const HORARIO_LABORAL = { desde: '08:30', hasta: '17:00' } as const

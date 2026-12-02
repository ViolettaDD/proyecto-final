// Calendario de "Selecciona la fecha" (DESIGN.md §7, Campos). Pedido por Ariana el 2 dic 2026.
// Muestra un mes, marca el rango retiro–devolución y desactiva los días que no se pueden elegir.
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { fechaEnGuayaquil, formatearFechaCompleta } from '../../lib/fechas'
import type { Feriados } from '../reservas/feriados'
import { idiomaDe } from './formato'
import estilos from './Calendario.module.css'

export interface CalendarioProps {
  /** "2026-12-02". Días de calendario en Guayaquil; se comparan como texto. */
  hoy: string
  inicio: string
  fin: string
  /** El día que se está cambiando: va en el ícono y decide el mes que se abre. */
  activo: string
  disponible: (dia: string) => boolean
  feriados: Feriados
  onElegir: (dia: string) => void
}

const ANIOS_VISIBLES = 3
const dos = (n: number) => String(n).padStart(2, '0')
const numero = (dia: string) => Number(dia.slice(8))
/** Meses contados desde el año 0, para sumar y comparar sin casos especiales en diciembre. */
const aIndice = (dia: string) => Number(dia.slice(0, 4)) * 12 + Number(dia.slice(5, 7)) - 1

export function Calendario({ hoy, inicio, fin, activo, disponible, feriados, onElegir }: CalendarioProps) {
  const { t, i18n } = useTranslation('catalogo')
  const idioma = idiomaDe(i18n.resolvedLanguage)
  const primero = aIndice(hoy)
  const ultimo = (Math.floor(primero / 12) + ANIOS_VISIBLES) * 12 - 1
  const [indice, setIndice] = useState(() => aIndice(activo))
  const irA = (n: number) => setIndice(Math.min(Math.max(n, primero), ultimo))
  const anio = Math.floor(indice / 12)
  const mes = indice % 12

  const nombreMes = new Intl.DateTimeFormat(idioma, { month: 'long', timeZone: 'UTC' })
  const nombreDia = new Intl.DateTimeFormat(idioma, { weekday: 'short', timeZone: 'UTC' })
  // 4 de enero de 2026 fue domingo.
  const semana = Array.from({ length: 7 }, (_, i) => nombreDia.format(new Date(Date.UTC(2026, 0, 4 + i))).replace('.', ''))
  const huecos = new Date(Date.UTC(anio, mes, 1)).getUTCDay()
  const total = new Date(Date.UTC(anio, mes + 1, 0)).getUTCDate()

  const delMes = [...feriados].filter(([dia]) => aIndice(dia) === indice).sort(([a], [b]) => a.localeCompare(b))

  return (
    <div className={estilos.calendario}>
      <div className={estilos.cabecera}>
        <button type="button" className={estilos.flecha} aria-label={t('fecha.mesAnterior')} disabled={indice <= primero} onClick={() => irA(indice - 1)}>
          <span aria-hidden="true">‹</span>
        </button>
        <select className={estilos.mes} aria-label={t('fecha.mes')} value={mes} onChange={(e) => irA(anio * 12 + Number(e.target.value))}>
          {Array.from({ length: 12 }, (_, m) => (
            <option key={m} value={m} disabled={anio * 12 + m < primero}>
              {nombreMes.format(new Date(Date.UTC(2026, m, 1)))}
            </option>
          ))}
        </select>
        <select className={estilos.anio} aria-label={t('fecha.anio')} value={anio} onChange={(e) => irA(Number(e.target.value) * 12 + mes)}>
          {Array.from({ length: ANIOS_VISIBLES }, (_, i) => Math.floor(primero / 12) + i).map((a) => (
            <option key={a} value={a}>{a}</option>
          ))}
        </select>
        <button type="button" className={estilos.flecha} aria-label={t('fecha.mesSiguiente')} disabled={indice >= ultimo} onClick={() => irA(indice + 1)}>
          <span aria-hidden="true">›</span>
        </button>
        <span className={`numeros ${estilos.hoja}`} aria-hidden="true">{dos(numero(activo))}</span>
      </div>

      <div className={estilos.semana} aria-hidden="true">
        {semana.map((d) => <span key={d}>{d}</span>)}
      </div>
      <div className={`numeros ${estilos.dias}`} role="group" aria-label={`${nombreMes.format(new Date(Date.UTC(anio, mes, 1)))} ${anio}`}>
        {Array.from({ length: total }, (_, i) => {
          const dia = `${anio}-${dos(mes + 1)}-${dos(i + 1)}`
          const extremo = dia === inicio || dia === fin
          const feriado = feriados.get(dia)?.[idioma]
          const fecha = formatearFechaCompleta(fechaEnGuayaquil(anio, mes + 1, i + 1, 12), idioma)
          const clases = [estilos.dia, feriado ? estilos.feriado : '', dia > inicio && dia < fin ? estilos.enRango : '', extremo ? estilos.elegido : '', dia === hoy ? estilos.hoy : '']
          return (
            <button
              key={dia}
              type="button"
              className={clases.filter(Boolean).join(' ')}
              style={i === 0 ? { gridColumnStart: huecos + 1 } : undefined}
              disabled={!disponible(dia)}
              aria-pressed={extremo}
              aria-current={dia === hoy ? 'date' : undefined}
              aria-label={feriado ? t('fecha.diaFeriado', { fecha, feriado }) : fecha}
              title={feriado}
              onClick={() => onElegir(dia)}
            >
              {dos(i + 1)}
            </button>
          )
        })}
      </div>
      {delMes.length > 0 && (
        <ul className={`numeros ${estilos.feriados}`} aria-label={t('fecha.feriados')}>
          {delMes.map(([dia, f]) => (
            <li key={dia}>
              <strong>{dos(numero(dia))}</strong> {f[idioma]}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

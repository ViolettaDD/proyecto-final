// Carril B. "Selecciona la fecha" (DESIGN.md §7, Campos): día y hora de retiro y de devolución,
// en bloques de 30 min (RN-13), solo 08:30–17:00 y lunes a viernes (RN-15) salvo computadoras (RN-16).
// El día se elige en un calendario; se escribe con lib/fechas.ts ("mié 2 dic", §8).
import { useId, useMemo, useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { Boton } from '../../components/Boton'
import { formatearFechaCorta, partesEnGuayaquil } from '../../lib/fechas'
import { useFeriados, type Feriados } from '../reservas/feriados'
import { Calendario } from './Calendario'
import type { Franja } from './fechaUrl'
import { idiomaDe } from './formato'
import {
  DIAS_LABORABLES,
  aFecha,
  aPartesSelector,
  franjaSugerida,
  opcionesDeHoras,
  validarFranja,
  type ErrorFranja,
} from './horario'
import estilos from './SelectorFecha.module.css'

export interface SelectorFechaProps {
  /** Franja actual (de la URL), si hay. */
  franja: Franja | null
  onElegir: (franja: Franja) => void
  /** RN-16: computadoras, cualquier hora y día. */
  fueraDeHorario?: boolean
  /** Texto del botón; por defecto "Ver disponibles". */
  textoBoton?: string
}

/** Al llegar los feriados se vuelve a montar, para no sugerir uno. La barra ya los pide al entrar. */
export function SelectorFecha(props: SelectorFechaProps) {
  const feriados = useFeriados()
  return <Selector key={feriados.size} {...props} feriados={feriados} />
}

function Selector({
  franja,
  onElegir,
  fueraDeHorario = false,
  textoBoton,
  feriados,
}: SelectorFechaProps & { feriados: Feriados }) {
  const { t, i18n } = useTranslation('catalogo')
  const idioma = idiomaDe(i18n.resolvedLanguage)
  const id = useId()
  const [ahora] = useState(() => new Date())
  const horas = useMemo(() => opcionesDeHoras(fueraDeHorario), [fueraDeHorario])
  const [eligiendo, setEligiendo] = useState<'diaInicio' | 'diaFin'>('diaInicio')

  /** Con alguna hora por delante y, salvo computadoras (RN-16), de lunes a viernes [PROVISIONAL P-35]. */
  const sePuede = (dia: string) => {
    const cierre = aFecha(dia, horas.at(-1) ?? '17:00')
    return cierre > ahora && !feriados.has(dia) && (fueraDeHorario || DIAS_LABORABLES.includes(partesEnGuayaquil(cierre).diaSemana))
  }

  const [valores, setValores] = useState(() => {
    const inicial = franja ?? franjaSugerida(ahora, fueraDeHorario, feriados)
    const a = aPartesSelector(inicial.inicio)
    const b = aPartesSelector(inicial.fin)
    const valido = (p: { dia: string; hora: string }) => sePuede(p.dia) && horas.includes(p.hora)
    if (valido(a) && valido(b)) return { diaInicio: a.dia, horaInicio: a.hora, diaFin: b.dia, horaFin: b.hora }
    const s = franjaSugerida(ahora, fueraDeHorario, feriados)
    const sa = aPartesSelector(s.inicio)
    const sb = aPartesSelector(s.fin)
    return { diaInicio: sa.dia, horaInicio: sa.hora, diaFin: sb.dia, horaFin: sb.hora }
  })
  const [error, setError] = useState<ErrorFranja | null>(null)
  const idError = `${id}-error`
  const idAyuda = `${id}-ayuda`

  const cambiarHora = (campo: 'horaInicio' | 'horaFin', valor: string) => {
    setValores((v) => ({ ...v, [campo]: valor }))
    setError(null)
  }

  const elegirDia = (dia: string) => {
    setError(null)
    if (eligiendo === 'diaFin') {
      setValores((v) => ({ ...v, diaFin: dia }))
      return
    }
    // La devolución nunca queda antes del retiro; luego se pasa solo a elegirla.
    setValores((v) => ({ ...v, diaInicio: dia, diaFin: v.diaFin < dia ? dia : v.diaFin }))
    setEligiendo('diaFin')
  }

  const enviar = (evento: FormEvent) => {
    evento.preventDefault()
    const inicio = aFecha(valores.diaInicio, valores.horaInicio)
    const fin = aFecha(valores.diaFin, valores.horaFin)
    const problema = validarFranja(inicio, fin, { ahora: new Date(), fueraDeHorario, feriados })
    if (problema) {
      setError(problema)
      return
    }
    onElegir({ inicio, fin })
  }

  const describedBy = [idAyuda, error ? idError : ''].filter(Boolean).join(' ')
  // Qué grupo marcar como inválido: el retiro, la devolución o los dos.
  const malInicio = error !== null && error !== 'finAntesDeInicio'
  const malFin = error !== null && error !== 'inicioPasado'

  const grupo = (campoDia: 'diaInicio' | 'diaFin', campoHora: 'horaInicio' | 'horaFin', titulo: string, invalido: boolean) => (
    <fieldset className={estilos.grupo}>
      <legend className={estilos.leyenda}>{titulo}</legend>
      <div className={estilos.fila}>
        <div className={estilos.campo}>
          <span className={estilos.etiqueta} id={`${id}-${campoDia}`}>{t('fecha.dia')}</span>
          <button
            type="button"
            id={`${id}-${campoDia}-valor`}
            className={estilos.botonDia}
            aria-pressed={eligiendo === campoDia}
            aria-labelledby={`${id}-${campoDia} ${id}-${campoDia}-valor`}
            aria-describedby={describedBy}
            onClick={() => setEligiendo(campoDia)}
          >
            {formatearFechaCorta(aFecha(valores[campoDia], '12:00'), idioma)}
          </button>
        </div>
        <label className={estilos.campo}>
          <span className={estilos.etiqueta}>{t('fecha.hora')}</span>
          <select
            className={estilos.lista}
            value={valores[campoHora]}
            onChange={(e) => cambiarHora(campoHora, e.target.value)}
            aria-invalid={invalido ? true : undefined}
            aria-describedby={describedBy}
          >
            {horas.map((h) => (
              <option key={h} value={h}>{h}</option>
            ))}
          </select>
        </label>
      </div>
    </fieldset>
  )

  return (
    <form className={estilos.selector} onSubmit={enviar} noValidate>
      <div className={estilos.grupos}>
        {grupo('diaInicio', 'horaInicio', t('fecha.retiro'), malInicio)}
        {grupo('diaFin', 'horaFin', t('fecha.devolucion'), malFin)}
      </div>
      <p className={estilos.indicacion} aria-live="polite">
        {t(eligiendo === 'diaInicio' ? 'fecha.eligeRetiro' : 'fecha.eligeDevolucion')}
      </p>
      <Calendario
        key={eligiendo}
        hoy={aPartesSelector(ahora).dia}
        inicio={valores.diaInicio}
        fin={valores.diaFin}
        activo={valores[eligiendo]}
        feriados={feriados}
        disponible={(dia) => sePuede(dia) && (eligiendo === 'diaInicio' || dia >= valores.diaInicio)}
        onElegir={elegirDia}
      />
      <p id={idAyuda} className={estilos.ayuda}>
        {fueraDeHorario ? t('fecha.ayudaFueraDeHorario') : t('fecha.ayudaHorario')}
      </p>
      {error && (
        <p id={idError} className={estilos.error} role="alert">
          <span aria-hidden="true">⚠ </span>
          {t(`fecha.errores.${error}`)}
        </p>
      )}
      <Boton type="submit" ancho>
        {textoBoton ?? t('fecha.verDisponibles')}
      </Boton>
    </form>
  )
}

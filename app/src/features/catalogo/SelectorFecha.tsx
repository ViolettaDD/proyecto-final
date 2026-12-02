// Carril B. "Selecciona la fecha" (DESIGN.md §7, Campos): día y hora de retiro y de devolución,
// en bloques de 30 min (RN-13), solo 08:30–17:00 y lunes a viernes (RN-15) salvo computadoras (RN-16).
// Los días se escriben con lib/fechas.ts ("mié 2 dic", §8) para no depender del formato del navegador.
import { useId, useMemo, useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { Boton } from '../../components/Boton'
import { formatearFechaCorta } from '../../lib/fechas'
import type { Franja } from './fechaUrl'
import { idiomaDe } from './formato'
import {
  aFecha,
  aPartesSelector,
  franjaSugerida,
  opcionesDeDias,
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

export function SelectorFecha({ franja, onElegir, fueraDeHorario = false, textoBoton }: SelectorFechaProps) {
  const { t, i18n } = useTranslation('catalogo')
  const idioma = idiomaDe(i18n.resolvedLanguage)
  const id = useId()
  const [ahora] = useState(() => new Date())
  const dias = useMemo(() => opcionesDeDias(ahora, { dias: 30, fueraDeHorario }), [ahora, fueraDeHorario])
  const horas = useMemo(() => opcionesDeHoras(fueraDeHorario), [fueraDeHorario])

  const [valores, setValores] = useState(() => {
    const inicial = franja ?? franjaSugerida(ahora, fueraDeHorario)
    const a = aPartesSelector(inicial.inicio)
    const b = aPartesSelector(inicial.fin)
    const valido = (p: { dia: string; hora: string }) => dias.some((d) => d.valor === p.dia) && horas.includes(p.hora)
    if (valido(a) && valido(b)) return { diaInicio: a.dia, horaInicio: a.hora, diaFin: b.dia, horaFin: b.hora }
    const s = franjaSugerida(ahora, fueraDeHorario)
    const sa = aPartesSelector(s.inicio)
    const sb = aPartesSelector(s.fin)
    return { diaInicio: sa.dia, horaInicio: sa.hora, diaFin: sb.dia, horaFin: sb.hora }
  })
  const [error, setError] = useState<ErrorFranja | null>(null)
  const idError = `${id}-error`
  const idAyuda = `${id}-ayuda`

  const cambiar = (campo: keyof typeof valores) => (valor: string) => {
    setValores((v) => ({ ...v, [campo]: valor }))
    setError(null)
  }

  const enviar = (evento: FormEvent) => {
    evento.preventDefault()
    const inicio = aFecha(valores.diaInicio, valores.horaInicio)
    const fin = aFecha(valores.diaFin, valores.horaFin)
    const problema = validarFranja(inicio, fin, { ahora: new Date(), fueraDeHorario })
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

  const lista = (
    etiqueta: string,
    valor: string,
    onCambio: (v: string) => void,
    opciones: { valor: string; texto: string }[],
    invalido: boolean,
  ) => (
    <label className={estilos.campo}>
      <span className={estilos.etiqueta}>{etiqueta}</span>
      <select
        className={estilos.lista}
        value={valor}
        onChange={(e) => onCambio(e.target.value)}
        aria-invalid={invalido ? true : undefined}
        aria-describedby={describedBy}
      >
        {opciones.map((o) => (
          <option key={o.valor} value={o.valor}>
            {o.texto}
          </option>
        ))}
      </select>
    </label>
  )

  const opcionesDia = dias.map((d) => ({ valor: d.valor, texto: formatearFechaCorta(d.fecha, idioma) }))
  const opcionesHora = horas.map((h) => ({ valor: h, texto: h }))

  return (
    <form className={estilos.selector} onSubmit={enviar} noValidate>
      <fieldset className={estilos.grupo}>
        <legend className={estilos.leyenda}>{t('fecha.retiro')}</legend>
        <div className={estilos.fila}>
          {lista(t('fecha.dia'), valores.diaInicio, cambiar('diaInicio'), opcionesDia, malInicio)}
          {lista(t('fecha.hora'), valores.horaInicio, cambiar('horaInicio'), opcionesHora, malInicio)}
        </div>
      </fieldset>
      <fieldset className={estilos.grupo}>
        <legend className={estilos.leyenda}>{t('fecha.devolucion')}</legend>
        <div className={estilos.fila}>
          {lista(t('fecha.dia'), valores.diaFin, cambiar('diaFin'), opcionesDia, malFin)}
          {lista(t('fecha.hora'), valores.horaFin, cambiar('horaFin'), opcionesHora, malFin)}
        </div>
      </fieldset>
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

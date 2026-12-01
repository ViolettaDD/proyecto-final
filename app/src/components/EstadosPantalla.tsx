import { useEffect, useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { Boton } from './Boton'
import estilos from './EstadosPantalla.module.css'

/** Cargando (DESIGN.md §7): formas grises de tarjeta, y "Sigue cargando..." después de 5 s. */
export function Cargando({ tarjetas = 4, msAviso = 5000 }: { tarjetas?: number; msAviso?: number }) {
  const { t } = useTranslation('common')
  const [tarda, setTarda] = useState(false)
  useEffect(() => {
    const id = window.setTimeout(() => setTarda(true), msAviso)
    return () => window.clearTimeout(id)
  }, [msAviso])
  return (
    <div className={estilos.cargando} role="status" aria-live="polite">
      <span className="solo-lector">{t('pantalla.cargando')}</span>
      <div className={estilos.rejilla} aria-hidden="true">
        {Array.from({ length: tarjetas }, (_, i) => (
          <div key={i} className={estilos.esqueleto} />
        ))}
      </div>
      {tarda && <p className={estilos.texto}>{t('pantalla.sigueCargando')}</p>}
    </div>
  )
}

export interface VacioProps {
  /** Frase que explica qué pasa ("Todavía no tienes reservas."). Ya traducida. */
  mensaje: string
  /** Ícono decorativo (se oculta al lector de pantalla). */
  icono?: ReactNode
  /** Texto y acción del botón ("Explorar equipos"). */
  textoAccion?: string
  onAccion?: () => void
}

/** Vacío (DESIGN.md §7): ícono, frase y un botón. */
export function Vacio({ mensaje, icono = '○', textoAccion, onAccion }: VacioProps) {
  return (
    <div className={estilos.bloque}>
      <span className={estilos.icono} aria-hidden="true">
        {icono}
      </span>
      <p className={estilos.texto}>{mensaje}</p>
      {textoAccion && onAccion && (
        <Boton variante="secundario" onClick={onAccion}>
          {textoAccion}
        </Boton>
      )}
    </div>
  )
}

export interface ErrorPantallaProps {
  /** Qué pasó y qué hacer, sin códigos técnicos. Por defecto, el genérico. Ya traducido. */
  mensaje?: string
  onReintentar?: () => void
}

/** Error (DESIGN.md §7): va donde iba el contenido, con botón para reintentar. */
export function ErrorPantalla({ mensaje, onReintentar }: ErrorPantallaProps) {
  const { t } = useTranslation('common')
  return (
    <div className={`${estilos.bloque} ${estilos.error}`} role="alert">
      <p>{mensaje ?? t('pantalla.errorGenerico')}</p>
      {onReintentar && (
        <Boton variante="secundario" onClick={onReintentar}>
          {t('pantalla.reintentar')}
        </Boton>
      )}
    </div>
  )
}

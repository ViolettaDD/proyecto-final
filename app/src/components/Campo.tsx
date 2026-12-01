import { useId, type InputHTMLAttributes } from 'react'
import estilos from './Campo.module.css'

export interface CampoProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'id'> {
  /** Etiqueta visible arriba del campo (DESIGN.md §7). Nunca solo placeholder. */
  etiqueta: string
  /** Oculta la etiqueta a la vista pero la deja para el lector de pantalla (solo login). */
  etiquetaOculta?: boolean
  /** Mensaje de error que dice qué hacer ("Usa tu correo de la USFQ."). */
  error?: string
  ayuda?: string
}

/** Campo de texto de 48 px con etiqueta, ayuda y error conectados por aria-describedby. */
export function Campo({ etiqueta, etiquetaOculta = false, error, ayuda, className, ...resto }: CampoProps) {
  const id = useId()
  const idAyuda = `${id}-ayuda`
  const idError = `${id}-error`
  const describedBy = [ayuda ? idAyuda : '', error ? idError : ''].filter(Boolean).join(' ') || undefined
  return (
    <div className={[estilos.campo, className ?? ''].filter(Boolean).join(' ')}>
      <label htmlFor={id} className={etiquetaOculta ? 'solo-lector' : estilos.etiqueta}>
        {etiqueta}
      </label>
      <input
        id={id}
        className={estilos.entrada}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy}
        {...resto}
      />
      {ayuda && (
        <p id={idAyuda} className={estilos.ayuda}>
          {ayuda}
        </p>
      )}
      {error && (
        <p id={idError} className={estilos.error} role="alert">
          <span aria-hidden="true">⚠ </span>
          {error}
        </p>
      )}
    </div>
  )
}

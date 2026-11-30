import { useId, type ButtonHTMLAttributes, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import estilos from './Boton.module.css'

export type VarianteBoton = 'principal' | 'secundario' | 'texto' | 'peligro'

export interface BotonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variante?: VarianteBoton
  /** Muestra el circulito y bloquea el doble toque (DESIGN.md §7). */
  cargando?: boolean
  /** Texto mientras carga; por defecto "Enviando...". */
  textoCargando?: string
  /** Si está desactivado, por qué (p. ej. "Selecciona una unidad"). Se lee y se ve. */
  motivoDesactivado?: string
  /** De lado a lado (botón principal en el celular). */
  ancho?: boolean
  children: ReactNode
}

/** 4 variantes de DESIGN.md §7: principal (una por pantalla), secundario, texto y peligro. */
export function Boton({
  variante = 'principal',
  cargando = false,
  textoCargando,
  motivoDesactivado,
  ancho = false,
  disabled,
  children,
  className,
  type = 'button',
  ...resto
}: BotonProps) {
  const { t } = useTranslation('common')
  const idMotivo = useId()
  const desactivado = disabled || cargando
  const clases = [estilos.boton, estilos[variante], ancho ? estilos.ancho : '', className ?? '']
    .filter(Boolean)
    .join(' ')
  return (
    <>
      <button
        type={type}
        className={clases}
        disabled={desactivado}
        aria-busy={cargando || undefined}
        aria-describedby={disabled && motivoDesactivado ? idMotivo : undefined}
        {...resto}
      >
        {cargando && <span className={estilos.giro} aria-hidden="true" />}
        <span>{cargando ? (textoCargando ?? t('pantalla.enviando')) : children}</span>
      </button>
      {disabled && motivoDesactivado && (
        <p id={idMotivo} className={estilos.motivo}>
          {motivoDesactivado}
        </p>
      )}
    </>
  )
}

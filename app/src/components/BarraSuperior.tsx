import type { ReactNode } from 'react'
import { useNavigate } from 'react-router'
import { useTranslation } from 'react-i18next'
import { SelectorIdioma } from '../i18n/SelectorIdioma'
import logotipo from '../assets/logotipo.svg'
import estilos from './BarraSuperior.module.css'

export interface BarraSuperiorProps {
  titulo: string
  /** Muestra la flecha para volver (pantallas que no son principales). */
  conVolver?: boolean
  /** Acciones a la derecha (campana, carrito). Cada ícono-botón necesita aria-label. */
  acciones?: ReactNode
}

/** Barra de arriba (DESIGN.md §7): volver, título y acciones; incluye el botón ES / EN. */
export function BarraSuperior({ titulo, conVolver = false, acciones }: BarraSuperiorProps) {
  const { t } = useTranslation('common')
  const navegar = useNavigate()
  return (
    <header className={estilos.barra}>
      {conVolver && (
        <button type="button" className={estilos.icono} aria-label={t('nav.volver')} onClick={() => void navegar(-1)}>
          <span aria-hidden="true">←</span>
        </button>
      )}
      {/* Logotipo de la app; el nombre queda como texto alternativo. */}
      <p className={estilos.titulo}>
        <img className={estilos.logo} src={logotipo} alt={titulo} width={176} height={29} />
      </p>
      <div className={estilos.acciones}>
        {acciones}
        <SelectorIdioma />
      </div>
    </header>
  )
}

import { NavLink } from 'react-router'
import { useTranslation } from 'react-i18next'
import estilos from './MenuInferior.module.css'

export interface ItemMenu {
  ruta: string
  /** Clave i18n con namespace, p. ej. "common:nav.inicio". */
  claveTexto: string
}

/**
 * Menú de abajo (DESIGN.md §7). Estudiante: Inicio, Explorar, Reservas, Perfil.
 * Administrador: Hoy, Solicitudes, Inventario, Estudiantes. Los ítems vienen de features/*\/nav.ts.
 * El activo va en rojo. Desde 1024 px pasa a barra arriba.
 */
export function MenuInferior({ items }: { items: readonly ItemMenu[] }) {
  const { t } = useTranslation()
  if (items.length === 0) return null
  return (
    <nav className={estilos.menu} aria-label={t('common:nav.etiquetaMenu')}>
      <ul className={estilos.lista}>
        {items.map((item) => (
          <li key={item.ruta}>
            <NavLink to={item.ruta} end className={({ isActive }) => (isActive ? `${estilos.enlace} ${estilos.activo}` : estilos.enlace)}>
              <span className={estilos.marca} aria-hidden="true" />
              {t(item.claveTexto)}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  )
}

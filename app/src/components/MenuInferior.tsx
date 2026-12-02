import { Link, useLocation } from 'react-router'
import { useTranslation } from 'react-i18next'
import estilos from './MenuInferior.module.css'

export interface ItemMenu {
  ruta: string
  /** Clave i18n con namespace, p. ej. "common:nav.inicio". */
  claveTexto: string
  /** A dónde lleva, si además de la ruta hay filtros o fecha en la URL. Por defecto, la ruta. */
  destino?: string
  /** Atajo de Explorar (Kits o Espacios): solo en la compu. */
  tipo?: 'kit' | 'space'
}

// Íconos lineales por clave de texto. Un ítem sin ícono propio usa la lista.
const TRAZOS: Readonly<Record<string, string>> = {
  inicio: 'M3 11l9-8 9 8v10h-6v-6H9v6H3z',
  explorar: 'M11 18a7 7 0 100-14 7 7 0 000 14zM20 20l-4-4',
  kits: 'M12 3l9 5-9 5-9-5zM3 12l9 5 9-5M3 16l9 5 9-5',
  espacios: 'M4 21V5l8-2 8 2v16M4 21h16M10 21v-5h4v5M8 9h2M14 9h2',
  reservas: 'M4 5h16v16H4zM4 10h16M8 3v4M16 3v4',
  hoy: 'M4 5h16v16H4zM4 10h16M8 3v4M16 3v4',
  perfil: 'M12 12a4 4 0 100-8 4 4 0 000 8zM4 21a8 8 0 0116 0',
  estudiantes: 'M12 12a4 4 0 100-8 4 4 0 000 8zM4 21a8 8 0 0116 0',
  inventario: 'M3 7l9-4 9 4v10l-9 4-9-4zM3 7l9 4 9-4M12 11v10',
}
const TRAZO_LISTA = 'M6 3h12v18H6zM9 8h6M9 12h6M9 16h6'

/**
 * Menú (DESIGN.md §7). Estudiante: Inicio, Explorar, Reservas, Perfil.
 * Administrador: Hoy, Solicitudes, Inventario, Estudiantes. Los ítems vienen de features/*\/nav.ts.
 * El activo va en rojo. Desde 1024 px pasa a la izquierda, con los atajos Kits y Espacios.
 */
export function MenuInferior({ items }: { items: readonly ItemMenu[] }) {
  const { t } = useTranslation()
  const { pathname, search } = useLocation()
  if (items.length === 0) return null
  const tipo = new URLSearchParams(search).get('tipo')
  const tieneAtajo = items.some((i) => i.tipo !== undefined && i.tipo === tipo)
  const activo = (item: ItemMenu) => {
    const enRuta = pathname === item.ruta || (item.ruta !== '/' && pathname.startsWith(`${item.ruta}/`))
    return enRuta && (item.tipo ? item.tipo === tipo : true)
  }
  return (
    <nav className={estilos.menu} aria-label={t('common:nav.etiquetaMenu')}>
      <ul className={estilos.lista}>
        {items.map((item) => {
          const esActivo = activo(item)
          // En la compu, con el filtro Kits puesto, el resaltado es de Kits y no de Explorar.
          const cedido = esActivo && !item.tipo && item.ruta === '/explorar' && tieneAtajo
          const clases = [estilos.enlace, esActivo ? estilos.activo : '', cedido ? estilos.cedido : '']
          return (
            <li key={item.claveTexto} className={item.tipo ? estilos.soloEscritorio : undefined}>
              <Link to={item.destino ?? item.ruta} aria-current={esActivo ? 'page' : undefined} className={clases.filter(Boolean).join(' ')}>
                <svg className={estilos.icono} width={24} height={24} viewBox="0 0 24 24" fill="none" stroke="currentColor"
                  strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
                  <path d={TRAZOS[item.claveTexto.split('.').at(-1) ?? ''] ?? TRAZO_LISTA} />
                </svg>
                {t(item.claveTexto)}
              </Link>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}

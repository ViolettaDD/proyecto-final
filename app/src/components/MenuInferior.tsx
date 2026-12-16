import { Link, useLocation } from 'react-router'
import { useTranslation } from 'react-i18next'
import { Icono, type NombreIcono } from './Icono'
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

// Ícono de Material por clave de texto (DESIGN.md §7). Un ítem sin ícono propio usa la lista.
const ICONOS: Readonly<Record<string, NombreIcono>> = {
  inicio: 'home',
  explorar: 'search',
  kits: 'stacks',
  espacios: 'domain',
  reservas: 'calendar_month',
  hoy: 'today',
  solicitudes: 'description',
  perfil: 'person',
  estudiantes: 'group',
  inventario: 'inventory_2',
}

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
                {/* El activo va relleno (DESIGN.md §7); si el ícono no tiene relleno, va igual. */}
                <Icono
                  className={estilos.icono}
                  nombre={ICONOS[item.claveTexto.split('.').at(-1) ?? ''] ?? 'list'}
                  relleno={esActivo && !cedido}
                />
                {t(item.claveTexto)}
              </Link>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}

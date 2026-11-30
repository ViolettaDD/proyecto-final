import { Outlet } from 'react-router'
import { useTranslation } from 'react-i18next'
import { BarraSuperior } from '../components/BarraSuperior'
import { MenuInferior } from '../components/MenuInferior'
import { useSession } from './AuthProvider'
import { menuPara } from './navegacion'
import estilos from './Layout.module.css'

/** Marco de todas las pantallas: barra de arriba, contenido y menú de abajo según el rol. */
export function Layout() {
  const { t } = useTranslation('common')
  const { rol } = useSession()
  const items = menuPara(rol)
  return (
    <div className={estilos.marco}>
      <BarraSuperior titulo={t('app.nombre')} />
      <main className={items.length > 0 ? `${estilos.contenido} ${estilos.conMenu}` : estilos.contenido}>
        <Outlet />
      </main>
      <MenuInferior items={items} />
    </div>
  )
}

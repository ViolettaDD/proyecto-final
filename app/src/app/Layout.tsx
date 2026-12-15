import { Outlet } from 'react-router'
import { useTranslation } from 'react-i18next'
import { BarraSuperior } from '../components/BarraSuperior'
import { MenuInferior, type ItemMenu } from '../components/MenuInferior'
import { conFranja } from '../features/catalogo/fechaUrl'
import { AccionesBarra } from '../features/reservas/AccionesBarra'
import { useSession } from './AuthProvider'
import { menuPara } from './navegacion'
import { useUltimaFranja } from './useUltimaFranja'
import estilos from './Layout.module.css'

/** Marco de todas las pantallas: barra de arriba, contenido y menú (abajo en celular, al lado en compu). */
export function Layout() {
  const { t } = useTranslation('common')
  const { rol: rolSesion, necesitaClave } = useSession()
  // Spec 01 §4 (D-48): sin contraseña creada todavía no terminó de entrar; no se muestra el menú.
  const rol = necesitaClave ? null : rolSesion
  const franja = useUltimaFranja()
  const items: ItemMenu[] = menuPara(rol).flatMap<ItemMenu>((item) => {
    if (item.ruta === '/') return [{ ...item, destino: conFranja('/', franja) }]
    if (item.ruta !== '/explorar') return [item]
    return [
      // La fecha elegida se conserva al navegar por el menú.
      { ...item, destino: conFranja('/explorar', franja) },
      // Mockup de escritorio: Kits y Espacios son atajos a los filtros de Explorar.
      ...(['kit', 'space'] as const).map((tipo) => ({
        ruta: '/explorar',
        claveTexto: tipo === 'kit' ? 'common:nav.kits' : 'common:nav.espacios',
        destino: conFranja('/explorar', franja, { vista: 'kits', tipo }),
        tipo,
      })),
    ]
  })
  const conMenu = items.length > 0
  return (
    <div className={conMenu ? `${estilos.marco} ${estilos.marcoConMenu}` : estilos.marco}>
      <BarraSuperior titulo={t('app.nombre')} acciones={rol === 'student' ? <AccionesBarra /> : undefined} />
      <main className={conMenu ? `${estilos.contenido} ${estilos.conMenu}` : estilos.contenido}>
        <Outlet />
      </main>
      <MenuInferior items={items} />
    </div>
  )
}

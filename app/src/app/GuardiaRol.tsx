import type { ReactNode } from 'react'
import { Navigate, useLocation } from 'react-router'
import { Cargando } from '../components/EstadosPantalla'
import { useSession } from './AuthProvider'
import { INICIO_POR_ROL, RUTA_ACCESO, RUTA_CLAVE, type AccesoRuta } from './tipos'

/**
 * Sin sesión → /acceso. Con sesión pero sin contraseña creada → /acceso/clave (spec 01 §4, D-48).
 * Con sesión pero sin el rol → al inicio de su rol.
 */
export function GuardiaRol({ acceso, children }: { acceso: AccesoRuta; children: ReactNode }) {
  const { cargando, usuario, rol, necesitaClave } = useSession()
  const ubicacion = useLocation()
  if (acceso === 'publica') return <>{children}</>
  if (cargando) return <Cargando />
  if (!usuario || !rol) return <Navigate to={RUTA_ACCESO} replace state={{ desde: ubicacion.pathname }} />
  if (necesitaClave) return <Navigate to={RUTA_CLAVE} replace state={{ desde: ubicacion.pathname }} />
  if (!acceso.includes(rol)) return <Navigate to={INICIO_POR_ROL[rol]} replace />
  return <>{children}</>
}

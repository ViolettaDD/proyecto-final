// Carril A. Rutas de este carril: se registran solas en el router (app/router.tsx).
import type { RutaFeature } from '../../app/tipos'
import { PaginaMarcador } from './PaginaMarcador'

export const rutas: RutaFeature[] = [
  // Login: sin "Crear cuenta" ni Google (RN-02, RN-03). [PROVISIONAL P-05] enlace al correo.
  { path: '/acceso', element: <PaginaMarcador clave="acceso" />, acceso: 'publica' },
  { path: '/perfil', element: <PaginaMarcador clave="perfil" />, acceso: ['estudiante'] },
  { path: '/admin/estudiantes', element: <PaginaMarcador clave="estudiantes" />, acceso: ['administrador'] },
]

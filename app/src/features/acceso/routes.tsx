// Carril A. Rutas de este carril: se registran solas en el router (app/router.tsx).
import type { RutaFeature } from '../../app/tipos'
import { PaginaAcceso } from './PaginaAcceso'
import { PaginaClave } from './PaginaClave'
import { PaginaEstudiantes } from './PaginaEstudiantes'
import { PaginaPerfil } from './PaginaPerfil'

export const rutas: RutaFeature[] = [
  // Login: correo + contraseña, sin "Crear cuenta" ni Google (RN-02, RN-03, D-48). [PROVISIONAL P-05]
  { path: '/acceso', element: <PaginaAcceso />, acceso: 'publica' },
  // 'publica' para que GuardiaRol no la redirija a sí misma; sin sesión, la página manda a /acceso.
  { path: '/acceso/clave', element: <PaginaClave />, acceso: 'publica' },
  { path: '/perfil', element: <PaginaPerfil />, acceso: ['student'] },
  { path: '/admin/estudiantes', element: <PaginaEstudiantes />, acceso: ['admin'] },
]

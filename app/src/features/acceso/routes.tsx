// Carril A. Rutas de este carril: se registran solas en el router (app/router.tsx).
import type { RutaFeature } from '../../app/tipos'
import { PaginaAcceso } from './PaginaAcceso'
import { PaginaEstudiantes } from './PaginaEstudiantes'
import { PaginaPerfil } from './PaginaPerfil'

export const rutas: RutaFeature[] = [
  // Login: sin "Crear cuenta" ni Google (RN-02, RN-03). [PROVISIONAL P-05] código al correo.
  { path: '/acceso', element: <PaginaAcceso />, acceso: 'publica' },
  { path: '/perfil', element: <PaginaPerfil />, acceso: ['student'] },
  { path: '/admin/estudiantes', element: <PaginaEstudiantes />, acceso: ['admin'] },
]

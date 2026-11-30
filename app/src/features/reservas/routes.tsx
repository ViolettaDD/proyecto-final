// Carril C. Rutas de este carril: se registran solas en el router (app/router.tsx).
import type { RutaFeature } from '../../app/tipos'
import { PaginaMarcador } from './PaginaMarcador'

export const rutas: RutaFeature[] = [
  { path: '/reservas', element: <PaginaMarcador clave="misReservas" />, acceso: ['estudiante'] },
  // El carrito nunca se vacía solo (RN-08).
  { path: '/carrito', element: <PaginaMarcador clave="carrito" />, acceso: ['estudiante'] },
]

// Carril C. Rutas de este carril: se registran solas en el router (app/router.tsx).
import type { RutaFeature } from '../../app/tipos'
import { PaginaAvisos } from './PaginaAvisos'
import { PaginaCarrito } from './PaginaCarrito'
import { PaginaComprobante } from './PaginaComprobante'
import { PaginaDetalleReserva } from './PaginaDetalleReserva'
import { PaginaEnviada } from './PaginaEnviada'
import { PaginaMisReservas } from './PaginaMisReservas'
import { PaginaRevision } from './PaginaRevision'

export const rutas: RutaFeature[] = [
  { path: '/carrito', element: <PaginaCarrito />, acceso: ['student'] },
  { path: '/carrito/revision', element: <PaginaRevision />, acceso: ['student'] },
  { path: '/reservas', element: <PaginaMisReservas />, acceso: ['student'] },
  { path: '/reservas/:id', element: <PaginaDetalleReserva />, acceso: ['student'] },
  { path: '/reservas/:id/enviada', element: <PaginaEnviada />, acceso: ['student'] },
  { path: '/reservas/:id/comprobante', element: <PaginaComprobante />, acceso: ['student'] },
  { path: '/avisos', element: <PaginaAvisos />, acceso: ['student'] },
]

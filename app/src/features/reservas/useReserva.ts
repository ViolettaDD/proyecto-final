// Carril C. Carga la reserva de la ruta /reservas/:id del estudiante con sesión.
import { useParams } from 'react-router'
import { useSession } from '../../app/AuthProvider'
import { useCarga } from '../catalogo/useCarga'
import { cargarReserva } from './api'

export function useReserva() {
  const id = Number(useParams().id)
  const usuarioId = useSession().usuario?.id ?? ''
  return useCarga(`reserva-${id}-${usuarioId}`, () => cargarReserva(id, usuarioId))
}

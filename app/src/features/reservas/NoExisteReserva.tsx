// Carril C. Una reserva ajena se ve igual que una que no existe.
import { useNavigate } from 'react-router'
import { useTranslation } from 'react-i18next'
import { Vacio } from '../../components/EstadosPantalla'

export function NoExisteReserva() {
  const { t } = useTranslation('reservas')
  const navegar = useNavigate()
  return <Vacio mensaje={t('errores.not_found')} textoAccion={t('enviada.verReservas')} onAccion={() => void navegar('/reservas')} />
}

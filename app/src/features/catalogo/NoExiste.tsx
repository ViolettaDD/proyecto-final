// Carril B. Estado vacío del detalle cuando el artículo no existe o ya no está publicado (CA-15).
import { useNavigate } from 'react-router'
import { useTranslation } from 'react-i18next'
import { Vacio } from '../../components/EstadosPantalla'
import { conFranja, type Franja } from './fechaUrl'
import { IconoArticulo } from './Iconos'

export function NoExiste({ franja }: { franja: Franja | null }) {
  const { t } = useTranslation('catalogo')
  const navegar = useNavigate()
  return (
    <Vacio
      mensaje={t('detalle.noExiste')}
      icono={<IconoArticulo tipo="caja" tamano={48} />}
      textoAccion={t('detalle.volver')}
      onAccion={() => void navegar(conFranja('/explorar', franja))}
    />
  )
}

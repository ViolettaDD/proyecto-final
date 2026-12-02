// Carril C. Artículos de una reserva ya enviada.
import { useTranslation } from 'react-i18next'
import { FotoArticulo } from './FotoArticulo'
import type { ArticuloReserva } from './tipos'
import estilos from './Reservas.module.css'

export function ListaArticulos({ articulos }: { articulos: readonly ArticuloReserva[] }) {
  const { t } = useTranslation('reservas')
  return (
    <ul className={estilos.listaSimple}>
      {articulos.map((a) => (
        <li key={a.id} className={estilos.fila}>
          <FotoArticulo foto={a.image_url} alt={a.name} icono={a.kind === 'space' ? 'espacio' : a.kind === 'kit' ? 'kit' : 'caja'} />
          <div>
            <p className={estilos.nombre}>{a.name}</p>
            <p className={estilos.secundario}>
              {a.unit_label ? t('unidad', { numero: a.unit_label }) : t('cantidad', { cantidad: a.quantity })}
            </p>
          </div>
        </li>
      ))}
    </ul>
  )
}

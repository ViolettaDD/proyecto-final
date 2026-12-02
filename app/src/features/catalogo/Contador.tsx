// Carril B. Contador de menos y más para equipos sin número (DESIGN.md §7, RN-12).
// No baja de 1 ni pasa de las unidades libres.
import { useTranslation } from 'react-i18next'
import estilos from './Contador.module.css'

export function Contador({ valor, max, onCambio }: { valor: number; max: number; onCambio: (valor: number) => void }) {
  const { t } = useTranslation('catalogo')
  return (
    <div className={estilos.contador}>
      <span className={estilos.etiqueta}>{t('detalle.cantidad')}</span>
      <div className={estilos.controles}>
        <button
          type="button"
          className={estilos.boton}
          aria-label={t('detalle.menos')}
          disabled={valor <= 1}
          onClick={() => onCambio(valor - 1)}
        >
          <span aria-hidden="true">−</span>
        </button>
        <output className={estilos.valor} aria-label={t('detalle.cantidad')} aria-live="polite">
          {valor}
        </output>
        <button
          type="button"
          className={estilos.boton}
          aria-label={t('detalle.mas')}
          disabled={valor >= max}
          onClick={() => onCambio(valor + 1)}
        >
          <span aria-hidden="true">+</span>
        </button>
        <span className={estilos.libres}>{t('detalle.libres', { count: max })}</span>
      </div>
    </div>
  )
}

// Carril B. Resumen de un kit o espacio para Inventario (spec 02e):
// "Kit · Incluye 3 piezas" o "Espacio · Capacidad: 20 personas".
import { useTranslation } from 'react-i18next'
import { contarPiezas, type KitInventario } from './kitsApi'

export function useResumenKit() {
  const { t } = useTranslation('catalogo')
  return (kit: KitInventario) => {
    const tipo = t(`kits.tipo.${kit.kind}`)
    const resumen =
      kit.kind === 'kit'
        ? t('kits.piezas', { count: contarPiezas(kit) })
        : kit.capacity
          ? t('kits.capacidad', { count: kit.capacity })
          : null
    return resumen ? `${tipo} · ${resumen}` : tipo
  }
}

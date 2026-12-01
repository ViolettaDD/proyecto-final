import { useTranslation } from 'react-i18next'

/** Marcador del carril C. Se reemplaza por la pantalla real cuando su spec esté aprobada. */
export function PaginaMarcador({ clave }: { clave: string }) {
  const { t } = useTranslation(['reservas', 'common'])
  return (
    <section aria-labelledby="titulo-marcador">
      <h1 id="titulo-marcador">{t(`reservas:marcador.${clave}`)}</h1>
      <p>{t('common:marcador.texto', { carril: 'C' })}</p>
    </section>
  )
}

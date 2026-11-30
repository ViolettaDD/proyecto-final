import { useTranslation } from 'react-i18next'

/** Marcador del carril B. Se reemplaza por la pantalla real cuando su spec esté aprobada. */
export function PaginaMarcador({ clave }: { clave: string }) {
  const { t } = useTranslation(['catalogo', 'common'])
  return (
    <section aria-labelledby="titulo-marcador">
      <h1 id="titulo-marcador">{t(`catalogo:marcador.${clave}`)}</h1>
      <p>{t('common:marcador.texto', { carril: 'B' })}</p>
    </section>
  )
}

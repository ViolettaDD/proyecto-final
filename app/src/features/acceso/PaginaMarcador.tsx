import { useTranslation } from 'react-i18next'

/** Marcador del carril A. Se reemplaza por la pantalla real cuando su spec esté aprobada. */
export function PaginaMarcador({ clave }: { clave: string }) {
  const { t } = useTranslation(['acceso', 'common'])
  return (
    <section aria-labelledby="titulo-marcador">
      <h1 id="titulo-marcador">{t(`acceso:marcador.${clave}`)}</h1>
      <p>{t('common:marcador.texto', { carril: 'A' })}</p>
    </section>
  )
}

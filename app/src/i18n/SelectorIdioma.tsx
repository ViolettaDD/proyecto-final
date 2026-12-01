import { useTranslation } from 'react-i18next'
import { IDIOMAS } from './index'
import estilos from './SelectorIdioma.module.css'

/** Pastilla ES / EN (DESIGN.md §7, RN-34). La parte activa va en rojo con texto blanco. */
export function SelectorIdioma() {
  const { t, i18n } = useTranslation('common')
  return (
    <div className={estilos.selector} role="group" aria-label={t('idioma.etiqueta')}>
      {IDIOMAS.map((idioma) => {
        const activo = i18n.resolvedLanguage === idioma
        return (
          <button
            key={idioma}
            type="button"
            className={estilos.opcion}
            aria-pressed={activo}
            lang={idioma}
            aria-label={t(`idioma.${idioma}`)}
            onClick={() => void i18n.changeLanguage(idioma)}
          >
            {idioma.toUpperCase()}
          </button>
        )
      })}
    </div>
  )
}

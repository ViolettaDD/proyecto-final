// i18n (RN-34): abre en español, botón para pasar a inglés. Todo texto de interfaz sale de aquí.
// Carga sola todos los archivos locales/{es,en}/<namespace>.json: un namespace por carril
// (common, acceso, catalogo, reservas). Para agregar textos NO se edita este archivo.
import i18n, { type Resource } from 'i18next'
import { initReactI18next } from 'react-i18next'

export const IDIOMAS = ['es', 'en'] as const
export type IdiomaApp = (typeof IDIOMAS)[number]
export const IDIOMA_POR_DEFECTO: IdiomaApp = 'es'

const archivos = import.meta.glob<Record<string, unknown>>('./locales/*/*.json', {
  eager: true,
  import: 'default',
})

/** Convierte { './locales/es/common.json': {...} } en { es: { common: {...} } }. */
export function construirRecursos(mapa: Record<string, Record<string, unknown>>): Resource {
  const recursos: Resource = {}
  for (const [ruta, contenido] of Object.entries(mapa)) {
    const m = /locales\/([^/]+)\/([^/]+)\.json$/.exec(ruta)
    if (!m) continue
    const [, idioma = '', espacio = ''] = m
    recursos[idioma] ??= {}
    recursos[idioma][espacio] = contenido
  }
  return recursos
}

export const recursos = construirRecursos(archivos)
export const espaciosDeNombres = Object.keys(recursos[IDIOMA_POR_DEFECTO] ?? {})

void i18n.use(initReactI18next).init({
  resources: recursos,
  lng: IDIOMA_POR_DEFECTO,
  fallbackLng: IDIOMA_POR_DEFECTO,
  supportedLngs: [...IDIOMAS],
  ns: espaciosDeNombres,
  defaultNS: 'common',
  interpolation: { escapeValue: false }, // React ya escapa
  returnNull: false,
})

// DESIGN.md §10: la página dice en qué idioma está.
const marcarIdioma = (lng: string) => {
  if (typeof document !== 'undefined') document.documentElement.lang = lng
}
marcarIdioma(i18n.language)
i18n.on('languageChanged', marcarIdioma)

export default i18n

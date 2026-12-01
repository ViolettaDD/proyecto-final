import { describe, expect, it } from 'vitest'
import i18n, { construirRecursos, recursos } from '../../../src/i18n'

function claves(obj: unknown, prefijo = ''): string[] {
  if (typeof obj !== 'object' || obj === null) return [prefijo]
  return Object.entries(obj).flatMap(([k, v]) => claves(v, prefijo ? `${prefijo}.${k}` : k))
}

describe('i18n (RN-34)', () => {
  it('abre en español', () => {
    expect(i18n.language).toBe('es')
  })
  it('carga un namespace por carril en los dos idiomas', () => {
    for (const idioma of ['es', 'en']) {
      expect(Object.keys(recursos[idioma] ?? {}).sort()).toEqual(['acceso', 'catalogo', 'common', 'reservas'])
    }
  })
  it('es y en tienen exactamente las mismas claves (nada queda sin traducir)', () => {
    for (const ns of Object.keys(recursos.es ?? {})) {
      expect(claves(recursos.en?.[ns]).sort(), ns).toEqual(claves(recursos.es?.[ns]).sort())
    }
  })
  it('construirRecursos agrupa por idioma y archivo', () => {
    expect(construirRecursos({ './locales/es/x.json': { a: 1 } })).toEqual({ es: { x: { a: 1 } } })
  })
})

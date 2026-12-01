import { describe, expect, it } from 'vitest'
import { leerConfigSupabase, supabase } from '../../../src/lib/supabase'

describe('configuración de Supabase', () => {
  it('sin variables queda sin configurar pero no rompe', () => {
    const c = leerConfigSupabase({})
    expect(c.configurado).toBe(false)
    expect(c.url).toMatch(/^http/)
  })
  it('con URL y anon key queda configurado', () => {
    const c = leerConfigSupabase({ VITE_SUPABASE_URL: 'https://abc.supabase.co', VITE_SUPABASE_ANON_KEY: 'anon' })
    expect(c).toEqual({ url: 'https://abc.supabase.co', anonKey: 'anon', configurado: true })
  })
  it('ignora variables sin prefijo VITE_ (la service_role nunca entra)', () => {
    const c = leerConfigSupabase({ SUPABASE_SERVICE_ROLE_KEY: 'secreta', VITE_SUPABASE_URL: 'https://abc.supabase.co' })
    expect(c.configurado).toBe(false)
    expect(JSON.stringify(c)).not.toContain('secreta')
  })
  it('exporta un cliente único', () => {
    expect(typeof supabase.from).toBe('function')
  })
})

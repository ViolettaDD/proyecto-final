import { describe, expect, it, vi } from 'vitest'
import {
  crearManejador,
  validarAlta,
  type Dependencias,
} from '../../../../supabase/functions/crear-estudiante/index.ts'

const dominios = ['usfq.edu.ec', 'estud.usfq.edu.ec']

function deps(cambios: Partial<Dependencias> = {}): Dependencias {
  return {
    dominios,
    quienLlama: vi.fn().mockResolvedValue({ id: 'admin-1', rol: 'admin' }),
    crearUsuario: vi.fn().mockResolvedValue({ id: 'nuevo-1' }),
    guardarPerfil: vi.fn().mockResolvedValue(true),
    borrarUsuario: vi.fn().mockResolvedValue(undefined),
    ...cambios,
  }
}

function pedir(cuerpo: unknown, { auth = 'Bearer x', metodo = 'POST' } = {}) {
  return new Request('https://f.local/crear-estudiante', {
    method: metodo,
    headers: { 'content-type': 'application/json', ...(auth ? { authorization: auth } : {}) },
    body: metodo === 'POST' ? JSON.stringify(cuerpo) : undefined,
  })
}

const alta = { action: 'create', email: ' Ana@USFQ.edu.ec ', full_name: ' Ana Pérez ', student_code: ' 00212345 ' }

describe('validarAlta (RN-01, P-30)', () => {
  it('normaliza correo, nombre y código', () => {
    expect(validarAlta(alta, dominios)).toEqual({
      ok: true,
      datos: { email: 'ana@usfq.edu.ec', full_name: 'Ana Pérez', student_code: '00212345' },
    })
  })
  it('código Banner opcional', () => {
    const r = validarAlta({ ...alta, student_code: '' }, dominios)
    expect(r.ok && r.datos.student_code).toBeNull()
  })
  it('rechaza dominio no institucional, nombre vacío y código raro', () => {
    expect(validarAlta({ ...alta, email: 'ana@gmail.com' }, dominios)).toEqual({ ok: false, error: 'invalid_domain' })
    expect(validarAlta({ ...alta, full_name: '  ' }, dominios)).toEqual({ ok: false, error: 'invalid_name' })
    expect(validarAlta({ ...alta, student_code: 'ab cd;' }, dominios)).toEqual({ ok: false, error: 'invalid_code' })
    expect(validarAlta(null, dominios)).toEqual({ ok: false, error: 'invalid_body' })
  })
})

describe('crear-estudiante (spec 01 §5)', () => {
  it('201: crea el usuario como student y guarda perfil y correo autorizado', async () => {
    const d = deps()
    const r = await crearManejador(d)(pedir(alta))
    expect(r.status).toBe(201)
    expect(await r.json()).toEqual({ id: 'nuevo-1' })
    expect(d.crearUsuario).toHaveBeenCalledWith('ana@usfq.edu.ec', 'Ana Pérez')
    expect(d.guardarPerfil).toHaveBeenCalledWith({
      id: 'nuevo-1',
      email: 'ana@usfq.edu.ec',
      full_name: 'Ana Pérez',
      student_code: '00212345',
      creadoPor: 'admin-1',
    })
  })

  it('403 si quien llama no es admin (o no hay token)', async () => {
    const d = deps({ quienLlama: vi.fn().mockResolvedValue({ id: 'e-1', rol: 'student' }) })
    expect((await crearManejador(d)(pedir(alta))).status).toBe(403)
    expect(d.crearUsuario).not.toHaveBeenCalled()
    const sinToken = await crearManejador(deps())(pedir(alta, { auth: '' }))
    expect(sinToken.status).toBe(403)
    expect(await sinToken.json()).toEqual({ error: 'not_admin' })
  })

  it('400 con dominio inválido, sin crear nada', async () => {
    const d = deps()
    const r = await crearManejador(d)(pedir({ ...alta, email: 'ana@gmail.com' }))
    expect(r.status).toBe(400)
    expect(await r.json()).toEqual({ error: 'invalid_domain' })
    expect(d.crearUsuario).not.toHaveBeenCalled()
  })

  it('400 con una acción que todavía no existe (baja es después)', async () => {
    const r = await crearManejador(deps())(pedir({ ...alta, action: 'deactivate' }))
    expect(r.status).toBe(400)
    expect(await r.json()).toEqual({ error: 'unsupported_action' })
  })

  it('409 si el correo ya tiene cuenta', async () => {
    const d = deps({ crearUsuario: vi.fn().mockResolvedValue({ error: 'already_exists' }) })
    const r = await crearManejador(d)(pedir(alta))
    expect(r.status).toBe(409)
    expect(await r.json()).toEqual({ error: 'already_exists' })
  })

  it('500 y deshace el usuario si no se pudo guardar el perfil', async () => {
    const d = deps({ guardarPerfil: vi.fn().mockResolvedValue(false) })
    const r = await crearManejador(d)(pedir(alta))
    expect(r.status).toBe(500)
    expect(d.borrarUsuario).toHaveBeenCalledWith('nuevo-1')
  })

  it('CORS: OPTIONS responde y solo se acepta POST', async () => {
    const opciones = await crearManejador(deps())(new Request('https://f.local', { method: 'OPTIONS' }))
    expect(opciones.status).toBe(204)
    expect(opciones.headers.get('access-control-allow-headers')).toMatch(/authorization/i)
    expect((await crearManejador(deps())(pedir(null, { metodo: 'GET' }))).status).toBe(405)
  })
})

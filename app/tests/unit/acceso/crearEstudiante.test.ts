import { describe, expect, it, vi } from 'vitest'
import {
  crearDependenciasHttp,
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

// Capa HTTP real de la función (sin supabase-js: el editor del panel no empaqueta imports dinámicos).
describe('crearDependenciasHttp (Auth Admin + REST con fetch)', () => {
  const url = 'https://ref.supabase.co'
  type Llamada = { url: string; init: RequestInit }
  function fetchFalso(respuestas: Array<{ status: number; body?: unknown }>) {
    const llamadas: Llamada[] = []
    const f = vi.fn(async (u: string | URL | Request, init?: RequestInit) => {
      llamadas.push({ url: String(u), init: init ?? {} })
      const r = respuestas.shift() ?? { status: 200, body: {} }
      return new Response(r.body === undefined ? null : JSON.stringify(r.body), { status: r.status })
    })
    return { f: f as unknown as typeof fetch, llamadas }
  }
  const cabecera = (l: Llamada, k: string) => new Headers(l.init.headers).get(k)

  it('quienLlama: GET /auth/v1/user con el JWT de quien llama y la anon key', async () => {
    const { f, llamadas } = fetchFalso([{ status: 200, body: { id: 'a-1', app_metadata: { role: 'admin' } } }])
    const d = crearDependenciasHttp({ url, anon: 'ANON', service: 'SRV', fetch: f, dominios: [] })
    expect(await d.quienLlama('Bearer jwt-x')).toEqual({ id: 'a-1', rol: 'admin' })
    expect(llamadas[0]?.url).toBe(`${url}/auth/v1/user`)
    expect(cabecera(llamadas[0]!, 'authorization')).toBe('Bearer jwt-x')
    expect(cabecera(llamadas[0]!, 'apikey')).toBe('ANON')
  })

  it('quienLlama: token inválido → null', async () => {
    const { f } = fetchFalso([{ status: 401, body: { msg: 'invalid JWT' } }])
    const d = crearDependenciasHttp({ url, anon: 'ANON', service: 'SRV', fetch: f, dominios: [] })
    expect(await d.quienLlama('Bearer malo')).toBeNull()
  })

  it('crearUsuario: POST /auth/v1/admin/users con la service key, confirmado y rol student', async () => {
    const { f, llamadas } = fetchFalso([{ status: 200, body: { id: 'n-1' } }])
    const d = crearDependenciasHttp({ url, anon: 'ANON', service: 'SRV', fetch: f, dominios: [] })
    expect(await d.crearUsuario('ana@usfq.edu.ec', 'Ana')).toEqual({ id: 'n-1' })
    const l = llamadas[0]!
    expect(l.url).toBe(`${url}/auth/v1/admin/users`)
    expect(l.init.method).toBe('POST')
    expect(cabecera(l, 'apikey')).toBe('SRV')
    expect(cabecera(l, 'authorization')).toBe('Bearer SRV')
    expect(JSON.parse(String(l.init.body))).toEqual({
      email: 'ana@usfq.edu.ec',
      email_confirm: true,
      app_metadata: { role: 'student' },
      user_metadata: { full_name: 'Ana' },
    })
  })

  it('crearUsuario: correo ya registrado → already_exists; otro error → internal', async () => {
    const ya = fetchFalso([{ status: 422, body: { error_code: 'email_exists', msg: 'already registered' } }])
    expect(
      await crearDependenciasHttp({ url, anon: 'A', service: 'S', fetch: ya.f, dominios: [] }).crearUsuario('a@b', 'A'),
    ).toEqual({ error: 'already_exists' })
    const otro = fetchFalso([{ status: 500, body: { msg: 'boom' } }])
    expect(
      await crearDependenciasHttp({ url, anon: 'A', service: 'S', fetch: otro.f, dominios: [] }).crearUsuario('a@b', 'A'),
    ).toEqual({ error: 'internal' })
  })

  it('guardarPerfil: inserta en profiles y luego upsert en authorized_emails', async () => {
    const { f, llamadas } = fetchFalso([{ status: 201 }, { status: 201 }])
    const d = crearDependenciasHttp({ url, anon: 'A', service: 'SRV', fetch: f, dominios: [] })
    const ok = await d.guardarPerfil({
      id: 'n-1', email: 'ana@usfq.edu.ec', full_name: 'Ana', student_code: '001', creadoPor: 'a-1',
    })
    expect(ok).toBe(true)
    expect(llamadas[0]?.url).toBe(`${url}/rest/v1/profiles`)
    expect(JSON.parse(String(llamadas[0]?.init.body))).toEqual({
      id: 'n-1', email: 'ana@usfq.edu.ec', full_name: 'Ana', student_code: '001', role: 'student',
    })
    expect(llamadas[1]?.url).toBe(`${url}/rest/v1/authorized_emails`)
    expect(cabecera(llamadas[1]!, 'prefer')).toMatch(/resolution=merge-duplicates/)
    expect(JSON.parse(String(llamadas[1]?.init.body))).toEqual({ email: 'ana@usfq.edu.ec', role: 'student', created_by: 'a-1' })
  })

  it('guardarPerfil: si falla profiles devuelve false y no sigue', async () => {
    const { f, llamadas } = fetchFalso([{ status: 409, body: { message: 'duplicate' } }])
    const d = crearDependenciasHttp({ url, anon: 'A', service: 'S', fetch: f, dominios: [] })
    expect(await d.guardarPerfil({ id: 'n', email: 'e', full_name: 'f', student_code: null, creadoPor: 'a' })).toBe(false)
    expect(llamadas).toHaveLength(1)
  })

  it('borrarUsuario: DELETE /auth/v1/admin/users/<id>', async () => {
    const { f, llamadas } = fetchFalso([{ status: 200, body: {} }])
    await crearDependenciasHttp({ url, anon: 'A', service: 'S', fetch: f, dominios: [] }).borrarUsuario('n-1')
    expect(llamadas[0]?.url).toBe(`${url}/auth/v1/admin/users/n-1`)
    expect(llamadas[0]?.init.method).toBe('DELETE')
  })
})

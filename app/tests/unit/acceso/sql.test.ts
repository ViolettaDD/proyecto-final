// @vitest-environment node
/// <reference types="node" />
// Spec 01 §8 (12 dic): semestre, teléfono y carrera en profiles (RN-40, [PROVISIONAL P-45]).
// Corre los enums, el contrato de A y la migración REAL en un Postgres embebido (PGlite).
import { readFileSync, readdirSync } from 'node:fs'
import { resolve } from 'node:path'
import { PGlite } from '@electric-sql/pglite'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

const raiz = resolve(import.meta.dirname, '../../../..')
const leer = (ruta: string) => readFileSync(resolve(raiz, ruta), 'utf8')
const ANA = '00000000-0000-0000-0000-00000000000a'

let db: PGlite

async function comoAna(sql: string): Promise<void> {
  await db.transaction(async (tx) => {
    const claims = { sub: ANA, app_metadata: { role: 'student' } }
    await tx.query(`select set_config('request.jwt.claims', $1, true)`, [JSON.stringify(claims)])
    await tx.exec('set local role authenticated')
    await tx.exec(sql)
  })
}

const actualizar = (columna: string, valor: string) => db.exec(`update profiles set ${columna} = ${valor} where id = '${ANA}'`)

beforeAll(async () => {
  db = new PGlite()
  await db.exec(`
    create role anon; create role authenticated; create role service_role;
    create schema auth;
    create table auth.users (id uuid primary key, email text, raw_app_meta_data jsonb);
    create function auth.jwt() returns jsonb language sql stable as
      $$ select coalesce(nullif(current_setting('request.jwt.claims', true), ''), '{}')::jsonb $$;
    create function auth.uid() returns uuid language sql stable as $$ select (auth.jwt() ->> 'sub')::uuid $$;
    grant usage on schema auth to anon, authenticated;
    grant execute on all functions in schema auth to anon, authenticated;
    alter default privileges in schema public grant all on tables to anon, authenticated;
    alter default privileges in schema public grant all on functions to anon, authenticated;
  `)
  const migraciones = readdirSync(resolve(raiz, 'supabase/migrations')).sort()
  await db.exec(leer('supabase/migrations/20261130000100_base_shared_enums.sql'))
  await db.exec(leer('docs/specs/01-acceso-y-cuentas/borradores/01_acceso_contrato.sql'))
  const propia = migraciones.find((m) => m.endsWith('_acceso_profile_extra_fields.sql'))
  if (!propia) throw new Error('Falta la migración *_acceso_profile_extra_fields.sql')
  await db.exec(leer(`supabase/migrations/${propia}`))
  await db.exec(`
    insert into auth.users (id) values ('${ANA}');
    insert into profiles (id, email, full_name, role) values ('${ANA}', 'ana@usfq.edu.ec', 'Ana', 'student');
  `)
}, 60_000)
afterAll(() => db.close())

describe('profiles: semestre, teléfono y carrera (CA-19)', () => {
  it('son opcionales', async () => {
    const r = await db.query<Record<string, unknown>>(`select semester, phone, career from profiles where id = '${ANA}'`)
    expect(r.rows[0]).toEqual({ semester: null, phone: null, career: null })
  })

  it('aceptan valores válidos', async () => {
    await actualizar('semester', '5')
    await actualizar('phone', `'+593 99 123 4567'`)
    await actualizar('career', `'Cine'`)
    const r = await db.query<Record<string, unknown>>(`select semester, phone, career from profiles where id = '${ANA}'`)
    expect(r.rows[0]).toEqual({ semester: 5, phone: '+593 99 123 4567', career: 'Cine' })
  })

  it('el semestre va de 1 a 12', async () => {
    await expect(actualizar('semester', '0')).rejects.toThrow()
    await expect(actualizar('semester', '13')).rejects.toThrow()
  })

  it('el teléfono tiene de 7 a 15 dígitos, con espacios y un + inicial opcionales', async () => {
    await expect(actualizar('phone', `'abc1234'`)).rejects.toThrow()
    await expect(actualizar('phone', `'123456'`)).rejects.toThrow()
    await expect(actualizar('phone', `'1234567890123456'`)).rejects.toThrow()
    await expect(actualizar('phone', `'09+9123456'`)).rejects.toThrow()
    await expect(actualizar('phone', `'099 123 4567'`)).resolves.toBeDefined()
  })

  it('la carrera tiene hasta 80 caracteres y no puede ser solo espacios', async () => {
    await expect(actualizar('career', `'${'x'.repeat(81)}'`)).rejects.toThrow()
    await expect(actualizar('career', `'   '`)).rejects.toThrow()
  })

  it('CA-20: dar de baja a una cuenta bloqueada con el cuerpo de crear-estudiante cumple el check', async () => {
    await db.exec(`update profiles set account_status = 'blocked', blocked_until = now() + interval '14 days', block_reason = 'damage' where id = '${ANA}'`)
    // Mismo cambio que manda darDeBaja (PATCH profiles).
    await db.exec(`update profiles set account_status = 'deactivated', blocked_until = null, block_reason = null, updated_at = now() where id = '${ANA}'`)
    const r = await db.query<Record<string, unknown>>(`select account_status, blocked_until from profiles where id = '${ANA}'`)
    expect(r.rows[0]).toEqual({ account_status: 'deactivated', blocked_until: null })
    await db.exec(`update profiles set account_status = 'active' where id = '${ANA}'`)
  })

  it('CA-14: el estudiante no puede cambiar sus propios datos del alta', async () => {
    await expect(comoAna(`update profiles set semester = 3 where id = '${ANA}'`)).rejects.toThrow(/permission denied/)
    await expect(comoAna(`update profiles set career = 'Otra' where id = '${ANA}'`)).rejects.toThrow(/permission denied/)
  })
})

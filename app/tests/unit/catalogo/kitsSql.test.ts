// @vitest-environment node
/// <reference types="node" />
// Spec 02e. Corre las migraciones REALES en un Postgres embebido (PGlite) y prueba las funciones para armar y
// cambiar kits y espacios. No toca la base alojada. Mismo arnés que inventarioSql.test.ts.
import { readFileSync, readdirSync } from 'node:fs'
import { resolve } from 'node:path'
import { PGlite } from '@electric-sql/pglite'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

const raiz = resolve(import.meta.dirname, '../../../..')
const leer = (ruta: string) => readFileSync(resolve(raiz, ruta), 'utf8')

const ANA = '00000000-0000-0000-0000-00000000000a'
const ADMIN = '00000000-0000-0000-0000-0000000000ad'

type Fila = Record<string, unknown>
let db: PGlite

async function como(quien: string, sql: string, args: unknown[] = []): Promise<Fila[]> {
  const claims = { sub: quien, app_metadata: { role: quien === ADMIN ? 'admin' : 'student' } }
  return db.transaction(async (tx) => {
    await tx.query(`select set_config('request.jwt.claims', $1, true)`, [JSON.stringify(claims)])
    await tx.exec('set local role authenticated')
    return (await tx.query<Fila>(sql, args)).rows
  })
}

async function errorDe(p: Promise<unknown>): Promise<string> {
  try {
    await p
  } catch (e) {
    return (e as { message: string }).message
  }
  throw new Error('se esperaba un error')
}

const crearKit = (nombre: string, tipo = 'kit', capacidad: number | null = null, quien = ADMIN) =>
  como(quien, 'select admin_create_kit($1, $2, $3) as id', [nombre, tipo, capacidad]).then((f) => Number(f[0]?.id))
const agregar = (kit: number, producto: number, unidad: number | null, cantidad: number | null) =>
  como(ADMIN, 'select admin_add_kit_piece($1, $2, $3, $4)', [kit, producto, unidad, cantidad])
const piezas = async (kit: number) =>
  (await db.query<Fila>('select product_id, asset_id, quantity from kit_items where kit_id = $1 order by id', [kit])).rows
const kit = async (id: number) =>
  (await db.query<Fila>('select name, kind, capacity, published_on_web from kits where id = $1', [id])).rows[0]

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
  const migraciones = readdirSync(resolve(raiz, 'supabase/migrations')).filter((f) => f.endsWith('.sql')).sort()
  for (const f of migraciones.filter((m) => m < '20261201')) await db.exec(leer(`supabase/migrations/${f}`))
  await db.exec(leer('docs/specs/01-acceso-y-cuentas/borradores/01_acceso_contrato.sql'))
  for (const f of migraciones.filter((m) => m >= '20261201')) await db.exec(leer(`supabase/migrations/${f}`))
  await db.exec(`
    insert into auth.users (id) values ('${ANA}'), ('${ADMIN}');
    insert into profiles (id, email, full_name, role) values
      ('${ANA}', 'ana@x.ec', 'Ana', 'student'), ('${ADMIN}', 'admin@x.ec', 'Admin', 'admin');
    insert into products (id, name, slug) values (1, 'Cámara Sony FX6', 'fx6'), (2, 'Trípode', 'tripode');
    insert into assets (id, product_id, name, status, published_on_web) values
      (11, 1, 'FX6 #1', 'available', true), (12, 1, 'FX6 #2', 'available', true), (13, 1, 'FX6 #3', 'damaged', false);
    insert into stock_items (id, product_id, name, quantity, published_on_web) values (21, 2, 'Trípode', 5, true);
    insert into kits (id, name, slug, kind, published_on_web) values (50, 'Kit reservado', 'kit-reservado', 'kit', true);
    insert into kit_items (kit_id, product_id, asset_id, quantity) values (50, 1, 12, 1);
    insert into reservations (id, profile_id, status, starts_at, ends_at)
      overriding system value values (1, '${ANA}', 'completed', now() - interval '3 days', now() - interval '2 days');
    insert into reservation_items (reservation_id, kit_id, quantity, starts_at, ends_at, item_name)
      values (1, 50, 1, now() - interval '3 days', now() - interval '2 days', 'Kit reservado');
    select setval(pg_get_serial_sequence('public.kits', 'id'), (select max(id) from kits));
  `)
}, 60_000)
afterAll(() => db.close())

describe('crear y nombrar (CA-1, CA-4)', () => {
  it('crea un kit y un espacio sin publicar', async () => {
    const k = await crearKit('  Kit entrevista ')
    expect(await kit(k)).toEqual({ name: 'Kit entrevista', kind: 'kit', capacity: null, published_on_web: false })
    const s = await crearKit('Estudio de TV', 'space', 12)
    expect(await kit(s)).toEqual({ name: 'Estudio de TV', kind: 'space', capacity: 12, published_on_web: false })
  })

  it('rechaza nombre vacío o repetido, tipo inválido, capacidad en un kit y a un estudiante', async () => {
    expect(await errorDe(crearKit('  '))).toBe('catalogo.invalid_name')
    expect(await errorDe(crearKit('kit ENTREVISTA'))).toBe('catalogo.duplicate_name')
    expect(await errorDe(crearKit('Otro', 'sala'))).toBe('catalogo.invalid_kind')
    expect(await errorDe(crearKit('Otro', 'kit', 3))).toBe('catalogo.invalid_amount')
    expect(await errorDe(crearKit('Otro', 'space', 0))).toBe('catalogo.invalid_amount')
    expect(await errorDe(crearKit('Otro', 'kit', null, ANA))).toBe('catalogo.not_allowed')
  })

  it('cambia el nombre, sin repetir otro', async () => {
    const k = await crearKit('Kit viejo')
    await como(ADMIN, 'select admin_rename_kit($1, $2)', [k, 'Kit nuevo'])
    expect((await kit(k))?.name).toBe('Kit nuevo')
    expect(await errorDe(como(ADMIN, 'select admin_rename_kit($1, $2)', [k, 'Kit reservado']))).toBe('catalogo.duplicate_name')
    expect(await errorDe(como(ADMIN, 'select admin_rename_kit($1, $2)', [999, 'X']))).toBe('catalogo.not_found')
  })
})

describe('piezas (CA-2, CA-3)', () => {
  it('agrega una unidad concreta y "cualquier unidad", que se suma a la existente', async () => {
    const k = await crearKit('Kit piezas')
    await agregar(k, 1, 11, null)
    await agregar(k, 2, null, 2)
    await agregar(k, 2, null, 1)
    expect(await piezas(k)).toEqual([
      { product_id: 1, asset_id: 11, quantity: 1 },
      { product_id: 2, asset_id: null, quantity: 3 },
    ])
  })

  it('no repite una unidad, no acepta una unidad de otro equipo ni cantidades fuera de rango, ni piezas en un espacio', async () => {
    const k = await crearKit('Kit errores')
    await agregar(k, 1, 11, null)
    expect(await errorDe(agregar(k, 1, 11, null))).toBe('catalogo.duplicate_piece')
    expect(await errorDe(agregar(k, 2, 11, null))).toBe('catalogo.invalid_piece')
    expect(await errorDe(agregar(k, 2, null, 0))).toBe('catalogo.invalid_amount')
    expect(await errorDe(agregar(k, 2, null, 21))).toBe('catalogo.invalid_amount')
    expect(await errorDe(agregar(k, 999, null, 1))).toBe('catalogo.not_found')
    const s = await crearKit('Sala piezas', 'space')
    expect(await errorDe(agregar(s, 2, null, 1))).toBe('catalogo.invalid_piece')
  })

  it('quita una pieza', async () => {
    const k = await crearKit('Kit quitar')
    await agregar(k, 2, null, 2)
    const [p] = (await db.query<Fila>('select id from kit_items where kit_id = $1', [k])).rows
    await como(ADMIN, 'select admin_remove_kit_piece($1)', [p?.id])
    expect(await piezas(k)).toEqual([])
    expect(await errorDe(como(ADMIN, 'select admin_remove_kit_piece(99999)'))).toBe('catalogo.not_found')
  })

  it('no acepta una unidad Dañada o Extraviada (RN-38) ni pasar de 20 al sumar "cualquier unidad"', async () => {
    const k = await crearKit('Kit límites')
    expect(await errorDe(agregar(k, 1, 13, null))).toBe('catalogo.invalid_piece')
    await agregar(k, 2, null, 15)
    expect(await errorDe(agregar(k, 2, null, 6))).toBe('catalogo.invalid_amount')
    await agregar(k, 2, null, 5)
    expect(await piezas(k)).toEqual([{ product_id: 2, asset_id: null, quantity: 20 }])
  })

  it('no deja un kit publicado sin piezas: la última no se quita', async () => {
    const k = await crearKit('Kit publicado una pieza')
    await agregar(k, 2, null, 1)
    await como(ADMIN, 'select admin_set_kit_published($1, true)', [k])
    const [p] = (await db.query<Fila>('select id from kit_items where kit_id = $1', [k])).rows
    expect(await errorDe(como(ADMIN, 'select admin_remove_kit_piece($1)', [p?.id]))).toBe('catalogo.last_piece')
    await como(ADMIN, 'select admin_set_kit_published($1, false)', [k])
    await como(ADMIN, 'select admin_remove_kit_piece($1)', [p?.id])
    expect(await piezas(k)).toEqual([])
  })

  it('ninguna función deja a un estudiante', async () => {
    for (const sql of [
      'select admin_rename_kit(50, $1)',
      'select admin_add_kit_piece(50, 2, null, 1)',
      'select admin_remove_kit_piece(1)',
      'select admin_set_kit_published(50, false)',
      'select admin_delete_kit(50)',
    ]) {
      expect(await errorDe(como(ANA, sql, sql.includes('$1') ? ['X'] : []))).toBe('catalogo.not_allowed')
    }
  })
})

describe('publicar y borrar (CA-5, CA-6)', () => {
  it('un kit sin piezas no se publica; con piezas sí; un espacio sin piezas sí', async () => {
    const k = await crearKit('Kit publicar')
    expect(await errorDe(como(ADMIN, 'select admin_set_kit_published($1, true)', [k]))).toBe('catalogo.empty_kit')
    await agregar(k, 2, null, 1)
    await como(ADMIN, 'select admin_set_kit_published($1, true)', [k])
    expect((await kit(k))?.published_on_web).toBe(true)
    expect((await db.query<Fila>('select parts_count from v_kits where id = $1', [k])).rows[0]?.parts_count).toBe(1)
    await como(ADMIN, 'select admin_set_kit_published($1, false)', [k])
    expect((await kit(k))?.published_on_web).toBe(false)
    const s = await crearKit('Sala publicar', 'space')
    await como(ADMIN, 'select admin_set_kit_published($1, true)', [s])
    expect((await kit(s))?.published_on_web).toBe(true)
  })

  it('borra un kit que nunca se reservó, con sus piezas; uno reservado no', async () => {
    const k = await crearKit('Kit borrar')
    await agregar(k, 2, null, 1)
    await como(ADMIN, 'select admin_delete_kit($1)', [k])
    expect(await kit(k)).toBeUndefined()
    expect(await piezas(k)).toEqual([])
    expect(await errorDe(como(ADMIN, 'select admin_delete_kit(50)'))).toBe('catalogo.in_use')
  })
})

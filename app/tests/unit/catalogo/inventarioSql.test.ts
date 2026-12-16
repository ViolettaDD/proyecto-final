// @vitest-environment node
/// <reference types="node" />
// Spec 02d. Corre las migraciones REALES en un Postgres embebido (PGlite) y prueba las funciones para agregar y
// quitar equipos desde Inventario. No toca la base alojada. Mismo arnés que editarSolicitudSql.test.ts.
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

async function errorDe(p: Promise<unknown>): Promise<{ message: string; detail: unknown }> {
  try {
    await p
  } catch (e) {
    const err = e as { message: string; detail?: string }
    return { message: err.message, detail: err.detail ?? null }
  }
  throw new Error('se esperaba un error')
}

const crear = (quien: string, nombre: string, categoria: number | null, unidades: number | null, cantidad: number | null) =>
  como(quien, 'select admin_create_product($1, $2, $3, $4) as id', [nombre, categoria, unidades, cantidad]).then((f) => Number(f[0]?.id))

const unidadesDe = async (producto: number) =>
  (await db.query<Fila>('select name, status, published_on_web from assets where product_id = $1 order by id', [producto])).rows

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
    insert into categories (id, name, slug) values (1, 'Audio', 'audio');
    insert into products (id, name, slug) values (1, 'Cámara Sony FX6', 'fx6'), (2, 'Trípode', 'tripode');
    insert into assets (id, product_id, name, status, published_on_web) values
      (11, 1, 'FX6 #1', 'available', true), (12, 1, 'FX6 #4', 'available', true), (13, 1, 'FX6 #5', 'available', true);
    insert into stock_items (id, product_id, name, quantity, published_on_web) values (21, 2, 'Trípode', 5, true);
    insert into kits (id, name, slug, kind, published_on_web) values (1, 'Kit FX6', 'kit-fx6', 'kit', true);
    insert into kit_items (kit_id, product_id, asset_id, quantity) values (1, 1, 13, 1);
    insert into reservations (id, profile_id, status, starts_at, ends_at)
      overriding system value values (1, '${ANA}', 'approved', now() + interval '1 day', now() + interval '2 days');
    insert into reservation_items (reservation_id, asset_id, stock_item_id, quantity, starts_at, ends_at, item_name) values
      (1, 11, null, 1, now() + interval '1 day', now() + interval '2 days', 'FX6'),
      (1, null, 21, 3, now() + interval '1 day', now() + interval '2 days', 'Trípode');
    -- Como en una base cargada con ids fijos: la secuencia sigue después del más alto.
    select setval(pg_get_serial_sequence('public.products', 'id'), (select max(id) from products));
    select setval(pg_get_serial_sequence('public.assets', 'id'), (select max(id) from assets));
    select setval(pg_get_serial_sequence('public.stock_items', 'id'), (select max(id) from stock_items));
  `)
}, 60_000)
afterAll(() => db.close())

describe('admin_create_product (CA-1 a CA-3)', () => {
  it('con número: crea las unidades "<nombre> #n", disponibles y publicadas', async () => {
    const id = await crear(ADMIN, '  Micrófono Rode NTG ', 1, 3, null)
    const [p] = (await db.query<Fila>('select name, category_id, slug from products where id = $1', [id])).rows
    expect(p).toMatchObject({ name: 'Micrófono Rode NTG', category_id: 1 })
    expect(String(p?.slug)).toMatch(/^micr.fono-rode-ntg-\d+$/)
    expect(await unidadesDe(id)).toEqual([
      { name: 'Micrófono Rode NTG #1', status: 'available', published_on_web: true },
      { name: 'Micrófono Rode NTG #2', status: 'available', published_on_web: true },
      { name: 'Micrófono Rode NTG #3', status: 'available', published_on_web: true },
    ])
  })

  it('sin número: crea un solo stock_item publicado con la cantidad', async () => {
    const id = await crear(ADMIN, 'Cable XLR', null, null, 10)
    const filas = (await db.query<Fila>('select name, quantity, published_on_web from stock_items where product_id = $1', [id])).rows
    expect(filas).toEqual([{ name: 'Cable XLR', quantity: 10, published_on_web: true }])
    expect(await unidadesDe(id)).toEqual([])
  })

  it('rechaza nombre vacío, repetido, categoría que no existe y cantidades inválidas', async () => {
    expect((await errorDe(crear(ADMIN, '   ', 1, 1, null))).message).toBe('catalogo.invalid_name')
    expect((await errorDe(crear(ADMIN, 'x'.repeat(121), 1, 1, null))).message).toBe('catalogo.invalid_name')
    expect((await errorDe(crear(ADMIN, 'cámara sony fx6', 1, 1, null))).message).toBe('catalogo.duplicate_name')
    expect((await errorDe(crear(ADMIN, 'Nuevo', 99, 1, null))).message).toBe('catalogo.invalid_category')
    for (const [u, c] of [[1, 1], [null, null], [0, null], [51, null], [null, 1000]] as const) {
      expect((await errorDe(crear(ADMIN, 'Nuevo', 1, u, c))).message).toBe('catalogo.invalid_amount')
    }
    expect((await db.query<Fila>(`select 1 from products where name = 'Nuevo'`)).rows).toEqual([])
  })

  it('un estudiante no puede', async () => {
    expect((await errorDe(crear(ANA, 'Otro', 1, 1, null))).message).toBe('catalogo.not_allowed')
  })
})

describe('admin_add_units (CA-4)', () => {
  it('sigue el número más alto que ya tiene el equipo', async () => {
    await como(ADMIN, 'select admin_add_units(1, 2)')
    const nombres = (await unidadesDe(1)).map((u) => u.name)
    expect(nombres.slice(-2)).toEqual(['Cámara Sony FX6 #6', 'Cámara Sony FX6 #7'])
  })

  it('no a un equipo sin número, ni fuera de rango, ni si no existe', async () => {
    expect((await errorDe(como(ADMIN, 'select admin_add_units(2, 1)'))).message).toBe('catalogo.has_stock')
    expect((await errorDe(como(ADMIN, 'select admin_add_units(1, 0)'))).message).toBe('catalogo.invalid_amount')
    expect((await errorDe(como(ADMIN, 'select admin_add_units(999, 1)'))).message).toBe('catalogo.not_found')
  })
})

describe('admin_set_stock_quantity (CA-5)', () => {
  it('cambia la cantidad, pero no por debajo de lo reservado', async () => {
    await como(ADMIN, 'select admin_set_stock_quantity(21, 8)')
    expect((await db.query<Fila>('select quantity from stock_items where id = 21')).rows[0]?.quantity).toBe(8)
    const e = await errorDe(como(ADMIN, 'select admin_set_stock_quantity(21, 2)'))
    expect(e).toEqual({ message: 'catalogo.in_use', detail: '3' })
    await como(ADMIN, 'select admin_set_stock_quantity(21, 3)')
    expect((await errorDe(como(ADMIN, 'select admin_set_stock_quantity(21, -1)'))).message).toBe('catalogo.invalid_amount')
  })

  it('cuenta lo que está Atrasado aunque su devolución ya pasó', async () => {
    await db.exec(`
      insert into reservations (id, profile_id, status, starts_at, ends_at)
        overriding system value values (2, '${ANA}', 'overdue', now() - interval '3 days', now() - interval '1 day');
      insert into reservation_items (reservation_id, stock_item_id, quantity, starts_at, ends_at, item_name)
        values (2, 21, 2, now() - interval '3 days', now() - interval '1 day', 'Trípode');
    `)
    expect(await errorDe(como(ADMIN, 'select admin_set_stock_quantity(21, 4)'))).toEqual({ message: 'catalogo.in_use', detail: '5' })
  })
})

describe('admin_remove_asset (CA-6)', () => {
  it('borra una unidad que nunca se reservó', async () => {
    await como(ADMIN, 'select admin_remove_asset(12)')
    expect((await db.query<Fila>('select 1 from assets where id = 12')).rows).toEqual([])
  })

  it('no borra una unidad con reservas ni una pieza de kit', async () => {
    expect((await errorDe(como(ADMIN, 'select admin_remove_asset(11)'))).message).toBe('catalogo.in_use')
    expect((await errorDe(como(ADMIN, 'select admin_remove_asset(13)'))).message).toBe('catalogo.in_use')
    expect((await errorDe(como(ANA, 'select admin_remove_asset(13)'))).message).toBe('catalogo.not_allowed')
  })
})

describe('admin_set_product_published (CA-7)', () => {
  it('despublica y vuelve a publicar todas las unidades y cantidades del equipo', async () => {
    await como(ADMIN, 'select admin_set_product_published(2, false)')
    expect((await db.query<Fila>('select published_on_web from stock_items where product_id = 2')).rows).toEqual([{ published_on_web: false }])
    await como(ADMIN, 'select admin_set_product_published(1, false)')
    expect((await unidadesDe(1)).every((u) => u.published_on_web === false)).toBe(true)
    await como(ADMIN, 'select admin_set_product_published(1, true)')
    expect((await unidadesDe(1)).every((u) => u.published_on_web === true)).toBe(true)
    expect((await errorDe(como(ADMIN, 'select admin_set_product_published(999, true)'))).message).toBe('catalogo.not_found')
  })
})

// @vitest-environment node
/// <reference types="node" />
// Spec 02c. Corre las migraciones REALES en un Postgres embebido (PGlite) y prueba
// admin_update_reservation_items. No toca la base alojada. Mismo arnés que tests/unit/reservas/sql.test.ts (C).
import { readFileSync, readdirSync } from 'node:fs'
import { resolve } from 'node:path'
import { PGlite } from '@electric-sql/pglite'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'

const raiz = resolve(import.meta.dirname, '../../../..')
const leer = (ruta: string) => readFileSync(resolve(raiz, ruta), 'utf8')

const ANA = '00000000-0000-0000-0000-00000000000a'
const BETO = '00000000-0000-0000-0000-00000000000b'
const ADMIN = '00000000-0000-0000-0000-0000000000ad'

// Un lunes fijo y lejano (no depende de la fecha de hoy), en hora de Guayaquil (UTC−5).
const hora = (h: number, m = 0) => new Date(Date.UTC(2099, 0, 5, h + 5, m)).toISOString()

type Fila = Record<string, unknown>
let db: PGlite

async function como(quien: string | null, sql: string, args: unknown[] = []): Promise<Fila[]> {
  const claims = quien ? { sub: quien, app_metadata: { role: quien === ADMIN ? 'admin' : 'student' } } : {}
  return db.transaction(async (tx) => {
    await tx.query(`select set_config('request.jwt.claims', $1, true)`, [JSON.stringify(claims)])
    await tx.exec(`set local role ${quien ? 'authenticated' : 'anon'}`)
    return (await tx.query<Fila>(sql, args)).rows
  })
}

/** Crea una reserva directamente (como la dueña en el SQL Editor), con su estado y artículos. */
async function reserva(estado: string, articulos: { asset?: number; stock?: number; kit?: number; q?: number }[], perfil = ANA) {
  const [r] = (
    await db.query<Fila>(
      `insert into reservations (profile_id, status, starts_at, ends_at) values ($1, $2::reservation_status, $3, $4) returning id`,
      [perfil, estado, hora(10), hora(12)],
    )
  ).rows
  const id = Number(r?.id)
  for (const a of articulos) {
    await db.query(
      `insert into reservation_items (reservation_id, asset_id, stock_item_id, kit_id, quantity, starts_at, ends_at, item_name)
       values ($1, $2, $3, $4, $5, $6, $7, 'x')`,
      [id, a.asset ?? null, a.stock ?? null, a.kit ?? null, a.q ?? 1, hora(10), hora(12)],
    )
  }
  return id
}

const editar = (quien: string | null, id: number, items: unknown) =>
  como(quien, 'select admin_update_reservation_items($1, $2::jsonb)', [id, JSON.stringify(items)])

const articulosDe = async (id: number) =>
  (
    await db.query<Fila>(
      `select asset_id, stock_item_id, kit_id, quantity, item_name, unit_label from reservation_items
       where reservation_id = $1 order by coalesce(asset_id, stock_item_id, kit_id)`,
      [id],
    )
  ).rows

/** El error de Postgres: message y detail. */
async function errorDe(p: Promise<unknown>): Promise<{ message: string; detail: unknown }> {
  try {
    await p
  } catch (e) {
    const err = e as { message: string; detail?: string }
    return { message: err.message, detail: err.detail ? JSON.parse(err.detail) : null }
  }
  throw new Error('se esperaba un error')
}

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
    insert into auth.users (id) values ('${ANA}'), ('${BETO}'), ('${ADMIN}');
    insert into profiles (id, email, full_name, role) values
      ('${ANA}', 'ana@x.ec', 'Ana', 'student'), ('${BETO}', 'beto@x.ec', 'Beto', 'student'), ('${ADMIN}', 'admin@x.ec', 'Admin', 'admin');
    insert into products (id, name, slug) values (1, 'Cámara Sony FX6', 'fx6'), (2, 'Trípode', 'tripode');
    insert into assets (id, product_id, name, status, published_on_web) values
      (11, 1, 'FX6 #1', 'available', true), (12, 1, 'FX6 #2', 'available', true), (13, 1, 'FX6 #3', 'available', true),
      (14, 1, 'FX6 #4', 'maintenance', true), (16, 1, 'FX6 #6', 'available', false);
    insert into stock_items (id, product_id, name, quantity, published_on_web) values (21, 2, 'Trípode', 5, true);
    insert into kits (id, name, slug, kind, published_on_web) values
      (2, 'Sala H104', 'h104', 'space', true), (3, 'Kit con pieza en mantenimiento', 'kit-mant', 'kit', true);
    insert into kit_items (kit_id, product_id, asset_id, quantity) values (3, 1, 14, 1);
  `)
}, 60_000)
afterAll(() => db.close())
beforeEach(() => db.exec(`truncate reservations restart identity cascade; update reservation_settings set preparation_minutes = 0;`))

describe('admin_update_reservation_items (spec 02c)', () => {
  it('un estudiante no puede → catalogo.not_allowed', async () => {
    const id = await reserva('pending', [{ asset: 11 }])
    expect((await errorDe(editar(ANA, id, [{ kind: 'asset', id: 12 }]))).message).toBe('catalogo.not_allowed')
    expect((await errorDe(editar(null, id, [{ kind: 'asset', id: 12 }]))).message).toMatch(/permission denied|not_allowed/)
  })

  it('el admin agrega una unidad libre a una En espera, con su nombre y número', async () => {
    const id = await reserva('pending', [{ asset: 11 }])
    await editar(ADMIN, id, [{ kind: 'asset', id: 11 }, { kind: 'asset', id: 12 }])
    const filas = await articulosDe(id)
    expect(filas.map((f) => f.asset_id)).toEqual([11, 12])
    expect(filas[0]?.item_name).toBe('x') // la que seguía no se tocó
    expect(filas[1]).toMatchObject({ item_name: 'Cámara Sony FX6', unit_label: '2' })
  })

  it('a una Aprobada no se le agrega una unidad que está en otra Aprobada → unavailable con detail', async () => {
    await reserva('approved', [{ asset: 12 }], BETO)
    const id = await reserva('approved', [{ asset: 11 }])
    const e = await errorDe(editar(ADMIN, id, [{ kind: 'asset', id: 11 }, { kind: 'asset', id: 12 }]))
    expect(e.message).toBe('catalogo.unavailable')
    expect(e.detail).toEqual([{ kind: 'asset', id: 12, reason: 'occupied' }])
    expect((await articulosDe(id)).map((f) => f.asset_id)).toEqual([11]) // nada cambió
  })

  it('las En espera de otros no bloquean (RN-10) y la reserva no choca consigo misma', async () => {
    await reserva('pending', [{ asset: 12 }], BETO)
    const id = await reserva('approved', [{ asset: 11 }])
    await editar(ADMIN, id, [{ kind: 'asset', id: 11 }, { kind: 'asset', id: 12 }])
    expect((await articulosDe(id)).map((f) => f.asset_id)).toEqual([11, 12])
  })

  it('quitar todo → catalogo.empty_items', async () => {
    const id = await reserva('pending', [{ asset: 11 }])
    expect((await errorDe(editar(ADMIN, id, []))).message).toBe('catalogo.empty_items')
  })

  it('una Finalizada → catalogo.not_editable; una que no existe → not_found', async () => {
    const id = await reserva('completed', [{ asset: 11 }])
    expect((await errorDe(editar(ADMIN, id, [{ kind: 'asset', id: 12 }]))).message).toBe('catalogo.not_editable')
    expect((await errorDe(editar(ADMIN, 9999, [{ kind: 'asset', id: 12 }]))).message).toBe('catalogo.not_found')
  })

  it('formato inválido o artículo repetido → catalogo.invalid_items', async () => {
    const id = await reserva('pending', [{ asset: 11 }])
    for (const malo of [
      [{ kind: 'mesa', id: 1 }],
      [{ kind: 'asset', id: 'x' }],
      [{ kind: 'asset', id: 12, quantity: 2 }],
      [{ kind: 'asset', id: 12 }, { kind: 'asset', id: 12 }],
    ]) {
      expect((await errorDe(editar(ADMIN, id, malo))).message).toBe('catalogo.invalid_items')
    }
  })

  it('no agrega una unidad nueva en mantenimiento o sin publicar → not_bookable', async () => {
    const id = await reserva('pending', [{ asset: 11 }])
    const e = await errorDe(editar(ADMIN, id, [{ kind: 'asset', id: 11 }, { kind: 'asset', id: 14 }, { kind: 'asset', id: 16 }]))
    expect(e.message).toBe('catalogo.unavailable')
    expect(e.detail).toEqual(
      expect.arrayContaining([
        { kind: 'asset', id: 14, reason: 'not_bookable' },
        { kind: 'asset', id: 16, reason: 'not_bookable' },
      ]),
    )
  })

  it('quita, cambia la cantidad de un equipo sin número y agrega un espacio, sin borrar lo que sigue', async () => {
    const id = await reserva('approved', [{ asset: 11 }, { asset: 12 }, { stock: 21, q: 1 }])
    const antes = (await articulosDe(id)).find((f) => f.stock_item_id === 21)
    await editar(ADMIN, id, [{ kind: 'asset', id: 11 }, { kind: 'stock_item', id: 21, quantity: 3 }, { kind: 'kit', id: 2 }])
    const filas = await articulosDe(id)
    expect(filas.map((f) => [f.asset_id, f.stock_item_id, f.kit_id, f.quantity])).toEqual([
      [null, null, 2, 1],
      [11, null, null, 1],
      [null, 21, null, 3],
    ])
    expect(filas.find((f) => f.stock_item_id === 21)?.item_name).toBe(antes?.item_name)
  })

  it('no pasa de la cantidad que hay de un equipo sin número → insufficient', async () => {
    await reserva('approved', [{ stock: 21, q: 4 }], BETO)
    const id = await reserva('approved', [{ asset: 11 }])
    const e = await errorDe(editar(ADMIN, id, [{ kind: 'asset', id: 11 }, { kind: 'stock_item', id: 21, quantity: 2 }]))
    expect(e.detail).toEqual([{ kind: 'stock_item', id: 21, reason: 'insufficient' }])
  })

  it('un lote sin quantity vale 1, como en create_request (no escribe NULL)', async () => {
    const id = await reserva('pending', [{ asset: 11 }, { stock: 21, q: 3 }])
    await editar(ADMIN, id, [{ kind: 'asset', id: 11 }, { kind: 'stock_item', id: 21 }])
    expect((await articulosDe(id)).find((f) => f.stock_item_id === 21)?.quantity).toBe(1)
  })

  it('un kit nuevo con una pieza fuera de servicio → not_bookable (RN-24, RN-25)', async () => {
    const id = await reserva('pending', [{ asset: 11 }])
    const e = await errorDe(editar(ADMIN, id, [{ kind: 'asset', id: 11 }, { kind: 'kit', id: 3 }]))
    expect(e.message).toBe('catalogo.unavailable')
    expect(e.detail).toEqual(expect.arrayContaining([{ kind: 'kit', id: 3, reason: 'not_bookable' }]))
  })

  it('lo que la reserva ya tenía y pasó a mantenimiento no impide editar el resto', async () => {
    const id = await reserva('approved', [{ asset: 14 }])
    await editar(ADMIN, id, [{ kind: 'asset', id: 14 }, { kind: 'asset', id: 12 }])
    expect((await articulosDe(id)).map((f) => f.asset_id)).toEqual([12, 14])
  })

  it('fuera del horario laboral → schedule', async () => {
    const [r] = (
      await db.query<Fila>(
        `insert into reservations (profile_id, status, starts_at, ends_at) values ($1, 'pending', $2, $3) returning id`,
        [ANA, hora(18), hora(19)],
      )
    ).rows
    const id = Number(r?.id)
    const e = await errorDe(editar(ADMIN, id, [{ kind: 'asset', id: 12 }]))
    expect(e.detail).toEqual([{ kind: 'asset', id: 12, reason: 'schedule' }])
  })
})

describe('aviso al estudiante cuando cambian sus artículos (spec 02c CA-9, spec 03 CA-10)', () => {
  const eventos = (quien: string, id: number) =>
    como(quien, `select kind, to_status from reservation_events where reservation_id = $1 order by id`, [id])

  it('registra items_changed solo si algo cambió, y el estudiante lo lee', async () => {
    const id = await reserva('pending', [{ asset: 11 }])
    await editar(ADMIN, id, [{ kind: 'asset', id: 11 }]) // misma lista: no cambia nada
    expect((await eventos(ANA, id)).filter((e) => e.kind === 'items_changed')).toEqual([])
    await editar(ADMIN, id, [{ kind: 'asset', id: 11 }, { kind: 'asset', id: 12 }])
    expect((await eventos(ANA, id)).filter((e) => e.kind === 'items_changed')).toEqual([{ kind: 'items_changed', to_status: 'pending' }])
  })

  it('cada estudiante ve solo los eventos de sus reservas y nadie ve quién los hizo', async () => {
    const deAna = await reserva('pending', [{ asset: 11 }])
    const deBeto = await reserva('pending', [{ asset: 12 }], BETO)
    await editar(ADMIN, deAna, [{ kind: 'asset', id: 13 }])
    await editar(ADMIN, deBeto, [{ kind: 'stock_item', id: 21, quantity: 2 }])
    expect(await eventos(ANA, deBeto)).toEqual([])
    expect((await eventos(BETO, deBeto)).map((e) => e.kind)).toEqual(['status', 'items_changed'])
    expect((await eventos(ADMIN, deAna)).map((e) => e.kind)).toEqual(['status', 'items_changed'])
    await expect(como(ANA, 'select changed_by from reservation_events')).rejects.toThrow(/permission denied/)
  })

  it('los cambios de estado siguen como kind = status', async () => {
    await db.exec(`insert into reservations (profile_id, status, starts_at, ends_at) values ('${ANA}', 'pending', now() + interval '2 days', now() + interval '3 days')`)
    const [f] = (await db.query<Fila>(`select kind from reservation_events order by id desc limit 1`)).rows
    expect(f?.kind).toBe('status')
  })
})

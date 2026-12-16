// @vitest-environment node
/// <reference types="node" />
// Spec 03. Corre las migraciones REALES (base, contrato de A, B y C) en un Postgres embebido (PGlite) y
// prueba disponibilidad, solicitudes, transiciones y RLS. No toca la base alojada.
import { readFileSync, readdirSync } from 'node:fs'
import { resolve } from 'node:path'
import { PGlite } from '@electric-sql/pglite'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'

const raiz = resolve(import.meta.dirname, '../../../..')
const leer = (ruta: string) => readFileSync(resolve(raiz, ruta), 'utf8')

const ANA = '00000000-0000-0000-0000-00000000000a'
const BETO = '00000000-0000-0000-0000-00000000000b'
const ADMIN = '00000000-0000-0000-0000-0000000000ad'

// Próximo lunes a partir de dentro de 7 días, en hora de Guayaquil (UTC−5).
const lunes = (() => {
  const d = new Date(Date.now() + 7 * 86_400_000)
  d.setUTCDate(d.getUTCDate() + ((8 - d.getUTCDay()) % 7))
  return d
})()
const hora = (h: number, m = 0, masDias = 0) =>
  new Date(Date.UTC(lunes.getUTCFullYear(), lunes.getUTCMonth(), lunes.getUTCDate() + masDias, h + 5, m)).toISOString()

interface Articulo {
  kind: 'asset' | 'stock_item' | 'kit'
  id: number
  quantity?: number
}
const unidad = (id: number): Articulo => ({ kind: 'asset', id })
const kit = (id: number): Articulo => ({ kind: 'kit', id })
const stock = (id: number, quantity: number): Articulo => ({ kind: 'stock_item', id, quantity })

let db: PGlite
type Fila = Record<string, unknown>

async function como(quien: string | null, sql: string, args: unknown[] = []): Promise<Fila[]> {
  const claims = quien ? { sub: quien, app_metadata: { role: quien === ADMIN ? 'admin' : 'student' } } : {}
  return db.transaction(async (tx) => {
    await tx.query(`select set_config('request.jwt.claims', $1, true)`, [JSON.stringify(claims)])
    await tx.exec(`set local role ${quien ? 'authenticated' : 'anon'}`)
    return (await tx.query<Fila>(sql, args)).rows
  })
}

const solicitar = async (quien: string, articulos: Articulo[], inicio = hora(10), fin = hora(12), clave: string | null = null) => {
  const [f] = await como(quien, 'select * from create_request($1::jsonb, $2, $3, null, $4)', [JSON.stringify(articulos), inicio, fin, clave])
  return Number(f?.reservation_id)
}
const pasarA = (quien: string, id: number, estado: string, nota: string | null = null) =>
  como(quien, 'select * from change_request_status($1, $2::public.reservation_status, $3)', [id, estado, nota])
const disponible = async (tipo: string, id: number, inicio = hora(10), fin = hora(12)) =>
  (await como(BETO, 'select * from search_availability($1, $2) where kind = $3 and item_id = $4', [inicio, fin, tipo, id]))[0]
const estadoDe = async (id: number) => (await db.query<Fila>('select status from reservations where id = $1', [id])).rows[0]?.status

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
    -- Supabase da todos los permisos por defecto: lo que protege es RLS y los revoke de las migraciones.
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
    insert into products (id, name, slug, after_hours_allowed) values
      (1, 'Cámara Sony FX6', 'fx6', false), (2, 'Trípode', 'tripode', false), (3, 'Editora', 'editora', true), (4, 'Cable', 'cable', false);
    insert into assets (id, product_id, name, status, published_on_web) values
      (11, 1, 'FX6 #1', 'available', true), (12, 1, 'FX6 #2', 'available', true), (13, 1, 'FX6 #3', 'available', true),
      (14, 1, 'FX6 #4', 'maintenance', true), (15, 1, 'FX6 #5', 'lost', true), (31, 3, 'Editora', 'available', true);
    insert into stock_items (id, product_id, name, quantity, published_on_web) values (21, 2, 'Trípode', 5, true), (41, 4, 'Cable', 40, true);
    insert into kits (id, name, slug, kind, published_on_web) values
      (1, 'Kit FX6', 'kit-fx6', 'kit', true), (2, 'Sala H104', 'h104', 'space', true), (3, 'Kit foto', 'kit-foto', 'kit', true);
    insert into kit_items (kit_id, product_id, asset_id, quantity) values (1, 1, 11, 1), (1, 2, null, 2), (3, 1, null, 2);
  `)
}, 60_000)
afterAll(() => db.close())
beforeEach(() =>
  db.exec(`
    truncate reservations restart identity cascade; delete from carts;
    update profiles set account_status = 'active', blocked_until = null, block_reason = null;
    update reservation_settings set preparation_minutes = 0;
  `),
)

describe('migraciones', () => {
  it('las de C se pueden correr dos veces sin error ni pérdida de datos', async () => {
    const id = await solicitar(ANA, [unidad(11)])
    for (const f of readdirSync(resolve(raiz, 'supabase/migrations')).filter((m) => m.includes('_reservas_')).sort()) {
      await db.exec(leer(`supabase/migrations/${f}`))
    }
    expect(await estadoDe(id)).toBe('pending')
  })
})

describe('disponibilidad', () => {
  it('muestra unidades libres y en mantenimiento, y nunca las extraviadas', async () => {
    const f = await disponible('product', 1)
    expect(f?.free_units).toBe(3)
    expect(f?.units).toEqual([
      { asset_id: 11, status: 'available' },
      { asset_id: 12, status: 'available' },
      { asset_id: 13, status: 'available' },
      { asset_id: 14, status: 'maintenance' },
    ])
  })
  it('una solicitud En espera no aparta nada; una aprobada sí, solo en su franja (RN-10, P-31)', async () => {
    const id = await solicitar(ANA, [unidad(12)])
    expect((await disponible('product', 1))?.free_units).toBe(3)
    await pasarA(ADMIN, id, 'approved')
    const f = await disponible('product', 1)
    expect(f?.free_units).toBe(2)
    expect(f?.units).toContainEqual({ asset_id: 12, status: 'occupied' })
    expect((await disponible('product', 1, hora(12), hora(13)))?.free_units).toBe(3)
  })
  it('por cantidad: cuenta el máximo simultáneo, no la suma del día', async () => {
    await pasarA(ADMIN, await solicitar(ANA, [stock(21, 3)], hora(9), hora(10)), 'approved')
    await pasarA(ADMIN, await solicitar(ANA, [stock(21, 4)], hora(11), hora(12)), 'approved')
    expect((await disponible('product', 2, hora(9), hora(12)))?.free_units).toBe(1)
    await expect(solicitar(BETO, [stock(21, 2)], hora(9), hora(12))).rejects.toThrow('reservas.unavailable')
  })
  it('la preparación configurable separa dos reservas de la misma unidad, antes y después', async () => {
    await db.exec('update reservation_settings set preparation_minutes = 30')
    await pasarA(ADMIN, await solicitar(ANA, [unidad(11)]), 'approved')
    await expect(solicitar(BETO, [unidad(11)], hora(12), hora(13))).rejects.toThrow('reservas.unavailable')
    await expect(solicitar(BETO, [unidad(11)], hora(9), hora(10))).rejects.toThrow('reservas.unavailable')
    await expect(solicitar(BETO, [unidad(11)], hora(12, 30), hora(13))).resolves.toBeGreaterThan(0)
    await expect(solicitar(BETO, [unidad(11)], hora(9), hora(9, 30))).resolves.toBeGreaterThan(0)
  })
})

describe('feriados', () => {
  const navidad = (h: number) => `2026-12-25T${h + 5}:00:00Z` // viernes
  it('no se retira ni se devuelve en feriado, tampoco computadoras; sí se puede pasar por encima', async () => {
    expect((await disponible('product', 1, navidad(10), navidad(12)))?.free_units).toBe(0)
    expect((await disponible('space', 2, navidad(10), navidad(12)))?.free_units).toBe(0)
    for (const articulo of [unidad(11), kit(2), unidad(31)]) {
      const filas = await como(ANA, 'select * from check_cart($1::jsonb, $2, $3)', [JSON.stringify([articulo]), navidad(10), navidad(12)])
      expect(filas).toEqual([{ item_index: 0, reason: 'holiday' }])
    }
    // Solo la devolución en Año Nuevo.
    await expect(solicitar(ANA, [unidad(11)], '2026-12-30T15:00:00Z', '2027-01-01T15:00:00Z')).rejects.toThrow('reservas.unavailable')
    await expect(solicitar(ANA, [unidad(11)], '2026-12-24T15:00:00Z', '2026-12-28T15:00:00Z')).resolves.toBeGreaterThan(0)
  })
  it('solo el admin cambia los feriados; todos los leen', async () => {
    await expect(como(ANA, `insert into holidays values ('2026-12-07', 'x', 'x')`)).rejects.toThrow(/row-level security/)
    expect(await como(ANA, `delete from holidays returning day`)).toEqual([])
    await como(ADMIN, `insert into holidays values ('2026-12-07', 'Receso', 'Break')`)
    expect(await como(null, `select name_es from holidays where day = '2026-12-07'`)).toEqual([{ name_es: 'Receso' }])
    await como(ADMIN, `delete from holidays where day = '2026-12-07'`)
  })
  it('todos los feriados de la lista caen entre semana, salvo Navidad 2027 y Año Nuevo 2028', async () => {
    const { rows } = await db.query<Fila>(`select day::text as day from holidays where extract(isodow from day) > 5 order by 1`)
    expect(rows.map((f) => f.day)).toEqual(['2027-12-25', '2028-01-01'])
  })
})

describe('kits y espacios (P-18)', () => {
  it('reservar una pieza ocupa el kit, y reservar el kit ocupa sus piezas', async () => {
    const pieza = await solicitar(ANA, [unidad(11)])
    await pasarA(ADMIN, pieza, 'approved')
    expect((await disponible('kit', 1))?.free_units).toBe(0)
    await pasarA(ADMIN, pieza, 'cancelled')
    expect((await disponible('kit', 1))?.free_units).toBe(1)
    await pasarA(ADMIN, await solicitar(ANA, [kit(1)]), 'approved')
    expect((await disponible('product', 1))?.units).toContainEqual({ asset_id: 11, status: 'occupied' })
    expect((await disponible('product', 2))?.free_units).toBe(3)
  })
  it('piezas "cualquier unidad": con 3 cámaras, un kit de 2 deja solo 1', async () => {
    await pasarA(ADMIN, await solicitar(ANA, [kit(3)]), 'approved')
    expect((await disponible('product', 1))?.free_units).toBe(1)
    await expect(solicitar(BETO, [unidad(12), unidad(13)])).rejects.toThrow('reservas.unavailable')
  })
  it('un kit y su propia pieza en la misma solicitud chocan', async () => {
    await expect(solicitar(ANA, [kit(1), unidad(11)])).rejects.toThrow('reservas.unavailable')
    const filas = await como(ANA, 'select * from check_cart($1::jsonb, $2, $3) order by 1', [
      JSON.stringify([kit(1), unidad(11), stock(41, 1)]), hora(10), hora(12),
    ])
    expect(filas.map((f) => f.item_index)).toEqual([0, 1])
  })
  it('un espacio aprobado queda ocupado', async () => {
    await pasarA(ADMIN, await solicitar(ANA, [kit(2)]), 'approved')
    expect((await disponible('space', 2))?.free_units).toBe(0)
  })
})

describe('create_request', () => {
  it('crea una sola reserva con más de 25 artículos y vacía el carrito', async () => {
    await como(ANA, `insert into carts (profile_id, items) values ($1, '[{"kind":"asset","id":11,"quantity":1}]')`, [ANA])
    const id = await solicitar(ANA, [unidad(11), unidad(12), kit(2), stock(21, 5), stock(41, 30)])
    const [r] = await como(ANA, 'select *, (select sum(quantity)::int from reservation_items) as n from reservations')
    expect(r).toMatchObject({ id, status: 'pending', n: 38 })
    expect(Number(r?.code)).toBeGreaterThanOrEqual(10000)
    expect((await como(ANA, 'select items from carts'))[0]?.items).toEqual([])
    const items = await como(ANA, 'select name, unit_label from v_reservation_items order by id limit 1')
    expect(items[0]).toEqual({ name: 'Cámara Sony FX6', unit_label: '1' })
  })
  it('acepta más de 25 líneas distintas', async () => {
    await db.exec(`insert into assets (id, product_id, name, published_on_web) select 100 + n, 4, 'Cable #' || n, true from generate_series(1, 30) n`)
    const id = await solicitar(ANA, Array.from({ length: 30 }, (_, i) => unidad(101 + i)))
    expect((await db.query('select 1 from reservation_items where reservation_id = $1', [id])).rows).toHaveLength(30)
    await db.exec('truncate reservations cascade; delete from assets where id > 100')
  })
  it('es atómica: si un artículo falla, no queda nada y el carrito se conserva', async () => {
    await como(ANA, `insert into carts (profile_id, items) values ($1, '[{"kind":"asset","id":14,"quantity":1}]')`, [ANA])
    await expect(solicitar(ANA, [unidad(11), unidad(14)])).rejects.toThrow('reservas.unavailable') // 14 en mantenimiento
    expect((await db.query('select 1 from reservations')).rows).toHaveLength(0)
    expect((await como(ANA, 'select items from carts'))[0]?.items).toHaveLength(1)
  })
  it('el doble toque con la misma clave devuelve la misma reserva', async () => {
    const clave = '11111111-1111-4111-8111-111111111111'
    expect(await solicitar(ANA, [unidad(11)], hora(10), hora(12), clave)).toBe(await solicitar(ANA, [unidad(11)], hora(10), hora(12), clave))
    expect((await db.query('select 1 from reservations')).rows).toHaveLength(1)
  })
  it('rechaza extraviadas, duplicadas, horarios inválidos, pasado, vacío y datos raros', async () => {
    await expect(solicitar(ANA, [unidad(15)])).rejects.toThrow('reservas.unavailable')
    await expect(solicitar(ANA, [unidad(11), unidad(11)])).rejects.toThrow('reservas.unavailable')
    await expect(solicitar(ANA, [unidad(11)], hora(7), hora(9))).rejects.toThrow('reservas.unavailable')
    await expect(solicitar(ANA, [unidad(11)], '2020-01-06T15:00:00Z', hora(9))).rejects.toThrow('reservas.past_start')
    await expect(solicitar(ANA, [unidad(11)], hora(12), hora(10))).rejects.toThrow('reservas.invalid_dates')
    await expect(solicitar(ANA, [])).rejects.toThrow('reservas.empty_cart')
    await expect(solicitar(ANA, [{ kind: 'stock_item', id: 21, quantity: -2 }])).rejects.toThrow('reservas.invalid_items')
  })
  it('las computadoras se pueden pedir de madrugada (RN-16) y no hay duración máxima (RN-07)', async () => {
    await expect(solicitar(ANA, [unidad(31)], hora(2), hora(4))).resolves.toBeGreaterThan(0)
    await expect(solicitar(ANA, [unidad(11)], hora(9), hora(9, 0, 70))).resolves.toBeGreaterThan(0)
  })
  it('una cuenta bloqueada no puede solicitar (RN-22)', async () => {
    await como(ADMIN, `select block_student($1, 'damage')`, [ANA])
    await expect(solicitar(ANA, [unidad(11)])).rejects.toThrow('reservas.account_blocked')
  })
})

describe('aprobación y choques', () => {
  it('dos solicitudes para la misma unidad conviven; solo una se puede aprobar (RN-10, RN-11)', async () => {
    const primera = await solicitar(ANA, [unidad(11)])
    const segunda = await solicitar(BETO, [unidad(11)], hora(11), hora(13))
    const vista = await como(ADMIN, 'select id, has_conflict, conflicts_with from v_admin_requests order by id')
    expect(vista).toEqual([
      { id: primera, has_conflict: false, conflicts_with: null },
      { id: segunda, has_conflict: true, conflicts_with: primera },
    ])
    await pasarA(ADMIN, primera, 'approved')
    await expect(pasarA(ADMIN, segunda, 'approved')).rejects.toThrow('reservas.conflict')
    expect(await estadoDe(segunda)).toBe('pending') // no se rechaza sola
    await pasarA(ADMIN, primera, 'cancelled')
    await pasarA(ADMIN, segunda, 'approved')
    expect(await estadoDe(segunda)).toBe('approved')
  })
  it('no aprueba una unidad que entró en mantenimiento después de pedirla', async () => {
    const id = await solicitar(ANA, [unidad(13)])
    await db.exec(`update assets set status = 'maintenance' where id = 13`)
    await expect(pasarA(ADMIN, id, 'approved')).rejects.toThrow('reservas.conflict')
    await db.exec(`update assets set status = 'available' where id = 13`)
  })
  it('un estudiante no puede aprobar, ni escribir directo en la tabla', async () => {
    const id = await solicitar(ANA, [unidad(11)])
    await expect(pasarA(ANA, id, 'approved')).rejects.toThrow('reservas.not_allowed')
    await expect(como(ANA, `update reservations set status = 'approved'`)).rejects.toThrow(/permission denied/)
    await expect(como(ANA, `delete from reservations`)).rejects.toThrow(/permission denied/)
  })
  it('respeta las transiciones de RN-35', async () => {
    const id = await solicitar(ANA, [unidad(11)])
    await expect(pasarA(ADMIN, id, 'completed')).rejects.toThrow('reservas.invalid_transition')
    await pasarA(ADMIN, id, 'declined')
    await expect(pasarA(ADMIN, id, 'approved')).rejects.toThrow('reservas.invalid_transition')
  })
})

describe('cancelar y vencimientos', () => {
  const mover = (id: number, inicio: string, fin: string) =>
    db.exec(`update reservations set starts_at = now() + interval '${inicio}', ends_at = now() + interval '${fin}' where id = ${id};
             update reservation_items set starts_at = now() + interval '${inicio}', ends_at = now() + interval '${fin}' where reservation_id = ${id}`)

  it('el estudiante cancela con más de 1 h y se libera la unidad', async () => {
    const id = await solicitar(ANA, [unidad(11)])
    await pasarA(ADMIN, id, 'approved')
    const [r] = await pasarA(ANA, id, 'cancelled')
    expect(r).toMatchObject({ status: 'cancelled', cancelled_by: 'student' })
    expect((await disponible('product', 1))?.free_units).toBe(3)
  })
  it('a menos de 1 h el estudiante ya no puede; el admin sí (RN-19, RN-21)', async () => {
    const id = await solicitar(ANA, [unidad(11)])
    await mover(id, '59 minutes', '3 hours')
    await expect(pasarA(ANA, id, 'cancelled')).rejects.toThrow('reservas.too_late_to_cancel')
    expect((await pasarA(ADMIN, id, 'cancelled'))[0]).toMatchObject({ cancelled_by: 'admin' })
  })
  it('cancel_reservation guarda el motivo, lo exige y respeta el plazo y el dueño', async () => {
    const cancelar = (quien: string, id: number, motivo: string) => como(quien, 'select * from cancel_reservation($1, $2)', [id, motivo])
    const id = await solicitar(ANA, [unidad(11)])
    await expect(cancelar(ANA, id, '   ')).rejects.toThrow('reservas.reason_required')
    await expect(cancelar(ANA, id, 'x'.repeat(281))).rejects.toThrow('reservas.note_too_long')
    await expect(cancelar(BETO, id, 'hola')).rejects.toThrow('reservas.not_found')
    await mover(id, '59 minutes', '3 hours')
    await expect(cancelar(ANA, id, 'Tarde')).rejects.toThrow('reservas.too_late_to_cancel')
    expect((await db.query<Fila>('select status, cancel_reason from reservations')).rows[0]).toEqual({ status: 'pending', cancel_reason: null })
    await mover(id, '61 minutes', '3 hours')
    await cancelar(ANA, id, ' Cambió el rodaje ')
    expect((await como(ADMIN, 'select status, cancel_reason from v_admin_requests'))[0]).toEqual({ status: 'cancelled', cancel_reason: 'Cambió el rodaje' })
    await expect(como(null, `select cancel_reservation(1, 'x')`)).rejects.toThrow(/permission denied/)
  })
  it('mark_expired: No retirada a los 30 min y Atrasada al pasar la devolución; al devolver bloquea', async () => {
    const noRetirada = await solicitar(ANA, [unidad(11)])
    const prestada = await solicitar(ANA, [unidad(12)])
    for (const id of [noRetirada, prestada]) await pasarA(ADMIN, id, 'approved')
    await pasarA(ADMIN, prestada, 'in_progress')
    await mover(noRetirada, '-31 minutes', '1 hour')
    await mover(prestada, '-2 hours', '-5 minutes')
    await db.exec('select mark_expired()')
    expect(await estadoDe(noRetirada)).toBe('not_picked_up')
    expect(await estadoDe(prestada)).toBe('overdue')
    await pasarA(ADMIN, prestada, 'completed')
    expect((await como(ANA, 'select account_status, block_reason from profiles'))[0]).toEqual({
      account_status: 'blocked', block_reason: 'late_return',
    })
  })
  it('un estudiante no puede correr mark_expired', async () => {
    await expect(como(ANA, 'select mark_expired()')).rejects.toThrow(/permission denied/)
  })
})

describe('privacidad (RLS)', () => {
  it('cada estudiante ve solo sus reservas, artículos y carrito', async () => {
    const id = await solicitar(ANA, [unidad(11)])
    await como(ANA, 'insert into carts (profile_id) values ($1)  on conflict do nothing', [ANA])
    for (const t of ['reservations', 'reservation_items', 'v_reservation_items', 'carts']) {
      expect(await como(BETO, `select * from ${t}`), t).toEqual([])
    }
    await expect(pasarA(BETO, id, 'cancelled')).rejects.toThrow('reservas.not_found')
    await expect(como(BETO, 'insert into carts (profile_id) values ($1)', [ADMIN])).rejects.toThrow(/row-level security/)
  })
  it('la nota interna y las vistas de admin no llegan al estudiante; del historial ve solo el suyo y sin quién lo hizo (CA-10)', async () => {
    const id = await solicitar(ANA, [unidad(11)])
    await pasarA(ADMIN, id, 'approved', 'Revisar batería')
    expect((await como(ADMIN, 'select admin_note from v_admin_requests'))[0]?.admin_note).toBe('Revisar batería')
    for (const t of ['reservation_admin_notes', 'v_admin_requests', 'v_today_reservations']) {
      expect(await como(ANA, `select * from ${t}`), t).toEqual([])
    }
    expect(await como(ANA, 'select to_status, kind from reservation_events order by id')).toEqual([
      { to_status: 'pending', kind: 'status' },
      { to_status: 'approved', kind: 'status' },
    ])
    expect(await como(BETO, 'select id from reservation_events')).toEqual([])
    await expect(como(ANA, 'select changed_by from reservation_events')).rejects.toThrow(/permission denied/)
    expect((await como(ADMIN, 'select id from reservation_events'))).toHaveLength(2)
    expect((await como(ANA, 'select request_conflict($1) as c', [id]))[0]?.c).toBeNull()
  })
  it('sin sesión solo se puede consultar disponibilidad, no reservas', async () => {
    await expect(como(null, 'select * from reservations')).rejects.toThrow(/permission denied/)
    await expect(como(null, `select * from create_request('[]', now(), now())`)).rejects.toThrow(/permission denied/)
    expect((await como(null, 'select * from search_availability($1, $2)', [hora(10), hora(12)])).length).toBe(7)
    await expect(como(ANA, 'select * from reservation_private.occupancy(now(), now())')).rejects.toThrow(/permission denied/)
  })
})

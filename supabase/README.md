# supabase/

Esquema, semillas y Edge Functions del proyecto **alojado**. No usamos base local ni Docker (docs/decisiones.md, DE-05).

| Carpeta | Qué hay |
|---|---|
| `config.jsonc` | Config de la CLI (la CLI 3.x genera `.jsonc` en vez de `config.toml`). Semillas por carril en `db.seed.sql_paths`. |
| `migrations/` | Una migración por cambio. |
| `seeds/` | `00_base.sql` y una por carril (`01_acceso`, `02_catalogo`, `03_reservas`). Cada dueña edita solo la suya. |
| `functions/` | Carril A: `crear-estudiante` (implementada), `enviar-correo` (después). `enviar-enlace-acceso` está descartada. |

## Reglas de migraciones

1. **Nombre:** `YYYYMMDDHHMMSS_<carril>_<descripcion>.sql`, con `<carril>` = `base`, `acceso`, `catalogo` o `reservas`, y la descripción en snake_case e **inglés**, igual que el esquema (DE-14). Ej.: `20261201093000_reservas_create_reservations.sql`.
2. **Nunca se edita una migración ya aplicada.** Para corregir, se escribe una nueva.
3. **Una migración por cambio**, pequeña, que solo toca el esquema de su carril. Para cambiar una tabla de otro carril, se pide en el PR de su dueña.
4. **RLS en toda tabla nueva** (`enable row level security` + políticas por rol) en la misma migración. Vistas con `with (security_invoker = true)`.
5. **Una dueña de migraciones por turno** (docs/reparto.md). Si al hacer rebase choca el orden de timestamps, **renombra la tuya** a un timestamp posterior.
6. **Solo la dueña del proyecto aplica** migraciones en la base alojada, y **avisa en el grupo antes**. Las demás dejan la migración en su rama y la piden en el PR. Nunca se corre DDL a mano en el SQL Editor sin avisar.
7. Después de aplicar: `npm run db:types` en `app/` y se sube el `database.ts` regenerado en el mismo PR. Si hay conflicto en ese archivo, se regenera, no se resuelve a mano.
8. Todo identificador de base va en inglés (tablas, columnas, enums, funciones, vistas). Los enums compartidos (`..._base_shared_enums.sql`) se cambian solo por PR pequeño y avisado, junto con `app/src/lib/estados.ts`.

## Estado al 30 nov 2026

| Migración | Estado |
|---|---|
| `20261130000000_catalogo_baseline_esquema_existente.sql` | **Borrador, NO aplicar**: las tablas ya existen. Marcar como aplicada con `npx supabase migration repair --status applied 20261130000000` y completar con las consultas de `docs/specs/00-modelo-datos/README.md`. |
| `20261130000100_base_shared_enums.sql` | Pendiente de aplicar por la dueña del proyecto. Idempotente. |

## Cargar el catálogo completo

El catálogo completo del cliente (el `catalogo.sql` del profesor, con fotos) vive solo en `docs/fuentes/`, que está en `.gitignore`: son datos del cliente y **nunca se suben** (DE-20).

**No se corre tal cual.** Ese script empieza con `drop table … cascade` y vuelve a crear las tablas. El `cascade` borra todo lo que depende de ellas: las vistas `v_catalogo` y `v_kits`, las políticas de RLS, las columnas que agregó B (`kits.kind`, `kits.capacity`, `products.after_hours_allowed`, `assets.status` como `unit_status`) y lo que C cuelga del catálogo. La app deja de funcionar.

Procedimiento seguro (lo hace la dueña del proyecto, avisando en el grupo, en una sola transacción):
1. Confirmar que las migraciones de B y C están aplicadas (por ejemplo, que existen `kits.kind` y `reservation_items`). Si no, no seguir.
2. **Vaciar** sin borrar tablas: un solo `truncate … restart identity`, **sin** `cascade`, nombrando cada tabla. Hay que nombrar todas las que apuntan al catálogo, o el `truncate` falla:
   - del catálogo (B): `categories`, `products`, `assets`, `stock_items`, `kits`, `kit_items` y `product_images`;
   - de reservas (C): `reservations`, `reservation_items`, `reservation_events`, `reservation_admin_notes` y `carts`. Solo deben tener datos de prueba (apuntan a ids del catálogo viejo). Avisar a la dueña de C antes de vaciarlas.

   Nunca `drop`.
3. **Llenar** con los mismos `insert` del script del profesor, sin sus `create table` ni `drop`. `assets.status` no viene en los datos y toma su valor por defecto, `available`.
4. **Secuencias:** como los `insert` traen el `id`, después de llenar hay que adelantar la secuencia de cada tabla con `id` automático: `select setval(pg_get_serial_sequence('public.<tabla>', 'id'), coalesce((select max(id) from public.<tabla>), 0) + 1, false);`. Si no, la próxima alta desde la página choca con un `id` repetido.
5. **Fotos:** subir las fotos al bucket `catalogo` de Storage y cambiar en las URLs de `product_images` la dirección de ejemplo por la del proyecto.
6. Correr [seeds/02_catalogo.sql](seeds/02_catalogo.sql), que marca los espacios y las computadoras.
7. Revisar los conteos (productos, unidades, kits, espacios y computadoras) antes del `commit`, y que los 4 espacios estén publicados (`published_on_web`); si no, no salen en Explorar.

Los datos que quedan por completar después de la carga están en la [deuda técnica](../docs/deuda-tecnica.md) (carril B).

## Comandos para la dueña del proyecto (con CLI enlazada)

```bash
npx supabase login
npx supabase link --project-ref <ref>
npx supabase migration list                 # qué está aplicado
npx supabase db push --dry-run              # revisar antes; avisar en el grupo
npx supabase db push
```
`db push` y `db reset` están en la lista `deny` de `.claude/settings.json`: el agente no los corre; los corre una persona.

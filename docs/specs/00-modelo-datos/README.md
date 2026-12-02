# Spec 00 — Modelo de datos (compartido)

Estado: **borrador**, 30 nov 2026. Lo compartido solo se cambia por PR pequeño y avisado.

Historias del backlog: esta spec no tiene historias propias; es la base de datos que usan todas las del [backlog](../../backlog/README.md).

## Lo que existe hoy en el proyecto alojado
Fuente: [docs/esquema-inicial/](../../esquema-inicial/) (exportado del SQL Editor). Dueña: carril B.

| Objeto | Tipo | Qué es en el dominio | Columnas clave |
|---|---|---|---|
| `categories` | tabla | Categoría del catálogo | `id`, `name`, `slug` |
| `products` | tabla | **Equipo** (modelo) | `id`, `name`, `slug`, `description`, `category_id`, `vendor`, `model_number` |
| `assets` | tabla | **Unidad** numerada (RN-12) | `id`, `product_id`, `name`, `serial_number`, `status text = 'disponible'`, `published_on_web` |
| `stock_items` | tabla | Equipo **sin número**, por cantidad | `id`, `product_id`, `name`, `quantity` |
| `kits` | tabla | **Kit** (P-18) | `id`, `name`, `slug`, `total_count`, `available_count`, `image_url` |
| `kit_items` | tabla | Pieza de un kit | `kit_id`, `product_id`, `asset_id?`, `quantity` |
| `product_images` | tabla | Foto real (máx. 2, RN-26) | `product_id`, `storage_path`, `url`, `is_primary`, `sort_order` |
| `v_catalogo` | vista | Catálogo para mostrar | `id`, `name`, `category`, `serialized_units`, `stock_units`, `image_url` |
| `v_kits` | vista | Kits con piezas | `id`, `name`, `available_count`, `items jsonb` |

Políticas: SELECT público (`anon`, `authenticated`) en todas las tablas; UPDATE de `assets` para cualquier `authenticated` (**riesgo**, ver docs/decisiones.md).
Columnas `legacy_*`, `daily_rate`, `cost_price`, `discount_pct`: vienen de la plataforma actual; el costo es solo dato de inventario (P-22).

Baseline borrador: [supabase/migrations/20261130000000_catalogo_baseline_esquema_existente.sql](../../../supabase/migrations/20261130000000_catalogo_baseline_esquema_existente.sql).
Tipos: [app/src/types/database.ts](../../../app/src/types/database.ts) (transcripción provisional; se reemplaza con `npm run db:types`).

## Lo que se agrega (contratos en [docs/arquitectura.md](../../arquitectura.md))
- Enums compartidos: `reservation_status`, `unit_status`, `user_role`, `account_status` ([migración](../../../supabase/migrations/20261130000100_base_shared_enums.sql)).
- Carril A: `profiles`, `authorized_emails`, `account_blocks`, `settings`, `is_admin()`.
- Carril B: horarios por artículo, espacios, `unit_status` en `assets`.
- Carril C: `reservations`, `reservation_items`, `reservation_events`, `carts` y sus funciones.

## Pendiente de baseline

El CSV no trae llaves, identidad, índices, estado de RLS, vistas, funciones, triggers ni Storage. La **dueña del proyecto** corre estas consultas en el SQL Editor del proyecto alojado (solo lectura) y pega el resultado en el chat del agente o en `docs/esquema-inicial/` como CSV. Con eso se completa el baseline y se quitan los "INFERIDO".

```sql
-- 1. Llaves primarias, foráneas, unique y check
select conrelid::regclass as tabla, conname, contype, pg_get_constraintdef(oid) as definicion
from pg_constraint where connamespace = 'public'::regnamespace order by 1, 2;

-- 2. Columnas identidad
select table_name, column_name, identity_generation
from information_schema.columns where table_schema = 'public' and is_identity = 'YES';

-- 3. Índices
select tablename, indexname, indexdef from pg_indexes where schemaname = 'public' order by 1, 2;

-- 4. RLS habilitada por tabla
select relname, relrowsecurity, relforcerowsecurity
from pg_class where relnamespace = 'public'::regnamespace and relkind = 'r' order by 1;

-- 5. Vistas: definición y si son security_invoker
select c.relname, c.reloptions, pg_get_viewdef(c.oid, true) as definicion
from pg_class c where c.relnamespace = 'public'::regnamespace and c.relkind in ('v', 'm');

-- 6. Tipos enum existentes
select t.typname, string_agg(e.enumlabel, ', ' order by e.enumsortorder) as valores
from pg_type t join pg_enum e on e.enumtypid = t.oid
where t.typnamespace = 'public'::regnamespace group by 1;

-- 7. Funciones y triggers
select p.proname, pg_get_function_identity_arguments(p.oid) as args, p.prosecdef as security_definer
from pg_proc p where p.pronamespace = 'public'::regnamespace;
select event_object_table, trigger_name, action_timing, event_manipulation, action_statement
from information_schema.triggers where trigger_schema = 'public';

-- 8. Storage: buckets y políticas
select id, name, public from storage.buckets;
select policyname, cmd, roles, qual, with_check from pg_policies where schemaname = 'storage';

-- 9. Extensiones (pg_cron, citext, btree_gist…)
select extname, extversion from pg_extension order by 1;
```

Alternativa más rápida si la dueña tiene la CLI: `npx supabase login && npx supabase link --project-ref <ref> && npx supabase db dump --schema-only -f esquema.sql`.

## Criterios de aceptación
- **CA-1.** Dado el baseline completo, cuando se compara con `db dump --schema-only`, entonces no hay diferencias en `public`.
- **CA-2.** Dado `npm run db:types`, cuando se corre contra el proyecto alojado, entonces `database.ts` incluye las 7 tablas, las 2 vistas y los 4 enums.
- **CA-3.** Toda tabla de `public` tiene RLS habilitada.

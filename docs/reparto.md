# Reparto de carriles

Llenen la columna "Responsable" en el grupo y suban el cambio en un PR pequeño. Una persona por carril.

| Carril | Responsable | Rama de la primera tarea | Spec | Carpeta | Locale | Semilla |
|---|---|---|---|---|---|---|
| A. Acceso, cuentas y correos |  | `feat/acceso-login-enlace` | [docs/specs/01-acceso-y-cuentas](specs/01-acceso-y-cuentas/) | `app/src/features/acceso` | `acceso.json` | `supabase/seeds/01_acceso.sql` |
| B. Catálogo e inventario |  | `feat/catalogo-explorar-por-fecha` | [docs/specs/02-catalogo-e-inventario](specs/02-catalogo-e-inventario/) | `app/src/features/catalogo` | `catalogo.json` | `supabase/seeds/02_catalogo.sql` |
| C. Reservas |  | `feat/reservas-carrito-y-solicitud` | [docs/specs/03-reservas](specs/03-reservas/) | `app/src/features/reservas` | `reservas.json` | `supabase/seeds/03_reservas.sql` |

## Turnos

| Rol | Responsable | Nota |
|---|---|---|
| Dueña del proyecto Supabase (aplica migraciones, corre `db:types`) |  | Única que ejecuta DDL en la base alojada |
| Dueña de migraciones de este turno |  | Cambia cuando se avisa en el grupo |
| Revisora de PR de lo compartido (`components/`, `lib/`, `app/`) |  | Rota |

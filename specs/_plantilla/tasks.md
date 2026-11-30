# Tareas — Spec 0N <nombre>

> Tareas pequeñas (medio día o menos), en orden. Cada una termina en un commit o PR pequeño.
> Marca `[x]` solo cuando se cumple su "Terminado" y pasó la skill `phase-gate`.

## T1. <Migración: tabla X con RLS>
- **Qué:** <…>
- **Criterios:** CA-<n>
- **Archivos:** `supabase/migrations/<…>.sql`, `supabase/seeds/0N_<carril>.sql`
- **Terminado cuando:** la migración está escrita y revisada, pedida a la dueña del proyecto en el PR, aplicada, y `npm run db:types` regeneró `database.ts`.
- [ ] Hecho

## T2. <Función SQL Y>
- **Qué:** <…>
- **Criterios:** CA-<n>
- **Terminado cuando:** <prueba en SQL o desde Vitest con datos de semilla; contrato actualizado en docs/arquitectura.md>.
- [ ] Hecho

## T3. <Pantalla Z>
- **Qué:** <…>
- **Criterios:** CA-<n> (feliz, error, vacío, idioma)
- **Archivos:** `app/src/features/<carril>/…`, `routes.tsx`, `nav.ts`, `locales/{es,en}/<carril>.json`, `tests/unit/<carril>/…`
- **Terminado cuando:** pruebas primero (fallan) y luego en verde; typecheck, lint, test y build pasan; revisada a 360 px y en EN.
- [ ] Hecho

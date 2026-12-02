# features/reservas — Reservas (carril C)

**Dueña:** ver [docs/reparto.md](../../../../docs/reparto.md). **Spec:** [docs/specs/03-reservas](../../../../docs/specs/03-reservas/) (sin spec aprobada no se programa).

## Qué es de este carril (solo la dueña lo edita)
- Todo dentro de `app/src/features/reservas/`.
- `routes.tsx` (rutas) y `nav.ts` (ítems del menú): el router y el menú los descubren solos; **no** se edita `app/src/app/` para sumar pantallas.
- Textos: `app/src/i18n/locales/es/reservas.json` y `app/src/i18n/locales/en/reservas.json` (siempre los dos).
- Pruebas: `app/tests/unit/reservas/`.
- Base: migraciones `supabase/migrations/*_reservas_*.sql` y semilla `supabase/seeds/03_reservas.sql`.

## Qué NO es de este carril
- `components/`, `lib/`, `styles/`, `app/`, `common.json`, `types/database.ts` y los enums: compartidos, solo por PR pequeño y avisado.
- El esquema de otros carriles: se **lee** por su contrato ([docs/arquitectura.md](../../../../docs/arquitectura.md)); si hace falta un cambio, se pide en el PR de su dueña.

## Estado
Pantallas de la spec 03 hechas. Necesitan las migraciones `*_reservas_*` aplicadas; sin ellas, el carrito muestra un error con Reintentar.

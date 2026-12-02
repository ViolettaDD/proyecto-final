# features/acceso — Acceso, cuentas y correos (carril A)

**Dueña:** ver [docs/reparto.md](../../../../docs/reparto.md). **Spec:** [docs/specs/01-acceso-y-cuentas](../../../../docs/specs/01-acceso-y-cuentas/) (sin spec aprobada no se programa).

## Qué es de este carril (solo la dueña lo edita)
- Todo dentro de `app/src/features/acceso/`.
- `routes.tsx` (rutas) y `nav.ts` (ítems del menú): el router y el menú los descubren solos; **no** se edita `app/src/app/` para sumar pantallas.
- Textos: `app/src/i18n/locales/es/acceso.json` y `app/src/i18n/locales/en/acceso.json` (siempre los dos).
- Pruebas: `app/tests/unit/acceso/`.
- Base: migraciones `supabase/migrations/*_acceso_*.sql` y semilla `supabase/seeds/01_acceso.sql`.

## Qué NO es de este carril
- `components/`, `lib/`, `styles/`, `app/`, `common.json`, `types/database.ts` y los enums: compartidos, solo por PR pequeño y avisado.
- El esquema de otros carriles: se **lee** por su contrato ([docs/arquitectura.md](../../../../docs/arquitectura.md)); si hace falta un cambio, se pide en el PR de su dueña.

## Estado
`PaginaMarcador.tsx` es un marcador. Se reemplaza por las pantallas reales de la spec.

# AGENTS.md — USFQ Reserva COCOA

Fuente única de reglas para personas y agentes. Si algo aquí choca con otro archivo de instrucciones, manda este.

## Producto
Web, primero para el celular, para que estudiantes de la USFQ reserven equipos, kits y espacios del COCOA en **una sola solicitud**.
Los administradores aprueban o rechazan, manejan el inventario y registran retiros y devoluciones.
Prototipo para presentar al cliente el **miércoles 2 de diciembre de 2026**: primero que funcione, luego que se vea pulido.

## Fuentes de verdad (en este orden de precedencia)
1. Lo que dijo el cliente, lo más reciente primero: el pedido de entrar con contraseña propia (D-48, después de la presentación; falta su nota en `docs/visitas/`), la presentación del 2 de diciembre de 2026 (D-41 a D-47, [docs/visitas/2026-12-02.md](docs/visitas/2026-12-02.md)) y la visita del 11 de noviembre de 2026 (D-09 a D-40 del PRD).
2. [docs/prd/prd.md](docs/prd/prd.md): RN-xx (reglas), D-xx (decisiones), P-xx (preguntas abiertas con su "mientras tanto").
3. [DESIGN.md](DESIGN.md): colores, textos, estados, formatos de fecha y componentes.
4. [docs/decisiones.md](docs/decisiones.md): decisiones del equipo y todo lo [PROVISIONAL].
5. [docs/arquitectura.md](docs/arquitectura.md) y la spec aprobada de cada carril en `docs/specs/`.
[docs/prd/revision.md](docs/prd/revision.md) explica el porqué de los cambios; no agrega reglas.

## Stack
- Frontend en `app/`: Vite + React + TypeScript estricto, react-router, supabase-js, i18next (es/en), Vitest + Testing Library, Playwright (humo e2e), ESLint.
- Backend: Supabase alojado (Postgres, Auth, Storage, RLS), Edge Functions (`supabase/functions/`) y pg_cron.
- Despliegue: Render, sitio estático ([render.yaml](render.yaml)). CI en GitHub Actions.

## Estructura del repositorio
```
AGENTS.md, CLAUDE.md   reglas para personas y agentes (CLAUDE.md solo importa este archivo)
README.md              qué es, integrantes, cómo ejecutarlo y URL pública
DESIGN.md              sistema de diseño; el agente lo lee aquí, en la raíz
render.yaml            despliegue en Render
.env.example           nombres de las variables (los .env reales nunca se suben)
app/                   la página: src/features/<carril>/, src/components, src/lib, tests/unit, tests/e2e
supabase/              migrations/ (las aplicadas no se editan), seeds/, functions/ (Edge Functions)
scripts/               scripts de Node con la service_role (leen scripts/.env.local)
docs/prd/              prd.md (el PRD) y revision.md (por qué cambió)
docs/backlog/          historias por épica (E1 a E5) con DADO / CUANDO / ENTONCES; README con la trazabilidad
docs/specs/            una spec por carril (0N-<carril>/spec.md y tasks.md), modelo de datos y _plantilla/
docs/diseno/           brand board y pantallas que usa DESIGN.md
docs/visitas/          notas de cada reunión con el cliente (AAAA-MM-DD.md)
docs/deuda-tecnica.md  atajos por carril, ordenados por riesgo
docs/                  además: arquitectura.md, decisiones.md, reparto.md, esquema-inicial/
docs/fuentes/          IGNORADA por git (.gitignore): datos del cliente. Nunca se sube ni se copia a otra carpeta.
.claude/               skills (phase-gate, dominio-reservas), subagente revisor y hooks
.github/               CI y plantilla de PR
```
Lo nuevo va en su lugar: una historia en `docs/backlog/`, una spec en `docs/specs/`, una reunión en `docs/visitas/` y un atajo en `docs/deuda-tecnica.md`. No se dejan copias viejas ni versiones sueltas: el historial está en git.

## Reglas duras (no se negocian)
- Estilos: **solo** variables de [app/src/styles/tokens.css](app/src/styles/tokens.css) (copiado tal cual de DESIGN.md). Nada de hex, px de color ni fuentes sueltas.
- Estados de reserva: exactamente los 8 de RN-35 con su nombre exacto: En espera, Aprobada, Rechazada, Cancelada, No retirada, En curso, Atrasada, Finalizada. "Conflicto" es una **marca**, no un estado (RN-36). Fuente en código: `app/src/lib/estados.ts`.
- Estados de unidad (RN-25): Disponible, Ocupado, Mantenimiento (+ Dañado/Extraviado solo admin, RN-38).
- Horas siempre en 24 h ("08:30", "17:00"), **nunca** AM/PM (RN-14). Bloques de 30 min (RN-13). Retiro/devolución 08:30–17:00 salvo computadoras (RN-15, RN-16).
- Zona horaria `America/Guayaquil` en todo cálculo y formato (`app/src/lib/fechas.ts`). Formatos de DESIGN.md §8.
- El carrito **nunca** se vacía solo; solo si el estudiante lo manda o lo vacía (RN-08).
- Sin botón de "Crear cuenta" ni "Entrar con Google/Microsoft" (RN-02, RN-03). Acceso con correo institucional + contraseña propia; la contraseña se crea y se recupera con un enlace al correo (RN-03, D-48, DE-22). La guarda Supabase Auth, nunca nuestras tablas.
- Sin fotos de internet: solo fotos reales del inventario; si no hay, ícono de la categoría.
- Todo texto de interfaz va en i18n (`app/src/i18n/locales/{es,en}/*.json`), en los dos idiomas, nunca mezclados en una pantalla (RN-34).
- Accesibilidad DESIGN.md §10: 48 px táctiles, foco visible, estado nunca solo con color, etiquetas en campos.
- Si algo no está en el PRD ni en DESIGN.md: **se pregunta antes de improvisar**.

## Seguridad
- RLS obligatoria en **toda** tabla nueva, con políticas explícitas por rol. Sin RLS no se mergea.
- Las vistas que lean tablas con RLS se crean con `security_invoker = true`.
- La clave `service_role` nunca llega al frontend, nunca lleva prefijo `VITE_` y nunca entra al repo. Solo en `scripts/.env.local` o en secretos de Edge Functions.
- Los archivos `.env*` (excepto `.env.example`) **nunca se leen ni se editan** por un agente. Un hook lo bloquea.
- Nunca se ejecuta DDL en la base alojada sin avisar en el grupo (ver Reglas anti-choque, 5).

## Flujo spec-driven
1. Sin código sin spec aprobada en `docs/specs/0N-<carril>/spec.md` (plantilla en [docs/specs/_plantilla/](docs/specs/_plantilla/)).
2. Cada spec cita las RN-xx que implementa, las pantallas de DESIGN.md que toca y sus historias de [docs/backlog/](docs/backlog/README.md); cada historia enlaza a su spec. Al terminar, se actualiza el estado de la historia.
3. Si una regla depende de un P-xx, se usa su "mientras tanto" y se marca `[PROVISIONAL P-xx]` en la spec **y** en el código (comentario).
4. La spec la aprueba otra integrante (comentario en el PR de la spec). Luego `tasks.md` con tareas pequeñas.
5. Al terminar cada tarea: skill `phase-gate` y subagente `revisor`. No se dice "listo" sin salida real de los comandos.

## Carriles y propiedad
| Carril | Carpeta | Dueña de | Reglas |
|---|---|---|---|
| A. Acceso, cuentas y correos | `app/src/features/acceso`, `docs/specs/01-acceso-y-cuentas` | `profiles`, `authorized_emails`, `account_blocks`, `settings`; Edge Functions; pg_cron de recordatorios y fin de bloqueos; helper `is_admin()` | RN-01–04, RN-22/23/37, RN-27–32 |
| B. Catálogo e inventario | `app/src/features/catalogo`, `docs/specs/02-catalogo-e-inventario` | tablas de catálogo existentes (products, assets, stock_items, kits, kit_items, categories, product_images, vistas), espacios y horarios por artículo. 2.ª tarea: pantallas admin Solicitudes y Hoy usando funciones de C | RN-12–17, RN-24–26 |
| C. Reservas | `app/src/features/reservas`, `docs/specs/03-reservas` | `reservations`, `reservation_items`, `reservation_events`, `carts`; funciones `search_availability`, `create_request`, `change_request_status` (transiciones y marca Conflicto) | RN-05–11, RN-18–21, RN-35/36 |

Responsables en [docs/reparto.md](docs/reparto.md). Contratos (tablas, funciones, tipos) en [docs/arquitectura.md](docs/arquitectura.md).
Un carril **lee** lo de otro solo por su contrato; **nunca escribe su esquema**. Si necesita un cambio, lo pide en el PR de la dueña.

## Reglas anti-choque
1. Cada una edita solo su `app/src/features/<carril>/`, su `docs/specs/0N-*`, sus migraciones, su locale (`locales/{es,en}/<carril>.json`) y su semilla (`supabase/seeds/0N_<carril>.sql`). Lo compartido (`components/`, `lib/`, `styles/`, `app/`, `common.json`, tipos generados, enums) solo por PR pequeño y avisado en el grupo.
2. Migraciones: nunca se edita una ya aplicada; una nueva por cambio; una sola dueña de migraciones por turno; si choca el orden de timestamps, se renombra **la propia**. Nombre: `YYYYMMDDHHMMSS_<carril>_<descripcion>.sql` (carril: base, acceso, catalogo, reservas).
3. Tipos generados (`app/src/types/database.ts`): si hay conflicto se regenera con `npm run db:types`, nunca se resuelve a mano.
4. Ramas `feat/<carril>-<tarea>` (o `fix/`, `chore/`), PR pequeños a `main`, rebase diario sobre `main`, una revisión de otra integrante y CI en verde. Nadie escribe directo en `main`.
5. No usamos base local. Todas trabajamos contra el proyecto Supabase alojado. Solo la dueña del proyecto aplica migraciones allí; las demás las dejan escritas en su rama y las piden en el PR. Nunca se ejecuta DDL en la base alojada sin avisar en el grupo.
6. Pantallas y menú se suman **solo** en `features/<carril>/routes.tsx` y `nav.ts`; el router y el menú los descubren solos. No se edita `app/src/app/` para agregar una pantalla.

## Comandos (desde `app/`)
| Comando | Qué hace |
|---|---|
| `npm run dev` | Servidor de desarrollo (Vite) |
| `npm run build` | Typecheck + build de producción en `app/dist` |
| `npm run typecheck` | `tsc -b` (TypeScript estricto) |
| `npm run lint` | ESLint |
| `npm run test` | Vitest (unitarias en `tests/unit`) |
| `npm run test:e2e` | Playwright (humo en `tests/e2e`; primera vez: `npx playwright install chromium`) |
| `npm run db:types` | Regenera `src/types/database.ts` desde el proyecto alojado (requiere `npx supabase login` con acceso al proyecto) |

Desde la raíz: `node scripts/crear-usuarios-demo.mjs` (necesita `scripts/.env.local` con la service_role; ver [.env.example](.env.example)).

## Convenciones
- **Base de datos en inglés**, como las tablas existentes del catálogo: tablas, columnas, enums y sus valores, funciones y vistas (`reservations`, `reservation_status = 'pending'`, `is_admin()`). snake_case.
- **Código TypeScript en español** (`ESTADOS_RESERVA`, `useSession`), usando los valores de la base tal cual (`'pending'`, `'student'`). Textos de pantalla solo por i18n.
- Carpetas de carril, ramas y prefijos de migración en español (`acceso`, `catalogo`, `reservas`): son nombres del equipo, no del esquema.
- Componentes en PascalCase, un componente por archivo, estilos en `*.module.css` con tokens.
- Commits pequeños en imperativo, en español, con el carril: `acceso: agrega pantalla de login`.

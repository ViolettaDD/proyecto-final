# Spec 02d — Agregar y quitar equipos desde Inventario (carril B)

> Estado: **En revisión**. La aprueba otra integrante en el PR.
> **Historia del backlog:** [H-E2-08](../../backlog/E2-catalogo-e-inventario.md#h-e2-08-agregar-y-quitar-equipos-desde-la-página) (equipos y unidades; los kits van en una spec aparte). Trazabilidad en el [índice del backlog](../../backlog/README.md).

- **Carril:** B
- **Rama:** `feat/catalogo-inventario-editable`
- **Consume de C** (solo lee): `reservations` y `reservation_items`, para no borrar ni dejar sin cantidad algo que está reservado.

## 1. Objetivo
Que el administrador agregue y quite equipos y unidades desde Inventario, sin entrar a la base de datos (D-47, alcance 18). Hoy Inventario solo cambia el estado de las unidades.

## 2. Historia de usuario
- Como administrador, quiero agregar equipos y unidades y quitarlos del catálogo desde la página, para no tener que entrar a la base de datos. ([H-E2-08](../../backlog/E2-catalogo-e-inventario.md#h-e2-08-agregar-y-quitar-equipos-desde-la-página))

## 3. Reglas y decisiones que cumple
| Regla | Cómo se cumple aquí |
|---|---|
| D-47, alcance 18 | Agregar equipo, agregar unidades, cambiar la cantidad de un equipo sin número, quitar una unidad y quitar o volver a publicar un equipo. |
| RN-12 | Un equipo es **con número** (unidades, una por una) o **sin número** (una cantidad). |
| RN-24, RN-25, RN-38 | Una unidad con historial no se borra: se le cambia el estado (Mantenimiento, Dañado o Extraviado), que ya existe. |
| D-31 | El contador del equipo se actualiza con lo agregado o quitado. |

**Decisiones del carril (DE-25):**
1. "Agregar equipo" pide nombre, categoría y **o** cuántas unidades numeradas (1 a 50) **o** la cantidad sin número (1 a 999). Queda publicado.
2. Las unidades nuevas se llaman "<nombre del equipo> #n", siguiendo el número más alto que ya tenga el equipo, y quedan Disponibles y publicadas.
3. **Quitar una unidad** la borra solo si nunca se reservó y no es pieza de un kit. Si no, se pide cambiarle el estado.
4. La cantidad de un equipo sin número no baja de lo que está reservado: reservas Aprobadas que aún no terminan, y En curso o Atrasadas aunque su devolución ya pasó (no se devolvieron).
5. **Quitar del catálogo** despublica todas las unidades y cantidades del equipo (no borra nada, el historial queda) y **Volver a publicar** lo revierte.
6. Fuera de alcance: fotos (RN-26), editar nombre o categoría, crear categorías y kits (§8).

## 4. Criterios de aceptación
- **CA-1 (agregar con número).** DADO el administrador en Inventario, CUANDO toca "Agregar equipo", escribe "Micrófono Rode NTG", elige una categoría, "Con número" y 3, y guarda, ENTONCES el equipo aparece en la lista con "Total 3 · Disponibles 3" y unidades "Micrófono Rode NTG #1" a "#3".
- **CA-2 (agregar sin número).** Igual, con "Sin número" y 10: el equipo aparece con "Total 10 · Disponibles 10" y sin unidades.
- **CA-3 (datos inválidos).** DADO un nombre vacío, una cantidad fuera de rango o un nombre que ya existe, CUANDO guarda, ENTONCES ve el error junto al campo (`aria-describedby`) y no se crea nada. La base responde `catalogo.invalid_name`, `catalogo.invalid_amount` o `catalogo.duplicate_name`.
- **CA-4 (agregar unidades).** DADO un equipo con número, CUANDO el administrador agrega 2 unidades, ENTONCES aparecen con los dos números siguientes. A un equipo sin número no se le agregan unidades (`catalogo.has_stock`).
- **CA-5 (cantidad sin número).** DADO un equipo sin número, CUANDO cambia la cantidad y guarda, ENTONCES el contador cambia. Si queda por debajo de lo reservado, la base responde `catalogo.in_use` y la pantalla dice cuánto está reservado.
- **CA-6 (quitar una unidad).** DADO una unidad que nunca se reservó, CUANDO toca "Quitar" y confirma, ENTONCES desaparece. Si tiene historial o es pieza de un kit, la base responde `catalogo.in_use` y la pantalla dice "Esta unidad tiene reservas o es parte de un kit. Cambia su estado en vez de quitarla.".
- **CA-7 (quitar del catálogo).** DADO un equipo publicado, CUANDO toca "Quitar del catálogo" y confirma, ENTONCES deja de salir en el catálogo, la tarjeta dice "No publicado" (con texto, no solo color) y aparece "Volver a publicar".
- **CA-8 (permisos y errores).** Solo un administrador llama estas funciones (`catalogo.not_allowed`). Si falla la red o no hay permiso, ve un mensaje claro y lo que escribió sigue en la pantalla. No hay doble envío mientras guarda.
- **CA-9 (idioma y accesibilidad).** En EN no queda texto en español. Campos con etiqueta, botones de 48 px y foco visible; las confirmaciones devuelven el foco al botón que las abrió.

## 5. Datos: contrato SQL
Migración `supabase/migrations/<ts>_catalogo_inventory_write.sql`. No crea tablas ni cambia el esquema de C. Todas son `security definer`, `set search_path = ''`, piden `is_admin()` (si no: `catalogo.not_allowed`) y tienen `execute` solo para `authenticated`.

| Función | Hace | Errores |
|---|---|---|
| `admin_create_product(p_name text, p_category_id bigint, p_units integer, p_quantity integer) returns bigint` | Crea el producto (slug a partir del nombre, único) y **o** `p_units` assets "<nombre> #n" **o** un `stock_item` con `p_quantity`, publicados | `invalid_name` (vacío o más de 120), `duplicate_name` (sin distinguir mayúsculas), `invalid_category`, `invalid_amount` (los dos o ninguno, o fuera de rango) |
| `admin_add_units(p_product_id bigint, p_count integer) returns void` | Agrega `p_count` (1 a 50) unidades numeradas después de la más alta | `not_found`, `has_stock`, `invalid_amount` |
| `admin_set_stock_quantity(p_stock_item_id bigint, p_quantity integer) returns void` | Cambia la cantidad (0 a 999) | `not_found`, `invalid_amount`, `in_use` (detail = lo reservado) |
| `admin_remove_asset(p_asset_id bigint) returns void` | Borra la unidad | `not_found`, `in_use` (está en `reservation_items` o `kit_items`) |
| `admin_set_product_published(p_product_id bigint, p_published boolean) returns void` | Cambia `published_on_web` de todas sus unidades y cantidades | `not_found` |

El frontend las llama desde `features/catalogo/inventarioApi.ts`, que devuelve un error tipado con el código.

## 6. Pantallas (DESIGN.md §7)
Inventario (`/admin/inventario`):
- Arriba, botón principal "Agregar equipo", que abre un formulario en la misma página: "Nombre", "Categoría" (lista), "¿Cómo se cuenta?" ("Con número: cada unidad por separado" / "Sin número: solo una cantidad") y "Unidades" o "Cantidad". Botones "Guardar equipo" y "Cancelar".
- En cada tarjeta: etiqueta "No publicado" si corresponde; "Agregar unidades" (con número) o "Cantidad" + "Guardar cantidad" (sin número); "Quitar del catálogo" o "Volver a publicar", con confirmación.
- En cada unidad: botón "Quitar", con confirmación ("¿Quitar la unidad {{numero}}? Esta acción no se puede deshacer.").
- Textos en `locales/{es,en}/catalogo.json`, `inventario.*`.

## 7. [PROVISIONAL]
| Qué | Mientras tanto |
|---|---|
| Rangos (1 a 50 unidades, 1 a 999 de cantidad) | Decisión del carril (DE-25); se cambian en la migración. |
| Volver a publicar | Publica todo lo del equipo; una unidad Dañada o Extraviada igual no sale en el catálogo por su estado. |

## 8. Fuera de alcance
- Fotos (subir, cambiar o quitar; RN-26).
- Editar el nombre, la categoría o el número de serie; crear o renombrar categorías.
- Armar y cambiar kits y espacios (spec aparte, H-E2-06).
- Borrar un equipo entero: se quita del catálogo.

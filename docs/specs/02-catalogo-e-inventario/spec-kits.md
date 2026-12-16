# Spec 02e — Armar y cambiar kits y espacios (carril B)

> Estado: **En revisión**. La aprueba otra integrante en el PR.
> **Historias del backlog:** [H-E2-06](../../backlog/E2-catalogo-e-inventario.md#h-e2-06-armar-y-cambiar-los-kits) y la parte de kits y espacios de [H-E2-08](../../backlog/E2-catalogo-e-inventario.md#h-e2-08-agregar-y-quitar-equipos-desde-la-página). Trazabilidad en el [índice del backlog](../../backlog/README.md).

- **Carril:** B
- **Rama:** `feat/catalogo-kits` (sobre `feat/catalogo-inventario-editable`, spec 02d)
- **Consume de C** (solo lee): `reservation_items`, para no borrar un kit que ya se reservó.

## 1. Objetivo
Que el administrador cree kits y espacios y cambie las piezas de cada kit desde Inventario, sin entrar a la base de datos (D-43, D-47).

## 2. Historia de usuario
- Como administrador, quiero agregar, cambiar y quitar las piezas de cada kit desde la página, para que los kits estén al día sin tocar la base de datos. ([H-E2-06](../../backlog/E2-catalogo-e-inventario.md#h-e2-06-armar-y-cambiar-los-kits))

## 3. Reglas y decisiones que cumple
| Regla | Cómo se cumple aquí |
|---|---|
| D-43, P-18 | El administrador agrega y quita piezas. Una pieza es una **unidad concreta** o **cualquier unidad** de un equipo, con cantidad. El kit se sigue reservando entero *[PROVISIONAL P-18]*. |
| D-31 | El kit dice "Incluye N piezas" (la suma de las cantidades), también para el estudiante (`v_kits.parts_count`). |
| D-47 | Crear, cambiar el nombre, publicar y quitar kits y espacios desde la página. |

**Decisiones del carril (DE-26):**
1. Un kit o espacio nuevo se crea **sin publicar**: se publica cuando ya tiene sus piezas. Un kit sin piezas no se publica; un espacio sí.
2. Una pieza "cualquier unidad" se suma a la que ya exista del mismo equipo (sube la cantidad). Una unidad concreta no se repite en el mismo kit. La cantidad va de 1 a 20.
3. Un kit que ya se reservó alguna vez no se borra: se quita del catálogo (se despublica).
4. Cambiar las piezas de un kit con reservas activas está permitido: las reservas se recalculan con las piezas nuevas (P-18). Queda en la deuda técnica.
5. Fuera de alcance: fotos y descripción del kit (§8).

## 4. Criterios de aceptación
- **CA-1 (crear).** DADO el administrador en Inventario → "Kits y espacios", CUANDO toca "Agregar kit o espacio", escribe "Kit entrevista", elige "Kit" y guarda, ENTONCES el kit aparece con "Incluye 0 piezas" y "No publicado". Un espacio puede llevar capacidad (personas, opcional, de 1 a 500).
- **CA-2 (agregar pieza).** DADO un kit, CUANDO elige un equipo y "Cualquier unidad" con cantidad 2, o una unidad concreta, y toca "Agregar pieza", ENTONCES la pieza aparece y el kit dice "Incluye N piezas" con la suma nueva. "Cualquier unidad" suma hasta 20 en total; una unidad Dañada o Extraviada no se ofrece ni se acepta (RN-38).
- **CA-3 (quitar pieza).** DADO un kit con piezas, CUANDO toca "Quitar" en una pieza y confirma, ENTONCES la pieza desaparece y ya no cuenta para saber si el kit está libre (P-18). Si es la última pieza de un kit publicado, ve "Es la última pieza de un kit publicado. Quítalo del catálogo antes de quitarla." (`catalogo.last_piece`).
- **CA-4 (cambiar nombre).** DADO un kit, CUANDO cambia el nombre y guarda, ENTONCES se ve el nombre nuevo. Un nombre vacío o repetido da error junto al campo.
- **CA-5 (publicar).** DADO un kit sin piezas, CUANDO toca "Publicar", ENTONCES ve "Agrega al menos una pieza antes de publicarlo." (`catalogo.empty_kit`). Con piezas, se publica y sale en el catálogo; "Quitar del catálogo" lo despublica con confirmación.
- **CA-6 (borrar).** DADO un kit que nunca se reservó, CUANDO toca "Borrar" y confirma, ENTONCES desaparece con sus piezas. Si ya se reservó, ve "Este kit ya se reservó. Quítalo del catálogo en vez de borrarlo." (`catalogo.in_use`).
- **CA-7 (permisos y errores).** Solo un administrador cambia kits (`catalogo.not_allowed`). Si falla, ve un mensaje claro y lo escrito se queda; no hay doble envío.
- **CA-8 (idioma y accesibilidad).** En EN no queda texto en español. Campos con etiqueta, errores con `aria-describedby`, 48 px, foco visible y las confirmaciones devuelven el foco al botón que las abrió.
- **CA-9 (rediseño).** DADO la vista "Kits y espacios", CUANDO se abre, ENTONCES la cabecera dice cuántos hay ("6 kits y espacios") y su botón es "Agregar kit o espacio", que abre el formulario en un panel a la derecha. La lista "Kit o espacio" muestra nombre, "Kit · Incluye N piezas" o "Espacio · Capacidad: N personas" y "No publicado". En la compu, lista y detalle van lado a lado y se abre el primero; en el celular, el detalle ocupa la pantalla con "← Inventario". El elegido va en `?kit=<id>`. El detalle tiene "Publicar" o "Quitar del catálogo" arriba a la derecha, "Cambiar nombre" y "Borrar" con ícono, "Piezas" con "Quitar" en cada una y "Agregar pieza" en una caja gris (Unidad y Cantidad lado a lado). Borrar, quitar del catálogo y quitar una pieza se confirman en un diálogo con el foco en "Cancelar". Al borrar, vuelve a la lista con el foco en la primera fila.

## 5. Datos: contrato SQL
Migración `supabase/migrations/<ts>_catalogo_kits_write.sql`. No crea tablas ni cambia el esquema de C. Todas son `security definer`, `set search_path = ''`, piden `is_admin()` y tienen `execute` solo para `authenticated`.

| Función | Hace | Errores (`catalogo.*`) |
|---|---|---|
| `admin_create_kit(p_name text, p_kind text, p_capacity integer) returns bigint` | Crea el kit (`kind` = `kit` o `space`) sin publicar; la capacidad solo en espacios | `invalid_name`, `duplicate_name`, `invalid_kind`, `invalid_amount` |
| `admin_rename_kit(p_kit_id bigint, p_name text) returns void` | Cambia el nombre | `not_found`, `invalid_name`, `duplicate_name` |
| `admin_add_kit_piece(p_kit_id bigint, p_product_id bigint, p_asset_id bigint, p_quantity integer) returns void` | Agrega una pieza: con `p_asset_id`, esa unidad (cantidad 1); sin él, "cualquier unidad" con cantidad, sumada a la existente (total de 1 a 20) | `not_found`, `invalid_piece` (la unidad no es de ese equipo, está Dañada o Extraviada, o el kit es un espacio), `duplicate_piece`, `invalid_amount` |
| `admin_remove_kit_piece(p_kit_item_id bigint) returns void` | Quita la pieza; la última de un kit publicado no | `not_found`, `last_piece` |
| `admin_set_kit_published(p_kit_id bigint, p_published boolean) returns void` | Publica o despublica | `not_found`, `empty_kit` |
| `admin_delete_kit(p_kit_id bigint) returns void` | Borra el kit y sus piezas | `not_found`, `in_use` |

Los nombres de kit son únicos sin distinguir mayúsculas. El slug se arma igual que en 02d.

## 6. Pantallas (DESIGN.md §7)
Inventario (`/admin/inventario`) tiene dos vistas con botones de alternancia (`aria-pressed`): "Equipos" (spec 02d) y "Kits y espacios".
- "Agregar kit o espacio": "Nombre", "Qué es" ("Kit: varias piezas que se prestan juntas" / "Espacio: un lugar que se reserva"), "Capacidad (personas)" solo en espacio. Botones "Guardar" y "Cancelar".
- Cada tarjeta: nombre, "Kit" o "Espacio", "Incluye N piezas" (o "Capacidad: N personas"), "No publicado" si corresponde, "Cambiar nombre", la lista de piezas con "Quitar", el formulario "Agregar pieza" (Equipo, Unidad con "Cualquier unidad" o una unidad, Cantidad), "Publicar" o "Quitar del catálogo" y "Borrar".
- Textos en `locales/{es,en}/catalogo.json`, `kits.*`.

## 7. [PROVISIONAL]
| Qué | Mientras tanto |
|---|---|
| P-18 | El kit se reserva entero; sus piezas se recalculan con lo que tenga al momento de revisar la disponibilidad. |
| Cantidad de una pieza (1 a 20, en total) | Decisión del carril (DE-26). |
| Capacidad de un espacio (1 a 500 personas, opcional) | Decisión del carril (DE-26). |

## 8. Fuera de alcance
- Fotos y descripción del kit o espacio.
- Reservar piezas sueltas de un kit (P-18 sigue abierta).
- Avisar a quien tiene reservado un kit cuando cambian sus piezas.

# 02 — Catálogo e inventario (carril B)

**Sin spec todavía.** La dueña escribe `spec.md` y `tasks.md` a partir de [specs/_plantilla/](../_plantilla/) y la hace aprobar antes de programar.

## Límites
- **Dentro:** inicio del estudiante con "Selecciona la fecha" primero (D-30) · Explorar con pestañas Productos/Kits, buscador y chips · detalle con elección de unidad (RN-12) o contador · kits (P-18) · espacios con capacidad · fotos reales (máx. 2, RN-26) · estados de unidad (RN-25, RN-38) · inventario del admin con contador · horario por artículo, bloques de 30 min, 08:30–17:00 y excepción de computadoras (RN-13 a RN-17).
- **Segunda tarea:** pantallas admin **Solicitudes** y **Hoy**, que **consumen** `v_admin_requests`, `v_today_reservations` y `change_request_status` del carril C (no escriben su esquema).
- **Reglas:** RN-12 a RN-17, RN-24 a RN-26.
- **Tablas propias:** las del catálogo existente (`products`, `assets`, `stock_items`, `kits`, `kit_items`, `categories`, `product_images`, `v_catalogo`, `v_kits`) + horarios y espacios. **Expone:** `is_schedule_allowed()`, `bookable_units()`, `kit_parts()` (borrador en [docs/arquitectura.md](../../docs/arquitectura.md#carril-b-catálogo-e-inventario)).
- **Primero:** arreglar la política UPDATE de `assets` (hoy cualquier autenticado edita) cuando exista `is_admin()`.
- **Fuera:** qué está libre en una franja (lo calcula C en `search_availability`) · carga desde Excel hasta que llegue el archivo (P-29) · favoritos (P-44).
- **Archivos:** `app/src/features/catalogo/`, `locales/{es,en}/catalogo.json`, `supabase/seeds/02_catalogo.sql`, migraciones `*_catalogo_*.sql`.

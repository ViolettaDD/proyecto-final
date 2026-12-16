# Tareas — Spec 03 Reservas

- [x] T1. Tablas, RLS e historial (`20261202090000`).
- [x] T2. `search_availability` y `check_cart` (`20261202090100`).
- [x] T3. `create_request` y `change_request_status` (`20261202090200`).
- [x] T4. Vistas para B y `mark_expired` (`20261202090300`).
- [x] T5. Carrito y revisión.
- [x] T6. Mis reservas, detalle, cancelar y avisos.
- [x] T7. Comprobante PDF.
- [ ] T8. Aprobar la spec (otra integrante).
- [x] T9. Aplicar las migraciones en la base alojada (dueña del proyecto) y correr `npm run db:types`.
- [ ] T10. Probar con dos sesiones de admin aprobando a la vez: PGlite usa una sola conexión y no puede comprobar el candado. Script listo: `node scripts/probar-dos-admins.mjs` (dos sesiones de admin aprueban a la vez dos solicitudes que chocan; espera una Aprobada y un `reservas.conflict`, y limpia al terminar). Si las dos llamadas llegan una detrás de otra, la segunda da conflicto aun sin candado: el script corre 5 rondas y muestra si se solaparon. Su ✔ es necesario pero no basta: T10 se marca cuando dé ✔ con rondas solapadas **y** pase la prueba manual con dos navegadores (pasos en el encabezado del script).
- [x] T11. H-E3-06. Confirmar la cancelación sin pedir motivo, y mostrar el resultado con `change_request_status`, sin migración.
- [x] T12. Aplicar el rediseño aprobado de §9 en el carrito, historial y detalle del carril C.
- [x] T13. Texto de "En espera" sin prometer correo (DESIGN.md §7 y §8) y feriados con el cliente tipado, ya que `holidays` está en `database.ts`.

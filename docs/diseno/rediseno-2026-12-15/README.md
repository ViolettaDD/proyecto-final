# Rediseño de Reserva COCOA

La vista previa del 15 de diciembre muestra Inicio, Explorar y las fichas con el inventario de Supabase. El historial usa reservas de ejemplo. El carrito de demostración se guarda en la pestaña.

El carrito, el historial y el detalle del carril C ya están en la aplicación. El [parche de la vista previa](vista-previa.patch) contiene los cambios adicionales de catálogo, acceso y navegación, junto con los datos de ejemplo. Se aplica sobre una copia del frontend para revisar el conjunto antes de integrar los cambios por carril. [Spec de reservas](../../specs/03-reservas/spec.md#9-rediseño-del-15-dic)

## Capturas

| Pantalla | Móvil | Escritorio |
|---|---|---|
| Inicio | [Ver](inicio-movil.png) | [Ver](inicio-escritorio.png) |
| Explorar | [Ver](explorar-movil.png) | [Ver](explorar-escritorio.png) |
| Carrito | | [Ver](carrito-escritorio.png) |
| Mis reservas | [Ver](reservas-movil.png) | |

## Volver a abrir la vista previa

Desde la raíz del proyecto, con las dependencias de `app` instaladas y `VITE_SUPABASE_URL` y `VITE_SUPABASE_ANON_KEY` exportadas en la terminal, ejecuta:

```bash
vista=$(mktemp -d "${TMPDIR:-/tmp}/cocoa-rediseno.XXXXXX")
mkdir "$vista/app"
cp -R app/src "$vista/app/src"
cp app/index.html app/vite.config.ts app/package.json app/tsconfig*.json "$vista/app/"
ln -s "$PWD/app/node_modules" "$vista/app/node_modules"
git -C "$vista" apply "$PWD/docs/diseno/rediseno-2026-12-15/vista-previa.patch"
cd "$vista/app"
VITE_SESION_SIMULADA=student npm run dev -- --host 127.0.0.1 --port 5176 --strictPort
```

La vista previa abre en [http://127.0.0.1:5176/](http://127.0.0.1:5176/).

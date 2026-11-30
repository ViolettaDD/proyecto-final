// Menú: se arma solo con lo que exporta cada features/*/nav.ts. No se edita para sumar ítems.
import type { Rol } from '../lib/estados'
import type { ItemNav } from './tipos'

const modulos = import.meta.glob<ItemNav[]>('../features/*/nav.ts', { eager: true, import: 'nav' })

export function itemsDeMenu(listas: readonly (readonly ItemNav[])[], rol: Rol | null): ItemNav[] {
  if (!rol) return []
  return listas
    .flat()
    .filter((item) => item.rol === rol)
    .sort((a, b) => a.orden - b.orden)
}

export function menuPara(rol: Rol | null): ItemNav[] {
  return itemsDeMenu(Object.values(modulos), rol)
}

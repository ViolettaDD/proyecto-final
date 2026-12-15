// Contrato entre app/ y cada features/<carril>/ (docs/arquitectura.md).
import type { ReactNode } from 'react'
import type { Rol } from '../lib/estados'

/** Quién puede entrar a una ruta: cualquiera ('publica') o los roles listados. */
export type AccesoRuta = 'publica' | readonly Rol[]

/** Lo que exporta cada features/<carril>/routes.tsx como `rutas`. */
export interface RutaFeature {
  path: string
  element: ReactNode
  acceso: AccesoRuta
}

/** Lo que exporta cada features/<carril>/nav.ts como `nav`. */
export interface ItemNav {
  ruta: string
  /** Clave i18n con namespace: "common:nav.inicio". */
  claveTexto: string
  rol: Rol
  /** Posición en el menú (DESIGN.md §7). Estudiante: 10 Inicio, 20 Explorar, 30 Reservas, 40 Perfil. */
  orden: number
}

/** A dónde va cada rol al entrar o si cae en una ruta que no le toca. */
export const INICIO_POR_ROL: Readonly<Record<Rol, string>> = {
  student: '/',
  admin: '/admin/hoy',
}

export const RUTA_ACCESO = '/acceso'

/** Crear o cambiar la contraseña (carril A, spec 01 §4). GuardiaRol lleva aquí si falta crearla. */
export const RUTA_CLAVE = '/acceso/clave'

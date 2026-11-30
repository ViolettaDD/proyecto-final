// Sesión compartida: useSession() → { cargando, usuario, rol, estadoCuenta, cerrarSesion }.
// El carril A reemplaza el STUB de perfil cuando exista la tabla `profiles` (spec 01).
import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import type { SupabaseClient, User } from '@supabase/supabase-js'
import { supabase, supabaseConfigurado } from '../lib/supabase'
import { ESTADOS_CUENTA, ROLES, type EstadoCuenta, type Rol } from '../lib/estados'

export interface Sesion {
  cargando: boolean
  usuario: User | null
  rol: Rol | null
  estadoCuenta: EstadoCuenta | null
  /** true si la sesión es la simulada de desarrollo (PR-05). */
  simulada: boolean
  cerrarSesion: () => Promise<void>
}

const sinSesion: Sesion = {
  cargando: false,
  usuario: null,
  rol: null,
  estadoCuenta: null,
  simulada: false,
  cerrarSesion: async () => {},
}

const ContextoSesion = createContext<Sesion>({ ...sinSesion, cargando: true })

const esRol = (v: unknown): v is Rol => typeof v === 'string' && (ROLES as readonly string[]).includes(v)
const esEstadoCuenta = (v: unknown): v is EstadoCuenta =>
  typeof v === 'string' && (ESTADOS_CUENTA as readonly string[]).includes(v)

/** Fila mínima de `profiles` (carril A) que necesita la sesión. */
export interface FilaPerfil {
  role?: unknown
  account_status?: unknown
}

/**
 * Rol y estado de cuenta a partir de la fila de `profiles` (si existe) o del usuario de Auth.
 * STUB [PROVISIONAL PR-04]: sin `profiles`, usa app_metadata.role (lo pone scripts/crear-usuarios-demo.mjs)
 * y asume cuenta activa. Por defecto, estudiante: nunca se da admin por omisión.
 */
export function resolverPerfil(
  usuario: Pick<User, 'app_metadata'>,
  fila: FilaPerfil | null,
): { rol: Rol; estadoCuenta: EstadoCuenta } {
  const rolMeta: unknown = usuario.app_metadata?.role
  const rol: Rol = esRol(fila?.role) ? fila.role : esRol(rolMeta) ? rolMeta : 'student'
  const estadoCuenta: EstadoCuenta = esEstadoCuenta(fila?.account_status) ? fila.account_status : 'active'
  return { rol, estadoCuenta }
}

async function leerFilaPerfil(id: string): Promise<FilaPerfil | null> {
  // `profiles` aún no está en database.ts: consulta sin tipos hasta que el carril A la cree.
  const { data, error } = await (supabase as unknown as SupabaseClient)
    .from('profiles')
    .select('role, account_status')
    .eq('id', id)
    .maybeSingle()
  return error ? null : (data as FilaPerfil | null)
}

/** PR-05: sesión simulada SOLO en `npm run dev` con VITE_SESION_SIMULADA=student|admin. */
function sesionSimulada(): Sesion | null {
  const valor = import.meta.env.VITE_SESION_SIMULADA
  if (!import.meta.env.DEV || !esRol(valor)) return null
  const usuario = { id: `simulado-${valor}`, email: `${valor}@demo.local`, app_metadata: { role: valor } } as unknown as User
  return { ...sinSesion, usuario, rol: valor, estadoCuenta: 'active', simulada: true }
}

// Fija durante toda la carga de la página: depende solo de variables de build.
const SESION_SIMULADA = sesionSimulada()

export function AuthProvider({ children }: { children: ReactNode }) {
  const simulada = SESION_SIMULADA
  const [estado, setEstado] = useState<Omit<Sesion, 'cerrarSesion' | 'simulada'>>({
    cargando: !simulada && supabaseConfigurado,
    usuario: null,
    rol: null,
    estadoCuenta: null,
  })

  useEffect(() => {
    if (simulada || !supabaseConfigurado) return
    let activo = true
    const aplicar = async (usuario: User | null) => {
      if (!usuario) {
        if (activo) setEstado({ cargando: false, usuario: null, rol: null, estadoCuenta: null })
        return
      }
      const perfil = resolverPerfil(usuario, await leerFilaPerfil(usuario.id))
      if (activo) setEstado({ cargando: false, usuario, ...perfil })
    }
    void supabase.auth.getSession().then(({ data }) => aplicar(data.session?.user ?? null))
    const { data } = supabase.auth.onAuthStateChange((_evento, sesion) => {
      // Diferido: no llamar a Supabase dentro del callback (recomendación de supabase-js).
      setTimeout(() => void aplicar(sesion?.user ?? null), 0)
    })
    return () => {
      activo = false
      data.subscription.unsubscribe()
    }
  }, [simulada])

  const valor = useMemo<Sesion>(() => {
    if (simulada) return simulada
    return {
      ...estado,
      simulada: false,
      cerrarSesion: async () => {
        await supabase.auth.signOut()
      },
    }
  }, [estado, simulada])

  return <ContextoSesion.Provider value={valor}>{children}</ContextoSesion.Provider>
}

export function useSession(): Sesion {
  return useContext(ContextoSesion)
}

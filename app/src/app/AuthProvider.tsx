// Sesión compartida: useSession() → { cargando, usuario, rol, estadoCuenta, perfil, ... }.
// Spec 01 §6 (carril A). Reemplaza el stub PR-04: lee la sesión de Supabase y la fila de `profiles`.
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import type { SupabaseClient, User } from '@supabase/supabase-js'
import { supabase, supabaseConfigurado } from '../lib/supabase'
import { ESTADOS_CUENTA, ROLES, type EstadoCuenta, type Rol } from '../lib/estados'
import { estadoEfectivo } from '../features/acceso/estadoCuenta'
import { necesitaClave } from '../features/acceso/clave'
import { useCierrePorInactividad } from '../features/acceso/inactividad'

/** Datos del perfil que muestran las pantallas (Perfil, avisos de bloqueo). */
export interface PerfilSesion {
  nombre: string
  correo: string
  codigoBanner: string | null
  /** RN-40 [PROVISIONAL P-45]: opcionales. */
  semestre: number | null
  telefono: string | null
  carrera: string | null
  bloqueadoHasta: string | null
  motivoBloqueo: 'late_return' | 'damage' | null
}

/** Por qué se cerró la sesión sin que la persona lo pidiera; lo muestra el login. */
export type MotivoCierre = 'baja' | 'sin-perfil' | 'inactividad'

export interface Sesion {
  cargando: boolean
  usuario: User | null
  rol: Rol | null
  /** Estado efectivo (un bloqueo vencido cuenta como activa). null si no se pudo leer. */
  estadoCuenta: EstadoCuenta | null
  perfil: PerfilSesion | null
  motivoCierre: MotivoCierre | null
  /** true si hay sesión y la persona todavía no creó su contraseña (spec 01 §4, D-48). */
  necesitaClave: boolean
  /** true si la sesión es la simulada de desarrollo (PR-05). */
  simulada: boolean
  cerrarSesion: () => Promise<void>
  /** Vuelve a leer `profiles` (p. ej. al abrir Perfil, por si el admin lo bloqueó). */
  recargarPerfil: () => Promise<void>
}

const noHacerNada = async () => {}
const sinSesion: Sesion = {
  cargando: false,
  usuario: null,
  rol: null,
  estadoCuenta: null,
  perfil: null,
  motivoCierre: null,
  necesitaClave: false,
  simulada: false,
  cerrarSesion: noHacerNada,
  recargarPerfil: noHacerNada,
}

const ContextoSesion = createContext<Sesion>({ ...sinSesion, cargando: true })

const esRol = (v: unknown): v is Rol => typeof v === 'string' && (ROLES as readonly string[]).includes(v)
const esEstadoCuenta = (v: unknown): v is EstadoCuenta =>
  typeof v === 'string' && (ESTADOS_CUENTA as readonly string[]).includes(v)
const texto = (v: unknown): string | null => (typeof v === 'string' && v !== '' ? v : null)

/** Fila de `profiles` (carril A, docs/specs/01-acceso-y-cuentas/contrato.md). */
export interface FilaPerfil {
  email?: unknown
  full_name?: unknown
  student_code?: unknown
  semester?: unknown
  phone?: unknown
  career?: unknown
  role?: unknown
  account_status?: unknown
  blocked_until?: unknown
  block_reason?: unknown
}

export type LecturaPerfil = { tipo: 'fila'; fila: FilaPerfil } | { tipo: 'sin-fila' } | { tipo: 'error' }

export interface PerfilResuelto {
  rol: Rol
  estadoCuenta: EstadoCuenta | null
  perfil: PerfilSesion | null
  /** Si no es null, hay que cerrar la sesión y mostrar este motivo. */
  cerrarPor: MotivoCierre | null
}

/**
 * - Rol: SOLO de app_metadata.role (la misma fuente que is_admin() en SQL); profiles.role es espejo.
 *   Nunca admin por omisión.
 * - Error al leer profiles (red, tabla aún no creada): no expulsa; estado desconocido.
 * - Sin fila o dada de baja (RN-04): hay que cerrar la sesión.
 */
export function resolverPerfil(
  usuario: Pick<User, 'app_metadata'>,
  lectura: LecturaPerfil,
  ahora: Date = new Date(),
): PerfilResuelto {
  const rolMeta: unknown = usuario.app_metadata?.role
  const rol: Rol = esRol(rolMeta) ? rolMeta : 'student'
  if (lectura.tipo === 'error') return { rol, estadoCuenta: null, perfil: null, cerrarPor: null }
  if (lectura.tipo === 'sin-fila') return { rol, estadoCuenta: null, perfil: null, cerrarPor: 'sin-perfil' }

  const f = lectura.fila
  const guardado: EstadoCuenta = esEstadoCuenta(f.account_status) ? f.account_status : 'active'
  if (guardado === 'deactivated') return { rol, estadoCuenta: 'deactivated', perfil: null, cerrarPor: 'baja' }

  const bloqueadoHasta = texto(f.blocked_until)
  const motivo = f.block_reason === 'late_return' || f.block_reason === 'damage' ? f.block_reason : null
  const estadoCuenta = estadoEfectivo(guardado, bloqueadoHasta, ahora)
  return {
    rol,
    estadoCuenta,
    perfil: {
      nombre: texto(f.full_name) ?? '',
      correo: texto(f.email) ?? '',
      codigoBanner: texto(f.student_code),
      semestre: typeof f.semester === 'number' ? f.semester : null,
      telefono: texto(f.phone),
      carrera: texto(f.career),
      bloqueadoHasta: estadoCuenta === 'blocked' ? bloqueadoHasta : null,
      motivoBloqueo: estadoCuenta === 'blocked' ? motivo : null,
    },
    cerrarPor: null,
  }
}

async function leerFilaPerfil(id: string): Promise<LecturaPerfil> {
  // `profiles` aún no está en database.ts (se regenera con db:types al aplicar el contrato).
  const { data, error } = await (supabase as unknown as SupabaseClient)
    .from('profiles')
    .select('email, full_name, student_code, semester, phone, career, role, account_status, blocked_until, block_reason')
    .eq('id', id)
    .maybeSingle()
  if (error) return { tipo: 'error' }
  return data ? { tipo: 'fila', fila: data as FilaPerfil } : { tipo: 'sin-fila' }
}

/** PR-05: sesión simulada SOLO en `npm run dev` con VITE_SESION_SIMULADA=student|admin. */
function sesionSimulada(): Sesion | null {
  const valor = import.meta.env.VITE_SESION_SIMULADA
  if (!import.meta.env.DEV || !esRol(valor)) return null
  const usuario = { id: `simulado-${valor}`, email: `${valor}@demo.local`, app_metadata: { role: valor } } as unknown as User
  const perfil: PerfilSesion = {
    nombre: valor === 'admin' ? 'Admin Demo' : 'Estudiante Demo',
    correo: `${valor}@demo.local`,
    codigoBanner: valor === 'admin' ? null : '00000000',
    semestre: null,
    telefono: null,
    carrera: null,
    bloqueadoHasta: null,
    motivoBloqueo: null,
  }
  return { ...sinSesion, usuario, rol: valor, estadoCuenta: 'active', perfil, simulada: true }
}

// Fija durante toda la carga de la página: depende solo de variables de build.
const SESION_SIMULADA = sesionSimulada()

type EstadoInterno = Omit<Sesion, 'cerrarSesion' | 'recargarPerfil' | 'simulada' | 'necesitaClave'>

export function AuthProvider({ children }: { children: ReactNode }) {
  const simulada = SESION_SIMULADA
  const [estado, setEstado] = useState<EstadoInterno>({
    cargando: !simulada && supabaseConfigurado,
    usuario: null,
    rol: null,
    estadoCuenta: null,
    perfil: null,
    motivoCierre: null,
  })

  // Turno de la última llamada a aplicar(): una lectura vieja de `profiles` que termina después de
  // un SIGNED_OUT (o de otra lectura más nueva) se descarta y no "revive" la sesión.
  const turno = useRef(0)

  const aplicar = useCallback(async (usuario: User | null) => {
    const mio = ++turno.current
    if (!usuario) {
      // SIGNED_OUT: se conserva el motivo (baja, inactividad) para que lo muestre el login.
      setEstado((e) => ({ ...e, cargando: false, usuario: null, rol: null, estadoCuenta: null, perfil: null }))
      return
    }
    const lectura = await leerFilaPerfil(usuario.id)
    if (mio !== turno.current) return
    const r = resolverPerfil(usuario, lectura)
    if (r.cerrarPor) {
      setEstado((e) => ({ ...e, motivoCierre: r.cerrarPor }))
      // Local: no depende de la red, así que siempre emite SIGNED_OUT → aplicar(null).
      await supabase.auth.signOut({ scope: 'local' })
      return
    }
    if (lectura.tipo === 'error') {
      // Falla de red al recargar: se conserva lo que ya se sabía de este mismo usuario.
      setEstado((e) =>
        e.usuario?.id === usuario.id
          ? { ...e, cargando: false, usuario, rol: r.rol }
          : { cargando: false, usuario, rol: r.rol, estadoCuenta: null, perfil: null, motivoCierre: null },
      )
      return
    }
    setEstado({ cargando: false, usuario, rol: r.rol, estadoCuenta: r.estadoCuenta, perfil: r.perfil, motivoCierre: null })
  }, [])

  useEffect(() => {
    if (simulada || !supabaseConfigurado) return
    let activo = true
    void supabase.auth.getSession().then(({ data }) => {
      if (activo) void aplicar(data.session?.user ?? null)
    })
    const { data } = supabase.auth.onAuthStateChange((evento, sesion) => {
      // Diferido: no llamar a Supabase dentro del callback (recomendación de supabase-js).
      // TOKEN_REFRESHED también pasa por aquí: el rol del JWT nuevo se toma sin recargar.
      // Un fallo de red al renovar NO emite SIGNED_OUT, así que no se cierra la sesión por eso.
      if (evento === 'INITIAL_SESSION') return // ya lo cubre getSession()
      setTimeout(() => {
        if (activo) void aplicar(sesion?.user ?? null)
      }, 0)
    })
    return () => {
      activo = false
      data.subscription.unsubscribe()
    }
  }, [simulada, aplicar])

  // Spec 01 §5: 1 h sin actividad → cierre local; el login muestra el motivo. El carrito sigue en la base.
  // Solo estudiantes (H-2, CA-9): el admin puede dejar "Hoy" abierto en el mostrador.
  const cerrarPorInactividad = useCallback(async () => {
    setEstado((e) => ({ ...e, motivoCierre: 'inactividad' }))
    await supabase.auth.signOut({ scope: 'local' })
  }, [])
  useCierrePorInactividad({
    activa: !simulada && estado.usuario !== null && estado.rol === 'student',
    inicioSesion: estado.usuario?.last_sign_in_at,
    alCerrar: cerrarPorInactividad,
  })

  const valor = useMemo<Sesion>(() => {
    if (simulada) return simulada
    return {
      ...estado,
      // USER_UPDATED (al crear la contraseña) pasa por aplicar() y trae el user_metadata nuevo.
      necesitaClave: estado.usuario !== null && necesitaClave(estado.usuario),
      simulada: false,
      cerrarSesion: async () => {
        setEstado((e) => ({ ...e, motivoCierre: null }))
        await supabase.auth.signOut({ scope: 'local' })
      },
      recargarPerfil: async () => {
        if (estado.usuario) await aplicar(estado.usuario)
      },
    }
  }, [estado, simulada, aplicar])

  return <ContextoSesion.Provider value={valor}>{children}</ContextoSesion.Provider>
}

export function useSession(): Sesion {
  return useContext(ContextoSesion)
}

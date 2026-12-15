// Crear o cambiar la contraseña (spec 01 §4, RN-03, D-48). Se llega aquí al abrir el enlace del
// correo (primera vez u "olvidé mi contraseña"), desde Perfil o porque GuardiaRol vio que falta crearla. La contraseña la guarda Supabase Auth, nunca nuestras tablas.
import { useState, type FormEvent } from 'react'
import { Navigate, useLocation } from 'react-router'
import { useTranslation } from 'react-i18next'
import { Boton } from '../../components/Boton'
import { Campo } from '../../components/Campo'
import { Cargando } from '../../components/EstadosPantalla'
import { useSession } from '../../app/AuthProvider'
import { RUTA_ACCESO } from '../../app/tipos'
import { supabase } from '../../lib/supabase'
import { LARGO_MIN_CLAVE, validarClaveNueva, type ErrorClaveNueva } from './clave'
import { destinoTrasEntrar } from './destino'
import { enlaceConError } from './enlace'
import { claveErrorNuevaClave } from './errores'
import estilos from './PaginaClave.module.css'

/** Lo único de supabase.auth que usa esta pantalla (se inyecta en las pruebas). */
export interface ClienteAuthClave {
  updateUser(c: { password: string; data: { password_set: true } }): Promise<{ error: unknown }>
}

const CLAVE_ERROR: Record<ErrorClaveNueva, string> = {
  corta: 'errores.claveCorta',
  noCoincide: 'errores.claveNoCoincide',
}

export function PaginaClave({ auth = supabase.auth }: { auth?: ClienteAuthClave }) {
  const { t } = useTranslation('acceso')
  const { cargando: cargandoSesion, usuario, rol, necesitaClave, cerrarSesion } = useSession()
  const ubicacion = useLocation()
  const [clave, setClave] = useState('')
  const [repetida, setRepetida] = useState('')
  const [errorCampo, setErrorCampo] = useState<string | null>(null)
  const [errorGeneral, setErrorGeneral] = useState<string | null>(null)
  const [guardando, setGuardando] = useState(false)
  const [guardada, setGuardada] = useState(false)
  // El título se fija cuando la sesión termina de cargar (al recargar la página empieza cargando) y no
  // cambia después: al guardar, necesitaClave pasa a false a medio camino.
  const [primeraVez, setPrimeraVez] = useState<boolean | null>(null)
  if (!cargandoSesion && primeraVez === null) setPrimeraVez(necesitaClave)

  if (cargandoSesion) return <Cargando />
  if (!usuario || !rol) {
    // El enlace venció, ya se usó o lo abrió el antivirus del correo: se avisa y se pide otro (CA-23).
    const destino = enlaceConError(ubicacion.hash) ? `${RUTA_ACCESO}?motivo=enlace` : RUTA_ACCESO
    return <Navigate to={destino} replace />
  }
  // Se navega cuando la sesión ya trae password_set (USER_UPDATED); antes, GuardiaRol devolvería aquí.
  if (guardada && !necesitaClave) {
    const desde = (ubicacion.state as { desde?: string } | null)?.desde
    return <Navigate to={destinoTrasEntrar(rol, desde)} replace />
  }

  async function alEnviar(e: FormEvent) {
    e.preventDefault()
    setErrorCampo(null)
    setErrorGeneral(null)
    const problema = validarClaveNueva(clave, repetida)
    if (problema) {
      setErrorCampo(t(CLAVE_ERROR[problema], { minimo: LARGO_MIN_CLAVE }))
      return
    }
    setGuardando(true)
    try {
      const { error } = await auth.updateUser({ password: clave, data: { password_set: true } })
      if (error) setErrorGeneral(t(claveErrorNuevaClave(error), { minimo: LARGO_MIN_CLAVE }))
      else setGuardada(true)
    } catch (err) {
      setErrorGeneral(t(claveErrorNuevaClave(err), { minimo: LARGO_MIN_CLAVE }))
    } finally {
      setGuardando(false)
    }
  }

  return (
    <section className={estilos.pagina} aria-labelledby="titulo-clave">
      <h1 id="titulo-clave">{t((primeraVez ?? necesitaClave) ? 'clave.tituloNueva' : 'clave.tituloCambiar')}</h1>
      <p className={estilos.texto}>{t('clave.texto')}</p>
      <form className={estilos.formulario} onSubmit={alEnviar} noValidate>
        <Campo
          etiqueta={t('clave.clave')}
          type="password"
          autoComplete="new-password"
          value={clave}
          onChange={(e) => setClave(e.target.value)}
          ayuda={t('clave.ayuda', { minimo: LARGO_MIN_CLAVE })}
          required
        />
        <Campo
          etiqueta={t('clave.repetir')}
          type="password"
          autoComplete="new-password"
          value={repetida}
          onChange={(e) => setRepetida(e.target.value)}
          error={errorCampo ?? undefined}
          required
        />
        <Boton type="submit" ancho cargando={guardando || guardada} textoCargando={t('clave.guardando')}>
          {t('clave.guardar')}
        </Boton>
        {errorGeneral && (
          <p className={estilos.error} role="alert">
            {errorGeneral}
          </p>
        )}
        {/* Sin contraseña no hay menú: esta es la única forma de salir o cambiar de cuenta. */}
        {necesitaClave && (
          <Boton variante="texto" ancho disabled={guardando} onClick={() => void cerrarSesion()}>
            {t('clave.otraCuenta')}
          </Boton>
        )}
      </form>
    </section>
  )
}
